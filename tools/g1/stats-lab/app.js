/* 자료의 정리 · 도수분포 · 히스토그램 생성기 — 중1 8단원 도구 */
(function () {
  "use strict";

  var dataInput = document.getElementById("dataInput");
  var dataOut = document.getElementById("dataOut");
  var dataMsg = document.getElementById("dataMsg");
  var ex1 = document.getElementById("ex1"), ex2 = document.getElementById("ex2");
  var intervalInput = document.getElementById("intervalInput"), intOut = document.getElementById("intOut");
  var intMsg = document.getElementById("intMsg");
  var intQuick = document.getElementById("intQuick");
  var viewSeg = document.getElementById("viewSeg");
  var maskBtn = document.getElementById("maskBtn"), resetBtn = document.getElementById("resetBtn");
  var statsStage = document.getElementById("statsStage");
  var stageNote = document.getElementById("stageNote");
  var stN = document.getElementById("stN"), stMin = document.getElementById("stMin"), stMax = document.getElementById("stMax"), stCls = document.getElementById("stCls");
  var formulaEl = document.getElementById("formula");

  var EX1 = [52, 58, 61, 63, 64, 67, 70, 71, 72, 72, 75, 76, 78, 80, 81, 82, 84, 85, 85, 87, 88, 90, 91, 91, 93, 95, 96, 97, 98, 67];
  var EX2 = [68, 72, 85, 90, 95, 101, 104, 108, 110, 112, 115, 118, 120, 121, 125, 128, 130, 134, 140, 142];

  var S = { view: "hist", interval: 10, data: EX1.slice(), masked: false };
  var LS_KEY = "pickle-stats-lab";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* 교실 자료·계급의 크기·보기 화면을 기억해 다음 수업에서도 이어서 쓴다 */
  function saveState() {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify({
        data: dataInput.value, interval: intervalInput.value, view: S.view
      }));
    } catch (e) {}
  }
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o) return false;
      if (typeof o.data === "string" && o.data.trim() !== "") dataInput.value = o.data;
      var iv = parseInt(o.interval, 10);
      if (isFinite(iv) && iv >= 1 && iv <= 100) intervalInput.value = String(iv);
      if (o.view === "leaf" || o.view === "table" || o.view === "hist" || o.view === "poly" || o.view === "rel") S.view = o.view;
      return true;
    } catch (e) { return false; }
  }

  function fmt(n, d) {
    var p = Math.pow(10, d == null ? 1 : d);
    var v = Math.round(n * p) / p;
    if (Object.is(v, -0)) v = 0;
    return String(v).replace("-", "−");
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function parseData() {
    var raw = (dataInput.value || "").trim();
    if (!raw) return { nums: [], bad: 0, outOfRange: 0 };
    var tokens = raw.split(/[\s,，]+/).filter(Boolean);
    var nums = [], bad = 0, outOfRange = 0;
    tokens.forEach(function (t) {
      var v = Number(t);
      if (isFinite(v) && t.match(/^-?\d+(\.\d+)?$/)) {
        var r = Math.round(v);
        if (r >= 0 && r <= 999) nums.push(r);
        else outOfRange++;
      } else bad++;
    });
    return { nums: nums.slice(0, 400), bad: bad, outOfRange: outOfRange };
  }

  function niceCeil(v) {
    if (v <= 1) return 1;
    if (v <= 5) return Math.ceil(v);
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var m = v / p;
    var nm = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
    return nm * p;
  }

  function compute(nums, interval) {
    var n = nums.length;
    if (!n) return null;
    var min = Math.min.apply(null, nums), max = Math.max.apply(null, nums);
    interval = Math.max(1, Math.round(interval) || 10);
    var start = Math.floor(min / interval) * interval;
    var estCount = Math.floor((max - start) / interval) + 1;
    if (estCount > 40) {
      return { n: n, min: min, max: max, interval: interval, start: start, classes: [], tooMany: true, classCount: estCount };
    }
    var classes = [];
    for (var lo = start; lo <= max; lo += interval) {
      classes.push({ lo: lo, hi: lo + interval, mid: lo + interval / 2, count: 0, rel: 0 });
    }
    if (!classes.length) classes.push({ lo: start, hi: start + interval, mid: start + interval / 2, count: 0, rel: 0 });
    nums.forEach(function (v) {
      var idx = Math.floor((v - start) / interval);
      if (idx < 0) idx = 0;
      if (idx >= classes.length) idx = classes.length - 1;
      classes[idx].count++;
    });
    classes.forEach(function (c) { c.rel = c.count / n; });
    return { n: n, min: min, max: max, interval: interval, start: start, classes: classes };
  }

  function maskText(t) { return S.masked ? "?" : t; }

  /* ── 줄기와 잎 그림 ──────────────────────────── */
  function renderLeaf(calc) {
    var map = {};
    S.data.forEach(function (v) {
      var s = Math.floor(v / 10), l = v - s * 10;
      if (!map[s]) map[s] = [];
      map[s].push(l);
    });
    var stems = Object.keys(map).map(Number).sort(function (a, b) { return a - b; });
    var h = '<div class="leaf-head"><h3>🌿 줄기와 잎 그림</h3><span class="pill-note">자료 ' + calc.n + '개</span></div>';
    h += '<table class="leaf-table"><tbody>';
    stems.forEach(function (s) {
      var leaves = map[s].sort(function (a, b) { return a - b; });
      h += '<tr><td class="stem">' + s + '</td><td class="leaf">' +
        leaves.map(function (l) { return '<span class="lf answer">' + l + '</span>'; }).join("") +
        '</td></tr>';
    });
    h += '</tbody></table>';
    var example = stems.length ? (stems[0] + String(map[stems[0]].slice().sort(function (a, b) { return a - b; })[0])) : "";
    h += '<p class="leaf-legend answer"><span>줄기 ' + (stems[0] != null ? stems[0] : "") + ', 잎 ' + (stems.length ? map[stems[0]].slice().sort(function (a, b) { return a - b; })[0] : "") + ' → ' + example + '</span><span>줄기 = 십의 자리 이상 · 잎 = 일의 자리 (작은 순서)</span></p>';
    statsStage.className = "stage stats-stage pad";
    statsStage.innerHTML = h;
  }

  /* ── 도수분포표 ──────────────────────────────── */
  function renderTable(calc) {
    var h = '<div class="leaf-head"><h3>📋 도수분포표</h3><span class="pill-note">계급의 크기 ' + calc.interval + ' · ' + calc.classes.length + '개 계급</span></div>';
    h += '<div class="table-wrap"><table class="st-table"><thead><tr><th>계급 (이상~미만)</th><th>계급값</th><th>도수(명)</th><th>상대도수</th></tr></thead><tbody>';
    calc.classes.forEach(function (c) {
      h += '<tr><td>' + c.lo + ' ~ ' + c.hi + '</td><td>' + fmt(c.mid) + '</td>' +
        '<td class="answer hit">' + c.count + '</td>' +
        '<td class="answer">' + fmt(c.rel, 2) + ' (' + fmt(c.rel * 100, 1) + '%)</td></tr>';
    });
    h += '<tr class="total"><td>합계</td><td>—</td><td class="answer hit">' + calc.n + '</td><td class="answer">1 (100%)</td></tr>';
    h += '</tbody></table></div>';
    statsStage.className = "stage stats-stage pad";
    statsStage.innerHTML = h;
  }

  /* ── SVG 그래프 (히스토그램 · 도수분포다각형 · 상대도수) ── */
  function chartSVG(calc, kind) {
    var W = 600, H = 420, L = 58, R = 22, T = 54, B = 60;
    var plotW = W - L - R, plotH = H - T - B;
    var k = calc.classes.length;
    var interval = calc.interval;
    var isRel = kind === "rel";
    var isPoly = kind === "poly";
    var vals = calc.classes.map(function (c) { return isRel ? c.rel * 100 : c.count; });
    var maxVal = Math.max.apply(null, vals.concat([1]));
    var yMax = niceCeil(maxVal);
    var ticks = 5;
    var step = yMax / ticks;

    function y(v) { return T + plotH - (v / yMax) * plotH; }

    var domainLo, domainHi, span;
    if (isPoly) { domainLo = calc.start - interval / 2; domainHi = calc.start + k * interval + interval / 2; }
    else { domainLo = calc.start; domainHi = calc.start + k * interval; }
    span = domainHi - domainLo;
    function x(v) { return L + ((v - domainLo) / span) * plotW; }

    var p = [];
    p.push('<svg class="stat-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (kind === "hist" ? "히스토그램" : kind === "poly" ? "도수분포다각형" : "상대도수 막대그래프") + '">');

    /* 가로 눈금선 + y축 눈금 */
    for (var t = 0; t <= ticks; t++) {
      var tv = step * t;
      var yy = y(tv);
      p.push('<line class="gl" x1="' + L + '" y1="' + yy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yy.toFixed(1) + '"/>');
      p.push('<text class="tx" x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + fmt(tv, 1) + '</text>');
    }
    /* 축 */
    p.push('<line class="ax" x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + plotH) + '"/>');
    p.push('<line class="ax" x1="' + L + '" y1="' + (T + plotH) + '" x2="' + (W - R) + '" y2="' + (T + plotH) + '"/>');

    /* x축 눈금 라벨(계급 경계) */
    var labelEvery = k <= 10 ? 1 : Math.ceil(k / 10);
    for (var i = 0; i <= k; i++) {
      var bv = calc.start + i * interval;
      var bx = x(bv);
      p.push('<line class="ax" x1="' + bx.toFixed(1) + '" y1="' + (T + plotH) + '" x2="' + bx.toFixed(1) + '" y2="' + (T + plotH + 5) + '" style="stroke-width:1.6"/>');
      if (i % labelEvery === 0 || i === k) {
        p.push('<text class="tx" x="' + bx.toFixed(1) + '" y="' + (T + plotH + 20) + '" text-anchor="middle">' + bv + '</text>');
      }
    }

    /* 막대 */
    calc.classes.forEach(function (c, idx) {
      var x0 = x(c.lo), x1 = x(c.hi);
      var bw = x1 - x0;
      var val = vals[idx];
      var yTop = y(val);
      var cls = isPoly ? "bar hollow" : (isRel ? "bar rel" : "bar");
      p.push('<rect class="' + cls + '" x="' + x0.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, (T + plotH) - yTop).toFixed(1) + '"/>');
    });

    if (isPoly) {
      var polyPts = [], areaPts = [];
      var firstX = x(calc.start - interval / 2), lastX = x(calc.start + k * interval + interval / 2);
      polyPts.push(firstX.toFixed(1) + "," + y(0).toFixed(1));
      areaPts.push(firstX.toFixed(1) + "," + y(0).toFixed(1));
      calc.classes.forEach(function (c) {
        var px = x(c.mid), py = y(c.count);
        polyPts.push(px.toFixed(1) + "," + py.toFixed(1));
        areaPts.push(px.toFixed(1) + "," + py.toFixed(1));
      });
      polyPts.push(lastX.toFixed(1) + "," + y(0).toFixed(1));
      areaPts.push(lastX.toFixed(1) + "," + y(0).toFixed(1));
      p.push('<polygon class="poly-f" points="' + areaPts.join(" ") + '"/>');
      p.push('<polyline class="poly-l" points="' + polyPts.join(" ") + '"/>');
      calc.classes.forEach(function (c) {
        var px = x(c.mid), py = y(c.count);
        p.push('<circle class="dot" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5"/>');
        p.push('<text class="pt-l" x="' + px.toFixed(1) + '" y="' + (py - 10).toFixed(1) + '" text-anchor="middle">' + maskText(String(c.count)) + '</text>');
      });
    } else {
      calc.classes.forEach(function (c, idx) {
        var cx = (x(c.lo) + x(c.hi)) / 2;
        var yTop = y(vals[idx]);
        var txt = isRel ? (S.masked ? "?" : fmt(vals[idx], 1) + "%") : maskText(String(c.count));
        p.push('<text class="bar-l" x="' + cx.toFixed(1) + '" y="' + (yTop - 7).toFixed(1) + '" text-anchor="middle">' + txt + '</text>');
      });
    }

    /* 축 제목 */
    p.push('<text class="ax-t" x="' + (L + plotW / 2) + '" y="' + (H - 14) + '" text-anchor="middle">값 (계급)</text>');
    var yMid = T + plotH / 2;
    p.push('<text class="ax-t" x="20" y="' + yMid + '" text-anchor="middle" transform="rotate(-90 20 ' + yMid + ')">' + (isRel ? "상대도수(%)" : "도수(명)") + '</text>');
    p.push('<text class="ax-t" x="22" y="28" text-anchor="start">' + (kind === "hist" ? "히스토그램" : kind === "poly" ? "도수분포다각형" : "상대도수 그래프") + ' · 계급의 크기 ' + interval + '</text>');

    p.push('</svg>');
    return p.join("");
  }

  /* ── 전체 그리기 ─────────────────────────────── */
  function update() {
    var parsed = parseData();
    S.data = parsed.nums;
    var rawInt = parseInt(intervalInput.value, 10);
    var interval = Math.max(1, Math.min(100, Math.round(isFinite(rawInt) ? rawInt : S.interval || 10)));
    var intClamped = intervalInput.value !== "" && isFinite(rawInt) && rawInt !== interval;
    S.interval = interval;
    intOut.textContent = String(interval);
    if (intMsg) intMsg.textContent = intClamped ? "계급의 크기는 1~100 사이 정수로 맞췄어요 — " + interval + "으로 계산합니다." : "";
    dataOut.textContent = S.data.length + "개";
    var msgs = [];
    if (parsed.bad) msgs.push("숫자가 아닌 항목 " + parsed.bad + "개");
    if (parsed.outOfRange) msgs.push("0~999 밖의 값 " + parsed.outOfRange + "개");
    dataMsg.textContent = msgs.length ? msgs.join(", ") + "는 건너뛰었습니다." : "";
    saveState();

    Array.prototype.forEach.call(intQuick.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-int"), 10) === interval ? "true" : "false");
    });
    Array.prototype.forEach.call(viewSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-view") === S.view ? "true" : "false");
    });

    var calc = compute(S.data, interval);
    if (!calc) {
      stN.textContent = "0개"; stMin.textContent = "—"; stMax.textContent = "—"; stCls.textContent = "—";
      statsStage.className = "stage stats-stage pad";
      statsStage.innerHTML = '<p class="leaf-legend" style="margin:8px 2px">자료를 입력하거나 예시 버튼을 눌러 주세요.</p>';
      stageNote.textContent = "자료를 입력하면 그래프가 바로 그려집니다.";
      formulaEl.textContent = "자료를 쉼표나 공백으로 구분해 넣으세요. 예시 1·예시 2 버튼으로 교실 자료를 바로 불러올 수도 있습니다.";
      return;
    }
    if (calc.tooMany || calc.classes.length > 40) {
      var cc = calc.classCount || calc.classes.length;
      stN.textContent = calc.n + "개"; stMin.textContent = String(calc.min); stMax.textContent = String(calc.max); stCls.textContent = cc + "개";
      statsStage.className = "stage stats-stage pad";
      statsStage.innerHTML = '<p class="leaf-legend" style="margin:8px 2px;color:#a4610a">계급이 ' + cc + '개로 너무 많습니다. 계급의 크기를 더 크게 해 주세요.</p>';
      stageNote.textContent = "계급의 크기를 키우면 그래프를 보기 좋게 그릴 수 있습니다.";
      formulaEl.textContent = "";
      return;
    }

    stN.textContent = calc.n + "개";
    stMin.textContent = String(calc.min);
    stMax.textContent = String(calc.max);
    stCls.textContent = calc.classes.length + "개";

    var k = calc.classes.length;
    var rangeText = "자료 " + calc.n + "개 · 최솟값 " + calc.min + ", 최댓값 " + calc.max + " · 계급의 크기 " + interval + " → " + k + "개 계급 (" + calc.start + "~" + (calc.start + k * interval) + ")";
    var text;

    if (S.view === "leaf") {
      renderLeaf(calc);
      stageNote.textContent = "줄기와 잎 그림 — " + rangeText;
      text = "줄기와 잎 그림은 자료의 분포를 빠르게 볼 수 있는 그림입니다. 줄기는 십의 자리 이상, 잎은 일의 자리이며 잎은 작은 순서대로 늘어놓습니다. 자료 수 " + calc.n + "개, 최솟값 " + calc.min + ", 최댓값 " + calc.max + "입니다.";
    } else if (S.view === "table") {
      renderTable(calc);
      stageNote.textContent = "도수분포표 — " + rangeText;
      text = "도수분포표 — 계급의 크기 " + interval + "로 자료를 " + k + "개 계급으로 나누었습니다. 각 계급의 도수를 모두 더하면 전체 자료 수 " + calc.n + "개가 됩니다. 상대도수 = (그 계급의 도수) ÷ (전체 도수)이고, 모든 계급의 상대도수의 합은 1(100%)입니다.";
    } else if (S.view === "hist") {
      statsStage.className = "stage stats-stage flush";
      statsStage.innerHTML = chartSVG(calc, "hist");
      stageNote.textContent = "히스토그램 — " + rangeText;
      var modal = calc.classes[0];
      calc.classes.forEach(function (c) { if (c.count > modal.count) modal = c; });
      text = "히스토그램 — 가로축은 계급(값의 구간), 세로축은 도수(명)입니다. 계급의 크기가 같으므로 막대의 넓이는 도수에 비례합니다. 도수가 가장 큰 계급은 " + modal.lo + "~" + modal.hi + " (도수 " + modal.count + "명)입니다.";
    } else if (S.view === "poly") {
      statsStage.className = "stage stats-stage flush";
      statsStage.innerHTML = chartSVG(calc, "poly");
      stageNote.textContent = "도수분포다각형 — " + rangeText;
      text = "도수분포다각형 — 각 계급의 계급값과 도수를 좌표로 하는 점을 이은 그래프입니다. 양 끝은 도수가 0인 점에 이어 닫습니다. 히스토그램과 함께 보면 두 그래프의 모양이 비슷함을 알 수 있습니다.";
    } else {
      statsStage.className = "stage stats-stage flush";
      statsStage.innerHTML = chartSVG(calc, "rel");
      stageNote.textContent = "상대도수 — " + rangeText;
      text = "상대도수 — 각 계급의 도수를 전체 도수 " + calc.n + "으로 나눈 값입니다. 상대도수를 세로축으로 하면 막대의 높이가 상대도수가 되고, 모든 계급의 상대도수의 합은 1(100%)입니다.";
    }

    formulaEl.innerHTML = '<span class="answer">' + esc(text) + '</span>';
  }

  dataInput.addEventListener("input", update);
  function normalizeInterval() {
    var rawInt = parseInt(intervalInput.value, 10);
    var v = Math.max(1, Math.min(100, Math.round(isFinite(rawInt) ? rawInt : S.interval || 10)));
    intervalInput.value = String(v);
    S.interval = v;
  }
  intervalInput.addEventListener("input", update);
  intervalInput.addEventListener("change", function () { normalizeInterval(); sfx("tick"); update(); });
  intervalInput.addEventListener("blur", function () { normalizeInterval(); update(); });
  intQuick.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-int]");
    if (!b) return;
    sfx("pop");
    intervalInput.value = b.getAttribute("data-int");
    update();
  });
  viewSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-view]");
    if (!b) return;
    sfx("click");
    S.view = b.getAttribute("data-view");
    update();
  });
  ex1.addEventListener("click", function () {
    sfx("pop");
    dataInput.value = EX1.join(", ");
    intervalInput.value = "10";
    update();
  });
  ex2.addEventListener("click", function () {
    sfx("pop");
    dataInput.value = EX2.join(", ");
    intervalInput.value = "20";
    update();
  });
  maskBtn.addEventListener("click", function () {
    sfx("click");
    S.masked = !S.masked;
    maskBtn.setAttribute("aria-pressed", S.masked ? "true" : "false");
    maskBtn.textContent = S.masked ? "👁 도수 값 보이기" : "🙈 도수 값 가리기";
    if (window.ToolMask) ToolMask.set(S.masked); else document.body.classList.toggle("masked", S.masked);
    update();
  });
  resetBtn.addEventListener("click", function () {
    sfx("click");
    S.view = "hist"; S.interval = 10; S.masked = false;
    dataInput.value = EX1.join(", ");
    intervalInput.value = "10";
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 도수 값 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    update();
  });

  dataInput.value = EX1.join(", ");
  loadState();
  update();
})();
