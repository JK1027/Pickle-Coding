/* 중3 7단원 수학도구 — 대푯값 · 산포도 · 산점도 실험기
   실험실 1: 대푯값(평균·중앙값·최빈값)과 편차 막대 · 편차² 정사각형 → 분산 · 표준편차
   실험실 2: 산점도 · x̄·ȳ 평균선(4사분면) · 추세 방향 · 상관관계 실시간 판정
   순수 HTML/CSS/JS, 외부 라이브러리 없음. */
(function () {
  "use strict";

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
  var clampTimer = null;
  function showClamp(text) {
    var el = document.getElementById("clampNote");
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(clampTimer);
    clampTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }
  var lastVerdictKind = null, lastVerdictAt = 0;

  var $ = function (id) { return document.getElementById(id); };
  function each(list, fn) { if (list) Array.prototype.forEach.call(list, fn); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function isExact2(v) { return Math.abs(v * 100 - Math.round(v * 100)) < 1e-7; }
  function fmt(v) {
    var r = round2(v);
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function fmtS(v) { return fmt(v).replace("-", "−"); }
  function fmtR(r) {
    var v = Math.abs(r) < 0.0005 ? 0 : r;
    return v.toFixed(3).replace("-", "−");
  }

  /* ── 캔버스 공통 그리기 도우미 ─────────────────────────── */
  var FONT = '"Noto Sans KR", system-ui, -apple-system, sans-serif';
  function rrPath(ctx, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
  function drawMaskedPill(ctx, text) {
    ctx.save();
    ctx.font = "700 11px " + FONT;
    var w = ctx.measureText(text).width + 16;
    rrPath(ctx, 6, 6, w, 20, 10);
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
    ctx.strokeStyle = "#cbd8e3"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = "#465a70"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(text, 14, 16.5);
    ctx.restore();
  }

  /* ════════════════════════════════════════════════════════
     실험실 1 — 대푯값과 산포도
     ════════════════════════════════════════════════════════ */
  var L1_MIN = 5, L1_MAX = 12;
  var L1_PRESETS = {
    even: [4, 6, 8, 10, 12, 14, 16],
    outlier: [3, 4, 5, 5, 6, 7, 19],
    bimodal: [3, 4, 4, 4, 4, 10, 10, 10, 10, 11],
    same: [7, 7, 7, 7, 7]
  };
  var dData = L1_PRESETS.outlier.slice();
  var dPreset = "outlier";
  var dLastPreset = "outlier";
  var dSelected = -1;
  var draggingD = -1;

  function stats1(arr) {
    var n = arr.length, sum = 0, i;
    for (i = 0; i < n; i++) sum += arr[i];
    var mean = sum / n;
    var sorted = arr.slice().sort(function (a, b) { return a - b; });
    var median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    var freq = {}, maxF = 0, uniqueN = 0;
    for (i = 0; i < n; i++) {
      var v = arr[i];
      if (!freq[v]) uniqueN++;
      freq[v] = (freq[v] || 0) + 1;
      if (freq[v] > maxF) maxF = freq[v];
    }
    var modes = [];
    if (maxF >= 2 && !(uniqueN > 1 && uniqueN * maxF === n)) {
      for (var k in freq) { if (Object.prototype.hasOwnProperty.call(freq, k) && freq[k] === maxF) modes.push(parseInt(k, 10)); }
      modes.sort(function (a, b) { return a - b; });
    }
    var devs = [], sumSq = 0;
    for (i = 0; i < n; i++) { var d = arr[i] - mean; devs.push(d); sumSq += d * d; }
    var variance = sumSq / n;
    var sd = Math.sqrt(variance);
    return { n: n, sum: sum, mean: mean, median: median, modes: modes, maxF: maxF, devs: devs, sumSq: sumSq, variance: variance, sd: sd, sorted: sorted, freq: freq };
  }

  var dCanvas = $("dotCanvas");
  var dCtx = dCanvas ? dCanvas.getContext("2d") : null;
  var dW = 0, dH = 0, dDpr = 1;

  function dotGeom() {
    var st = stats1(dData);
    var W = dW, H = dH;
    var padX = clamp(W * 0.045, 22, 30);
    var markTop = masked ? 46 : 62;
    var lineY = masked ? Math.round(H * 0.68) : Math.round(H * (W >= 560 ? 0.46 : 0.47));
    var maxStack = 1;
    for (var k in st.freq) { if (Object.prototype.hasOwnProperty.call(st.freq, k) && st.freq[k] > maxStack) maxStack = st.freq[k]; }
    var levels = [], seen = {}, i;
    for (i = 0; i < dData.length; i++) {
      var v = dData[i], lv = seen[v] || 0;
      seen[v] = lv + 1; levels.push(lv);
    }
    var dotBandH = lineY - 10 - markTop;
    var dotR = clamp((dotBandH / maxStack - 2) / 2, 4.2, 8.5);
    var usable = W - 2 * padX;
    return {
      st: st, W: W, H: H, padX: padX, markTop: markTop, lineY: lineY,
      maxStack: maxStack, levels: levels, dotR: dotR,
      xOf: function (v) { return padX + (v / 20) * usable; },
      valOf: function (x) { return ((x - padX) / usable) * 20; },
      dotY: function (lv) { return lineY - 8 - dotR - lv * (2 * dotR + 2); }
    };
  }

  function drawDots() {
    if (!dCtx || !dW || !dH) return;
    var ctx = dCtx, g = dotGeom(), st = g.st, W = g.W, H = g.H;
    ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fbfdff"); bg.addColorStop(1, "#f6faff");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    var padX = g.padX, lineY = g.lineY, markTop = g.markTop;
    var i, v, x;

    /* 세로 격자 (짝수 값) */
    ctx.strokeStyle = "rgba(148,163,184,.18)"; ctx.lineWidth = 1;
    for (v = 0; v <= 20; v += 2) {
      x = g.xOf(v);
      ctx.beginPath(); ctx.moveTo(x, markTop); ctx.lineTo(x, lineY); ctx.stroke();
    }

    /* 수직선 */
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(padX - 6, lineY); ctx.lineTo(W - padX + 6, lineY); ctx.stroke();

    /* 눈금 · 숫자 */
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = "700 10.5px " + FONT;
    for (v = 0; v <= 20; v++) {
      x = g.xOf(v);
      var even = v % 2 === 0;
      ctx.strokeStyle = even ? "#64748b" : "#94a3b8";
      ctx.lineWidth = even ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(x, lineY - (even ? 4 : 2)); ctx.lineTo(x, lineY + (even ? 5 : 3)); ctx.stroke();
      if (even) { ctx.fillStyle = "#5b6f83"; ctx.fillText(String(v), x, lineY + 8); }
    }

    var devTop = lineY + 32;
    var devH = Math.round((H - lineY) * 0.28);
    var devBottom = devTop + devH;
    var sqTop = devBottom + 30;
    var sqBase = H - 22;
    var sqMaxH = sqBase - sqTop;

    var meanX = g.xOf(st.mean), medX = g.xOf(st.median);
    var modeXs = st.modes.map(function (m) { return g.xOf(m); });

    /* 평균 · 중앙값 · 최빈값 세로선 */
    if (!masked) {
      ctx.save();
      ctx.setLineDash([2, 4]); ctx.strokeStyle = "#2f9e6a"; ctx.lineWidth = 2;
      each(modeXs, function (mx) { ctx.beginPath(); ctx.moveTo(mx, markTop); ctx.lineTo(mx, devBottom + 2); ctx.stroke(); });
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "#f59f00"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(medX, markTop); ctx.lineTo(medX, devBottom + 2); ctx.stroke();
      ctx.setLineDash([]); ctx.strokeStyle = "#7a5cf0"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(meanX, markTop); ctx.lineTo(meanX, devBottom + 2); ctx.stroke();
      /* 무게중심 표식 (수직선 위 다이아몬드) */
      ctx.fillStyle = "#7a5cf0"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(meanX, lineY - 5.5); ctx.lineTo(meanX + 5.5, lineY); ctx.lineTo(meanX, lineY + 5.5); ctx.lineTo(meanX - 5.5, lineY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    /* 자료 점 (쌓기) */
    for (i = 0; i < dData.length; i++) {
      var cx = g.xOf(dData[i]), cy = g.dotY(g.levels[i]);
      var sel = i === dSelected;
      if (sel) {
        ctx.beginPath(); ctx.arc(cx, cy, g.dotR + 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(245,159,0,.24)"; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cx, cy, g.dotR + (sel ? 1.2 : 0), 0, Math.PI * 2);
      ctx.fillStyle = sel ? "#f59f00" : "#6a4bd8"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    }

    if (masked) { drawMaskedPill(ctx, "🙈 가리기 중 — 점 그림만"); return; }

    /* 위쪽 대푯값 이름표 (줄 3개로 겹침 회피) */
    var items = [
      { text: "평균 " + fmt(st.mean), color: "#5b3fd0", border: "#c9b8fb", cx: meanX, key: "mean" },
      { text: "중앙값 " + fmt(st.median), color: "#a4610a", border: "#f6cf9d", cx: medX, key: "median" }
    ];
    if (st.modes.length) {
      var mcx = 0; each(modeXs, function (m) { mcx += m; }); mcx /= modeXs.length;
      items.push({ text: "최빈값 " + st.modes.join(", "), color: "#1a6d47", border: "#a8e2c2", cx: mcx, key: "mode" });
    } else {
      items.push({ text: "최빈값 없음", color: "#1a6d47", border: "#a8e2c2", cx: W - padX - 34, key: "mode" });
    }
    ctx.font = "700 11px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    var rows = [6, 25, 44], placed = [], hPill = 17;
    each(items, function (it) {
      var w = ctx.measureText(it.text).width + 14;
      var bx = clamp(it.cx - w / 2, 3, Math.max(3, W - w - 3));
      var spot = null, ri, y0, conflict;
      for (ri = 0; ri < rows.length && !spot; ri++) {
        y0 = rows[ri]; conflict = false;
        for (var pi = 0; pi < placed.length; pi++) {
          var p = placed[pi];
          if (!(bx + w + 3 < p.x || bx > p.x + p.w + 3 || y0 + hPill + 1 < p.y || y0 > p.y + p.h + 1)) { conflict = true; break; }
        }
        if (!conflict) spot = { x: bx, y: y0 };
      }
      if (!spot) {
        var lastY = rows[rows.length - 1], rx = 3;
        each(placed, function (p) { if (p.y === lastY) rx = Math.max(rx, p.x + p.w + 4); });
        if (rx + w > W - 3) {
          rx = W - 3 - w;
          each(placed, function (p) { if (p.y === lastY && rx + w > p.x - 4) rx = Math.min(rx, p.x - 4 - w); });
          rx = Math.max(3, rx);
        }
        spot = { x: rx, y: lastY };
      }
      placed.push({ x: spot.x, y: spot.y, w: w, h: hPill });
      rrPath(ctx, spot.x, spot.y, w, hPill, 7);
      ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
      ctx.strokeStyle = it.border; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = it.color; ctx.fillText(it.text, spot.x + 7, spot.y + hPill / 2 + 0.5);
    });

    /* 편차 막대 */
    ctx.fillStyle = "rgba(148,163,184,.06)";
    rrPath(ctx, padX - 10, devTop, W - 2 * padX + 20, devH, 10); ctx.fill();
    var pitch = clamp((devH - 12) / dData.length, 3.6, 8);
    var barH = clamp(pitch - 1.8, 2.4, 4.8);
    for (i = 0; i < dData.length; i++) {
      var bx1 = g.xOf(dData[i]), bx2 = meanX;
      var by = devTop + 7 + i * pitch;
      if (Math.abs(bx1 - bx2) < 1.0) {
        ctx.beginPath(); ctx.arc(bx2, by + barH / 2, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = "#94a3b8"; ctx.fill();
      } else if (bx1 > bx2) {
        ctx.fillStyle = "rgba(47,127,224,.86)";
        rrPath(ctx, bx2, by, bx1 - bx2, barH, barH / 2); ctx.fill();
      } else {
        ctx.fillStyle = "rgba(224,123,12,.86)";
        rrPath(ctx, bx1, by, bx2 - bx1, barH, barH / 2); ctx.fill();
      }
    }

    /* 편차 제곱 정사각형 */
    ctx.font = "700 10.5px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillStyle = "#7a8ca0";
    ctx.fillText("편차² 정사각형 — 한 변 = |편차|, 넓이 = 편차²", padX - 4, sqTop - 15);
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padX - 4, sqBase); ctx.lineTo(W - padX + 4, sqBase); ctx.stroke();

    var nzt = [];
    each(st.sorted, function (sv) { var dv = sv - st.mean, ad = Math.abs(dv); if (ad > 1e-9) nzt.push({ d: ad, neg: dv < 0 }); });
    var sumAbs = 0, maxAbs = 0;
    each(nzt, function (o) { sumAbs += o.d; if (o.d > maxAbs) maxAbs = o.d; });
    if (!nzt.length) {
      ctx.fillStyle = "#64748b"; ctx.font = "700 13px " + FONT;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("모든 편차가 0 → 분산 0, 표준편차 0", W / 2, sqTop + sqMaxH / 2);
    } else {
      var gap = W < 420 ? 4 : 6;
      var availW = W - 2 * padX - gap * (nzt.length - 1);
      var unit = Math.min(sqMaxH / maxAbs, availW / sumAbs);
      var cur = padX;
      each(nzt, function (o) {
        var side = Math.max(o.d * unit, 0.8);
        rrPath(ctx, cur, sqBase - side, side, side, Math.min(3, side / 3));
        ctx.fillStyle = o.neg ? "rgba(224,123,12,.22)" : "rgba(47,127,224,.20)"; ctx.fill();
        ctx.strokeStyle = o.neg ? "#e07b0c" : "#2f7fe0"; ctx.lineWidth = 1.5; ctx.stroke();
        if (side >= 17) {
          var lab = fmt(round2(o.d * o.d));
          ctx.font = "700 10px " + FONT;
          if (ctx.measureText(lab).width <= side - 5) {
            ctx.fillStyle = o.neg ? "#a4610a" : "#1c63bd";
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(lab, cur + side / 2, sqBase - side / 2);
          }
        }
        cur += side + gap;
      });
    }
  }

  function resizeDot() {
    if (!dCanvas) return;
    var box = dCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = cssW >= 560 ? Math.round(clamp(cssW * 0.76, 430, 520)) : Math.round(clamp(cssW * 1.30, 360, 440));
    if (cssW === dW && cssH === dH) return;
    dW = cssW; dH = cssH;
    dDpr = Math.min(window.devicePixelRatio || 1, 2);
    dCanvas.width = Math.round(dW * dDpr);
    dCanvas.height = Math.round(dH * dDpr);
    dCanvas.style.height = dH + "px";
    dCtx.setTransform(dDpr, 0, 0, dDpr, 0, 0);
    drawDots();
  }

  function updateDotsUI() {
    var st = stats1(dData), n = st.n, i;
    var ans = function (t) { return '<span class="answer">' + t + "</span>"; };

    $("stMean").textContent = fmt(st.mean);
    $("stMedian").textContent = fmt(st.median);
    $("stMode").textContent = st.modes.length ? st.modes.join(", ") : "없음";
    $("stDevSum").textContent = "0 ✓";
    $("stVar").textContent = fmt(st.variance);
    $("stSd").textContent = fmt(st.sd);
    $("dCountOut").textContent = n + "개";
    $("dAddBtn").disabled = n >= L1_MAX;
    $("dDelBtn").disabled = n <= L1_MIN;

    /* 편차 표시용 문자열 — 반올림 오차를 보정해 표시값의 합이 정확히 0이 되게 */
    var cents = st.devs.map(function (d) { return Math.round(d * 100); });
    var tot = 0; for (i = 0; i < cents.length; i++) tot += cents[i];
    if (tot !== 0) {
      var bi = 0;
      for (i = 1; i < cents.length; i++) if (Math.abs(cents[i]) > Math.abs(cents[bi])) bi = i;
      cents[bi] -= tot;
    }
    var devTerms = cents.map(function (c) {
      if (c < 0) return "(−" + fmt(Math.abs(c) / 100) + ")";
      return fmt(c / 100);
    }).join(" + ");
    var sqTerms = dData.map(function (v) { var d = v - st.mean; return fmt(round2(d * d)); }).join(" + ");
    var sumSqShown = fmt(round2(st.sumSq));
    var meanEq = isExact2(st.mean) ? "=" : "≈";
    var varEq = isExact2(st.variance) ? "=" : "≈";
    var sdEq = isExact2(st.sd) ? "=" : "≈";

    var h = "";
    h += '<div class="f-line">평균 = (' + dData.join(" + ") + ") ÷ " + n + " = " + st.sum + " ÷ " + n + " " + meanEq + " " + ans(fmt(st.mean)) + "</div>";
    h += '<div class="f-line">편차(자료 − 평균) = ' + ans(devTerms) + " = " + ans("0 ✓") + "</div>";
    h += '<div class="f-line">분산 = (편차²의 합) ÷ n = (' + ans(sqTerms) + ") ÷ " + n + " = " + ans(sumSqShown) + " ÷ " + n + " " + varEq + " " + ans(fmt(st.variance)) + "</div>";
    h += '<div class="f-line">표준편차 = √분산 = √' + ans(fmt(st.variance)) + " " + sdEq + " " + ans(fmt(st.sd)) + "</div>";
    h += '<div class="f-line">최빈값 규칙: 가장 많이 나타난 값(동률이면 모두) · 모든 값이 한 번씩만 나오면 없음 → 최빈값 ' + ans(st.modes.length ? st.modes.join(", ") : "없음") + "</div>";
    $("dFormula").innerHTML = h;
    if (window.ToolMask) ToolMask.sync();

    each($("dPresets").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === dPreset ? "true" : "false");
    });
    $("dSelHint").textContent = dSelected >= 0
      ? "점이 선택됐어요 — ← → 방향키로 1칸씩 옮기거나 ‘－ 점 삭제’로 지울 수 있어요."
      : "점을 누르면 선택됩니다. 선택한 점은 방향키(← →)로도 1칸씩 옮길 수 있어요.";
    if (dCanvas) {
      var dLabel = "자료 " + n + "개, 평균 " + fmt(st.mean) + ", 중앙값 " + fmt(st.median) + ", 최빈값 " + (st.modes.length ? st.modes.join(", ") : "없음") + ", 분산 " + fmt(st.variance) + ", 표준편차 " + fmt(st.sd) + "를 나타낸 수직선 그림";
      if (window.ToolMask) ToolMask.aria(dCanvas, dLabel);
      else dCanvas.setAttribute("aria-label", masked ? "수직선 위 자료 점 그림 (가리기 중)" : dLabel);
    }
    if (!masked) announce("자료 " + n + "개, 평균 " + fmt(st.mean) + ", 중앙값 " + fmt(st.median) + ", 최빈값 " + (st.modes.length ? st.modes.join(", ") : "없음") + ", 분산 " + fmt(st.variance) + ", 표준편차 " + fmt(st.sd) + "입니다.");
    if (window.ToolMask) ToolMask.sync();
  }

  function loadDPreset(id) {
    if (!L1_PRESETS[id]) return;
    dData = L1_PRESETS[id].slice();
    dPreset = id; dLastPreset = id; dSelected = -1; draggingD = -1;
    updateDotsUI(); drawDots();
  }
  function addDPoint() {
    if (dData.length >= L1_MAX) return;
    var st = stats1(dData);
    dData.push(clamp(Math.round(st.mean), 0, 20));
    dSelected = dData.length - 1; dPreset = null; draggingD = -1;
    updateDotsUI(); drawDots();
  }
  function removeDPoint() {
    if (dData.length <= L1_MIN) return;
    if (dSelected >= 0 && dSelected < dData.length) dData.splice(dSelected, 1);
    else dData.pop();
    dSelected = -1; dPreset = null; draggingD = -1;
    updateDotsUI(); drawDots();
  }
  function dPos(ev) {
    var r = dCanvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (dW / r.width), y: (ev.clientY - r.top) * (dH / r.height) };
  }
  function hitDot(p) {
    var g = dotGeom(), best = -1, bestD = 1e9, thr = g.dotR + (dW < 560 ? 13 : 8);
    for (var i = 0; i < dData.length; i++) {
      var cx = g.xOf(dData[i]), cy = g.dotY(g.levels[i]);
      var dd = Math.sqrt((p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy));
      if (dd <= thr && dd < bestD) { bestD = dd; best = i; }
    }
    return best;
  }

  /* ════════════════════════════════════════════════════════
     실험실 2 — 산점도와 상관관계
     ════════════════════════════════════════════════════════ */
  var SC_LIMIT = 40;
  var SC_PRESETS = {
    strong: [[2, 3], [4, 5], [5, 7], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [18, 19]],
    weak: [[2, 8], [4, 4], [5, 11], [7, 5], [9, 12], [11, 7], [13, 15], [15, 9], [17, 17], [18, 12]],
    neg: [[2, 17], [4, 16], [5, 14], [7, 13], [9, 11], [11, 10], [13, 7], [15, 6], [17, 4], [18, 2]],
    none: [[3, 10], [5, 16], [6, 4], [9, 8], [10, 14], [12, 5], [14, 12], [16, 7], [17, 15], [18, 9]],
    outlier: [[3, 4], [5, 6], [6, 6], [8, 9], [10, 9], [12, 11], [14, 13], [15, 13], [17, 16], [18, 2]]
  };
  function copyPreset(id) { return SC_PRESETS[id].map(function (p) { return { x: p[0], y: p[1] }; }); }
  var scData = copyPreset("strong");
  var scPreset = "strong", scLastPreset = "strong";
  var scSel = -1, draggingS = -1;

  function stats2(pts) {
    var n = pts.length;
    if (!n) return { n: 0, sx: 0, sy: 0, mx: NaN, my: NaN, sxx: 0, syy: 0, sxy: 0, r: NaN };
    var sx = 0, sy = 0, i;
    for (i = 0; i < n; i++) { sx += pts[i].x; sy += pts[i].y; }
    var mx = sx / n, my = sy / n, sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < n; i++) {
      var dx = pts[i].x - mx, dy = pts[i].y - my;
      sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    var r = (sxx > 1e-12 && syy > 1e-12) ? sxy / Math.sqrt(sxx * syy) : NaN;
    return { n: n, sx: sx, sy: sy, mx: mx, my: my, sxx: sxx, syy: syy, sxy: sxy, r: r };
  }

  function verdictOf(st) {
    if (st.n === 0) return { kind: "none", main: "점이 없어요", badge: "·", cls: "neutral", note: "캔버스 빈 곳을 누르면 점이 추가됩니다." };
    if (st.n < 3) return { kind: "none", main: "점이 더 필요해요", badge: "?", cls: "neutral", note: "점을 3개 이상 놓아야 상관관계를 판단할 수 있어요." };
    if (isNaN(st.r)) return { kind: "none", main: "판정할 수 없어요", badge: "?", cls: "neutral", note: "x 값이나 y 값이 모두 같아 경향을 판단할 수 없어요." };
    var r = st.r, a = Math.abs(r);
    if (a < 0.3) return { kind: "none", main: "상관관계가 거의 없음", badge: "무", cls: "none", note: "x와 y 사이에 뚜렷한 경향이 없어요. 점이 넓게 흩어져 있습니다." };
    var strong = a >= 0.7;
    if (r > 0) return { kind: "pos", main: strong ? "강한 양의 상관관계" : "약한 양의 상관관계", badge: "양", cls: "pos", note: strong ? "x가 커질수록 y도 커지는 경향이 아주 뚜렷해요." : "x가 커질수록 y가 커지는 경향이 있지만 점들이 꽤 흩어져 있어요." };
    return { kind: "neg", main: strong ? "강한 음의 상관관계" : "약한 음의 상관관계", badge: "음", cls: "neg", note: strong ? "x가 커질수록 y는 작아지는 경향이 아주 뚜렷해요." : "x가 커질수록 y가 작아지는 경향이 있지만 점들이 꽤 흩어져 있어요." };
  }

  var sCanvas = $("scatterCanvas");
  var sCtx = sCanvas ? sCanvas.getContext("2d") : null;
  var sW = 0, sH = 0, sDpr = 1;

  function scGeom() {
    var narrow = sW < 560;
    var padL = narrow ? 30 : 42, padR = narrow ? 16 : 26, padT = narrow ? 18 : 24, padB = narrow ? 30 : 36;
    var availW = sW - padL - padR, availH = sH - padT - padB;
    var plotSize = Math.max(120, Math.min(availW, availH));
    var plotX = padL + (availW - plotSize) / 2;
    var plotY = padT + (availH - plotSize) / 2;
    var scale = plotSize / 20;
    return {
      narrow: narrow, plotX: plotX, plotY: plotY, plotSize: plotSize, scale: scale,
      px: function (v) { return plotX + v * scale; },
      py: function (v) { return plotY + plotSize - v * scale; },
      xv: function (x) { return (x - plotX) / scale; },
      yv: function (y) { return (plotY + plotSize - y) / scale; }
    };
  }

  function drawScatter() {
    if (!sCtx || !sW || !sH) return;
    var ctx = sCtx, W = sW, H = sH, g = scGeom();
    var X0 = g.plotX, Y0 = g.plotY, PS = g.plotSize;
    ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#fbfdff"); bg.addColorStop(1, "#f6faff");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    /* 판 */
    rrPath(ctx, X0, Y0, PS, PS, 10);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = "#dbeaf3"; ctx.lineWidth = 1.2; ctx.stroke();

    /* 격자 */
    ctx.save(); rrPath(ctx, X0, Y0, PS, PS, 10); ctx.clip();
    var i;
    for (i = 0; i <= 20; i++) {
      var major = i % 5 === 0;
      ctx.strokeStyle = major ? "#e0ebf4" : "#f1f6fb";
      ctx.lineWidth = major ? 1.2 : 1;
      ctx.beginPath(); ctx.moveTo(g.px(i), Y0); ctx.lineTo(g.px(i), Y0 + PS); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X0, g.py(i)); ctx.lineTo(X0 + PS, g.py(i)); ctx.stroke();
    }
    ctx.restore();

    /* 축 눈금 숫자 */
    ctx.fillStyle = "#5b6f83"; ctx.font = "700 10.5px " + FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (i = 0; i <= 20; i += 5) ctx.fillText(String(i), g.px(i), Y0 + PS + 6);
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (i = 0; i <= 20; i += 5) ctx.fillText(String(i), X0 - 6, g.py(i));
    /* 축 이름 */
    ctx.fillStyle = "#33495e"; ctx.font = "900 11.5px " + FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillText("x", X0 + PS, Y0 + PS + 21);
    ctx.textBaseline = "bottom";
    ctx.fillText("y", X0, Y0 - 9);

    var st = stats2(scData), vd = verdictOf(st), n = st.n;
    var finiteMeans = n > 0 && isFinite(st.mx) && isFinite(st.my);
    var pr = g.narrow ? 5.5 : 6.5;

    if (!masked && finiteMeans) {
      var mxp = g.px(st.mx), myp = g.py(st.my);

      /* 4사분면 색 (곱의 부호) */
      ctx.save(); rrPath(ctx, X0, Y0, PS, PS, 10); ctx.clip();
      ctx.fillStyle = "rgba(47,127,224,.085)";
      ctx.fillRect(mxp, Y0, X0 + PS - mxp, myp - Y0);
      ctx.fillRect(X0, myp, mxp - X0, Y0 + PS - myp);
      ctx.fillStyle = "rgba(224,123,12,.085)";
      ctx.fillRect(X0, Y0, mxp - X0, myp - Y0);
      ctx.fillRect(mxp, myp, X0 + PS - mxp, Y0 + PS - myp);
      ctx.restore();

      /* 평균선 */
      ctx.save();
      ctx.setLineDash([6, 5]); ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(122,92,240,.85)";
      ctx.beginPath(); ctx.moveTo(mxp, Y0); ctx.lineTo(mxp, Y0 + PS); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X0, myp); ctx.lineTo(X0 + PS, myp); ctx.stroke();
      ctx.restore();

      /* 추세선 (최소제곱) */
      if (n >= 3 && !isNaN(st.r) && st.sxx > 1e-12) {
        var b = st.sxy / st.sxx;
        var cand = [];
        function pushCand(xv, yv) {
          if (xv >= -1e-9 && xv <= 20 + 1e-9 && yv >= -1e-9 && yv <= 20 + 1e-9) cand.push({ x: clamp(xv, 0, 20), y: clamp(yv, 0, 20) });
        }
        pushCand(0, st.my + b * (0 - st.mx));
        pushCand(20, st.my + b * (20 - st.mx));
        if (Math.abs(b) > 1e-9) {
          pushCand(st.mx + (0 - st.my) / b, 0);
          pushCand(st.mx + (20 - st.my) / b, 20);
        }
        var p1 = null, p2 = null, best = -1, a1, a2;
        for (a1 = 0; a1 < cand.length; a1++) {
          for (a2 = a1 + 1; a2 < cand.length; a2++) {
            var ddx = cand[a1].x - cand[a2].x, ddy = cand[a1].y - cand[a2].y, dd = ddx * ddx + ddy * ddy;
            if (dd > best) { best = dd; p1 = cand[a1]; p2 = cand[a2]; }
          }
        }
        if (p1 && p2 && best > 0.5) {
          if (p1.x > p2.x) { var tp = p1; p1 = p2; p2 = tp; }
          var col = vd.kind === "pos" ? "#2f7fe0" : vd.kind === "neg" ? "#e07b0c" : "#94a3b8";
          var ax1 = g.px(p1.x), ay1 = g.py(p1.y), ax2 = g.px(p2.x), ay2 = g.py(p2.y);
          ctx.save();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.setLineDash([8, 5]); ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(ax1, ay1); ctx.lineTo(ax2, ay2); ctx.stroke();
          ctx.setLineDash([]);
          var ang = Math.atan2(ay2 - ay1, ax2 - ax1), ah = 9;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(ax2, ay2);
          ctx.lineTo(ax2 - ah * Math.cos(ang - 0.42), ay2 - ah * Math.sin(ang - 0.42));
          ctx.lineTo(ax2 - ah * Math.cos(ang + 0.42), ay2 - ah * Math.sin(ang + 0.42));
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }

      /* 평균선 이름표 x̄ · ȳ */
      ctx.font = "700 10.5px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var tw1 = ctx.measureText("x̄").width + 10;
      var tx1 = clamp(mxp - tw1 / 2, X0 + 2, X0 + PS - tw1 - 2), ty1 = Y0 + 3;
      rrPath(ctx, tx1, ty1, tw1, 15, 6); ctx.fillStyle = "rgba(246,244,255,.96)"; ctx.fill();
      ctx.strokeStyle = "#c9b8fb"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#4a31c0"; ctx.fillText("x̄", tx1 + tw1 / 2, ty1 + 8);
      var tw2 = ctx.measureText("ȳ").width + 10;
      var tx2 = X0 + 3, ty2 = clamp(myp - 7.5, Y0 + 20, Y0 + PS - 17);
      rrPath(ctx, tx2, ty2, tw2, 15, 6); ctx.fillStyle = "rgba(246,244,255,.96)"; ctx.fill();
      ctx.strokeStyle = "#c9b8fb"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#4a31c0"; ctx.fillText("ȳ", tx2 + tw2 / 2, ty2 + 8);
    }

    /* 점 */
    for (i = 0; i < scData.length; i++) {
      var p = scData[i], cxp = g.px(p.x), cyp = g.py(p.y), sel = i === scSel;
      if (sel) {
        ctx.beginPath(); ctx.arc(cxp, cyp, pr + 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(245,159,0,.25)"; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cxp, cyp, pr + (sel ? 1.5 : 0), 0, Math.PI * 2);
      ctx.fillStyle = sel ? "#f59f00" : "#5b3fd0"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    }

    /* 선택한 점 좌표 (가리기 중에는 숨김) */
    if (!masked && scSel >= 0 && scData[scSel]) {
      var sp = scData[scSel], label = "(" + sp.x + ", " + sp.y + ")";
      ctx.font = "700 11px " + FONT;
      var lw = ctx.measureText(label).width + 12;
      var lx = clamp(g.px(sp.x) - lw / 2, X0 + 2, X0 + PS - lw - 2);
      var ly = g.py(sp.y) - pr - 25;
      if (ly < Y0 + 2) ly = g.py(sp.y) + pr + 7;
      rrPath(ctx, lx, ly, lw, 18, 7); ctx.fillStyle = "#fff7ea"; ctx.fill();
      ctx.strokeStyle = "#f6cf9d"; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = "#a4610a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, lx + lw / 2, ly + 9.5);
    }

    if (!scData.length) {
      ctx.fillStyle = "#64748b"; ctx.font = "700 13px " + FONT;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("빈 곳을 누르면 점이 추가됩니다", X0 + PS / 2, Y0 + PS / 2);
    }
    if (masked) drawMaskedPill(ctx, "🙈 가리기 중 — 점 그림만");
  }

  function resizeScatter() {
    if (!sCanvas) return;
    var box = sCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = cssW >= 560 ? Math.round(clamp(cssW * 0.76, 430, 520)) : Math.round(clamp(cssW * 1.18, 330, 440));
    if (cssW === sW && cssH === sH) return;
    sW = cssW; sH = cssH;
    sDpr = Math.min(window.devicePixelRatio || 1, 2);
    sCanvas.width = Math.round(sW * sDpr);
    sCanvas.height = Math.round(sH * sDpr);
    sCanvas.style.height = sH + "px";
    sCtx.setTransform(sDpr, 0, 0, sDpr, 0, 0);
    drawScatter();
  }

  function updateScUI() {
    var st = stats2(scData), n = st.n, vd = verdictOf(st);
    $("scCountOut").textContent = n + "개";
    $("stN").textContent = n + "개";
    $("stMeanX").textContent = n ? fmt(st.mx) : "—";
    $("stMeanY").textContent = n ? fmt(st.my) : "—";
    $("stR").textContent = (n >= 3 && !isNaN(st.r)) ? fmtR(st.r) : "—";

    var vb = $("scVerdict");
    vb.className = "verdict hide-while-masked " + (vd.cls === "pos" ? "pos" : vd.cls === "neg" ? "neg" : "none");
    $("scVerdictMain").textContent = vd.main;
    var badge = $("scBadge");
    badge.textContent = vd.badge;
    badge.className = "v-badge " + vd.cls;
    $("scR").textContent = (n >= 3 && !isNaN(st.r)) ? ("r = " + fmtR(st.r)) : (n >= 3 ? "r 계산 불가" : "점 " + n + "개");
    $("scVerdictNote").textContent = vd.note;

    /* 수식 줄 */
    var h = "";
    if (!n) {
      h = '<div class="f-line">점이 없습니다 — 캔버스 빈 곳을 누르면 점이 추가됩니다.</div>';
    } else {
      if (n <= 12) {
        h += '<div class="f-line">x̄ = (' + scData.map(function (p) { return p.x; }).join(" + ") + ") ÷ " + n + " = " + st.sx + " ÷ " + n + " " + (isExact2(st.mx) ? "=" : "≈") + " " + fmt(st.mx) + "</div>";
        h += '<div class="f-line">ȳ = (' + scData.map(function (p) { return p.y; }).join(" + ") + ") ÷ " + n + " = " + st.sy + " ÷ " + n + " " + (isExact2(st.my) ? "=" : "≈") + " " + fmt(st.my) + "</div>";
      } else {
        h += '<div class="f-line">x̄ = (x의 합 ' + st.sx + ") ÷ " + n + " " + (isExact2(st.mx) ? "=" : "≈") + " " + fmt(st.mx) + " · ȳ = (y의 합 " + st.sy + ") ÷ " + n + " " + (isExact2(st.my) ? "=" : "≈") + " " + fmt(st.my) + "</div>";
      }
      if (n >= 3 && !isNaN(st.r)) {
        var sxyS = fmtS(round2(st.sxy)), sxxS = fmt(round2(st.sxx)), syyS = fmt(round2(st.syy));
        h += '<div class="f-line">r = Σ(x−x̄)(y−ȳ) ÷ √(Σ(x−x̄)² × Σ(y−ȳ)²) = ' + sxyS + " ÷ √(" + sxxS + " × " + syyS + ") ≈ <b>" + fmtR(st.r) + "</b></div>";
      } else if (n >= 3) {
        h += '<div class="f-note">x 값이나 y 값이 모두 같아 상관계수 r을 계산할 수 없어요.</div>';
      } else {
        h += '<div class="f-note">점이 3개 이상일 때 상관계수 r과 상관관계를 판정할 수 있어요.</div>';
      }
    }
    $("scFormula").innerHTML = h;

    each($("scPresets").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === scPreset ? "true" : "false");
    });
    $("scDelSelBtn").disabled = scSel < 0;
    $("scSelHint").textContent = scSel >= 0
      ? "점이 선택됐어요 — 방향키(← → ↑ ↓)로 옮기거나 Delete·‘선택한 점 삭제’로 지울 수 있어요."
      : "점을 누르면 선택됩니다. 선택한 점은 방향키(← → ↑ ↓)로 1칸씩 옮길 수 있어요.";
    if (sCanvas) {
      var sLabel = n ? "산점도: 점 " + n + "개, x의 평균 " + fmt(st.mx) + ", y의 평균 " + fmt(st.my) + (n >= 3 && !isNaN(st.r) ? ", " + vd.main + ", r = " + fmtR(st.r) : "") + "을 나타낸 그림" : "점이 없는 산점도 판";
      if (window.ToolMask) ToolMask.aria(sCanvas, sLabel);
      else sCanvas.setAttribute("aria-label", masked ? "산점도 점 그림 (가리기 중)" : sLabel);
    }
    if (!masked) {
      var nowV = Date.now();
      if (lastVerdictKind !== null && vd.kind !== lastVerdictKind && nowV - lastVerdictAt > 350) {
        sfxPlay(vd.kind === "none" ? "click" : "chime");
        lastVerdictAt = nowV;
      }
      lastVerdictKind = vd.kind;
      announce("점 " + n + "개, " + vd.main + (n >= 3 && !isNaN(st.r) ? ", 상관계수 " + fmtR(st.r) : "") + "입니다.");
    }
  }

  function loadScPreset(id) {
    if (!SC_PRESETS[id]) return;
    scData = copyPreset(id);
    scPreset = id; scLastPreset = id; scSel = -1; draggingS = -1;
    updateScUI(); drawScatter();
  }
  function deleteScSel() {
    if (scSel < 0 || !scData[scSel]) return;
    scData.splice(scSel, 1); scSel = -1; scPreset = null;
    updateScUI(); drawScatter();
  }
  function sPos(ev) {
    var r = sCanvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (sW / r.width), y: (ev.clientY - r.top) * (sH / r.height) };
  }
  function hitPoint(p) {
    var g = scGeom(), pr = g.narrow ? 5.5 : 6.5, thr = pr + (g.narrow ? 12 : 9);
    var best = -1, bestD = 1e9;
    for (var i = 0; i < scData.length; i++) {
      var cx = g.px(scData[i].x), cy = g.py(scData[i].y);
      var dd = Math.sqrt((p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy));
      if (dd <= thr && dd < bestD) { bestD = dd; best = i; }
    }
    return best;
  }

  /* ════════════════════════════════════════════════════════
     수업용 가리기 토글
     ════════════════════════════════════════════════════════ */
  var masked = false;
  function setMasked(on) {
    masked = !!on;
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    var bar = $("maskBar");
    if (bar) bar.classList.toggle("on", masked);
    each(document.querySelectorAll(".mask-toggle"), function (b) {
      b.setAttribute("aria-pressed", masked ? "true" : "false");
      var t = masked ? b.getAttribute("data-on") : b.getAttribute("data-off");
      if (t) b.textContent = t;
    });
    updateDotsUI(); updateScUI(); drawDots(); drawScatter();
    if (window.ToolMask) ToolMask.sync();
  }

  /* ════════════════════════════════════════════════════════
     이벤트 연결
     ════════════════════════════════════════════════════════ */
  each(document.querySelectorAll(".mask-toggle"), function (b) {
    b.addEventListener("click", function () { sfxPlay("reveal"); setMasked(!masked); });
  });

  /* 실험실 1 */
  if (dCanvas) {
    each($("dPresets").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { sfxPlay("click"); loadDPreset(b.getAttribute("data-preset")); });
    });
    $("dAddBtn").addEventListener("click", function () { sfxPlay("pop"); addDPoint(); });
    $("dDelBtn").addEventListener("click", function () { sfxPlay("click"); removeDPoint(); });
    $("dResetBtn").addEventListener("click", function () { sfxPlay("click"); loadDPreset(dLastPreset); });

    dCanvas.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      var p = dPos(ev), hit = hitDot(p);
      if (hit >= 0) {
        dSelected = hit; draggingD = hit;
        try { dCanvas.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
      } else {
        dSelected = -1;
      }
      updateDotsUI(); drawDots();
      try { dCanvas.focus({ preventScroll: true }); } catch (e2) {}
    });
    dCanvas.addEventListener("pointermove", function (ev) {
      if (draggingD < 0) return;
      var p = dPos(ev), g = dotGeom();
      var raw = Math.round(g.valOf(p.x));
      if (raw < 0 || raw > 20) showClamp("자료 값은 0~20 범위 안으로 맞춰요.");
      var v = clamp(raw, 0, 20);
      if (v !== dData[draggingD]) {
        dData[draggingD] = v; dPreset = null;
        updateDotsUI(); drawDots();
      }
    });
    function endDragD(ev) {
      if (draggingD < 0) return;
      draggingD = -1;
      try { if (dCanvas.hasPointerCapture(ev.pointerId)) dCanvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      updateDotsUI(); drawDots();
    }
    dCanvas.addEventListener("pointerup", endDragD);
    dCanvas.addEventListener("pointercancel", endDragD);
    dCanvas.addEventListener("keydown", function (ev) {
      if (dSelected < 0 || dSelected >= dData.length) return;
      var k = ev.key;
      if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
        var dv = (k === "ArrowRight" || k === "ArrowUp") ? 1 : -1;
        var rawN = dData[dSelected] + dv;
        if (rawN < 0 || rawN > 20) showClamp("자료 값은 0~20 범위 안으로 맞춰요.");
        var nv = clamp(rawN, 0, 20);
        if (nv !== dData[dSelected]) { dData[dSelected] = nv; dPreset = null; updateDotsUI(); drawDots(); }
        ev.preventDefault();
      } else if (k === "Delete" || k === "Backspace") {
        if (dData.length > L1_MIN) {
          dData.splice(dSelected, 1); dSelected = -1; dPreset = null;
          updateDotsUI(); drawDots(); ev.preventDefault();
        }
      } else if (k === "Escape") {
        dSelected = -1; updateDotsUI(); drawDots();
      }
    });
    if (window.ResizeObserver) new ResizeObserver(resizeDot).observe(dCanvas.parentElement);
    window.addEventListener("resize", resizeDot);
  }

  /* 실험실 2 */
  if (sCanvas) {
    each($("scPresets").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { sfxPlay("click"); loadScPreset(b.getAttribute("data-preset")); });
    });
    $("scDelSelBtn").addEventListener("click", function () { sfxPlay("click"); deleteScSel(); });
    $("scResetBtn").addEventListener("click", function () { sfxPlay("click"); loadScPreset(scLastPreset); });

    sCanvas.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      var p = sPos(ev), hit = hitPoint(p), g = scGeom();
      var inPlot = p.x >= g.plotX - 8 && p.x <= g.plotX + g.plotSize + 8 && p.y >= g.plotY - 8 && p.y <= g.plotY + g.plotSize + 8;
      if (hit >= 0) {
        scSel = hit; draggingS = hit;
        try { sCanvas.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
      } else if (inPlot && scData.length < SC_LIMIT) {
        var xv = clamp(Math.round(g.xv(p.x)), 0, 20), yv = clamp(Math.round(g.yv(p.y)), 0, 20);
        scData.push({ x: xv, y: yv });
        scSel = scData.length - 1; draggingS = scSel; scPreset = null;
        sfxPlay("pop");
        try { sCanvas.setPointerCapture(ev.pointerId); } catch (e2) {}
        ev.preventDefault();
      } else if (!inPlot) {
        scSel = -1;
      }
      updateScUI(); drawScatter();
      try { sCanvas.focus({ preventScroll: true }); } catch (e3) {}
    });
    sCanvas.addEventListener("pointermove", function (ev) {
      var p = sPos(ev), g = scGeom();
      if (draggingS >= 0) {
        var xv = clamp(Math.round(g.xv(p.x)), 0, 20), yv = clamp(Math.round(g.yv(p.y)), 0, 20);
        var pt = scData[draggingS];
        if (pt && (pt.x !== xv || pt.y !== yv)) {
          pt.x = xv; pt.y = yv; scPreset = null;
          updateScUI(); drawScatter();
        }
        sCanvas.style.cursor = "grabbing";
      } else {
        var inPlot = p.x >= g.plotX - 8 && p.x <= g.plotX + g.plotSize + 8 && p.y >= g.plotY - 8 && p.y <= g.plotY + g.plotSize + 8;
        sCanvas.style.cursor = inPlot ? (hitPoint(p) >= 0 ? "grab" : "crosshair") : "default";
      }
    });
    function endDragS(ev) {
      if (draggingS < 0) return;
      draggingS = -1;
      try { if (sCanvas.hasPointerCapture(ev.pointerId)) sCanvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      sCanvas.style.cursor = "crosshair";
      updateScUI(); drawScatter();
    }
    sCanvas.addEventListener("pointerup", endDragS);
    sCanvas.addEventListener("pointercancel", endDragS);
    sCanvas.addEventListener("dblclick", function (ev) {
      var p = sPos(ev), hit = hitPoint(p);
      if (hit >= 0) {
        scData.splice(hit, 1); scSel = -1; draggingS = -1; scPreset = null;
        sfxPlay("click");
        updateScUI(); drawScatter(); ev.preventDefault();
      }
    });
    sCanvas.addEventListener("keydown", function (ev) {
      if (scSel < 0 || !scData[scSel]) return;
      var k = ev.key, pt = scData[scSel], changed = false;
      if (k === "ArrowLeft") { pt.x = clamp(pt.x - 1, 0, 20); changed = true; }
      else if (k === "ArrowRight") { pt.x = clamp(pt.x + 1, 0, 20); changed = true; }
      else if (k === "ArrowUp") { pt.y = clamp(pt.y + 1, 0, 20); changed = true; }
      else if (k === "ArrowDown") { pt.y = clamp(pt.y - 1, 0, 20); changed = true; }
      else if (k === "Delete" || k === "Backspace") {
        scData.splice(scSel, 1); scSel = -1; scPreset = null; changed = true;
      } else if (k === "Escape") {
        scSel = -1; updateScUI(); drawScatter(); return;
      }
      if (changed) { scPreset = null; updateScUI(); drawScatter(); ev.preventDefault(); }
    });
    if (window.ResizeObserver) new ResizeObserver(resizeScatter).observe(sCanvas.parentElement);
    window.addEventListener("resize", resizeScatter);
  }

  /* 초기화 */
  sfxInit();
  updateDotsUI(); updateScUI();
  resizeDot(); resizeScatter();
})();
