/* arcade/js/report.js — 수업 마무리 리포트 공통 렌더러 (arcade-bible §2.4)
   모든 게임이 같은 모양·같은 항목으로 리포트를 낸다: 클리어 단계 · 정답률 · 상위 오개념 3개 · 한 줄 피드백 · 걸린 시간 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 리포트 본문용 — 전부 이스케이프한 뒤 허용 태그(<b>·<em>·<small>)만 되살린다.
     속성이 붙은 태그·다른 태그·스크립트는 글자 그대로 보일 뿐 실행되지 않는다. */
  function rich(s) {
    return esc(s).replace(/&lt;(\/?)(b|em|small)&gt;/g, '<$1$2>');
  }

  function pct(v) {
    /* NaN·문자열·undefined는 0으로 — 정답률 자리에 'NaN%'가 찍히지 않게 */
    var n = Number(v) || 0;
    return Math.round(Math.max(0, Math.min(1, n)) * 100);
  }

  function fmtTime(ms) {
    if (!ms || ms < 0) return '—';
    var s = Math.round(ms / 1000);
    var m = Math.floor(s / 60);
    s = s % 60;
    if (m <= 0) return s + '초';
    return m + '분 ' + (s < 10 ? '0' + s : s) + '초';
  }

  function barClass(v) {
    if (v < 0.55) return 'fill low';
    if (v < 0.8) return 'fill mid';
    return 'fill';
  }

  function mount(el, d) {
    d = d || {};
    var stages = d.stages || [];
    var misses = (d.misses || []).slice(0, 3);

    var extra = (d.extra || []).map(function (x) {
      return '<div class="rep-stat"><span>' + esc(x.label) + '</span><b>' + rich(x.value) + '</b></div>';
    }).join('');

    var bars = stages.map(function (st) {
      var r = st.total > 0 ? st.firstTry / st.total : 0;
      return '' +
        '<div class="rep-bar">' +
          '<span class="nm">' + esc(st.badge || '') + ' ' + esc(st.name || '') + '</span>' +
          '<span class="track"><span class="' + barClass(r) + '" style="width:' + pct(r) + '%"></span></span>' +
          '<span class="v">' + st.firstTry + '/' + st.total + '</span>' +
        '</div>';
    }).join('');

    var missHtml = misses.length ? misses.map(function (m) {
      return '' +
        '<div class="miss-card">' +
          '<span class="cnt">' + m.count + '회</span>' +
          '<b>' + esc(m.label) + '</b>' +
          '<p>' + esc(m.note || '') + '</p>' +
        '</div>';
    }).join('') : '<p class="rep-none">아직 걸린 함정이 없어요. 스테이지를 끝까지 밀면 여기에 오개념이 쌓입니다.</p>';

    var grade = d.grade || 'C';

    el.innerHTML = '' +
      '<div class="report">' +
        '<div class="rep-head">' +
          '<div class="grade-badge" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>' +
          '<div>' +
            '<h2>' + esc(d.title || '수업 마무리 리포트') + '</h2>' +
            '<p class="sub">' + esc(d.unitLabel || '수학 아케이드') + ' &nbsp;|&nbsp; ' + esc(d.modeLabel || '수업 모드') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="rep-grid">' +
          '<div class="rep-stat"><span>정답률</span><b>' + pct(d.accuracy) + '<em>%</em></b></div>' +
          '<div class="rep-stat"><span>클리어 단계</span><b style="font-size:15px">' + esc(d.clearedLabel || '—') + '</b></div>' +
          '<div class="rep-stat"><span>첫 시도 정답</span><b>' + (d.firstTry || 0) + '<em>/' + (d.totalRounds || 0) + '</em></b></div>' +
          '<div class="rep-stat"><span>걸린 시간</span><b style="font-size:16px">' + fmtTime(d.elapsedMs) + '</b></div>' +
          extra +
        '</div>' +
        '<section class="rep-sec">' +
          '<h3>스테이지별 첫 시도 정답</h3>' +
          '<div class="rep-bars">' + (bars || '<p class="rep-none">기록이 없습니다.</p>') + '</div>' +
        '</section>' +
        '<section class="rep-sec">' +
          '<h3>자주 틀린 오개념 · 상위 3개</h3>' +
          '<div class="rep-misses">' + missHtml + '</div>' +
        '</section>' +
        '<div class="rep-line">' +
          '<span class="ic">✎</span>' +
          '<p>' + rich(d.teacherLine || '오늘 틀린 개념을 한 번 더 확인해 보세요.') + '</p>' +
        '</div>' +
        '<p class="rep-note">점수는 개인 최고 기록으로만 저장됩니다. 친구와 비교하지 않아요.</p>' +
      '</div>';

    return el;
  }

  global.ArcadeReport = { mount: mount, pct: pct, fmtTime: fmtTime };
})(window);
