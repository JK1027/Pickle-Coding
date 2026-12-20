/* 연립방정식 교점 실험기 — 중2 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("sysCanvas");
  var ctx = canvas.getContext("2d");
  var sysPreset = document.getElementById("sysPreset");
  var eq1Preview = document.getElementById("eq1Preview");
  var eq2Preview = document.getElementById("eq2Preview");
  var stSol = document.getElementById("stSol");
  var stD = document.getElementById("stD");
  var stCount = document.getElementById("stCount");
  var stRel = document.getElementById("stRel");
  var sysFormula = document.getElementById("sysFormula");

  var ids = ["a1", "b1", "c1", "a2", "b2", "c2"];
  var ranges = {}, outs = {};
  ids.forEach(function (k) {
    ranges[k] = document.getElementById(k + "Range");
    outs[k] = document.getElementById(k + "Out");
  });

  var PRESETS = [
    { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 },
    { a1: 2, b1: 1, c1: 7, a2: 1, b2: 1, c2: 4 },
    { a1: 1, b1: 1, c1: 1, a2: 1, b2: -1, c2: 5 },
    { a1: 2, b1: 3, c1: 12, a2: 1, b2: -1, c2: 1 },
    { a1: 1, b1: -1, c1: -1, a2: 1, b2: -1, c2: -3 },
    { a1: 1, b1: 1, c1: 3, a2: 2, b2: 2, c2: 6 },
    { a1: 1, b1: 0, c1: 2, a2: 1, b2: 1, c2: 5 }
  ];
  var S = { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 };

  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function ratInfo(num, den) {
    if (den === 0) return { text: "—", approx: "" };
    if (den < 0) { num = -num; den = -den; }
    var g = gcd(num, den);
    var n = num / g, d = den / g;
    if (d === 1) return { text: String(n), approx: "" };
    var dd = d, twos = 0, fives = 0;
    while (dd % 2 === 0) { dd /= 2; twos++; }
    while (dd % 5 === 0) { dd /= 5; fives++; }
    if (dd === 1) {
      var digits = Math.max(twos, fives);
      var s = (n / d).toFixed(digits);
      if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
      return { text: s, approx: "" };
    }
    return { text: n + "/" + d, approx: (n / d).toFixed(2) };
  }
  function termStr(c, v) {
    var ac = Math.abs(Math.round(c * 100) / 100);
    return (ac === 1 ? "" : fmt(ac)) + v;
  }
  function eqStr(aa, bb, cc) {
    var s = "";
    if (aa !== 0) s += (aa < 0 ? "-" : "") + termStr(aa, "x");
    if (bb !== 0) {
      if (!s) s += (bb < 0 ? "-" : "") + termStr(bb, "y");
      else s += (bb < 0 ? " - " : " + ") + termStr(bb, "y");
    }
    if (!s) s = "0";
    return s + " = " + fmt(cc);
  }

  function analyze() {
    var A1 = Math.round(S.a1 * 2), B1 = Math.round(S.b1 * 2), C1 = Math.round(S.c1 * 2);
    var A2 = Math.round(S.a2 * 2), B2 = Math.round(S.b2 * 2), C2 = Math.round(S.c2 * 2);
    var D = A1 * B2 - A2 * B1;
    if (D !== 0) {
      var Nx = C1 * B2 - C2 * B1;
      var Ny = A1 * C2 - A2 * C1;
      return { type: "unique", Di: D, Nx: Nx, Ny: Ny, x: Nx / D, y: Ny / D };
    }
    var z1 = (A1 === 0 && B1 === 0), z2 = (A2 === 0 && B2 === 0);
    if (z1 && z2) {
      return (C1 === 0 && C2 === 0)
        ? { type: "infinite", note: "두 방정식이 모두 0 = 0 꼴이라 모든 점이 해입니다." }
        : { type: "none", note: "한 방정식이 0 = (0이 아닌 수) 꼴이라 성립하지 않습니다." };
    }
    if (z1) {
      return C1 === 0
        ? { type: "infinite", note: "①이 0 = 0 꼴이라 ②의 직선 위 모든 점이 해입니다." }
        : { type: "none", note: "①이 0 = (0이 아닌 수) 꼴이라 해가 없습니다." };
    }
    if (z2) {
      return C2 === 0
        ? { type: "infinite", note: "②가 0 = 0 꼴이라 ①의 직선 위 모든 점이 해입니다." }
        : { type: "none", note: "②가 0 = (0이 아닌 수) 꼴이라 해가 없습니다." };
    }
    var consistent = (A1 * C2 - A2 * C1 === 0) && (B1 * C2 - B2 * C1 === 0);
    return consistent ? { type: "infinite" } : { type: "none" };
  }

  function update() {
    ids.forEach(function (k) {
      ranges[k].value = S[k];
      outs[k].textContent = fmt(S[k]);
    });
    eq1Preview.textContent = eqStr(S.a1, S.b1, S.c1);
    eq2Preview.textContent = eqStr(S.a2, S.b2, S.c2);

    var res = analyze();
    stD.textContent = fmt(Math.round((S.a1 * S.b2 - S.a2 * S.b1) * 100) / 100);

    if (res.type === "unique") {
      var rx = ratInfo(res.Nx, res.Di), ry = ratInfo(res.Ny, res.Di);
      var xs = rx.text, ys = ry.text;
      stSol.textContent = "(" + xs + ", " + ys + ")";
      stCount.textContent = "1개 (교점 1개)";
      stRel.textContent = "한 점에서 교차";
      var xf = xs + (rx.approx ? " ≈ " + rx.approx : "");
      var yf = ys + (ry.approx ? " ≈ " + ry.approx : "");
      sysFormula.textContent = "D = a₁b₂ − a₂b₁ = " + fmt(res.Di / 4) +
        " → x = (c₁b₂ − c₂b₁) ÷ D = " + xf + ", y = (a₁c₂ − a₂c₁) ÷ D = " + yf +
        ". 두 직선의 교점 (" + xs + ", " + ys + ")이 곧 연립방정식의 해입니다.";
    } else if (res.type === "none") {
      stSol.textContent = "해 없음";
      stCount.textContent = "0개 (해 없음)";
      stRel.textContent = "평행 (만나지 않음)";
      sysFormula.textContent = "D = a₁b₂ − a₂b₁ = 0이고 두 직선이 평행합니다. 만나는 점이 없으므로 해가 없습니다." + (res.note ? " " + res.note : "");
    } else {
      stSol.textContent = "무수히 많음";
      stCount.textContent = "무수히 많음";
      stRel.textContent = "일치 (같은 직선)";
      sysFormula.textContent = "D = a₁b₂ − a₂b₁ = 0이고 두 방정식이 같은 직선(일치)입니다. 직선 위의 모든 점이 해이므로 해가 무수히 많습니다." + (res.note ? " " + res.note : "");
    }
    canvas.setAttribute("aria-label", "두 직선 " + eqStr(S.a1, S.b1, S.c1) + ", " + eqStr(S.a2, S.b2, S.c2) + "의 그래프");
    draw(res);
  }

  function X(x) { return W / 2 + x * unit; }
  function Y(y) { return H / 2 - y * unit; }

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

  function badge(txt, x, y, color) {
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = '900 12px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y + 0.5);
  }

  function drawEq(aa, bb, cc, color, num) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var labelAt = null;
    if (Math.abs(bb) > 1e-9) {
      var y1 = (cc - aa * (-xHalf)) / bb, y2 = (cc - aa * xHalf) / bb;
      ctx.moveTo(X(-xHalf), Y(y1)); ctx.lineTo(X(xHalf), Y(y2));
      var lx = xHalf - 1.5;
      var ly = (cc - aa * lx) / bb;
      if (ly >= -9.4 && ly <= 9.4) labelAt = [Math.min(W - 15, Math.max(15, X(lx))), Math.min(H - 15, Math.max(15, Y(ly)))];
    } else if (Math.abs(aa) > 1e-9) {
      var xv = cc / aa;
      ctx.moveTo(X(xv), 0); ctx.lineTo(X(xv), H);
      if (xv >= -xHalf + 0.8 && xv <= xHalf - 1.2) labelAt = [Math.min(W - 15, Math.max(15, X(xv))), 15];
    } else {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = color; ctx.lineWidth = 3.7; ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
    if (labelAt) badge(num, labelAt[0], labelAt[1], color);
  }

  function label(text, x, y, color, align) {
    ctx.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = 4.5; ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function draw(res) {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);
    unit = H / 20;
    xHalf = W / (2 * unit);
    drawGrid();

    drawEq(S.a1, S.b1, S.c1, "#0b8a7a", "1");
    drawEq(S.a2, S.b2, S.c2, "#2f7fe0", "2");

    if (res && res.type === "unique") {
      var px = X(res.x), py = Y(res.y);
      if (px >= -10 && px <= W + 10 && py >= -10 && py <= H + 10) {
        ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f59f00"; ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
        var rx = ratInfo(res.Nx, res.Di), ry = ratInfo(res.Ny, res.Di);
        var txt = "(" + rx.text + ", " + ry.text + ")";
        if (px > W - 110) label(txt, px - 12, py - 16, "#a4610a", "right");
        else label(txt, px + 12, py - 16, "#a4610a", "left");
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
    update();
  }

  ids.forEach(function (k) {
    ranges[k].addEventListener("input", function () {
      S[k] = parseFloat(ranges[k].value);
      update();
    });
  });

  sysPreset.addEventListener("change", function () {
    var p = PRESETS[parseInt(sysPreset.value, 10)] || PRESETS[0];
    ids.forEach(function (k) { S[k] = p[k]; });
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();
})();
