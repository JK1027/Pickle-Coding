/* 피타고라스 정리 실험기 — 중3 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("pythCanvas");
  var ctx = canvas.getContext("2d");
  var legA = document.getElementById("legA"), legB = document.getElementById("legB");
  var aOut = document.getElementById("aOut"), bOut = document.getElementById("bOut");
  var presets = document.getElementById("presets");
  var pythFormula = document.getElementById("pythFormula");
  var maskBtn = document.getElementById("maskBtn");
  var stA2 = document.getElementById("stA2"), stB2 = document.getElementById("stB2"), stSum = document.getElementById("stSum"), stC2 = document.getElementById("stC2"), stC = document.getElementById("stC");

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

  var a = 3, b = 4, masked = false;
  var W = 0, H = 0, DPR = 1, unit = 20, ox = 0, oy = 0;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 1000) / 1000;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function sqrtExpr(s) {
    if (Math.abs(s - Math.round(s)) < 1e-9) {
      var si = Math.round(s);
      var r = Math.sqrt(si);
      if (Math.abs(r - Math.round(r)) < 1e-9) return { text: String(Math.round(r)), approx: "" };
      var best = 1;
      for (var k = Math.floor(r); k >= 2; k--) {
        if (si % (k * k) === 0) { best = k; break; }
      }
      if (best > 1) return { text: best + "√" + (si / (best * best)), approx: r.toFixed(3) };
      return { text: "√" + si, approx: r.toFixed(3) };
    }
    var rExact = Math.sqrt(s);
    if (Math.abs(rExact * 100 - Math.round(rExact * 100)) < 1e-9) {
      return { text: fmt(rExact), approx: "" };
    }
    return { text: "√" + fmt(s), approx: rExact.toFixed(3) };
  }
  function X(x) { return ox + x * unit; }
  function Y(y) { return oy - y * unit; }

  function update() {
    aOut.textContent = fmt(a); bOut.textContent = fmt(b);
    legA.value = a; legB.value = b;
    Array.prototype.forEach.call(presets.querySelectorAll("button"), function (btn) {
      btn.setAttribute("aria-pressed", (parseFloat(btn.getAttribute("data-a")) === a && parseFloat(btn.getAttribute("data-b")) === b) ? "true" : "false");
    });

    var a2 = a * a, b2 = b * b, s = a2 + b2, c = Math.sqrt(s);
    var se = sqrtExpr(s);
    stA2.textContent = fmt(a2);
    stB2.textContent = fmt(b2);
    stSum.textContent = fmt(s);
    stC2.textContent = fmt(s);
    stC.textContent = se.approx ? se.text + " ≈ " + se.approx : se.text;

    if (!se.approx) {
      pythFormula.textContent = a + "² + " + b + "² = " + fmt(a2) + " + " + fmt(b2) + " = " + fmt(s) + " = " + se.text + "²  →  c = " + se.text + "  (a² + b² = c² 성립 ✓)";
    } else {
      var sqrtPart = se.text === "√" + fmt(s) ? se.text : "√" + fmt(s) + " = " + se.text;
      pythFormula.textContent = a + "² + " + b + "² = " + fmt(a2) + " + " + fmt(b2) + " = " + fmt(s) + "  →  c = " + sqrtPart + " ≈ " + se.approx + "  (a² + b² = c² 성립 ✓)";
    }
    var label = "직각변 " + fmt(a) + ", " + fmt(b) + ", 빗변 " + fmt(c) + "인 직각삼각형과 세 정사각형";
    if (window.ToolMask) ToolMask.aria(canvas, label);
    else canvas.setAttribute("aria-label", label);
    draw();
    if (!masked) announce("a " + fmt(a) + ", b " + fmt(b) + "일 때 a² + b² = " + fmt(s) + "이고 빗변 c는 " + stC.textContent + "입니다.");
  }

  function text(t, px, py, color, fs, weight) {
    ctx.font = (weight || 800) + " " + fs + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3.5, fs * 0.32); ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(t, px, py);
    ctx.fillStyle = color; ctx.fillText(t, px, py);
  }
  function poly(pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(X(p[0]), Y(p[1])); else ctx.lineTo(X(p[0]), Y(p[1]));
    });
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 2.8; ctx.lineJoin = "round"; ctx.stroke();
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    var c = Math.hypot(a, b);
    var xmin = -b, xmax = a + b, ymin = -a, ymax = a + b;
    var bw = xmax - xmin, bh = ymax - ymin;
    var pad = 6;
    unit = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
    ox = (W - bw * unit) / 2 - xmin * unit;
    oy = (H - bh * unit) / 2 + ymax * unit;

    /* 세 정사각형 */
    poly([[0, 0], [a, 0], [a, -a], [0, -a]], "rgba(14,159,142,.17)", "#0b8a7a");          /* a² (아래) */
    poly([[0, 0], [0, b], [-b, b], [-b, 0]], "rgba(47,127,224,.14)", "#2f7fe0");          /* b² (왼쪽) */
    poly([[a, 0], [0, b], [b, b + a], [a + b, a]], "rgba(245,159,0,.18)", "#e07b0c");    /* c² (빗변 바깥) */

    /* 삼각형 */
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(a), Y(0)); ctx.lineTo(X(0), Y(b)); ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fill();
    ctx.strokeStyle = "#1f3348"; ctx.lineWidth = 3.6; ctx.lineJoin = "round"; ctx.stroke();

    /* 직각 표시 */
    var m = Math.min(0.42, a * 0.25, b * 0.25);
    ctx.beginPath();
    ctx.moveTo(X(m), Y(0)); ctx.lineTo(X(m), Y(m)); ctx.lineTo(X(0), Y(m));
    ctx.strokeStyle = "#17243a"; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke();

    /* 정사각형 넓이 라벨 (가리기 중에는 숫자 숨김) */
    var fs2 = Math.max(9, Math.min(14, unit * 0.42));
    if (!masked) {
      text("a² = " + fmt(a * a), X(a / 2), Y(-a / 2), "#0b6b60", fs2, 900);
      text("b² = " + fmt(b * b), X(-b / 2), Y(b / 2), "#1c63bd", fs2, 900);
      text("c² = " + fmt(a * a + b * b), X((a + b) / 2), Y((a + b) / 2), "#a4610a", fs2, 900);
    } else {
      text("a²", X(a / 2), Y(-a / 2), "#0b6b60", fs2, 900);
      text("b²", X(-b / 2), Y(b / 2), "#1c63bd", fs2, 900);
      text("c²", X((a + b) / 2), Y((a + b) / 2), "#a4610a", fs2, 900);
    }

    /* 변 이름 */
    var fs = Math.max(9.5, Math.min(13, unit * 0.38));
    if (b > 0.5) text("a", X(a / 2), Y(Math.min(0.3, b * 0.22)), "#0b6b60", fs, 900);
    if (a > 0.5) text("b", X(Math.min(0.3, a * 0.22)), Y(b / 2), "#1c63bd", fs, 900);
    text("c", X(a / 2 - (b / c) * 0.42), Y(b / 2 - (a / c) * 0.42), "#17243a", fs + 1, 900);

    /* 꼭짓점 이름 */
    var fs3 = Math.max(9, Math.min(12, unit * 0.34));
    text("O", X(0) - 0.32 * unit, Y(0) + 0.36 * unit, "#485e72", fs3);
    text("B", X(a) + 0.28 * unit, Y(0) + 0.36 * unit, "#485e72", fs3);
    text("C", X(0) - 0.34 * unit, Y(b) - 0.34 * unit, "#485e72", fs3);
  }

  function resize() {
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(260, Math.min(cssW * 0.7, 460)));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    draw();
  }

  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    if (maskBtn) {
      maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
      maskBtn.textContent = masked ? "🙉 가리기 끄기" : "🙈 넓이·빗변 가리기";
    }
  }

  legA.addEventListener("input", function () { a = parseFloat(legA.value); update(); });
  legB.addEventListener("input", function () { b = parseFloat(legB.value); update(); });
  legA.addEventListener("change", function () { sfxPlay("click"); });
  legB.addEventListener("change", function () { sfxPlay("click"); });
  presets.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-a]");
    if (!btn) return;
    a = parseFloat(btn.getAttribute("data-a"));
    b = parseFloat(btn.getAttribute("data-b"));
    sfxPlay("chime");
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
