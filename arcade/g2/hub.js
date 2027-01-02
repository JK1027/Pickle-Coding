/* ==========================================================================
   중2 수학 아케이드 — 「2학년 파크」 허브 스크립트 (arcade/g2/index.html)
   · 중1 허브(arcade/js/hub.js)와 같은 어드벤처 파크 허브 구조(진도 칩 · 최고 기록 ·
     60초 타임어택 · 내 기록 모달)를 중2 저장값에 맞춰 읽는다.
   · 각 단원 게임이 저장한 localStorage 값(arcade.g2.{단원}.{게임id}.save)만 읽는다.
     (서버 전송 없음)
   ========================================================================== */
(function () {
  'use strict';

  var STAGES = 5;

  var META = {
    1: { name: '유리수와 순환소수', game: '소수 검수 컨베이어', key: 'arcade.g2.1.decimal-conveyor.save', href: './unit1-decimal/', accent: '#ff6b6b', soft: '#fff1f0' },
    2: { name: '식의 계산', game: '지수 합체 · 다항식 레시피', key: 'arcade.g2.2.exponent-recipe.save', href: './unit2-exponent/', accent: '#ff9f43', soft: '#fff4e6' },
    3: { name: '일차부등식', game: '부등호 게이트 러너', key: 'arcade.g2.3.ineq-gate.save', href: './unit3-ineq/', accent: '#ffd23f', soft: '#fffbe6' },
    4: { name: '연립일차방정식', game: '가감법 해독 관제소', key: 'arcade.g2.4.system-solver.save', href: './unit4-system/', accent: '#4ecb71', soft: '#eefaf1' },
    5: { name: '일차함수', game: '기울기 레이저 조준', key: 'arcade.g2.5.func-radar.save', href: './unit5-func/', accent: '#5ac8dd', soft: '#eefbfe' },
    6: { name: '삼각형과 사각형의 성질', game: '기하 성질 쉘터 · 작도 공방', key: 'arcade.g2.6.geom-shelter.save', href: './unit6-geom/', accent: '#33d1bb', soft: '#eefbf8' },
    7: { name: '도형의 닮음과 피타고라스', game: '닮음 스케일 · 직각 브리지', key: 'arcade.g2.7.sim-bridge.save', href: './unit7-sim/', accent: '#4dabf7', soft: '#eaf5ff' },
    8: { name: '경우의 수와 확률', game: '사건 분기 터널 · 확률 팩트체크', key: 'arcade.g2.8.prob-tunnel.save', href: './unit8-prob/', accent: '#a58cf5', soft: '#f4f1ff' }
  };
  var ORDER = [1, 2, 3, 4, 5, 6, 7, 8];

  /* ------------------------------------------------------------------ util */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) { v = parseInt(v, 10); return isFinite(v) && v > 0 ? v : 0; }
  function obj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function hasOwn(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* R10: 모드 기록에 score 열쇠가 있는지 — 0점도 기록이다. 단, 숫자로 읽히는 0 이상의 값만
     인정해 음수·문자 같은 손상값(-5·'abc')은 기록으로 치지 않는다 */
  function scoreOk(o) {
    if (!hasOwn(o, 'score')) return false;
    var v = o.score, n = NaN;
    if (typeof v === 'number') n = v;
    else if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') n = Number(v);
    return isFinite(n) && n >= 0;
  }
  /* 저장값에서 온 문자열(등급·오개념 등)을 innerHTML에 넣기 전에 이스케이프한다 */
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* 정확도는 게임이 0~1 소수로 저장한다 → % 로 표시 */
  function pct(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    return Math.round(n <= 1 ? n * 100 : n);
  }
  function readSave(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : null;
    } catch (e) { return null; }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------------------------------------------------------------- 상태 */
  /* 중2 공통 저장값(1)·난이도 분리 저장값(2):
     { version, stage(0-based · 다음에 할 스테이지), cleared, plays,
       best:{score,grade,accuracy}, ta:{score,grade,accuracy,solved},
       endless:{}, challenge:{}, stageBest:{}, misses:{}, updatedAt }
     단원마다 1·2단계를 나눠 저장하는 칸의 이름이 조금씩 다르다 —
       진행도 stageLv · stageBy / 클리어 clearedLv · clearedBy / 최고 기록 bestLv
     두 모양이 섞여 있거나 최상위 요약값이 옛 값으로 남아 있어도,
     진행도는 양 난이도 최대 · 클리어는 OR · 최고 기록은 score가 더 높은 객체로 합쳐 읽는다. */
  function state(n, raw) {
    var out = {
      unit: n, stars: 0, played: false, cleared: false, progress: '시작 전',
      next: 1, best: {}, ta: {}, en: {}, taScore: 0, enScore: 0, taPlayed: false, enPlayed: false, save: null
    };
    if (!raw) return out;
    var ta = obj(raw.ta || raw.timeattack), en = obj(raw.endless), ch = obj(raw.challenge);
    var stageLv = obj(raw.stageLv), stageBy = obj(raw.stageBy);
    var clearedLv = obj(raw.clearedLv), clearedBy = obj(raw.clearedBy);
    var bestLv = obj(raw.bestLv);
    var stage = Math.max(0, Math.min(STAGES, parseInt(raw.stage, 10) || 0));
    ['1', '2'].forEach(function (lv) {
      var a = Math.min(STAGES, Math.max(0, parseInt(stageLv[lv], 10) || 0));
      var c = Math.min(STAGES, Math.max(0, parseInt(stageBy[lv], 10) || 0));
      if (a > stage) stage = a;
      if (c > stage) stage = c;
    });
    var cleared = !!raw.cleared || !!clearedLv['1'] || !!clearedLv['2'] || !!clearedBy['1'] || !!clearedBy['2'];
    var b = obj(raw.best);
    ['1', '2'].forEach(function (lv) {
      var cand = obj(bestLv[lv]);
      if (num(cand.score) > num(b.score)) b = cand;
    });
    /* R10: 0점으로 끝난 타임어택·무한 첫 기록도 '한 판 끝낸 기록'이다 — 저장된 score 열쇠의
       존재(0 포함)로 보고, 챌린지는 통과 문항(solved)·점수 기록으로 본다.
       전에는 num(score) > 0만 인정해 0점 첫 기록·챌린지 기록이 허브에서 '기록 없음'·별 0개로
       빠졌다 */
    var taPlayed = scoreOk(ta), enPlayed = scoreOk(en), chPlayed = num(ch.solved) > 0 || num(ch.score) > 0;
    var played = cleared || stage > 0 || num(b.score) > 0 || taPlayed || enPlayed || chPlayed;

    out.save = raw; out.best = b; out.ta = ta; out.en = en;
    out.played = played; out.cleared = cleared;
    out.taPlayed = taPlayed; out.enPlayed = enPlayed;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    /* 별: 첫 판 1 · 세 번째 스테이지부터 2 · 보스 클리어 3 */
    out.stars = cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.next = cleared ? 0 : Math.min(STAGES, Math.max(1, stage + 1));
    out.progress = cleared ? '클리어' : (played ? out.next + '/' + STAGES : '시작 전');
    return out;
  }

  function readStates() {
    var out = {};
    ORDER.forEach(function (n) { out[n] = state(n, readSave(META[n].key)); });
    return out;
  }

  /* --------------------------------------------------------------- 화면 갱신 */
  function paint() {
    var st = readStates();
    var total = 0;
    ORDER.forEach(function (n) { total += st[n].stars; });

    var totalEl = $('#star-total');
    if (totalEl) totalEl.textContent = String(total);

    $$('[data-chip]').forEach(function (li) {
      var n = num(li.getAttribute('data-chip'));
      var stars = st[n] ? st[n].stars : 0;
      li.classList.toggle('on', stars > 0);
      $$('.s i', li).forEach(function (it, i) { it.classList.toggle('on', i < stars); });
      var label = 'UNIT ' + n + ' ' + (META[n] ? META[n].name : '') + ' · 별 ' + stars + '개';
      li.setAttribute('aria-label', label);
    });

    var line = $('#progress-line');
    if (line) {
      if (total === 0) {
        line.textContent = '아직 기록이 없어요 · UNIT 1부터 출발!';
      } else {
        var next = '';
        for (var i = 0; i < ORDER.length; i++) {
          var n = ORDER[i], s = st[n];
          if (s.stars < 3) { next = 'UNIT ' + n + ' ' + (s.stars === 0 ? '첫 판' : s.next + '스테이지') + ' 도전!'; break; }
        }
        line.textContent = '별 ' + total + '개 획득 · ' + (next || '모든 단원 클리어!');
      }
    }

    $$('[data-rec]').forEach(function (el) {
      var n = num(el.getAttribute('data-rec'));
      var s = st[n];
      var v = s ? num(s.taScore) : 0;
      /* R10: 0점으로 끝난 타임어택도 기록이다 — '기록 없음'이 아니라 '최고 0점' */
      if (v > 0 || (s && s.taPlayed)) { el.textContent = '최고 ' + v + '점'; el.classList.remove('none'); }
      else { el.textContent = '기록 없음'; el.classList.add('none'); }
    });

    $$('[data-best]').forEach(function (el) {
      var n = num(el.getAttribute('data-best'));
      var s = st[n];
      var score = s ? num(s.best.score) : 0;
      var grade = s && s.best ? String(s.best.grade || '') : '';
      if (score > 0) {
        el.innerHTML = score + '<em>점</em>' + (grade && grade !== '-' ? ' <em>' + esc(grade) + '</em>' : '');
      } else { el.textContent = '—'; }
    });

    $$('[data-stage]').forEach(function (el) {
      var n = num(el.getAttribute('data-stage'));
      var s = st[n];
      el.textContent = s && s.played ? s.progress : '시작 전';
    });
  }

  /* --------------------------------------------------------------- 기록 모달 */
  function cell(label, value, unitTxt, wide) {
    return '<div' + (wide ? ' class="wide"' : '') + '><span>' + label + '</span><b>' + value + (unitTxt ? '<em>' + unitTxt + '</em>' : '') + '</b></div>';
  }

  function recCard(n, st) {
    var m = META[n];
    var head = '<header><span class="u-no">UNIT ' + n + '</span><b>' + m.game + '</b><span>' + m.name + '</span></header>';
    if (!st.played) {
      return '<div class="rec-unit" style="--accent:' + m.accent + ';--accent-soft:' + m.soft + '">' + head +
        '<p class="rec-empty">아직 기록이 없어요 — 첫 판을 시작해 보세요.</p></div>';
    }
    var b = st.best;
    var hasBest = num(b.score) > 0;
    /* R10: 정확도는 수업 최고 → 타임어택 → 무한 기록 순으로 있는 값을 쓰고, 기록이 있으면
       0%도 '0%'로 보존한다(기록이 없을 때만 —) */
    var accVal = null;
    if (hasBest && hasOwn(b, 'accuracy')) accVal = pct(b.accuracy);
    else if (st.taPlayed && hasOwn(st.ta, 'accuracy')) accVal = pct(st.ta.accuracy);
    else if (st.enPlayed && hasOwn(st.en, 'accuracy')) accVal = pct(st.en.accuracy);
    var taShown = num(st.taScore) > 0 || st.taPlayed;   /* 0점 기록도 값이 있다 */
    var enShown = num(st.enScore) > 0 || st.enPlayed;
    var rows = '';
    rows += cell('최고 점수', hasBest ? num(b.score) : '—', hasBest ? '점' : '');
    rows += cell('등급', (b.grade && b.grade !== '-') ? esc(b.grade) : '—');
    rows += cell('정확도', accVal === null ? '—' : accVal, accVal === null ? '' : '%');
    rows += cell('진행', st.progress);
    rows += cell('60초 타임어택', taShown ? num(st.taScore) : '—', taShown ? '점' : '');
    rows += cell('무한 모드', enShown ? num(st.enScore) : '—', enShown ? '점' : '');
    rows += cell('마지막 플레이', fmtDate(st.save && st.save.updatedAt), '', true);
    return '<div class="rec-unit" style="--accent:' + m.accent + ';--accent-soft:' + m.soft + '">' + head +
      '<div class="rec-grid">' + rows + '</div></div>';
  }

  function renderRecords() {
    var body = $('#records-body');
    if (!body) return;
    var st = readStates();
    body.innerHTML = ORDER.map(function (n) { return recCard(n, st[n]); }).join('');
  }

  /* ------------------------------------------------------------------ 토스트 */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ------------------------------------------------------------------ 이벤트 */
  document.addEventListener('click', function (e) {
    var q = $('.quick');
    if (q && q.open && !q.contains(e.target)) q.open = false;
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var q = $('.quick');
      if (q) q.open = false;
    }
  });

  var dlg = $('#records');
  var openBtn = $('#btn-records');
  var dlgReturn = null;     /* 모달을 연 버튼 — 닫으면 여기로 포커스를 되돌린다 */
  var dlgFallback = false;  /* showModal 미지원 브라우저에서 open 속성으로 연 상태 */
  function openRecords() {
    renderRecords();
    dlgReturn = (document.activeElement && document.activeElement.focus) ? document.activeElement : openBtn;
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else { dlgFallback = true; dlg.setAttribute('open', ''); }
  }
  function closeRecords() {
    if (dlgFallback || typeof dlg.close !== 'function') {
      dlgFallback = false;
      dlg.removeAttribute('open');
    } else if (dlg.open) {
      dlg.close();
    }
    var back = dlgReturn || openBtn;
    dlgReturn = null;
    if (back && back.focus) { try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} } }
  }
  if (openBtn && dlg) openBtn.addEventListener('click', openRecords);
  var closeBtn = $('#btn-close-records');
  if (closeBtn && dlg) closeBtn.addEventListener('click', closeRecords);
  if (dlg) {
    /* 배경(모달 바깥) 클릭으로 닫기 — showModal 미지원(열림 속성 폴백)에서도 동작 */
    dlg.addEventListener('click', function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeRecords();
    });
    /* 브라우저 기본 Esc(cancel) — 직접 닫아 포커스 복원까지 한 길로 처리한다 */
    dlg.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeRecords();
    });
    /* showModal 미지원 폴백에서도 Escape로 닫히게 */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (dlgFallback || dlg.open)) closeRecords();
    });
  }

  /* 게임에서 돌아왔을 때(뒤로 가기 · bfcache) 기록을 다시 읽는다 */
  window.addEventListener('pageshow', paint);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) paint();
  });

  paint();
})();
