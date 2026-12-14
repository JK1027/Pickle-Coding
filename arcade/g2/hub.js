/* ==========================================================================
   중2 수학 아케이드 — 「2학년 파크」 허브 스크립트 (arcade/g2/index.html)
   · 각 단원 게임이 저장한 localStorage 값(arcade.g2.{단원}.{게임id}.save)만 읽어
     별 · 진행도 · 최고 점수 · 등급을 부스 카드에 채운다. (서버 전송 없음)
   · 게임 폴더가 아직 없는 단원은 조용히 "준비 중"으로 바꾼다.
   ========================================================================== */
(function () {
  'use strict';

  var STAGES = 5;

  var META = {
    1: { num: 'Ⅰ', name: '유리수와 순환소수', game: '소수 검수 컨베이어', key: 'arcade.g2.1.decimal-conveyor.save', href: './unit1-decimal/', accent: '#ff6b6b', soft: '#fff1f0' },
    2: { num: 'Ⅱ', name: '식의 계산', game: '지수 합체 · 다항식 레시피', key: 'arcade.g2.2.exponent-recipe.save', href: './unit2-exponent/', accent: '#ff9f43', soft: '#fff4e6' },
    3: { num: 'Ⅲ', name: '일차부등식', game: '부등호 게이트 러너', key: 'arcade.g2.3.ineq-gate.save', href: './unit3-ineq/', accent: '#ffd23f', soft: '#fffbe6' },
    4: { num: 'Ⅳ', name: '연립일차방정식', game: '가감법 해독 관제소', key: 'arcade.g2.4.system-solver.save', href: './unit4-system/', accent: '#4ecb71', soft: '#eefaf1' },
    5: { num: 'Ⅴ', name: '일차함수', game: '기울기 레이저 조준', key: 'arcade.g2.5.func-radar.save', href: './unit5-func/', accent: '#5ac8dd', soft: '#eefbfe' },
    6: { num: 'Ⅵ', name: '삼각형과 사각형의 성질', game: '기하 성질 쉘터 · 작도 공방', key: 'arcade.g2.6.geom-shelter.save', href: './unit6-geom/', accent: '#33d1bb', soft: '#eefbf8' },
    7: { num: 'Ⅶ', name: '도형의 닮음과 피타고라스', game: '닮음 스케일 · 직각 브리지', key: 'arcade.g2.7.sim-bridge.save', href: './unit7-sim/', accent: '#4dabf7', soft: '#eaf5ff' },
    8: { num: 'Ⅷ', name: '경우의 수와 확률', game: '사건 분기 터널 · 확률 팩트체크', key: 'arcade.g2.8.prob-tunnel.save', href: './unit8-prob/', accent: '#a58cf5', soft: '#f4f1ff' }
  };
  var ORDER = [1, 2, 3, 4, 5, 6, 7, 8];

  /* ------------------------------------------------------------------ util */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) { v = parseInt(v, 10); return isFinite(v) && v > 0 ? v : 0; }
  function obj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function pct(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    return Math.round(n <= 1 ? n * 100 : n);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function readSave(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }

  /* ---------------------------------------------------------------- 상태 */
  /* 2학년 공통 저장값:
     { version, stage(0-based · 다음에 할 스테이지), cleared, plays,
       best:{score,grade,accuracy}, ta:{score,grade,accuracy,solved},
       endless:{}, challenge:{}, stageBest:{}, misses:{}, updatedAt } */
  function state(n, raw) {
    var out = {
      unit: n, stars: 0, played: false, cleared: false, progress: '시작 전',
      next: 1, best: {}, ta: {}, en: {}, taScore: 0, enScore: 0, save: null
    };
    if (!raw) return out;
    var b = obj(raw.best), ta = obj(raw.ta || raw.timeattack), en = obj(raw.endless);
    var stage = Math.max(0, Math.min(STAGES, parseInt(raw.stage, 10) || 0));
    var cleared = !!raw.cleared;
    var played = cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;

    out.save = raw; out.best = b; out.ta = ta; out.en = en;
    out.played = played; out.cleared = cleared;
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

  /* ------------------------------------------------------------- 화면 갱신 */
  function paint() {
    var st = readStates();
    var total = 0;
    ORDER.forEach(function (n) { total += st[n].stars; });

    var totalEl = $('#star-total');
    if (totalEl) totalEl.textContent = String(total);

    /* 히어로 진도 막대 */
    var fill = $('#progress-fill');
    if (fill) fill.style.width = Math.round((total / (ORDER.length * 3)) * 100) + '%';

    /* 다음에 갈 부스 */
    var nextUnit = 0;
    for (var i = 0; i < ORDER.length; i++) {
      var k = ORDER[i];
      if (st[k].stars < 3) { nextUnit = k; break; }
    }

    var line = $('#progress-line');
    if (line) {
      if (total === 0) line.textContent = '아직 기록이 없어요 · Ⅰ단원부터 출발!';
      else if (!nextUnit) line.textContent = '별 ' + total + '개 · 여덟 부스 모두 클리어!';
      else {
        var s = st[nextUnit];
        line.textContent = '별 ' + total + '개 · 다음은 ' + META[nextUnit].num + '단원 ' +
          (s.played ? s.next + '스테이지' : '첫 판');
      }
    }

    var resume = $('#btn-resume');
    var resumeLabel = $('#resume-label');
    if (resume && resumeLabel) {
      if (!nextUnit) {
        resume.href = './unit1-decimal/';
        resumeLabel.textContent = '다시 Ⅰ단원';
      } else {
        resume.href = META[nextUnit].href;
        resumeLabel.textContent = (st[nextUnit].played ? '이어서 ' : '') + META[nextUnit].num + '단원 입장';
      }
    }

    /* 카드 */
    ORDER.forEach(function (n) {
      var s = st[n];
      var card = $('[data-unit="' + n + '"]');

      $$('[data-stars="' + n + '"] i').forEach(function (it, i) { it.classList.toggle('on', i < s.stars); });

      var prog = $('[data-stage="' + n + '"]');
      if (prog) {
        prog.textContent = s.progress;
        prog.classList.toggle('done', s.cleared);
      }

      var best = $('[data-best="' + n + '"]');
      if (best) {
        var score = num(s.best.score);
        if (score) best.innerHTML = score + '<em>점</em>';
        else if (num(s.taScore)) best.innerHTML = s.taScore + '<em>점</em>';
        else best.textContent = '—';
      }

      var grade = $('[data-grade="' + n + '"]');
      if (grade) {
        var g = (s.best && s.best.grade) ? String(s.best.grade) : '';
        grade.textContent = (g && g !== '-') ? g : '';
        grade.setAttribute('aria-label', g && g !== '-' ? g + '등급' : '');
      }

      if (card) {
        var rec = $('[data-rec="' + n + '"]', card);
        if (rec) {
          if (num(s.taScore)) { rec.textContent = '최고 ' + s.taScore + '점'; rec.classList.remove('none'); }
          else { rec.textContent = '기록 없음'; rec.classList.add('none'); }
        }
      }
    });

    /* 사이드 기록 rows */
    $$('[data-row="1"],[data-row="2"],[data-row="3"],[data-row="4"],[data-row="5"],[data-row="6"],[data-row="7"],[data-row="8"]').forEach(function (row) {
      var n = num(row.getAttribute('data-row'));
      var s = st[n];
      $$('.st i', row).forEach(function (it, i) { it.classList.toggle('on', i < s.stars); });
      var v = $('.v', row);
      if (!v) return;
      var score = num(s.best.score);
      if (score) { v.innerHTML = score + '<em>점</em>'; v.classList.remove('none'); }
      else if (s.played) { v.textContent = s.progress; v.classList.remove('none'); }
      else { v.textContent = '—'; v.classList.add('none'); }
    });

    return st;
  }

  /* --------------------------------------------------------------- 기록 모달 */
  function cell(label, value, unitTxt, wide) {
    return '<div' + (wide ? ' class="wide"' : '') + '><span>' + label + '</span><b>' + value +
      (unitTxt ? '<em>' + unitTxt + '</em>' : '') + '</b></div>';
  }

  function recCard(n, s) {
    var m = META[n];
    var head = '<header><span class="u-no">' + m.num + '단원</span><b>' + m.game + '</b><span>' + m.name + '</span></header>';
    if (!s.played) {
      return '<div class="rec-unit" style="--accent:' + m.accent + ';--accent-soft:' + m.soft + '">' + head +
        '<p class="rec-empty">아직 기록이 없어요 — 「입장」을 눌러 첫 판을 시작해 보세요.</p></div>';
    }
    var b = s.best, acc = pct(b.accuracy);
    var rows = '';
    rows += cell('최고 점수', num(b.score) || '—', num(b.score) ? '점' : '');
    rows += cell('등급', (b.grade && b.grade !== '-') ? b.grade : '—');
    rows += cell('정확도', acc || '—', acc ? '%' : '');
    rows += cell('진행', s.progress);
    rows += cell('60초 타임어택', num(s.taScore) || '—', num(s.taScore) ? '점' : '');
    rows += cell('무한 모드', num(s.enScore) || '—', num(s.enScore) ? '점' : '');
    rows += cell('마지막 플레이', fmtDate(s.save && s.save.updatedAt), '', true);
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

  /* ------------------------------------------------- 게임 폴더 준비 상태 확인
     병렬로 단원이 올라오는 중이라, 아직 없는 단원은 "준비 중"으로 바꾼다.
     네트워크·file:// 로 확인이 안 되면 그냥 플레이 가능한 상태로 둔다(실패 시 열림). */
  var SOON = {};
  function checkReady() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    var base = location.href.replace(/[?#].*$/, '');
    ORDER.forEach(function (n, i) {
      var card = $('[data-unit="' + n + '"]');
      if (!card) return;
      var url = new URL(META[n].href + 'index.html', base).href;
      setTimeout(function () {
        fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (res) {
          /* 404/410 만 "준비 중" — 그 외 응답(405 등)이나 실패는 열어 둔다 */
          if (res.status === 404 || res.status === 410) markSoon(n, card);
        }).catch(function () { /* 확인 실패 — 열린 상태 유지 */ });
      }, i * 60);
    });
  }

  function markSoon(n, card) {
    SOON[n] = true;
    card.classList.add('soon');
    var badge = $('.badge', card);
    if (badge) { badge.classList.remove('live'); badge.classList.add('soon'); badge.textContent = '준비 중'; }
    $$('.acts a', card).forEach(function (a) {
      a.setAttribute('data-soon-href', a.getAttribute('href'));
      a.removeAttribute('href');
      a.setAttribute('aria-disabled', 'true');
      a.setAttribute('tabindex', '-1');
    });
    var row = $('[data-row="' + n + '"]');
    if (row) row.classList.add('soon');

    /* 이어서 입장 버튼이 준비 중인 부스를 가리키게 되면, 열린 부스로 돌린다 */
    var resume = $('#btn-resume'), label = $('#resume-label');
    if (resume && label && (resume.getAttribute('href') || '').indexOf(META[n].href) === 0) {
      var alt = 0;
      for (var i = 0; i < ORDER.length; i++) { if (!SOON[ORDER[i]]) { alt = ORDER[i]; break; } }
      if (alt) {
        resume.setAttribute('href', META[alt].href);
        label.textContent = META[alt].num + '단원 입장';
      } else {
        resume.setAttribute('href', '#booths');
        label.textContent = '준비 중이에요';
      }
    }
  }

  document.addEventListener('click', function (e) {
    var soon = e.target.closest ? e.target.closest('[data-soon-href]') : null;
    if (soon) {
      e.preventDefault();
      var card = soon.closest('[data-unit]');
      var n = card ? card.getAttribute('data-unit') : '';
      toast(META[n] ? META[n].num + '단원 ' + META[n].name + ' — 곧 열릴 예정이에요!' : '곧 열릴 예정이에요!');
    }
  });

  /* ------------------------------------------------------------------ 모달 */
  var dlg = $('#records');
  var openBtns = $$('[data-open-records]');
  openBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      renderRecords();
      if (dlg && typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
      else if (dlg) dlg.setAttribute('open', '');
    });
  });
  var closeBtn = $('#btn-close-records');
  if (closeBtn && dlg) {
    closeBtn.addEventListener('click', function () {
      if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    });
  }
  if (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside && typeof dlg.close === 'function') dlg.close();
    });
  }

  /* 게임에서 돌아왔을 때(뒤로 가기 · bfcache) 기록을 다시 읽는다 */
  window.addEventListener('pageshow', paint);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });

  var st0 = paint();
  var anyPlayed = ORDER.some(function (n) { return st0[n].played; });
  if (anyPlayed) {
    $$('.hero-tag b').forEach(function (b) { b.textContent = '내 기록 불러옴'; });
  }
  checkReady();
})();
