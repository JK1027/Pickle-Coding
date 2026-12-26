/* 사다리타기 — 공통 수업 진행 도구 */
(function () {
  "use strict";

  /* ── 상수 ─────────────────────────────────────────────── */
  var W = 1000;                 // SVG viewBox 폭 (높이는 행 수에 따라 결정)
  var PAD_Y = 30;               // SVG 위·아래 여백
  var ROW_GAP = 56;             // 가로줄 행 간격
  var MIN_N = 2, MAX_N = 10;    // 참가자 수 범위
  var SVGNS = "http://www.w3.org/2000/svg";

  /* 위 이름 순서대로 쓰는 경로 추적 색 (서로 잘 구분되는 10색) */
  var COLORS = ["#e5484d", "#1b7fe0", "#0f9d76", "#e07b0c", "#8b5cf6",
                "#d6337a", "#0e9aa7", "#7a8b00", "#c2551f", "#3d5afe"];

  var DEFAULT_ROLE = ["발표", "판서", "정리", "시간 확인", "자료 나누기",
                      "칠판 닦기", "모둠장", "기록", "질문하기", "발표 준비"];
  var BOTTOM_PRESETS = {
    role: DEFAULT_ROLE,
    order: ["1순위", "2순위", "3순위", "4순위", "5순위", "6순위", "7순위", "8순위", "9순위", "10순위"],
    prize: ["연필 세트", "지우개", "공책", "스티커", "간식", "형광펜", "자석", "메모지", "볼펜", "사탕"],
    penalty: ["노래 한 소절", "칠판 닦기", "문제 하나 내기", "오늘 발표 1번", "박수 세 번",
              "웃긴 표정 짓기", "교실 정리 돕기", "문단 소리 내어 읽기", "친구 칭찬 한마디", "급식 줄 맨 뒤"]
  };
  var BOTTOM_PRESET_LABEL = { role: "역할", order: "발표 순서", prize: "상품", penalty: "벌칙" };
  var EXAMPLE_NAMES = ["강민준", "고서연", "김도윤", "김하린", "나예준",
                       "문지우", "박서준", "박수아", "배시우", "서지호"];

  /* ── DOM ─────────────────────────────────────────────── */
  var countPresets = document.getElementById("countPresets");
  var countInput = document.getElementById("countInput");
  var cntMinus = document.getElementById("cntMinus");
  var cntPlus = document.getElementById("cntPlus");
  var countOut = document.getElementById("countOut");
  var topNames = document.getElementById("topNames");
  var bottomNames = document.getElementById("bottomNames");
  var topCount = document.getElementById("topCount");
  var bottomCount = document.getElementById("bottomCount");
  var topPresets = document.getElementById("topPresets");
  var bottomPresets = document.getElementById("bottomPresets");
  var redrawBtn = document.getElementById("redrawBtn");
  var revealAllBtn = document.getElementById("revealAllBtn");
  var blindBtn = document.getElementById("blindBtn");
  var editBtn = document.getElementById("editBtn");
  var clearBtn = document.getElementById("clearBtn");
  var ladderBoard = document.getElementById("ladderBoard");
  var topRow = document.getElementById("topRow");
  var bottomRow = document.getElementById("bottomRow");
  var ladderSvg = document.getElementById("ladderSvg");
  var traceSvg = document.getElementById("traceSvg");
  var blindCover = document.getElementById("blindCover");
  var blindProgress = document.getElementById("blindProgress");
  var statusEl = document.getElementById("ladderStatus");
  var statPlayers = document.getElementById("statPlayers");
  var statRungs = document.getElementById("statRungs");
  var statRevealed = document.getElementById("statRevealed");
  var statBlind = document.getElementById("statBlind");
  var matchList = document.getElementById("matchList");
  var matchCount = document.getElementById("matchCount");

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var LS_KEY = "pickle-ladder-lab";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* 위·아래 이름 목록을 기억해 다음 수업에서도 그대로 쓴다(사다리 가로줄은 매번 새로) */
  function saveState() {
    try { window.localStorage.setItem(LS_KEY, JSON.stringify({ top: S.top, bottom: S.bottom })); } catch (e) {}
  }
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o || !isFinite(o.top && o.top.length) || !isFinite(o.bottom && o.bottom.length)) return;
      var n = clamp(o.top.length, MIN_N, MAX_N);
      if (!o.top || !o.bottom || o.top.length < MIN_N || o.bottom.length < MIN_N) return;
      if (o.top.length !== o.bottom.length) n = Math.min(o.top.length, o.bottom.length);
      var top = [], bottom = [];
      for (var i = 0; i < n; i++) {
        top.push(String(o.top[i] == null ? "" : o.top[i]).slice(0, 40) || (i + 1) + "번");
        bottom.push(String(o.bottom[i] == null ? "" : o.bottom[i]).slice(0, 40) || DEFAULT_ROLE[i] || ("결과 " + (i + 1)));
      }
      S.n = n; S.top = top; S.bottom = bottom;
    } catch (e) {}
  }

  /* ── 상태 ─────────────────────────────────────────────── */
  var S = {
    n: 6,
    top: [],
    bottom: [],
    rows: [],        // rows[r][g] = r과 g+1세로줄 사이 가로줄 여부
    revealed: {},    // { 위 인덱스: 도착한 아래 인덱스 }
    blind: false,
    editing: false,
    busy: false,
    token: 0
  };

  /* ── 유틸 ─────────────────────────────────────────────── */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function f(v) { return Math.round(v * 100) / 100; }
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  function randInt(n) {
    if (n <= 0) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      var limit = Math.floor(4294967296 / n) * n;
      for (var t = 0; t < 8; t++) {
        window.crypto.getRandomValues(a);
        if (a[0] < limit) return a[0] % n;
      }
    }
    return Math.floor(Math.random() * n);
  }

  function parseLines(text) {
    var raw = String(text == null ? "" : text);
    return raw.split(/[\r\n,，]+/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  function setStatus(text, warn) {
    statusEl.textContent = text;
    statusEl.className = "ladder-status" + (warn ? " warn" : "");
  }

  function markCountChip(which, count, warn) {
    var el = which === "top" ? topCount : bottomCount;
    el.textContent = warn ? (count + "줄 · 2줄 이상") : (count + "줄");
    el.classList.toggle("warn", !!warn);
  }

  /* ── 사다리 생성과 추적 ──────────────────────────────── */
  function rowCountFor(n) { return Math.min(11, Math.max(6, n + 4)); }

  function traceColumn(rows, n, start) {
    var col = start;
    for (var r = 0; r < rows.length; r++) {
      if (col > 0 && rows[r][col - 1]) col--;
      else if (col < n - 1 && rows[r][col]) col++;
    }
    return col;
  }

  function isIdentity(rows, n) {
    for (var i = 0; i < n; i++) if (traceColumn(rows, n, i) !== i) return false;
    return true;
  }

  function rungTotal() {
    var total = 0;
    for (var r = 0; r < S.rows.length; r++) {
      for (var g = 0; g < S.rows[r].length; g++) if (S.rows[r][g]) total++;
    }
    return total;
  }

  /*
    가로줄 자동 생성 규칙
    - 가로줄은 이웃한 두 세로줄(g ↔ g+1)만 잇는다.
    - 같은 행에서 이웃한 두 칸(g와 g+1)은 세로줄을 공유하므로 함께 놓지 않는다(겹침 없음).
    - 바로 윗행에 같은 자리 가로줄이 있으면 피해 두 줄이 나란히 겹치지 않게 한다.
    - 결과가 '그대로 이어짐(항등)'이거나 가로줄이 너무 적으면 다시 섞는다.
  */
  function generateRows(n) {
    var R = rowCountFor(n);
    var fallback = null;
    for (var attempt = 0; attempt < 50; attempt++) {
      var rows = [];
      var total = 0;
      for (var r = 0; r < R; r++) {
        var row = [];
        for (var g0 = 0; g0 < n - 1; g0++) row.push(false);
        var prev = r > 0 ? rows[r - 1] : null;
        for (var g = 0; g < n - 1; g++) {
          if (g > 0 && row[g - 1]) continue;           // 같은 행 이웃 칸 겹침 금지
          if (prev && prev[g]) continue;               // 윗행과 같은 자리 피하기
          if (randInt(100) < 46) { row[g] = true; total++; }
        }
        rows.push(row);
      }
      fallback = rows;
      if (total < n) continue;
      if (isIdentity(rows, n)) continue;
      return rows;
    }
    return fallback || rows;
  }

  /* ── 좌표 ─────────────────────────────────────────────── */
  function svgHeight() { return PAD_Y * 2 + S.rows.length * ROW_GAP; }
  function colX(i) { return (i + 0.5) * W / S.n; }
  function rowY(r) { return PAD_Y + (r + 0.5) * ROW_GAP; }

  /* ── 기본 사다리 SVG 그리기 ───────────────────────────── */
  function buildBase() {
    var n = S.n, R = S.rows.length, H = svgHeight();
    var vb = "0 0 " + W + " " + H;
    ladderSvg.setAttribute("viewBox", vb);
    ladderSvg.setAttribute("height", String(H));
    traceSvg.setAttribute("viewBox", vb);
    traceSvg.setAttribute("height", String(H));

    var html = "";
    html += '<g class="rails">';
    for (var i = 0; i < n; i++) {
      var x = f(colX(i));
      html += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '"/>';
    }
    html += '</g><g class="rungs">';
    for (var r = 0; r < R; r++) {
      for (var g = 0; g < n - 1; g++) {
        if (!S.rows[r][g]) continue;
        var x1 = f(colX(g)), x2 = f(colX(g + 1)), y = f(rowY(r));
        html += '<line class="rung-case" x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>';
        html += '<line class="rung" x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>';
      }
    }
    html += '</g><g class="hits">';
    for (var r2 = 0; r2 < R; r2++) {
      for (var g2 = 0; g2 < n - 1; g2++) {
        var hx = f(colX(g2)), hy = f(PAD_Y + r2 * ROW_GAP);
        var hw = f(colX(g2 + 1) - colX(g2)), hh = f(ROW_GAP);
        html += '<rect class="rung-hit' + (S.rows[r2][g2] ? " on" : "") + '" data-r="' + r2 + '" data-g="' + g2 +
          '" x="' + hx + '" y="' + hy + '" width="' + hw + '" height="' + hh + '" rx="10"/>';
      }
    }
    html += '</g>';
    ladderSvg.innerHTML = html;
    ladderSvg.setAttribute("aria-label", "사다리타기 사다리 — 세로줄 " + n + "개, 가로줄 " + rungTotal() + "개");
  }

  /* ── 위·아래 칸 만들기 ────────────────────────────────── */
  function buildChips() {
    var n = S.n;
    ladderBoard.style.setProperty("--n", n);
    ladderBoard.setAttribute("data-n", String(n));
    ladderBoard.setAttribute("data-dense", n >= 8 ? "1" : "0");

    var topHtml = "", bottomHtml = "";
    for (var i = 0; i < n; i++) {
      topHtml += '<button type="button" class="name-chip" data-i="' + i + '" style="--c:' + COLORS[i % COLORS.length] + '">' +
        '<i class="chip-dot" aria-hidden="true"></i><span class="chip-txt"></span></button>';
      bottomHtml += '<div class="result-chip" data-i="' + i + '">' +
        '<span class="chip-txt"></span><span class="chip-from" hidden></span></div>';
    }
    topRow.innerHTML = topHtml;
    bottomRow.innerHTML = bottomHtml;
  }

  /* ── 전체 다시 칠하기 (칩·결과 목록·수치·버튼 상태) ──── */
  function paint() {
    var n = S.n, i, k;

    /* 위 이름 칸 */
    for (i = 0; i < n; i++) {
      var chip = topRow.children[i];
      if (!chip) continue;
      chip.querySelector(".chip-txt").textContent = S.top[i] || "";
      var on = has(S.revealed, i);
      chip.classList.toggle("traced", on);
      chip.setAttribute("aria-label", (S.top[i] || (i + 1) + "번") + " 경로 추적하기");
    }

    /* 도착한 위 인덱스 계산 */
    var arrive = {};
    Object.keys(S.revealed).forEach(function (key) { arrive[S.revealed[key]] = parseInt(key, 10); });

    /* 아래 항목 칸 */
    for (i = 0; i < n; i++) {
      var bchip = bottomRow.children[i];
      if (!bchip) continue;
      bchip.querySelector(".chip-txt").textContent = S.bottom[i] || "";
      var fromEl = bchip.querySelector(".chip-from");
      var from = has(arrive, i) ? arrive[i] : null;
      if (from != null) {
        bchip.classList.add("hit");
        bchip.style.setProperty("--c", COLORS[from % COLORS.length]);
        fromEl.hidden = false;
        fromEl.textContent = "← " + (S.top[from] || (from + 1) + "번");
        bchip.setAttribute("aria-label", (S.bottom[i] || "") + " — " + (S.top[from] || "") + " 도착");
      } else {
        bchip.classList.remove("hit");
        bchip.style.removeProperty("--c");
        fromEl.hidden = true;
        fromEl.textContent = "";
        bchip.setAttribute("aria-label", S.bottom[i] || "");
      }
    }

    /* 매칭 결과 목록 */
    matchList.innerHTML = "";
    for (i = 0; i < n; i++) {
      var li = document.createElement("li");
      li.className = "match-row";
      li.setAttribute("data-i", String(i));

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-top";
      btn.setAttribute("data-trace", String(i));
      btn.style.setProperty("--c", COLORS[i % COLORS.length]);
      btn.setAttribute("aria-label", (S.top[i] || (i + 1) + "번") + " 경로 추적하기");
      var dot = document.createElement("i");
      dot.className = "chip-dot";
      dot.setAttribute("aria-hidden", "true");
      var nm = document.createElement("span");
      nm.className = "mt-name";
      nm.textContent = S.top[i] || "";
      btn.appendChild(dot);
      btn.appendChild(nm);

      var arw = document.createElement("span");
      arw.className = "match-arrow";
      arw.setAttribute("aria-hidden", "true");
      arw.textContent = "→";

      var res = document.createElement("span");
      res.className = "match-res";
      if (has(S.revealed, i)) {
        var dest = S.revealed[i];
        li.classList.add("on");
        li.style.setProperty("--c", COLORS[i % COLORS.length]);
        res.classList.add("on");
        var rdot = document.createElement("i");
        rdot.className = "chip-dot";
        rdot.setAttribute("aria-hidden", "true");
        res.appendChild(rdot);
        res.appendChild(document.createTextNode(S.bottom[dest] || ""));
      } else {
        var q = document.createElement("span");
        q.className = "q";
        q.textContent = "?";
        var pend = document.createElement("span");
        pend.className = "pending";
        pend.textContent = "위 이름을 눌러 추적";
        res.appendChild(q);
        res.appendChild(pend);
      }

      li.appendChild(btn);
      li.appendChild(arw);
      li.appendChild(res);
      matchList.appendChild(li);
    }

    /* 수치 */
    var revealedCount = Object.keys(S.revealed).length;
    statPlayers.textContent = n + "명";
    statRungs.textContent = rungTotal() + "개";
    statRevealed.textContent = revealedCount + " / " + n + "명";
    statBlind.textContent = S.blind ? "켜짐" : "꺼짐";
    matchCount.textContent = revealedCount + " / " + n + "명 공개";
    blindProgress.textContent = "공개 " + revealedCount + " / " + n + "명";

    /* 도구 상태 */
    blindBtn.setAttribute("aria-pressed", S.blind ? "true" : "false");
    blindBtn.textContent = S.blind ? "👀 가림막 끄기" : "🙈 가림막";
    editBtn.setAttribute("aria-pressed", S.editing ? "true" : "false");
    editBtn.textContent = S.editing ? "✏️ 편집 끝내기" : "✏️ 가로줄 직접 편집";
    blindCover.hidden = !S.blind;
    blindCover.classList.toggle("revealing", revealedCount > 0 || S.busy);
    ladderSvg.classList.toggle("editing", S.editing);
    revealAllBtn.disabled = S.busy;

    /* 참가자 수 표시 */
    countOut.textContent = n + "명";
    countInput.value = String(n);
    var rowsWant = clamp(n, 4, 10);
    if (topNames.rows !== rowsWant) { topNames.rows = rowsWant; bottomNames.rows = rowsWant; }
    for (k = 0; k < countPresets.children.length; k++) {
      var pb = countPresets.children[k];
      pb.setAttribute("aria-pressed", parseInt(pb.getAttribute("data-n"), 10) === n ? "true" : "false");
    }
    saveState();
  }

  /* ── 추적 기록 비우기 ─────────────────────────────────── */
  function clearReveals() {
    S.token++;          // 진행 중인 애니메이션 무효화
    S.busy = false;
    S.revealed = {};
    traceSvg.innerHTML = "";
  }

  /* ── 경로 계산과 추적 애니메이션 ─────────────────────── */
  function routePoints(start) {
    var n = S.n, R = S.rows.length, col = start;
    var pts = [[colX(col), 0]];
    for (var r = 0; r < R; r++) {
      var y = rowY(r);
      pts.push([colX(col), y]);
      if (col > 0 && S.rows[r][col - 1]) { col--; pts.push([colX(col), y]); }
      else if (col < n - 1 && S.rows[r][col]) { col++; pts.push([colX(col), y]); }
    }
    pts.push([colX(col), svgHeight()]);
    return { pts: pts, end: col };
  }

  function pathD(pts) {
    var d = "";
    for (var i = 0; i < pts.length; i++) {
      d += (i === 0 ? "M" : " L") + f(pts[i][0]) + " " + f(pts[i][1]);
    }
    return d;
  }

  /* 경로 점들을 지날 때(=가로줄을 지날 때)마다 스텝 틱음을 내도록 각 점의 누적 진행률(0~1)을 구한다 */
  function cumFractions(pts) {
    var cum = [0], total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2));
      cum.push(total);
    }
    if (total <= 0) total = 1;
    return cum.map(function (v) { return v / total; });
  }
  function passedCount(cum, p) {
    var c = 0;
    for (var i = 1; i < cum.length; i++) if (cum[i] <= p + 1e-6) c++;
    return c;
  }

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVGNS, name);
    if (attrs) Object.keys(attrs).forEach(function (key) { el.setAttribute(key, attrs[key]); });
    return el;
  }

  function makeTrace(i) {
    var old = traceSvg.querySelector('g.trace[data-t="' + i + '"]');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var route = routePoints(i);
    var d = pathD(route.pts);
    var color = COLORS[i % COLORS.length];
    var g = svgEl("g", { "class": "trace", "data-t": String(i) });
    var caseEl = svgEl("path", { "class": "trace-case", d: d });
    var lineEl = svgEl("path", { "class": "trace-line", d: d, stroke: color });
    var head = svgEl("circle", { "class": "trace-head", r: "15", fill: color });
    g.appendChild(caseEl);
    g.appendChild(lineEl);
    g.appendChild(head);
    traceSvg.appendChild(g);

    var len = 0;
    try { len = lineEl.getTotalLength(); } catch (e) { len = 1; }
    if (!(len > 0)) len = 1;
    lineEl.style.strokeDasharray = len + " " + len;
    caseEl.style.strokeDasharray = len + " " + len;

    var t = { i: i, g: g, caseEl: caseEl, lineEl: lineEl, head: head, len: len, end: route.end, color: color, cum: cumFractions(route.pts), hit: 0 };
    drawTrace(t, 0);
    return t;
  }

  function drawTrace(t, p) {
    p = clamp(p, 0, 1);
    var off = t.len * (1 - p);
    t.lineEl.style.strokeDashoffset = off;
    t.caseEl.style.strokeDashoffset = off;
    if (p >= 1) {
      t.head.style.opacity = "0";
    } else {
      var pt = null;
      try { pt = t.lineEl.getPointAtLength(t.len * p); } catch (e) { pt = null; }
      if (pt) {
        t.head.setAttribute("cx", f(pt.x));
        t.head.setAttribute("cy", f(pt.y));
        t.head.style.opacity = "1";
      }
    }
  }

  function pulseChip(i) {
    var chip = topRow.children[i];
    if (!chip) return;
    chip.classList.remove("pulse");
    void chip.offsetWidth;
    chip.classList.add("pulse");
  }

  function finishTrace(t, fromAll) {
    S.revealed[t.i] = t.end;
    paint();
    pulseChip(t.i);
    if (!fromAll) {
      sfx("win");
      var topName = S.top[t.i] || (t.i + 1) + "번";
      var botName = S.bottom[t.end] || "";
      setStatus("“" + topName + "” 경로 추적 완료 → “" + botName + "”" +
        (S.blind ? " · 가림막 위에 경로를 표시했어요." : ""), false);
    }
  }

  function traceFrom(i) {
    if (S.busy) return;
    if (!isInt(i) || i < 0 || i >= S.n) return;

    var t = makeTrace(i);
    if (reduceMotion) {
      drawTrace(t, 1);
      finishTrace(t, false);
      return;
    }

    S.busy = true;
    paint();
    var token = S.token;
    var dur = clamp(t.len * 1.25, 650, 2300);
    var t0 = null;
    function frame(ts) {
      if (token !== S.token) return;
      if (t0 == null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      drawTrace(t, p);
      /* 가로줄을 지날 때마다 낮은 음에서 조금씩 올라가는 스텝 틱 */
      var pc = passedCount(t.cum, p);
      while (t.hit < pc) {
        t.hit++;
        sfx("step", { pitch: 0.82 + (t.hit % 7) * 0.055 });
      }
      if (p < 1) { requestAnimationFrame(frame); return; }
      S.busy = false;
      finishTrace(t, false);
    }
    requestAnimationFrame(frame);
  }

  function revealAll() {
    if (S.busy) return;
    var pending = [];
    for (var i = 0; i < S.n; i++) if (!has(S.revealed, i)) pending.push(i);
    if (!pending.length) {
      setStatus("이미 " + S.n + "명 모두 공개됐어요. 다시 그리기로 새 사다리를 만들 수 있어요.", false);
      sfx("tick");
      return;
    }

    var jobs = pending.map(function (idx) { return makeTrace(idx); });

    if (reduceMotion) {
      jobs.forEach(function (t) { drawTrace(t, 1); S.revealed[t.i] = t.end; });
      paint();
      setStatus("전체 결과를 공개했어요 — " + S.n + "쌍 모두 매칭!", false);
      sfx("chime");
      return;
    }

    S.busy = true;
    paint();
    sfx("roll");
    var token = S.token;
    var t0 = null;
    var stagger = 75, dur = 620;
    function frame(ts) {
      if (token !== S.token) return;
      if (t0 == null) t0 = ts;
      var elapsed = ts - t0;
      var allDone = true;
      for (var k = 0; k < jobs.length; k++) {
        var p = Math.min(1, Math.max(0, (elapsed - k * stagger) / dur));
        if (p < 1) allDone = false;
        drawTrace(jobs[k], p);
      }
      if (!allDone) { requestAnimationFrame(frame); return; }
      jobs.forEach(function (t) { S.revealed[t.i] = t.end; });
      S.busy = false;
      paint();
      jobs.forEach(function (t) { pulseChip(t.i); });
      sfx("chime");
      setStatus("전체 결과를 공개했어요 — " + S.n + "쌍 모두 매칭!", false);
    }
    requestAnimationFrame(frame);
  }

  /* ── 가림막 · 직접 편집 ───────────────────────────────── */
  function setBlind(v) {
    S.blind = !!v;
    if (S.blind && S.editing) S.editing = false;
    paint();
  }

  function setEditing(v) {
    S.editing = !!v;
    if (S.editing && S.blind) S.blind = false;
    paint();
  }

  function toggleRung(r, g) {
    if (!S.rows[r]) return;
    var row = S.rows[r];
    if (!row[g] && ((g > 0 && row[g - 1]) || (g < row.length - 1 && row[g + 1]))) {
      setStatus("같은 줄에 이웃한 가로줄 옆에는 놓을 수 없어요. 세로줄 하나에 두 가로줄이 겹치기 때문이에요.", true);
      sfx("wrong");
      return;
    }
    var had = has(S.revealed, 0) || Object.keys(S.revealed).length > 0 || traceSvg.firstChild;
    if (row[g]) row[g] = false; else row[g] = true;
    sfx("pop");
    clearReveals();
    buildBase();
    paint();
    setStatus("가로줄을 " + (row[g] ? "추가했어요" : "지웠어요") + ". (" + (r + 1) + "번째 줄 · 지금 가로줄 " + rungTotal() + "개)" +
      (had ? " 바뀐 사다리라서 추적 기록을 비웠어요." : ""), false);
  }

  /* ── 이름·항목 목록 관리 ─────────────────────────────── */
  function topPatternOf(list) {
    var arr = list || [];
    if (!arr.length) return "turn";
    var allTurn = arr.every(function (t) { return /^\d+번$/.test(t); });
    if (allTurn) return "turn";
    var allGroup = arr.every(function (t) { return /^\d+모둠$/.test(t); });
    if (allGroup) return "group";
    var allStudent = arr.every(function (t) { return /^학생 \d+$/.test(t); });
    if (allStudent) return "student";
    return "plain";
  }

  function topDefault(i, pat) {
    if (pat === "turn") return (i + 1) + "번";
    if (pat === "group") return (i + 1) + "모둠";
    if (pat === "student") return "학생 " + (i + 1);
    return "이름 " + (i + 1);
  }

  function bottomPresetOf(list) {
    var arr = list || [];
    if (!arr.length) return "role";
    var keys = Object.keys(BOTTOM_PRESETS);
    for (var k = 0; k < keys.length; k++) {
      var pre = BOTTOM_PRESETS[keys[k]];
      var ok = arr.every(function (v, i) { return pre[i] === v; });
      if (ok) return keys[k];
    }
    return null;
  }

  function bottomDefault(i, key) {
    var pre = key ? BOTTOM_PRESETS[key] : null;
    if (pre && pre[i]) return pre[i];
    return DEFAULT_ROLE[i] || ("결과 " + (i + 1));
  }

  function writeTextareas(skipSide) {
    if (skipSide !== "top") topNames.value = S.top.join("\n");
    if (skipSide !== "bottom") bottomNames.value = S.bottom.join("\n");
    markCountChip("top", S.n, false);
    markCountChip("bottom", S.n, false);
  }

  function changeCount(newN, topLines, bottomLines, skipWriteSide) {
    newN = clamp(Math.round(newN), MIN_N, MAX_N);
    var pat = topPatternOf(S.top);
    var bkey = bottomPresetOf(S.bottom);

    var top = (topLines ? topLines.slice(0, newN) : S.top.slice(0, newN));
    while (top.length < newN) top.push(topDefault(top.length, pat));

    var bottom = (bottomLines ? bottomLines.slice(0, newN) : S.bottom.slice(0, newN));
    while (bottom.length < newN) bottom.push(bottomDefault(bottom.length, bkey));

    var changed = newN !== S.n;
    S.n = newN;
    S.top = top;
    S.bottom = bottom;

    if (changed) {
      S.rows = generateRows(newN);
      clearReveals();
    }
    writeTextareas(skipWriteSide);
    buildChips();
    buildBase();
    paint();
  }

  function applyCount(n) {
    n = parseInt(n, 10);
    if (!isFinite(n)) n = S.n;
    n = clamp(n, MIN_N, MAX_N);
    if (n === S.n) { countInput.value = String(S.n); return; }
    changeCount(n, null, null, null);
    setStatus(n + "명으로 바꿨어요. 사다리를 새로 그리고 추적 기록을 비웠어요.", false);
  }

  function onNamesInput(which) {
    var ta = which === "top" ? topNames : bottomNames;
    var other = which === "top" ? bottomNames : topNames;
    var lines = parseLines(ta.value);

    if (lines.length > MAX_N) {
      lines = lines.slice(0, MAX_N);
      ta.value = lines.join("\n");
      setStatus("최대 " + MAX_N + "명까지 지원해요 — 앞의 " + MAX_N + "줄만 사용했어요.", true);
    }
    if (lines.length < MIN_N) {
      markCountChip(which, lines.length, true);
      return;
    }

    var otherLines = parseLines(other.value);

    if (lines.length === S.n) {
      if (which === "top") S.top = lines.slice(); else S.bottom = lines.slice();
      markCountChip(which, lines.length, false);
      paint();
      return;
    }

    var otherOverride = otherLines.length === lines.length ? otherLines : null;
    if (which === "top") changeCount(lines.length, lines, otherOverride, "top");
    else changeCount(lines.length, otherOverride, lines, "bottom");
    markCountChip(which, S.n, false);
    setStatus(S.n + "명에 맞춰 사다리를 새로 그리고 추적 기록을 비웠어요.", false);
  }

  function normalizeTextarea(which) {
    var ta = which === "top" ? topNames : bottomNames;
    ta.value = (which === "top" ? S.top : S.bottom).join("\n");
    markCountChip(which, S.n, false);
  }

  function applyTopPreset(kind) {
    var arr = [];
    for (var i = 0; i < S.n; i++) {
      if (kind === "turn") arr.push((i + 1) + "번");
      else if (kind === "group") arr.push((i + 1) + "모둠");
      else if (kind === "example") arr.push(EXAMPLE_NAMES[i] || ("학생 " + (i + 1)));
      else if (kind === "student") arr.push("학생 " + (i + 1));
      else arr.push(S.top[i] || (i + 1) + "번");
    }
    S.top = arr;
    topNames.value = arr.join("\n");
    markCountChip("top", S.n, false);
    paint();
    setStatus("위 이름을 바꿨어요. (" + S.n + "명)", false);
  }

  function applyBottomPreset(key) {
    var pre = BOTTOM_PRESETS[key];
    if (!pre) return;
    S.bottom = pre.slice(0, S.n);
    bottomNames.value = S.bottom.join("\n");
    markCountChip("bottom", S.n, false);
    paint();
    setStatus("아래 항목을 ‘" + (BOTTOM_PRESET_LABEL[key] || key) + "’ 예시로 채웠어요.", false);
  }

  /* ── 이벤트 ──────────────────────────────────────────── */
  countPresets.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-n]") : null;
    if (!b) return;
    sfx("click");
    applyCount(b.getAttribute("data-n"));
  });
  countInput.addEventListener("change", function () { applyCount(countInput.value); });
  cntMinus.addEventListener("click", function () { sfx("click"); applyCount(S.n - 1); });
  cntPlus.addEventListener("click", function () { sfx("click"); applyCount(S.n + 1); });

  topNames.addEventListener("input", function () { onNamesInput("top"); });
  bottomNames.addEventListener("input", function () { onNamesInput("bottom"); });
  topNames.addEventListener("change", function () { normalizeTextarea("top"); });
  bottomNames.addEventListener("change", function () { normalizeTextarea("bottom"); });

  topPresets.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-top-preset]") : null;
    if (!b) return;
    sfx("pop");
    applyTopPreset(b.getAttribute("data-top-preset"));
  });
  bottomPresets.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-bottom-preset]") : null;
    if (!b) return;
    sfx("pop");
    applyBottomPreset(b.getAttribute("data-bottom-preset"));
  });

  redrawBtn.addEventListener("click", function () {
    sfx("roll");
    var had = Object.keys(S.revealed).length > 0 || !!traceSvg.firstChild;
    clearReveals();
    S.rows = generateRows(S.n);
    buildBase();
    paint();
    setStatus("가로줄 " + rungTotal() + "개로 사다리를 새로 그렸어요." + (had ? " 추적 기록을 비웠어요." : "") +
      " 위 이름을 눌러 추적해 보세요.", false);
  });

  revealAllBtn.addEventListener("click", function () { revealAll(); });

  blindBtn.addEventListener("click", function () {
    sfx("click");
    var wasEditing = S.editing;
    setBlind(!S.blind);
    if (S.blind) {
      setStatus("가림막을 켰어요. 사다리가 가려지고, 위 이름을 누른 경로만 가림막 위로 보여요." +
        (wasEditing ? " (직접 편집은 자동으로 껐어요)" : ""), false);
    } else {
      setStatus("가림막을 껐어요. 사다리 전체가 보여요.", false);
    }
  });

  editBtn.addEventListener("click", function () {
    sfx("click");
    var wasBlind = S.blind;
    setEditing(!S.editing);
    if (S.editing) {
      setStatus("가로줄 직접 편집을 켰어요. 빈 칸을 누르면 가로줄을 추가하고, 가로줄을 누르면 지워요." +
        (wasBlind ? " (가림막은 자동으로 껐어요)" : ""), false);
    } else {
      setStatus("가로줄 직접 편집을 껐어요.", false);
    }
  });

  clearBtn.addEventListener("click", function () {
    if (!Object.keys(S.revealed).length && !traceSvg.firstChild) {
      setStatus("지울 추적 기록이 없어요.", false);
      sfx("tick");
      return;
    }
    sfx("click");
    clearReveals();
    paint();
    setStatus("추적 기록과 결과를 지웠어요. 같은 사다리로 다시 추적할 수 있어요.", false);
  });

  topRow.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button.name-chip") : null;
    if (!b) return;
    traceFrom(parseInt(b.getAttribute("data-i"), 10));
  });

  matchList.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-trace]") : null;
    if (!b) return;
    traceFrom(parseInt(b.getAttribute("data-trace"), 10));
  });

  ladderSvg.addEventListener("click", function (e) {
    if (!S.editing) return;
    if (S.blind) {
      setStatus("가림막이 켜져 있는 동안에는 가로줄을 편집할 수 없어요. 가림막을 먼저 꺼 주세요.", true);
      sfx("wrong");
      return;
    }
    var hit = e.target.closest ? e.target.closest(".rung-hit") : null;
    if (!hit) return;
    toggleRung(parseInt(hit.getAttribute("data-r"), 10), parseInt(hit.getAttribute("data-g"), 10));
  });

  /* ── 시작 ─────────────────────────────────────────────── */
  S.n = 6;
  for (var initI = 0; initI < S.n; initI++) {
    S.top.push((initI + 1) + "번");
    S.bottom.push(DEFAULT_ROLE[initI]);
  }
  loadState();
  S.rows = generateRows(S.n);
  writeTextareas();
  buildChips();
  buildBase();
  paint();
})();
