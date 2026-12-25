/* 이차함수 포물선 실험기 — 중3 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("parCanvas");
  var ctx = canvas.getContext("2d");
  var aRange = document.getElementById("aRange"), pRange = document.getElementById("pRange"), qRange = document.getElementById("qRange");
  var aOut = document.getElementById("aOut"), pOut = document.getElementById("pOut"), qOut = document.getElementById("qOut");
  var parPreset = document.getElementById("parPreset");
  var baseToggle = document.getElementById("baseToggle");
  var parFormula = document.getElementById("parFormula");
  var parNote = document.getElementById("parNote");
  var maskBtn = document.getElementById("maskBtn");
  var stV = document.getElementById("stV"), stAxis = document.getElementById("stAxis"), stOpen = document.getElementById("stOpen"), stRoots = document.getElementById("stRoots"), stD = document.getElementById("stD");

  /* ── 효과음(Web Audio API, 외부 파일 없음) · localStorage 공용 음소거 ── */
  var SFX_KEY = "pickle-tools-sfx";
  var sfxCtx = null;
  function sfxEnabled() {
    try { var v = localStorage.getItem(SFX_KEY); return !(v === "0" || v === "off" || v === "false"); }
    catch (e) { return true; }
  }
  function sfxSave(on) { try { localStorage.setItem(SFX_KEY, on ? "1" : "0"); } catch (e) {} }
  function sfxPlay(name) {
    if (!sfxEnabled()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === "suspended" && sfxCtx.resume) sfxCtx.resume();
      var t0 = sfxCtx.currentTime;
      var seq = {
        click: [[520, 0, 0.05, 0.05]],
        correct: [[660, 0, 0.09, 0.07], [880, 0.09, 0.14, 0.07]],
        wrong: [[240, 0, 0.12, 0.06], [180, 0.12, 0.16, 0.06]],
        reveal: [[480, 0, 0.08, 0.05], [640, 0.08, 0.12, 0.05]],
        chime: [[523.25, 0, 0.14, 0.06], [659.25, 0.11, 0.14, 0.06], [783.99, 0.22, 0.24, 0.06]],
        pop: [[700, 0, 0.06, 0.05]]
      }[name] || [[520, 0, 0.05, 0.05]];
      seq.forEach(function (n) {
        var o = sfxCtx.createOscillator(), g = sfxCtx.createGain();
        o.type = name === "wrong" ? "triangle" : "sine";
        o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t0 + n[1]);
        g.gain.exponentialRampToValueAtTime(n[3], t0 + n[1] + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
        o.connect(g); g.connect(sfxCtx.destination);
        o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.02);
      });
    } catch (e) {}
  }
  function sfxInit() {
    var b = document.getElementById("sfxBtn");
    if (!b) return;
    function paint() {
      var on = sfxEnabled();
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "🔊 효과음 켜짐" : "🔇 효과음 꺼짐";
      b.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    }
    b.addEventListener("click", function () {
      var next = !sfxEnabled();
      sfxSave(next);
      paint();
      if (next) sfxPlay("click");
    });
    paint();
  }
  var srTimer = null;
  function announce(text) {
    var el = document.getElementById("srLive");
    if (!el) return;
    clearTimeout(srTimer);
    srTimer = setTimeout(function () { el.textContent = text; }, 650);
  }

  var PRESETS = [
    { a: 1, p: 1, q: -4 },
    { a: 1, p: -2, q: 1 },
    { a: -0.5, p: 2, q: 3 },
    { a: 2, p: -1, q: -8 },
    { a: 1, p: 0, q: 0 },
    { a: -0.5, p: 2, q: -3 }
  ];
  var a = 1, p = 1, q = -4, showBase = false, masked = false;
  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 1000) / 1000;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function poly(terms) {
    var s = "";
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (Math.abs(c) < 1e-9) return;
      var neg = c < 0, ac = Math.abs(Math.round(c * 1000) / 1000);
      var coef = (v !== "" && ac === 1) ? "" : fmt(ac);
      var piece = coef + v;
      if (!s) s = (neg ? "-" : "") + piece;
      else s += (neg ? " - " : " + ") + piece;
    });
    return s || "0";
  }
  function vertexForm() {
    var coef = a === 1 ? "" : (a === -1 ? "-" : fmt(a));
    var inner = p === 0 ? "x" : (p > 0 ? "(x - " + fmt(p) + ")" : "(x + " + fmt(Math.abs(p)) + ")");
    var s = coef + inner + "²";
    if (q > 0) s += " + " + fmt(q);
    else if (q < 0) s += " - " + fmt(Math.abs(q));
    return s;
  }
  function rootsInfo() {
    if (a === 0) return { n: 0, rs: [], constant: true };
    var val = -q / a;
    if (val > 1e-9) {
      var r = Math.sqrt(val);
      return { n: 2, rs: [p - r, p + r] };
    }
    if (val > -1e-9) return { n: 1, rs: [p] };
    return { n: 0, rs: [] };
  }
  function X(x) { return W / 2 + x * unit; }
  function Y(y) { return H / 2 - y * unit; }

  function update() {
    var m = masked;
    aOut.textContent = fmt(a); pOut.textContent = fmt(p); qOut.textContent = fmt(q);
    aRange.value = a; pRange.value = p; qRange.value = q;

    var b = -2 * a * p, c = a * p * p + q;
    var D = b * b - 4 * a * c;
    var ri = rootsInfo();

    if (a === 0) {
      parFormula.textContent = "y = " + fmt(q) + " — a = 0이면 x²항이 사라져 상수함수(수평선) y = " + fmt(q) + "가 됩니다. 이차함수도 일차함수도 아니에요.";
    } else {
      parFormula.textContent = "y = " + vertexForm() + "  =  " + poly([[a, "x²"], [b, "x"], [c, ""]]) + "  (일반형)";
    }

    if (a === 0) {
      stV.textContent = "— (꼭짓점 없음)";
      stAxis.textContent = "— (대칭축 없음)";
      stOpen.textContent = "상수함수 (이차함수 아님)";
      stRoots.textContent = (Math.abs(q) < 1e-9) ? "모든 실수 (x축과 일치)" : "없음 (상수함수 y = " + fmt(q) + ")";
      stD.textContent = "— (이차함수 아님)";
    } else {
      stV.textContent = "(" + fmt(p) + ", " + fmt(q) + ")";
      stAxis.textContent = "x = " + fmt(p);
      if (a > 0) stOpen.textContent = "아래로 볼록 · 최솟값 " + fmt(q);
      else stOpen.textContent = "위로 볼록 · 최댓값 " + fmt(q);
      if (ri.n === 2) {
        stRoots.textContent = fmt(ri.rs[0]) + ", " + fmt(ri.rs[1]);
      } else if (ri.n === 1) {
        stRoots.textContent = fmt(ri.rs[0]) + " (중근)";
      } else {
        stRoots.textContent = "없음 (D < 0)";
      }
      stD.textContent = fmt(D);
    }

    if (a === 0) {
      parNote.hidden = false;
      parNote.textContent = "a = 0이면 x²항이 사라져 y = " + fmt(q) + "인 상수함수(수평선)가 됩니다. 이차함수도 일차함수도 아니에요. 슬라이더로 a를 0이 아닌 값으로 바꾸면 포물선을 볼 수 있어요.";
    } else {
      parNote.hidden = false;
      parNote.textContent = "기본형 y = " + (a === 1 ? "" : (a === -1 ? "-" : fmt(a))) + "x²을 x축의 방향으로 " + fmt(p) +
        "만큼, y축의 방향으로 " + fmt(q) + "만큼 평행이동한 그래프입니다. (꼭짓점 (" + fmt(p) + ", " + fmt(q) + "))";
    }

    var label = (a === 0)
      ? "상수함수 y = " + fmt(q) + "의 수평선 그래프" + (Math.abs(q) < 1e-9 ? " (x축과 일치)" : "")
      : "이차함수 y = " + vertexForm() + "의 포물선 그래프";
    if (window.ToolMask) ToolMask.aria(canvas, label);
    else canvas.setAttribute("aria-label", label);

    draw(ri);
    if (!m) {
      if (a === 0) announce("a가 0이라 y는 " + fmt(q) + "인 상수함수입니다. 이차함수가 아니에요.");
      else announce("a " + fmt(a) + ", p " + fmt(p) + ", q " + fmt(q) + "일 때 꼭짓점 (" + fmt(p) + ", " + fmt(q) + "), x절편 " + stRoots.textContent + ", 판별식 " + fmt(D) + "입니다.");
    }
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

  function drawCurve(aa, pp, qq, color, width, dash) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var samples = Math.max(420, Math.floor(W));
    var pen = false;
    for (var i = 0; i <= samples; i++) {
      var x = -xHalf + (2 * xHalf) * i / samples;
      var y = aa * (x - pp) * (x - pp) + qq;
      if (!isFinite(y) || Math.abs(y) > 50) { pen = false; continue; }
      var sx = X(x), sy = Y(y);
      if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.restore();
  }

  function txt(text, x, y, color, align) {
    ctx.font = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function draw(ri) {
    if (!W || !H) return;
    var m = masked;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);
    unit = H / 20;
    xHalf = W / (2 * unit);
    drawGrid();

    /* 대칭축 (a ≠ 0일 때만 의미 있음) */
    if (a !== 0) {
      var ax = X(p);
      if (ax >= 0 && ax <= W) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
        ctx.strokeStyle = "rgba(122,92,240,.6)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.stroke();
        ctx.restore();
        if (!m) txt("x = " + fmt(p), Math.min(W - 46, ax + 7), 15, "#5b3fd0", "left");
      }
    }

    /* 기본형 비교 (a ≠ 0일 때) */
    if (showBase && a !== 0) drawCurve(a, 0, 0, "#9fb0c2", 2.6, [8, 6]);
    /* 포물선 (a = 0이면 y = q 수평선) */
    if (a === 0) drawCurve(0, p, q, "#0b8a7a", 3.8, []);
    else drawCurve(a, p, q, "#0b8a7a", 3.8, []);

    if (m) return; /* 가리기 중에는 꼭짓점·x절편·라벨 같은 답을 그리지 않음 */

    /* x절편 */
    if (a !== 0) {
      ri.rs.forEach(function (r, i) {
        var rx = X(r);
        if (rx < 8 || rx > W - 8) return;
        ctx.beginPath(); ctx.arc(rx, Y(0), 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#0e9f8e"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
        var ly = ri.n === 1 ? Y(0) - 16 : (i === 0 ? Y(0) + 18 : Y(0) + 18);
        txt("x = " + fmt(r), rx, ly, "#0b6b60", "center");
      });
    }
    /* 꼭짓점 */
    if (a !== 0) {
      var vx = X(p), vy = Y(q);
      if (vx >= 6 && vx <= W - 6 && vy >= 6 && vy <= H - 6) {
        ctx.beginPath(); ctx.arc(vx, vy, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#f59f00"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
        var label = "(" + fmt(p) + ", " + fmt(q) + ")";
        if (vx > W - 95) txt(label, vx - 12, vy + (q >= 0 ? 18 : -16), "#a4610a", "right");
        else txt(label, vx + 12, vy + (q >= 0 ? 18 : -16), "#a4610a", "left");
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
    draw(rootsInfo());
  }

  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    if (maskBtn) {
      maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
      maskBtn.textContent = masked ? "🙉 가리기 끄기" : "🙈 식·좌푯값 가리기";
    }
  }

  aRange.addEventListener("input", function () { a = parseFloat(aRange.value); update(); });
  pRange.addEventListener("input", function () { p = parseFloat(pRange.value); update(); });
  qRange.addEventListener("input", function () { q = parseFloat(qRange.value); update(); });
  aRange.addEventListener("change", function () { sfxPlay("click"); });
  pRange.addEventListener("change", function () { sfxPlay("click"); });
  qRange.addEventListener("change", function () { sfxPlay("click"); });
  baseToggle.addEventListener("click", function () {
    showBase = !showBase;
    baseToggle.setAttribute("aria-pressed", showBase ? "true" : "false");
    baseToggle.textContent = showBase ? "기본형 비교 숨기기" : "기본형 y = ax² 보기 (회색 점선)";
    sfxPlay("click");
    draw(rootsInfo());
  });
  parPreset.addEventListener("change", function () {
    var pr = PRESETS[parseInt(parPreset.value, 10)] || PRESETS[0];
    a = pr.a; p = pr.p; q = pr.q;
    sfxPlay("reveal");
    update();
  });
  if (maskBtn) maskBtn.addEventListener("click", function () {
    masked = !masked;
    applyMask();
    sfxPlay("reveal");
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  sfxInit();
  applyMask();
  resize();
  update();
})();
