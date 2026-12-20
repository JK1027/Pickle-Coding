/* 닮음 · 합동 탐험실 — 중2 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("simCanvas");
  var ctx = canvas.getContext("2d");
  var kRange = document.getElementById("kRange");
  var kOut = document.getElementById("kOut");
  var presets = document.getElementById("presets");
  var stRatio = document.getElementById("stRatio");
  var stPerim = document.getElementById("stPerim");
  var stArea = document.getElementById("stArea");
  var simFormula = document.getElementById("simFormula");
  var sideRows = document.getElementById("sideRows");
  var angleRows = document.getElementById("angleRows");
  var criteria = document.getElementById("criteria");

  var A = { x: 0, y: 0 }, B = { x: 6, y: 0 }, C = { x: 2, y: 4 };
  var DX = 10.5;
  var k = 1.5;
  var W = 0, H = 0, DPR = 1, unit = 20, ox = 0, oy = 0;
  var VIEW = { xmin: -1.5, xmax: 27.5, ymin: -1.5, ymax: 12 };

  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function dist(p, q) { return Math.hypot(q.x - p.x, q.y - p.y); }
  function angleAt(P, Q, R) {
    var ux = Q.x - P.x, uy = Q.y - P.y, vx = R.x - P.x, vy = R.y - P.y;
    var c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
    c = Math.max(-1, Math.min(1, c));
    return Math.acos(c) * 180 / Math.PI;
  }
  function img() {
    return {
      A: { x: DX, y: 0 },
      B: { x: DX + k * B.x, y: 0 },
      C: { x: DX + k * C.x, y: k * C.y }
    };
  }
  function X(x) { return ox + x * unit; }
  function Y(y) { return oy - y * unit; }

  var S = {
    AB: dist(A, B), BC: dist(B, C), CA: dist(C, A),
    aA: angleAt(A, B, C), aB: angleAt(B, C, A), aC: angleAt(C, A, B)
  };

  function update() {
    kOut.textContent = fmt(k);
    kRange.value = k;
    Array.prototype.forEach.call(presets.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseFloat(b.getAttribute("data-k")) === k ? "true" : "false");
    });
    stRatio.textContent = "1 : " + fmt(k);
    stPerim.textContent = "1 : " + fmt(k);
    stArea.textContent = "1 : " + fmt(k * k);

    var sides = [["AB", "A′B′", S.AB], ["BC", "B′C′", S.BC], ["CA", "C′A′", S.CA]];
    sideRows.innerHTML = sides.map(function (s) {
      return '<tr><td class="left">' + s[0] + " ↔ " + s[1] + "</td><td>" + fmt(s[2]) + "</td><td>" + fmt(s[2] * k) + '</td><td class="hi">1 : ' + fmt(k) + "</td></tr>";
    }).join("");

    var angles = [["∠A", "∠A′", S.aA], ["∠B", "∠B′", S.aB], ["∠C", "∠C′", S.aC]];
    angleRows.innerHTML = angles.map(function (a) {
      return '<tr><td class="left">' + a[0] + " ↔ " + a[1] + "</td><td>" + fmt(a[2]) + "°</td><td>" + fmt(a[2]) + '°</td><td class="hi">같음 ✓</td></tr>';
    }).join("");

    var isCong = Math.abs(k - 1) < 1e-9;
    if (isCong) {
      simFormula.textContent = "△ABC ≡ △A′B′C′ (합동) — 닮음비가 1이라 세 변의 길이와 세 각의 크기가 모두 같습니다. SSS 합동, SAS 합동, ASA 합동 조건을 모두 만족해요.";
    } else {
      simFormula.textContent = "△ABC ∽ △A′B′C′ (닮음비 1 : " + fmt(k) + ") — AB : A′B′ = " + fmt(S.AB) + " : " + fmt(S.AB * k) +
        " = 1 : " + fmt(k) + "이고, ∠A = ∠A′ = " + fmt(S.aA) + "°처럼 대응각은 크기가 그대로입니다.";
    }

    var crit = [];
    crit.push({ t: "SSS 닮음", d: "세 쌍의 대응변의 비가 모두 <b>1 : " + fmt(k) + "</b>로 같습니다. AB : A′B′ = BC : B′C′ = CA : C′A′ = 1 : " + fmt(k) });
    crit.push({ t: "SAS 닮음", d: "두 쌍의 대응변의 비가 1 : " + fmt(k) + "로 같고, 그 끼인각 ∠B = ∠B′ = <b>" + fmt(S.aB) + "°</b>로 같습니다." });
    crit.push({ t: "AA 닮음", d: "두 쌍의 대응각이 같습니다. ∠A = ∠A′ = <b>" + fmt(S.aA) + "°</b>, ∠B = ∠B′ = <b>" + fmt(S.aB) + "°</b> (그러면 ∠C = ∠C′도 자동으로 같음)" });
    if (isCong) {
      crit.push({ t: "SSS 합동", d: "세 변의 길이가 각각 같습니다. AB = A′B′ = <b>" + fmt(S.AB) + "</b>, BC = B′C′ = <b>" + fmt(S.BC) + "</b>, CA = C′A′ = <b>" + fmt(S.CA) + "</b>" });
      crit.push({ t: "SAS 합동", d: "AB = A′B′ = " + fmt(S.AB) + ", ∠A = ∠A′ = " + fmt(S.aA) + "°, CA = C′A′ = " + fmt(S.CA) + " — 두 변과 그 끼인각이 같습니다." });
      crit.push({ t: "ASA 합동", d: "∠A = ∠A′ = " + fmt(S.aA) + "°, AB = A′B′ = " + fmt(S.AB) + ", ∠B = ∠B′ = " + fmt(S.aB) + " — 한 변과 그 양 끝각이 같습니다." });
    } else {
      crit.push({ t: "합동 확인", d: "닮음비 k를 <b>1</b>로 맞추면 △ABC와 △A′B′C′가 완전히 포개져 합동(SSS·SAS·ASA 합동)이 됩니다. 지금은 k = " + fmt(k) + "이라 합동은 아닙니다." });
    }
    criteria.innerHTML = crit.map(function (c) {
      return '<div class="crit"><span class="ck" aria-hidden="true">✓</span><span><b>' + c.t + "</b> — " + c.d + "</span></div>";
    }).join("");

    canvas.setAttribute("aria-label", "삼각형 ABC와 닮음비 " + fmt(k) + "배인 삼각형 A′B′C′의 그림");
    draw();
  }

  function drawGrid() {
    var gx, gy;
    for (gx = -1; gx <= 27; gx++) {
      ctx.strokeStyle = "#edf5f9"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), H); ctx.stroke();
    }
    for (gy = -1; gy <= 12; gy++) {
      ctx.strokeStyle = "#edf5f9"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, Y(gy)); ctx.lineTo(W, Y(gy)); ctx.stroke();
    }
  }
  function text(t, x, y, color, fs, align) {
    ctx.font = "800 " + fs + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(t, x, y);
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function centroid(P, Q, R) {
    return { x: (P.x + Q.x + R.x) / 3, y: (P.y + Q.y + R.y) / 3 };
  }
  function drawTriangle(P, Q, R, fill, stroke, names, sides, fs) {
    var g = centroid(P, Q, R);
    ctx.beginPath();
    ctx.moveTo(X(P.x), Y(P.y)); ctx.lineTo(X(Q.x), Y(Q.y)); ctx.lineTo(X(R.x), Y(R.y)); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 3.2; ctx.lineJoin = "round"; ctx.stroke();

    /* 변 길이 라벨 */
    var edges = [[P, Q, sides[0]], [Q, R, sides[1]], [R, P, sides[2]]];
    edges.forEach(function (e) {
      var m = { x: (e[0].x + e[1].x) / 2, y: (e[0].y + e[1].y) / 2 };
      var dx = m.x - g.x, dy = m.y - g.y, len = Math.hypot(dx, dy) || 1;
      var lx = X(m.x + dx / len * 0.55), ly = Y(m.y + dy / len * 0.55);
      text(fmt(e[2]), lx, ly, "#35506a", fs);
    });
    /* 꼭짓점 이름 */
    [[P, names[0]], [Q, names[1]], [R, names[2]]].forEach(function (v) {
      var p = v[0];
      var dx = p.x - g.x, dy = p.y - g.y, len = Math.hypot(dx, dy) || 1;
      var lx = X(p.x + dx / len * 0.62), ly = Y(p.y + dy / len * 0.62);
      text(v[1], lx, ly, "#1f3348", fs + 1);
    });
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    unit = Math.min((W - 10) / (VIEW.xmax - VIEW.xmin), (H - 10) / (VIEW.ymax - VIEW.ymin));
    ox = (W - (VIEW.xmax - VIEW.xmin) * unit) / 2 - VIEW.xmin * unit;
    oy = (H - (VIEW.ymax - VIEW.ymin) * unit) / 2 + VIEW.ymax * unit;

    drawGrid();

    var I = img();
    var fs = Math.max(10, Math.min(13, unit * 0.52));
    drawTriangle(I.A, I.B, I.C, "rgba(47,127,224,.10)", "#2f7fe0", ["A′", "B′", "C′"],
      [S.AB * k, S.BC * k, S.CA * k], fs);
    drawTriangle(A, B, C, "rgba(14,159,142,.14)", "#0b8a7a", ["A", "B", "C"],
      [S.AB, S.BC, S.CA], fs);
  }

  function resize() {
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(190, Math.min(cssW * 0.5 + 14, 380)));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    draw();
  }

  kRange.addEventListener("input", function () { k = parseFloat(kRange.value); update(); });
  presets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]");
    if (!b) return;
    k = parseFloat(b.getAttribute("data-k"));
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();
})();
