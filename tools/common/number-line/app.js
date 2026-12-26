/* 수직선 실험기 — 공통 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("lineSvg");
  var aRange = document.getElementById("aRange");
  var bRange = document.getElementById("bRange");
  var aOut = document.getElementById("aOut");
  var bOut = document.getElementById("bOut");
  var presets = document.getElementById("presets");

  var PAD = 70, USABLE = 860, Y = 140, MIN = -10, MAX = 10;
  var A = -3, B = 5;
  var active = null;
  var LS_KEY = "pickle-number-line";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  function saveState() {
    try { window.localStorage.setItem(LS_KEY, JSON.stringify({ a: A, b: B })); } catch (e) {}
  }
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o) return;
      var a = parseFloat(o.a), b = parseFloat(o.b);
      if (isFinite(a) && a >= MIN && a <= MAX) A = Math.round(a * 2) / 2;
      if (isFinite(b) && b >= MIN && b <= MAX) B = Math.round(b * 2) / 2;
    } catch (e) {}
  }
  function pitchOf(v) { return 0.8 + ((v - MIN) / (MAX - MIN)) * 0.45; }

  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function paren(n) { return n < 0 ? "(" + fmt(n) + ")" : fmt(n); }
  function X(v) { return PAD + (v - MIN) / (MAX - MIN) * USABLE; }
  function clampX(px, narrow) {
    var lo = narrow ? 115 : 68;
    var hi = narrow ? 885 : 932;
    return Math.min(hi, Math.max(lo, px));
  }

  function render() {
    var narrow = window.innerWidth <= 620;
    svg.classList.toggle("narrow", narrow);
    var xA = X(A), xB = X(B);
    var dist = Math.abs(B - A);
    var midV = (A + B) / 2;
    var parts = [];

    /* 수직선 본선 + 화살표 */
    parts.push('<line x1="36" y1="' + Y + '" x2="964" y2="' + Y + '" stroke="#334155" stroke-width="4.5" stroke-linecap="round"/>');
    parts.push('<polygon points="980,' + Y + ' 960,' + (Y - 11) + ' 960,' + (Y + 11) + '" fill="#334155"/>');
    parts.push('<polygon points="20,' + Y + ' 40,' + (Y - 11) + ' 40,' + (Y + 11) + '" fill="#334155"/>');

    /* 눈금 */
    for (var i = -20; i <= 20; i++) {
      var v = i / 2;
      var x = X(v);
      var isInt = (i % 2 === 0);
      parts.push('<line x1="' + x + '" y1="' + Y + '" x2="' + x + '" y2="' + (isInt ? 118 : 129) + '" stroke="' + (isInt ? "#51677c" : "#93a7b8") + '" stroke-width="' + (isInt ? 3 : 2) + '"/>');
      if (isInt) {
        if (narrow && (i / 2) % 2 !== 0) continue; /* 좁은 화면에서는 짝수 눈금만 숫자로 표시 */
        if (Math.abs(v - A) < 0.42 || Math.abs(v - B) < 0.42) continue; /* 마커 라벨과 겹치지 않게 */
        if (dist > 0.01 && Math.abs(v - midV) < (narrow ? 3.2 : 0.95)) continue; /* 거리 괄호 라벨과 겹치지 않게 */
        parts.push('<text class="tick-label" x="' + x + '" y="176" text-anchor="middle"' + (v === 0 ? ' fill="#0b8a7a" font-weight="900"' : "") + '>' + fmt(v) + '</text>');
      }
    }

    /* 두 점 사이 구간 강조 */
    if (dist > 0.01) {
      parts.push('<line x1="' + xA + '" y1="' + Y + '" x2="' + xB + '" y2="' + Y + '" stroke="#f7c66b" stroke-width="14" stroke-linecap="round" opacity=".65"/>');
    }

    /* 거리 괄호 */
    if (dist > 0.01) {
      var lx = Math.min(xA, xB), rx = Math.max(xA, xB);
      var my = 220;
      parts.push('<line x1="' + (lx + 8) + '" y1="' + my + '" x2="' + (rx - 8) + '" y2="' + my + '" stroke="#b45309" stroke-width="3.2" stroke-dasharray="7 6"/>');
      parts.push('<polygon points="' + lx + ',' + my + ' ' + (lx + 16) + ',' + (my - 8) + ' ' + (lx + 16) + ',' + (my + 8) + '" fill="#b45309"/>');
      parts.push('<polygon points="' + rx + ',' + my + ' ' + (rx - 16) + ',' + (my - 8) + ' ' + (rx - 16) + ',' + (my + 8) + '" fill="#b45309"/>');
      parts.push('<text class="val-label" x="' + clampX((lx + rx) / 2, narrow) + '" y="' + (my - 16) + '" text-anchor="middle" fill="#a85a08">|B − A| = ' + fmt(dist) + '</text>');
    }

    /* A 마커 (위) */
    parts.push('<g class="handle" data-handle="A">' +
      '<line x1="' + xA + '" y1="' + Y + '" x2="' + xA + '" y2="113" stroke="#0b8a7a" stroke-width="3.4" stroke-dasharray="6 6"/>' +
      '<circle cx="' + xA + '" cy="82" r="66" fill="transparent"/>' +
      '<circle class="hdot" cx="' + xA + '" cy="82" fill="#0b8a7a" stroke="#ffffff" stroke-width="5"/>' +
      '<text class="hlabel" x="' + xA + '" y="90" text-anchor="middle">A</text>' +
      '<text class="val-label" x="' + clampX(xA, narrow) + '" y="40" text-anchor="middle" fill="#0b6b60">A = ' + fmt(A) + '</text>' +
      '</g>');

    /* B 마커 (아래) */
    parts.push('<g class="handle" data-handle="B">' +
      '<line x1="' + xB + '" y1="' + Y + '" x2="' + xB + '" y2="226" stroke="#f0801a" stroke-width="3.4" stroke-dasharray="6 6"/>' +
      '<circle cx="' + xB + '" cy="256" r="66" fill="transparent"/>' +
      '<circle class="hdot" cx="' + xB + '" cy="256" fill="#f0801a" stroke="#ffffff" stroke-width="5"/>' +
      '<text class="hlabel" x="' + xB + '" y="264" text-anchor="middle">B</text>' +
      '<text class="val-label" x="' + clampX(xB, narrow) + '" y="310" text-anchor="middle" fill="#b45309">B = ' + fmt(B) + '</text>' +
      '</g>');

    svg.innerHTML = parts.join("");
    svg.setAttribute("aria-label", "수직선 위 점 A는 " + fmt(A) + ", 점 B는 " + fmt(B) + ". 두 점 사이 거리는 " + fmt(dist) + ", 중점은 " + fmt((A + B) / 2) + ".");
  }

  function update() {
    aRange.value = A; bRange.value = B;
    aOut.textContent = fmt(A); bOut.textContent = fmt(B);
    document.getElementById("stA").textContent = fmt(A);
    document.getElementById("stB").textContent = fmt(B);
    var rel;
    if (A < B) rel = fmt(A) + " < " + fmt(B);
    else if (A > B) rel = fmt(A) + " > " + fmt(B);
    else rel = fmt(A) + " = " + fmt(B) + " (같은 수)";
    document.getElementById("stRel").textContent = rel;
    document.getElementById("stAbs").textContent = fmt(Math.abs(A)) + ", " + fmt(Math.abs(B));
    var dist = Math.abs(B - A);
    document.getElementById("stDist").textContent = fmt(dist);
    document.getElementById("stMid").textContent = fmt((A + B) / 2);
    document.getElementById("stOpp").textContent = fmt(-A);
    document.getElementById("nlFormula").textContent =
      "거리 = |B − A| = |" + fmt(B) + " − " + paren(A) + "| = " + fmt(dist) +
      " · 중점 = (A + B) ÷ 2 = (" + fmt(A) + " + " + fmt(B) + ") ÷ 2 = " + fmt((A + B) / 2);
    render();
  }

  function setPresetPressed(btn) {
    Array.prototype.forEach.call(presets.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
  }

  aRange.addEventListener("input", function () {
    var v = parseFloat(aRange.value);
    if (v !== A) { sfx("tick", { pitch: pitchOf(v) }); saveState(); }
    A = v; setPresetPressed(null); update();
  });
  bRange.addEventListener("input", function () {
    var v = parseFloat(bRange.value);
    if (v !== B) { sfx("tick", { pitch: pitchOf(v) }); saveState(); }
    B = v; setPresetPressed(null); update();
  });
  presets.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-a]");
    if (!btn) return;
    sfx("pop");
    A = parseFloat(btn.getAttribute("data-a"));
    B = parseFloat(btn.getAttribute("data-b"));
    setPresetPressed(btn);
    saveState();
    update();
  });

  function valueFromEvent(e) {
    var r = svg.getBoundingClientRect();
    var svgX = (e.clientX - r.left) / r.width * 1000;
    var v = (svgX - PAD) / USABLE * (MAX - MIN) + MIN;
    v = Math.round(v * 2) / 2;
    return Math.min(MAX, Math.max(MIN, v));
  }

  svg.addEventListener("pointerdown", function (e) {
    var g = e.target.closest ? e.target.closest("[data-handle]") : null;
    var v = valueFromEvent(e);
    if (g) active = g.getAttribute("data-handle");
    else active = (Math.abs(v - A) <= Math.abs(v - B)) ? "A" : "B";
    if (svg.setPointerCapture) { try { svg.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
    if (active === "A") { A = v; } else { B = v; }
    sfx("tick", { pitch: pitchOf(v) });
    setPresetPressed(null);
    update();
  });
  svg.addEventListener("pointermove", function (e) {
    if (!active) return;
    var v = valueFromEvent(e);
    if (active === "A" && v === A) return;
    if (active === "B" && v === B) return;
    if (active === "A") A = v; else B = v;
    sfx("tick", { pitch: pitchOf(v) });
    update();
  });
  function endDrag() { active = null; saveState(); }
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);
  window.addEventListener("resize", function () { render(); });

  loadState();
  update();
})();
