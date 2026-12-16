/* ==========================================================================
   arcade/unit3-expr/js/engine.js — 「수식 레시피 · 컨베이어 공방」 엔진
   중1 수학 3단원 · 문자와 식
   · pick  : 벨트 속도전 — 후보가 한 번만 지나간다. 정답만 담고, 오답은 보내고,
             오답을 담으면 −40점, 정답이 벨트를 떠나면 그 주문은 실패로 누적된다
   · merge : 조리대의 항을 끌어다 붙여 동류항을 합친다 (순서 자유 · 계수 직접 합산)
   · scale : 연산 칩을 끌어 양쪽 접시에 얹는다 (탭도 가능)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC3, A = window.Art3, SFX = window.SFX3;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var VER = 1;

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'stage', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-goal', 'intro-text', 'intro-tip', 'intro-plan', 'intro-next', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'hud-hearts',
    'hud-score', 'hud-fever', 'hud-combo', 'feed', 'order', 'o-tag', 'o-ask2', 'o-ex', 'o-aim',
    'shop-strip', 'shop-box', 'shop-lv', 'shop-coins', 'shop-prog-fill', 'shop-next', 'cust-queue',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'clear-miss', 'clear-next', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'help-formula',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit', 'btn-pause-sound',
    'wrong-pause', 'wrong-card', 'wrong-chosen', 'wrong-correct', 'wrong-code', 'wrong-note', 'wrong-ok', 'wrong-count',
    'report-summary', 'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ---------------------------------------------------------------- 저장 */
  var save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, shopBest: { coins: 0, level: 1 }, updatedAt: '' };
  /* 저장값이 깨져 있어도 NaN·문자열이 점수/리포트로 흘러가지 않게 정제한다 */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function cleanSlot(v) {
    v = plainObj(v);
    var o = {}, sc = Number(v.score), ac = Number(v.accuracy);
    if (v.score !== undefined && v.score !== null && isFinite(sc)) o.score = Math.max(0, sc);
    if (typeof v.grade === 'string') o.grade = v.grade;
    if (v.accuracy !== undefined && v.accuracy !== null && isFinite(ac)) o.accuracy = Math.max(0, Math.min(1, ac));
    return o;
  }
  function cleanMisses(v) {
    v = plainObj(v);
    var o = {};
    Object.keys(v).forEach(function (k) {
      var n = Number(v[k]);
      if (isFinite(n) && n > 0) o[k] = Math.round(n);
    });
    return o;
  }
  function loadSave() {
    var raw = null;
    try { raw = window.ArcadeSave.read(KEY, null); } catch (e) { raw = null; } /* 저장소가 깨져도 부트는 계속 */
    if (raw && typeof raw === 'object') {
      save = {
        version: VER,
        stage: Math.max(0, Math.min(D.stages.length - 1, parseInt(raw.stage, 10) || 0)),
        cleared: !!raw.cleared,
        best: cleanSlot(raw.best),
        timeattack: cleanSlot(raw.timeattack),
        endless: cleanSlot(raw.endless),
        misses: cleanMisses(raw.misses),
        shopBest: (raw.shopBest && typeof raw.shopBest === 'object')
          ? { coins: Math.max(0, parseInt(raw.shopBest.coins, 10) || 0), level: clamp(parseInt(raw.shopBest.level, 10) || 1, 1, 5) }
          : { coins: 0, level: 1 },
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
      };
    }
  }
  function writeSave() {
    save.version = VER;
    try {
      save.updatedAt = window.ArcadeSave.nowIso();
      window.ArcadeSave.write(KEY, save);
    } catch (e) { /* 저장 실패(용량·프라이빗 모드)가 서빙·클리어 전환을 막지 않게 */ }
  }

  /* ------------------------------------------------------------------ util */
  /* NaN은 비교가 전부 거짓이라 그대로 흘러가던 것을 하한으로 막는다(Infinity는 기존대로 상한) */
  function clamp(v, a, b) { return v !== v ? a : (v < a ? a : (v > b ? b : v)); }
  function fin(v, fb) { return isFinite(v) ? v : fb; }
  /* 루프·예약 콜백 예외를 기록만 하고 삼킨다 — 같은 메시지는 한 번만(QA __errs 폭주 방지) */
  var lastErrMsg = '';
  function reportErr(e) {
    var msg = String((e && e.message) || e);
    if (msg === lastErrMsg) return;
    lastErrMsg = msg;
    try { if (window.__errs) window.__errs.push(msg); } catch (e2) {}
    try { if (window.console && console.error) console.error(e); } catch (e3) {}
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function codeInfo(c) { return D.codes[c] || { label: c || '오답', note: '' }; }

  /* =====================================================================
     영역 B — 손님 주문 큐 · 인내심 게이지 · 돈/업그레이드 성장
     · 손님 4명이 줄을 서고, 앞 손님의 주문이 지금 푸는 라운드다.
     · 인내심 시계(R.pT)는 캠페인 제한시간과 공유하지만 분모는 분리한다.
       제한시간(S.roundLimit: merge 26초·scale 30+8×단계)은 탈락 판정용으로
       넉넉히 두고, 게이지·팁·빠른 서빙 분모(patienceLimit)는 실제로 손쓸
       수 있는 시간에 맞춘다. 예전엔 pick 분모가 26/34초라 정답이 벨트를
       다 건너 퇴장 직전에 담아도 인내심이 64~77% 남아 팁 13~15·보너스
       +20~30이 사실상 확정이었다(팁 인플레이션). 게이지가 먼저 비면
       팁만 0이 되고, 제한시간 안이면 서빙 자체는 계속 가능하다.
     · 서빙하면 주문값 + 팁(남은 인내심 비례)을 받고, 누적 코인이 기준을
       넘으면 공방이 Lv.2~5로 자동 업그레이드된다(코인 차감 없음).
     · 영역 A(인내심 공정성): 인내심 시계(R.pT)는 실제 경과(R.t)와 분리해,
       정답 칩이 아직 벨트 뒤에 있거나 화면 밖에 있어 손쓸 수 없는 구간과
       오답 카드 재개 직후 유예 구간에는 멈춘다. 답을 알아도 후보 순서
       때문에 팁·제한 시간이 깎이는 불가피한 손해를 없애기 위해서다.
       캠페인 제한 시간 HUD·타임아웃도 같은 R.pT(멈춤 공유)를 쓰며,
       벨트 속도·출발 램프는 기존대로 R.t(실시간)를 쓴다.
     ===================================================================== */
  /* 업그레이드 임계값 — 캠페인 63라운드 몬테카를로(보통 실력: 서빙 57/63,
     총 코인 약 1,510) 기준 Lv.2@6·Lv.3@16·Lv.4@30·Lv.5@44라운드 도달.
     예전 100/260/480/760은 보통 실력도 31라운드(전체의 절반)에 Lv.5라
     후반 절반이 성장 없는 구간이었다. 어려워하는 학생(서빙 47/63)도
     56라운드쯤 95% 확률로 Lv.5에 닿는다. */
  var SHOP_LEVELS = [
    { lv: 1, need: 0,   name: '작은 공방',       icon: '🛖' },
    { lv: 2, need: 120, name: '전구 장식 공방',  icon: '💡' },
    { lv: 3, need: 320, name: '간판 공방',       icon: '🪧' },
    { lv: 4, need: 620, name: '황금 오븐 공방',  icon: '✨' },
    { lv: 5, need: 980, name: '전설의 수식 공방', icon: '👑' }
  ];
  var CUST_FACES = [
    { face: '🦊', bg: '#ffe3c2' }, { face: '🐰', bg: '#ffe0ec' },
    { face: '🐼', bg: '#e8f0e4' }, { face: '🐱', bg: '#fff3c4' },
    { face: '🐸', bg: '#d9f5d0' }, { face: '🐻', bg: '#f0e2d0' },
    { face: '🐧', bg: '#d9ecff' }, { face: '🐥', bg: '#fff7bf' }
  ];
  function freshShop() {
    return { coins: 0, level: 1, served: 0, tips: 0, flash: null, annoyedUntil: 0 };
  }
  function shopLevelOf(coins) {
    var lv = 1;
    SHOP_LEVELS.forEach(function (l) { if (coins >= l.need) lv = l.lv; });
    return lv;
  }
  function shopInfo() { return SHOP_LEVELS[clamp((S && S.shop ? S.shop.level : 1), 1, 5) - 1]; }
  /* 인내심(팁) 기준 시간 — 유형별 '손쓸 수 있는 시간'에 맞춘 분모.
     · pick : pT는 정답이 온전히 화면에 들어온 뒤부터 흐르므로, 분모는
       벨트 횡단 시간(1/f)의 1.25배. 화면 35% 지점에서 담으면 팁 13·+20,
       60%면 팁 9·+10, 퇴장 직전(90%)이면 팁 5·+0으로 갈린다.
     · merge: 제한시간 26초보다 짧은 20초 (풀이 10초 → 팁 9·+10).
     · scale: 24+7×단계 (2단계 38초, 풀이 10초 → 팁 13·+20).
     pickSpeedFrac는 아래 벨트 곡선과 같은 식을 공유한다(함수 선언 호이스팅). */
  function patienceLimit() {
    if (!R) return 20;
    if (R.d.k === 'pick') return clamp(1.25 / pickSpeedFrac(), 4.5, 13);
    if (R.d.k === 'scale') return 24 + R.d.steps.length * 7;
    return 20; /* merge */
  }
  /* 인내심 시계 — 멈춤 구간을 뺀 '손쓸 수 있었던 시간'만 센다 */
  function patienceElapsed() { return R ? (R.pT || 0) : 0; }
  function patienceFrac() {
    if (!R || QA_FREEZE) return 1;
    return clamp(1 - patienceElapsed() / patienceLimit(), 0, 1);
  }
  /* 오답 카드 확인·카운트다운 뒤 재개 유예(초) — 벨트가 비어 있거나
     정답이 아직 안 왔으면 유예가 끝나도 아래 'wait' 멈춤이 이어진다 */
  var WRONG_GRACE = 1.2;
  /* 지금 인내심을 멈춰야 하는 이유. null이면 정상적으로 줄어든다.
     · grace: 오답 재개 직후 다시 둘러볼 시간
     · wait : 정답 칩이 아직 손쓸 수 있는 자리에 없음
       - pick : 한 번만 지나가므로 처음 온전히 화면에 들어올 때까지
                (부분만 보인 채로는 라벨을 읽을 수 없다. 일찍 담으면
                 그만큼 팁을 더 받는 반응 보너스는 그대로 남는다)
       - scale: 칩이 벨트를 돌며 반복되므로 완전히 화면 밖에 있을 때만
                (가장자리에서 부분만 보여도 이미 본 칩이라 읽을 수 있다)
     · fly  : 정답을 이미 골라 날아가는 중 — 팁은 고른 순간 값으로 고정
       (scale 탄환 비행·마지막 단계 서빙 대기 포함. 칩을 끌고 있는
        drag/return은 학생이 쥔 상태라 멈추지 않는다 — 시간 끌기 방지) */
  function patienceHold() {
    if (!R || R.done) return null;
    if (R.grace > 0) return 'grace';
    var ok = null, i;
    if (R.d.k === 'pick') {
      for (i = 0; i < R.belt.length; i++) if (R.belt[i].ok) { ok = R.belt[i]; break; }
      if (!ok) return null;
      if (ok.state === 'fly') return 'fly';
      if (ok.state === 'belt' && ok.x + ok.w / 2 > view.w) return 'wait';
      return null;
    }
    if (R.d.k === 'scale') {
      if (R.bullets.length) return 'fly';
      for (i = 0; i < R.chips.length; i++) if (R.chips[i].ok) { ok = R.chips[i]; break; }
      if (!ok) return 'fly'; /* 마지막 단계 명중 후 서빙 대기 */
      if (ok.state === 'belt' && (ok.x + ok.w / 2 <= 0 || ok.x - ok.w / 2 >= view.w)) return 'wait';
      return null;
    }
    /* merge: 항이 처음부터 작업대에 다 있다. 단, 완성 후 서빙 대기(260ms)는
       pick 비행·scale 균형 대기와 같이 멈춘다 — 다 푼 뒤 팁이 깎이지 않게 */
    return R.mergeDoneScheduled ? 'fly' : null;
  }
  /* 멈춤 중에는 게이지가 왜 안 줄어드는지 라벨로 알린다(좁은 화면에서
     말줄임돼도 핵심이 먼저 보이게 '인내심 멈춤'을 앞에 둔다) */
  function patienceLabel() {
    var hold = patienceHold();
    if (hold === 'wait') return '인내심 멈춤 · 재료 오는 중';
    if (hold === 'grace') return '인내심 멈춤 · 잠깐 유예';
    return '서빙 중 · 🪙' + orderPrice() + '+팁' + currentTip();
  }
  function orderPrice() {
    if (!R) return 12;
    if (R.d.k === 'merge') return 18;
    if (R.d.k === 'scale') return 14 + R.d.steps.length * 4;
    return 12;
  }
  /* 팁 — 남은 인내심 비례(최대 18)에 실수 차감을 겹친다. 오답 카드·유예
     동안 pT가 멈춰 있어 시간으로는 팁이 안 깎이므로, 찍어서 맞히는
     brute-force는 실수 1회당 팁 −25%(최대 −50%)로 값을 치르게 한다.
     라벨에 실시간 반영돼 오답 직후 팁이 줄어드는 게 보인다. */
  function currentTip() {
    var mf = Math.max(0.5, 1 - 0.25 * (R ? (R.mistakes || 0) : 0));
    return Math.round(18 * patienceFrac() * mf);
  }
  /* 빠른 서빙 점수 보너스 — 팁과 같은 인내심 시계를 쓰되 구간제로 단순하게.
     남은 인내심 75%↑ +30 / 55%↑ +20 / 35%↑ +10 / 그 아래 0.
     서빙 기본 120점의 최대 25%까지만, 콤보·피버 배율을 타지 않는 고정점이라
     배율이 겹쳐도 점수가 부풀지 않는다(serve에서 bonus() 밖으로 더한다). */
  function speedBonusPts() {
    var pf = patienceFrac();
    var pts = pf >= 0.75 ? 30 : (pf >= 0.55 ? 20 : (pf >= 0.35 ? 10 : 0));
    /* 실수가 있었던 주문은 '빠른 서빙'으로 치지 않는다 — 최대 +10 */
    if (R && R.mistakes > 0) pts = Math.min(pts, 10);
    return pts;
  }
  /* 지금 라운드부터 손님 4명 — 캠페인 끝에서는 빈 자리로 채워 줄 길이를 지킨다 */
  function queueRounds() {
    var out = [];
    if (!S || !S.rounds.length) return out;
    for (var pos = 0; pos < 4; pos++) {
      var idx = S.roundIdx + pos;
      if (mode === 'campaign') out.push(idx < S.rounds.length ? { rd: S.rounds[idx], idx: idx } : null);
      else out.push({ rd: S.rounds[idx % S.rounds.length], idx: idx });
    }
    return out;
  }
  var shopEls = { front: null, bar: null, barWrap: null, label: null, mood: null };
  var shopQueueHtml = null; /* 마지막으로 그린 손님 줄 HTML — 같으면 innerHTML 재작성 생략 */
  function syncShop() {
    if (!S || !S.shop || !el.cust_queue) return;
    var shop = S.shop, info = shopInfo();
    var next = SHOP_LEVELS[info.lv] || null; /* lv는 1부터 — 다음 단계는 같은 인덱스 */
    if (el.shop_box && el.shop_box.getAttribute('data-level') !== String(info.lv)) {
      el.shop_box.setAttribute('data-level', String(info.lv));
    }
    var lvTxt = info.icon + ' Lv.' + info.lv + ' ' + info.name;
    if (el.shop_lv && el.shop_lv.textContent !== lvTxt) el.shop_lv.textContent = lvTxt;
    var coinTxt = '🪙 ' + fin(shop.coins, 0);
    if (el.shop_coins && el.shop_coins.textContent !== coinTxt) el.shop_coins.textContent = coinTxt;
    if (el.shop_prog_fill) {
      var frac = next ? clamp((shop.coins - info.need) / (next.need - info.need), 0, 1) : 1;
      var progW = Math.round(frac * 100) + '%';
      if (el.shop_prog_fill.style.width !== progW) el.shop_prog_fill.style.width = progW;
    }
    /* 다음에 무엇이 생기는지까지 보여 준다 — 코인이 쌓이는 이유가 눈에 보여야
       성장 체감이 산다. 임박(80%↑)하면 shop-box.near로 반짝여 알린다. */
    var progFrac = next ? clamp((shop.coins - info.need) / (next.need - info.need), 0, 1) : 1;
    if (el.shop_box) el.shop_box.classList.toggle('near', !!next && progFrac >= 0.8);
    if (el.shop_next) {
      var remain = next ? Math.max(0, next.need - fin(shop.coins, 0)) : 0;
      var nextShort = next ? next.name.replace(/ 공방$/, '') : '';
      var nextTxt = !next
        ? '최고 등급 공방이에요 👑'
        : (progFrac >= 0.8
          ? ('✨ 🪙' + remain + '만 더 → Lv.' + next.lv + ' ' + nextShort)
          : ('다음 Lv.' + next.lv + ' ' + next.icon + ' ' + nextShort + '까지 🪙' + remain));
      if (el.shop_next.textContent !== nextTxt) el.shop_next.textContent = nextTxt;
    }
    var flash = (shop.flash && R && shop.flash.round === R) ? shop.flash : null;
    var pf = patienceFrac();
    var queueHtml = queueRounds().map(function (item, pos) {
      if (!item) {
        return '<li class="cust empty"><span class="cust-face">·</span><span class="cust-main">' +
          '<b class="cust-order">마지막 주문</b><span class="cust-label">줄이 곧 끝나요</span>' +
          '<span class="patience"><i style="width:0%"></i></span></span></li>';
      }
      var seed = (S.stageIdx >= 0 ? S.stageIdx * 13 : 0) + item.idx;
      var c = CUST_FACES[((seed % CUST_FACES.length) + CUST_FACES.length) % CUST_FACES.length];
      var front = pos === 0;
      var cls = 'cust' + (front ? ' front' : '');
      var label, width, mood = '', extraStyle = '';
      var annoyed = S.t < shop.annoyedUntil;
      if (front && flash && flash.kind === 'served') {
        cls += ' served';
        label = flash.upgraded ? '공방이 커졌어요! 🎉' : '감사해요! +' + flash.gain + '🪙';
        width = 100;
        mood = '😋';
      } else if (front && flash && flash.kind === 'timeout') {
        cls += ' timeout';
        label = '인내심이 다했어요…';
        width = 0;
        mood = '😢';
      } else if (front && flash && flash.kind === 'missed') {
        cls += ' missed';
        label = '정답을 놓쳤어요…';
        width = Math.round(pf * 100);
        mood = '😢';
      } else if (front) {
        if (annoyed) cls += ' annoyed';
        if (pf < 0.3) cls += ' low'; else if (pf < 0.6) cls += ' mid';
        label = patienceLabel();
        width = Math.round(pf * 100);
        /* 표정 배지 — 인내심이 줄수록, 오답 직후일수록 얼굴에 드러난다 */
        mood = annoyed ? '💢' : (pf < 0.3 ? '💦' : '');
      } else {
        label = pos === 1 ? '다음 손님' : '대기 중';
        width = 100; /* 아직 차례가 아니라 인내심은 가득 찬 상태로 기다린다 */
        /* 뒤 손님들도 반응한다 — 서빙/업그레이드엔 차례로 환호, 오답엔 움찔.
           일회성 애니메이션이라 클래스가 남아도 다음 syncShop에서 갈린다. */
        if (flash && flash.kind === 'served') cls += ' cheer';
        else if (annoyed) cls += ' flinch';
        if (cls.indexOf('cheer') >= 0 || cls.indexOf('flinch') >= 0) {
          extraStyle = ' style="--d:' + (pos * 0.09).toFixed(2) + 's"';
        }
      }
      return '<li class="' + cls + '"' + extraStyle + ' aria-label="' + (front ? '서빙 중인 손님' : (pos + 1) + '번째 손님') +
        ' 주문 ' + esc(item.rd.ex) + '">' +
        '<span class="cust-face" style="--face-bg:' + c.bg + '">' + c.face +
        '<i class="cust-mood" aria-hidden="true">' + mood + '</i></span>' +
        '<span class="cust-main"><b class="cust-order">' + esc(item.rd.ex) + '</b>' +
        '<span class="cust-label">' + esc(label) + '</span>' +
        '<span class="patience" role="progressbar" aria-label="인내심" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + width + '">' +
        '<i style="width:' + width + '%"></i></span></span></li>';
    }).join('');
    /* syncHud가 한 이벤트에서 두 번 불리는 경로(보스 서빙·긴급 수리 등)에서
       같은 줄을 다시 그리며 애니메이션을 재시작하던 것을 막는다. 건너뛸 때는
       syncPatience가 게이지·라벨만 현재값으로 다시 맞춘다. */
    if (queueHtml === shopQueueHtml && shopEls.front) { syncPatience(); return; }
    shopQueueHtml = queueHtml;
    el.cust_queue.innerHTML = queueHtml;
    shopEls.front = el.cust_queue.querySelector('.cust.front');
    shopEls.bar = shopEls.front ? shopEls.front.querySelector('.patience i') : null;
    shopEls.barWrap = shopEls.front ? shopEls.front.querySelector('.patience') : null;
    shopEls.label = shopEls.front ? shopEls.front.querySelector('.cust-label') : null;
    shopEls.mood = shopEls.front ? shopEls.front.querySelector('.cust-mood') : null;
  }
  /* 매 프레임 앞 손님 게이지만 갱신 — 제한시간과 같은 pT 시계(멈춤 공유)를
     쓰되 분모는 팁 기준이라, 게이지는 HUD 남은 초보다 먼저 빌 수 있다. */
  function syncPatience() {
    if (!S || !S.shop || !R || R.done || !shopEls.front || !shopEls.bar) return;
    var pf = patienceFrac();
    shopEls.bar.style.width = (pf * 100).toFixed(1) + '%';
    if (shopEls.barWrap) {
      var av = Math.round(pf * 100);
      if (shopEls.barWrap._av !== av) { shopEls.barWrap._av = av; shopEls.barWrap.setAttribute('aria-valuenow', String(av)); }
    }
    shopEls.front.classList.toggle('low', pf < 0.3);
    shopEls.front.classList.toggle('mid', pf >= 0.3 && pf < 0.6);
    shopEls.front.classList.toggle('annoyed', S.t < S.shop.annoyedUntil);
    if (shopEls.mood) {
      var moodNow = (S.t < S.shop.annoyedUntil) ? '💢' : (pf < 0.3 ? '💦' : '');
      if (shopEls.mood.textContent !== moodNow) shopEls.mood.textContent = moodNow;
    }
    if (shopEls.label) {
      var txt = patienceLabel();
      if (shopEls.label.textContent !== txt) shopEls.label.textContent = txt;
    }
  }
  function rememberShopBest() {
    if (!run || !run.shop) return;
    var b = save.shopBest || { coins: 0, level: 1 };
    if (run.shop.coins > b.coins || run.shop.level > b.level) {
      save.shopBest = { coins: Math.max(b.coins, run.shop.coins), level: Math.max(b.level, run.shop.level) };
      writeSave();
    }
  }

  /* ----------------------------------------------------------------- state */
  var screen = 'title';
  var mode = 'campaign';
  var S = null;       /* 현재 판 */
  var R = null;       /* 현재 라운드 */
  var run = null;     /* 세션 기록 */
  var lastTs = 0, rafId = 0;

  var view = { w: 360, h: 640, dpr: 1, tall: true };
  /* 검수용 — ?qa=freeze 로 벨트와 라운드 타이머를 멈춘다 (학생 화면에서는 영향 없음) */
  var QA_FREEZE = /[?&]qa=freeze/.test(location.search);
  var QA_SLOW = /[?&]qa=slow/.test(location.search);
  var QA_AUTO = /[?&]qaAuto=1/.test(location.search);
  var QA_STAGE = (function () {
    var m = /[?&]stage=(\d+)/.exec(location.search);
    return m ? Math.max(0, Math.min(D.stages.length - 1, parseInt(m[1], 10) - 1)) : 2;
  })();

  /* --------------------------------------------------------------- 화면 전환 */
  /* 영역 C — 키보드 흐름: 화면이 바뀌면 포커스를 새 화면의 주 동작으로 옮긴다.
     숨은 화면의 버튼에 포커스가 남아 Enter가 그 버튼을 다시 누르는 일을 막고,
     플레이 화면에서는 게임 영역(stage, tabindex=-1)에 포커스를 둬 숫자·Enter
     조작이 바로 먹게 한다. 첫 타이틀 표시(부트)에서는 포커스를 빼앗지 않는다. */
  var showCount = 0;
  var screenEls = document.querySelectorAll('.screen'); /* 정적 DOM — 전환마다 다시 찾지 않는다 */
  function focusEl(elm) {
    if (!elm || !elm.focus) return;
    try { elm.focus({ preventScroll: true }); } catch (e) { try { elm.focus(); } catch (e2) {} }
  }
  function focusStage() { focusEl(el.stage); }
  function show(name) {
    showCount++;
    screen = name;
    for (var i = 0; i < screenEls.length; i++) screenEls[i].classList.toggle('on', screenEls[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      document.body.classList.remove('fever');
      /* 화면을 옮기면 남은 연출(토스트·콤보·피드백·일시정지)을 지운다 — 다음 화면에 잔상이 남지 않게 */
      if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
      if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; }
      clearTimeout(fbTimer);
      if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
      if (el.pause) el.pause.classList.remove('on');
      clearWrongPause();
      if (el.help) el.help.classList.remove('on');
      if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
      if (el.hud_combo) el.hud_combo.className = 'combo-pill';
      if (S) { S.banner = null; S.upFx = null; } /* 배너·업그레이드 연출이 다음 화면으로 넘어가지 않게 */
      /* 업그레이드 팝·점수/코인 bump·주문 카드 진입 클래스가 남아 있으면
         돌아왔을 때 display 복원과 함께 애니메이션이 재생된다 — 타이머까지 정리 */
      if (el.shop_box) { clearTimeout(el.shop_box._upT); el.shop_box.classList.remove('upgraded'); }
      if (el.shop_coins) el.shop_coins.classList.remove('bump');
      if (el.hud_score) el.hud_score.classList.remove('bump');
      if (el.order) el.order.classList.remove('in');
      helpReturnFocus = null;
      tickLast = -1;
      /* 드래그 중 화면을 떠나면 칩이 drag 상태로 굳는다 — 일시정지와 같은 자리로 되돌린다 */
      if (R && R.drag && R.drag.t) {
        var dragT = R.drag.t;
        if (R.d.k === 'merge') { dragT.state = 'bench'; dragT.x = dragT.hx; dragT.y = dragT.hy; }
        else if (R.d.k === 'scale') { dragT.state = 'belt'; }
      }
      if (R) { R.sel = null; R.drag = null; }
      paused = false; helpPaused = false;
    }
    if (name === 'play') { layout(); }
    else if (name === 'title') { sizeTitle(); } /* 숨은 동안 바뀐 창 크기를 보이는 순간 다시 잰다 */
    if (showCount > 1) {
      if (name === 'play') focusStage();
      else if (name === 'intro') focusEl(el.btn_intro_go);
      else if (name === 'clear') focusEl(el.btn_clear_next);
      else if (name === 'report') focusEl(el.btn_report_again);
      else if (name === 'title') focusEl(el.btn_start);
    }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}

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

  /* =====================================================================
     영역 E — 셰프봇·보스 반응 연출 + 피버·콤보 체감
     기존 스프라이트는 그대로 두고 절차적 연출(점프·스쿼시·흔들림·말풍선·
     하트/땀/불꽃 파티클·배너)만 얹는다. prefers-reduced-motion이면
     움직임·파티클을 줄이고 말풍선·텍스트만 남긴다.
     ===================================================================== */
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var CHEF_HAPPY = ['좋아! 딱 맞아!', '완벽한 서빙이야!', '그렇지! 바로 그거야!', '맛있게 완성!'];
  var CHEF_OOPS = ['앗, 다시 보자!', '괜찮아, 한 번 더!', '음… 어디가 달랐을까?', '침착하게 다시!'];
  var BOSS_TAUNT = ['흥, 그 정도로는 안 돼!', '내 믹서는 멈추지 않아!', '거품이 더 필요하겠군!', '후후, 아깝네!'];
  var BOSS_HURT = ['아야!', '윽, 정확하군…', '내 거품이…!', '으윽!'];

  function rxState() {
    if (!S) return null;
    if (!S.rx) S.rx = { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 };
    return S.rx;
  }
  function chefPoint() {
    var g = geom();
    var ch = view.h * (view.tall ? 0.17 : 0.34);
    return { x: g.chef.x, y: g.chef.y + ch * 0.10, ch: ch };
  }
  /* 모양 파티클 — burst()(다이아)와 별도로 하트·땀방울·불꽃·스파크를 뿌린다 */
  function emitFx(x, y, n, shape, colors) {
    if (!S || RM) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 26 + Math.random() * 90;
      S.parts.push({
        x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp * 0.7,
        vy: shape === 'drop' ? (-24 - Math.random() * 60) : (-58 - Math.random() * 104),
        life: 0, max: 0.65 + Math.random() * 0.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: shape === 'heart' ? 5 + Math.random() * 4 : 3 + Math.random() * 4,
        spin: Math.random() * 6, shape: shape,
        g: shape === 'heart' ? -0.10 : (shape === 'flame' ? -0.22 : (shape === 'drop' ? 0.55 : 0.30))
      });
    }
  }
  /* 서빙 코인이 캔버스에서 위쪽 코인 카운터(shop-coins)로 날아간다 —
     '서빙 → 코인 → 공방 성장'이 한눈에 이어지는 연결 연출. 입력은 막지 않는다. */
  function coinFlyFx(x, y, n) {
    if (!S || RM) return;
    var tx = 34, ty = -14; /* 카운터 위치를 못 재면 왼쪽 위로 */
    try {
      var cr = el.cv.getBoundingClientRect(), sr = el.shop_coins.getBoundingClientRect();
      if (cr.width > 0 && sr.width > 0) {
        tx = (sr.left + sr.width / 2 - cr.left) * (view.w / cr.width);
        ty = (sr.top + sr.height / 2 - cr.top) * (view.h / cr.height);
      }
    } catch (e) {}
    for (var i = 0; i < n; i++) {
      S.parts.push({
        x: x + (Math.random() - 0.5) * 30, y: y - 6 + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 90, vy: -70 - Math.random() * 70,
        life: 0, max: 1.15, delay: i * 0.07,
        color: '#ffc53d', r: 6 + Math.random() * 3,
        spin: Math.random() * 6, shape: 'coin', g: 0,
        tx: tx, ty: ty, homing: true
      });
    }
  }
  /* 업그레이드 색종이 — 천장 가랜드에서 천천히 떨어진다(플레이 영역을 가리지 않게 옅고 짧게) */
  function confettiFx(n) {
    if (!S || RM) return;
    var cols = ['#ffc53d', '#ff8fa3', '#8fd8c9', '#7ec8ff', '#c9a7ff', '#ff9f43'];
    for (var i = 0; i < n; i++) {
      S.parts.push({
        x: Math.random() * view.w, y: -8 - Math.random() * view.h * 0.10,
        vx: (Math.random() - 0.5) * 46, vy: 34 + Math.random() * 62,
        life: 0, max: 1.5 + Math.random() * 0.7, delay: Math.random() * 0.25,
        color: cols[Math.floor(Math.random() * cols.length)],
        r: 3.4 + Math.random() * 3, spin: Math.random() * 6,
        shape: 'confetti', g: 0.16
      });
    }
  }
  /* mood: happy(기쁨 점프) · oops(당황 흔들림) · fever(불꽃) · cheer(환호) · upgrade(업그레이드 환호) · nod(작은 끄덕임) */
  function chefReact(mood, bubble, dur) {
    var rx = rxState();
    if (!rx) return;
    rx.mood = mood;
    rx.dur = dur || 0.9;
    rx.t = rx.dur;
    if (bubble) { rx.bubble = bubble; rx.bubbleT = Math.max(1.15, rx.dur + 0.35); }
    var cp = chefPoint();
    if (mood === 'happy' || mood === 'cheer' || mood === 'upgrade') {
      emitFx(cp.x, cp.y - cp.ch * 0.74, mood === 'happy' ? 7 : 14, 'heart', ['#ff8fa3', '#ffd166', '#8fd8c9']);
      if (mood === 'upgrade') emitFx(cp.x, cp.y - cp.ch * 0.55, 10, 'spark', ['#ffc53d', '#ffe681', '#ff8fa3']);
    } else if (mood === 'oops') {
      emitFx(cp.x, cp.y - cp.ch * 0.88, 6, 'drop', ['#7cc7ff', '#bfe6ff']);
    } else if (mood === 'fever') {
      emitFx(cp.x, cp.y - cp.ch * 0.45, 16, 'flame', ['#ffc53d', '#ff9f43', '#e0539a']);
    }
  }
  function bossSay(txt, dur) {
    if (S && S.boss) { S.boss.speech = txt; S.boss.speechT = dur || 1.6; }
  }
  /* 스테이지 전환 배너 — 입력을 막지 않는 캔버스 리본(1.55초) */
  function stageBanner(title, sub, kind) {
    if (!S) return;
    S.banner = { t: 0, dur: RM ? 0.95 : 1.55, title: title, sub: sub || '', kind: kind || 'stage' };
    if (!RM) {
      var g = geom();
      burst(g.cx, view.h * 0.30, kind === 'boss' ? 26 : 18,
        kind === 'boss' ? ['#c86bd8', '#ff8fa3', '#ffd166'] : ['#ffd166', '#8fd8c9', '#7cc7ff', '#ff9f43'], 1.15);
    }
  }

  /* ---------------------------------------------------------------- 일시정지
     교실에서 잠깐 멈추고 싶을 때 — ✕ · Esc · 앱 전환으로 연다.
     멈추는 동안 라운드 제한 시간·타임어택 카운트다운·벨트가 모두 멈춘다. */
  var paused = false, helpPaused = false;
  function pauseText() {
    if (!el.pause_meta) return;
    var st = D.stages[S && S.stageIdx >= 0 ? S.stageIdx : 0];
    var bits = [];
    if (S && mode === 'campaign') bits.push((st.badge || '') + ' ' + st.name);
    else bits.push(mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    if (S && S.rounds.length) bits.push(mode === 'campaign'
      ? ('주문 ' + Math.min(S.roundIdx + 1, S.rounds.length) + ' / ' + S.rounds.length)
      /* 타임어택·무한은 roundIdx가 풀 안에서 순환하므로 끝낸 주문 수로 센다 */
      : ('주문 ' + ((run ? run.total : 0) + (R && R.done ? 0 : 1)) + '번째'));
    if (S) bits.push('점수 ' + S.score);
    if (S && S.shop) bits.push('🪙 ' + S.shop.coins + ' · 공방 Lv.' + S.shop.level);
    if (S && mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.timeLeft) + '초');
    else if (S && mode === 'endless') bits.push('하트 ' + Math.max(0, S.hp));
    el.pause_meta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (wrongHold) return; /* 오답 카드·카운트다운 중에는 확인 버튼으로만 재개 */
    if (on) {
      if (!S || !R || screen !== 'play' || !el.pause) return;
      pauseText();
      syncPauseSound();
      el.pause.classList.add('on');
      paused = true;
      if (R.drag && R.drag.t) {
        var dt0 = R.drag.t;
        if (R.d.k === 'merge') { dt0.state = 'bench'; dt0.x = dt0.hx; dt0.y = dt0.hy; }
        else if (R.d.k === 'scale') { dt0.state = 'belt'; }
      }
      R.sel = null; R.drag = null;
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
      focusEl(el.btn_pause_resume);
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      lastTs = 0; /* 멈춘 동안 흐른 실제 시각이 dt로 넘어오지 않게 */
      if (SFX.bgm) SFX.bgm('resume');
      if (screen === 'play') focusStage(); /* 숫자·Enter 조작이 바로 이어지게 */
    }
  }
  /* ------------------------------------------------------- 오답 일시정지 카드 (D)
     틀리면 벨트·타이머를 멈추고(기존 paused 재사용) 고른 답 vs 정답 + 오개념 설명을
     보여준다. 확인 → 3·2·1 카운트다운 → 재개. 전용 클래스만 쓰고(.feed 재활용 금지)
     오버레이·카드·버튼에 pointer-events:auto를 명시했다(index.html). */
  var wrongHold = false, wrongCounting = false, wrongTimer = 0, wrongResumeFn = null;
  function clearWrongPause() {
    clearTimeout(wrongTimer); wrongTimer = 0;
    var was = wrongHold;
    wrongHold = false; wrongCounting = false; wrongResumeFn = null;
    if (el.wrong_pause) el.wrong_pause.classList.remove('on');
    if (el.wrong_card) el.wrong_card.style.display = '';
    if (el.wrong_count) { el.wrong_count.classList.remove('on'); el.wrong_count.textContent = ''; }
    if (was) { paused = false; lastTs = 0; }
  }
  /* 오답 설명 맥락화 — data.js의 오개념 note는 일반 원칙이라 예시 숫자가 지금
     주문과 다를 수 있다(예: 주문 a×b인데 note는 3×a). note 문구는 그대로 두고,
     그 앞에 지금 주문의 식·숫자로 조합한 '왜 틀렸는지' 한 줄 비교를 붙인다. */
  function wrongShortEx(rd) {
    return (rd && rd.ex && rd.ex.length <= 20 && !/[가-힣]/.test(rd.ex)) ? rd.ex : null;
  }
  function wrongAssign(rd) { /* 'x = 4 일 때의 값은?' → 'x = 4' */
    var m = rd && rd.ask ? /^(.+?) 일 때/.exec(rd.ask) : null;
    return m ? m[1] : null;
  }
  function wrongWhy(code, chosen, correct) {
    var rd = R && R.d ? R.d : null;
    if (!rd) return '내 답 ' + chosen + '와 정답 ' + correct + '를 비교해 보세요.';
    var ex = wrongShortEx(rd), exRef = ex ? "'" + ex + "'" : '이번 주문';
    if (/^시간 초과/.test(chosen || '')) {
      return '시간 안에 고르지 못했어요. ' + exRef + '의 정답은 ' + correct + '예요.';
    }
    if (rd.k === 'scale') {
      var eq = R.cur ? R.cur.l + ' = ' + R.cur.r : rd.ex;
      var step = rd.steps && rd.steps[R.step];
      var next = step ? ' → ' + step.l + ' = ' + step.r : '';
      if (code === 'sign-flip') {
        return '지금 저울 ' + eq + '에서 내 칩 ' + chosen + '은(는) 부호가 달라 붙은 수를 없애지 못해요. '
          + correct + '를 양변에 해야 해요' + next + '.';
      }
      if (code === 'wrong-inverse') {
        return '지금 저울 ' + eq + '에서 내 칩 ' + chosen + '은(는) 거꾸로예요. '
          + correct + '를 양변에 해야 x만 남아요' + next + '.';
      }
      return '지금 저울 ' + eq + '에서는 ' + chosen + ' 차례가 아니에요. 먼저 '
        + correct + '를 양변에 해요' + next + '.';
    }
    if (rd.k === 'merge') {
      var alt = String(correct || '').replace(/^예: /, '');
      /* correct는 붙일 짝 예시(↔ 포함)일 수도, 최종 정리 결과일 수도 있다 */
      return /↔/.test(alt)
        ? '내가 붙인 ' + chosen + '은(는) 합쳐지지 않아요. 대신 ' + alt + ' 쪽을 붙여 보세요.'
        : "'" + rd.ex + "'에서 내가 붙인 " + chosen + '은(는) 합쳐지지 않아요. 최종 정리는 ' + alt + '예요.';
    }
    /* pick */
    var assign = wrongAssign(rd);
    if (assign && ex) {
      var hint = {
        'coef-drop': '계수는 문자와 곱해요. 더하는 게 아니에요',
        'op-drop': '대입한 뒤의 +, − 계산까지 마저 해요',
        'sign-drop': '음수는 괄호째 넣고 부호를 챙겨요',
        'square-sign': '제곱은 괄호 안 부호까지, 괄호 밖 −는 그대로예요',
        'div-sign': '나눗셈 결과의 부호를 챙겨요',
        'pow-confuse': '제곱은 같은 수를 두 번 곱하는 거예요'
      }[code] || '대입한 식을 순서대로 계산해요';
      return exRef + '에 ' + assign + '를 넣은 값은 ' + correct + '예요. 내 답 ' + chosen
        + '와 비교해 보세요 — ' + hint + '.';
    }
    switch (code) {
      case 'add-confuse':
        return exRef + '는 곱셈이에요. 내 답 ' + chosen + '처럼 더하면 안 되고, ×를 생략한 ' + correct + '가 돼요.';
      case 'coef-order':
        return exRef + '에서 수는 문자 앞에 써요. 내 답 ' + chosen + '가 아니라 ' + correct + '예요.';
      case 'sym-keep':
        return exRef + '를 기호 없이 쓰면 ' + correct + '예요. 내 답 ' + chosen + '와 달라요.';
      case 'div-order':
        return ex
          ? exRef + '에서 나누는 수가 분모(아래)로 내려가요. 내 답 ' + chosen + '가 아니라 ' + correct + '예요.'
          : '문장을 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + '은(는) 나누는 쪽이 뒤집혔어요.';
      case 'one-omit':
        return exRef + '에서 계수 1은 쓰지 않아요(부호는 남아요). 내 답 ' + chosen + '가 아니라 ' + correct + '예요.';
      case 'pow-confuse':
        return ex
          ? exRef + '는 같은 문자를 곱한 거예요. 내 답 ' + chosen + '가 아니라 ' + correct + '예요.'
          : '문장을 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + '와 달라요.';
      case 'paren-miss':
        return exRef + '에서 나누는 대상은 괄호 전체예요. 내 답 ' + chosen + '처럼 한 항만 나누면 안 돼요. 정답은 ' + correct + '예요.';
      case 'story-sign':
        return '문장의 부호를 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + '은(는) 부호가 반대예요.';
      case 'story-order':
        return '문장의 순서를 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + '은(는) 순서가 달라요.';
      default:
        return exRef + '의 정답은 ' + correct + '예요. 내 답 ' + chosen + '와 어디가 다른지 비교해 보세요.';
    }
  }
  function wrongNoteText(code, chosen, correct, noteOverride) {
    var ci = codeInfo(code);
    var parts = [wrongWhy(code, chosen, correct)];
    if (noteOverride && noteOverride !== ci.note) parts.push(noteOverride);
    /* merge의 plan.note는 이미 지금 항으로 쓴 설명이라 일반 원칙을 겹치지 않는다 */
    if (ci.note && !(noteOverride && R && R.d && R.d.k === 'merge')) parts.push('원칙: ' + ci.note);
    return parts.join('\n');
  }
  /* 고른 답 vs 정답 행도 지금 주문 식으로 — 'a × b → a + b' vs 'a × b → ab' */
  function wrongRowText(chosen, correct) {
    var rd = R && R.d ? R.d : null;
    if (!rd || /^시간 초과/.test(chosen || '')) return [chosen, correct];
    if (rd.k === 'scale') {
      var step = rd.steps && rd.steps[R.step];
      return [chosen + ' (양변에)', correct + (step ? ' → ' + step.l + ' = ' + step.r : '')];
    }
    var ex = wrongShortEx(rd);
    if (rd.k === 'pick' && ex) {
      var assign = wrongAssign(rd);
      var lhs = ex + (assign ? ' (' + assign + ')' : '');
      return [lhs + ' → ' + chosen, lhs + ' → ' + correct];
    }
    return [chosen, correct];
  }
  function showWrongCard(code, chosen, correct, resumeFn, noteOverride) {
    if (!el.wrong_pause || screen !== 'play') return;
    var ci = codeInfo(code);
    var rows = wrongRowText(chosen, correct);
    el.wrong_chosen.textContent = rows[0] || '—';
    el.wrong_correct.textContent = rows[1] || '—';
    el.wrong_code.textContent = ci.label;
    el.wrong_note.style.whiteSpace = 'pre-line';
    el.wrong_note.textContent = wrongNoteText(code, chosen, correct, noteOverride);
    /* 작은 피드백 배지와 겹치지 않게 지운다 */
    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    wrongHold = true; wrongCounting = false; wrongResumeFn = resumeFn || null;
    paused = true;
    if (R) {
      /* 끌고 있던 칩·항이 drag 상태로 굳지 않게 제자리로 되돌린다
         (scale 칩을 끄는 중 키보드 오답이 나면 정답 칩이 영영 사라져
         시간초과까지 라운드가 막혔다 — 일시정지·화면전환과 같은 복원) */
      if (R.drag && R.drag.t) {
        var dragT = R.drag.t;
        if (R.d.k === 'merge') { dragT.state = 'bench'; dragT.x = dragT.hx; dragT.y = dragT.hy; }
        else if (R.d.k === 'scale') { dragT.state = 'belt'; }
      }
      R.sel = null; R.drag = null;
    }
    el.wrong_card.style.display = '';
    el.wrong_count.classList.remove('on'); el.wrong_count.textContent = '';
    el.wrong_pause.classList.add('on');
    SFX.play('wrongCard'); /* 카드 넘기는 소리 — 실패음 뒤에 작게 이어진다 */
    try { if (SFX.bgm) SFX.bgm('pause'); } catch (e) {}
    focusEl(el.wrong_ok); /* preventScroll — 확인 버튼으로 카드가 스크롤 점프하지 않게 */
  }
  function confirmWrong() {
    if (!wrongHold || wrongCounting) return; /* pointerdown+click 중복 방지 */
    wrongCounting = true;
    SFX.play('click');
    el.wrong_card.style.display = 'none';
    var n = 3;
    (function stepCount() {
      if (!wrongHold) return; /* 화면 전환으로 정리됐으면 중단 */
      if (n <= 0) {
        var fn = wrongResumeFn;
        clearWrongPause(); /* paused 해제 + 오버레이 제거 */
        /* 영역 A: 재개 직후 인내심 유예 — 오답 벌점에 더해 빈 벨트를
           기다리는 동안까지 팁이 깎이는 이중 손해를 막는다 */
        if (R && !R.done) R.grace = WRONG_GRACE;
        try { if (SFX.bgm) SFX.bgm('resume'); } catch (e) {}
        focusStage();
        if (fn) fn();
        return;
      }
      el.wrong_count.textContent = String(n);
      el.wrong_count.classList.remove('on');
      void el.wrong_count.offsetWidth;
      el.wrong_count.classList.add('on');
      SFX.play('countdown', { n: n });
      n--;
      wrongTimer = setTimeout(stepCount, 700);
    })();
  }
  function syncPauseSound() {
    if (!el.btn_pause_sound) return;
    var on = SFX.enabled();
    el.btn_pause_sound.textContent = on ? '🔊 켜짐' : '🔇 꺼짐';
    el.btn_pause_sound.classList.toggle('ghost', !on);
  }
  function syncSoundBtn() {
    var on = SFX.enabled();
    if (el.btn_sound) {
      el.btn_sound.textContent = on ? '🔊' : '🔇';
      el.btn_sound.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.btn_sound.setAttribute('aria-label', on ? '소리 켜짐, 눌러서 끄기' : '소리 꺼짐, 눌러서 켜기');
    }
    return on;
  }
  function toggleSound() {
    SFX.toggle();
    return syncSoundBtn();
  }
  function helpStageIdx() {
    if (S && S.stageIdx >= 0) return S.stageIdx;
    return Math.min(Math.max(0, save.stage || 0), D.stages.length - 1);
  }
  function fillHelp() {
    if (!el.help_formula) return;
    var st = D.stages[helpStageIdx()];
    el.help_formula.innerHTML =
      '<span class="hf-k">' + esc('지금 스테이지 · ' + (st.badge || '') + ' ' + st.short) + '</span>' +
      '<b>' + esc(st.concept) + '</b><br>' + st.tip;
  }
  var helpReturnFocus = null;
  function openHelp() {
    fillHelp();
    helpReturnFocus = document.activeElement;
    if (screen === 'play' && S && R && !paused) { helpPaused = true; setPaused(true); }
    el.help.classList.add('on');
    SFX.play('click');
    focusEl(el.btn_help_close);
  }
  function closeHelp() {
    el.help.classList.remove('on');
    if (helpPaused) { helpPaused = false; setPaused(false); return; } /* setPaused가 게임 영역으로 포커스 */
    if (el.pause && el.pause.classList.contains('on')) focusEl(el.btn_pause_help);
    else if (helpReturnFocus && helpReturnFocus.focus && document.contains(helpReturnFocus)) focusEl(helpReturnFocus);
    helpReturnFocus = null;
  }
  function restartStage() {
    setPaused(false);
    el.help.classList.remove('on');
    helpPaused = false;
    if (!S) { show('title'); paintTitleBest(); return; }
    SFX.play('click');
    if (mode === 'campaign' && run && run.mode === 'campaign') {
      /* 다시 시작한 판만 새로 센다 — 버린 판의 라운드 수는 리포트 분모에서 뺀다 */
      var ss = run && run.stageStats ? run.stageStats['s' + S.stageIdx] : null;
      if (ss) {
        run.firstTry = Math.max(0, run.firstTry - ss.firstTry);
        run.total = Math.max(0, run.total - ss.total);
        /* 서빙 수도 같이 빼야 한다 — 버린 판의 서빙이 남으면 리포트의 '서빙 5 / 정답 2/2'처럼 어긋난다 */
        run.correct = Math.max(0, run.correct - (ss.correct || 0));
        delete run.stageStats['s' + S.stageIdx];
      }
      /* 버린 판의 오개념·시도·최대 콤보도 같이 되돌린다 — 분모(total)만 빼고
         오개념이 남으면 리포트의 실수 횟수가 주문 수와 어긋난다 */
      if (S.missStart) { run.misses = {}; Object.keys(S.missStart).forEach(function (c) { run.misses[c] = S.missStart[c]; }); }
      run.attempts = S.attemptStart || 0;
      run.maxCombo = S.maxComboStart || 0;
      run.carry = S.scoreStart || 0;
      /* 버린 판에서 번 코인도 같이 되돌린다 — 점수(run.carry)와 같은 규칙 */
      if (S.shopStart && run.shop) {
        run.shop.coins = S.shopStart.coins;
        run.shop.level = S.shopStart.level;
        run.shop.served = S.shopStart.served;
        run.shop.tips = S.shopStart.tips;
        run.shop.flash = null;
      }
      startStage(S.stageIdx);
    } else newRun(mode, 0);
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function layout() {
    pausedDirty = true; /* 멈춘 화면이라도 크기가 바뀌면 한 번은 다시 그린다 */
    var maxW = Math.max(280, fin(document.documentElement.clientWidth, 372) - 12);
    var cw = Math.min(fin(el.cabinet.clientWidth, 0) || 360, maxW);
    var ch = Math.max(240, (fin(el.cabinet.clientHeight, 0) || 520) - 6);
    var vw = fin(window.innerWidth, cw);
    var asp;
    if (vw >= 1024) asp = clamp(cw / ch, 1.28, 1.72);
    else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.42 : 0.78;
    else asp = 0.5625;
    var w = cw, h = w / asp;
    if (h > ch) { h = ch; w = h * asp; }
    w = Math.round(fin(w, 360)); h = Math.round(fin(h, 520));
    /* 같은 크기로 다시 부르면(전환·라운드 시작마다 layout이 겹친다) 캔버스
       재할당·스타일 쓰기를 건너뛴다 — width 대입은 같은 값이어도 캔버스를 지운다 */
    if (el.wrap.style.width !== w + 'px') el.wrap.style.width = w + 'px';
    if (el.wrap.style.height !== h + 'px') el.wrap.style.height = h + 'px';

    var dpr = Math.min(2, fin(window.devicePixelRatio, 0) || 1);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (el.cv.width !== pw || el.cv.height !== ph) {
      el.cv.width = pw;
      el.cv.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    view.w = w; view.h = h; view.dpr = dpr;
    view.tall = asp < 0.95;
    /* 배경 매핑을 먼저 확정 — geom()이 그리기 전에도 정확한 좌표를 얻도록 */
    A.tallMode = view.tall;
    A.map = A.mapFor(w, h, view.tall);

    if (R) layoutRound();
  }

  function sizeTitle() {
    if (!tctx || !el.cv_title || !el.cv_title.parentNode) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(fin(box.width, 0)), h = Math.round(fin(box.height, 0));
    if (!w || !h) return; /* 숨은 화면(0×0)에서는 기존 크기를 건드리지 않는다 */
    var dpr = Math.min(2, fin(window.devicePixelRatio, 0) || 1);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (el.cv_title.width !== pw || el.cv_title.height !== ph) {
      el.cv_title.width = pw;
      el.cv_title.height = ph;
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    el.cv_title._w = w; el.cv_title._h = h;
  }

  /* ------------------------------------------------------------- 좌표 계산 */
  function geom() {
    var W = view.w, H = view.h, an = A.anchor();
    var counter = A.iu(0.5, an.counter);
    var belt = A.iu(0.5, an.belt);
    var oven = A.iu(an.oven[0], an.oven[1]);
    var chef = A.iu(an.chef[0], an.chef[1]);
    var g = {
      W: W, H: H, an: an,
      cx: W / 2,
      benchY: counter.y - H * 0.012,
      beltY: belt.y,
      oven: oven,
      chef: chef,
      chipH: clamp(H * (view.tall ? 0.070 : 0.088), 36, 74),
      tokenH: clamp(H * (view.tall ? 0.082 : 0.094), 40, 76)
    };
    g.chipH = Math.min(g.chipH, W * 0.20);
    g.tokenH = Math.min(g.tokenH, W * 0.21);
    return g;
  }

  /* =====================================================================
     세션 · 라운드
     ===================================================================== */

  function stageStat() {
    var idx = S ? S.stageIdx : -1;
    var key = idx >= 0 ? 's' + idx : 'all';
    if (!run.stageStats[key]) {
      var st = idx >= 0 ? D.stages[idx] : null;
      run.stageStats[key] = {
        badge: st ? st.badge : '', name: st ? st.short : '연습',
        firstTry: 0, total: 0, correct: 0, order: idx >= 0 ? idx : 99
      };
    }
    return run.stageStats[key];
  }

  function newRun(m, stageIdx) {
    mode = m;
    /* 4회차 B: 판을 시작하기 전 개인 최고를 찍어 둔다 — 클리어마다 best가
       중간 누적 점수로 덮여서, 리포트 시점에는 신기록 여부를 알 수 없기 때문 */
    var prevSlot = save[m === 'timeattack' ? 'timeattack' : (m === 'endless' ? 'endless' : 'best')] || {};
    run = {
      mode: m, startAt: Date.now(), elapsedMs: 0, prevBest: prevSlot.score || 0,
      stages: [], stageStats: {}, misses: {}, savedMisses: {}, attempts: 0, correct: 0, firstTry: 0, total: 0,
      cleared: false, maxCombo: 0, shop: freshShop()
    };
    if (m === 'campaign') {
      startStage(stageIdx || 0);
    } else {
      var all = [];
      D.stages.forEach(function (st) { all = all.concat(st.rounds); });
      S = {
        mode: m, stageIdx: -1,
        rounds: shuffle(all), roundIdx: -1,
        hp: 3, maxHp: 3, speed: 1, t: 0,
        score: 0, combo: 0, maxCombo: 0, fever: 0,
        parts: [], texts: [], rings: [], shake: 0, flash: 0,
        rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
        timeLeft: m === 'timeattack' ? 60 : 0,
        boss: null, ovenHot: 0, shop: run.shop
      };
      S.roundIdx = 0;
      show('play');
      layout();
      startRound(0);
      syncHud();
      SFX.play('start');
      stageBanner(m === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 웨이브',
        m === 'timeattack' ? '60초 동안 주문을 최대한 서빙해요' : '하트 3개 · 벨트가 점점 빨라져요', 'stage');
      chefReact('cheer', '', 1.0);
    }
  }

  function startStage(idx) {
    var st = D.stages[idx];
    S = {
      mode: 'campaign', stageIdx: idx,
      rounds: st.rounds, roundIdx: 0,
      hp: 5, maxHp: 5, speed: 1, t: 0,
      score: (run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, fever: 0,
      parts: [], texts: [], rings: [], shake: 0, flash: 0,
      rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
      timeLeft: 0,
      boss: st.boss ? { hp: st.rounds.length, max: st.rounds.length, hpShow: st.rounds.length,
        hit: 0, dead: 0, deadT: 0, intro: 1, taunt: 0, enraged: false, speech: '', speechT: 0, emit: 0 } : null,
      ovenHot: 0,
      roundLimit: 0,
      /* 코인·공방 레벨은 스테이지를 넘어 이어진다(점수 carry와 같은 흐름) */
      shop: (run && run.shop) ? run.shop : freshShop()
    };
    if (run && !run.shop) run.shop = S.shop;
    S.shop.flash = null;
    /* S.t는 스테이지마다 0으로 돌아가므로, 이전 스테이지 시각으로 찍힌
       annoyedUntil을 지우지 않으면 새 스테이지 내내 손님이 찡그린다 */
    S.shop.annoyedUntil = 0;
    S.shopStart = { coins: S.shop.coins, level: S.shop.level, served: S.shop.served, tips: S.shop.tips };
    /* 4회차 B: 점수는 스테이지를 넘어 누적되므로, 클리어 화면에서 이번 스테이지
       몫과 누적 몫을 갈라 보여 주려면 시작값을 찍어 둬야 한다 (오개념도 마찬가지) */
    S.scoreStart = S.score;
    S.missStart = {};
    if (run && run.misses) Object.keys(run.misses).forEach(function (c) { S.missStart[c] = run.misses[c]; });
    S.attemptStart = run ? (run.attempts || 0) : 0;
    S.maxComboStart = run ? (run.maxCombo || 0) : 0;
    show('play');
    layout();
    startRound(0);
    syncHud();
    if (st.boss) { SFX.play('bossSpawn'); if (SFX.bgm) SFX.bgm('boss'); }
    else SFX.play('start');
    /* 스테이지 전환 연출 — 배너 리본 + 셰프 환호, 보스는 낙하 등장 + 위협 대사 */
    stageBanner((st.badge ? st.badge + ' ' : '') + st.name,
      st.boss ? '믹서 골렘이 주문을 막고 있어요!' : st.concept, st.boss ? 'boss' : 'stage');
    if (st.boss) {
      bossSay('내 믹서를 멈출 수 있을까?', 2.1);
      chefReact('cheer', '', 1.2);
      if (!RM) S.shake = Math.max(S.shake, 0.55);
    } else {
      chefReact('cheer', '', 1.0);
    }
  }

  function startRound(idx) {
    clearWrongPause();
    S.roundIdx = idx;
    var rd = S.rounds[idx];
    R = {
      d: rd, t: 0, pT: 0, grace: 0, done: false, served: false, mistakes: 0, tries: 0,
      belt: [], tokens: [], chips: [], bullets: [],
      cur: null, step: 0,
      flyT: 0, drag: null, sel: null, flashT: 0
    };
    S.roundLimit = 0;
    /* pick은 별도 제한 시간을 두지 않는다 — 정답 칩이 벨트를 떠나는 순간이 곧 마감이다 */
    if (mode === 'campaign' && rd.k !== 'pick') S.roundLimit = rd.k === 'scale' ? 30 + rd.steps.length * 8 : 26;
    if (QA_FREEZE) S.roundLimit = 0;

    if (rd.k === 'pick') setupPick();
    else if (rd.k === 'merge') setupMerge();
    else setupScale();

    /* 지난 라운드의 피드백·콤보·토스트가 새 라운드로 넘어오지 않게 여기서 지운다 */
    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
    if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; }
    tickLast = -1;

    layoutRound();
    syncOrder();
    syncHud();
    /* 새 주문 카드가 톡 튀어 들어온다 (라운드 전환 체감) */
    if (el.order) { el.order.classList.remove('in'); void el.order.offsetWidth; el.order.classList.add('in'); }
    /* 타이머바·시간 표시가 붙었다 빠지면 캐비닛 높이가 달라진다 — 캔버스 크기를 한 번 더 맞춘다 */
    layout();
    document.body.classList.remove('fever');
    if (S.fever > 0) document.body.classList.add('fever');
  }

  /* ------------------------------------------------------------------ pick
     벨트 속도전: 후보 칩이 오른쪽에서 한 번만 지나가 왼쪽 출구로 사라진다.
     정답만 담고 오답은 그냥 보내야 한다. 오답을 담으면 −40점,
     정답이 출구를 빠져나가면 그 주문은 실패로 누적된다(missPick). */
  function setupPick() {
    var rd = R.d;
    var opts = shuffle(rd.opts);
    R.beltSpeedNow = 0;
    /* 영역 A(3회차) 벨트 체감 상태 — 전부 위치·순서만으로 정해진다.
       passStreak: 오답을 담지 않고 흘려보낸 연속 횟수(피드백 문구용),
       gateFlash: 오답 통과 순간 출구가 초록으로 번쩍이는 잔상(초).
       정답 칩을 따로 표시하지 않으므로 답이 새지 않고, 인내심 시계
       (R.pT)·팁·제한 시간은 건드리지 않는다. */
    R.passStreak = 0;
    R.gateFlash = 0;
    R.belt = opts.map(function (o, i) {
      return {
        id: 'b' + i, label: o.t, ok: !!o.ok, code: o.c || rd.code,
        /* seq = 벨트에 실리는 순서. off = 칩 중심의 가로 위치(화면 너비 비율) */
        seq: i, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 22,
        cool: 0, alpha: 1, state: 'belt', pop: 0, hit: 0, passed: false,
        warned: false /* 출구 임박 틱을 이미 냈는가(칩마다 한 번) */
      };
    });
  }

  /* 칩이 왼쪽 출구를 완전히 빠져나가기까지 남은 시간(초) — 위치와 현재
     벨트 속도만으로 계산한다. 정답·오답을 가리지 않으므로, 출구 임박
     경고가 곧 정답 표시가 되는 일이 없다. 속도가 0(검수 freeze 등)이면
     Infinity가 되어 시간 기준 경고만 꺼지고 위치 기준은 남는다. */
  function pickExitEta(it, G) {
    var sp = (R && R.beltSpeedNow > 0) ? R.beltSpeedNow : pickBeltSpeed(G);
    if (!(sp > 1)) return Infinity;
    return Math.max(0, (it.x + it.w / 2) / sp);
  }
  /* 출구 임박도 0~1 — 시간(2.2초 전부터)과 위치(화면 왼쪽 24%부터) 중
     먼저 차오르는 쪽을 쓴다. 느린 초반 벨트에서는 시간만 보면 칩이
     반쯤 빠져나간 뒤에야 경고가 뜨고, 빠른 후반에서는 위치만 보면
     반응할 시간이 모자라기 때문이다. */
  function pickExitUrg(it, G, eta) {
    return clamp(Math.max(1 - eta / 2.2, 1 - it.x / (G.W * 0.24)), 0, 1);
  }
  function pickExitCritical(it, G, eta) {
    return eta <= 1.0 || it.x <= G.W * 0.11;
  }
  /* 아직 화면에 얼굴을 내밀지 않은 다음 칩과 그 도착까지의 시간.
     라벨·정답 여부는 보지 않는다 — 진입 예고는 개수와 거리만 알린다.
     (라벨을 미리 보여 주면 인내심이 멈춘 구간에 답을 읽어 팁이 부풀므로
     예고는 '몇 개가, 얼마나 곧 오는가'까지만 한다.) */
  function pickNextWaiting(G) {
    var next = null, count = 0, entering = false;
    R.belt.forEach(function (c) {
      if (c.state !== 'belt') return;
      if (c.x - c.w / 2 > G.W) { count++; if (!next || c.x < next.x) next = c; }
      else if (c.x + c.w / 2 > G.W) entering = true;
    });
    var eta = Infinity;
    if (next) {
      var sp = (R.beltSpeedNow > 0) ? R.beltSpeedNow : pickBeltSpeed(G);
      if (sp > 1) eta = Math.max(0, (next.x - next.w / 2 - G.W) / sp);
    }
    return { next: next, count: count, entering: entering, eta: eta };
  }

  /* 벨트 속도(화면 너비/초, 램프 제외 명목값). 캠페인 초반은 읽을 시간을
     주고 천천히, 후반 스테이지·후반 주문일수록, 타임어택·무한은 시간이
     갈수록 빨라진다. 횡단 시간 = 1/f초가 반응 창이다.
     · 캠페인: S1 9.3→7.6초, S2 8.1→6.7초, S5 문장제(wide ×0.80) 약 6.7초.
       주문당 증가를 0.0028→0.0022로 낮춰 9번째 주문부터 상한에 붙어
       평평해지던 곡선을 스테이지 끝까지 완만히 오르게 했다.
     · 타임어택: 시작을 보스급 0.168에서 0.150으로 낮춰 워밍업을 주고,
       상한 0.303→0.285(횡단 3.3→3.5초)로 마지막 구간 과속을 눌렀다.
     · 무한: 상한 0.333(횡단 3.0초, 칩 간격 1.3초)은 중1이 보기 4개를
       읽고 판단하기엔 과해 0.278(3.6초)로 캡을 내렸다.
     patienceLimit(pick 팁 분모)가 이 명목값을 그대로 쓴다. */
  function pickSpeedFrac() {
    var f;
    if (mode === 'campaign') {
      var base = [0.108, 0.124, 0.140, 0.152, 0.166];
      f = base[clamp(S.stageIdx, 0, base.length - 1)] + Math.min(0.026, (S.roundIdx || 0) * 0.0022);
    } else if (mode === 'timeattack') {
      f = 0.150 + Math.min(0.105, S.t * 0.0022) + Math.min(0.030, (run ? run.correct : 0) * 0.003);
    } else { /* endless */
      f = 0.138 + Math.min(0.110, S.t * 0.00125) + Math.min(0.030, (run ? run.correct : 0) * 0.0025);
    }
    if (R && R.d.wide) f *= 0.80; /* 문장제 보기는 읽을 시간을 더 준다 */
    return f;
  }
  function pickBeltSpeed(G) {
    var f = pickSpeedFrac();
    /* 매 주문 출발 램프(첫 1.7초 가속)로 주문서를 먼저 읽을 틈을 준다 */
    var k = clamp(R.t / 1.7, 0, 1);
    f *= 0.30 + 0.70 * (k * k * (3 - 2 * k)); /* 출발 램프: 30%에서 부드럽게 가속 */
    if (QA_FREEZE) return 0;
    if (QA_SLOW) f *= 0.25;
    return G.W * f;
  }

  /* 정답 칩이 출구를 빠져나감 — 주문 실패로 누적하고 다음 주문으로 */
  function missPick(it) {
    if (!R || R.done) return;
    R.done = true;
    R.missed = true;
    var prevComboM = S.combo, wasFeverM = S.fever > 0;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending'); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    S.shake = Math.max(S.shake, 0.7);
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    /* 다른 실패(오답·시간초과)와 같은 반응 — 셰프 당황, 보스 도발, 손님 실망, 콤보 끊김 */
    if (prevComboM >= 2) comboPop(prevComboM + ' 콤보 끊김…', 'break');
    chefReact('oops', wasFeverM ? '피버가 꺼졌어… 정답이 지나갔어!' : '앗, 정답이 지나갔어! 다음엔 잡자!', 1.1);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay('놓쳤군, 후후!', 1.5); }
    if (S.shop) S.shop.flash = { round: R, kind: 'missed' };
    SFX.play('miss'); /* 오답 선율과 구분 — 정답이 스쳐 지나간 소리 */
    fbCard(false, '정답을 놓쳤어요', '정답은 ' + R.d.out + ' — 벨트를 떠나기 전에 담아야 해요.');
    hurt();
    syncOrder();
    syncHud();
    later(1400, function () { nextRound(); });
  }

  /* ----------------------------------------------------------------- merge */
  function setupMerge() {
    var rd = R.d;
    R.tokens = rd.terms.map(function (t, i) {
      return { id: 'm' + i, label: t, kind: 'term', link: null, x: 0, y: 0, hx: 0, hy: 0, w: 80, h: 46, size: 22, state: 'bench', pop: 0, shake: 0, alpha: 1 };
    });
    /* data.pairs는 합체 순서표가 아니다. 괄호를 푸는 짝(결과가 배열)만 골라
       '괄호 앞 수는 더하는 항이 아니라 곱하는 수'임을 표시하는 데 쓴다.
       동류항 합체는 tryMerge가 항을 파싱해 계수를 직접 더하므로 순서가 자유롭다. */
    (rd.pairs || []).forEach(function (pr, gi) {
      if (!Array.isArray(pr[2])) return;
      var fac = null, par = null;
      R.tokens.forEach(function (tk) {
        if (!fac && !tk.link && tk.label === pr[0]) fac = tk;
        else if (!par && !tk.link && tk.label === pr[1]) par = tk;
      });
      if (fac && par) {
        fac.kind = 'factor'; par.kind = 'paren';
        fac.link = par.link = 'g' + gi;
      }
    });
  }

  /* ----------------------------------------------------------------- scale */
  function setupScale() {
    var rd = R.d;
    R.cur = { l: rd.l, r: rd.r };
    R.step = 0;
    R.chips = shuffle(rd.chips).map(function (c, i) {
      return { id: 'c' + i, label: c, ok: false, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, alpha: 1, state: 'belt', hit: 0, wrongT: 0, landT: 0 };
    });
    markChips();
  }
  function markChips() {
    if (!R || R.d.k !== 'scale') return;
    var need = R.d.steps[R.step] ? R.d.steps[R.step].op : null;
    R.chips.forEach(function (c) { c.ok = (c.label === need); });
  }

  /* ------------------------------------------------------------- 배치/크기 */
  function layoutRound() {
    if (!R) return;
    var G = geom();
    var i;

    if (R.d.k === 'pick') {
      /* 한 줄 스트림: 오른쪽 밖에서 순서대로 실려 한 번만 지나간다.
         영역 A(3회차): 예전엔 가장 넓은 칩 하나로 모든 간격을 정해 짧은
         칩 사이가 텅 비고(기다림), 긴 칩 사이는 오히려 좁았다. 이제
         ① 글자를 조금 키우고(0.52→0.55·칩 높이) 칩 폭은 실제 글자
            크기로 재서 여백만 얹는다 — 긴 문장 칩이 덜 넓어진다.
         ② 간격은 이웃 두 칩 폭의 평균 + 가장자리 여백으로 칩마다 따로
            정하되, 중심 간격 하한(화면 폭 비례)을 둔다. 벨트 속도가
            화면 폭에 비례하므로 하한이 있어야 넓은 화면에서도 칩이
            몰려오지 않고 읽을 간격(초)이 유지된다. */
      R.belt.forEach(function (it) {
        it.h = G.chipH;
        it.size = it.h * (A.fracOf(it.label) ? 0.60 : 0.55);
        var m = A.measure(ctx, it.label, it.size);
        it.w = clamp(m.w + 28, 58, G.W * 0.78);
        it.lane = 0;
      });
      var edgeGap = clamp(G.W * 0.11, 36, 64);
      var minCenter = G.W * (R.d.wide ? 0.40 : 0.38);
      var cursor = 0; /* 첫 칩 중심에서 잰 누적 거리(px) */
      var gapSum = 0;
      R.belt.forEach(function (it, i) {
        if (i > 0) {
          var prev = R.belt[i - 1];
          var gap = Math.max((prev.w + it.w) / 2 + edgeGap, minCenter);
          cursor += gap;
          gapSum += gap;
        }
        if (!it.init) {
          /* 첫 칩은 오른쪽 끝에서 살짝 얼굴을 내밀고, 나머지는 간격을 두고 대기.
             검수용 freeze에서는 한눈에 보이게 펼쳐 놓는다. */
          it.off = QA_FREEZE
            ? (it.seq + 0.5) / R.belt.length
            : (G.W + R.belt[0].w * 0.18 + cursor) / G.W;
          it.init = true;
        }
        /* 날아가는·사라진 칩은 리사이즈로 벨트 자리로 되돌리지 않는다 */
        if (it.state === 'belt') { it.x = it.off * G.W; it.y = G.beltY; }
      });
      R.beltGap = R.belt.length > 1 ? gapSum / (R.belt.length - 1) : minCenter;
      G.lanes = 1;
      G.laneGap = 0;
      R.G = G;
    }

    if (R.d.k === 'scale') {
      var items = R.chips;
      if (!items.length) return;
      /* 라벨 폭을 재서 한 줄에 다 들어가는지 확인 */
      var base = G.chipH * 0.62;
      var maxW = 0;
      items.forEach(function (it) {
        var m = A.measure(ctx, it.label, base);
        maxW = Math.max(maxW, m.w);
        it.size = base;
      });
      var need = (maxW + 26) * items.length;
      var lanes = need > G.W * 0.96 ? 2 : 1;
      var per = Math.ceil(items.length / lanes);
      var laneGap = lanes === 2 ? G.chipH * 0.52 : 0;
      items.forEach(function (it, ix) {
        it.lane = Math.floor(ix / per);
        var k = ix % per;
        var cnt = Math.min(per, items.length - it.lane * per);
        /* 칩 폭은 그 줄의 칸 너비보다 좁게 — 이웃 칩과 겹치지 않게 */
        var slotW = (G.W - (cnt + 1) * 9) / cnt;
        it.w = Math.min(G.W * (lanes === 2 ? 0.46 : 0.94), maxW + (G.tall ? 26 : 34), slotW);
        it.h = G.chipH;
        it.size = Math.min(base, it.h * (A.fracOf(it.label) ? 0.60 : 0.52));
        /* 오프셋은 비율로 유지 — 처음 한 번만 자리를 잡는다 */
        /* 두 줄 배치에서 줄마다 어긋나게 두면 어떤 순간에도 절반이 화면 밖으로 잘린다.
           두 줄을 같은 자리에 놓아, 한 순간에 네 보기가 모두 온전히 보이게 한다. */
        var slot = (k + 0.5) / cnt;
        if (!it.init) { it.off = slot % 1; it.init = true; }
        var homeX = it.off * G.W + it.w * 0.5;
        var homeY = G.beltY + (lanes === 2 && it.lane ? laneGap : (lanes === 2 ? -laneGap : 0));
        if (it.state === 'return' && it.ret) { it.ret.tx = homeX; it.ret.ty = homeY; }
        else if (!(R.drag && R.drag.t === it)) { it.x = homeX; it.y = homeY; }
      });
      G.laneGap = laneGap;
      G.lanes = lanes;
      R.G = G;
    }

    if (R.d.k === 'merge') {
      /* 합체 트레이는 벨트 위에 — 공방의 유일한 작업면 */
      G.benchY = G.beltY - G.H * 0.006;
      /* 사라진(gone) 항이 자리를 차지하면 리사이즈 뒤 살아 있는 항이 빈칸을
         두고 흩어진다 — 배치 대상은 살아 있는 항만으로 센다 */
      var liveTokens = R.tokens.filter(function (t) { return t.state !== 'gone'; });
      var n = liveTokens.length;
      var rows = n <= 3 || !G.tall ? 1 : (n <= 6 ? 2 : 3);
      if (G.tall && n > 4) rows = 2;
      if (!G.tall && n > 5) rows = 2;
      var perRow = Math.ceil(n / rows);
      var maxW2 = 0;
      liveTokens.forEach(function (tk) {
        var m = A.measure(ctx, tk.label, G.tokenH * 0.56);
        maxW2 = Math.max(maxW2, m.w);
      });
      var tw = Math.min(G.W * (perRow >= 4 ? 0.235 : 0.30), maxW2 + 30);
      tw = Math.min(tw, (G.W - (perRow + 1) * 10) / perRow);
      liveTokens.forEach(function (tk, ix) {
        var row = Math.floor(ix / perRow);
        var k = ix % perRow;
        var cnt = Math.min(perRow, n - row * perRow);
        var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
        var step = cnt > 1 ? span / (cnt - 1) : 0;
        var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
        tk.w = tw; tk.h = G.tokenH;
        tk.size = Math.min(G.tokenH * 0.56, tk.h * 0.52);
        tk.hx = x0 + step * k;
        tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
        if (tk.state === 'bench') { tk.x = tk.hx; tk.y = tk.hy; }
      });
      R.G = G;
    }

    if (R.d.k === 'scale') {
      var scW = Math.min(G.W * (view.tall ? 0.62 : 0.72), G.H * (view.tall ? 0.46 : 0.52));
      /* 리사이즈로 기울기·균형 회복 연출이 중간에 끊기지 않게 상태를 이어받는다 */
      var prevSc = R.scale || {};
      R.scale = {
        x: G.cx + G.W * (view.tall ? 0.005 : 0.01),
        y: G.benchY + G.H * 0.03 - scW * 0.30,
        w: scW,
        tilt: prevSc.tilt || 0, tiltV: prevSc.tiltV || 0, flash: prevSc.flash || 0,
        dipT: prevSc.dipT === undefined ? 1 : prevSc.dipT, dipY: prevSc.dipY || 0,
        eqPop: prevSc.eqPop || 0, reject: prevSc.reject || 0,
        applied: prevSc.applied || null
      };
      R.G = G;
    }
  }

  /* --------------------------------------------------------------- 주문 카드 */
  function syncOrder() {
    if (!R) return;
    var rd = R.d;
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    el.o_tag.textContent = (R.missed || R.timeout) ? '주문 실패' : R.done ? '서빙 완료'
      : (mode === 'campaign' ? ('주문 ' + (st.badge || ''))
        : (mode === 'timeattack' ? '⏱ 타임어택' : '∞ 무한'));
    el.o_ask2.textContent = rd.ask || '';
    el.o_ex.textContent = rd.ex || '';
    el.o_ex.className = 'o-ex' + (rd.wide ? ' small' : '');
    el.o_aim.classList.toggle('on', !!R.done);
    if (R.done) el.o_aim.innerHTML = '<i>→</i><b>' + esc(rd.out) + '</b>';
    var hint = rd.k === 'pick'
      ? '정답만 담기 · 오답 담으면 −40 · 정답 놓치면 실패'
      : (rd.k === 'merge' ? '같은 항끼리 끌어다 붙여요 · 순서는 자유예요 · 탭 두 번·숫자키도 돼요' : scaleHint());
    el.prompt.textContent = hint;
    syncCanvasLabel();
  }

  /* scale 진행 안내 — x만 남기기까지 몇 단계인지 항상 숫자로 보여준다 */
  function scaleRemain() {
    if (!R || R.d.k !== 'scale') return 0;
    return Math.max(0, R.d.steps.length - R.step);
  }
  function scaleHint() {
    var left = scaleRemain();
    if (left <= 0) return '균형! x만 남았어요';
    if (left === 1) return '양쪽 접시에 똑같이 얹어요 · 마지막 1단계!';
    return '양쪽 접시에 똑같이 얹어요 · x까지 ' + left + '단계 남음';
  }
  function syncScalePrompt() {
    if (R && R.d.k === 'scale' && el.prompt) el.prompt.textContent = scaleHint();
    syncCanvasLabel();
  }
  /* 캔버스 그림 대신 읽어 줄 설명 — 주문과 지금 고를 수 있는 보기를 함께 알린다.
     merge·scale은 숫자 키 순서(mergeKeyList·beltKeyList)와 같은 순서로 나열하고,
     pick은 벨트 순서가 계속 바뀌므로 보기 목록만 알린다. */
  function syncCanvasLabel() {
    if (!el.cv || !R) return;
    var rd = R.d, opts = '';
    if (rd.k === 'merge') {
      opts = ' 항: ' + mergeKeyList().map(function (t, i) { return (i + 1) + '번 ' + t.label; }).join(', ')
        + '. 숫자 키 두 번으로 같은 항끼리 붙여요.';
    } else if (rd.k === 'scale') {
      opts = ' 연산 칩: ' + beltKeyList().map(function (t, i) { return (i + 1) + '번 ' + t.label; }).join(', ')
        + '. 숫자 키로 양변에 얹어요.';
    } else {
      opts = ' 보기: ' + R.belt.map(function (t) { return t.label; }).join(', ')
        + '. 벨트를 지나는 정답 칩만 탭하거나, 보이는 칩 왼쪽부터 숫자 키로 담아요.';
    }
    var label = '수식 공방 게임 화면. 주문: ' + (rd.ask || '') + ' ' + (rd.ex || '') + '.' + opts;
    if (el.cv.getAttribute('aria-label') !== label) el.cv.setAttribute('aria-label', label);
  }

  /* =====================================================================
     입력
     ===================================================================== */
  function canvasPoint(e) {
    var r = el.cv.getBoundingClientRect();
    if (!r.width || !r.height) {
      /* 크기를 못 재는 순간(화면 전환 중)에 NaN 좌표가 칩 위치를 오염시키지 않게 */
      return (R && R.drag) ? { x: R.drag.px, y: R.drag.py } : { x: -9999, y: -9999 };
    }
    return { x: (e.clientX - r.left) * (view.w / r.width), y: (e.clientY - r.top) * (view.h / r.height) };
  }

  /* 히트 판정 — 확장 영역이 겹치면 중심이 가장 가까운 칩을 고른다.
     pad는 터치에서 넓혀 손가락 오차를 흡수한다(보이는 칩 크기는 그대로).
     pick 칩은 움직이는 표적이라 탭 여유를 조금 더 준다. */
  function hit(px, py, pad) {
    if (!R) return null;
    var slop = pad === undefined ? 4 : pad;
    var list = [];
    if (R.d.k === 'merge') list = R.tokens.filter(function (t) { return t.state === 'bench'; });
    else list = R.belt.concat(R.chips).filter(function (c) { return c.state === 'belt'; });
    var best = null, bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var padX = Math.max(slop, (R.d.k === 'pick') ? 7 : 4);
      var padY = Math.max(slop, (R.d.k === 'pick') ? 9 : 4);
      var dx = Math.abs(px - t.x), dy = Math.abs(py - t.y);
      if (dx <= t.w / 2 + padX && dy <= t.h / 2 + padY) {
        var d = (dx / Math.max(1, t.w)) * (dx / Math.max(1, t.w))
              + (dy / Math.max(1, t.h)) * (dy / Math.max(1, t.h));
        if (d < bestD) { bestD = d; best = t; }
      }
    }
    return best;
  }

  function onDown(e) {
    if (screen !== 'play' || !R || R.done || paused) return;
    if (R.mergeDoneScheduled) return; /* 완성 후 서빙 대기 중에는 입력 잠금(scale 탄환 중과 동일) */
    if (R.drag) return; /* 두 번째 손가락·손바닥이 진행 중인 드래그를 빼앗지 않게 */
    SFX.unlock();
    var p = canvasPoint(e);
    var t = hit(p.x, p.y, e.pointerType === 'touch' ? 12 : 6);
    if (!t) { R.sel = null; return; }
    if (R.d.k === 'merge' || R.d.k === 'scale') {
      /* scale 칩도 직접 끌어 양쪽 접시에 얹을 수 있다. 거의 안 움직이고 놓으면 탭으로 판정한다.
         식는 중(cool)이거나 칩이 접시로 날아가는 중이면 새로 잡지 않는다. */
      if (R.d.k === 'scale' && (t.cool > 0 || R.bullets.length || R.step >= R.d.steps.length)) return;
      R.drag = { t: t, pid: e.pointerId, x: p.x, y: p.y, px: p.x, py: p.y, moved: 0, ox: t.x, oy: t.y, dx: t.x - p.x, dy: t.y - p.y, overPan: null, near: 0 };
      t.state = 'drag';
      t.alpha = 1;
      SFX.play('grab');
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      act(t);
    }
    e.preventDefault();
  }

  function onMove(e) {
    if (!R || !R.drag || e.pointerId !== R.drag.pid) return;
    var p = canvasPoint(e);
    var d = R.drag;
    d.moved = Math.max(d.moved, Math.abs(p.x - d.x) + Math.abs(p.y - d.y));
    d.px = p.x; d.py = p.y;
    if (R.d.k === 'scale') {
      /* 잡은 지점 오프셋을 이동하며 서서히 없앤다 — 접시에 닿을 즈음엔
         칩 중심 = 손가락이라 하이라이트와 실제 판정이 어긋나지 않는다 */
      var grip = clamp(1 - d.moved / 110, 0, 1);
      d.t.x = p.x + (d.dx || 0) * grip; d.t.y = p.y + (d.dy || 0) * grip;
      refreshDragPan();
    } else {
      d.t.x = p.x + (d.dx || 0); d.t.y = p.y + (d.dy || 0);
    }
    e.preventDefault();
  }

  function onUp(e) {
    if (!R || !R.drag || e.pointerId !== R.drag.pid) return;
    var d = R.drag;
    R.drag = null;
    var t = d.t;
    var cancelled = (e.type === 'pointercancel');

    if (R.d.k === 'scale') {
      if (cancelled) { returnScaleChip(t, 'cancel'); e.preventDefault(); return; }
      if (d.moved <= 10) {
        /* 탭 유지 — 벨트 자리로 되돌린 뒤 기존 탭 판정을 그대로 쓴다 */
        t.state = 'belt'; t.x = d.ox; t.y = d.oy;
        act(t);
      } else {
        /* 놓는 순간 마지막으로 한 번 더 재되, 하이라이트와 같은 함수·같은
           히스테리시스를 써서 '켜졌는데 안 들어감'이 없게 한다 */
        refreshDragPan(d);
        if (d.overPan !== null && d.overPan !== undefined) {
          dropScaleChip(t, d.overPan);
        } else {
          /* 접시 밖 — 벌점 없이 벨트로 튕겨 돌아간다 */
          addText(t.x, t.y - t.h * 0.8, '양쪽 접시에 얹어 보세요', '#7d8da6', 14);
          ringFx(t.x, t.y, 8, 36, 'rgba(125,141,166,0.8)');
          returnScaleChip(t, 'miss');
        }
      }
      e.preventDefault();
      return;
    }

    if (cancelled) { startBounce(t); e.preventDefault(); return; }
    /* 놓은 자리에 다른 항이 있는가 — 드래그 중 미리보기와 같은 판정을 쓴다 */
    var other = mergeTarget(t);
    if (other) { tryMerge(t, other); e.preventDefault(); return; }
    if (d.moved <= 10) {
      t.state = 'bench'; t.x = t.hx; t.y = t.hy;
      /* 탭 두 번 폴백 */
      if (R.sel && R.sel !== t) { tryMerge(R.sel, t); R.sel = null; }
      else { R.sel = (R.sel === t ? null : t); if (R.sel) SFX.play('grab'); }
    } else {
      /* 빈 곳에 놓으면 제자리로 튕겨 돌아간다 (벌점 없음) */
      R.sel = null;
      startBounce(t);
    }
    e.preventDefault();
  }

  /* --- scale 접시 좌표 (art.js A.scale와 같은 기하) ---
     판정 타원과 하이라이트 타원은 panRadii() 하나를 공유한다 —
     보이는 초록 테두리가 곧 들어가는 범위다(켜진 뒤에는 경계
     깜빡임을 막는 히스테리시스만큼만 살짝 더 버틴다).
     예전엔 판정(rx .216w·ry .17w)이 그림보다 훨씬 커서 접시에서
     한참 떨어져도 들어가고, 반대로 잡은 오프셋 때문에 손가락은
     접시 위인데 칩 중심이 벗어나 안 들어가는 일이 있었다. */
  function panCenters() {
    if (!R || !R.scale) return null;
    var sc = R.scale, beam = sc.w * 0.46, tilt = sc.tilt || 0;
    var chain = sc.w * 0.115, dipY = sc.dipY || 0;
    return [
      { x: sc.x - beam * Math.cos(tilt), y: sc.y - beam * Math.sin(tilt) + chain + dipY, side: -1 },
      { x: sc.x + beam * Math.cos(tilt), y: sc.y + beam * Math.sin(tilt) + chain + dipY, side: 1 }
    ];
  }
  function panRadii() {
    var w = R && R.scale ? R.scale.w : 240;
    return { rx: Math.max(48, w * 0.185), ry: Math.max(40, w * 0.115) };
  }
  /* 가장 가까운 접시까지의 정규화 거리(1 = 테두리) */
  function panNear(x, y) {
    var pans = panCenters();
    if (!pans) return null;
    var r = panRadii(), best = null;
    for (var i = 0; i < pans.length; i++) {
      var dx = (x - pans[i].x) / r.rx, dy = (y - pans[i].y) / r.ry;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (!best || d < best.d) best = { side: pans[i].side, d: d };
    }
    return best;
  }
  /* stickySide: 이미 켜진 접시는 18% 더 벗어나야 꺼진다(경계 깜빡임 방지) */
  function panAt(x, y, stickySide) {
    var near = panNear(x, y);
    if (!near) return null;
    var lim = (stickySide !== null && stickySide !== undefined && near.side === stickySide) ? 1.18 : 1;
    return near.d <= lim ? near.side : null;
  }
  /* 드래그 하이라이트·근접도를 한곳에서 갱신 — onMove뿐 아니라 매 프레임
     불러서, 손가락을 멈춘 채 저울이 기울어 접시가 움직여도 따라간다 */
  function refreshDragPan(drag) {
    var d = drag || (R && R.drag);
    if (!d || !R || R.d.k !== 'scale') return;
    var near = panNear(d.t.x, d.t.y);
    d.overPan = panAt(d.t.x, d.t.y, d.overPan);
    d.near = near ? clamp(1.7 - near.d, 0, 1) : 0;
    d.nearSide = near ? near.side : null;
  }
  /* 칩 복귀 — 종류별로 다르게: wrong은 흔들리며 튕겨 돌아가고,
     miss는 부드럽게, cancel은 빠르게. 거리 비례 시간이라 먼 곳에서
     놓아도 순간이동처럼 보이지 않는다 */
  function returnScaleChip(it, kind) {
    var G = R.G || geom();
    kind = kind || 'miss';
    var tx = it.off * G.W + it.w * 0.5;
    var ty = G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0));
    var dist = Math.hypot(tx - it.x, ty - it.y);
    it.state = 'return';
    it.alpha = it.cool > 0 ? 0.55 : 1;
    it.ret = {
      fx: it.x, fy: it.y, t: 0, tx: tx, ty: ty, kind: kind,
      dur: kind === 'cancel' ? 0.30 : clamp(dist / 850, 0.34, 0.60),
      hop: kind === 'wrong' ? 10 : (kind === 'miss' ? 24 : 14)
    };
  }
  /* 틀린 칩 공통 처리(드래그·탭·키보드) — 양쪽 접시가 거부하듯
     붉게 깜빡이고 저울이 반대쪽으로 살짝 밀렸다가 균형을 되찾는다.
     오답 카드가 떠 있는 동안은 paused라 연출이 멈춰 있다가,
     재개되는 순간 칩 복귀와 함께 재생된다 */
  function wrongScaleChip(it, side, fromDrag) {
    run.attempts++;
    it.cool = 1.4;
    it.wrongT = 0.95;
    if (R.scale) {
      R.scale.reject = 1;
      if (!RM) R.scale.tiltV = (R.scale.tiltV || 0) - (side || (it.x < R.scale.x ? -1 : 1)) * 0.65;
    }
    var need = R.d.steps[R.step].op;
    /* 저울 오답은 칩이 남아 재시도할 수 있어 pick(−40)의 절반인 −20점.
       예전엔 점수 페널티가 없어 보기 4개를 차례로 찍어도 공짜였다. */
    scorePenalty(it.x, it.y - it.h * 0.78, 20);
    badHit(scaleCode(it.label, need), it.label, need);
    if (fromDrag) returnScaleChip(it, 'wrong');
  }
  function dropScaleChip(it, side) {
    if (R.bullets.length || R.step >= R.d.steps.length) { returnScaleChip(it, 'cancel'); return; }
    if (it.ok) {
      run.attempts++;
      it.sx = it.x; it.sy = it.y;
      it.state = 'gone';
      /* 한 칩이 양쪽 접시에 똑같이 얹힌다 — 어느 쪽에 놓았는지는
         착지 때 저울이 미는 방향으로만 남는다 */
      R.bullets.push({ chip: it, t: 0, pan: true, side: side || 0 });
      SFX.play('bullet');
    } else {
      wrongScaleChip(it, side, true);
    }
  }

  /* ------------------------------------------------------------- 키보드 */
  /* 숫자 키 1~4가 가리키는 벨트 칩 — 화면에 보이는 칩만 왼쪽부터 센다.
     keyAct와 drawBelt의 숫자 배지가 이 목록 하나를 공유하므로, 칩이 움직여
     순서가 바뀌어도 배지 숫자와 실제 키 대응이 항상 일치한다.
     (scale도 예전엔 화면 밖·사라진 칩이 번호를 차지해 키가 헛돌 수 있었다) */
  function beltKeyList() {
    if (!R || (R.d.k !== 'pick' && R.d.k !== 'scale')) return [];
    var src = R.d.k === 'pick' ? R.belt : R.chips;
    return src.filter(function (c) {
      return c.state === 'belt' && c.x + c.w / 2 > 0 && c.x - c.w / 2 < view.w;
    }).sort(function (a, b) { return a.x - b.x; });
  }
  function keyAct(n) {
    if (!R || R.done || paused || R.mergeDoneScheduled) return;
    if (R.d.k === 'merge') {
      if (R.drag) return; /* 끌어다 놓는 중에는 키로 끼어들지 않는다 */
      var tk = mergeKeyList()[n];
      if (!tk || tk.state !== 'bench') return; /* 튕겨 돌아가는·막 생긴 항은 잠깐 뒤에 */
      if (R.sel && R.sel !== tk) { tryMerge(R.sel, tk); R.sel = null; }
      else { R.sel = (R.sel === tk ? null : tk); if (R.sel) SFX.play('grab'); }
    } else {
      var it = beltKeyList()[n];
      if (it) act(it);
    }
  }

  /* =====================================================================
     판정
     ===================================================================== */

  /* --- pick/scale 칩 누르기 --- */
  function act(it) {
    if (R.d.k === 'pick') {
      if (it.state !== 'belt') return;
      /* 정답이 이미 날아가는 중이면 라운드는 결정됐다 — 그 사이 오답을 담아
         하트·콤보·팁이 깎이는 일이 없게 한다(scale 탄환 중 잠금과 동일) */
      for (var fi = 0; fi < R.belt.length; fi++) if (R.belt[fi].state === 'fly') return;
      /* 아직 벨트에 들어오지 않았거나 이미 떠난 칩은 담을 수 없다 */
      if (it.x - it.w / 2 > view.w || it.x + it.w / 2 < 0) return;
      R.tries++;
      run.attempts++;
      if (it.ok) {
        it.state = 'fly';
        it.flyT = 0;
        it.sx = it.x; it.sy = it.y;
        SFX.play('grab');
        /* 콤보는 '한 주문을 정확히 서빙했을 때' 오른다 — serve()에서 센다 */
      } else {
        /* 오답을 담으면 그 칩은 사라지고 −40점. 오답은 그냥 보내야 한다. */
        R.passStreak = 0; /* 흘려보내기 연속은 여기서 끊긴다 */
        it.state = 'gone';
        it.passed = true;
        scorePenalty(it.x, it.y - it.h * 0.78, 40);
        burst(it.x, it.y, 8, ['#ff8fa3', '#ffd0d9'], 0.8);
        badHit(it.code, it.label, null, '오답을 담아 −40점. 오답은 그냥 보내세요.');
        syncHud();
      }
    } else if (R.d.k === 'scale') {
      if (it.cool > 0 || R.bullets.length || R.step >= R.d.steps.length) return;
      if (it.ok) {
        run.attempts++;
        it.sx = it.x; it.sy = it.y;
        it.state = 'gone';
        R.bullets.push({ chip: it, t: 0, pan: true, side: R.scale && it.x < R.scale.x ? -1 : 1 });
        SFX.play('bullet');
      } else {
        wrongScaleChip(it, 0, false);
      }
    }
  }

  function scaleCode(chip, need) {
    function info(s) {
      s = String(s);
      var sym = s.charAt(0);
      var rest = s.slice(1);
      var neg = /[−-]/.test(rest);
      var num = (rest.match(/\d+/) || [null])[0];
      var hasX = /x/.test(rest);
      return { sym: sym, neg: neg, num: num, hasX: hasX };
    }
    var a = info(chip), b = info(need);
    if (a.hasX || b.hasX) {
      /* 문자항에 +x 대신 −x 를 쓴 경우는 '이항할 때 부호를 바꾸지 않음'으로 읽는다
         (예: 4x+1=x+10 에서 −x 대신 +x) */
      var addsub = /[+−\-]/.test(a.sym) && /[+−\-]/.test(b.sym);
      if (a.hasX && b.hasX && addsub && a.sym !== b.sym) return 'sign-flip';
      return 'wrong-op';
    }
    if (a.num && b.num && a.num === b.num && a.neg !== b.neg) return 'sign-flip';
    if (a.num && b.num && a.num === b.num) return 'wrong-inverse';
    if (a.sym === b.sym) return 'wrong-inverse';
    return 'wrong-op';
  }

  /* --- merge 시도 ---
     자유 합체: 정해진 짝/순서가 없다. 항을 파싱해 문자 부분이 같으면 계수를
     직접 더하고, 괄호는 앞의 수(곱하는 수)와 붙을 때만 분배해 푼다.
     틀린 합체는 두 항이 튕겨 돌아가며 오개념 피드백을 받는다. */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function rat(n, d) {
    d = d || 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function ratAdd(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function ratMul(a, b) { return rat(a.n * b.n, a.d * b.d); }

  /* 항 하나 파싱 → {coef:{n,d}, v:'x'|''} · 괄호 → {paren:[항...]} · x² → {pow:'x', coef} */
  function parseTerm(label) {
    var s = String(label).replace(/\s+/g, '').replace(/−/g, '-');
    if (s === '-' || s === '+') return { coef: rat(s === '-' ? -1 : 1), v: '' };
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') {
      var inner = s.slice(1, -1).match(/[+-]?[^+-]+/g) || [];
      return { paren: inner.map(parseTerm) };
    }
    var m;
    if ((m = /^([+-]?\d*)([a-z])²$/.exec(s))) {
      return { pow: m[2], coef: rat(m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10))) };
    }
    if ((m = /^([+-]?)([a-z])\/(\d+)$/.exec(s))) {          /* x/2, -x/2 */
      return { coef: rat(m[1] === '-' ? -1 : 1, parseInt(m[3], 10)), v: m[2] };
    }
    if ((m = /^([+-]?\d+)\/(\d+)([a-z])?$/.exec(s))) {      /* 1/2, 3/2x */
      return { coef: rat(parseInt(m[1], 10), parseInt(m[2], 10)), v: m[3] || '' };
    }
    if ((m = /^([+-]?\d*)([a-z])?$/.exec(s)) && s !== '') { /* 2x, -x, 3, -2 */
      var c = m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10));
      return { coef: rat(c), v: m[2] || '' };
    }
    return null;
  }

  function formatTerm(coef, v) {
    if (coef.n === 0) return '0';
    var sign = coef.n < 0 ? '−' : '';
    var an = Math.abs(coef.n);
    if (!v) return coef.d === 1 ? sign + an : sign + an + '/' + coef.d;
    if (coef.d === 1) {
      if (an === 1) return sign + v;
      return sign + an + v;
    }
    /* 분수 계수는 x/2 꼴로 — 1/2x로 쓰면 분모가 2x로 읽힌다 */
    return sign + (an === 1 ? v : an + v) + '/' + coef.d;
  }

  /* 합체 계획: 가능하면 {ok:true, outs:[라벨...]} (outs가 비면 0이 되어 사라짐),
     불가능하면 {ok:false, code, note} 오개념 피드백 */
  function mergePlan(a, b) {
    var pa = parseTerm(a.label), pb = parseTerm(b.label);
    if (!pa || !pb) return { ok: false, code: 'diff-term', note: '문자 부분이 같은 항끼리만 합칠 수 있어요.' };

    /* 괄호·곱하는 수 */
    var aPar = !!pa.paren, bPar = !!pb.paren;
    var aFac = a.kind === 'factor', bFac = b.kind === 'factor';
    if (aPar || bPar || aFac || bFac) {
      var fac = aFac ? a : (bFac ? b : null);
      var par = aPar ? a : (bPar ? b : null);
      if (fac && par && fac.link && fac.link === par.link) {
        var fc = parseTerm(fac.label).coef;
        var outs = parseTerm(par.label).paren.map(function (t) {
          return formatTerm(ratMul(fc, t.coef), t.v);
        }).filter(function (lab) { return lab !== '0'; });
        return { ok: true, outs: outs };
      }
      if ((a.label === '−' || a.label === '-') || (b.label === '−' || b.label === '-')) {
        return { ok: false, code: 'minus-paren', note: '괄호 앞 −는 괄호 전체의 부호를 뒤집는 수예요. 괄호에 붙여 풀어 보세요.' };
      }
      if (fac && !par) {
        return { ok: false, code: 'dist-miss', note: fac.label + '은(는) 더하는 항이 아니라 괄호 전체에 곱하는 수예요. 먼저 괄호에 붙여 풀어요.' };
      }
      return { ok: false, code: 'dist-miss', note: '괄호는 앞의 수와 먼저 풀어야 해요. 괄호 안 항을 바로 합칠 수는 없어요.' };
    }

    /* 거듭제곱 */
    if (pa.pow || pb.pow) {
      return { ok: false, code: 'pow-confuse', note: 'x²와 x는 문자 부분이 달라요. x+x=2x, x×x=x²예요.' };
    }

    /* 동류항인가 */
    if (pa.v !== pb.v) {
      if (!pa.v || !pb.v) {
        return { ok: false, code: 'diff-term', note: a.label + '와(과) ' + b.label + '은(는) 종류가 달라서 합쳐지지 않아요. 문자항은 문자항끼리, 상수항은 상수항끼리예요.' };
      }
      return { ok: false, code: 'diff-term', note: a.label + '와(과) ' + b.label + '은(는) 문자 부분이 달라요. 같은 문자끼리만 계수를 더해요.' };
    }

    var sum = ratAdd(pa.coef, pb.coef);
    return { ok: true, outs: sum.n === 0 ? [] : [formatTerm(sum, pa.v)] };
  }


  /* 합체 결과 라벨들을 식으로 잇는다: ['3x','−6'] → '3x − 6' */
  function joinExpr(outs) {
    return outs.map(function (lab, i) {
      if (i === 0) return lab;
      return lab.charAt(0) === '−' ? ' − ' + lab.slice(1) : ' + ' + lab;
    }).join('');
  }

  /* 틀린 합체의 짧은 이유 — 미리보기 알약과 튕김 알약에 쓴다.
     긴 설명은 기존 오답 카드(plan.note)가 맡고, 여기는 한눈에 읽히는 한 줄만. */
  function shortMergeReason(plan, a, b) {
    if (plan.code === 'pow-confuse') return 'x²와 x는 문자 부분이 달라요';
    if (plan.code === 'minus-paren') return '−는 괄호 전체의 부호를 뒤집어요';
    if (plan.code === 'dist-miss') {
      return (a.kind === 'factor' || b.kind === 'factor')
        ? '곱하는 수예요 — 괄호에 먼저 붙여요' : '괄호를 먼저 풀어야 해요';
    }
    var pa = parseTerm(a.label), pb = parseTerm(b.label);
    if (pa && pb && (!pa.v !== !pb.v)) return '문자항과 상수항은 못 합쳐요';
    return '문자 부분이 달라요';
  }

  /* 끌어다 놓으면 붙을 상대 — 범위 안 후보 중 가장 가까운 항.
     onUp 판정과 드래그 미리보기가 이 함수 하나를 공유하므로,
     미리보기가 보인 상대와 실제로 합쳐지는 상대가 어긋나지 않는다. */
  function mergeTarget(t) {
    var best = null, bestD = 1e9;
    R.tokens.forEach(function (o) {
      if (o === t || o.state !== 'bench') return;
      var dx = Math.abs(o.x - t.x), dy = Math.abs(o.y - t.y);
      if (dx < (o.w + t.w) * 0.36 && dy < (o.h + t.h) * 0.46) {
        var d = dx / Math.max(1, o.w) + dy / Math.max(1, o.h);
        if (d < bestD) { bestD = d; best = o; }
      }
    });
    return best;
  }

  /* 조리대 숫자 키 1~6 목록 — keyAct와 drawBench 배지가 공유한다.
     자리(hy→hx) 순서라 화면 왼쪽부터 1,2,3…이고, 드래그·팝·튕김 중인 항도
     자리를 지켜 번호가 출렁이지 않는다(그 항의 키는 제자리로 온 뒤에 먹는다). */
  function mergeKeyList() {
    if (!R || R.d.k !== 'merge') return [];
    return R.tokens.filter(function (t) { return t.state !== 'gone'; })
      .sort(function (a, b) {
        return (Math.abs(a.hy - b.hy) > 4 ? a.hy - b.hy : a.hx - b.hx);
      });
  }

  /* 완성까지 최소 몇 번 더 붙여야 하는가 — 항이 최대 다섯 개라 전수 탐색이 싸다.
     분배로 항이 늘었다 줄기도 해서 '남은 짝 수'로는 셀 수 없다(예: 3(x−2)+4는 2번).
     라벨 구성이 바뀔 때만 다시 계산하고 캐시한다. */
  function mergeStepsLeft() {
    if (!R || R.d.k !== 'merge') return null;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; })
      .map(function (t) { return { label: t.label, kind: t.kind, link: t.link }; });
    var sig = live.map(function (t) { return t.label + '|' + t.kind + '|' + t.link; }).sort().join(',');
    if (R._stepsSig === sig) return R._stepsLeft;
    var memo = {};
    function search(state, depth) {
      var key = state.map(function (t) { return t.label + '|' + t.kind + '|' + t.link; }).sort().join(',');
      if (memo[key] !== undefined) return memo[key];
      var best = 99, any = false;
      for (var i = 0; i < state.length && best > 1; i++) {
        for (var j = i + 1; j < state.length && best > 1; j++) {
          var plan = mergePlan(state[i], state[j]);
          if (!plan.ok) continue;
          any = true;
          if (depth >= 8) continue;
          var next = state.filter(function (_, k) { return k !== i && k !== j; })
            .concat(plan.outs.map(function (lab) { return { label: lab, kind: 'term', link: null }; }));
          best = Math.min(best, 1 + search(next, depth + 1));
        }
      }
      var out = any ? best : 0;
      memo[key] = out;
      return out;
    }
    var steps = search(live, 0);
    R._stepsSig = sig;
    R._stepsLeft = steps > 8 ? null : steps;
    return R._stepsLeft;
  }

  /* 틀린 합체·빈 곳에 놓은 항이 제자리로 튕겨 돌아간다 */
  function startBounce(t, kickX, kickY) {
    var dist = Math.abs(t.x - t.hx) + Math.abs(t.y - t.hy);
    t.state = 'bounce';
    /* 틀린 합체에서는 상대 반대쪽으로 살짝 튕겨 나갔다가 제자리로 앉는다 */
    t.bounce = {
      fx: t.x + (kickX || 0), fy: t.y + (kickY || 0), t: 0,
      hop: (kickX || kickY) ? 34 : (dist > 24 ? 30 : 16),
      dur: (kickX || kickY) ? 0.52 : 0.42
    };
  }

  function tryMerge(a, b) {
    if (!a || !b || a === b || !R || R.done || R.mergeDoneScheduled || paused) return;
    if (run) run.attempts++;
    R.tries++;
    var plan = mergePlan(a, b);
    if (plan.ok) {
      R.mergeReject = null;
      doMerge(a, b, plan.outs);
    } else {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      /* 이유 알약은 오답 카드를 닫고 돌아온 뒤에도 잠깐 남아, 튕기는 두 항 곁에서 다시 읽힌다
         (일시정지 중에는 update가 멈춰 타이머가 닳지 않는다) */
      R.mergeReject = { x: mx, y: my - Math.max(a.h, b.h) * 0.95, text: '✕ ' + shortMergeReason(plan, a, b), t: 0 };
      ringFx(mx, my, 8, 44, 'rgba(226,87,111,0.85)');
      scorePenalty(mx, my - Math.max(a.h, b.h) * 1.25, 20); /* 틀린 합체 −20점 (scale과 동일) */
      badHit(plan.code, a.label + ' ↔ ' + b.label, null, plan.note);
      [a, b].forEach(function (t, ix) {
        var o = ix === 0 ? b : a;
        var dx = t.x - o.x, dy = t.y - o.y, len = Math.hypot(dx, dy) || 1;
        t.shake = 1;
        startBounce(t, (dx / len) * 18, (dy / len) * 10 - 4);
      });
      R.sel = null;
    }
  }

  function doMerge(a, b, outs) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.state = 'gone'; b.state = 'gone';
    a.goneT = 0; b.goneT = 0;
    ringFx(mx, my, 8, 46, 'rgba(255,214,120,0.9)');
    burst(mx, my, 10, ['#ffd166', '#ffe9a8', '#8fd8c9'], 1.0);
    if (S.fever <= 0) chefReact('nod', '', 0.4); /* 합체 성공에 작게 끄덕인다 */
    SFX.play('snap');
    /* 합체 1회 +30 — 예전 +50은 평균 1.79회 합체하는 merge 라운드가
       pick·scale보다 약 270점 더 받는 불균형이었다. 표시도 실제 획득액으로. */
    addText(mx, my - 18, '+' + bonus(30), '#c48d00', 14);

    if (!outs.length) addText(mx, my, '0 — 사라짐!', '#7d8da6', 15);
    else addText(mx, my - Math.max(a.h, b.h) * 0.88, '= ' + joinExpr(outs), '#1f7a3d', 18);
    outs.forEach(function (lab) {
      var ref = R.tokens.filter(function (q) { return q.state !== 'gone'; })[0];
      var t = {
        id: 'n' + (R.uid = (R.uid || 0) + 1), label: lab, kind: 'term', link: null,
        x: mx, y: my, px: mx, py: my, hx: mx, hy: my,
        w: ref ? ref.w : 100, h: ref ? ref.h : 74, size: ref ? ref.size : 36,
        state: 'pop', pop: 0, shake: 0, alpha: 0, fresh: 1
      };
      R.tokens.push(t);
    });
    R.sel = null;
    relayoutBenchOnly();
    syncCanvasLabel();
    syncHud();
    checkMergeDone();
  }

  function relayoutBenchOnly() {
    if (!R || !R.G) return;
    var G = R.G;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    var n = live.length;
    if (!n) return;
    var rows = (G.tall && n > 4) ? 2 : (!G.tall && n > 5 ? 2 : 1);
    var perRow = Math.ceil(n / rows);
    var tw = live.reduce(function (m, t) { return Math.max(m, t.w); }, 0);
    live.forEach(function (tk, ix) {
      var row = Math.floor(ix / perRow);
      var k = ix % perRow;
      var cnt = Math.min(perRow, n - row * perRow);
      var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
      var step = cnt > 1 ? span / (cnt - 1) : 0;
      var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
      tk.hx = x0 + step * k;
      tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
      if (tk.state === 'bench') { tk.x = tk.hx; tk.y = tk.hy; }
    });
  }

  /* 더 합칠 수 있는 짝이 하나도 없으면 정리 끝 — 어떤 순서로 합쳤든 같은 식이 된다 */
  function checkMergeDone() {
    if (!R || R.done || R.mergeDoneScheduled) return;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    for (var i = 0; i < live.length; i++) {
      for (var j = i + 1; j < live.length; j++) {
        if (mergePlan(live[i], live[j]).ok) return;
      }
    }
    R.mergeDoneScheduled = true;
    later(260, function () { if (R && !R.done) serve('merge'); });
  }

  /* ------------------------------------------------------------- 점수 · 콤보 */
  /* 오답 점수 차감 — 실제 차감액(0점 바닥)을 그 자리에 띄운다 */
  function scorePenalty(x, y, pts) {
    var before = S.score;
    S.score = Math.max(0, S.score - pts);
    addText(x, y, '−' + (before - S.score), '#e2576f', 20);
  }
  function bonus(base) {
    /* 콤보 배율은 1회당 +5%(상한 +50%). 피버 ×2는 goodHit이 서빙 순간에
       재점화해 3연속부터 사실상 매 서빙에 붙으므로, 예전 +10%와 겹치면
       서빙 1회가 132→480점까지 부풀었다. 지금은 126→360점 구간. */
    var mult = 1 + Math.min(10, S.combo) * 0.05;
    var gain = Math.round(base * mult * (S.fever > 0 ? 2 : 1));
    S.score += gain;
    return gain;
  }

  function goodHit(silent) {
    var wasFever = S.fever > 0;
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo); /* 리포트용 판 전체 최대 콤보 */
    if (S.combo >= 3 && S.fever <= 0) {
      S.fever = 5.5;
      document.body.classList.add('fever');
      if (el.hud_fever) { el.hud_fever.classList.add('on'); el.hud_fever.classList.remove('ending'); }
      SFX.play('fever');
      comboPop('FEVER ×2', 'fever');
      /* 피버 진입 체감 — 금빛 플래시 + 셰프에서 퍼지는 링 + 불꽃 말풍선 */
      if (!RM) { S.flash = Math.max(S.flash, 0.45); S.flashColor = 'rgba(255,197,61,0.28)'; }
      var cp = chefPoint();
      ringFx(cp.x, cp.y - cp.ch * 0.45, 12, 88, 'rgba(255,170,40,0.95)');
      ringFx(view.w / 2, view.h * 0.42, 20, Math.min(view.w, view.h) * 0.55, 'rgba(255,214,120,0.75)');
      chefReact('fever', '피버! 점수 2배야!', 1.5);
    } else if (wasFever) {
      chefReact('fever', S.combo % 3 === 0 ? '피버 유지 중! 계속 가자!' : '', 1.0);
    } else {
      chefReact('happy', S.combo >= 5 ? '멈출 수 없어! 최고야!' : pick(CHEF_HAPPY), 0.95);
    }
    if (S.combo > 1) {
      /* 피버 직전(2연속)은 다음 한 번이 피버라는 걸 알려 준다 */
      comboPop(S.combo === 2 && S.fever <= 0 ? '2 연속! 피버까지 1' : S.combo + ' 연속!');
      SFX.play('combo', { n: Math.min(9, S.combo) });
    }
    if (!silent) SFX.play('correct');
  }

  function badHit(code, detail, need, noteOverride) {
    var ci = codeInfo(code);
    var prevCombo = S.combo, wasFever = S.fever > 0;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
    /* 콤보가 끊긴 순간을 보여 준다 — 쌓은 게 사라지는 체감이 있어야 다시 쌓는다 */
    if (prevCombo >= 2) comboPop(prevCombo + ' 콤보 끊김…', 'break');
    chefReact('oops', wasFever ? '피버가 꺼졌어… 다시 쌓자!' : pick(CHEF_OOPS), 1.05);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay(pick(BOSS_TAUNT), 1.5); }
    run.misses[code] = (run.misses[code] || 0) + 1;
    R.mistakes++;
    S.shake = 1;
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    SFX.play('wrong');
    if (S.shop) S.shop.annoyedUntil = S.t + 0.9; /* 앞 손님이 잠깐 찡그린다 */
    var correct = need || (R.d.k === 'merge' ? mergeCorrectText() : R.d.out);
    hurt();
    /* 맥락 설명(noteOverride: merge plan.note · −40 안내)을 카드까지 전달한다.
       예전에는 여기서 만든 note가 버려지고 일반 원칙 note만 표시됐다. */
    if (screen === 'play' && R && !R.done) showWrongCard(code, detail, correct, null, noteOverride);
    else if (screen === 'play') fbCard(false, ci.label, wrongNoteText(code, detail, correct, noteOverride));
    /* hurt()가 무한 모드를 끝내 리포트로 넘어간 경우 피드백 배지를 남기지 않는다 */
  }
  /* merge 정답 표기 — 아직 붙일 수 있는 짝 하나를 예로 든다 */
  function mergeCorrectText() {
    var left = (R.pairs || []).filter(function (p) { return !p.used; });
    if (!left.length) return R.d.out;
    var p = left[0];
    var r = Array.isArray(p.r) ? p.r.join(', ') : p.r;
    return (left.length > 1 ? '예: ' : '') + p.a + ' ↔ ' + p.b + ' → ' + r;
  }

  function hurt() {
    /* 하트는 캠페인·무한 모드의 판정 — 60초 타임어택은 타이머로만 끝난다(아케이드 공통 규약).
       캠페인은 하트가 비어도 탈락 없이 3개로 긴급 수리한다(수업용: 실패
       누적은 misses·등급·콤보 끊김·팁 차감으로 남기고, 진행은 막지 않는다).
       대신 6연속 서빙마다 하트 +1(serve)이라 하트 관리 자체는 의미를 갖는다. */
    if (S.mode === 'timeattack') { syncHud(); SFX.play('hurt'); return; }
    S.hp--;
    syncHud();
    SFX.play('hurt');
    if (S.hp <= 0) {
      if (S.mode === 'campaign') {
        S.hp = 3;
        syncHud();
        toast('긴급 수리! 하트를 3개 채웠어요');
      } else {
        endRun();
      }
    }
  }

  /* ------------------------------------------------------------- 서빙 */
  function serve(kind) {
    if (!R || R.done) return;
    R.done = true;
    run.correct++;
    run.total++;
    if (R.mistakes === 0) run.firstTry++;
    var st = stageStat();
    st.total++;
    st.correct++;
    if (R.mistakes === 0) st.firstTry++;
    /* 정확히 서빙한 주문마다 콤보 — pick·merge·scale 어느 라운드든 같다 */
    goodHit(true);

    var g = geom();
    var target = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : g.oven;
    /* 6연속 서빙마다 하트 +1(최대치까지) — 무한 모드는 하트 3개가 전부라
       실수 확률 15% 기준 평균 생존이 12.5→16.3서빙으로 늘고, 캠페인도
       긴급 수리 전에 스스로 회복할 길이 생긴다. 타임어택은 하트 없음. */
    if (S.mode !== 'timeattack' && S.combo > 0 && S.combo % 6 === 0 && S.hp < S.maxHp) {
      S.hp++;
      addText(target.x, target.y - 96, '💚 하트 +1', '#1f9d63', 18);
      ringFx(target.x, target.y - 40, 8, 56, 'rgba(31,157,99,0.8)');
    }
    S.ovenHot = 1;
    burst(target.x, target.y, 16, ['#ffd166', '#fff3c4', '#8fd8c9', '#ff9f43'], 1.3);
    ringFx(target.x, target.y, 10, 70, 'rgba(255,214,120,0.9)');
    if (!S.boss) emitFx(target.x, target.y - 8, 6, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
    addText(target.x, target.y - 40, '+' + bonus(120), '#c48d00', 22);
    /* 빠른 서빙 보너스 — 배율 밖 고정점(speedBonusPts 참고). 점수 텍스트 위에
       따로 띄워 '속도 때문에 더 받았다'는 게 한눈에 보이게 한다 */
    var speedPts = speedBonusPts();
    if (speedPts > 0) {
      S.score += speedPts;
      addText(target.x, target.y - 68, '⚡ 빠른 서빙 +' + speedPts, '#e07b00', speedPts >= 30 ? 20 : 17);
      if (speedPts >= 20) {
        ringFx(target.x, target.y - 24, 8, 54, 'rgba(255,170,40,0.9)');
        burst(target.x, target.y - 24, 8, ['#ffc53d', '#ff9f43', '#ffe681'], 0.8);
      }
    }
    SFX.play('serve');

    /* 주문값 + 팁 — 팁은 서빙 순간 남은 인내심에 비례한다 */
    var shop = S.shop || (S.shop = freshShop());
    var price = orderPrice(), tip = currentTip(), gain = price + tip;
    var prevLv = shop.level;
    shop.coins += gain;
    shop.tips += tip;
    shop.served++;
    shop.level = shopLevelOf(shop.coins);
    shop.flash = { round: R, kind: 'served', gain: gain, price: price, tip: tip };
    addText(target.x, target.y - 14, '+' + gain + '🪙', '#b97a00', 18);
    burst(target.x, target.y - 8, 10, ['#ffc53d', '#ffe681', '#fff3c4'], 0.9);
    coinFlyFx(target.x, target.y - 10, 4 + (tip >= 12 ? 2 : (tip >= 6 ? 1 : 0)));
    if (el.shop_coins) {
      el.shop_coins.classList.remove('bump');
      void el.shop_coins.offsetWidth;
      el.shop_coins.classList.add('bump');
    }
    if (shop.level > prevLv) {
      var up = shopInfo();
      ringFx(target.x, target.y, 14, 96, 'rgba(255,197,61,0.95)');
      burst(target.x, target.y - 20, 26, ['#ffc53d', '#ff9f43', '#8fd8c9', '#ff8fa3'], 1.5);
      /* 업그레이드 순간 축하 — 색종이 + 셰프 환호 + 손님 줄 환호 + 공방 박스 팝.
         새 장식은 drawShopGrowth에서 팝인으로 자라나 '뭐가 생겼는지'가 보인다.
         플레이를 막지 않는다(전부 pointer-events 없는 연출, 1.5초 안에 끝남). */
      confettiFx(22);
      S.upFx = { t: 0, dur: 1.5, lv: up.lv };
      shop.flash.upgraded = true;
      chefReact('upgrade', '공방 업그레이드! Lv.' + up.lv + ' ' + up.name + '!', 1.6);
      if (el.shop_box) {
        el.shop_box.classList.remove('upgraded');
        void el.shop_box.offsetWidth;
        el.shop_box.classList.add('upgraded');
        clearTimeout(el.shop_box._upT);
        el.shop_box._upT = setTimeout(function () { el.shop_box.classList.remove('upgraded'); }, 1600);
      }
      toast('🎉 공방 업그레이드 Lv.' + up.lv + ' · ' + up.icon + ' ' + up.name + '!');
      SFX.play('upgrade'); /* 클리어 선율과 구분 — 서빙 종 뒤에 이어진다(audio.js) */
      rememberShopBest();
    }

    if (S.boss && !S.boss.dead) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 1;
      SFX.play('bossHit');
      /* 피격 체감 — 보라 스파크 + 충격 링 + '쿵! -1' (HP바는 hpShow가 뒤따라 줄어든다) */
      var impactY = target.y - view.h * 0.09;
      emitFx(target.x, impactY, 12, 'spark', ['#c86bd8', '#ffd166', '#ffffff']);
      ringFx(target.x, impactY, 8, 64, 'rgba(200,107,216,0.9)');
      addText(target.x + view.w * 0.10, impactY - 26, '쿵! -1', '#8a3ffc', 18);
      if (S.boss.hp === 0) {
        S.boss.dead = 1;
        S.boss.deadT = 0;
        SFX.play('bossDown');
        comboPop('보스 격파!');
        /* 격파 연출 — 큰 폭발 + 이중 링 + 흔들림, 보스는 가라앉으며 사라진다(drawBoss) */
        burst(target.x, impactY, 34, ['#c86bd8', '#ffd166', '#ff8fa3', '#8fd8c9'], 1.7);
        ringFx(target.x, impactY, 14, 120, 'rgba(255,214,120,0.95)');
        ringFx(target.x, impactY, 6, 78, 'rgba(200,107,216,0.9)');
        if (!RM) { S.shake = Math.max(S.shake, 0.8); S.flash = Math.max(S.flash, 0.5); S.flashColor = 'rgba(255,240,200,0.35)'; }
        bossSay('으악… 내 믹서가…!', 1.6);
        chefReact('cheer', '해냈다! 보스 격파!', 1.6);
      } else if (S.boss.hp <= Math.ceil(S.boss.max / 3) && !S.boss.enraged) {
        /* 분노 구간 진입 — 붉은 오라·증기·위협 대사 (drawBoss/update) */
        S.boss.enraged = true;
        bossSay('으르렁… 아직 안 끝났다!', 1.9);
        chefReact('cheer', '조금만 더! 흔들리고 있어!', 1.25);
      } else {
        bossSay(pick(BOSS_HURT), 1.1);
      }
      syncHud();
    }

    syncOrder();
    syncHud();
    fbCard(true, '서빙 완료!',
      (kind === 'merge' ? '같은 항끼리 정확히 합쳤어요.' : (R.d.out ? R.d.out + ' — 정답이에요.' : '정답이에요.')) +
      ' 🪙 주문값 ' + price + ' + 팁 ' + tip + ' = ' + gain + '코인' +
      (speedPts > 0 ? ' · ⚡ 빠른 서빙 +' + speedPts + '점' : ''));

    later(900, function () { nextRound(); });
  }

  function nextRound() {
    if (mode === 'campaign') {
      if (S.roundIdx + 1 >= S.rounds.length) { stageClear(); return; }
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
    el.feed.innerHTML = '<b>' + esc(title) + '</b>' + (note ? '<span>' + esc(note) + '</span>' : '');
    clearTimeout(fbTimer);
    fbTimer = setTimeout(function () { el.feed.className = 'feed' + (good ? ' good' : ''); }, good ? 1500 : 2600);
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
    if (!(dt > 0) || !isFinite(dt)) dt = 0; /* NaN·음수 dt가 전 상태를 오염시키지 않게 */
    /* 한 번 NaN이 된 수치(점수·하트·타이머)는 스스로 회복하지 못하므로 여기서 되돌린다 */
    S.t = fin(S.t, 0); S.score = fin(S.score, 0); S.combo = fin(S.combo, 0);
    S.maxCombo = fin(S.maxCombo, 0); S.fever = fin(S.fever, 0);
    S.hp = fin(S.hp, S.maxHp || 3); S.shake = fin(S.shake, 0);
    S.flash = fin(S.flash, 0); S.ovenHot = fin(S.ovenHot, 0);
    if (mode === 'timeattack') S.timeLeft = fin(S.timeLeft, 0);
    if (R) { R.t = fin(R.t, 0); R.pT = fin(R.pT, 0); R.mistakes = fin(R.mistakes, 0); }
    /* 파티클 상한 — 정상 플레이에서는 닿지 않는 값이라 연출은 그대로고,
       비정상 누적(연속 서빙·재시작 겹침) 때만 오래된 것부터 버린다 */
    if (S.parts.length > 520) S.parts.splice(0, S.parts.length - 520);
    if (S.texts.length > 60) S.texts.splice(0, S.texts.length - 60);
    if (S.rings.length > 80) S.rings.splice(0, S.rings.length - 80);
    S.t += dt;
    if (S.fever > 0) {
      S.fever -= dt;
      if (S.fever <= 0) {
        S.fever = 0;
        document.body.classList.remove('fever');
        if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
        /* 피버가 조용히 꺼지면 왜 점수가 줄었는지 모른다 — 짧게 알린다.
           다른 반응(서빙 기쁨 등)이 진행 중이면 덮지 않는다. */
        SFX.play('feverEnd'); /* 피버가 꺼진 걸 귀로도 알린다 — 아주 작게 */
        syncHud(); /* 콤보 필의 🔥·fever 표시도 같이 끈다(다음 이벤트까지 남던 것) */
        var rxF = rxState();
        if (rxF && (rxF.mood === 'idle' || rxF.mood === 'nod' || rxF.mood === 'fever')) {
          chefReact('nod', '피버 끝! 콤보 다시 쌓자', 0.8);
        }
      } else if (el.hud_fever) {
        /* 피버 남은 시간을 배지 게이지(--ff)로, 마지막 1.5초는 깜빡여 알린다 */
        var ffr = clamp(S.fever / 5.5, 0, 1);
        if (Math.abs(ffr - (S._ff || 0)) > 0.015) {
          S._ff = ffr;
          el.hud_fever.style.setProperty('--ff', ffr.toFixed(3));
        }
        var feverEnding = S.fever <= 1.5;
        if (S._feverEnding !== feverEnding) { S._feverEnding = feverEnding; el.hud_fever.classList.toggle('ending', feverEnding); }
      }
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    if (S.ovenHot > 0) S.ovenHot = Math.max(0, S.ovenHot - dt * 1.4);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    /* 영역 E — 반응 타이머 · 배너 · 보스 상태 */
    var rx = rxState();
    if (rx) {
      if (rx.t > 0) { rx.t -= dt; if (rx.t <= 0) rx.mood = 'idle'; }
      if (rx.bubbleT > 0) rx.bubbleT -= dt;
      if (S.fever > 0 && !RM) { /* 피버 동안 셰프 발밑에서 불꽃이 계속 오른다 */
        rx.emit -= dt;
        if (rx.emit <= 0) {
          rx.emit = 0.14;
          var fcp = chefPoint();
          emitFx(fcp.x + (Math.random() - 0.5) * fcp.ch * 0.55, fcp.y - fcp.ch * 0.12, 2, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
        }
      }
    }
    if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.dur) S.banner = null; }
    if (S.upFx) { S.upFx.t += dt; if (S.upFx.t >= S.upFx.dur) S.upFx = null; }
    if (S.boss) {
      var bo = S.boss;
      if (bo.intro > 0) bo.intro = Math.max(0, bo.intro - dt * 1.35);
      if (bo.taunt > 0) bo.taunt = Math.max(0, bo.taunt - dt * 1.6);
      if (bo.speechT > 0) bo.speechT -= dt;
      if (bo.dead) bo.deadT = (bo.deadT || 0) + dt;
      if (bo.hpShow === undefined) bo.hpShow = bo.hp;
      bo.hpShow += (bo.hp - bo.hpShow) * Math.min(1, dt * 6); /* HP바 잔상 */
      if (bo.enraged && !bo.dead && !RM) { /* 분노 증기 */
        bo.emit = (bo.emit || 0) - dt;
        if (bo.emit <= 0) {
          bo.emit = 0.22;
          var bp = A.iu(A.anchor().boss[0], A.anchor().boss[1]);
          emitFx(bp.x + (Math.random() - 0.5) * 44, bp.y - view.h * 0.17, 2, 'drop', ['#cfd8e6', '#ffffff']);
        }
      }
    }

    /* 타이머 */
    if (mode === 'timeattack') {
      S.timeLeft -= dt;
      if (S.timeLeft <= 5 && S.timeLeft > 0) {
        var t3sec = Math.ceil(S.timeLeft);
        if (t3sec !== S.taBeep) { S.taBeep = t3sec; SFX.play('countdown', { n: t3sec }); /* 남은 초 — 줄수록 높게(audio.js) */ }
      }
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
    }
    /* 무한 모드 scale 벨트 가속은 아래 beltSpeed 식 하나로만 한다.
       예전엔 S.speed(30초마다 +16%, 무상한)를 겹쳐 곱해 3분이면
       0.67W/초(칩 루프 1.5초), 10분이면 1.43W/초까지 폭주했다. */

    if (!R) return;
    R.t += dt;

    /* 영역 A: 인내심 시계는 손쓸 수 있는 구간에만 전진한다.
       유예는 실시간으로 소모되고, 그 뒤에도 정답이 아직 안 왔으면
       patienceHold()의 'wait'가 멈춤을 이어받는다. 벨트 자체는
       아래에서 실시간으로 계속 움직인다. */
    if (R.grace > 0) R.grace = Math.max(0, R.grace - dt);
    else if (!R.done && !patienceHold()) R.pT = (R.pT || 0) + dt;

    /* 라운드 제한 시간 — 인내심 게이지와 같은 시계(R.pT) */
    if (S.roundLimit > 0 && !R.done && !QA_FREEZE) {
      var left = S.roundLimit - patienceElapsed();
      if (left <= 0 && !R.timeout) {
        R.timeout = true;
        timeoutRound();
      }
    }

    var G = R.G || geom();
    /* scale 칩 벨트 속도. 캠페인은 0.20 고정(칩 루프 5초), 타임어택·무한은
       0.18에서 초당 0.0022씩 올라 0.34(루프 약 2.9초)에서 캡. pick은
       pickBeltSpeed 곡선을 쓴다. */
    var beltSpeed = G.W * 0.20;
    if (mode !== 'campaign') beltSpeed = G.W * Math.min(0.34, 0.18 + S.t * 0.0022);
    if (QA_FREEZE) beltSpeed = 0;
    else if (QA_SLOW) beltSpeed *= 0.25;
    var pickSpeed = R.d.k === 'pick' ? pickBeltSpeed(G) : 0;
    if (R.d.k === 'pick') {
      R.beltSpeedNow = pickSpeed;
      if (R.gateFlash > 0) R.gateFlash = Math.max(0, R.gateFlash - dt / 0.55);
    }

    /* 벨트 이동 */
    if (R.d.k === 'pick' || R.d.k === 'scale') {
      R.belt.concat(R.chips).forEach(function (it) {
        if (it.wrongT > 0) it.wrongT = Math.max(0, it.wrongT - dt);
        if (it.landT > 0) it.landT = Math.max(0, it.landT - dt);
        if (it.cool > 0) {
          it.cool = Math.max(0, it.cool - dt);
          /* 식은 칩이 다시 잡을 수 있게 되는 순간을 링으로 알린다 */
          if (it.cool === 0 && R.d.k === 'scale' && (it.state === 'belt' || it.state === 'return')) {
            ringFx(it.x, it.y, 6, Math.max(30, it.w * 0.55), 'rgba(31,157,99,0.75)');
          }
        }
        if (it.state === 'fly') {
          it.flyT = (it.flyT || 0) + dt;
          var k = Math.min(1, it.flyT / 0.42);
          var tg = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : G.oven;
          it.x = it.sx + (tg.x - it.sx) * k;
          it.y = it.sy + (tg.y - it.sy) * k - Math.sin(k * Math.PI) * G.H * 0.10;
          it.scale = 1 - k * 0.5;
          if (k >= 1 && it.state === 'fly') {
            it.state = 'gone';
            if (R.d.k === 'pick' && !R.done) serve('pick');
          }
          return;
        }
        if (it.state === 'return' && it.ret) {
          var rk = Math.min(1, (it.ret.t += dt / (it.ret.dur || 0.38)));
          /* easeOutBack — 제자리를 살짝 지나쳤다가 튕겨 앉는다(merge와 같은 감각) */
          var re = RM ? rk : 1 + 2.0 * Math.pow(rk - 1, 3) + 1.0 * Math.pow(rk - 1, 2);
          it.x = it.ret.fx + (it.ret.tx - it.ret.fx) * re;
          it.y = it.ret.fy + (it.ret.ty - it.ret.fy) * re - Math.sin(rk * Math.PI) * (it.ret.hop || 22);
          it.alpha = it.cool > 0 ? 0.55 : 1;
          if (rk >= 1) {
            var rkind = it.ret.kind;
            it.state = 'belt'; it.x = it.ret.tx; it.y = it.ret.ty; it.ret = null;
            it.landT = 0.20;
            if (rkind === 'wrong') ringFx(it.x, it.y, 6, Math.max(30, it.w * 0.55), 'rgba(226,87,111,0.8)');
            else if (rkind === 'miss') ringFx(it.x, it.y, 6, Math.max(26, it.w * 0.48), 'rgba(125,141,166,0.7)');
          }
          return;
        }
        if (it.state !== 'belt') return;
        if (R.d.k === 'pick') {
          /* 한 번만 지나간다 — 왼쪽 출구를 빠져나가면 돌아오지 않는다 */
          it.off -= (pickSpeed * dt) / G.W;
          it.x = it.off * G.W;
          it.y = G.beltY;
          it.alpha = 1;
          /* 출구 임박 틱 — 어느 칩이든 임박 구간에 들어설 때 한 번만
             작게 울려 '지금 결정'을 귀로도 알린다(위치 기준이라 정답
             표시가 아니다). 오답 카드로 멈춘 동안은 update 자체가
             멈추므로, 재개 뒤에야 울린다. */
          if (!R.done && !it.warned && pickSpeed > 1 &&
              pickExitCritical(it, G, pickExitEta(it, G))) {
            it.warned = true;
            SFX.play('tick');
          }
          if (it.x + it.w / 2 < -4) {
            it.state = 'gone';
            it.passed = true;
            if (it.ok) missPick(it);
            else if (!R.done) {
              /* 오답을 담지 않고 흘려보낸 순간을 확실히 보상한다 —
                 예전엔 칩이 사라진 뒤 작은 회색 글씨뿐이라 잘한 건지
                 알기 어려웠다. 출구가 초록으로 번쩍이고, 연속 횟수를
                 세어 '보내는 것도 실력'임을 보여 준다(점수는 그대로). */
              R.passStreak = (R.passStreak || 0) + 1;
              R.gateFlash = 1;
              addText(76, G.beltY - G.chipH * 1.52,
                R.passStreak >= 2 ? ('잘 보냈어요 ✓ ×' + R.passStreak) : '잘 보냈어요 ✓',
                '#1f9d63', 15);
              ringFx(16, G.beltY, 8, Math.max(30, G.chipH * 0.72), 'rgba(31,157,99,0.8)');
              if (!RM) burst(18, G.beltY, 6, ['#8fd8c9', '#c8f2df', '#ffd166'], 0.55);
              SFX.play('pass', { n: R.passStreak }); /* 연속으로 보낼수록 음이 오른다 */
            }
          }
          return;
        }
        it.off -= (beltSpeed * dt) / G.W;
        if (it.off * G.W + it.w * 0.5 < -it.w) it.off += 1;
        it.x = it.off * G.W + it.w * 0.5;
        it.y = G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0));
        it.alpha = it.cool > 0 ? 0.55 : 1;
      });
    }

    /* 탄환 */
    if (R.bullets.length) {
      var sc = R.scale;
      for (var bi = R.bullets.length - 1; bi >= 0; bi--) {
        var b = R.bullets[bi];
        b.t += dt;
        if (b.t >= (b.pan ? 0.34 : 0.24)) {
          /* 명중 — 같은 칩이 양쪽 접시에 동시에 얹힌다.
             양쪽이 똑같이 내려앉고(dip) 같은 연산 배지가 양쪽에 남으며,
             저울은 놓은 쪽으로 살짝 밀렸다가 스프링으로 균형을 되찾는다.
             무작위 기울기가 아니라 '양변에 똑같이 했으니 균형 유지'가
             몸으로 읽히는 순서다 */
          var chip = b.chip;
          var step = R.d.steps[R.step];
          var lastStep = R.step + 1 >= R.d.steps.length;
          R.cur = { l: step.l, r: step.r };
          R.step++;
          /* 역연산 명중 1회 +30 — merge 합체와 같은 중간 점수. 예전엔
             3단계 저울 문제도 한 번 담는 pick과 서빙 점수가 같았다. */
          addText(sc.x, sc.y - sc.w * 0.20, '+' + bonus(30), '#c48d00', 14);
          sc.flash = 1;
          sc.dipT = 0;
          sc.eqPop = 1;
          sc.applied = { label: step.op, t: 0 };
          if (!RM) sc.tiltV = (sc.tiltV || 0) + (b.side || 1) * (lastStep ? 0.50 : 0.85);
          else { sc.tilt = 0; sc.tiltV = 0; }
          S.shake = Math.max(S.shake, RM ? 0 : 0.35);
          (panCenters() || []).forEach(function (pan) {
            burst(pan.x, pan.y - sc.w * 0.04, 7, ['#ffd166', '#fff3c4', '#8fd8c9'], 0.8);
            ringFx(pan.x, pan.y - sc.w * 0.03, 8, sc.w * 0.20, 'rgba(255,214,120,0.9)');
          });
          if (S.fever <= 0) chefReact('nod', '', 0.4); /* 역연산 명중에 작게 끄덕인다 */
          SFX.play('pan');
          markChips();
          R.bullets.splice(bi, 1);
          chip.state = 'gone';
          syncHud();
          syncScalePrompt(); /* 사라진 칩을 뺀 목록으로 aria-label 갱신 */
          if (lastStep) {
            SFX.play('balance');
            /* 균형이 잦아드는 걸 보고 서빙 — 인내심은 이 구간 멈춰 있다 */
            later(RM ? 320 : 560, function () { if (R && !R.done) serve('scale'); });
          }
        }
      }
    }

    /* 저울 흔들림 — 감쇠 스프링이라 0을 지나쳐 반대쪽으로 살짝 갔다가
       잦아들며 수평으로 돌아온다(균형 회복). tiltV는 착지·거부 때만 준다 */
    if (R.d.k === 'scale' && R.scale) {
      var s2 = R.scale;
      if (RM) { s2.tilt = 0; s2.tiltV = 0; s2.dipY = 0; }
      else {
        s2.tiltV = (s2.tiltV || 0) + (-s2.tilt * 90 - (s2.tiltV || 0) * 9) * dt;
        s2.tilt += s2.tiltV * dt;
        if (Math.abs(s2.tilt) < 0.0004 && Math.abs(s2.tiltV) < 0.004) { s2.tilt = 0; s2.tiltV = 0; }
        /* 양쪽 접시가 똑같이 내려앉았다 올라오는 dip */
        if (s2.dipT < 1) s2.dipT = Math.min(1, s2.dipT + dt / 0.5);
        s2.dipY = Math.sin((s2.dipT || 0) * Math.PI) * s2.w * 0.014;
      }
      if (s2.flash > 0) s2.flash = Math.max(0, s2.flash - dt * 1.8);
      if (s2.eqPop > 0) s2.eqPop = Math.max(0, s2.eqPop - dt * 1.7);
      if (s2.reject > 0) s2.reject = Math.max(0, s2.reject - dt * 1.5);
      if (s2.applied) {
        s2.applied.t += dt;
        if (s2.applied.t > 0.85) s2.applied = null;
      }
      /* 손가락이 멈춰 있어도 기울어지는 접시를 하이라이트가 따라간다 */
      if (R.drag) refreshDragPan();
    }

    /* 항 애니메이션 */
    if (R.d.k === 'merge') {
      if (R.mergeReject) {
        R.mergeReject.t += dt;
        if (R.mergeReject.t > 1.7) R.mergeReject = null;
      }
      R.tokens.forEach(function (t) {
        if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 3);
        if (t.fresh > 0) t.fresh = Math.max(0, t.fresh - dt * 1.05);
        if (t.state === 'bench') {
          t.x += (t.hx - t.x) * Math.min(1, dt * 14);
          t.y += (t.hy - t.y) * Math.min(1, dt * 14);
        }
        if (t.state === 'bounce' && t.bounce) {
          var bk = Math.min(1, (t.bounce.t += dt / (t.bounce.dur || 0.42)));
          /* easeOutBack — 제자리를 살짝 지나쳤다가 튕겨 앉는다 */
          var be = 1 + 2.2 * Math.pow(bk - 1, 3) + 1.2 * Math.pow(bk - 1, 2);
          t.x = t.bounce.fx + (t.hx - t.bounce.fx) * be;
          t.y = t.bounce.fy + (t.hy - t.bounce.fy) * be - Math.sin(bk * Math.PI) * t.bounce.hop;
          if (bk >= 1) { t.state = 'bench'; t.x = t.hx; t.y = t.hy; t.bounce = null; }
        }
        if (t.state === 'pop') {
          t.pop += dt * 3.4;
          t.alpha = Math.min(1, t.pop * 1.6);
          var k2 = Math.min(1, t.pop);
          t.x = t.px + (t.hx - t.px) * k2;
          t.y = t.py + (t.hy - t.py) * k2;
          if (k2 >= 1) { t.state = 'bench'; t.alpha = 1; }
        }
        if (t.state === 'gone') {
          t.goneT = (t.goneT || 0) + dt;
          t.alpha = Math.max(0, 1 - t.goneT * 3);
        }
      });
    }

    /* 파티클 */
    for (var i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      if (p.delay > 0) { p.delay -= dt; continue; } /* 코인·색종이 시차 출발 */
      p.life += dt;
      if (p.homing) { /* 코인 — 카운터 쪽으로 가속해 빨려 들어간다 */
        var hdx = p.tx - p.x, hdy = p.ty - p.y;
        var hd = Math.sqrt(hdx * hdx + hdy * hdy);
        if (hd < 16) { p.life = p.max + 1; }
        else {
          var hsp = 340 + p.life * 620;
          p.vx += (hdx / hd * hsp - p.vx) * Math.min(1, dt * 7);
          p.vy += (hdy / hd * hsp - p.vy) * Math.min(1, dt * 7);
        }
      } else {
        p.vy += 620 * (p.g === undefined ? 1 : p.g) * dt; /* 하트·불꽃은 떠오른다 */
        if (p.shape === 'confetti') p.vx += Math.sin(p.spin * 2.2) * 26 * dt; /* 팔랑임 */
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.spin += dt * 8;
      if (p.life > p.max) S.parts.splice(i, 1);
    }
    for (var j = S.texts.length - 1; j >= 0; j--) {
      var tx = S.texts[j];
      tx.life += dt; tx.y -= 26 * dt;
      if (tx.life > tx.max) S.texts.splice(j, 1);
    }
    for (var k = S.rings.length - 1; k >= 0; k--) {
      var rg = S.rings[k];
      rg.life += dt;
      if (rg.life > rg.max) S.rings.splice(k, 1);
    }
  }

  /* 라운드 넘김 예약 — 멈춘 동안에는 넘기지 않는다(멈춘 화면 뒤에서 다음 주문이 시작되던 문제).
     재시작으로 라운드 객체가 바뀌면 예약은 버린다. */
  function later(ms, fn) {
    var rid = R, tries = 0;
    function step() {
      if (screen !== 'play' || R !== rid) return;
      if (paused) { setTimeout(step, 120); return; }
      try { fn(); } catch (e) {
        /* 예약 콜백(다음 라운드·서빙)이 한 번 던졌다고 판이 멈추지 않게 두 번까지 재시도.
           대상 콜백은 R.done·라운드 객체 검사로 중복 실행에 안전하다. */
        reportErr(e);
        if (++tries <= 2 && screen === 'play' && R === rid) setTimeout(step, 120);
      }
    }
    return setTimeout(step, ms);
  }

  function timeoutRound() {
    if (!R || R.done) return;
    /* 시간 초과는 실패한 주문 — 연속 콤보도 여기서 끊는다 */
    var prevComboT = S.combo;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
    if (prevComboT >= 2) comboPop(prevComboT + ' 콤보 끊김…', 'break');
    chefReact('oops', '시간 초과! 다음 주문 가자!', 1.1);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay('시간이 다 됐군, 후후!', 1.5); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    if (S.shop) S.shop.flash = { round: R, kind: 'timeout' };
    R.done = true;
    syncOrder();
    syncShop();
    SFX.play('timeout');
    hurt();
    if (screen === 'play') {
      showWrongCard(R.d.code, '시간 초과 — 고르지 못함', R.d.out, function () { nextRound(); });
    } else {
      later(1400, function () { nextRound(); });
    }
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
    drawShopGrowth(G);

    /* 오븐 불빛 */
    var an = A.anchor();
    var ov = A.iu(an.oven[0], an.oven[1]);
    var hot = 0.45 + (S ? S.ovenHot : 0) * 0.9;
    if (!(S && S.boss)) A.ovenGlow(ctx, ov.x, ov.y, Math.min(W, H) * (view.tall ? 0.17 : 0.20), hot, S ? S.t : 0);

    /* 보스 */
    if (S && S.boss && (!S.boss.dead || (S.boss.deadT || 0) < 1.0)) drawBoss(); /* 격파 후 1초 가라앉는 잔상 */

    /* 셰프 */
    drawChef(G);

    /* 조리대 물체 */
    if (R) {
      if (R.d.k === 'merge') drawBench(G);
      if (R.d.k === 'scale') drawScale(G);
    }

    /* 벨트 칩 */
    if (R && (R.d.k === 'pick' || R.d.k === 'scale')) drawBelt(G);

    /* 탄환 */
    if (R && R.bullets.length) drawBullets();

    /* 파티클 */
    drawFx();

    /* 플래시 */
    if (S && S.flash > 0) {
      ctx.fillStyle = S.flashColor || 'rgba(255,255,255,0.2)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    /* 피버 테두리 — 이중 프레임 + 가장자리 비네트 + 모서리 불꽃 점 */
    if (S && S.fever > 0) {
      ctx.save();
      var pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(S.t * 8);
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(255,170,40,0)');
      vg.addColorStop(1, 'rgba(255,140,30,' + (0.10 + 0.10 * pulse) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.45 + 0.35 * pulse) + ')';
      ctx.lineWidth = 7;
      ctx.strokeRect(3.5, 3.5, W - 7, H - 7);
      ctx.strokeStyle = 'rgba(224,83,154,' + (0.28 + 0.28 * (1 - pulse)) + ')';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      if (!RM) {
        ctx.fillStyle = 'rgba(255,220,140,0.95)';
        for (var ci = 0; ci < 14; ci++) {
          var cph = (S.t * 0.55 + ci / 14) % 1; /* 테두리를 도는 불꽃 점 */
          var per = 2 * (W + H), dd = cph * per, fx2, fy2;
          if (dd < W) { fx2 = dd; fy2 = 4; }
          else if (dd < W + H) { fx2 = W - 4; fy2 = dd - W; }
          else if (dd < 2 * W + H) { fx2 = W - (dd - W - H); fy2 = H - 4; }
          else { fx2 = 4; fy2 = H - (dd - 2 * W - H); }
          ctx.beginPath();
          ctx.arc(fx2, fy2, 2.6 + 1.6 * Math.sin(S.t * 10 + ci * 2.1), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    /* 스테이지 전환 배너 — 가장 위에 */
    if (S && S.banner) drawBanner();
    ctx.restore();
  }

  /* 말풍선 — (cx, topY)는 말풍선 아래쪽 중심, 꼬리는 (tailX, tailY)를 가리킨다 */
  function drawBubble(cx, topY, text, kind, tailX, tailY) {
    if (!text) return;
    var fs = clamp(view.w * 0.033, 11, 15);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var tw = ctx.measureText(text).width;
    var bw2 = Math.min(view.w * 0.66, tw + fs * 1.7);
    var bh2 = fs + 15;
    var x = clamp(cx - bw2 / 2, 6, Math.max(6, view.w - bw2 - 6));
    var y = Math.max(6, topY - bh2);
    var border = kind === 'boss' ? 'rgba(160,80,200,0.65)' : 'rgba(224,163,0,0.7)';
    /* 꼬리 */
    var txp = clamp(tailX === undefined ? cx : tailX, x + 12, x + bw2 - 12);
    ctx.beginPath();
    ctx.moveTo(txp - 7, y + bh2 - 2);
    ctx.lineTo(txp + 7, y + bh2 - 2);
    ctx.lineTo(tailX === undefined ? cx : tailX, tailY === undefined ? topY + 8 : tailY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    /* 몸통 */
    A.roundRect(ctx, x, y, bw2, bh2, bh2 * 0.42);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = kind === 'boss' ? '#6b2d8f' : '#8a6100';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + bw2 / 2, y + bh2 / 2 + 1);
    ctx.restore();
  }

  /* 스테이지 전환 배너 — 슬라이드인 리본 + 킥커/제목/부제, 입력은 막지 않는다 */
  function drawBanner() {
    var b = S.banner, W = view.w, H = view.h;
    var k = clamp(b.t / b.dur, 0, 1);
    var alpha = k < 0.14 ? k / 0.14 : (k > 0.76 ? Math.max(0, (1 - k) / 0.24) : 1);
    var slide = RM ? 0 : (1 - Math.min(1, k / 0.20)) * -W * 0.07;
    var bossKind = b.kind === 'boss';
    var bh3 = clamp(H * 0.135, 66, 108);
    var cy = H * 0.30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(slide, 0);
    var g = ctx.createLinearGradient(0, 0, W, 0);
    if (bossKind) {
      g.addColorStop(0, 'rgba(90,30,120,0)');
      g.addColorStop(0.18, 'rgba(90,30,120,0.88)');
      g.addColorStop(0.82, 'rgba(140,40,110,0.88)');
      g.addColorStop(1, 'rgba(140,40,110,0)');
    } else {
      g.addColorStop(0, 'rgba(255,248,230,0)');
      g.addColorStop(0.18, 'rgba(255,248,230,0.94)');
      g.addColorStop(0.82, 'rgba(255,240,205,0.94)');
      g.addColorStop(1, 'rgba(255,240,205,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, bh3);
    ctx.fillStyle = bossKind ? 'rgba(255,143,163,0.9)' : 'rgba(224,163,0,0.75)';
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, 2.5);
    ctx.fillRect(-W * 0.08, cy + bh3 / 2 - 2.5, W * 1.16, 2.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var kickFs = clamp(W * 0.028, 10, 13);
    ctx.font = A.fontStr(kickFs, 900);
    ctx.fillStyle = bossKind ? '#ffd0d9' : '#c48d00';
    ctx.fillText(bossKind ? '⚠ 보스 주문' : '스테이지 시작', W / 2, cy - bh3 * 0.30);
    var titleFs = clamp(W * 0.058, 20, 36);
    ctx.font = A.fontStr(titleFs, 900);
    while (ctx.measureText(b.title).width > W * 0.92 && titleFs > 14) {
      titleFs -= 2;
      ctx.font = A.fontStr(titleFs, 900);
    }
    ctx.fillStyle = bossKind ? '#ffffff' : '#22314a';
    ctx.fillText(b.title, W / 2, cy + bh3 * 0.02);
    if (b.sub) {
      var subFs = clamp(W * 0.031, 11, 15);
      ctx.font = A.fontStr(subFs, 700);
      while (ctx.measureText(b.sub).width > W * 0.92 && subFs > 9) {
        subFs -= 1;
        ctx.font = A.fontStr(subFs, 700);
      }
      ctx.fillStyle = bossKind ? 'rgba(255,230,240,0.92)' : '#4f6484';
      ctx.fillText(b.sub, W / 2, cy + bh3 * 0.33);
    }
    ctx.restore();
  }

  /* 공방 성장 시각화 — 레벨이 오를수록 캔버스 장식이 쌓인다(아트 파일은 그대로).
     칩·조리대·저울보다 먼저 그려서 플레이 요소를 가리지 않는다. */
  function drawShopGrowth(G) {
    if (!S || !S.shop) return;
    var lv = S.shop.level, W = G.W, H = G.H, t = S.t;
    /* 다음 업그레이드 임박(80%↑)하면 생길 장식을 고스트로 미리 보여 준다 */
    var infoG = SHOP_LEVELS[clamp(lv, 1, 5) - 1], nextG = SHOP_LEVELS[lv] || null;
    var fracG = nextG ? clamp((S.shop.coins - infoG.need) / (nextG.need - infoG.need), 0, 1) : 1;
    var ghost = !!nextG && fracG >= 0.8;
    if (lv < 2 && !ghost) return;
    /* 방금 업그레이드한 레벨의 장식은 팝인으로 자라난다 */
    var popK = 1;
    if (!RM && S.upFx && S.upFx.lv === lv) {
      var pk = clamp(S.upFx.t / (S.upFx.dur * 0.55), 0, 1);
      popK = 1 + 2.2 * Math.pow(pk - 1, 3) + 1.2 * Math.pow(pk - 1, 2); /* easeOutBack */
    }
    ctx.save();
    if (lv >= 2) {
    /* Lv.2+ 전구 줄 — 천장에 늘어진 가랜드 */
    var bulbCols = ['#ffc53d', '#ff8fa3', '#8fd8c9', '#7ec8ff', '#c9a7ff'];
    var rows = lv >= 5 ? 2 : 1;
    for (var row = 0; row < rows; row++) {
      var y0 = 4 + row * Math.max(14, H * 0.028);
      var sag = Math.max(12, H * (row ? 0.030 : 0.040));
      ctx.strokeStyle = 'rgba(120,90,40,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, y0);
      ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 4, y0);
      ctx.stroke();
      var n = Math.max(7, Math.round(W / 46));
      for (var i = 0; i <= n; i++) {
        var u = i / n;
        var bx = u * W;
        var by = y0 + 4 * u * (1 - u) * sag + 3; /* 2차 베지어 곡선 위의 점 */
        var tw = 0.72 + 0.28 * Math.sin(t * 3 + i * 1.7 + row * 2);
        var bScale = ((lv === 2 && row === 0) || (lv === 5 && row === 1)) ? Math.max(0.15, popK) : 1;
        var br = Math.max(2.6, W * 0.006) * bScale;
        ctx.save();
        if (lv >= 4) { /* 황금 오븐 공방부터 전구가 은은하게 번진다 */
          ctx.globalAlpha = tw * 0.30;
          ctx.fillStyle = bulbCols[(i + row * 2) % bulbCols.length];
          ctx.beginPath();
          ctx.arc(bx, by, br * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = tw;
        ctx.fillStyle = bulbCols[(i + row * 2) % bulbCols.length];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    /* Lv.3+ 간판 — 오븐 위쪽 벽에 걸린 나무 간판 */
    if (lv >= 3) {
      var sw = clamp(W * 0.24, 84, 150), sh = clamp(H * 0.052, 24, 36);
      var sx = Math.max(8, W * 0.035), sy = Math.max(26, H * 0.055);
      if (lv === 3) { /* 새 간판이 톡 튀어 붙는다 */
        var sScale = Math.max(0.2, popK);
        sx += sw * (1 - sScale) / 2; sy += sh * (1 - sScale) / 2;
        sw *= sScale; sh *= sScale;
      }
      A.softShadow(ctx, sx + sw / 2, sy + sh + 4, sw * 0.46, 5, 0.18);
      A.roundRect(ctx, sx, sy, sw, sh, 9);
      var sg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      sg.addColorStop(0, lv >= 5 ? '#ffe9a8' : '#fff6dd');
      sg.addColorStop(1, lv >= 4 ? '#ffd98a' : '#ffe9bd');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.lineWidth = lv >= 4 ? 2.6 : 1.8;
      ctx.strokeStyle = lv >= 4 ? 'rgba(196,141,0,0.85)' : 'rgba(180,130,50,0.55)';
      ctx.stroke();
      ctx.font = A.fontStr(clamp(sh * 0.44, 11, 16), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8a6100';
      ctx.fillText((lv >= 5 ? '👑 ' : '') + '수식 공방 Lv.' + lv, sx + sw / 2, sy + sh * 0.68);
    }
    /* Lv.4+ 화분 — 아래 양쪽 모서리(벨트 칩이 위로 지나간다) */
    if (lv >= 4) {
      [W * 0.045, W * 0.955].forEach(function (px) {
        var pw = clamp(W * 0.055, 22, 40) * (lv === 4 ? Math.max(0.2, popK) : 1), ph = pw * 0.78, py = H - 4;
        ctx.fillStyle = '#5fae5f';
        [[-0.30, -1.15, 0.34], [0, -1.45, 0.40], [0.30, -1.15, 0.34]].forEach(function (leaf) {
          ctx.beginPath();
          ctx.arc(px + leaf[0] * pw, py - ph + leaf[1] * pw * 0.55, pw * leaf[2], 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#d97b4f';
        ctx.beginPath();
        ctx.moveTo(px - pw / 2, py - ph);
        ctx.lineTo(px + pw / 2, py - ph);
        ctx.lineTo(px + pw * 0.36, py);
        ctx.lineTo(px - pw * 0.36, py);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b95f36';
        ctx.fillRect(px - pw / 2, py - ph, pw, Math.max(3, ph * 0.18));
      });
    }
    /* Lv.5 반짝이 */
    if (lv >= 5) {
      for (var s = 0; s < 10; s++) {
        var ph2 = t * 1.6 + s * 2.39;
        var gx = W * (0.06 + 0.88 * ((s * 0.37) % 1));
        var gy = H * (0.08 + 0.30 * ((s * 0.53) % 1)) + Math.sin(ph2) * 4;
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(ph2 * 2));
        ctx.fillStyle = '#ffd166';
        var r = Math.max(2.4, W * 0.005) * (lv === 5 ? Math.max(0.2, popK) : 1);
        ctx.beginPath();
        ctx.moveTo(gx, gy - r * 1.8); ctx.lineTo(gx + r * 0.55, gy);
        ctx.lineTo(gx, gy + r * 1.8); ctx.lineTo(gx - r * 0.55, gy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    } /* lv >= 2 장식 끝 */
    /* 고스트 미리보기 — 다음 레벨 장식이 옅게 깜빡이며 '곧 생긴다'를 알린다.
       실제 장식과 같은 자리(천장·벽·모서리)라 플레이 요소를 가리지 않는다. */
    if (ghost) {
      var ga = RM ? 0.34 : 0.26 + 0.16 * (0.5 + 0.5 * Math.sin(t * 4));
      ctx.save();
      ctx.globalAlpha = ga;
      ctx.strokeStyle = 'rgba(196,141,0,0.9)';
      ctx.fillStyle = 'rgba(255,214,120,0.9)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      if (lv === 1) { /* 곧 전구 줄 */
        var gy0 = 4, gsag = Math.max(12, H * 0.040);
        ctx.beginPath();
        ctx.moveTo(-4, gy0);
        ctx.quadraticCurveTo(W / 2, gy0 + gsag * 2, W + 4, gy0);
        ctx.stroke();
        var gn = Math.max(7, Math.round(W / 46));
        for (var gi = 0; gi <= gn; gi++) {
          var gu = gi / gn;
          ctx.beginPath();
          ctx.arc(gu * W, gy0 + 4 * gu * (1 - gu) * gsag + 3, Math.max(2.6, W * 0.006), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (lv === 2) { /* 곧 간판 */
        var gsw = clamp(W * 0.24, 84, 150), gsh = clamp(H * 0.052, 24, 36);
        var gsx = Math.max(8, W * 0.035), gsy = Math.max(26, H * 0.055);
        A.roundRect(ctx, gsx, gsy, gsw, gsh, 9);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = A.fontStr(clamp(gsh * 0.42, 11, 15), 900);
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(138,97,0,0.95)';
        ctx.fillText('곧 간판! 🪧', gsx + gsw / 2, gsy + gsh * 0.68);
      } else if (lv === 3) { /* 곧 화분 */
        [W * 0.045, W * 0.955].forEach(function (px) {
          var pw = clamp(W * 0.055, 22, 40), ph = pw * 0.78, py = H - 4;
          ctx.beginPath();
          ctx.arc(px, py - ph - pw * 0.55, pw * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px - pw / 2, py - ph);
          ctx.lineTo(px + pw / 2, py - ph);
          ctx.lineTo(px + pw * 0.36, py);
          ctx.lineTo(px - pw * 0.36, py);
          ctx.closePath();
          ctx.stroke();
        });
      } else if (lv === 4) { /* 곧 왕관 — 간판 위에 */
        ctx.setLineDash([]);
        ctx.font = A.fontStr(clamp(H * 0.045, 18, 30), 900);
        ctx.textAlign = 'center';
        ctx.fillText('👑', Math.max(8, W * 0.035) + clamp(W * 0.24, 84, 150) / 2,
          Math.max(26, H * 0.055) - 4);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChef(G) {
    var ch = G.H * (view.tall ? 0.17 : 0.34);
    var cw = A.spr.chef.ok ? ch * A.spr.chef.w / A.spr.chef.h : ch * 0.78;
    var rx = S ? rxState() : null;
    var mood = rx ? rx.mood : 'idle';
    var k = (rx && rx.dur > 0) ? clamp(rx.t / rx.dur, 0, 1) : 0; /* 1→0 */
    var feverOn = !!(S && S.fever > 0);
    var pop = (mood === 'happy' || mood === 'cheer' || mood === 'upgrade')
      ? Math.sin((1 - k) * Math.PI) * (mood === 'upgrade' ? 1.35 : 1) : 0;
    var bob = RM ? 0 : Math.sin((S ? S.t : 0) * (feverOn ? 7 : 2.2)) * ch * (feverOn ? 0.020 : 0.012);
    var jump = RM ? 0 : pop * ch * 0.14;
    var shakeX = (!RM && mood === 'oops' && rx) ? Math.sin(rx.t * 46) * ch * 0.035 * k : 0;
    var tilt = 0;
    if (!RM) {
      if (mood === 'oops' && rx) tilt = Math.sin(rx.t * 30) * 0.07 * k;
      else if (mood === 'happy' || mood === 'cheer' || mood === 'upgrade') tilt = Math.sin((1 - k) * Math.PI * 2) * 0.05;
      else if (mood === 'nod') tilt = Math.sin((1 - k) * Math.PI) * 0.06;
      else if (feverOn) tilt = Math.sin(S.t * 7) * 0.03;
    }
    var sq = RM ? 0 : pop * 0.10 + (mood === 'nod' ? Math.sin((1 - k) * Math.PI) * 0.05 : 0);
    var px = G.chef.x + shakeX, py = G.chef.y + ch * 0.10;
    ctx.save();
    if (feverOn) { /* 피버 오라 */
      var aura = ctx.createRadialGradient(px, py - ch * 0.45, ch * 0.08, px, py - ch * 0.45, ch * 0.78);
      aura.addColorStop(0, 'rgba(255,220,140,' + (RM ? 0.35 : 0.34 + 0.16 * Math.sin(S.t * 9)) + ')');
      aura.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py - ch * 0.45, ch * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    A.softShadow(ctx, px, py, cw * 0.30 * (1 - pop * 0.28), ch * 0.045, 0.20);
    /* 공방이 클수록 셰프 발밑 링이 화려해진다 — 성장의 상시 표시 */
    var shopLvC = (S && S.shop) ? S.shop.level : 1;
    if (shopLvC >= 3) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = shopLvC >= 5 ? '#e0539a' : (shopLvC >= 4 ? '#e0a300' : '#33d1bb');
      ctx.lineWidth = 3;
      if (shopLvC >= 5) { ctx.setLineDash([7, 6]); ctx.lineDashOffset = RM ? 0 : -S.t * 22; }
      ctx.beginPath();
      ctx.ellipse(px, py + 2, cw * 0.44, ch * 0.052, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (A.spr.chef.ok) {
      ctx.translate(px, py - jump + bob);
      ctx.rotate(tilt);
      ctx.scale(1 - sq * 0.6, 1 + sq); /* 스쿼시-스트레치, 발밑 기준 */
      ctx.drawImage(A.spr.chef.im, -cw / 2, -ch, cw, ch);
    }
    ctx.restore();
    /* 머리 위 표정 기호 — 스프라이트를 건드리지 않는 절차적 표정 */
    if (rx && rx.t > 0 && mood !== 'idle' && mood !== 'nod') {
      var glyph = mood === 'oops' ? '!' : (mood === 'fever' ? '★' : (mood === 'upgrade' ? '🎉' : '♥'));
      var gcol = mood === 'oops' ? '#e2576f' : (mood === 'fever' ? '#e0539a' : '#ff8fa3');
      var gfs = ch * (0.20 + 0.10 * Math.sin((1 - k) * Math.PI));
      ctx.save();
      ctx.font = A.fontStr(Math.max(15, gfs), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 4;
      var gy = py - ch - jump + bob - ch * 0.10;
      if (glyph.length === 1) ctx.strokeText(glyph, px + cw * 0.34, gy); /* 이모지는 외곽선 없이 */
      ctx.fillStyle = gcol;
      ctx.fillText(glyph, px + cw * 0.34, gy);
      ctx.restore();
    }
    if (rx && rx.bubble && rx.bubbleT > 0) {
      drawBubble(px, py - ch - jump + bob - ch * 0.16, rx.bubble, 'chef', px, py - ch - jump + bob - 2);
    }
  }

  function drawBoss() {
    var bo = S.boss;
    var an = A.anchor();
    var p = A.iu(an.boss[0], an.boss[1]);
    var bh = view.h * (view.tall ? 0.205 : 0.30);
    var bw = A.spr.boss.ok ? bh * A.spr.boss.w / A.spr.boss.h : bh * 1.11;
    var hit = bo.hit || 0;
    /* 등장: 위에서 떨어져 착지, 도발: 가운데로 런지, 분노: 빠른 흔들림, 격파: 가라앉음 */
    var introY = (!RM && bo.intro > 0) ? -Math.pow(bo.intro, 2) * bh * 1.05 : 0;
    var lunge = (!RM && bo.taunt > 0) ? Math.sin((1 - bo.taunt) * Math.PI) * view.w * 0.030 : 0;
    var sway = RM ? 0 : Math.sin(S.t * (bo.enraged ? 5.2 : 1.8)) * bh * (bo.enraged ? 0.016 : 0.008);
    var shake = RM ? 0 : hit * 7;
    var dx = (Math.random() - 0.5) * shake + lunge;
    var deadK = bo.dead ? clamp((bo.deadT || 0) / 1.0, 0, 1) : 0;
    var sinkY = deadK * bh * 0.30;
    var sq = RM ? 0 : hit * 0.12;
    ctx.save();
    if (bo.dead) ctx.globalAlpha = Math.max(0, 1 - deadK);
    if (bo.enraged && !bo.dead) { /* 분노 오라 */
      var aura = ctx.createRadialGradient(p.x, p.y - bh * 0.45, bh * 0.10, p.x, p.y - bh * 0.45, bh * 0.85);
      aura.addColorStop(0, 'rgba(255,110,130,' + (RM ? 0.30 : 0.28 + 0.15 * Math.sin(S.t * 7)) + ')');
      aura.addColorStop(1, 'rgba(200,60,110,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y - bh * 0.45, bh * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * 0.34, bh * 0.05, 0.24);
    if (A.spr.boss.ok) {
      ctx.save();
      ctx.translate(p.x + dx, p.y + introY + sway + sinkY);
      ctx.rotate((RM ? 0 : hit * Math.sin(S.t * 60) * 0.03) + deadK * 0.38);
      ctx.scale((1 + sq) * (1 - deadK * 0.14), (1 - sq) * (1 - deadK * 0.14));
      if (hit > 0.55 && !bo.dead) { try { ctx.filter = 'brightness(1.9) saturate(0.35)'; } catch (e) {} }
      ctx.drawImage(A.spr.boss.im, -bw / 2, -bh * 0.92, bw, bh);
      try { ctx.filter = 'none'; } catch (e) {}
      ctx.restore();
    }
    /* 상태 표정 — 피격 💫 · 분노 💢 · 도발 😏 · 격파 💫 (스프라이트는 그대로) */
    var bossGlyph = bo.dead ? '💫' : (bo.enraged ? '💢' : (hit > 0.35 ? '💫' : (bo.taunt > 0.3 ? '😏' : '')));
    if (bossGlyph) {
      ctx.save();
      ctx.font = A.fontStr(Math.max(16, bh * 0.17), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bossGlyph, p.x + dx + bw * 0.44,
        p.y - bh * 0.84 + introY + sway + sinkY + (RM ? 0 : Math.sin(S.t * 9) * 2));
      ctx.restore();
    }
    if (!bo.dead) {
      /* HP 바 — 실제 HP(그라데이션) 위에 잔상(hpShow, 연분홍)이 뒤따라 줄어든다 */
      var wbar = bw * 0.86 * (1 + hit * 0.06), hbar = Math.max(6, bh * 0.045);
      var bx = p.x - wbar / 2, by = p.y - bh * 0.98 - hbar * 2.2 + introY;
      A.roundRect(ctx, bx, by, wbar, hbar, hbar / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.strokeStyle = bo.enraged ? 'rgba(200,50,80,0.65)' : 'rgba(120,60,140,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      var frac = bo.max ? clamp(bo.hp / bo.max, 0, 1) : 0;
      var fracShow = bo.max ? clamp((bo.hpShow === undefined ? bo.hp : bo.hpShow) / bo.max, 0, 1) : 0;
      if (fracShow > frac) {
        A.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(0, (wbar - 3) * fracShow), hbar - 3, (hbar - 3) / 2);
        ctx.fillStyle = 'rgba(255,170,190,0.85)';
        ctx.fill();
      }
      A.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(0, (wbar - 3) * frac), hbar - 3, (hbar - 3) / 2);
      var g = ctx.createLinearGradient(bx, 0, bx + wbar, 0);
      if (bo.enraged) { g.addColorStop(0, '#ff8fa3'); g.addColorStop(1, '#e2576f'); }
      else { g.addColorStop(0, '#c86bd8'); g.addColorStop(1, '#7a4ee0'); }
      ctx.fillStyle = g;
      ctx.fill();
      /* 남은 접시 표시 */
      ctx.font = A.fontStr(Math.max(10, hbar * 1.5), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = bo.enraged ? 'rgba(180,40,70,0.9)' : 'rgba(80,40,90,0.75)';
      ctx.fillText('남은 주문 ' + bo.hp + (bo.enraged ? ' · 분노!' : ''), p.x, by - hbar * 0.9);
    }
    ctx.restore();
    /* 보스 말풍선 — 스프라이트 오른쪽 옆에 붙여 HP바와 겹치지 않게 */
    if (bo.speech && bo.speechT > 0) {
      drawBubble(p.x + bw * 0.78, p.y - bh * 0.58 + introY + sinkY, bo.speech, 'boss',
        p.x + bw * 0.30, p.y - bh * 0.52 + introY + sinkY);
    }
  }

  function drawBelt(G) {
    if (R.d.k === 'pick' && !R.done) {
      /* 왼쪽 출구 — 정답이 여기를 빠져나가면 주문 실패.
         영역 A(3회차): 경고는 '가장 먼저 빠져나갈 칩까지 남은 시간'만으로
         정한다. 어느 칩이든 출구가 가까우면 위험 구역이 붉어지고 게이트가
         빠르게 맥동하며 라벨이 '지금 결정!'으로 바뀐다 — 정답 칩만 골라
         표시하면 답이 새므로, 담을지 보낼지는 끝까지 학생 몫이다. */
      var urg = 0, critical = false;
      R.belt.forEach(function (c) {
        if (c.state !== 'belt') return;
        var eta = pickExitEta(c, G);
        urg = Math.max(urg, pickExitUrg(c, G, eta));
        if (pickExitCritical(c, G, eta)) critical = true;
      });
      ctx.save();
      /* 위험 구역 — 출구 쪽으로 갈수록 붉은 그라데이션(칩보다 먼저 그려
         라벨을 가리지 않는다) */
      var dzW = clamp(G.W * 0.20, 64, 150);
      var dz = ctx.createLinearGradient(0, 0, dzW, 0);
      dz.addColorStop(0, 'rgba(226,87,111,' + (0.06 + 0.16 * urg).toFixed(3) + ')');
      dz.addColorStop(1, 'rgba(226,87,111,0)');
      ctx.fillStyle = dz;
      ctx.fillRect(0, G.beltY - G.chipH * 0.80, dzW, G.chipH * 1.60);
      /* 출구 게이트 — 임박할수록 굵고 빠르게, 오답 통과 직후엔 초록 잔상 */
      var pulse = RM ? (0.55 + 0.30 * urg)
        : 0.38 + 0.22 * urg + 0.20 * Math.sin((S ? S.t : 0) * (5 + 8 * urg));
      ctx.fillStyle = 'rgba(226,87,111,' + clamp(pulse, 0, 0.9).toFixed(3) + ')';
      ctx.fillRect(0, G.beltY - G.chipH * 0.72, 7 + 4 * urg, G.chipH * 1.44);
      if (R.gateFlash > 0) {
        ctx.fillStyle = 'rgba(31,157,99,' + (0.55 * R.gateFlash).toFixed(3) + ')';
        ctx.fillRect(0, G.beltY - G.chipH * 0.72, 13, G.chipH * 1.44);
      }
      ctx.font = A.fontStr(critical ? 12 : 10.5, 900);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      var gateTxt = critical ? '◀ 지금 결정!' : '◀ 놓치면 실패';
      ctx.strokeText(gateTxt, 13, G.beltY - G.chipH * 0.98);
      ctx.fillStyle = critical ? '#c22e4d' : 'rgba(194,67,94,0.92)';
      ctx.fillText(gateTxt, 13, G.beltY - G.chipH * 0.98);
      ctx.restore();
      /* 오른쪽 진입 예고 — 남은 재료 개수(●)와 도착 임박(‹ 개수·금색)만
         알린다. 라벨을 미리 보여 주지 않으므로 인내심이 멈춘 구간에
         답을 읽는 일은 없고, 빈 벨트를 기다리는 답답함만 줄어든다. */
      var nw = pickNextWaiting(G);
      if (nw.count > 0 || nw.entering) {
        ctx.save();
        ctx.fillStyle = (nw.count > 0 && nw.eta <= 1.1)
          ? 'rgba(224,168,0,0.75)' : 'rgba(125,141,166,0.45)';
        ctx.fillRect(G.W - 5, G.beltY - G.chipH * 0.72, 5, G.chipH * 1.44);
        ctx.restore();
        var chev = nw.eta <= 1.1 ? '‹‹‹' : (nw.eta <= 2.4 ? '‹‹' : '‹');
        var dots = '';
        for (var di = 0; di < nw.count; di++) dots += '●';
        drawMergePill(G.W - 72, G.beltY - G.chipH * 1.02,
          nw.count > 0 ? ('다음 재료 ' + dots + ' ' + chev) : '재료 들어오는 중 ‹',
          (nw.count > 0 && nw.eta <= 1.1) ? 'gold' : 'info', G, 0.96);
      }
    }
    /* 숫자 키 배지 순위 — keyAct와 같은 목록이라 배지=실제 키다.
       서빙이 끝난 라운드(R.done)는 키가 막히므로 배지도 숨긴다 */
    var keyList = R.done ? [] : beltKeyList();
    var badges = [];
    var items = R.belt.concat(R.chips);
    items.forEach(function (it) {
      if (it.state === 'gone' || it.state === 'fly') {
        if (it.state === 'fly') {
          A.chip(ctx, {
            x: it.x || it.sx, y: it.y || it.sy, w: it.w * (it.scale || 1), h: it.h * (it.scale || 1),
            label: it.label, size: it.size, alpha: 1, glow: 1.15
          });
        }
        return;
      }
      if (it.x < -it.w || it.x > G.W + it.w) return;
      A.softShadow(ctx, it.x, it.y + it.h * 0.56, it.w * 0.42, it.h * 0.16, 0.20);
      var dragging = !!(R.drag && R.drag.t === it);
      var isScale = R.d.k === 'scale';
      /* 접시 위에 올라탄 순간 손에 든 칩은 옅어지고 양쪽 고스트가 주인공이 된다 */
      var snapped = isScale && dragging && R.drag.overPan !== null && R.drag.overPan !== undefined;
      var shakeX = (isScale && it.wrongT > 0 && !RM)
        ? Math.sin((S ? S.t : 0) * 55) * 4 * Math.min(1, it.wrongT * 2) : 0;
      var landPop = (isScale && it.landT > 0 && !RM)
        ? 1 + 0.09 * Math.sin((1 - it.landT / 0.20) * Math.PI) : 1;
      /* pick 출구 임박도 — 어느 칩이든 같은 규칙으로 밝아지고 살짝
         커진다(라벨 가독성·탭 표적). 속도가 0인 freeze에서도 위치
         기준 임박도는 그대로 보인다. */
      var exitEta = (R.d.k === 'pick' && !R.done && it.state === 'belt')
        ? pickExitEta(it, G) : Infinity;
      var exitUrg = (R.d.k === 'pick' && !R.done && it.state === 'belt')
        ? pickExitUrg(it, G, exitEta) : 0;
      var exitCrit = exitUrg > 0 && pickExitCritical(it, G, exitEta);
      var exitGlow = exitCrit ? 1.35 : (exitUrg > 0 ? 1.0 : 0.55);
      var exitPop = (exitUrg > 0 && !RM) ? 1 + 0.05 * exitUrg : 1;
      A.chip(ctx, {
        x: it.x + shakeX, y: it.y, w: it.w, h: it.h, label: it.label, size: it.size,
        tone: (isScale ? A.toneOf('×') : undefined),
        alpha: snapped ? 0.30 : it.alpha,
        glow: dragging ? 1.5 : (it.cool > 0 ? 0 : exitGlow),
        pressed: dragging, scale: (dragging ? (snapped ? 0.94 : 1.07) : 1) * landPop * exitPop
      });
      if (exitUrg > 0) {
        /* 마감 바 — 칩 아래에서 줄어드는 막대가 '빠져나가기까지 남은
           여유'다. 임박 구간에서는 붉어지고 칩 테두리가 맥동한다.
           인내심 게이지와는 다른, 이 칩 하나의 마감 표시다. */
        ctx.save();
        if (exitCrit) {
          var ringA = RM ? 0.85 : 0.55 + 0.35 * Math.sin((S ? S.t : 0) * 11);
          A.roundRect(ctx, it.x - it.w / 2 - 3.5, it.y - it.h / 2 - 3.5,
            it.w + 7, it.h + 7, Math.min(it.h * 0.46, 24));
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = 'rgba(226,87,111,' + clamp(ringA, 0, 0.95).toFixed(3) + ')';
          ctx.stroke();
        }
        var dbW = it.w * 0.78, dbH = 5;
        var dbX = clamp(it.x - dbW / 2, 2, Math.max(2, G.W - dbW - 2));
        var dbY = it.y + it.h / 2 + 7;
        A.roundRect(ctx, dbX, dbY, dbW, dbH, dbH / 2);
        ctx.fillStyle = 'rgba(34,49,74,0.20)';
        ctx.fill();
        A.roundRect(ctx, dbX, dbY, Math.max(dbH, dbW * (1 - exitUrg)), dbH, dbH / 2);
        ctx.fillStyle = exitCrit ? '#e2576f' : '#f0b93f';
        ctx.fill();
        ctx.restore();
      }
      if (isScale && it.wrongT > 0) {
        /* 틀린 칩 표시 — 복귀하는 동안 따라다니는 붉은 ✕ */
        var xr = clamp(it.h * 0.26, 10, 15);
        var xx = clamp(it.x + shakeX + it.w / 2 - xr * 0.3, xr + 2, Math.max(xr + 2, G.W - xr - 2));
        var xy = it.y - it.h / 2 + xr * 0.3;
        ctx.save();
        ctx.globalAlpha = Math.min(1, it.wrongT * 2.5);
        ctx.beginPath();
        ctx.arc(xx, xy, xr, 0, Math.PI * 2);
        ctx.fillStyle = '#e2576f';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.font = A.fontStr(xr * 1.05, 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('✕', xx, xy + 0.5);
        ctx.restore();
      }
      if (isScale && it.cool > 0 && (it.state === 'belt' || it.state === 'return')) {
        /* 쿨다운 바 — 얼마나 식어야 다시 잡을 수 있는지 보인다 */
        var cw2 = it.w * 0.72, ch2 = 5;
        var cx2 = it.x + shakeX - cw2 / 2, cy2 = it.y + it.h / 2 - ch2 - 3;
        ctx.save();
        A.roundRect(ctx, cx2, cy2, cw2, ch2, ch2 / 2);
        ctx.fillStyle = 'rgba(34,49,74,0.22)';
        ctx.fill();
        A.roundRect(ctx, cx2, cy2, cw2 * clamp(1 - it.cool / 1.4, 0, 1), ch2, ch2 / 2);
        ctx.fillStyle = '#f0b93f';
        ctx.fill();
        ctx.restore();
      }
      /* 숫자 키 배지(1~4) — 칩 왼쪽 위 모서리에 붙어 칩과 함께 움직인다.
         칩이 화면 가장자리에 걸치면 배지만 안쪽으로 당겨 숫자가 잘리지 않게 한다 */
      var keyIdx = keyList.indexOf(it);
      if (keyIdx >= 0 && keyIdx < 4) badges.push([it, keyIdx + 1]);
    });
    /* 배지는 칩을 다 그린 뒤에 — 이웃 칩의 글로우·그림자에 가려지지 않게 */
    badges.forEach(function (b) { drawKeyBadge(b[0], b[1], G); });
  }

  function drawKeyBadge(it, n, G, active) {
    var r = clamp(it.h * 0.30, 11, 16);
    var bx = clamp(it.x - it.w / 2 + r * 0.35, r + 2, Math.max(r + 2, G.W - r - 2));
    var by = it.y - it.h / 2 + r * 0.35;
    ctx.save();
    /* 쿨다운 중인 칩은 눌러도 반응이 없으니 배지도 흐리게 */
    ctx.globalAlpha = it.cool > 0 ? 0.45 : (it.alpha === undefined ? 1 : it.alpha);
    ctx.shadowColor = 'rgba(60,40,10,0.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#c48d00' : '#22314a';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = A.fontStr(r * 1.08, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(n), bx, by + 0.5);
    ctx.restore();
  }

  /* 조리대 위 한 줄 알약 — 미리보기(초록)·불가 이유(붉음)·안내(남색)·완성 임박(금색) */
  function drawMergePill(x, y, text, kind, G, alpha) {
    var fs = clamp(G.W * 0.037, 12, 16);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var tw = ctx.measureText(text).width;
    if (tw > G.W - 44) { /* 좁은 화면에서는 글자를 줄여서라도 한 줄로 */
      fs = Math.max(10.5, fs * (G.W - 44) / tw);
      ctx.font = A.fontStr(fs, 900);
      tw = ctx.measureText(text).width;
    }
    var w = tw + 24, h = fs + 15;
    var px = clamp(x, w / 2 + 4, Math.max(w / 2 + 4, G.W - w / 2 - 4));
    var py = Math.max(h / 2 + 4, y);
    var skin = {
      ok:   ['rgba(232,250,240,0.97)', '#1f9d63', '#14532d'],
      bad:  ['rgba(255,240,243,0.97)', '#e2576f', '#7c2338'],
      info: ['rgba(240,246,255,0.95)', '#7cc2ea', '#22314a'],
      gold: ['rgba(255,248,225,0.97)', '#e0a800', '#6d4a06']
    }[kind] || ['rgba(255,255,255,0.95)', '#cfdfef', '#22314a'];
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.shadowColor = 'rgba(60,40,10,0.28)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    A.roundRect(ctx, px - w / 2, py - h / 2, w, h, h / 2);
    ctx.fillStyle = skin[0];
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = skin[1];
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = skin[2];
    ctx.fillText(text, px, py + 0.5);
    ctx.restore();
  }

  function drawBench(G) {
    /* 접시 */
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    var steps = R.done ? null : mergeStepsLeft();
    var almost = steps === 1 && live.length > 1;
    if (live.length) {
      var x0 = 1e9, x1 = -1e9;
      live.forEach(function (t) {
        var hx = t.hx !== undefined ? t.hx : t.x;
        x0 = Math.min(x0, hx - t.w * 0.5);
        x1 = Math.max(x1, hx + t.w * 0.5);
      });
      x0 = Math.max(G.W * 0.03, x0 - 22);
      x1 = Math.min(G.W * 0.97, x1 + 22);
      var th = G.tokenH * 1.10;
      var ty = G.benchY - th * 0.50;
      ctx.save();
      A.softShadow(ctx, (x0 + x1) / 2, ty + th * 0.94, (x1 - x0) * 0.52, th * 0.20, 0.22);
      A.roundRect(ctx, x0, ty, x1 - x0, th, th * 0.24);
      var tg = ctx.createLinearGradient(0, ty, 0, ty + th);
      tg.addColorStop(0, '#f7dfb2');
      tg.addColorStop(0.55, '#eec98d');
      tg.addColorStop(1, '#dcae6c');
      ctx.fillStyle = tg;
      ctx.fill();
      /* 마지막 한 번이면 쟁반 테두리가 금빛으로 숨 쉰다 */
      ctx.lineWidth = almost ? 3.2 : 2;
      ctx.strokeStyle = almost
        ? 'rgba(224,168,0,' + (RM ? 0.85 : 0.62 + 0.33 * Math.sin(S.t * 5)).toFixed(3) + ')'
        : 'rgba(160,116,54,0.45)';
      ctx.stroke();
      /* 나무 결 */
      ctx.save();
      A.roundRect(ctx, x0 + 3, ty + 3, x1 - x0 - 6, th - 6, th * 0.20);
      ctx.clip();
      ctx.strokeStyle = 'rgba(150,104,44,0.14)';
      ctx.lineWidth = 1.4;
      for (var wl = 1; wl < 4; wl++) {
        var wy = ty + (th * wl) / 4;
        ctx.beginPath();
        ctx.moveTo(x0, wy);
        ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, wy - 3, x0 + (x1 - x0) * 0.7, wy + 3, x1, wy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    /* 드래그 미리보기 — 놓으면 붙을 상대와 그 결과를 미리 보여 준다.
       판정은 onUp과 같은 mergeTarget이라 미리보기와 실제 결과가 어긋나지 않는다. */
    var dragT = (R.drag && R.d.k === 'merge') ? R.drag.t : null;
    var target = dragT ? mergeTarget(dragT) : null;
    var plan = target ? mergePlan(dragT, target) : null;

    /* 끄는 항은 맨 위에 — 상대 항에 가려지지 않게 */
    var ordered = R.tokens.filter(function (t) { return t !== dragT; });
    if (dragT) ordered.push(dragT);
    ordered.forEach(function (t) {
      if (t.state === 'gone' && t.alpha <= 0) return;
      var sel = (R.sel === t || dragT === t);
      var shakeX = t.shake > 0 ? Math.sin(t.shake * 40) * 6 * t.shake : 0;
      var dx = t.x + shakeX, dy = t.y;
      /* 붙을 수 있는 상대 곁에서는 자석처럼 살짝 끌려간다(보이는 위치만) */
      if (t === dragT && target && plan && plan.ok && !RM) {
        dx += (target.x - t.x) * 0.10;
        dy += (target.y - t.y) * 0.10;
      }
      A.softShadow(ctx, dx, dy + t.h * 0.52, t.w * 0.40, t.h * 0.15, 0.22);
      A.chip(ctx, {
        x: dx, y: dy, w: t.w, h: t.h, label: t.label, size: t.size,
        alpha: t.alpha === undefined ? 1 : t.alpha,
        glow: sel ? 1.4 : (t === target ? (plan && plan.ok ? 1.6 : 0.9)
          : (t.state === 'pop' || t.fresh > 0 ? 1.2 : 0.5)),
        pressed: !!sel,
        /* 막 합쳐진 결과 항은 통통 튀며 커졌다 앉는다 */
        scale: t === dragT ? 1.07
          : (t.state === 'pop' && !RM ? 1 + 0.16 * Math.sin(Math.min(1, t.pop) * Math.PI)
          : (t === target && plan && plan.ok ? 1.05 : 1))
      });
      /* 결과 항 강조 링 — 퍼지면서 옅어진다 */
      if (t.fresh > 0 && t.state !== 'gone') {
        var pad = 5 + (1 - t.fresh) * 12;
        ctx.save();
        ctx.globalAlpha = t.fresh * 0.9;
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e0a800';
        A.roundRect(ctx, dx - t.w / 2 - pad, dy - t.h / 2 - pad, t.w + pad * 2, t.h + pad * 2, t.h * 0.42 + pad);
        ctx.stroke();
        ctx.restore();
      }
      /* 붙을 상대 윤곽 — 가능하면 초록 실선, 불가능하면 붉은 점선 */
      if (t === target && plan) {
        ctx.save();
        if (!plan.ok) ctx.setLineDash([7, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = plan.ok ? '#1f9d63' : '#e2576f';
        A.roundRect(ctx, dx - t.w / 2 - 4, dy - t.h / 2 - 4, t.w + 8, t.h + 8, t.h * 0.42 + 4);
        ctx.stroke();
        ctx.restore();
      }
    });

    /* 숫자 키 배지(1~6) — 벨트 칩과 같은 모양, 선택 중인 항은 금색.
       서빙이 끝난 라운드는 키가 막히므로 배지도 숨긴다 */
    if (!R.done) {
      mergeKeyList().slice(0, 6).forEach(function (t, i) {
        drawKeyBadge(t, i + 1, G, R.sel === t || dragT === t);
      });
    }

    /* 알약은 한 번에 하나만 — 미리보기 > 틀린 이유 > 선택 안내 > 완성 임박 */
    if (target && plan) {
      var py2 = Math.min(dragT.y, target.y) - Math.max(dragT.h, target.h) * 0.98;
      if (plan.ok) {
        drawMergePill((dragT.x + target.x) / 2, py2,
          plan.outs.length ? '붙이면 → ' + joinExpr(plan.outs) : '붙이면 → 0 (사라져요)', 'ok', G);
      } else {
        drawMergePill((dragT.x + target.x) / 2, py2,
          '✕ ' + shortMergeReason(plan, dragT, target), 'bad', G);
      }
    } else if (R.mergeReject) {
      var rk = R.mergeReject.t;
      drawMergePill(R.mergeReject.x, R.mergeReject.y, R.mergeReject.text, 'bad', G,
        rk > 1.3 ? Math.max(0, 1 - (rk - 1.3) / 0.4) : 1);
    } else if (R.sel && !R.done) {
      drawMergePill(R.sel.x, R.sel.y - R.sel.h * 0.98, '붙일 항을 골라요 · 탭/숫자키', 'info', G);
    } else if (!R.done && live.length > 1 && steps !== null && steps >= 1 && steps <= 2) {
      var topY = Math.min.apply(null, live.map(function (t) { return t.hy - t.h / 2; }));
      drawMergePill(G.cx, topY - 17,
        steps === 1 ? '✦ 마지막 한 번 — 붙이면 완성!' : '완성까지 2번 남았어요',
        steps === 1 ? 'gold' : 'info', G);
    }
  }
  function drawScale(G) {
    var sc = R.scale;
    if (!sc) return;
    A.scale(ctx, {
      x: sc.x, y: sc.y + (sc.dipY || 0), w: sc.w, tilt: sc.tilt,
      left: R.cur.l, right: R.cur.r, flash: sc.flash, t: S.t
    });
    var pans = panCenters() || [];
    var radii = panRadii();
    var panW = sc.w * 0.30;

    /* 틀린 칩 거부 — 양쪽 접시가 붉은 점선으로 깜빡인다 */
    if (sc.reject > 0) {
      pans.forEach(function (pan) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sc.reject) * (RM ? 0.8 : 0.55 + 0.45 * Math.sin(S.t * 26));
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e2576f';
        ctx.beginPath();
        ctx.ellipse(pan.x, pan.y, radii.rx, radii.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    /* 방금 양변에 적용한 연산 배지 — 양쪽 접시 아래에 똑같이 떴다 사라진다.
       식이 바뀌는 순간 '양쪽에 같은 걸 했다'가 눈으로 남는다 */
    if (sc.applied) {
      var ak = clamp(sc.applied.t / 0.85, 0, 1);
      pans.forEach(function (pan) {
        A.chip(ctx, {
          x: pan.x, y: pan.y + radii.ry * 0.72 + ak * 12,
          w: Math.min(panW * 0.62, 76), h: Math.max(24, sc.w * 0.085),
          label: sc.applied.label, size: Math.max(13, sc.w * 0.052),
          tone: A.toneOf('×'), alpha: (1 - ak) * 0.95, glow: 0.9,
          scale: RM ? 1 : 1 + 0.18 * Math.sin(Math.min(1, ak * 2.2) * Math.PI)
        });
      });
    }

    /* 칩을 끄는 동안 양쪽 접시에 같은 칩이 미리 얹힌 모습으로 보인다.
       테두리 타원 = 실제 판정 타원(panRadii)이라 켜진 대로 들어간다.
       가까워질수록(near) 고스트가 진해지고, 올라타면 닿은 쪽은 실선+채움,
       반대쪽도 함께 켜져 '양쪽 동시'가 보인다 */
    if (R.drag && R.d.k === 'scale') {
      var over = R.drag.overPan !== null && R.drag.overPan !== undefined;
      var near = R.drag.near || 0;
      pans.forEach(function (pan) {
        var hot = over && pan.side === R.drag.overPan;
        ctx.save();
        if (over) {
          ctx.beginPath();
          ctx.ellipse(pan.x, pan.y, radii.rx, radii.ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = hot ? 'rgba(31,157,99,0.20)' : 'rgba(31,157,99,0.12)';
          ctx.fill();
        }
        if (!hot) ctx.setLineDash([6, 5]);
        if (!RM && ctx.lineDashOffset !== undefined) ctx.lineDashOffset = -S.t * 26;
        ctx.lineWidth = hot ? 4 : (over ? 3 : 2 + near * 1.5);
        ctx.strokeStyle = over ? '#1f9d63' : 'rgba(31,157,99,' + (0.35 + near * 0.45).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(pan.x, pan.y, radii.rx, radii.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        var bob = (over && !RM) ? Math.sin(S.t * 9 + (pan.side > 0 ? 0 : 0.6)) * 2.2 : 0;
        A.chip(ctx, {
          x: pan.x, y: pan.y - sc.w * 0.055 + bob,
          w: Math.min(panW * 0.78, R.drag.t.w), h: R.drag.t.h * 0.80,
          label: R.drag.t.label, size: R.drag.t.size * 0.9,
          tone: A.toneOf('×'),
          alpha: over ? 0.97 : 0.38 + near * 0.42,
          glow: over ? 1.35 : 0.5 + near * 0.6,
          scale: over ? 1.05 : 0.92 + near * 0.08
        });
      });
      ctx.save();
      ctx.textAlign = 'center';
      if (over) {
        ctx.font = A.fontStr(Math.max(15, sc.w * 0.070), 900);
        ctx.fillStyle = '#1f7a3d';
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 4;
        ctx.strokeText('✓ 양쪽에 똑같이!', sc.x, sc.y - sc.w * 0.10);
        ctx.fillText('✓ 양쪽에 똑같이!', sc.x, sc.y - sc.w * 0.10);
      } else {
        ctx.font = A.fontStr(Math.max(12.5, sc.w * 0.055), 800);
        ctx.fillStyle = 'rgba(31,122,61,' + (0.55 + near * 0.4).toFixed(3) + ')';
        ctx.fillText('접시에 얹으면 양쪽에 똑같이', sc.x, sc.y - sc.w * 0.10);
      }
      ctx.restore();
    }

    /* 목표 표시 */
    var done = R.step >= R.d.steps.length;
    if (done && !R.drag) {
      ctx.save();
      var pop = RM ? 1 : 1 + 0.25 * (sc.eqPop || 0);
      ctx.font = A.fontStr(Math.max(16, sc.w * 0.10) * pop, 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1f7a3d';
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText('균형!', sc.x, sc.y - sc.w * 0.10);
      ctx.fillText('균형!', sc.x, sc.y - sc.w * 0.10);
      ctx.restore();
    }

    /* 단계 진행 표시 — 1단계짜리도 항상, 남은 단계 수를 숫자로.
       완료=초록, 지금=깜빡이는 황금, 남은 것=회색 */
    var total = R.d.steps.length;
    var left = scaleRemain();
    var progTxt = done ? 'x만 남았어요 ✓'
      : (left === 1 ? 'x만 남기기까지 마지막 1단계' : 'x만 남기기까지 ' + left + '단계');
    var segW = 16, segH = 6, segGap = 4;
    var segsW = total * segW + (total - 1) * segGap;
    var fs = clamp(sc.w * 0.058, 12, 15);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var txtW = ctx.measureText(progTxt).width;
    var pillW = Math.min(G.W - 14, segsW + 12 + txtW + 22);
    var pillH = Math.max(24, fs + 12);
    var pillX = clamp(sc.x - pillW / 2, 7, Math.max(7, G.W - pillW - 7));
    var pillY = sc.y + sc.w * 0.30 + 12;
    A.softShadow(ctx, pillX + pillW / 2, pillY + pillH * 0.92, pillW * 0.48, pillH * 0.34, 0.20);
    A.roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = done ? 'rgba(232,248,238,0.95)' : 'rgba(255,251,240,0.94)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = done ? 'rgba(31,157,99,0.55)' : 'rgba(160,116,54,0.40)';
    ctx.stroke();
    var sx0 = pillX + 13, sy0 = pillY + (pillH - segH) / 2;
    for (var i = 0; i < total; i++) {
      A.roundRect(ctx, sx0 + i * (segW + segGap), sy0, segW, segH, segH / 2);
      if (i < R.step) ctx.fillStyle = '#1f9d63';
      else if (i === R.step) {
        var pulse2 = RM ? 0.9 : 0.65 + 0.35 * Math.sin(S.t * 6);
        ctx.fillStyle = 'rgba(240,169,31,' + pulse2.toFixed(3) + ')';
      } else ctx.fillStyle = 'rgba(125,141,166,0.35)';
      ctx.fill();
    }
    ctx.font = A.fontStr(fs, 900);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = done ? '#1f7a3d' : '#5a4517';
    ctx.fillText(progTxt, sx0 + segsW + 11, pillY + pillH / 2 + 0.5);
    ctx.restore();
  }

  function drawBullets() {
    var sc = R.scale;
    R.bullets.forEach(function (b) {
      if (b.pan) {
        var pk = Math.min(1, b.t / 0.34);
        var pe = 1 - Math.pow(1 - pk, 2);
        var psx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
        var psy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
        var radii2 = panRadii();
        (panCenters() || []).forEach(function (pan) {
          var tx2 = pan.x, ty2 = pan.y - sc.w * 0.055;
          /* 착지 지점이 수축하며 기다린다 — 양쪽이 같은 박자로 닫힌다 */
          ctx.save();
          ctx.globalAlpha = 0.25 + pk * 0.65;
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#1f9d63';
          ctx.beginPath();
          ctx.ellipse(pan.x, pan.y, radii2.rx * (1.25 - pk * 0.25), radii2.ry * (1.25 - pk * 0.25), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          /* 잔상 한 장 — 두 칩이 갈라져 날아가는 궤적이 읽힌다 */
          if (!RM && pk > 0.12) {
            var qe = 1 - Math.pow(1 - Math.max(0, pk - 0.14), 2);
            A.chip(ctx, {
              x: psx + (tx2 - psx) * qe,
              y: psy + (ty2 - psy) * qe - Math.sin(qe * Math.PI) * 34,
              w: b.chip.w * (1 - qe * 0.18), h: b.chip.h * (1 - qe * 0.18),
              label: b.chip.label, size: b.chip.size, tone: A.toneOf('×'),
              alpha: 0.28, glow: 0.6
            });
          }
          A.chip(ctx, {
            x: psx + (tx2 - psx) * pe,
            y: psy + (ty2 - psy) * pe - Math.sin(pe * Math.PI) * 34,
            w: b.chip.w * (1 - pe * 0.18), h: b.chip.h * (1 - pe * 0.18),
            label: b.chip.label, size: b.chip.size, tone: A.toneOf('×'),
            alpha: 1, glow: 1.25
          });
        });
        return;
      }
      var k = Math.min(1, b.t / 0.24);
      var sx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
      var sy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
      var tx = sc.x, ty = sc.y + sc.w * 0.05;
      var x = sx + (tx - sx) * k, y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 40;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(x, y, 0, x, y, 22);
      g.addColorStop(0, 'rgba(255,240,180,0.95)');
      g.addColorStop(0.5, 'rgba(255,197,61,0.55)');
      g.addColorStop(1, 'rgba(255,197,61,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      /* 꼬리 */
      ctx.strokeStyle = 'rgba(255,220,140,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx + (tx - sx) * Math.max(0, k - 0.16), sy + (ty - sy) * Math.max(0, k - 0.16) - Math.sin(Math.max(0, k - 0.16) * Math.PI) * 40);
      ctx.stroke();
      ctx.restore();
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
      ctx.font = A.fontStr(t.size * (1 + k * 0.12), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillText(t.txt, t.x, t.y);
      ctx.restore();
    });
    for (var i = 0; i < S.parts.length; i++) {
      var p = S.parts[i];
      if (p.delay > 0) continue;
      var k2 = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k2 * k2);
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      var r = p.r * (0.5 + (1 - k2) * 0.7);
      if (p.shape === 'heart') { /* 셰프 기쁨 하트 */
        ctx.rotate(Math.sin(p.spin) * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.95);
        ctx.bezierCurveTo(-r * 1.45, -r * 0.05, -r * 0.72, -r * 1.15, 0, -r * 0.38);
        ctx.bezierCurveTo(r * 0.72, -r * 1.15, r * 1.45, -r * 0.05, 0, r * 0.95);
        ctx.fill();
      } else if (p.shape === 'drop') { /* 당황 땀방울 · 분노 증기 */
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.35);
        ctx.quadraticCurveTo(r * 0.95, r * 0.15, 0, r * 0.95);
        ctx.quadraticCurveTo(-r * 0.95, r * 0.15, 0, -r * 1.35);
        ctx.fill();
      } else if (p.shape === 'flame') { /* 피버 불꽃 */
        var fl = 1 + Math.sin(p.spin * 3) * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7 * fl);
        ctx.quadraticCurveTo(r * 0.95, -r * 0.2, r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(0, r * 1.15, -r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, 0, -r * 1.7 * fl);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,243,196,0.9)';
        ctx.beginPath();
        ctx.arc(0, r * 0.35, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'coin') { /* 서빙 코인 — 카운터로 날아간다 */
        ctx.globalAlpha = Math.max(0, 1 - k2 * k2 * 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffc53d';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#d99a00';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(185,122,0,0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#b97a00';
        ctx.font = A.fontStr(Math.max(7, r * 0.95), 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 0.5);
      } else if (p.shape === 'confetti') { /* 업그레이드 색종이 */
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - k2));
        ctx.rotate(p.spin);
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.spin * 1.7))); /* 뒤집힘 */
        ctx.fillRect(-r * 0.85, -r * 0.5, r * 1.7, r);
      } else if (p.shape === 'spark') { /* 보스 피격 스파크 */
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.9); ctx.lineTo(r * 0.38, 0); ctx.lineTo(0, r * 1.9); ctx.lineTo(-r * 0.38, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* =====================================================================
     HUD · 사이드 패널
     ===================================================================== */
  function setText(elm, txt) { if (elm && elm.textContent !== txt) elm.textContent = txt; }
  function setHtml(elm, html) { if (elm && elm._html !== html) { elm._html = html; elm.innerHTML = html; } }
  function syncHud() {
    if (!S) return;
    S.score = fin(S.score, 0); S.hp = fin(S.hp, S.maxHp || 3);
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    setText(el.hud_badge, mode === 'campaign' ? (st.badge || '') : (mode === 'timeattack' ? '⏱' : '∞'));
    setText(el.hud_name, mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'));
    /* 타임어택·무한은 라운드가 끝없이 늘어 점을 그리면 HUD를 넘친다 — 캠페인에서만 점을 그린다 */
    el.hud_dots.style.display = (mode === 'campaign') ? '' : 'none';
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
    var doneCount = S.roundIdx + (R && R.done ? 1 : 0); /* 서빙·실패가 확정된 현재 주문도 완료로 센다 */
    for (var k = 0; k < dots.length; k++) {
      var dotCls = 'pdot' + (k < doneCount ? ' done' : (k === S.roundIdx ? ' on' : ''));
      if (dots[k].className !== dotCls) dots[k].className = dotCls;
    }
    setHtml(el.hud_hearts, hearts(S.hp, S.maxHp));
    var heartsLabel = '하트 ' + Math.max(0, S.hp) + ' / ' + S.maxHp;
    if (el.hud_hearts.getAttribute('aria-label') !== heartsLabel) el.hud_hearts.setAttribute('aria-label', heartsLabel);
    /* 60초 타임어택은 하트로 끝나지 않는다 — HUD에서도 감춘다 */
    var hideHearts = mode === 'timeattack';
    if (el.hud_hearts.style.display !== (hideHearts ? 'none' : '')) el.hud_hearts.style.display = hideHearts ? 'none' : '';
    setText(el.hud_score, String(S.score));
    var scoreLabel = '점수 ' + S.score;
    if (el.hud_score.getAttribute('aria-label') !== scoreLabel) el.hud_score.setAttribute('aria-label', scoreLabel);
    if (el.hud_score._v !== undefined && S.score > el.hud_score._v) {
      el.hud_score.classList.remove('bump'); void el.hud_score.offsetWidth; el.hud_score.classList.add('bump');
    }
    el.hud_score._v = S.score;
    el.hud_fever.classList.toggle('on', S.fever > 0);
    el.hud_fever.classList.toggle('ending', S.fever > 0 && S.fever <= 1.5);
    /* 콤보 필 — 2연속부터 보이고, 피버까지 남은 횟수/피버 상태를 함께 알린다 */
    if (el.hud_combo) {
      if (S.combo >= 2) {
        el.hud_combo.textContent = (S.fever > 0 ? '🔥 ' : '') + '×' + S.combo + ' 콤보' +
          (S.combo === 2 && S.fever <= 0 ? ' · 피버까지 1' : '');
        el.hud_combo.className = 'combo-pill on' + (S.fever > 0 ? ' fever' : '');
        if (el.hud_combo._c !== S.combo) {
          el.hud_combo._c = S.combo;
          el.hud_combo.classList.remove('bump'); void el.hud_combo.offsetWidth; el.hud_combo.classList.add('bump');
        }
      } else {
        el.hud_combo.className = 'combo-pill';
        el.hud_combo._c = S.combo;
      }
    }

    if (mode === 'timeattack') {
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.add('on');
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      el.timerbar.classList.add('on');
      el.timerfill.style.width = Math.max(0, (S.timeLeft / 60) * 100) + '%';
    } else if (S.roundLimit > 0 && R && !R.done) {
      var frac = clamp((S.roundLimit - patienceElapsed()) / S.roundLimit, 0, 1);
      el.timerbar.classList.toggle('on', false);
      el.hud_time.classList.add('on');
      el.hud_time.textContent = Math.ceil(S.roundLimit - patienceElapsed()) + '초';
      el.hud_time.classList.toggle('hot', frac < 0.3);
    } else {
      el.hud_time.classList.remove('on');
      el.timerbar.classList.remove('on');
    }

    syncShop();
    syncSide();
  }

  function hearts(n, m) {
    n = fin(n, 0); m = Math.max(0, Math.min(10, Math.round(fin(m, 0))));
    var s = '';
    for (var i = 0; i < m; i++) s += '<i class="h' + (i < n ? '' : ' off') + '">♥</i>';
    return s;
  }

  function syncSide() {
    if (!S) return;
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    if (el.side_guide_stage) {
      setText(el.side_guide_stage, S.stageIdx >= 0
        ? ((st.badge || '') + ' ' + st.name)
        : '전 단원 · ' + (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'));
    }
    if (el.side_guide) {
      var rows = '';
      if (R) {
        rows += '<div class="pk-f cur"><b>' + esc(R.d.ex) + '</b></div>';
        if (R.d.k === 'scale' && R.cur && R.step > 0) rows += '<div class="pk-f"><b>' + esc(R.cur.l) + ' = ' + esc(R.cur.r) + '</b><em>지금 저울</em></div>';
        if (R.d.k === 'merge') {
          var left = R.tokens.filter(function (t) { return t.state !== 'gone'; }).length;
          rows += '<div class="pk-f"><b>' + left + '개</b><em>남은 항 · 순서 자유</em></div>';
        }
      }
      setHtml(el.side_guide, rows || '<div class="pk-f">주문을 기다려요</div>');
    }
    if (el.side_progress) {
      var done = S.roundIdx + (R && R.done ? 1 : 0);
      var totalR = S.rounds.length;
      /* 타임어택·무한은 전 단원 풀(63개)을 순환하므로 스테이지 배지·/63 표시는
         실제 진행과 어긋난다 — 끝낸 주문 수만 보여 준다 */
      var progTop = mode === 'campaign'
        ? '<div class="pk-prog-top"><b>' + (st.badge || '') + '</b><span>' + done + ' / ' + totalR + ' 주문</span></div>' +
          '<div class="pk-dots">' + S.rounds.map(function (_, i) {
            return '<i class="' + (i < done ? 'done' : (i === S.roundIdx ? 'on' : '')) + '"></i>';
          }).join('') + '</div>'
        : '<div class="pk-prog-top"><b>' + (mode === 'timeattack' ? '⏱' : '∞') + '</b><span>' +
          (run ? run.total : 0) + ' 주문 완료</span></div>';
      setHtml(el.side_progress, progTop +
        '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
        '<div class="pk-stat"><span>콤보</span><b>' + S.combo + '<small>연속</small></b></div>');
    }
    if (el.side_run) {
      var acc = run && run.total ? Math.round((run.firstTry / run.total) * 100) : 0;
      setHtml(el.side_run,
        '<div class="pk-stat"><span>서빙</span><b>' + (run ? run.correct : 0) + '</b></div>' +
        '<div class="pk-stat"><span>첫 시도 정답</span><b>' + acc + '<small>%</small></b></div>' +
        '<div class="pk-stat"><span>최대 콤보</span><b>' + Math.max(S.maxCombo || 0, run ? (run.maxCombo || 0) : 0) + '</b></div>' +
        '<div class="pk-stat"><span>공방</span><b>Lv.' + (S.shop ? S.shop.level : 1) + '</b></div>' +
        '<div class="pk-stat"><span>누적 코인</span><b>🪙' + (S.shop ? fin(S.shop.coins, 0) : 0) + '</b></div>');
    }
    if (el.side_facil) {
      var missTop = '';
      if (run) {
        var arr = Object.keys(run.misses).sort(function (a, b) { return run.misses[b] - run.misses[a]; }).slice(0, 2);
        missTop = arr.map(function (c) {
          return '<div class="pk-f"><b>' + esc(codeInfo(c).label) + '</b><em>' + run.misses[c] + '회</em></div>';
        }).join('');
      }
      setHtml(el.side_facil, missTop || '<div class="pk-f">함정에 걸리면 여기에 쌓여요</div>');
    }
  }

  /* =====================================================================
     인트로 · 클리어 · 리포트
     ===================================================================== */
  /* --- 4회차 B: 인트로·클리어·리포트 공통 도우미 --- */
  /* 점수는 어느 화면에서든 천 단위 쉼표 + '점'으로 같은 모양으로 쓴다 */
  function fmtNum(n) {
    n = Math.round(Number(n) || 0);
    return String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^/, n < 0 ? '−' : '');
  }
  /* 스테이지별 학습 목표 (data.js 무변경 — 인트로 안내 문구는 여기서 관리) */
  var STAGE_GOALS = [
    '곱셈·나눗셈 기호를 생략해 식을 간단히 쓰고, 계수 1과 분수 표기 규칙을 익혀요.',
    '문자 자리에 수를 대입해 식의 값을 구하고, 음수·제곱의 부호를 정확히 처리해요.',
    '문자 부분이 같은 항끼리 합치고, 분배법칙으로 괄호를 풀어 일차식을 정리해요.',
    '등식의 성질로 양변에 같은 연산을 하고, 이항할 때 부호가 바뀌는 이유를 익혀요.',
    '문장을 일차방정식으로 세우고 풀어, 해를 구하는 전 과정을 하나로 연결해요.'
  ];
  var KIND_LABEL = { pick: '벨트에서 고르기', merge: '항 붙이기', scale: '저울 연산' };
  /* 주문 구성 칩 + 이 스테이지에서 자주 걸리는 함정 예고 (라운드 code 빈도순) */
  function introPlanHtml(st) {
    var kinds = {}, traps = {};
    st.rounds.forEach(function (r) {
      kinds[r.k] = (kinds[r.k] || 0) + 1;
      if (r.code) traps[r.code] = (traps[r.code] || 0) + 1;
    });
    var chips = ['pick', 'merge', 'scale'].filter(function (k) { return kinds[k]; })
      .map(function (k) { return '<i>' + KIND_LABEL[k] + ' ' + kinds[k] + '개</i>'; });
    var topTraps = Object.keys(traps)
      .sort(function (a, b) { return traps[b] - traps[a] || codeInfo(a).label.localeCompare(codeInfo(b).label, 'ko'); })
      .slice(0, 2);
    topTraps.forEach(function (c) { chips.push('<i class="warn">⚠ ' + esc(codeInfo(c).label) + '</i>'); });
    return chips.join('');
  }
  /* 다음 스테이지 예고 한 줄 (인트로·클리어 공용) */
  function nextPreviewHtml(idx) {
    if (idx >= D.stages.length - 1) return '마지막 스테이지예요. 클리어하면 <b>수업 리포트</b>로 오늘 배운 것을 정리해요.';
    var nx = D.stages[idx + 1];
    return '다음 예고 · <b>' + esc(nx.badge + ' ' + nx.short) + '</b> — ' + esc(nx.concept);
  }
  /* 오개념 맵 → 빈도순 배열 (동률이면 이름순으로 고정해 화면마다 순서가 같게) */
  function missList(map) {
    return Object.keys(map || {}).filter(function (c) { return map[c] > 0; }).map(function (c) {
      var ci = codeInfo(c);
      return { code: c, label: ci.label, note: ci.note, count: map[c] };
    }).sort(function (a, b) { return b.count - a.count || a.label.localeCompare(b.label, 'ko'); });
  }

  function openIntro(idx, cont) {
    var st = D.stages[idx];
    el.intro_step.textContent = '스테이지 ' + (idx + 1) + ' / ' + D.stages.length;
    el.intro_dots.innerHTML = D.stages.map(function (s2, i) {
      return '<i class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '" title="' +
        esc(s2.badge + ' ' + s2.short) + '"></i>';
    }).join('');
    el.intro_dots.setAttribute('aria-label',
      D.stages.map(function (s2, i) { return (i === idx ? '지금 ' : '') + s2.badge + ' ' + s2.short; }).join(', '));
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.textContent = st.concept;
    if (el.intro_goal) el.intro_goal.textContent = STAGE_GOALS[idx] || st.concept;
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    if (el.intro_plan) el.intro_plan.innerHTML = introPlanHtml(st);
    if (el.intro_next) el.intro_next.innerHTML = nextPreviewHtml(idx);
    /* 이미 깬 스테이지를 다시 여는 경우와 처음 여는 경우를 구분해 알려 준다 */
    var doneBefore = save.cleared || idx < (save.stage || 0);
    el.intro_rounds.textContent = '주문 ' + st.rounds.length + '개 · 약 ' +
      Math.max(2, Math.round(st.rounds.length * 0.3)) + '분' +
      (doneBefore && !cont ? ' · 이미 클리어한 스테이지예요' : '');
    el.btn_intro_go.textContent = st.boss ? st.badge + ' 보스전 출격' : st.badge + ' 출격';
    el.btn_intro_go.onclick = function () {
      SFX.play('click');
      /* 새 판이면 run 을 새로 만들고, 다음 스테이지로 이어가면 같은 판 기록에 쌓는다 */
      if (cont && run && run.mode === 'campaign') { show('play'); startStage(idx); }
      else newRun('campaign', idx);
    };
    show('intro');
  }

  function stageClear() {
    var st = D.stages[S.stageIdx];
    var ss = stageStat();
    run.cleared = S.stageIdx >= D.stages.length - 1;
    var acc = ss.total ? ss.firstTry / ss.total : 0;
    S.fever = 0;
    SFX.play('clear');
    /* best의 등급·정확도는 누적 점수와 같은 기준(판 전체)으로 저장한다 —
       예전엔 스테이지 등급을 누적 점수 옆에 붙여 타이틀·인증 카드와 어긋났다 */
    var runAcc = run.total ? run.firstTry / run.total : acc;
    writeBest('best', S.score, gradeOf(runAcc), runAcc);

    var last = S.stageIdx >= D.stages.length - 1;
    el.clear_badge.textContent = st.badge;
    el.clear_title.textContent = st.badge + ' ' + st.short + ' 클리어!' + (last ? ' 모든 주문 완료' : '');
    /* tip의 <b> 강조를 살린다 (인트로와 같은 원본이라 안전) */
    el.clear_conc.innerHTML = '<b>' + esc(st.concept) + '</b><br>' + st.tip;
    /* 이번 스테이지 몫과 누적 몫을 갈라 표시 — 점수·코인은 누적, 나머지는 스테이지 기준 */
    var stageScore = S.score - (S.scoreStart || 0);
    el.clear_rows.innerHTML =
      '<div><span>이번 스테이지 점수</span><b>' + (stageScore > 0 ? '+' : '') + fmtNum(stageScore) + '<em>점</em></b></div>' +
      '<div><span>누적 점수</span><b>' + fmtNum(S.score) + '<em>점</em></b></div>' +
      '<div><span>첫 시도 정답</span><b>' + ss.firstTry + '/' + ss.total + '<em>' + Math.round(acc * 100) + '%</em></b></div>' +
      '<div><span>서빙 완료</span><b>' + ss.correct + '/' + ss.total + '</b></div>' +
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '<em>연속</em></b></div>' +
      '<div><span>공방 성장 (누적)</span><b>Lv.' + (S.shop ? S.shop.level : 1) + '<em>🪙' + fmtNum(S.shop ? S.shop.coins : 0) + '</em></b></div>';
    /* 이번 스테이지에서만 걸린 오개념 요약 (시작 스냅샷과의 차이) */
    if (el.clear_miss) {
      var delta = {};
      Object.keys(run.misses).forEach(function (c) {
        var d = run.misses[c] - ((S.missStart && S.missStart[c]) || 0);
        if (d > 0) delta[c] = d;
      });
      var dm = missList(delta);
      var dmTotal = dm.reduce(function (a, m) { return a + m.count; }, 0);
      el.clear_miss.innerHTML = '<h3>이번 스테이지 돌아보기</h3>' + (dm.length
        ? '<p>함정에 <b>' + dmTotal + '회</b> 걸렸어요. 가장 잦은 건 <b>' + esc(dm[0].label) + '</b> ' + dm[0].count + '회' +
          (dm[1] ? ', 다음은 <b>' + esc(dm[1].label) + '</b> ' + dm[1].count + '회' : '') + '예요.</p>' +
          (dm[0].note ? '<p class="cm-note">💡 ' + esc(dm[0].note) + '</p>' : '')
        : '<p>이번 스테이지에서는 함정에 걸리지 않았어요. 🎉 이 감각 그대로 다음 스테이지로 가요.</p>');
    }
    if (el.clear_next) el.clear_next.innerHTML = nextPreviewHtml(S.stageIdx);
    el.btn_clear_next.textContent = last ? '수업 리포트 보기' : D.stages[S.stageIdx + 1].badge + ' ' + D.stages[S.stageIdx + 1].short + '으로 →';
    if (el.btn_clear_report) el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function gradeOf(acc) {
    if (acc >= 0.92) return 'S';
    if (acc >= 0.78) return 'A';
    if (acc >= 0.6) return 'B';
    return 'C';
  }

  function writeBest(slot, score, grade, acc) {
    var b = save[slot] || {};
    if (!b.score || score > b.score) {
      save[slot] = { score: score, grade: grade, accuracy: acc };
    }
    /* 오개념은 이번 판에서 아직 저장하지 않은 몫만 더한다 — 스테이지마다 누적분을 다시 더하지 않게 */
    if (run) run.savedMisses = run.savedMisses || {};
    if (S && S.stageIdx >= 0) save.stage = Math.max(save.stage, Math.min(D.stages.length - 1, S.stageIdx + 1)); /* loadSave의 클램프와 같은 범위 */
    if (S && S.stageIdx === D.stages.length - 1) save.cleared = true;
    if (run) run.carry = S.score;
    rememberShopBest();
    if (run) Object.keys(run.misses).forEach(function (c) {
      var delta = run.misses[c] - (run.savedMisses[c] || 0);
      if (delta > 0) save.misses[c] = (save.misses[c] || 0) + delta;
      run.savedMisses[c] = run.misses[c];
    });
    writeSave();
  }

  function endRun() {
    if (!run || screen === 'report') return; /* 연타·hurt 경유 중복 호출로 리포트를 다시 쓰지 않는다 */
    /* 끝까지 푼 라운드가 없어도 시도가 있으면 그 수를 분모로 쓴다 (0/0 표시 방지) */
    var denom = run.total || run.attempts || 0;
    var acc = denom ? run.firstTry / denom : 0;
    run.elapsedMs = Date.now() - run.startAt;
    var grade = gradeOf(acc);
    if (mode === 'timeattack') writeBest('timeattack', S.score, grade, acc);
    else if (mode === 'endless') writeBest('endless', S.score, grade, acc);
    /* 수업 모드는 스테이지마다 best 에 이미 기록된다 */
    S.fever = 0;
    renderReport(acc, grade);
    show('report');
    SFX.play('clear');
  }

  function renderReport(acc, grade) {
    var stages = Object.keys(run.stageStats).map(function (k) { return run.stageStats[k]; })
      .sort(function (a, b) { return a.order - b.order; });
    if (!stages.length) stages = [{ badge: '', name: '연습', firstTry: run.firstTry || 0, total: run.total || run.attempts || 0 }];
    var missArr = missList(run.misses);

    var clearedLabel = mode === 'campaign'
      ? (D.stages[S.stageIdx].badge + ' ' + D.stages[S.stageIdx].short)
      : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');

    var top = missArr[0];
    var teacher;
    /* merge·scale만 돈 판은 시도 수(attempts)가 0이 아니다 — '주문을 하나도 받지 않았다'는 안내가
       서빙 기록과 모순되지 않도록 끝낸 주문(total)까지 함께 본다 */
    if (!run.total && !run.attempts) {
      teacher = mode === 'timeattack'
        ? '60초 동안 주문을 하나도 받지 않았어요. 벨트의 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.'
        : '이번 판에는 주문을 마무리하지 못했어요. 벨트 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.';
    } else {
      var missTotal = missArr.reduce(function (a, m) { return a + m.count; }, 0);
      teacher = top
        ? '오늘은 <b>' + esc(top.label) + '</b>(' + top.count + '회 · 전체 실수의 ' +
          Math.round(top.count / missTotal * 100) + '%)부터 다시 짚어 주세요. ' + esc(top.note) +
          (missArr[1] ? ' 그다음은 <b>' + esc(missArr[1].label) + '</b>(' + missArr[1].count + '회)예요.' : '')
        : '오늘은 서빙이 모두 정확했어요. <b>한 단계 위 스테이지</b>로 넘어가면 됩니다.';
    }

    try {
    window.ArcadeReport.mount(el.report_mount, {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: D.unitLabel,
      modeLabel: mode === 'campaign' ? '수업 모드' : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'),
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
      teacherLine: teacher
    });
    } catch (e) { reportErr(e); /* 리포트 모듈이 던져도 인증서·전환은 계속 */ }

    var best = save[mode === 'timeattack' ? 'timeattack' : (mode === 'endless' ? 'endless' : 'best')] || {};
    var modeLabel = mode === 'campaign' ? '수업 모드' : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    var denom = run.total || run.attempts || 0;
    var missTotal2 = missArr.reduce(function (a, m) { return a + m.count; }, 0);

    /* 오개념 한눈에 — 상세 카드(아래 리포트 본문)를 읽기 전 목차 역할.
       총 횟수·종류·상위 3개와 복습 순서를 한 화면에 모은다 */
    if (el.report_summary) {
      if (!missArr.length) {
        el.report_summary.innerHTML = '<h3>오개념 한눈에</h3><p>' +
          (denom ? '이번 판에서는 함정에 걸리지 않았어요. 🎉 개념이 단단히 잡혔어요.'
                 : '아직 마무리한 주문이 없어서 오개념 기록이 없어요. 한 판 끝까지 서빙해 보세요.') + '</p>';
      } else {
        el.report_summary.innerHTML = '<h3>오개념 한눈에</h3>' +
          '<p>실수 <b>' + missTotal2 + '회</b>가 <b>' + missArr.length + '가지</b> 함정에 모였어요. ' +
          '위에서부터 복습하면 가장 빨리 줄어요.</p><ol>' +
          missArr.slice(0, 3).map(function (m, i) {
            return '<li><i>' + (i + 1) + '</i><span><b>' + esc(m.label) + '</b>' +
              (m.note ? ' — ' + esc(m.note) : '') + '</span><em>' + m.count + '회 · ' +
              Math.round(m.count / missTotal2 * 100) + '%</em></li>';
          }).join('') + '</ol>' +
          (missArr.length > 1
            ? '<p class="rs-order">복습 순서 · ' + missArr.slice(0, 3).map(function (m) { return esc(m.label); }).join(' → ') +
              (missArr.length > 3 ? ' → 나머지 ' + (missArr.length - 3) + '가지는 아래 상세 카드에서' : '') + '</p>'
            : '');
      }
    }

    /* 신기록 판정 — 판 시작 전 최고(prevBest)와 비교한다. 첫 기록도 리본으로 알린다 */
    var prevBest = (run && run.prevBest) || 0;
    var isRecord = S.score > prevBest && denom > 0;
    if (el.record_ribbon) {
      el.record_ribbon.textContent = prevBest > 0 ? '★ 신기록!' : '★ 첫 기록!';
      el.record_ribbon.classList.toggle('on', isRecord);
    }
    var bestLine;
    if (isRecord && prevBest > 0) {
      bestLine = '★ 신기록! 이전 최고 ' + fmtNum(prevBest) + '점 → ' + fmtNum(S.score) + '점 (+' + fmtNum(S.score - prevBest) + '점)';
    } else if (isRecord) {
      bestLine = '첫 기록이에요 · ' + fmtNum(S.score) + '점';
    } else if (best.score && S.score === best.score) {
      bestLine = '개인 최고와 같은 점수예요 · ' + fmtNum(best.score) + '점';
    } else if (best.score) {
      bestLine = '개인 최고 ' + fmtNum(best.score) + '점 · 이번 판 ' + fmtNum(S.score) + '점 (최고까지 ' + fmtNum(best.score - S.score) + '점)';
    } else {
      bestLine = '';
    }

    el.report_cert.innerHTML =
      '<div class="cert">' +
        '<div class="cert-top"><span>MATH ARCADE · UNIT 3</span><span>문자와 식</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + fmtNum(S.score) + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>첫 시도 정답 ' + run.firstTry + '/' + denom + '</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>서빙 완료</span><b>' + run.correct + '/' + denom + '</b></div>' +
          '<div><span>최대 콤보</span><b>' + Math.max(S.maxCombo || 0, run.maxCombo || 0) + '<em style="font-style:normal;font-size:11.5px;color:var(--pk-soft);margin-left:2px">연속</em></b></div>' +
        '</div>' +
        '<div class="cert-foot">수식 레시피 · 컨베이어 공방 · ' + modeLabel + '</div>' +
        (bestLine ? '<div class="cert-best">' + esc(bestLine) + '</div>' : '') +
      '</div>';
    /* 기록 문구도 실제 최고 기록(점수·등급·정확도)을 같은 모양으로 보여 준다 */
    el.report_best.textContent = (best.score
      ? modeLabel + ' 개인 최고 ' + fmtNum(best.score) + '점' +
        (best.grade ? ' · ' + best.grade + '등급' : '') +
        (typeof best.accuracy === 'number' ? ' · 첫 시도 ' + Math.round(best.accuracy * 100) + '%' : '') + ' — '
      : '') + '기록은 이 기기에만 저장돼요. 점수는 나 자신의 최고 기록과만 비교해요.';
  }

  /* =====================================================================
     타이틀
     ===================================================================== */
  function paintTitle() {
    if (!tctx || !el.cv_title) return;
    if (!el.cv_title._w || !el.cv_title._h) sizeTitle();
    if (!el.cv_title._w || !el.cv_title._h) return;
    var w = el.cv_title._w, h = el.cv_title._h;
    A.drawTitle(tctx, w, h, S ? S.t : performance.now() / 1000);
  }

  function paintTitleBest() {
    /* 어느 모드든 '○○ 최고 N점 · X등급' 같은 모양으로 — 예전엔 타임어택·무한에
       '점'과 등급이 빠져 있어 같은 기록인지 헷갈렸다 */
    function slotLine(label, slot) {
      if (!slot || !slot.score) return '';
      return label + ' 최고 <b>' + fmtNum(slot.score) + '점</b>' + (slot.grade ? ' · ' + esc(slot.grade) + '등급' : '');
    }
    var parts = [slotLine('수업', save.best), slotLine('타임어택', save.timeattack), slotLine('무한', save.endless)]
      .filter(function (x) { return x; });
    if (save.shopBest && (save.shopBest.level > 1 || save.shopBest.coins > 0)) {
      parts.push('공방 최고 <b>Lv.' + save.shopBest.level + '</b> · 🪙' + fmtNum(save.shopBest.coins));
    }
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 판을 시작해 보세요';
    el.btn_continue.textContent = save.stage > 0 && save.stage < D.stages.length && !save.cleared
      ? (save.stage + 1) + '스테이지 이어하기' : '이어하기';
  }

  /* =====================================================================
     부트
     ===================================================================== */
  function bind() {
    el.btn_start.onclick = function () { SFX.play('click'); openIntro(0); };
    el.btn_continue.onclick = function () {
      SFX.play('click');
      openIntro(save.cleared ? 0 : Math.min(save.stage, D.stages.length - 1));
    };
    el.btn_timeattack.onclick = function () { SFX.play('click'); newRun('timeattack', 0); };
    el.btn_endless.onclick = function () { SFX.play('click'); newRun('endless', 0); };
    el.btn_reset.onclick = function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, shopBest: { coins: 0, level: 1 }, updatedAt: '' };
      paintTitleBest();
      toast('이 기기 기록을 지웠어요');
    };
    el.btn_sound.onclick = function () { toggleSound(); };
    el.btn_how.onclick = function () { openHelp(); };
    el.btn_help_close.onclick = function () { closeHelp(); };
    el.help.onclick = function (e) { if (e.target === el.help) closeHelp(); };
    el.btn_intro_back.onclick = function () { show('title'); paintTitleBest(); };
    /* ✕ 는 바로 나가지 않고 일시정지 — 교실에서 판을 날리지 않게 */
    el.btn_home.onclick = function () { setPaused(true); };
    if (el.btn_pause_resume) el.btn_pause_resume.onclick = function () { SFX.play('click'); setPaused(false); };
    if (el.btn_pause_help) el.btn_pause_help.onclick = function () { openHelp(); };
    if (el.btn_pause_restart) el.btn_pause_restart.onclick = function () { restartStage(); };
    if (el.btn_pause_quit) el.btn_pause_quit.onclick = function () {
      SFX.play('click'); rememberShopBest(); /* 판 기록은 버려도 공방 최고는 남긴다 */ setPaused(false); show('title'); paintTitleBest();
    };
    if (el.btn_pause_sound) el.btn_pause_sound.onclick = function () { toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click'); };
    if (el.pause) el.pause.onclick = function (e) { if (e.target === el.pause) setPaused(false); };
    if (el.wrong_ok) {
      el.wrong_ok.addEventListener('pointerdown', function (e) { e.preventDefault(); confirmWrong(); });
      el.wrong_ok.addEventListener('click', function () { confirmWrong(); });
    }
    /* 앱을 벗어나면 자동으로 멈춤 — 화면이 꺼져도 판이 흘러가며 끝나지 않게 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && R && !paused) setPaused(true);
    });
    el.btn_clear_next.onclick = function () {
      // 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.play('click');
      if (S.stageIdx >= D.stages.length - 1) { endRun(); }
      else { openIntro(S.stageIdx + 1, true); }
    };
    el.btn_clear_report.onclick = function () { endRun(); };
    el.btn_clear_home.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_report_again.onclick = function () { newRun(mode, 0); };
    el.btn_report_stage.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_report_home.onclick = function () { location.href = '../'; };

    /* 캔버스 입력 */
    el.cv.addEventListener('pointerdown', onDown);
    el.cv.addEventListener('pointermove', onMove);
    el.cv.addEventListener('pointerup', onUp);
    el.cv.addEventListener('pointercancel', onUp);

    document.addEventListener('keydown', function (e) {
      /* 영역 C — 키보드 흐름 보정:
         · Ctrl/⌘/Alt 조합은 브라우저 단축키에 양보한다.
         · 버튼·링크에 포커스가 있으면 Enter/Space는 그 버튼의 기본 동작에
           맡긴다(예전엔 타이틀에서 '타임어택'에 포커스하고 Enter를 눌러도
           캠페인 인트로가 열리고, 플레이 중 ✕에 포커스가 있으면 칩이 담겼다).
         · 모달(도움말·오답·일시정지)에서는 Tab이 뒤 화면으로 새지 않게 가둔다.
         · 키를 길게 눌러 반복 입력으로 칩을 연달아 담지 않게 한다. */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var overlay = el.help.classList.contains('on') ? el.help
        : (wrongHold ? el.wrong_pause
        : (el.pause && el.pause.classList.contains('on') ? el.pause : null));
      if (e.key === 'Tab' && overlay) {
        var btns = overlay.querySelectorAll('button:not([disabled])');
        var visible = [];
        for (var bi = 0; bi < btns.length; bi++) {
          if (btns[bi].getClientRects().length) visible.push(btns[bi]); /* display:none 카드 제외 */
        }
        if (!visible.length) { e.preventDefault(); return; } /* 오답 카운트다운 중 */
        if (visible.length) {
          var first = visible[0], last = visible[visible.length - 1];
          if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
            last.focus(); e.preventDefault();
          } else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
            first.focus(); e.preventDefault();
          }
        }
        return;
      }
      if (e.key === 'Escape') {
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        if (wrongHold) return; /* 오답 카드는 확인 버튼으로만 닫는다 */
        if (screen === 'play') { if (paused) { SFX.play('click'); setPaused(false); } else setPaused(true); }
        return;
      }
      if (e.repeat) return;
      var onControl = e.target && e.target.closest
        && e.target.closest('button, a, input, select, textarea, [contenteditable]');
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ') && !onControl) {
        openIntro(0); e.preventDefault(); return;
      }
      if (e.key === 'm' || e.key === 'M') { toggleSound(); syncPauseSound(); return; }
      if (screen !== 'play' || paused) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) { keyAct(n - 1); e.preventDefault(); }
      if ((e.key === 'Enter' || e.key === ' ') && !onControl) {
        if (R && R.d.k === 'pick') keyAct(0);
        e.preventDefault();
      }
    });

    /* resize·visualViewport는 주소창 접힘 등으로 한 번에 수십 번 온다 —
       프레임당 한 번으로 합쳐 layout(리플로+캔버스 재할당) 폭주를 막는다 */
    var layoutQueued = false, orientTimer = 0;
    function queueLayout() {
      if (layoutQueued) return;
      layoutQueued = true;
      requestAnimationFrame(function () {
        layoutQueued = false;
        try {
          if (screen === 'play') layout();
          else if (screen === 'title') sizeTitle(); /* 타이틀 그림은 loop가 매 프레임 다시 그린다 */
        } catch (e) { reportErr(e); }
      });
    }
    window.addEventListener('resize', queueLayout);
    window.addEventListener('orientationchange', function () {
      clearTimeout(orientTimer); /* 연속 회전 시 예약이 쌓이지 않게 */
      orientTimer = setTimeout(queueLayout, 160);
    });
    /* 주소창이 접히고 펴질 때(dvh 변화)도 캔버스가 화면에 맞게 다시 잡히도록 */
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener('resize', queueLayout);
    }
  }

  var tickLast = -1;
  function tick() {
    if (!S || !R || !el.hud_time || paused || screen !== 'play') return;
    syncPatience();
    if (mode === 'timeattack') {
      var taSec = Math.max(0, Math.ceil(fin(S.timeLeft, 0)));
      if (taSec !== tickLast) {
        tickLast = taSec;
        el.hud_time.textContent = taSec + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      }
      el.timerfill.style.width = Math.max(0, (fin(S.timeLeft, 0) / 60) * 100).toFixed(1) + '%';
      return;
    }
    if (S.roundLimit > 0 && !R.done) {
      var sec = Math.max(0, Math.ceil(S.roundLimit - patienceElapsed()));
      if (sec !== tickLast) {
        tickLast = sec;
        el.hud_time.textContent = sec + '초';
        el.hud_time.classList.toggle('hot', sec <= 6);
      }
    }
  }

  var pausedDirty = true; /* 멈춘 동안에는 마지막 한 프레임만 그리고 캔버스를 쉬게 한다 */
  function resetCtx() {
    /* 예외로 save/restore 짝이 깨져도 다음 프레임이 오염된 상태로 시작하지 않게 */
    try {
      var dpr = fin(view.dpr, 1) || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
      ctx.filter = 'none';
    } catch (e) {}
  }
  function loop(ts) {
    /* 다음 프레임을 먼저 예약한다 — update/render가 던져도 루프가 죽지 않는다 */
    requestAnimationFrame(loop);
    if (!isFinite(ts)) ts = lastTs || 0;
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    dt = (dt > 0 && isFinite(dt)) ? Math.min(0.05, dt) : 0;
    try {
      if (screen === 'play') {
        if (!paused) { update(dt); tick(); render(); pausedDirty = true; }
        else if (pausedDirty) { pausedDirty = false; render(); }
        /* 일시정지·도움말·오답 카드 동안은 정지 화면이라 매 프레임 다시 그릴
           필요가 없다(흔들림 랜덤 지터도 함께 멈춘다). 크기 변경은 layout이
           pausedDirty를 세워 한 번 다시 그린다. */
      } else if (screen === 'title') {
        paintTitle();
      }
    } catch (e) {
      resetCtx();
      reportErr(e);
    }
  }

  function boot() {
    loadSave();
    bind();
    /* 저장된 소리 설정을 아이콘에도 반영 (이어서 열었을 때 실제 상태와 아이콘이 같도록) */
    try { syncSoundBtn(); } catch (e) {}
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    paintTitleBest();
    sizeTitle();
    show('title');
    requestAnimationFrame(loop);
    if (QA_AUTO) setTimeout(function () { if (typeof window.__arcRound === 'function') { } newRun('campaign', QA_STAGE); }, 150);
  }

  /* QA 훅 — 상태를 읽기만 한다 (검수용) */
  window.__arc = function () {
    return { screen: screen, mode: mode, view: view, S: S, R: R, map: A.map, tall: A.tallMode, mergePlan: mergePlan, panAt: panAt, panCenters: panCenters, panRadii: panRadii, panNear: panNear, scaleHint: scaleHint };
  };
  window.__arcJump = function (stageIdx) { newRun('campaign', stageIdx || 0); };
  window.__arcRound = function (i) { if (S && S.rounds[i]) { S.roundIdx = i; startRound(i); } };

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { newRun('timeattack', 0); }
    else if (m === 'endless') { newRun('endless', 0); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
