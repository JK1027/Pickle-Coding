/* ==========================================================================
   중1 수학 아케이드 — 어드벤처 파크 허브 스크립트
   · localStorage 의 실제 게임 저장값(arcade.{단원}.{게임id}.save)만 읽어
     진도 별 · 최고 기록 · 내 기록 모달을 채운다. (서버 전송 없음)
   ========================================================================== */
(function () {
  'use strict';

  var META = {
    1: { name: '소인수분해', short: '소인수분해', game: '소수 칼날 · 슬라이스', key: 'arcade.1.prime-merge.save', stages: 5, href: './unit1-prime/', accent: '#ff6b6b', soft: '#fff0ef' },
    2: { name: '정수와 유리수', game: '외계인 침공 · 부호 게이트', key: 'arcade.2.sign-survival.save', stages: 5, href: './unit2-sign/', accent: '#ff9f43', soft: '#fff4e6' },
    3: { name: '문자와 식', short: '문자와 식', game: '수식 레시피 · 컨베이어 공방', key: 'arcade.3.expr-workshop.save', stages: 5, href: './unit3-expr/', accent: '#ffd23f', soft: '#fffbe6' },
    4: { name: '좌표평면과 그래프', short: '좌표평면', game: '좌표 레이더 · 드론 관제', key: 'arcade.4.coord-radar.save', stages: 5, href: './unit4-coord/', accent: '#4ecb71', soft: '#eefaf1' },
    5: { name: '기본 도형과 작도', short: '기본 도형', game: '레이저 작도 · 크리스탈 기하 공방', key: 'arcade.5.laser-atelier.save', stages: 5, href: './unit5-figure/', accent: '#5ac8dd', soft: '#eefbfe' },
    6: { name: '평면도형의 성질', short: '평면도형', game: '평면도형 쉘터 · 타일 공방', key: 'arcade.6.shelter-craft.save', stages: 5, href: './unit6-plane/', accent: '#33d1bb', soft: '#eefbf8' },
    7: { name: '입체도형', game: '입체 공방 러시', key: 'arcade.7.solid-slice.save', stages: 6, href: './unit7-solid/', accent: '#4dabf7', soft: '#eaf5ff' },
    8: { name: '자료의 정리와 해석', short: '자료와 해석', game: '데이터 팩트체크 · 통계 관제소', key: 'arcade.8.data-audit.save', stages: 5, href: './unit8-data/', accent: '#a58cf5', soft: '#f4f1ff' }
  };
  var PLAYABLE = [1, 2, 3, 4, 5, 6, 7, 8];

  /* ------------------------------------------------------------------ util */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) { v = parseInt(v, 10); return isFinite(v) && v > 0 ? v : 0; }
  function obj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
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

  /* 받침 유무에 따라 조사를 고른다 (예: 소인수분해는 / 문자와 식은) */
  function josa(word, withJong, withoutJong) {
    var s = String(word || '');
    if (!s) return withoutJong;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return withoutJong;
    return ((c - 0xAC00) % 28) ? withJong : withoutJong;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------------------------------------------------------------- 상태 */
  /* 1단원 저장값: { stage(0-based 최고 도달), cleared, best{score,grade,accuracy}, timeattack{score}, endless{score}, updatedAt } */
  function state1(s) {
    var out = { unit: 1, stars: 0, played: false, progress: '시작 전', best: {}, ta: 0, en: 0, taScore: 0, enScore: 0, save: null };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var played = !!s.cleared || num(s.stage) > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (num(s.stage) >= 3 ? 2 : (played ? 1 : 0));   /* 다른 21개 게임과 같은 기준 — 세 번째 스테이지부터 별 2개 */
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[1].stages, num(s.stage) + 1) + '/' + META[1].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[1].stages, num(s.stage) + 1);
    return out;
  }

  /* 2단원 저장값: { stage(0-based 최고 도달), cleared, best{score,grade,accuracy}, timeattack{...}, endless{...}, updatedAt } */
  function state2(s) {
    var out = { unit: 2, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var played = !!s.cleared || num(s.stage) > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.stars = s.cleared ? 3 : (num(s.stage) >= 3 ? 2 : (played ? 1 : 0));   /* 다른 21개 게임과 같은 기준 — 세 번째 스테이지부터 별 2개 */
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[2].stages, num(s.stage) + 1) + '/' + META[2].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[2].stages, num(s.stage) + 1);
    out.taScore = num(ta.score); out.enScore = num(en.score);
    return out;
  }

  /* 3단원 저장값: { stage(다음 스테이지), cleared, best{score,grade,accuracy}, timeattack{...}, endless{...}, misses, updatedAt } */
  function state3(s) {
    var out = { unit: 3, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null, taScore: 0, enScore: 0 };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var stage = num(s.stage);
    var played = !!s.cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[3].stages, Math.max(1, stage + 1)) + '/' + META[3].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[3].stages, Math.max(1, stage + 1));
    return out;
  }

  /* 5단원 저장값: { stage(0-based 다음 스테이지), cleared, best{score,grade,accuracy}, timeattack{...}, endless{...}, misses, updatedAt } */
  function state5(s) {
    var out = { unit: 5, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null, taScore: 0, enScore: 0 };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var stage = num(s.stage);
    var played = !!s.cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[5].stages, Math.max(1, stage + 1)) + '/' + META[5].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[5].stages, Math.max(1, stage + 1));
    return out;
  }

  /* 6단원 저장값: { stage(0-based 다음 스테이지), cleared, best{score,grade,accuracy}, timeattack{score,grade,accuracy}, endless{score}, misses, updatedAt } */
  function state6(s) {
    var out = { unit: 6, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null, taScore: 0, enScore: 0 };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var stage = num(s.stage);
    var played = !!s.cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[6].stages, Math.max(1, stage + 1)) + '/' + META[6].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[6].stages, Math.max(1, stage + 1));
    return out;
  }

  /* 7단원 저장값: { stage(1-based 이어하기 지점, 클리어 후 7), best{score,grade,accuracy,endless,ta}, updatedAt } */
  function state7(s) {
    var out = { unit: 7, stars: 0, played: false, progress: '시작 전', best: {}, ta: 0, en: 0, save: null };
    if (!s) return out;
    var b = obj(s.best);
    var stage = num(s.stage);
    var played = stage > 1 || (num(b.score) + num(b.ta) + num(b.endless)) > 0;
    var cleared = stage > META[7].stages;
    out.save = s; out.best = b; out.ta = num(b.ta); out.en = num(b.endless); out.played = played;
    out.taScore = num(b.ta); out.enScore = num(b.endless);
    out.stars = cleared ? 3 : (stage >= 4 ? 2 : (played ? 1 : 0));
    out.progress = cleared ? '클리어' : (played ? Math.min(META[7].stages, Math.max(1, stage)) + '/' + META[7].stages : '시작 전');
    out.next = cleared ? 0 : Math.min(META[7].stages, Math.max(1, stage));
    return out;
  }

  /* 4단원 저장값: { stage(0-based 다음 스테이지), cleared, best{score,grade,accuracy}, timeattack{...}, endless{...}, misses, updatedAt } */
  function state4(s) {
    var out = { unit: 4, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null, taScore: 0, enScore: 0 };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var stage = num(s.stage);
    var played = !!s.cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[4].stages, Math.max(1, stage + 1)) + '/' + META[4].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[4].stages, Math.max(1, stage + 1));
    return out;
  }

  /* 8단원 저장값: { stage(0-based 다음 스테이지), cleared, best{score,grade,accuracy}, timeattack{score,grade}, endless{score}, misses, updatedAt } */
  function state8(s) {
    var out = { unit: 8, stars: 0, played: false, progress: '시작 전', best: {}, ta: {}, en: {}, save: null, taScore: 0, enScore: 0 };
    if (!s) return out;
    var b = obj(s.best), ta = obj(s.timeattack), en = obj(s.endless);
    var stage = num(s.stage);
    var played = !!s.cleared || stage > 0 || num(b.score) > 0 || num(ta.score) > 0 || num(en.score) > 0;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = num(ta.score); out.enScore = num(en.score);
    out.stars = s.cleared ? 3 : (stage >= 3 ? 2 : (played ? 1 : 0));
    out.progress = s.cleared ? '클리어' : (played ? Math.min(META[8].stages, Math.max(1, stage + 1)) + '/' + META[8].stages : '시작 전');
    out.next = s.cleared ? 0 : Math.min(META[8].stages, Math.max(1, stage + 1));
    return out;
  }

  function readStates() {
    return {
      1: state1(readSave(META[1].key)),
      2: state2(readSave(META[2].key)),
      3: state3(readSave(META[3].key)),
      4: state4(readSave(META[4].key)),
      5: state5(readSave(META[5].key)),
      6: state6(readSave(META[6].key)),
      7: state7(readSave(META[7].key)),
      8: state8(readSave(META[8].key))
    };
  }

  /* --------------------------------------------------------------- 화면 갱신 */
  function paint() {
    var st = readStates();
    var total = 0;
    PLAYABLE.forEach(function (n) { total += st[n] ? st[n].stars : 0; });

    var totalEl = $('#star-total');
    if (totalEl) totalEl.textContent = String(total);

    $$('[data-chip]').forEach(function (li) {
      var n = num(li.getAttribute('data-chip'));
      var stars = st[n] ? st[n].stars : 0;
      li.classList.toggle('on', stars > 0);
      $$('.s i', li).forEach(function (it, i) { it.classList.toggle('on', i < stars); });
      var label = 'UNIT ' + n + ' ' + (META[n] ? META[n].name : '') + (PLAYABLE.indexOf(n) < 0 ? ' · 준비 중' : ' · 별 ' + stars + '개');
      li.setAttribute('aria-label', label);
    });

    var line = $('#progress-line');
    if (line) {
      if (total === 0) {
        line.textContent = '아직 기록이 없어요 · UNIT 1부터 출발!';
      } else {
        var next = '';
        for (var i = 0; i < PLAYABLE.length; i++) {
          var n = PLAYABLE[i], s = st[n];
          if (s.stars < 3) { next = 'UNIT ' + n + ' ' + (s.stars === 0 ? '첫 판' : s.next + '스테이지') + ' 도전!'; break; }
        }
        line.textContent = '별 ' + total + '개 획득 · ' + (next || '모든 단원 클리어!');
      }
    }

    $$('[data-rec]').forEach(function (el) {
      var n = num(el.getAttribute('data-rec'));
      var v = st[n] ? num(st[n].taScore) : 0;
      if (v > 0) { el.textContent = '최고 ' + v + '점'; el.classList.remove('none'); }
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
    var acc = pct(b.accuracy);
    var rows = '';
    rows += cell('최고 점수', num(b.score) ? num(b.score) : '—', num(b.score) ? '점' : '');
    rows += cell('등급', (b.grade && b.grade !== '-') ? esc(b.grade) : '—');
    rows += cell('정확도', acc ? acc : '—', acc ? '%' : '');
    rows += cell('진행', st.progress);
    rows += cell('60초 타임어택', num(st.taScore) || '—', num(st.taScore) ? '점' : '');
    rows += cell('무한 모드', num(st.enScore) || '—', num(st.enScore) ? '점' : '');
    rows += cell('마지막 플레이', fmtDate(st.save && st.save.updatedAt), '', true);
    return '<div class="rec-unit" style="--accent:' + m.accent + ';--accent-soft:' + m.soft + '">' + head +
      '<div class="rec-grid">' + rows + '</div></div>';
  }

  function renderRecords() {
    var body = $('#records-body');
    if (!body) return;
    var st = readStates();
    body.innerHTML = PLAYABLE.map(function (n) { return recCard(n, st[n]); }).join('');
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
    var soon = e.target.closest ? e.target.closest('[data-soon]') : null;
    if (soon) {
      var n = soon.getAttribute('data-soon');
      var nm = META[n] ? 'UNIT ' + n + ' ' + META[n].name : '이 단원';
      toast(nm + josa(nm, '은', '는') + ' 곧 열릴 예정이에요!');
      var d = soon.closest('details');
      if (d) d.open = false;
      return;
    }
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
