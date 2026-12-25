/* 다각형 · 부채꼴 탐험기 — 중1 6단원 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("shapeSvg");
  var modeSeg = document.getElementById("modeSeg");
  var polyBox = document.getElementById("polyBox");
  var sectorBox = document.getElementById("sectorBox");
  var nRange = document.getElementById("nRange"), nOut = document.getElementById("nOut");
  var nQuick = document.getElementById("nQuick");
  var diagSeg = document.getElementById("diagSeg");
  var polyEx = document.getElementById("polyEx");
  var rRange = document.getElementById("rRange"), rOut = document.getElementById("rOut");
  var thRange = document.getElementById("thRange"), thOut = document.getElementById("thOut");
  var sectorEx = document.getElementById("sectorEx");
  var maskBtn = document.getElementById("maskBtn");
  var resetBtn = document.getElementById("resetBtn");
  var stageNote = document.getElementById("stageNote");
  var st1l = document.getElementById("st1l"), st1 = document.getElementById("st1");
  var st2l = document.getElementById("st2l"), st2 = document.getElementById("st2");
  var st3l = document.getElementById("st3l"), st3 = document.getElementById("st3");
  var st4l = document.getElementById("st4l"), st4 = document.getElementById("st4");
  var formula = document.getElementById("formula");

  var LETTERS = "ABCDEFGHIJKL";
  var S = { mode: "polygon", n: 5, diag: "one", r: 6, th: 90, masked: false };

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  function rad(d) { return d * Math.PI / 180; }
  function f1(v) { return Math.round(v * 10) / 10; }
  function fmtNum(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function fmtDec(n, d) {
    var p = Math.pow(10, d == null ? 2 : d);
    var v = Math.round(n * p) / p;
    return String(v).replace("-", "−");
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fracStr(num, den) {
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return "0";
    var g = gcd(num, den); num /= g; den /= g;
    if (den === 1) return fmtNum(num);
    return (num < 0 ? "−" : "") + Math.abs(num) + "/" + den;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function piCoefStr(num, den) {
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return "0";
    var g = gcd(num, den); num /= g; den /= g;
    var neg = num < 0, an = Math.abs(num);
    if (den === 1) return (neg ? "−" : "") + an;
    var d = den; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5;
    if (d === 1) return (neg ? "−" : "") + String(Math.round(an / den * 1000) / 1000);
    return (neg ? "−" : "") + an + "/" + den;
  }

  function ptsStr(list) {
    return list.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
  }
  function norm(dx, dy) {
    var L = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: dx / L, y: dy / L };
  }

  function renderPolygon() {
    var n = S.n, mode = S.diag;
    var cx = 320, cy = 244, R = 166;
    var verts = [];
    for (var i = 0; i < n; i++) {
      var a = rad(-90 + i * 360 / n);
      verts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
    }
    var parts = [];

    /* 한 꼭짓점에서 대각선: (n−2)개 삼각형으로 나누기 */
    if (mode === "one") {
      for (var t = 1; t <= n - 2; t++) {
        parts.push('<polygon points="' + ptsStr([verts[0], verts[t], verts[t + 1]]) + '" fill="' + (t % 2 ? "rgba(245,159,0,.13)" : "rgba(14,159,142,.13)") + '"/>');
      }
    }

    parts.push('<polygon class="poly" points="' + ptsStr(verts) + '"/>');

    /* 대각선 */
    if (mode === "one" && n > 3) {
      for (i = 2; i <= n - 2; i++) {
        parts.push('<line class="diag" x1="' + verts[0].x.toFixed(1) + '" y1="' + verts[0].y.toFixed(1) + '" x2="' + verts[i].x.toFixed(1) + '" y2="' + verts[i].y.toFixed(1) + '"/>');
      }
    } else if (mode === "all" && n > 3) {
      for (i = 0; i < n; i++) {
        for (var j = i + 1; j < n; j++) {
          if (j === i + 1 || (i === 0 && j === n - 1)) continue;
          parts.push('<line class="diag-all" x1="' + verts[i].x.toFixed(1) + '" y1="' + verts[i].y.toFixed(1) + '" x2="' + verts[j].x.toFixed(1) + '" y2="' + verts[j].y.toFixed(1) + '"/>');
        }
      }
    }

    /* 외각: 변을 연장한 선과 다음 변 사이의 각 */
    var extDeg = 360 / n;
    for (i = 0; i < n; i++) {
      var v = verts[i], prev = verts[(i - 1 + n) % n], next = verts[(i + 1) % n];
      var d1 = norm(v.x - prev.x, v.y - prev.y);
      var d2 = norm(next.x - v.x, next.y - v.y);
      var ex = v.x + d1.x * 30, ey = v.y + d1.y * 30;
      parts.push('<line class="ext-line" x1="' + v.x.toFixed(1) + '" y1="' + v.y.toFixed(1) + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '"/>');
      var ar = 21;
      var p1 = { x: v.x + d1.x * ar, y: v.y + d1.y * ar };
      var p2 = { x: v.x + d2.x * ar, y: v.y + d2.y * ar };
      var cross = d1.x * d2.y - d1.y * d2.x;
      var sweep = cross > 0 ? 1 : 0;
      parts.push('<path class="ext-arc" d="M ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ' A ' + ar + ' ' + ar + ' 0 0 ' + sweep + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1) + '"/>');
      if (n <= 8 || i === 0) {
        var md = norm(d1.x + d2.x, d1.y + d2.y);
        var lx = v.x + md.x * 46, ly = v.y + md.y * 46;
        parts.push('<text class="ext-l mask-hide" x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="middle">' + fmtDec(extDeg, 1) + '°</text>');
      }
    }

    /* 꼭짓점 이름 */
    for (i = 0; i < n; i++) {
      var dx = verts[i].x - cx, dy = verts[i].y - cy;
      var d = norm(dx, dy);
      var tx = verts[i].x + d.x * 22, ty = verts[i].y + d.y * 22 + 6;
      parts.push('<text class="v-l" x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle">' + LETTERS[i] + '</text>');
    }

    /* 가운데 요약 */
    parts.push('<rect x="188" y="222" width="264" height="44" rx="22" fill="rgba(255,255,255,.93)" stroke="#bfe9e1" stroke-width="1.5"/>');
    parts.push('<text class="cap mask-hide" x="320" y="250" text-anchor="middle">내각의 합 = (' + n + '−2)×180° = ' + ((n - 2) * 180) + '°</text>');

    /* 위쪽 캡션 */
    parts.push('<text class="cap" x="22" y="30">정' + n + '각형</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">한 꼭짓점 대각선 ' + (n - 3) + '개 · 전체 대각선 ' + (n * (n - 3) / 2) + '개</text>');
    parts.push('<text class="cap2" x="618" y="462" text-anchor="end" style="fill:#5b3fd0">보라색 호 = 외각 (합은 항상 360°)</text>');

    if (window.ToolMask) ToolMask.aria(svg, "정" + n + "각형. 내각의 합 " + ((n - 2) * 180) + "도, 외각의 합 360도, 대각선 " + (n * (n - 3) / 2) + "개.");
    else svg.setAttribute("aria-label", "정" + n + "각형. 내각의 합 " + ((n - 2) * 180) + "도, 외각의 합 360도, 대각선 " + (n * (n - 3) / 2) + "개.");
    svg.innerHTML = parts.join("");

    var diagTotal = n * (n - 3) / 2;
    var innerSum = (n - 2) * 180;
    var innerOne = innerSum / n;
    st1l.textContent = "내각의 합";
    st1.textContent = "(" + n + "−2)×180° = " + innerSum + "°";
    st2l.textContent = "외각의 합"; st2.textContent = "360°";
    st3l.textContent = "한 꼭짓점 대각선";
    st3.textContent = n + " − 3 = " + (n - 3) + "개";
    st4l.textContent = "전체 대각선";
    st4.textContent = n + "×" + (n - 3) + "÷2 = " + diagTotal + "개";

    stageNote.textContent = "정" + n + "각형 — 꼭짓점 " + n + "개, 변 " + n + "개. 대각선 표시를 '한 꼭짓점에서'로 두면 (n−2)개의 삼각형이 보입니다.";
    var text = "정" + n + "각형: 한 꼭짓점에서 그은 대각선 " + (n - 3) + "개가 " + n + "각형을 (" + n + "−2) = " + (n - 2) + "개의 삼각형으로 나눕니다. 삼각형의 내각의 합 180° × " + (n - 2) + " = " + innerSum + "°가 내각의 합이고, 외각의 합은 항상 360°입니다. 정" + n + "각형의 한 내각은 " + innerSum + "° ÷ " + n + " = " + fmtDec(innerOne, 1) + "°입니다.";
    formula.innerHTML = '<span class="answer">' + esc(text) + '</span>';
  }

  function ptOn(cx, cy, R, deg) {
    return { x: cx + R * Math.cos(rad(deg)), y: cy - R * Math.sin(rad(deg)) };
  }

  function renderSector() {
    var r = S.r, th = S.th;
    var cx = 210, cy = 300, R = r * 19;
    var parts = [];

    /* 전체 원(점선) */
    parts.push('<circle class="circ-dash" cx="' + cx + '" cy="' + cy + '" r="' + f1(R) + '"/>');

    if (th >= 360) {
      parts.push('<circle class="sec-fill" cx="' + cx + '" cy="' + cy + '" r="' + f1(R) + '" style="fill:rgba(245,159,0,.22);stroke:#e07b0c;stroke-width:3"/>');
      parts.push('<circle class="sec-arc" cx="' + cx + '" cy="' + cy + '" r="' + f1(R) + '"/>');
    } else {
      var p0 = ptOn(cx, cy, R, 0), p1 = ptOn(cx, cy, R, th);
      var large = th > 180 ? 1 : 0;
      parts.push('<path class="sec-fill" d="M ' + cx + ' ' + cy + ' L ' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + ' A ' + f1(R) + ' ' + f1(R) + ' 0 ' + large + ' 0 ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ' Z" stroke="#e07b0c" stroke-width="3" stroke-linejoin="round"/>');
      parts.push('<path class="sec-arc" d="M ' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + ' A ' + f1(R) + ' ' + f1(R) + ' 0 ' + large + ' 0 ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + '"/>');
      parts.push('<line class="rad" x1="' + cx + '" y1="' + cy + '" x2="' + p1.x.toFixed(1) + '" y2="' + p1.y.toFixed(1) + '"/>');
    }
    /* 첫 번째 반지름(0°) */
    parts.push('<line class="rad" x1="' + cx + '" y1="' + cy + '" x2="' + f1(cx + R) + '" y2="' + cy + '"/>');

    /* 중심각 호 */
    var ar = 36;
    if (th < 360) {
      var q1 = ptOn(cx, cy, ar, th);
      var la2 = th > 180 ? 1 : 0;
      parts.push('<path d="M ' + (cx + ar) + ' ' + cy + ' A ' + ar + ' ' + ar + ' 0 ' + la2 + ' 0 ' + q1.x.toFixed(1) + ' ' + q1.y.toFixed(1) + '" fill="none" stroke="#e07b0c" stroke-width="2.6" stroke-linecap="round"/>');
    }
    parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#334155"/>');
    parts.push('<text class="v-l" x="' + (cx - 14) + '" y="' + (cy + 22) + '" text-anchor="middle">O</text>');

    /* 라벨: r, θ, 호 */
    var rl = (cx + Math.max(R * 0.5, 62) / 1, cy + 24);
    parts.push('<text class="lbl mask-hide" x="' + (cx + Math.max(R * 0.34, 46)).toFixed(1) + '" y="' + (cy + 25) + '" text-anchor="middle" fill="#a4610a">r = ' + fmtDec(r, 1) + ' cm</text>');

    if (th < 360) {
      var mid = ptOn(cx, cy, Math.min(84, Math.max(58, R * 0.45)), th / 2);
      parts.push('<text class="lbl mask-hide" x="' + mid.x.toFixed(1) + '" y="' + (mid.y + 6).toFixed(1) + '" text-anchor="middle" fill="#a4610a">' + th + '°</text>');
      var arcMid = ptOn(cx, cy, R + 24, th / 2);
      var ax = Math.max(70, Math.min(610, arcMid.x)), ay = Math.max(26, Math.min(460, arcMid.y));
      parts.push('<text class="lbl-s mask-hide" x="' + ax.toFixed(1) + '" y="' + ay.toFixed(1) + '" text-anchor="middle" fill="#0b6b60">호의 길이 ≈ ' + fmtDec(Math.PI * r * th / 180, 2) + ' cm</text>');
    } else {
      parts.push('<text class="lbl mask-hide" x="' + cx + '" y="' + (cy - R - 16) + '" text-anchor="middle" fill="#a4610a">중심각 360° = 원 전체</text>');
      parts.push('<text class="lbl-s mask-hide" x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle" fill="#0b6b60">호의 길이 = 원둘레 ≈ ' + fmtDec(2 * Math.PI * r, 2) + ' cm</text>');
    }

    /* 오른쪽 계산 요약 패널 */
    var arcNum = Math.round(r * 2) * th, arcDen = 360; /* 2πr·θ/360 = (2rθ/360)π */
    var areaNum = Math.round(r * r * 4) * th, areaDen = 360 * 4;
    var arcCoef = piCoefStr(arcNum, arcDen);
    var areaCoef = piCoefStr(areaNum, areaDen);
    var arcVal = Math.PI * r * th / 180;
    var areaVal = Math.PI * r * r * th / 360;
    var frac = fracStr(th, 360);

    parts.push('<rect x="404" y="112" width="216" height="300" rx="20" fill="rgba(255,255,255,.94)" stroke="#cdeee7" stroke-width="1.5"/>');
    parts.push('<text class="cap" x="424" y="146">부채꼴 계산</text>');
    parts.push('<text class="cap2 mask-hide" x="424" y="178">반지름 r = ' + fmtDec(r, 1) + ' cm</text>');
    parts.push('<text class="cap2 mask-hide" x="424" y="202">중심각 θ = ' + th + '° (원의 ' + frac + ')</text>');
    parts.push('<text class="cap2" x="424" y="240" style="fill:#0b6b60">호의 길이</text>');
    parts.push('<text class="cap mask-hide" x="424" y="264">' + arcCoef + 'π ≈ ' + fmtDec(arcVal, 2) + ' cm</text>');
    parts.push('<text class="cap2" x="424" y="304" style="fill:#0b6b60">넓이</text>');
    parts.push('<text class="cap mask-hide" x="424" y="328">' + areaCoef + 'π ≈ ' + fmtDec(areaVal, 2) + ' cm²</text>');
    parts.push('<text class="cap2" x="424" y="368" style="font-size:12px">공식: 2πr × θ/360</text>');
    parts.push('<text class="cap2" x="424" y="388" style="font-size:12px">πr² × θ/360</text>');

    if (window.ToolMask) ToolMask.aria(svg, "반지름 " + r + " 센티미터, 중심각 " + th + "도인 부채꼴. 호의 길이 " + fmtDec(arcVal, 2) + " 센티미터, 넓이 " + fmtDec(areaVal, 2) + " 제곱센티미터.");
    else svg.setAttribute("aria-label", "반지름 " + r + " 센티미터, 중심각 " + th + "도인 부채꼴. 호의 길이 " + fmtDec(arcVal, 2) + " 센티미터, 넓이 " + fmtDec(areaVal, 2) + " 제곱센티미터.");
    svg.innerHTML = parts.join("");

    st1l.textContent = "호의 길이";
    st1.textContent = "2π×" + fmtDec(r, 1) + "×" + th + "/360 = " + arcCoef + "π ≈ " + fmtDec(arcVal, 2) + " cm";
    st2l.textContent = "넓이";
    st2.textContent = "π×" + fmtDec(r, 1) + "²×" + th + "/360 = " + areaCoef + "π ≈ " + fmtDec(areaVal, 2) + " cm²";
    st3l.textContent = "중심각"; st3.textContent = th + "° (원의 " + frac + ")";
    st4l.textContent = "반지름"; st4.textContent = fmtDec(r, 1) + " cm";

    stageNote.textContent = "중심각 " + th + "°는 원 전체 360°의 " + frac + "입니다. 호의 길이 = 2πr × θ/360, 넓이 = πr² × θ/360.";
    var text2 = "반지름 " + fmtDec(r, 1) + " cm, 중심각 " + th + "°인 부채꼴: 중심각이 원의 " + frac + "이므로 호의 길이는 2π×" + fmtDec(r, 1) + "×" + frac + " = " + arcCoef + "π ≈ " + fmtDec(arcVal, 2) + " cm, 넓이는 π×" + fmtDec(r, 1) + "²×" + frac + " = " + areaCoef + "π ≈ " + fmtDec(areaVal, 2) + " cm²입니다." + (th < 360 ? " 중심각을 2배로 하면 호의 길이와 넓이도 2배가 됩니다." : "");
    formula.innerHTML = '<span class="answer">' + esc(text2) + '</span>';
  }

  function update() {
    polyBox.hidden = S.mode !== "polygon";
    sectorBox.hidden = S.mode !== "sector";
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === S.mode ? "true" : "false");
    });
    nRange.value = S.n;
    nOut.textContent = S.n + "각형";
    Array.prototype.forEach.call(nQuick.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-n"), 10) === S.n ? "true" : "false");
    });
    Array.prototype.forEach.call(diagSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-diag") === S.diag ? "true" : "false");
    });
    rRange.value = S.r; rOut.textContent = fmtDec(S.r, 1) + " cm";
    thRange.value = S.th; thOut.textContent = S.th + "°";

    if (S.mode === "polygon") renderPolygon();
    else renderSector();
  }

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    sfx("click");
    S.mode = b.getAttribute("data-mode");
    update();
  });

  nRange.addEventListener("input", function () {
    var v = parseInt(nRange.value, 10);
    if (v !== S.n) sfx("tick", { pitch: 0.8 + ((v - 3) / 9) * 0.45 });
    S.n = v; update();
  });
  nQuick.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-n]");
    if (!b) return;
    sfx("pop");
    S.n = parseInt(b.getAttribute("data-n"), 10);
    update();
  });
  diagSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-diag]");
    if (!b) return;
    sfx("click");
    S.diag = b.getAttribute("data-diag");
    update();
  });
  polyEx.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-n]");
    if (!b) return;
    sfx("pop");
    S.mode = "polygon";
    S.n = parseInt(b.getAttribute("data-n"), 10);
    S.diag = b.getAttribute("data-diag") || "one";
    update();
  });

  rRange.addEventListener("input", function () {
    var v = parseFloat(rRange.value);
    if (v !== S.r) sfx("tick", { pitch: 0.8 + ((v - 1) / 9) * 0.45 });
    S.r = v; update();
  });
  thRange.addEventListener("input", function () {
    var v = parseInt(thRange.value, 10);
    if (v !== S.th) sfx("tick", { pitch: 0.8 + ((v - 10) / 350) * 0.45 });
    S.th = v; update();
  });
  sectorEx.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-r]");
    if (!b) return;
    sfx("pop");
    S.mode = "sector";
    S.r = parseFloat(b.getAttribute("data-r"));
    S.th = parseInt(b.getAttribute("data-th"), 10);
    update();
  });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    S.masked = !S.masked;
    maskBtn.setAttribute("aria-pressed", S.masked ? "true" : "false");
    maskBtn.textContent = S.masked ? "👁 식·값 보이기" : "🙈 식·값 가리기";
    if (window.ToolMask) ToolMask.set(S.masked); else document.body.classList.toggle("masked", S.masked);
  });

  resetBtn.addEventListener("click", function () {
    sfx("click");
    S.mode = "polygon"; S.n = 5; S.diag = "one"; S.r = 6; S.th = 90; S.masked = false;
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 식·값 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    update();
  });

  update();
})();
