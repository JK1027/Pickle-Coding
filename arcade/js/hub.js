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
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  var SCORE_CAP = 9999999;   /* 손상 저장값 상한 — 정상 기록(수만 점)은 닿지 않는 선 */
  /* 숫자로 읽히는 값만 수로 보고 [1..SCORE_CAP] 범위로 자른다.
     '9e99'·1e15 같은 과학적 표기·상한 초과 손상값은 상한으로, 'abc'·true·배열·객체는 0(없음)으로 */
  function num(v) {
    var n = NaN;
    if (typeof v === 'number') n = v;
    else if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    n = Math.floor(n);
    return n > SCORE_CAP ? SCORE_CAP : n;
  }
  function obj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function isGrade(g) { return g === 'S' || g === 'A' || g === 'B' || g === 'C'; }
  /* 저장값에서 온 문자열(등급·오개념 등)을 innerHTML에 넣기 전에 이스케이프한다 */
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* 정확도는 게임이 0~1 소수로 저장한다 → % 로 표시. 0~100을 넘는 손상값은 100으로 */
  function pct(v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    n = Math.round(n <= 1 ? n * 100 : n);
    return n > 100 ? 100 : n;
  }

  /* 타임어택·무한 기록 한 칸 — 단원마다 저장 모양이 달라도 같은 기준으로 읽는다.
     · 1·2·4~6·8단원: timeattack{score,grade,accuracy} · 3단원: timeattack / ta 두 이름 모두 가능
     · 7단원: best.ta·best.endless 숫자 + best.taPlayed·best.endlessPlayed
     played = 한 판을 끝냈는지. R9: 0점으로 끝난 첫 완주도 기록이라 played가 true다 */
  function recOf(v, flag) {
    var out = { score: 0, played: false, hasAcc: false, acc: 0 };
    if (typeof v === 'number' || typeof v === 'string') {
      out.score = num(v);
      out.played = out.score > 0 || !!flag;
      return out;
    }
    if (!v || typeof v !== 'object' || Array.isArray(v)) { out.played = !!flag; return out; }
    out.score = num(v.score);
    if (own(v, 'accuracy')) {
      var a = Number(v.accuracy);
      if (isFinite(a) && a >= 0) { out.hasAcc = true; out.acc = Math.min(1, a); }
    }
    var gradeOk = typeof v.grade === 'string' && isGrade(v.grade);
    var extra = num(v.waves) + num(v.wave) + num(v.served) + num(v.survive) + num(v.rounds) +
      num(v.combo) + num(v.solved) + num(v.correct) + num(v.gates) + num(v.stage);
    /* 0점 객체라도 실제로 한 판 끝낸 기록일 때만 기록으로 친다 —
       한 번도 안 한 모드의 기본값 {score:0, grade:'', accuracy:0}까지 '0점' 기록으로 보이면 안 된다.
       played·taPlayed·endlessPlayed 표시, 또는 점수 말의 기록 요소(등급·정답률>0·웨이브·통과 수)로 가린다 */
    out.played = out.score > 0 || !!flag || v.played === true || v.taPlayed === true || v.endlessPlayed === true ||
      (own(v, 'score') && (gradeOk || out.acc > 0 || extra > 0));
    return out;
  }
  /* 저장값에서 모드 기록 칸을 고른다 — 단원마다 키 이름이 timeattack/ta · endless/en 로 갈린다.
     둘 다 있으면 점수가 크거나, 한 판 한 기록(played)인 쪽을 고른다 */
  function slotOf(s, kind) {
    var keys = kind === 'ta' ? ['timeattack', 'ta'] : ['endless', 'en'];
    var best = null, bestRec = null;
    for (var i = 0; i < keys.length; i++) {
      if (!own(s, keys[i])) continue;
      var v = s[keys[i]];
      if (v === null || v === undefined) continue;
      if (typeof v === 'object' && !Array.isArray(v) || typeof v === 'number' || typeof v === 'string') {
        var r = recOf(v);
        if (bestRec === null || r.score > bestRec.score || (r.score === bestRec.score && r.played && !bestRec.played)) {
          best = v; bestRec = r;
        }
      }
    }
    return best;
  }
  /* 저장값 하나에서 두 모드 기록을 읽는다 — 최상위 taPlayed·endlessPlayed 표시도 함께 본다 */
  function modesOf(s) {
    return {
      ta: recOf(slotOf(s, 'ta'), own(s, 'taPlayed') && s.taPlayed === true),
      en: recOf(slotOf(s, 'en'), own(s, 'endlessPlayed') && s.endlessPlayed === true)
    };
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
    if (!iso || typeof iso !== 'string') return '—';   /* 숫자·객체 손상값은 날짜가 아니다 */
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------------------------------------------------------------- 상태 */
  /* 단원 저장값을 허브 표시용으로 읽는다. 단원마다 진행도(stage)의 뜻만 다르다.
     · reach(1·2단원): stage = 0-based 최고 도달 — 다음에 할 자리(stage+1)
     · next(3~6·8단원): stage = 0-based 다음 스테이지 — 시작 전 0, 진행도는 최소 1/5
     · one(7단원): stage = 1-based 이어하기 지점 — 클리어 후 stages+1
     타임어택·무한 기록은 0점으로 끝난 한 판도 기록이다(taPlayed·endlessPlayed·played). */
  function makeState(n, s, kind) {
    var m = META[n], out = {
      unit: n, stars: 0, played: false, cleared: false, progress: '시작 전', next: 1, best: {}, ta: {}, en: {},
      taScore: 0, enScore: 0, taPlayed: false, enPlayed: false, taAcc: null, enAcc: null, save: null
    };
    if (!s) return out;
    var b = obj(s.best);
    var stage = num(s.stage);
    var ta, en, basePlayed;
    if (kind === 'one') {
      /* 7단원은 타임어택·무한 기록이 best 안의 숫자(ta·endless) + played 표시(taPlayed·endlessPlayed) */
      ta = recOf(own(b, 'ta') ? b.ta : null, own(b, 'taPlayed') && b.taPlayed === true);
      en = recOf(own(b, 'endless') ? b.endless : null, own(b, 'endlessPlayed') && b.endlessPlayed === true);
      out.cleared = stage > m.stages;
      basePlayed = stage > 1 || num(b.score) > 0;
    } else {
      var md = modesOf(s);   /* timeattack/ta·endless/en 이름이 달라도 둘 다 읽는다 */
      ta = md.ta; en = md.en;
      out.cleared = s.cleared === true;   /* 손상된 문자열·숫자 truthy는 완주로 치지 않는다 */
      basePlayed = stage > 0 || num(b.score) > 0;
    }
    var played = out.cleared || basePlayed || ta.played || en.played;
    out.save = s; out.best = b; out.ta = ta; out.en = en; out.played = played;
    out.taScore = ta.score; out.enScore = en.score;
    out.taPlayed = ta.played; out.enPlayed = en.played;
    out.taAcc = ta.hasAcc ? ta.acc : null; out.enAcc = en.hasAcc ? en.acc : null;
    out.stars = out.cleared ? 3 : (stage >= (kind === 'one' ? 4 : 3) ? 2 : (played ? 1 : 0));   /* 다른 21개 게임과 같은 기준 — 세 번째 스테이지부터 별 2개 */
    if (kind === 'one') {
      out.progress = out.cleared ? '클리어' : (played ? Math.min(m.stages, Math.max(1, stage)) + '/' + m.stages : '시작 전');
      out.next = out.cleared ? 0 : Math.min(m.stages, Math.max(1, stage));
    } else {
      var nxt = Math.min(m.stages, kind === 'reach' ? stage + 1 : Math.max(1, stage + 1));
      out.progress = out.cleared ? '클리어' : (played ? nxt + '/' + m.stages : '시작 전');
      out.next = out.cleared ? 0 : nxt;
    }
    return out;
  }
  /* 1·2단원 저장값: { stage(0-based 최고 도달), cleared, best{score,grade,accuracy}, timeattack{...}, endless{...}, updatedAt } */
  function state1(s) { return makeState(1, s, 'reach'); }
  function state2(s) { return makeState(2, s, 'reach'); }
  /* 3·4·5·6·8단원 저장값: { stage(0-based 다음 스테이지), cleared, best{...}, timeattack{...}, endless{...}, misses, updatedAt } */
  function state3(s) { return makeState(3, s, 'next'); }
  function state4(s) { return makeState(4, s, 'next'); }
  function state5(s) { return makeState(5, s, 'next'); }
  function state6(s) { return makeState(6, s, 'next'); }
  /* 7단원 저장값: { stage(1-based 이어하기 지점, 클리어 후 7), best{score,grade,accuracy,endless,ta,taPlayed,endlessPlayed}, updatedAt } */
  function state7(s) { return makeState(7, s, 'one'); }
  function state8(s) { return makeState(8, s, 'next'); }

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
      var s = st[n];
      var v = s ? num(s.taScore) : 0;
      /* R9: 0점으로 끝난 타임어택도 기록이다 — '기록 없음'이 아니라 '최고 0점' */
      if (v > 0 || (s && s.taPlayed)) { el.textContent = '최고 ' + v + '점'; el.classList.remove('none'); }
      else { el.textContent = '기록 없음'; el.classList.add('none'); }
    });

    $$('[data-best]').forEach(function (el) {
      var n = num(el.getAttribute('data-best'));
      var s = st[n];
      var score = s ? num(s.best.score) : 0;
      var grade = (s && s.best && isGrade(s.best.grade)) ? String(s.best.grade) : '';   /* 손상된 등급 문자열은 배지로 안 보인다 */
      if (score > 0) {
        el.innerHTML = score + '<em>점</em>' + (grade ? ' <em>' + esc(grade) + '</em>' : '');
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
    /* 정확도 — 수업 최고가 있으면 그 값, 없으면 타임어택·무한 기록의 정확도.
       기록이 있으면 0%도 '0%'로 보존하고 기록이 없을 때만 — */
    var accVal = null;
    if (hasBest && own(b, 'accuracy')) accVal = pct(b.accuracy);
    else if (st.taPlayed && st.taAcc !== null) accVal = pct(st.taAcc);
    else if (st.enPlayed && st.enAcc !== null) accVal = pct(st.enAcc);
    var taShown = num(st.taScore) > 0 || st.taPlayed;   /* 0점 기록도 값이 있다 */
    var enShown = num(st.enScore) > 0 || st.enPlayed;
    var rows = '';
    rows += cell('최고 점수', hasBest ? num(b.score) : '—', hasBest ? '점' : '');
    rows += cell('등급', hasBest && isGrade(b.grade) ? esc(b.grade) : '—');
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
