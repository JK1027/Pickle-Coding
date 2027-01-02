/* 닮음 · 합동 탐험실 — 중2 도구 */
(function () {
  "use strict";

  /* ══════ 효과음 — Web Audio API · 외부 파일 없음 · 공용 음소거(pickle-tools-sfx) ══════ */
  var SFX = (function () {
    var KEY = "pickle-tools-sfx", on = true, ac = null;
    try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}
    function ctx() {
      if (!on) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) { try { ac = new AC(); } catch (e) { return null; } }
      if (ac.state === "suspended" && ac.resume) { try { ac.resume(); } catch (e) {} }
      return ac;
    }
    function tone(f, dur, type, vol, at) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + (at || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
    }
    return {
      on: function () { return on; },
      toggle: function () { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} return on; },
      click: function () { tone(620, 0.05, "triangle", 0.045); },
      tick: function () { tone(880, 0.04, "square", 0.03); },
      reveal: function () { tone(520, 0.09, "sine", 0.06); tone(780, 0.1, "sine", 0.045, 0.07); },
      correct: function () { tone(660, 0.09, "sine", 0.07); tone(880, 0.12, "sine", 0.07, 0.09); tone(1320, 0.16, "sine", 0.05, 0.19); },
      wrong: function () { tone(220, 0.15, "triangle", 0.08); tone(165, 0.2, "triangle", 0.06, 0.11); }
    };
  })();
  function syncSfxBtn(btn) {
    if (!btn) return;
    var on = SFX.on();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    btn.textContent = on ? "🔊 효과음" : "🔇 효과음";
  }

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
  var simPill = document.getElementById("simPill");
  var maskBtn = document.getElementById("maskBtn");
  var sfxBtn = document.getElementById("sfxBtn");

  /* 정수 변 삼각형: AB = 6, BC = 5, CA = 5 (예: k = 2 → 10, 10, 12로 반올림 모순 없음) */
  var A = { x: 0, y: 0 }, B = { x: 6, y: 0 }, C = { x: 3, y: 4 };
  var DX = 10.5;
  var k = 1.5, masked = false;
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
    if (simPill) simPill.textContent = (masked ? "🙈 가리기 켜짐" : "닮음비 1 : " + fmt(k));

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
      crit.push({ t: "ASA 합동", d: "∠A = ∠A′ = " + fmt(S.aA) + "°, AB = A′B′ = " + fmt(S.AB) + ", ∠B = ∠B′ = " + fmt(S.aB) + "° — 한 변과 그 양 끝각이 같습니다." });
    } else {
      crit.push({ t: "합동 확인", d: "닮음비 k를 <b>1</b>로 맞추면 △ABC와 △A′B′C′가 완전히 포개져 합동(SSS·SAS·ASA 합동)이 됩니다. 지금은 k = " + fmt(k) + "이라 합동은 아닙니다." });
    }
    criteria.innerHTML = crit.map(function (c) {
      return '<div class="crit"><span class="ck" aria-hidden="true">✓</span><span><b>' + c.t + "</b> — " + c.d + "</span></div>";
    }).join("");

    var ariaFull = "삼각형 ABC와 닮음비 " + fmt(k) + "배인 삼각형 A′B′C′의 그림. 닮음비 1 : " + fmt(k) +
      ", 넓이의 비 1 : " + fmt(k * k) + ", ∠A = ∠A′ = " + fmt(S.aA) + "°.";
    if (window.ToolMask) ToolMask.aria(canvas, ariaFull); else canvas.setAttribute("aria-label", ariaFull);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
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
  kRange.addEventListener("change", function () { SFX.tick(); });
  presets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]");
    if (!b) return;
    k = parseFloat(b.getAttribute("data-k"));
    SFX.click();
    update();
  });

  /* ═══════════════════════════════════════════════════════════
     실험실 3 — 닮음 조건 판별 (예측 → 확인 · 반례 포함)
     ═══════════════════════════════════════════════════════════ */
  var ceCanvas = document.getElementById("ceCanvas");
  var cectx = ceCanvas.getContext("2d");
  var ceCaseSeg = document.getElementById("ceCaseSeg");
  var ceCond = document.getElementById("ceCond");
  var ceNote = document.getElementById("ceNote");
  var ceYes = document.getElementById("ceYes");
  var ceNo = document.getElementById("ceNo");
  var ceVerdict = document.getElementById("ceVerdict");
  var ceW = 0, ceH = 0, ceDPR = 1;

  /* 변의 길이 [a=BC, b=CA, c=AB] 로 삼각형 좌표 만들기 */
  function triFromSides(s) {
    var a = s[0], b = s[1], c = s[2];
    var x = (b * b + c * c - a * a) / (2 * c);
    var y2 = b * b - x * x;
    var y = y2 > 0 ? Math.sqrt(y2) : 0;
    return { A: { x: 0, y: 0 }, B: { x: c, y: 0 }, C: { x: x, y: y } };
  }
  /* 두 변(끼인각) → 세 변 [a, b, c] */
  function sasSides(c, b, degA) {
    var rad = degA * Math.PI / 180;
    var a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(rad));
    return [a, b, c];
  }
  /* 두 변과 끼인각이 아닌 각(SSA) → SSA를 만족하는 두 가지 삼각형 중 branch */
  function ssaSides(c, a, degA, branch) {
    var rad = degA * Math.PI / 180;
    var sinC = c * Math.sin(rad) / a;
    sinC = Math.max(-1, Math.min(1, sinC));
    var Cdeg = Math.asin(sinC) * 180 / Math.PI;
    if (branch === "obtuse") Cdeg = 180 - Cdeg;
    var Bdeg = 180 - degA - Cdeg;
    var b = a * Math.sin(Bdeg * Math.PI / 180) / Math.sin(rad);
    return [a, b, c];
  }
  function ratioOf(p, q) { return p.map(function (v, i) { return v / q[i]; }); }
  function similarBySides(sa, sb) {
    var r = ratioOf(sa, sb);
    return Math.abs(r[0] - r[1]) < 1e-6 && Math.abs(r[1] - r[2]) < 1e-6;
  }

  var CE_CASES = [
    {
      id: "sss", label: "SSS? 세 변의 비",
      cond: "AB : A′B′ = BC : B′C′ = CA : C′A′ = 1 : 2",
      answer: true, name: "SSS 닮음",
      sidesA: [4, 5, 3], sidesB: [8, 10, 6],
      reason: "세 쌍의 대응변의 비가 모두 1 : 2로 같으므로 <b>SSS 닮음</b>입니다. (닮음비 1 : 2)"
    },
    {
      id: "sas", label: "SAS? 두 변+끼인각",
      cond: "AB : A′B′ = AC : A′C′ = 1 : 2, 끼인각 ∠A = ∠A′ = 50°",
      answer: true, name: "SAS 닮음", angleA: 50,
      sidesA: sasSides(6, 4, 50), sidesB: sasSides(12, 8, 50),
      reason: "두 쌍의 대응변의 비가 1 : 2로 같고, <b>그 끼인각</b> ∠A = ∠A′ = 50°로 같으므로 <b>SAS 닮음</b>입니다. (닮음비 1 : 2)"
    },
    {
      id: "ssa", label: "SSA? 끼인각 아님",
      cond: "AB : A′B′ = BC : B′C′ = 1 : 2, ∠A = ∠A′ = 40° (끼인각이 아닌 각)",
      answer: false, name: "반례 — SSA는 닮음을 보장하지 않음", angleA: 40,
      sidesA: ssaSides(6, 4, 40, "obtuse"), sidesB: ssaSides(12, 8, 40, "acute"),
      reason: "두 변의 비가 1 : 2이고 ∠A = ∠A′ = 40°여도, 이 각이 <b>끼인각이 아니면</b> SSS·SAS 어느 조건도 만족하지 않습니다. 그림에서 ∠C = 105.4°, ∠C′ = 74.6°로 대응각이 다르고 CA : C′A′의 비도 1 : 2가 아니므로 <b>닮음이 아닙니다</b>. SAS 닮음은 반드시 끼인각이 같아야 해요."
    },
    {
      id: "aa", label: "AA? 두 각이 같음",
      cond: "∠A = ∠A′ = 40°, ∠B = ∠B′ = 70°",
      answer: true, name: "AA 닮음", angleA: 40, angleB: 70,
      sidesA: [4.1, 6, 6], sidesB: [6.15, 9, 9],
      reason: "두 쌍의 대응각의 크기가 같으므로 <b>AA 닮음</b>입니다. 두 각이 같으면 세 번째 각도 자동으로 같아져요. (닮음비 1 : 1.5)"
    },
    {
      id: "twosides", label: "두 변만 비가 같음",
      cond: "AB : A′B′ = BC : B′C′ = 1 : 2, CA : C′A′ = 5 : 11 (≠ 1 : 2)",
      answer: false, name: "반례 — SSS 조건을 만족하지 않음",
      sidesA: [4, 5, 3], sidesB: [8, 11, 6],
      reason: "두 쌍의 대응변의 비는 1 : 2로 같지만, 나머지 한 쌍 CA : C′A′ = 5 : 11로 1 : 2가 아닙니다. 세 변의 비가 모두 같아야 SSS 닮음이므로 <b>닮음이 아닙니다</b>."
    },
    {
      id: "oneangle", label: "한 각만 같음",
      cond: "∠A = ∠A′ = 60° 한 쌍만 같고, 나머지 각은 다름",
      answer: false, name: "반례 — 한 쌍의 각만 같음", angleA: 60,
      sidesA: [4, 4, 4], sidesB: sasSides(5, 4, 60),
      reason: "한 쌍의 대응각만 같아서는 두 쌍의 대응각이 같은지 알 수 없습니다. 오른쪽 삼각형은 ∠A′ = 60°지만 다른 두 각이 60°가 아니어서 AA 닮음이 아니고, 세 변의 비도 같지 않아 <b>닮음이 아닙니다</b>."
    }
  ];

  var ceCur = 0;
  var ceChoice = null;   /* null | true | false */

  function ceCase() { return CE_CASES[ceCur]; }

  function ceRenderSeg() {
    ceCaseSeg.innerHTML = CE_CASES.map(function (c, i) {
      return '<button type="button" data-ce="' + i + '" aria-pressed="' + (i === ceCur ? "true" : "false") + '">' + c.label + "</button>";
    }).join("");
  }

  function ceRender() {
    var c = ceCase();
    ceCond.textContent = c.cond;
    ceYes.setAttribute("aria-pressed", ceChoice === true ? "true" : "false");
    ceNo.setAttribute("aria-pressed", ceChoice === false ? "true" : "false");
    ceYes.disabled = ceChoice !== null;
    ceNo.disabled = ceChoice !== null;
    if (ceChoice === null) {
      ceVerdict.className = "ce-verdict";
      ceVerdict.innerHTML = "위 조건을 보고 먼저 예측해 보세요. 두 삼각형은 항상 닮음일까요?";
    } else {
      var ok = ceChoice === c.answer;
      ceVerdict.className = "ce-verdict " + (ok ? "ok" : "bad");
      ceVerdict.innerHTML = (ok ? "✓ 예측이 맞았어요! " : "✗ 예측과 달라요. ") +
        "<b>" + c.name + "</b>" + '<span class="ce-reason">' + c.reason + "</span>";
    }
    var note = ceChoice === null
      ? "왼쪽 △ABC(초록)와 오른쪽 △A′B′C′(파랑)를 같은 비율로 그렸습니다. 조건을 보고 예측한 뒤 변의 길이가 표시됩니다."
      : "왼쪽 △ABC(초록)와 오른쪽 △A′B′C′(파랑)를 같은 비율로 그렸습니다. 변 옆 숫자는 변의 길이입니다.";
    ceNote.textContent = note;
    var ariaFull = "두 삼각형의 그림. " + c.cond + (ceChoice === null ? "" : ". " + c.name);
    if (window.ToolMask) ToolMask.aria(ceCanvas, ariaFull); else ceCanvas.setAttribute("aria-label", ariaFull);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
    ceDraw();
  }

  function resizeCe() {
    var box = ceCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(200, Math.min(cssW * 0.44, 300)));
    if (cssW === ceW && cssH === ceH) return;
    ceW = cssW; ceH = cssH;
    ceDPR = Math.min(window.devicePixelRatio || 1, 2);
    ceCanvas.width = Math.round(ceW * ceDPR);
    ceCanvas.height = Math.round(ceH * ceDPR);
    ceCanvas.style.height = ceH + "px";
    cectx.setTransform(ceDPR, 0, 0, ceDPR, 0, 0);
    ceDraw();
  }

  function ceDraw() {
    if (!ceW || !ceH) return;
    var c = ceCase();
    var g = cectx;
    g.setTransform(ceDPR, 0, 0, ceDPR, 0, 0);
    g.clearRect(0, 0, ceW, ceH);
    g.fillStyle = "#fbfdff";
    g.fillRect(0, 0, ceW, ceH);

    var t1 = triFromSides(c.sidesA), t2 = triFromSides(c.sidesB);
    function bounds(t) {
      var maxX = Math.max(t.A.x, t.B.x, t.C.x), maxY = Math.max(t.A.y, t.B.y, t.C.y);
      return { w: maxX, h: maxY };
    }
    var b1 = bounds(t1), b2 = bounds(t2);
    var padX = 24, padTop = 26, padBot = 28;
    var panelW = (ceW - padX * 3) / 2;
    var panelH = ceH - padTop - padBot;
    /* 양옆에 꼭짓점 이름(A′·B′ 등)이 들어갈 여백을 남겨 잘리지 않게 한다 */
    var sc = Math.min((panelW - 24) / Math.max(b1.w, b2.w), panelH / Math.max(b1.h, b2.h));
    sc = Math.min(sc, 42);
    /* 예측 전에는 조건에 주어지지 않은 변의 길이를 숨기고, 예측한 뒤 공개 */
    var showSides = ceChoice !== null;

    function panelOrigin(idx, t, b) {
      var x0 = padX + idx * (panelW + padX);
      var y0 = padTop + panelH;   /* 바닥 기준선 */
      /* 세로 가운데 정렬 */
      var offY = (panelH - b.h * sc) / 2;
      return { x: x0 + (panelW - b.w * sc) / 2, y: y0 - offY };
    }
    function drawOne(t, b, idx, stroke, fill, names, sides, angA, angB) {
      var o = panelOrigin(idx, t, b);
      function P(p) { return { x: o.x + p.x * sc, y: o.y - p.y * sc }; }
      var pA = P(t.A), pB = P(t.B), pC = P(t.C);
      g.beginPath(); g.moveTo(pA.x, pA.y); g.lineTo(pB.x, pB.y); g.lineTo(pC.x, pC.y); g.closePath();
      g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 3; g.lineJoin = "round"; g.stroke();
      var cen = { x: (pA.x + pB.x + pC.x) / 3, y: (pA.y + pB.y + pC.y) / 3 };
      function label(txt, x, y, col) {
        g.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.95)";
        g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y);
      }
      /* 변 길이 (예측 후에만 공개) */
      if (showSides && sides) {
        var edges = [[pA, pB, sides[2]], [pB, pC, sides[0]], [pC, pA, sides[1]]];
        edges.forEach(function (e) {
          var mx = (e[0].x + e[1].x) / 2, my = (e[0].y + e[1].y) / 2;
          var dx = mx - cen.x, dy = my - cen.y, len = Math.hypot(dx, dy) || 1;
          label(fmt(e[2]), mx + dx / len * 15, my + dy / len * 15, "#35506a");
        });
      }
      /* 꼭짓점 이름 */
      [[pA, names[0]], [pB, names[1]], [pC, names[2]]].forEach(function (v) {
        var dx = v[0].x - cen.x, dy = v[0].y - cen.y, len = Math.hypot(dx, dy) || 1;
        label(v[1], v[0].x + dx / len * 16, v[0].y + dy / len * 16, "#1f3348");
      });
      /* 각의 크기 라벨(주어진 각만) — 꼭짓점에서 두 변 사이 이등분선 방향 */
      function angleLabel(pV, pP, pQ, deg) {
        if (deg == null) return;
        var ux = pP.x - pV.x, uy = pP.y - pV.y;
        var vx = pQ.x - pV.x, vy = pQ.y - pV.y;
        var lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
        var bx = ux / lu + vx / lv, by = uy / lu + vy / lv;
        var lb = Math.hypot(bx, by) || 1;
        var r = Math.min(28, Math.max(18, sc * 0.8));
        label(deg + "°", pV.x + bx / lb * r, pV.y + by / lb * r, stroke);
      }
      angleLabel(pA, pB, pC, angA);
      angleLabel(pB, pA, pC, angB);
    }
    drawOne(t1, b1, 0, "#0b8a7a", "rgba(14,159,142,.14)", ["A", "B", "C"], c.sidesA, c.angleA, c.angleB);
    drawOne(t2, b2, 1, "#2f7fe0", "rgba(47,127,224,.10)", ["A′", "B′", "C′"], c.sidesB, c.angleA, c.angleB);
  }

  ceCaseSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-ce]") : null;
    if (!b) return;
    ceCur = parseInt(b.getAttribute("data-ce"), 10) || 0;
    ceChoice = null;
    SFX.click();
    ceRenderSeg();
    ceRender();
  });
  function cePredict(v) {
    if (ceChoice !== null) return;
    ceChoice = v;
    var c = ceCase();
    if (v === c.answer) SFX.correct(); else SFX.wrong();
    ceRender();
  }
  ceYes.addEventListener("click", function () { cePredict(true); });
  ceNo.addEventListener("click", function () { cePredict(false); });

  /* ── 가리기·효과음 토글 ── */
  maskBtn.addEventListener("click", function () {
    masked = !masked;
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 비율·표·판정 보이기" : "🙈 비율·표·판정 가리기";
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    if (!masked) SFX.reveal(); else SFX.click();
    update();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas.parentElement);
    new ResizeObserver(resizeCe).observe(ceCanvas.parentElement);
  }
  window.addEventListener("resize", function () { resize(); resizeCe(); });

  resize();
  resizeCe();
  ceRenderSeg();
  ceRender();
  update();

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__simLab = {
    cases: function () {
      return CE_CASES.map(function (c) {
        return { id: c.id, answer: c.answer, sidesA: c.sidesA, sidesB: c.sidesB, similar: similarBySides(c.sidesA, c.sidesB) };
      });
    },
    similar: similarBySides
  };
})();
