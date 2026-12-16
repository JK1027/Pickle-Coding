/* ==========================================================================
   중3 수학 아케이드 — 「3학년 파크」 허브 스크립트 (arcade/g3/index.html)
   · 각 단원 게임이 저장한 localStorage 값(arcade.g3.{단원}.{게임id}.save)만 읽어
     파크 지도 핀 · 부스 카드 · 60초 타임어택 카드 · 퀵 내비 · 기록 모달을 채운다.
     (서버 전송 없음)
   ========================================================================== */
(function () {
  'use strict';

  var STAGES = 5;

  var META = {
    1: { num: 'Ⅰ', name: '실수와 그 계산', game: '근호 채굴장 · √ 컨베이어', key: 'arcade.g3.1.radical-mine.save', href: './unit1-real/', accent: '#ff6b6b', soft: '#fff1f0' },
    2: { num: 'Ⅱ', name: '다항식의 곱셈과 인수분해', game: '전개 크러셔 · 인수분해 머지', key: 'arcade.g3.2.factor-merge.save', href: './unit2-factor/', accent: '#ff9f43', soft: '#fff4e6' },
    3: { num: 'Ⅲ', name: '이차방정식', game: '근의 게이트 러너 · 판별 신호등', key: 'arcade.g3.3.quad-gate.save', href: './unit3-quadeq/', accent: '#ffd23f', soft: '#fffbe6' },
    4: { num: 'Ⅳ', name: '이차함수', game: '포물선 레이저 조준 · 이동 콘솔', key: 'arcade.g3.4.quadfunc.save', href: './unit4-quadfunc/', accent: '#4ecb71', soft: '#eefaf1' },
    5: { num: 'Ⅴ', name: '삼각비', game: '삼각비 사격 · 측량 드론', key: 'arcade.g3.5.trig-drone.save', href: './unit5-trig/', accent: '#5ac8dd', soft: '#eefbfe' },
    6: { num: 'Ⅵ', name: '원의 성질', game: '원의 성질 레이저 공방', key: 'arcade.g3.6.circle-laser.save', href: './unit6-circle/', accent: '#4dabf7', soft: '#eaf5ff' },
    7: { num: 'Ⅶ', name: '통계', game: '통계 관제소 Ⅲ · 상자그림 팩트체크', key: 'arcade.g3.7.stat-control.save', href: './unit7-stat/', accent: '#a58cf5', soft: '#f4f1ff' }
  };
  var ORDER = [1, 2, 3, 4, 5, 6, 7];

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
  /* 3학년 공통 저장값:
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

  function starsText(stars) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < stars ? '★' : '☆';
    return s;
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
      else if (!nextUnit) line.textContent = '별 ' + total + '개 · 일곱 부스 모두 클리어!';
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
        resume.href = './unit1-real/';
        resumeLabel.textContent = '다시 Ⅰ단원';
      } else {
        resume.href = META[nextUnit].href;
        resumeLabel.textContent = (st[nextUnit].played ? '이어서 ' : '') + META[nextUnit].num + '단원 입장';
      }
    }

    /* 파크 지도 핀 */
    ORDER.forEach(function (n) {
      var s = st[n];
      var pin = $('[data-pin="' + n + '"]');
      if (!pin) return;
      pin.classList.toggle('cleared', s.cleared);
      pin.classList.toggle('played', s.played);
      pin.classList.toggle('next', nextUnit > 0 && n === nextUnit);
      var stateTxt = s.cleared ? '클리어 · 별 3개'
        : s.played ? (s.progress + ' 진행 · 별 ' + s.stars + '개')
        : '시작 전';
      var lbl = $('[data-pin-state="' + n + '"]', pin);
      if (lbl) {
        lbl.textContent = s.cleared ? '클리어' : (s.played ? s.progress + ' · ' + starsText(s.stars) : '시작 전');
        lbl.classList.toggle('ok', s.cleared);
      }
      pin.setAttribute('aria-label',
        META[n].num + '단원 ' + META[n].name + ' — ' + META[n].game + ', ' + stateTxt + ', 입장');
    });

    /* 퀵 내비 — 클리어 표시 */
    ORDER.forEach(function (n) {
      var chip = $('[data-qn="' + n + '"]');
      if (chip) chip.classList.toggle('ok', st[n].cleared);
    });

    /* 부스 카드 */
    ORDER.forEach(function (n) {
      var s = st[n];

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
    });

    /* 60초 타임어택 카드 */
    ORDER.forEach(function (n) {
      var rec = $('#timeattack [data-rec="' + n + '"]');
      if (!rec) return;
      if (num(st[n].taScore)) {
        rec.textContent = '최고 ' + st[n].taScore + '점';
        rec.classList.remove('none');
      } else {
        rec.textContent = '기록 없음';
        rec.classList.add('none');
      }
    });

    /* 사이드 기록 rows */
    $$('.dock-row').forEach(function (row) {
      var n = num(row.getAttribute('data-row'));
      var s = st[n];
      if (!s) return;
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

  /* ------------------------------------------- 아직 개장 전인 부스(Ⅶ) 안내
     · Ⅶ단원 게임이 배포되기 전에는 그 링크가 404가 되므로, 누른 순간 한 번만
       주소를 확인해 열려 있으면 그대로 이동하고, 아직이면 안내 문구를 띄운다.
       (게임이 배포되면 코드를 고치지 않아도 자동으로 열린다) */
  var note = null;
  var noteTimer = 0;
  function showNote(msg) {
    if (!note) {
      note = document.createElement('p');
      note.className = 'hub-note';
      note.setAttribute('role', 'status');
      document.body.appendChild(note);
    }
    note.textContent = msg;
    note.classList.add('on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { note.classList.remove('on'); }, 3600);
  }
  $$('[data-pending]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (a.getAttribute('data-ready') === '1') return;
      var href = a.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      if (a.getAttribute('data-checking') === '1') return;
      a.setAttribute('data-checking', '1');
      fetch(href, { method: 'GET', cache: 'no-store' }).then(function (r) {
        if (r.ok) { a.setAttribute('data-ready', '1'); window.location.href = href; }
        else { showNote(META[7].num + '단원 ' + META[7].name + ' 부스는 지금 막 개장 준비 중이에요 · 잠시 뒤 다시 눌러 주세요.'); }
      }).catch(function () {
        showNote(META[7].num + '단원 ' + META[7].name + ' 부스는 지금 막 개장 준비 중이에요 · 잠시 뒤 다시 눌러 주세요.');
      }).then(function () { a.removeAttribute('data-checking'); });
    });
  });

  /* 게임에서 돌아왔을 때(뒤로 가기 · bfcache) 기록을 다시 읽는다 */
  window.addEventListener('pageshow', paint);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) paint(); });

  var st0 = paint();
  var anyPlayed = ORDER.some(function (n) { return st0[n].played; });
  if (anyPlayed) {
    $$('.hero-tag b').forEach(function (b) { b.textContent = '내 기록 불러옴'; });
  }
})();
