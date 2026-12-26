/* 입체도형 · 회전체 · 겉넓이/부피 실험기 — 중1 7단원 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("solidSvg");
  var shapeSeg = document.getElementById("shapeSeg");
  var baseNBox = document.getElementById("baseNBox"), baseN = document.getElementById("baseN"), baseNOut = document.getElementById("baseNOut");
  var sideBox = document.getElementById("sideBox"), sideA = document.getElementById("sideA"), sideAOut = document.getElementById("sideAOut");
  var radiusBox = document.getElementById("radiusBox"), radiusR = document.getElementById("radiusR"), radiusROut = document.getElementById("radiusROut");
  var heightBox = document.getElementById("heightBox"), heightH = document.getElementById("heightH"), heightHOut = document.getElementById("heightHOut");
  var rotBtn = document.getElementById("rotBtn"), rotHint = document.getElementById("rotHint");
  var exSeg = document.getElementById("exSeg");
  var maskBtn = document.getElementById("maskBtn"), resetBtn = document.getElementById("resetBtn");
  var stageNote = document.getElementById("stageNote");
  var st1l = document.getElementById("st1l"), st1 = document.getElementById("st1");
  var st2l = document.getElementById("st2l"), st2 = document.getElementById("st2");
  var st3l = document.getElementById("st3l"), st3 = document.getElementById("st3");
  var st4l = document.getElementById("st4l"), st4 = document.getElementById("st4");
  var formulaEl = document.getElementById("formula");

  var CX = 310, BY = 372, UX = 22, UY = 19, KY = 0.36;
  var S = { shape: "cylinder", n: 4, a: 4, r: 3, h: 6, masked: false, rotating: false, phi: 0 };
  var rafId = null;

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  function rad(d) { return d * Math.PI / 180; }
  function f1(x) { return Math.round(x * 10) / 10; }
  function fmtNum(n) { if (Object.is(n, -0)) n = 0; return n < 0 ? "−" + Math.abs(n) : String(n); }
  function fmt(n, d) {
    var p = Math.pow(10, d == null ? 2 : d);
    var v = Math.round(n * p) / p;
    if (Object.is(v, -0)) v = 0;
    return String(v).replace("-", "−");
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function nearInt(x) { return Math.abs(x - Math.round(x)) < 1e-7; }
  function piStr(k) {
    k = Math.round(k);
    if (k === 1) return "π";
    if (k === -1) return "−π";
    if (k === 0) return "0";
    return fmtNum(k) + "π";
  }
  function piShort(c) {
    /* "9π ≈ 28.27" 또는 "≈ 19.63" */
    if (nearInt(c)) return piStr(c) + " ≈ " + fmt(Math.PI * c);
    return "≈ " + fmt(Math.PI * c);
  }
  function piExpr(c) {
    /* "= 9π ≈ 28.27" 또는 "≈ 19.63" */
    if (nearInt(c)) return "= " + piStr(c) + " ≈ " + fmt(Math.PI * c);
    return "≈ " + fmt(Math.PI * c);
  }
  function piJoin(prefix, c) {
    /* "π×3×5 = 15π ≈ 47.12" 꼴: 계수가 정수일 때만 π 표현, 아니면 근삿값 */
    if (nearInt(c)) return prefix + " = " + piStr(c) + " ≈ " + fmt(Math.PI * c);
    return prefix + " ≈ " + fmt(Math.PI * c);
  }

  function P(x, y) { return x.toFixed(1) + "," + y.toFixed(1); }
  function polygonPoints(list) { return list.map(function (p) { return P(p.x, p.y); }).join(" "); }

  function shapeBaseGeom() {
    var n = S.n;
    var Rcm = S.a / (2 * Math.sin(Math.PI / n));
    var Rpx = Math.min(Rcm * UX, 174);
    var ang0 = -Math.PI / 2 + Math.PI / n;
    var ground = [], top = [];
    var ty = BY - S.h * UY;
    for (var i = 0; i < n; i++) {
      var an = ang0 + i * 2 * Math.PI / n;
      var s = Math.sin(an);
      var g = { x: CX + Rpx * Math.cos(an), y: BY + Rpx * KY * s, s: s };
      ground.push(g);
      top.push({ x: g.x, y: g.y - S.h * UY, s: s });
    }
    return { ground: ground, top: top, ty: ty, Rpx: Rpx, Rcm: Rcm };
  }

  function drawAxis(parts, yTop, yBot, labelX, labelY) {
    parts.push('<line class="axis-l" x1="' + CX + '" y1="' + f1(yTop) + '" x2="' + CX + '" y2="' + f1(yBot) + '"/>');
    parts.push('<text class="axis-lbl" x="' + f1(labelX) + '" y="' + f1(labelY) + '">회전축</text>');
  }

  function drawHeightDim(parts, ty, by, rightEdge) {
    var xDim = Math.min(596, rightEdge + 28);
    parts.push('<line class="dim" x1="' + f1(xDim) + '" y1="' + f1(ty) + '" x2="' + f1(xDim) + '" y2="' + f1(by) + '"/>');
    parts.push('<line class="dim" x1="' + f1(xDim - 6) + '" y1="' + f1(ty) + '" x2="' + f1(xDim + 6) + '" y2="' + f1(ty) + '"/>');
    parts.push('<line class="dim" x1="' + f1(xDim - 6) + '" y1="' + f1(by) + '" x2="' + f1(xDim + 6) + '" y2="' + f1(by) + '"/>');
    var lx = xDim + 9, anchor = "start";
    if (lx > 560) { lx = xDim - 9; anchor = "end"; }
    parts.push('<text class="dim-lbl mask-hide" x="' + f1(lx) + '" y="' + f1((ty + by) / 2 + 5) + '" text-anchor="' + anchor + '">h = ' + fmt(S.h, 1) + ' cm</text>');
  }

  function drawPrism(parts) {
    var G = shapeBaseGeom();
    var g = G.ground, t = G.top, n = S.n, i, j;
    var rightEdge = CX + G.Rpx;

    /* 앞쪽 옆면 채우기 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if ((g[i].s + g[j].s) / 2 > 0) {
        parts.push('<polygon points="' + polygonPoints([g[i], g[j], t[j], t[i]]) + '" fill="rgba(14,159,142,.10)" stroke="none"/>');
      }
    }
    /* 밑면: 뒤쪽 숨은 모서리 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if (g[i].s < -0.001 && g[j].s < -0.001) {
        parts.push('<line class="edge-hid" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(g[j].x) + '" y2="' + f1(g[j].y) + '"/>');
      }
    }
    /* 뒷 꼭짓점의 세로 모서리 (숨음) */
    for (i = 0; i < n; i++) {
      if (g[i].s < -0.001) {
        parts.push('<line class="edge-hid" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(t[i].x) + '" y2="' + f1(t[i].y) + '"/>');
      }
    }
    /* 윗면 */
    parts.push('<polygon class="face-top" points="' + polygonPoints(t) + '"/>');
    /* 밑면 앞쪽 모서리 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if (!(g[i].s < -0.001 && g[j].s < -0.001)) {
        parts.push('<line class="edge" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(g[j].x) + '" y2="' + f1(g[j].y) + '"/>');
      }
    }
    /* 앞쪽 세로 모서리 */
    for (i = 0; i < n; i++) {
      if (g[i].s >= -0.001) {
        parts.push('<line class="edge" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(t[i].x) + '" y2="' + f1(t[i].y) + '"/>');
      }
    }
    drawHeightDim(parts, G.ty, BY, rightEdge);
    var byLbl = Math.min(448, BY + G.Rpx * KY + 26);
    parts.push('<text class="dim-lbl mask-hide" x="' + CX + '" y="' + f1(byLbl) + '" text-anchor="middle">밑면 한 변 a = ' + fmt(S.a, 1) + ' cm</text>');
    parts.push('<text class="cap" x="22" y="30">각기둥 (정' + n + '각기둥)</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">밑면: 정' + n + '각형 · 한 변 a = ' + fmt(S.a, 1) + ' cm · 높이 h = ' + fmt(S.h, 1) + ' cm</text>');
  }

  function drawPyramid(parts) {
    var G = shapeBaseGeom();
    var g = G.ground, n = S.n, i, j;
    var apex = { x: CX, y: G.ty };
    var rightEdge = CX + G.Rpx;

    /* 앞쪽 옆면 채우기 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if ((g[i].s + g[j].s) / 2 > 0) {
        parts.push('<polygon points="' + polygonPoints([g[i], g[j], apex]) + '" fill="rgba(14,159,142,.10)" stroke="none"/>');
      }
    }
    /* 밑면 숨은 모서리 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if (g[i].s < -0.001 && g[j].s < -0.001) {
        parts.push('<line class="edge-hid" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(g[j].x) + '" y2="' + f1(g[j].y) + '"/>');
      }
    }
    /* 뒤쪽 꼭짓점 → 꼭짓점(apex) 숨은 모서리 */
    for (i = 0; i < n; i++) {
      if (g[i].s < -0.001) {
        parts.push('<line class="edge-hid" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(apex.x) + '" y2="' + f1(apex.y) + '"/>');
      }
    }
    /* 밑면 앞쪽 모서리 */
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      if (!(g[i].s < -0.001 && g[j].s < -0.001)) {
        parts.push('<line class="edge" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(g[j].x) + '" y2="' + f1(g[j].y) + '"/>');
      }
    }
    /* 앞쪽 꼭짓점 → apex */
    for (i = 0; i < n; i++) {
      if (g[i].s >= -0.001) {
        parts.push('<line class="edge" x1="' + f1(g[i].x) + '" y1="' + f1(g[i].y) + '" x2="' + f1(apex.x) + '" y2="' + f1(apex.y) + '"/>');
      }
    }
    parts.push('<circle cx="' + apex.x + '" cy="' + f1(apex.y) + '" r="4.5" fill="#0e9f8e"/>');
    drawHeightDim(parts, G.ty, BY, rightEdge);
    var byLbl = Math.min(448, BY + G.Rpx * KY + 26);
    parts.push('<text class="dim-lbl mask-hide" x="' + CX + '" y="' + f1(byLbl) + '" text-anchor="middle">밑면 한 변 a = ' + fmt(S.a, 1) + ' cm</text>');
    parts.push('<text class="cap" x="22" y="30">각뿔 (정' + n + '각뿔)</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">밑면: 정' + n + '각형 · 한 변 a = ' + fmt(S.a, 1) + ' cm · 높이 h = ' + fmt(S.h, 1) + ' cm</text>');
  }

  function drawCylinder(parts, ty, R, ry, showGen) {
    /* 몸통 채우기 */
    parts.push('<path d="M ' + f1(CX - R) + ' ' + f1(ty) + ' L ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 0 ' + f1(CX + R) + ' ' + BY + ' L ' + f1(CX + R) + ' ' + f1(ty) + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 0 ' + f1(CX - R) + ' ' + f1(ty) + ' Z" fill="rgba(14,159,142,.11)" stroke="none"/>');
    /* 밑면 : 앞쪽 실선, 뒤쪽 점선 */
    parts.push('<path class="edge" d="M ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 0 ' + f1(CX + R) + ' ' + BY + '"/>');
    parts.push('<path class="edge-hid" d="M ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 1 ' + f1(CX + R) + ' ' + BY + '"/>');
    /* 옆선 */
    parts.push('<line class="edge" x1="' + f1(CX - R) + '" y1="' + f1(ty) + '" x2="' + f1(CX - R) + '" y2="' + BY + '"/>');
    parts.push('<line class="edge" x1="' + f1(CX + R) + '" y1="' + f1(ty) + '" x2="' + f1(CX + R) + '" y2="' + BY + '"/>');
    /* 윗면 */
    parts.push('<ellipse class="face-top" cx="' + CX + '" cy="' + f1(ty) + '" rx="' + f1(R) + '" ry="' + f1(ry) + '"/>');
    drawAxis(parts, ty - ry - 20, BY + ry + 16, CX + 8, ty - ry - 8);
    drawHeightDim(parts, ty, BY, CX + R);
    parts.push('<text class="dim-lbl mask-hide" x="' + f1(CX + R / 2) + '" y="' + f1(Math.min(448, BY + ry + 26)) + '" text-anchor="middle">r = ' + fmt(S.r, 1) + ' cm</text>');
    parts.push('<text class="cap" x="22" y="30">원기둥</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">반지름 r = ' + fmt(S.r, 1) + ' cm · 높이 h = ' + fmt(S.h, 1) + ' cm</text>');
    if (showGen) {
      var c = Math.cos(S.phi), s = Math.sin(S.phi);
      var gx = CX + R * c, gyTop = ty + R * KY * s, gyBot = BY + R * KY * s;
      parts.push('<polygon class="gen-fill" points="' + P(CX, ty) + ' ' + P(gx, gyTop) + ' ' + P(gx, gyBot) + ' ' + P(CX, BY) + '"/>');
      var deg = Math.round(((S.phi * 180 / Math.PI) % 360 + 360) % 360);
      parts.push('<text class="rot-lbl" x="22" y="72">회전각 ' + deg + '° · 주황색 직사각형이 회전축을 돌면 원기둥</text>');
    }
  }

  function drawCone(parts, ty, R, ry, showGen) {
    parts.push('<path d="M ' + CX + ' ' + f1(ty) + ' L ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 0 ' + f1(CX + R) + ' ' + BY + ' Z" fill="rgba(14,159,142,.11)" stroke="none"/>');
    parts.push('<path class="edge" d="M ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 0 ' + f1(CX + R) + ' ' + BY + '"/>');
    parts.push('<path class="edge-hid" d="M ' + f1(CX - R) + ' ' + BY + ' A ' + f1(R) + ' ' + f1(ry) + ' 0 0 1 ' + f1(CX + R) + ' ' + BY + '"/>');
    parts.push('<line class="edge" x1="' + f1(CX - R) + '" y1="' + BY + '" x2="' + CX + '" y2="' + f1(ty) + '"/>');
    parts.push('<line class="edge" x1="' + f1(CX + R) + '" y1="' + BY + '" x2="' + CX + '" y2="' + f1(ty) + '"/>');
    parts.push('<circle cx="' + CX + '" cy="' + f1(ty) + '" r="4.5" fill="#0e9f8e"/>');
    drawAxis(parts, ty - ry - 20, BY + ry + 16, CX + 8, ty - ry - 8);
    drawHeightDim(parts, ty, BY, CX + R);
    parts.push('<text class="dim-lbl mask-hide" x="' + f1(CX + R / 2) + '" y="' + f1(Math.min(448, BY + ry + 26)) + '" text-anchor="middle">r = ' + fmt(S.r, 1) + ' cm</text>');
    parts.push('<text class="cap" x="22" y="30">원뿔</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">반지름 r = ' + fmt(S.r, 1) + ' cm · 높이 h = ' + fmt(S.h, 1) + ' cm</text>');
    if (showGen) {
      var c = Math.cos(S.phi), s = Math.sin(S.phi);
      parts.push('<polygon class="gen-fill" points="' + P(CX, ty) + ' ' + P(CX, BY) + ' ' + P(CX + R * c, BY + R * KY * s) + '"/>');
      var deg = Math.round(((S.phi * 180 / Math.PI) % 360 + 360) % 360);
      parts.push('<text class="rot-lbl" x="22" y="72">회전각 ' + deg + '° · 주황색 직각삼각형이 회전축을 돌면 원뿔</text>');
    }
  }

  function drawSphere(parts, showGen) {
    var cy = 232, R = Math.min(S.r * UX, 170);
    parts.push('<defs><radialGradient id="sphGrad" cx="35%" cy="28%" r="78%"><stop offset="0%" stop-color="#e6fff9"/><stop offset="55%" stop-color="#a9e9dc"/><stop offset="100%" stop-color="#4bbbaa"/></radialGradient></defs>');
    parts.push('<circle cx="' + CX + '" cy="' + cy + '" r="' + f1(R) + '" fill="url(#sphGrad)" stroke="#0e9f8e" stroke-width="2.6"/>');
    var ryE = R * 0.3;
    parts.push('<path class="edge" d="M ' + f1(CX - R) + ' ' + cy + ' A ' + f1(R) + ' ' + f1(ryE) + ' 0 0 0 ' + f1(CX + R) + ' ' + cy + '"/>');
    parts.push('<path class="edge-hid" d="M ' + f1(CX - R) + ' ' + cy + ' A ' + f1(R) + ' ' + f1(ryE) + ' 0 0 1 ' + f1(CX + R) + ' ' + cy + '"/>');
    drawAxis(parts, cy - R - 26, cy + R + 22, CX + 8, cy - R - 14);
    parts.push('<line class="dim" x1="' + CX + '" y1="' + cy + '" x2="' + f1(CX + R) + '" y2="' + cy + '"/>');
    parts.push('<text class="dim-lbl mask-hide" x="' + f1(CX + R / 2) + '" y="' + (cy - 8) + '" text-anchor="middle">r = ' + fmt(S.r, 1) + ' cm</text>');
    parts.push('<text class="cap" x="22" y="30">구</text>');
    parts.push('<text class="cap2 mask-hide" x="22" y="50">반지름 r = ' + fmt(S.r, 1) + ' cm</text>');
    if (showGen) {
      var c = Math.cos(S.phi);
      var rx = R * Math.abs(c);
      if (rx < 1) {
        parts.push('<line x1="' + CX + '" y1="' + (cy - R) + '" x2="' + CX + '" y2="' + (cy + R) + '" stroke="#e07b0c" stroke-width="2.6" stroke-linecap="round"/>');
      } else {
        parts.push('<path class="gen-fill" d="M ' + CX + ' ' + (cy - R) + ' A ' + f1(rx) + ' ' + R + ' 0 0 ' + (c >= 0 ? 1 : 0) + ' ' + CX + ' ' + (cy + R) + ' Z"/>');
      }
      var deg = Math.round(((S.phi * 180 / Math.PI) % 360 + 360) % 360);
      parts.push('<text class="rot-lbl" x="22" y="442">회전각 ' + deg + '° · 주황색 반원이 지름(회전축)을 돌면 구</text>');
    }
  }

  function drawSolid() {
    var parts = [];
    var sh = S.shape;
    if (sh === "prism") {
      drawPrism(parts);
    } else if (sh === "pyramid") {
      drawPyramid(parts);
    } else if (sh === "cylinder") {
      var R = Math.min(S.r * UX, 172), ry = R * KY, ty = BY - S.h * UY;
      drawCylinder(parts, ty, R, ry, true);
    } else if (sh === "cone") {
      var R2 = Math.min(S.r * UX, 172), ry2 = R2 * KY, ty2 = BY - S.h * UY;
      drawCone(parts, ty2, R2, ry2, true);
    } else {
      drawSphere(parts, true);
    }
    var solidAria = shapeName(sh) + " 그림. " + statsTextForLabel();
    if (window.ToolMask) ToolMask.aria(svg, solidAria); else svg.setAttribute("aria-label", solidAria);
    svg.innerHTML = parts.join("");
  }

  function shapeName(sh) {
    return { prism: "각기둥", cylinder: "원기둥", pyramid: "각뿔", cone: "원뿔", sphere: "구" }[sh] || sh;
  }
  function statsTextForLabel() { return S.shape === "sphere" ? "겉넓이와 부피" : "밑넓이, 옆넓이, 겉넓이, 부피"; }

  function lines(arr) {
    return '<span class="answer">' + arr.map(function (t) { return '<span class="f-line">' + esc(t) + '</span>'; }).join("") + '</span>';
  }

  function renderStats() {
    var sh = S.shape;
    var n = S.n, a = S.a, r = S.r, h = S.h;
    var tanN = Math.tan(Math.PI / n);
    var base, lat, total, vol, linesArr;
    var s1t, s2t, s3t, s4t;

    if (sh === "prism") {
      base = n * a * a / (4 * tanN);
      var perim = n * a;
      lat = perim * h;
      total = 2 * base + lat;
      vol = base * h;
      s1t = fmt(base) + " cm²"; s2t = fmt(lat) + " cm²"; s3t = fmt(total) + " cm²"; s4t = fmt(vol) + " cm³";
      linesArr = [
        "밑넓이 = n×a² ÷ (4 tan(π/n)) = " + n + "×" + fmt(a, 1) + "² ÷ (4×tan" + fmt(180 / n, 1) + "°) ≈ " + fmt(base) + " cm²",
        "옆넓이 = (밑면의 둘레) × h = " + fmt(perim) + " × " + fmt(h, 1) + " = " + fmt(lat) + " cm²",
        "겉넓이 = 2×밑넓이 + 옆넓이 = 2×" + fmt(base) + " + " + fmt(lat) + " = " + fmt(total) + " cm²",
        "부피 = 밑넓이 × h = " + fmt(base) + " × " + fmt(h, 1) + " = " + fmt(vol) + " cm³"
      ];
      st1l.textContent = "밑넓이"; st2l.textContent = "옆넓이"; st3l.textContent = "겉넓이"; st4l.textContent = "부피";
      stageNote.textContent = "각기둥 — 위아래 밑면이 서로 평행하고 합동입니다. 옆넓이는 (밑면의 둘레)×높이, 부피는 밑넓이×높이입니다. (각기둥은 회전체가 아닙니다)";
    } else if (sh === "cylinder") {
      var bC = r * r, lC = 2 * r * h, tC = 2 * r * r + 2 * r * h, vC = r * r * h;
      s1t = piShort(bC) + " cm²"; s2t = piShort(lC) + " cm²"; s3t = piShort(tC) + " cm²"; s4t = piShort(vC) + " cm³";
      linesArr = [
        "밑넓이 = πr² = π×" + fmt(r, 1) + "² " + piExpr(bC) + " cm²",
        "옆넓이 = 2πrh = 2π×" + fmt(r, 1) + "×" + fmt(h, 1) + " " + piExpr(lC) + " cm²",
        "겉넓이 = 2πr² + 2πrh = 2πr(r + h) " + piExpr(tC) + " cm²",
        "부피 = πr²h = π×" + fmt(r, 1) + "²×" + fmt(h, 1) + " " + piExpr(vC) + " cm³"
      ];
      st1l.textContent = "밑넓이"; st2l.textContent = "옆넓이"; st3l.textContent = "겉넓이"; st4l.textContent = "부피";
      stageNote.textContent = "원기둥 — 직사각형이 회전축을 중심으로 한 바퀴 돌면 만들어지는 회전체입니다. 회전 재생을 눌러 보세요.";
    } else if (sh === "pyramid") {
      base = n * a * a / (4 * tanN);
      var apo = a / (2 * tanN);
      var slant = Math.sqrt(h * h + apo * apo);
      var perim2 = n * a;
      lat = 0.5 * perim2 * slant;
      total = base + lat;
      vol = base * h / 3;
      s1t = fmt(base) + " cm²"; s2t = fmt(lat) + " cm²"; s3t = fmt(total) + " cm²"; s4t = fmt(vol) + " cm³";
      linesArr = [
        "밑넓이 = n×a² ÷ (4 tan(π/n)) = " + n + "×" + fmt(a, 1) + "² ÷ (4×tan" + fmt(180 / n, 1) + "°) ≈ " + fmt(base) + " cm²",
        "옆면의 높이 l = √(h² + (밑면 중심까지 거리)²) = √(" + fmt(h, 1) + "² + " + fmt(apo) + "²) ≈ " + fmt(slant) + " cm",
        "옆넓이 = ½ × (밑면의 둘레) × l = ½ × " + fmt(perim2) + " × " + fmt(slant) + " ≈ " + fmt(lat) + " cm²",
        "겉넓이 = 밑넓이 + 옆넓이 = " + fmt(base) + " + " + fmt(lat) + " ≈ " + fmt(total) + " cm²",
        "부피 = ⅓ × 밑넓이 × h = ⅓ × " + fmt(base) + " × " + fmt(h, 1) + " = " + fmt(vol) + " cm³"
      ];
      st1l.textContent = "밑넓이"; st2l.textContent = "옆넓이"; st3l.textContent = "겉넓이"; st4l.textContent = "부피";
      stageNote.textContent = "각뿔 — 밑면과 꼭짓점을 이은 입체도형입니다. 부피는 같은 밑면·높이를 가진 기둥의 ⅓입니다. (각뿔은 회전체가 아닙니다)";
    } else if (sh === "cone") {
      var l = Math.sqrt(r * r + h * h);
      var bC2 = r * r, lC2 = r * l, tC2 = r * r + r * l, vC2 = r * r * h / 3;
      s1t = piShort(bC2) + " cm²";
      s2t = piShort(lC2) + " cm²";
      s3t = piShort(tC2) + " cm²";
      s4t = piShort(vC2) + " cm³";
      linesArr = [
        "모선 l = √(r² + h²) = √(" + fmt(r, 1) + "² + " + fmt(h, 1) + "²) = " + fmt(l) + " cm",
        "밑넓이 = πr² = π×" + fmt(r, 1) + "² " + piExpr(bC2) + " cm²",
        "옆넓이 = πrl = " + piJoin("π×" + fmt(r, 1) + "×" + fmt(l), lC2) + " cm²",
        "겉넓이 = πr² + πrl = " + piJoin("π×(" + fmt(r, 1) + "² + " + fmt(r, 1) + "×" + fmt(l) + ")", tC2) + " cm²",
        "부피 = ⅓πr²h = " + piJoin("⅓π×" + fmt(r, 1) + "²×" + fmt(h, 1), vC2) + " cm³"
      ];
      st1l.textContent = "밑넓이"; st2l.textContent = "옆넓이"; st3l.textContent = "겉넓이"; st4l.textContent = "부피";
      stageNote.textContent = "원뿔 — 직각삼각형이 회전축을 중심으로 한 바퀴 돌면 만들어지는 회전체입니다. 모선 l은 원뿔의 옆면을 자른 선분입니다.";
    } else {
      var totC = 4 * r * r, vC3 = 4 * r * r * r / 3;
      s1t = "—"; s2t = "—"; s3t = piShort(totC) + " cm²"; s4t = piShort(vC3) + " cm³";
      linesArr = [
        "겉넓이 = 4πr² = 4π×" + fmt(r, 1) + "² " + piExpr(totC) + " cm²",
        "부피 = (4/3)πr³ = (4/3)π×" + fmt(r, 1) + "³ " + piExpr(vC3) + " cm³",
        "구는 반원이 지름(회전축)을 중심으로 한 바퀴 돌면서 만드는 회전체입니다."
      ];
      st1l.textContent = "밑넓이"; st2l.textContent = "옆넓이"; st3l.textContent = "겉넓이"; st4l.textContent = "부피";
      stageNote.textContent = "구 — 반원이 지름을 회전축으로 한 바퀴 돌면 만들어지는 회전체입니다. 어느 방향에서 봐도 반지름이 같습니다.";
    }

    st1.textContent = s1t; st2.textContent = s2t; st3.textContent = s3t; st4.textContent = s4t;
    formulaEl.innerHTML = lines(linesArr);
  }

  function syncControls() {
    var sh = S.shape;
    Array.prototype.forEach.call(shapeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-shape") === sh ? "true" : "false");
    });
    var isPoly = sh === "prism" || sh === "pyramid";
    var isRound = sh === "cylinder" || sh === "cone";
    baseNBox.hidden = !isPoly;
    sideBox.hidden = !isPoly;
    radiusBox.hidden = isPoly;
    heightBox.hidden = sh === "sphere";
    baseN.value = S.n; baseNOut.textContent = S.n + "각형";
    sideA.value = S.a; sideAOut.textContent = fmt(S.a, 1) + " cm";
    radiusR.value = S.r; radiusROut.textContent = fmt(S.r, 1) + " cm";
    heightH.value = S.h; heightHOut.textContent = fmt(S.h, 1) + " cm";

    var canRotate = !isPoly;
    rotBtn.hidden = !canRotate;
    rotBtn.setAttribute("aria-pressed", S.rotating ? "true" : "false");
    rotBtn.textContent = S.rotating ? "⏸ 회전 멈춤" : "▶ 회전 재생";
    rotHint.textContent = canRotate
      ? "빨간 점선이 회전축입니다. 회전을 누르면 주황색 평면도형이 회전축을 중심으로 돌며 " + shapeName(sh) + "이(가) 됩니다."
      : "각기둥·각뿔은 회전체가 아닙니다. 원기둥·원뿔·구를 골라 회전 미리보기를 볼 수 있어요.";
  }

  function renderAll() {
    syncControls();
    renderStats();
    drawSolid();
  }

  function loop() {
    if (!S.rotating) { rafId = null; return; }
    S.phi += 0.045;
    drawSolid();
    rafId = window.requestAnimationFrame(loop);
  }

  shapeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-shape]");
    if (!b) return;
    var sh = b.getAttribute("data-shape");
    if (sh === S.shape) return;
    sfx("click");
    S.shape = sh;
    S.rotating = false;
    renderAll();
  });

  baseN.addEventListener("input", function () { var v = parseInt(baseN.value, 10); if (v !== S.n) sfx("tick", { pitch: 0.8 + (v - 3) * 0.06 }); S.n = v; renderAll(); });
  sideA.addEventListener("input", function () { var v = parseFloat(sideA.value); if (v !== S.a) sfx("tick", { pitch: 0.8 + (v - 1) / 9 * 0.4 }); S.a = v; renderAll(); });
  radiusR.addEventListener("input", function () { var v = parseFloat(radiusR.value); if (v !== S.r) sfx("tick", { pitch: 0.8 + (v - 1) / 7 * 0.4 }); S.r = v; renderAll(); });
  heightH.addEventListener("input", function () { var v = parseFloat(heightH.value); if (v !== S.h) sfx("tick", { pitch: 0.8 + (v - 1) / 11 * 0.4 }); S.h = v; renderAll(); });

  rotBtn.addEventListener("click", function () {
    if (S.shape === "prism" || S.shape === "pyramid") return;
    sfx(S.rotating ? "click" : "pop");
    S.rotating = !S.rotating;
    rotBtn.setAttribute("aria-pressed", S.rotating ? "true" : "false");
    rotBtn.textContent = S.rotating ? "⏸ 회전 멈춤" : "▶ 회전 재생";
    if (S.rotating) {
      if (!rafId) rafId = window.requestAnimationFrame(loop);
    }
  });

  exSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-ex]");
    if (!b) return;
    sfx("pop");
    var ex = b.getAttribute("data-ex");
    S.rotating = false;
    if (ex === "cyl") { S.shape = "cylinder"; S.r = 3; S.h = 5; }
    else if (ex === "cone") { S.shape = "cone"; S.r = 3; S.h = 4; }
    else if (ex === "sph") { S.shape = "sphere"; S.r = 3; }
    else if (ex === "pri") { S.shape = "prism"; S.n = 4; S.a = 4; S.h = 6; }
    else if (ex === "pyr") { S.shape = "pyramid"; S.n = 3; S.a = 5; S.h = 6; }
    renderAll();
  });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    S.masked = !S.masked;
    maskBtn.setAttribute("aria-pressed", S.masked ? "true" : "false");
    maskBtn.textContent = S.masked ? "👁 공식·값 보이기" : "🙈 공식·값 가리기";
    if (window.ToolMask) ToolMask.set(S.masked); else document.body.classList.toggle("masked", S.masked);
  });

  resetBtn.addEventListener("click", function () {
    sfx("click");
    S.shape = "cylinder"; S.n = 4; S.a = 4; S.r = 3; S.h = 6;
    S.rotating = false; S.phi = 0; S.masked = false;
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 공식·값 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    renderAll();
  });

  renderAll();
})();
