/* 일차함수 기울기·절편 실험기 — 중2 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("linCanvas");
  var ctx = canvas.getContext("2d");
  var aRange = document.getElementById("aRange"), bRange = document.getElementById("bRange");
  var a2Range = document.getElementById("a2Range"), b2Range = document.getElementById("b2Range");
  var aOut = document.getElementById("aOut"), bOut = document.getElementById("bOut");
  var a2Out = document.getElementById("a2Out"), b2Out = document.getElementById("b2Out");
  var linPreset = document.getElementById("linPreset");
  var compareToggle = document.getElementById("compareToggle");
  var compareControls = document.getElementById("compareControls");
  var compareNote = document.getElementById("compareNote");
  var linFormula = document.getElementById("linFormula");
  var stA = document.getElementById("stA"), stB = document.getElementById("stB"), stX = document.getElementById("stX"), stSlope = document.getElementById("stSlope");

  var PRESETS = [
    { a: 1, b: 2 },
    { a: 2, b: -3 },
    { a: -1, b: 4 },
    { a: 0.5, b: 1 },
    { a: 1, b: 2, a2: 1, b2: -3, cmp: true },
    { a: 2, b: 1, a2: -0.5, b2: 3, cmp: true }
  ];

  var a = 1, b = 2, a2 = 1, b2 = -3, compare = false;
  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function poly(terms) {
    var s = "";
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (Math.abs(c) < 1e-9) return;
      var neg = c < 0, ac = Math.abs(Math.round(c * 100) / 100);
      var coef = (v !== "" && ac === 1) ? "" : fmt(ac);
      var piece = coef + v;
      if (!s) s = (neg ? "-" : "") + piece;
      else s += (neg ? " - " : " + ") + piece;
    });
    return s || "0";
  }
  function lineExpr(aa, bb) { return "y = " + poly([[aa, "x"], [bb, ""]]); }
  function X(x) { return W / 2 + x * unit; }
  function Y(y) { return H / 2 - y * unit; }

  function update() {
    aOut.textContent = fmt(a); bOut.textContent = fmt(b);
    a2Out.textContent = fmt(a2); b2Out.textContent = fmt(b2);
    aRange.value = a; bRange.value = b; a2Range.value = a2; b2Range.value = b2;

    var expr = lineExpr(a, b);
    linFormula.textContent = a === 0
      ? expr + " — 기울기가 0인 상수함수(일차함수 아님)"
      : expr + "   (기울기 " + fmt(a) + ", y절편 " + fmt(b) + ")";

    stA.textContent = fmt(a);
    stB.textContent = "(0, " + fmt(b) + ")";
    if (a === 0) {
      stX.textContent = "없음";
      stSlope.textContent = "x가 변해도 y는 " + fmt(b) + "로 일정";
    } else {
      var xint = -b / a;
      stX.textContent = "(" + fmt(xint) + ", 0)";
      if (a > 0) stSlope.textContent = "x가 1 커지면 y는 " + fmt(a) + " 증가";
      else stSlope.textContent = "x가 1 커지면 y는 " + fmt(Math.abs(a)) + " 감소";
    }

    if (compare) {
      var t;
      if (Math.abs(a - a2) < 1e-9) {
        if (Math.abs(b - b2) < 1e-9) {
          t = "두 직선 " + lineExpr(a, b) + "과 " + lineExpr(a2, b2) + "은 기울기와 절편이 모두 같아 일치합니다(같은 직선).";
        } else {
          t = "두 직선은 기울기가 " + fmt(a) + "로 같고 절편이 달라 평행합니다 — 아무리 늘여도 만나지 않습니다.";
        }
      } else {
        var ix = (b2 - b) / (a - a2);
        var iy = a * ix + b;
        t = "두 직선은 점 (" + fmt(ix) + ", " + fmt(iy) + ")에서 만납니다.";
        if (Math.abs(a * a2 + 1) < 1e-6) {
          t += " 기울기의 곱이 " + fmt(a) + " × " + fmt(a2) + " = −1이라 두 직선은 수직으로 만납니다. (심화)";
        }
      }
      compareNote.hidden = false;
      compareNote.textContent = t;
    } else {
      compareNote.hidden = true;
    }
    canvas.setAttribute("aria-label", expr + "의 그래프가 그려진 좌표평면");
    draw();
  }

  function drawGrid() {
    var gx, gy;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0) continue;
      ctx.strokeStyle = (gx % 5 === 0) ? "#d3e4ef" : "#eaf3f8";
      ctx.lineWidth = (gx % 5 === 0) ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), H); ctx.stroke();
    }
    for (gy = -10; gy <= 10; gy++) {
      if (gy === 0) continue;
      ctx.strokeStyle = (gy % 5 === 0) ? "#d3e4ef" : "#eaf3f8";
      ctx.lineWidth = (gy % 5 === 0) ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(0, Y(gy)); ctx.lineTo(W, Y(gy)); ctx.stroke();
    }
    ctx.strokeStyle = "#7b90a2"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), H); ctx.lineTo(X(0), 0); ctx.stroke();
    ctx.fillStyle = "#7b90a2";
    ctx.beginPath(); ctx.moveTo(W, Y(0)); ctx.lineTo(W - 9, Y(0) - 4.5); ctx.lineTo(W - 9, Y(0) + 4.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0) - 4.5, 9); ctx.lineTo(X(0) + 4.5, 9); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#6b7c90";
    ctx.font = '600 10.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    var step = unit < 15 ? 4 : 2;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0 || gx % step !== 0) continue;
      var tx = X(gx);
      if (tx < 10 || tx > W - 10) continue;
      ctx.fillText(String(gx), tx, Math.min(H - 15, Y(0) + 5));
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (gy = -8; gy <= 8; gy++) {
      if (gy === 0 || gy % step !== 0) continue;
      var ty = Y(gy);
      if (ty < 10 || ty > H - 10) continue;
      ctx.fillText(String(gy), Math.max(16, X(0) - 6), ty);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("x", W - 14, Y(0) + 5);
    ctx.fillText("y", X(0) + 6, 6);
  }

  function drawLine(aa, bb, color, width, dash) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var y1 = aa * (-xHalf) + bb, y2 = aa * xHalf + bb;
    ctx.moveTo(X(-xHalf), Y(y1));
    ctx.lineTo(X(xHalf), Y(y2));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.restore();
  }

  function txt(text, x, y, color, align) {
    ctx.font = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255,255,255,.94)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);
    unit = H / 20;
    xHalf = W / (2 * unit);
    drawGrid();

    if (compare) drawLine(a2, b2, "#2f7fe0", 3.2, [9, 6]);
    drawLine(a, b, "#0b8a7a", 3.9, []);

    /* 기울기 삼각형 (x가 1만큼 늘 때) */
    if (a !== 0) {
      var ax = Math.abs(b) <= 6.5 ? 0 : -b / a;
      if (!isFinite(ax)) ax = 0;
      ax = Math.max(-xHalf + 0.6, Math.min(xHalf - 1.6, ax));
      var y0 = a * ax + b, y1 = a * (ax + 1) + b;
      if (Math.abs(y0) > 8.6 || Math.abs(y1) > 8.6) {
        ax = Math.max(-xHalf + 0.6, Math.min(xHalf - 1.6, 0));
        y0 = a * ax + b; y1 = a * (ax + 1) + b;
      }
      if (Math.abs(y0) <= 10.5 && Math.abs(y1) <= 10.5) {
        var pA = [X(ax), Y(y0)], pB = [X(ax + 1), Y(y0)], pC = [X(ax + 1), Y(y1)];
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
        ctx.beginPath();
        ctx.moveTo(pA[0], pA[1]); ctx.lineTo(pB[0], pB[1]); ctx.lineTo(pC[0], pC[1]); ctx.closePath();
        ctx.fillStyle = "rgba(245,159,0,.16)"; ctx.fill();
        ctx.strokeStyle = "#e07b0c"; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]); ctx.lineJoin = "round"; ctx.stroke();
        ctx.setLineDash([]);
        if (unit < 16) {
          txt("기울기 = " + fmt(a), pB[0] + 7, (pB[1] + pC[1]) / 2, "#a4610a", "left");
        } else {
          txt("Δx = 1", (pA[0] + pB[0]) / 2, pB[1] + 14, "#a4610a", "center");
          txt("Δy = " + fmt(a), pB[0] + 7, (pB[1] + pC[1]) / 2, "#a4610a", "left");
        }
        ctx.restore();
      }
    }

    /* y절편 */
    var yInt = [X(0), Y(b)];
    if (yInt[1] >= 4 && yInt[1] <= H - 4) {
      ctx.beginPath(); ctx.arc(yInt[0], yInt[1], 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f59f00"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      var ylY = yInt[1] < 24 ? yInt[1] + 17 : yInt[1] - 14;
      txt("(0, " + fmt(b) + ")", yInt[0] - 9, ylY, "#a4610a", "right");
    }
    /* x절편 */
    if (a !== 0) {
      var xint = -b / a;
      var xPix = X(xint);
      if (xPix >= 8 && xPix <= W - 8 && Math.abs(xint) <= xHalf) {
        ctx.beginPath(); ctx.arc(xPix, Y(0), 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#0b8a7a"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
        var xl, xa, xly;
        if (a > 0) {
          xly = Y(0) + 18;
          if (xint < 0) { xl = xPix - 8; xa = "right"; } else { xl = xPix + 8; xa = "left"; }
        } else {
          xly = Y(0) - 16;
          if (xint < 0) { xl = xPix - 8; xa = "right"; } else { xl = xPix + 8; xa = "left"; }
        }
        if (xl > W - 70) { xl = xPix - 8; xa = "right"; }
        txt("(" + fmt(xint) + ", 0)", xl, xly, "#0b6b60", xa);
      }
    }
  }

  function resize() {
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(240, Math.min(cssW * 0.66, 440)));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    draw();
  }

  aRange.addEventListener("input", function () { a = parseFloat(aRange.value); update(); });
  bRange.addEventListener("input", function () { b = parseFloat(bRange.value); update(); });
  a2Range.addEventListener("input", function () { a2 = parseFloat(a2Range.value); update(); });
  b2Range.addEventListener("input", function () { b2 = parseFloat(b2Range.value); update(); });

  compareToggle.addEventListener("click", function () {
    compare = !compare;
    compareToggle.setAttribute("aria-pressed", compare ? "true" : "false");
    compareToggle.textContent = compare ? "비교 직선 숨기기" : "비교 직선 보기 (파랑)";
    compareControls.hidden = !compare;
    update();
  });

  linPreset.addEventListener("change", function () {
    var p = PRESETS[parseInt(linPreset.value, 10)] || PRESETS[0];
    a = p.a; b = p.b;
    if (p.cmp) {
      a2 = p.a2; b2 = p.b2;
      compare = true;
      compareToggle.setAttribute("aria-pressed", "true");
      compareToggle.textContent = "비교 직선 숨기기";
      compareControls.hidden = false;
    }
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();
})();
