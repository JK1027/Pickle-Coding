/* 다항식의 곱셈 · 인수분해 대수 타일 실험기 — 중3 도구 */
(function () {
  "use strict";

  var MINUS = "−";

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

  function $(id) { return document.getElementById(id); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function nfmt(n) { return n < 0 ? MINUS + Math.abs(n) : String(n); }
  function wrapNeg(n) { return n < 0 ? "(" + nfmt(n) + ")" : String(n); }
  function xterm(c) { return c === 1 ? "x" : (c === -1 ? MINUS + "x" : c + "x"); }

  /* 다항식 문자열: terms = [[계수, "x²"|"x"|""], ...] */
  function polyStr(terms) {
    var s = "";
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (!c) return;
      var ac = Math.abs(c);
      var coef = (v && ac === 1) ? "" : String(ac);
      var piece = coef + v;
      if (!s) s = (c < 0 ? MINUS : "") + piece;
      else s += (c < 0 ? " " + MINUS + " " : " + ") + piece;
    });
    return s || "0";
  }

  /* ── 캔버스 글자·도형 도우미 ─────────────────────────── */
  function fitText(ctx, text, maxW, size, weight) {
    ctx.font = (weight || "800") + " " + size + 'px "Noto Sans KR",system-ui,sans-serif';
    var w = ctx.measureText(text).width;
    if (w > maxW && w > 0) size = Math.max(5, size * maxW / w);
    ctx.font = (weight || "800") + " " + size + 'px "Noto Sans KR",system-ui,sans-serif';
    return size;
  }

  function rrectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBox(ctx, x, y, w, h, o) {
    if (w <= 0.5 || h <= 0.5) return;
    ctx.save();
    var rad = Math.min(o.radius == null ? 7 : o.radius, w / 2, h / 2);
    function path() { rrectPath(ctx, x, y, w, h, rad); }
    path();
    ctx.fillStyle = o.fill || "#fff";
    ctx.fill();
    if (o.hatch) {
      ctx.save(); path(); ctx.clip();
      ctx.strokeStyle = o.hatch; ctx.lineWidth = 1.25;
      for (var d = -h; d < w + h; d += 9) {
        ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke();
      }
      ctx.restore();
    }
    if (o.stroke) {
      ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1.6;
      if (o.dash) ctx.setLineDash(o.dash);
      path(); ctx.stroke(); ctx.setLineDash([]);
    }
    var small = Math.min(w, h);
    var showSub = !!o.sub && small >= 58 && h >= 48;
    if (o.main) {
      var fMain = clamp(small * (showSub ? 0.27 : 0.3), 8, 22);
      fMain = fitText(ctx, o.main, w - 10, fMain, "900");
      if (fMain >= 10) {
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = o.color || "#1e293b";
        ctx.font = '900 ' + fMain.toFixed(1) + 'px "Noto Sans KR",system-ui,sans-serif';
        var cy = y + h / 2 + (showSub ? -fMain * 0.42 : 0);
        ctx.fillText(o.main, x + w / 2, cy);
        if (showSub) {
          var fSub = fitText(ctx, o.sub, w - 10, clamp(small * 0.17, 8, 13), "800");
          if (fSub >= 8.5) {
            ctx.font = '800 ' + fSub.toFixed(1) + 'px "Noto Sans KR",system-ui,sans-serif';
            ctx.fillStyle = o.subColor || o.color || "#334155";
            ctx.globalAlpha = 0.85;
            ctx.fillText(o.sub, x + w / 2, cy + fMain * 0.96);
            ctx.globalAlpha = 1;
          }
        }
      }
    }
    ctx.restore();
  }

  function dimH(ctx, x0, x1, y, label, color) {
    if (x1 - x0 < 2) return;
    color = color || "#7b8ea0";
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y - 4); ctx.lineTo(x0, y + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y - 4); ctx.lineTo(x1, y + 4); ctx.stroke();
    var sz = fitText(ctx, label, Math.max(16, x1 - x0 - 4), 12, "800");
    if (sz >= 8.5) {
      ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.fillText(label, (x0 + x1) / 2, y - 4);
    }
    ctx.restore();
  }

  function dimV(ctx, y0, y1, x, label, color) {
    if (y1 - y0 < 2) return;
    color = color || "#7b8ea0";
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, y0); ctx.lineTo(x + 4, y0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, y1); ctx.lineTo(x + 4, y1); ctx.stroke();
    var sz = fitText(ctx, label, Math.max(16, y1 - y0 - 4), 12, "800");
    if (sz >= 8.5) {
      ctx.save();
      ctx.translate(x - 7, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /* 전체 길이 + 중간 눈금 하나 */
  function dimHTotal(ctx, x0, xMid, x1, y, label, color) {
    if (x1 - x0 < 2) return;
    color = color || "#5b3fd0";
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    [x0, x1].forEach(function (xv) {
      ctx.beginPath(); ctx.moveTo(xv, y - 5); ctx.lineTo(xv, y + 5); ctx.stroke();
    });
    if (xMid > x0 + 2 && xMid < x1 - 2) {
      ctx.beginPath(); ctx.moveTo(xMid, y - 4); ctx.lineTo(xMid, y + 4); ctx.stroke();
    }
    var sz = fitText(ctx, label, Math.max(40, x1 - x0 - 8), 13, "900");
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.font = '900 ' + sz.toFixed(1) + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.fillText(label, (x0 + x1) / 2, y - 5);
    ctx.restore();
  }

  function dimVTotal(ctx, y0, yMid, y1, x, label, color) {
    if (y1 - y0 < 2) return;
    color = color || "#5b3fd0";
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    [y0, y1].forEach(function (yv) {
      ctx.beginPath(); ctx.moveTo(x - 5, yv); ctx.lineTo(x + 5, yv); ctx.stroke();
    });
    if (yMid > y0 + 2 && yMid < y1 - 2) {
      ctx.beginPath(); ctx.moveTo(x - 4, yMid); ctx.lineTo(x + 4, yMid); ctx.stroke();
    }
    var sz = fitText(ctx, label, Math.max(40, y1 - y0 - 8), 13, "900");
    ctx.save();
    ctx.translate(x - 8, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.font = '900 ' + sz.toFixed(1) + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.fillText(label, 0, 0);
    ctx.restore();
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════════
     수업용 가리기 (전체 공유 상태)
     ══════════════════════════════════════════════════════ */
  var masked = false;
  var l1MaskBtn, l2MaskBtn;
  function syncMask() {
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    l1MaskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    l2MaskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    l1MaskBtn.textContent = masked ? "🙈 가리기 켜짐 — 눌러서 보이기" : "🙈 전개식·결과 가리기";
    l2MaskBtn.textContent = masked ? "🙈 가리기 켜짐 — 눌러서 보이기" : "🙈 인수분해 결과 가리기";
  }

  /* ══════════════════════════════════════════════════════
     실험실 1 — 곱셈공식 · 넓이 모델
     ══════════════════════════════════════════════════════ */
  var l1Canvas = $("l1Canvas"), l1Ctx = l1Canvas.getContext("2d");
  var l1W = 0, l1H = 0, l1DPR = 1;
  var l1ARange = $("l1ARange"), l1BRange = $("l1BRange"), l1Preset = $("l1Preset");

  var L1 = [
    { key: "sum", title: "(a + b)²", defA: 2, defB: 3, minA: 1, maxA: 8, minB: 1, maxB: 8,
      lblA: "a (한 변의 왼쪽 부분)", lblB: "b (한 변의 나머지 부분)",
      hint: "a, b는 정수 길이(1~8)입니다." },
    { key: "diff", title: "(a − b)²", defA: 5, defB: 2, minA: 2, maxA: 8, minB: 1, maxB: 7,
      lblA: "a (큰 정사각형의 한 변)", lblB: "b (빼는 길이, 항상 a > b)",
      hint: "a > b가 되도록 b는 a − 1 이하로 자동 조절됩니다." },
    { key: "sqdiff", title: "(a + b)(a − b)", defA: 5, defB: 2, minA: 2, maxA: 8, minB: 1, maxB: 7,
      lblA: "a (큰 정사각형의 한 변)", lblB: "b (떼어 내는 길이, 항상 a > b)",
      hint: "a > b가 되도록 b는 a − 1 이하로 자동 조절됩니다." },
    { key: "monic", title: "(x + a)(x + b)", defA: 2, defB: 3, minA: 1, maxA: 6, minB: 1, maxB: 6,
      lblA: "a (가로의 상수항)", lblB: "b (세로의 상수항)",
      hint: "x는 변하는 수, a와 b는 1~6의 정수입니다." }
  ];
  var l1 = { preset: 0, a: 2, b: 3 };

  function drawL1Sum(a, b) {
    var ctx = l1Ctx, W = l1W, H = l1H;
    var padL = 44, padR = 18, padT = 40, padB = 16;
    var availW = W - padL - padR, availH = H - padT - padB;
    var side = a + b;
    var s = Math.min(availW / side, availH / side);
    var S = side * s;
    var ox = padL + (availW - S) / 2, oy = padT + (availH - S) / 2;
    var aw = a * s, bw = b * s;
    drawBox(ctx, ox, oy, aw, aw, { fill: "#ede9fe", stroke: "#a78bfa", main: "a²", sub: "= " + (a * a), color: "#5b3fd0" });
    drawBox(ctx, ox + aw, oy, bw, aw, { fill: "#d9f5ef", stroke: "#5cc8b5", main: "ab", sub: "= " + (a * b), color: "#0b7a6f" });
    drawBox(ctx, ox, oy + aw, aw, bw, { fill: "#fff0e3", stroke: "#f5b07a", main: "ab", sub: "= " + (a * b), color: "#a4570a" });
    drawBox(ctx, ox + aw, oy + aw, bw, bw, { fill: "#fff4cc", stroke: "#f0c04a", main: "b²", sub: "= " + (b * b), color: "#8a5a00" });
    dimH(ctx, ox, ox + aw, oy - 12, "a = " + a);
    dimH(ctx, ox + aw, ox + S, oy - 12, "b = " + b);
    dimV(ctx, oy, oy + aw, ox - 12, "a = " + a);
    dimV(ctx, oy + aw, oy + S, ox - 12, "b = " + b);
  }

  function drawL1Diff(a, b) {
    var ctx = l1Ctx, W = l1W, H = l1H;
    var padL = 44, padR = 18, padT = 40, padB = 16;
    var availW = W - padL - padR, availH = H - padT - padB;
    var s = Math.min(availW / a, availH / a);
    var S = a * s;
    var ox = padL + (availW - S) / 2, oy = padT + (availH - S) / 2;
    var cw = (a - b) * s, bw = b * s;
    /* 뺄셈 타일: 가로·세로 ab 직사각형 두 개 */
    drawBox(ctx, ox, oy + cw, S, bw, { fill: "#fff0ec", stroke: "#e08a7a", hatch: "#f2b3a4", radius: 2 });
    drawBox(ctx, ox + cw, oy, bw, S, { fill: "#fff0ec", stroke: "#e08a7a", hatch: "#f2b3a4", radius: 2 });
    /* 결과 정사각형 (a − b)² */
    drawBox(ctx, ox, oy, cw, cw, { fill: "#ede9fe", stroke: "#a78bfa", main: "(a−b)²", sub: "= " + ((a - b) * (a - b)), color: "#5b3fd0", radius: 5 });
    /* 두 번 뺀 모서리 b²은 한 번 더해 줌 */
    drawBox(ctx, ox + cw, oy + cw, bw, bw, { fill: "#fff4cc", stroke: "#f0c04a", main: "+b²", sub: "+" + (b * b), color: "#8a5a00", radius: 4 });
    /* 빨간 타일 이름 */
    if (cw >= 24) {
      drawBox(ctx, ox, oy + cw, cw, bw, { fill: "rgba(0,0,0,0)", main: "−ab", sub: "−" + (a * b), color: "#b23c2a" });
      drawBox(ctx, ox + cw, oy, bw, cw, { fill: "rgba(0,0,0,0)", main: "−ab", sub: "−" + (a * b), color: "#b23c2a" });
    }
    dimH(ctx, ox, ox + cw, oy - 12, "a − b");
    dimH(ctx, ox + cw, ox + S, oy - 12, "b = " + b);
    dimV(ctx, oy, oy + cw, ox - 12, "a − b");
    dimV(ctx, oy + cw, oy + S, ox - 12, "b = " + b);
  }

  function drawL1SqDiff(a, b) {
    var ctx = l1Ctx, W = l1W, H = l1H;
    var horiz = W >= 540;
    var padL = 42, padR = 16, padT = 38, padB = 16;
    var availW = W - padL - padR, availH = H - padT - padB;
    var gap = horiz ? 56 : 70;
    var s, ax, ay, bx, by, aS, bW, bH;

    if (horiz) {
      s = Math.min((availW - gap) / (2 * a + b), availH / a);
      aS = a * s; bW = (a + b) * s; bH = (a - b) * s;
      var totalW = aS + gap + bW;
      var sx = padL + (availW - totalW) / 2;
      ax = sx; ay = padT + (availH - aS) / 2;
      bx = sx + aS + gap; by = padT + (availH - bH) / 2;
    } else {
      s = Math.min(availW / (a + b), (availH - gap) / (a + (a - b)));
      aS = a * s; bW = (a + b) * s; bH = (a - b) * s;
      var totalH = aS + gap + bH;
      var sy = padT + (availH - totalH) / 2;
      ax = padL + (availW - aS) / 2; ay = sy;
      bx = padL + (availW - bW) / 2; by = sy + aS + gap;
    }

    var cw = (a - b) * s, bw = b * s;

    /* 패널 A: a²에서 모서리 b²을 뗀 L 모양 */
    drawBox(ctx, ax, ay, aS, aS, { fill: "#ede9fe", stroke: "#a78bfa", radius: 4 });
    /* 잘라 낼 선: 위쪽 a × (a − b) 조각과 아래쪽 (a − b) × b 조각 */
    ctx.save();
    ctx.strokeStyle = "#7a5cf0"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(ax, ay + cw); ctx.lineTo(ax + aS - bw, ay + cw); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + cw, ay + cw); ctx.lineTo(ax + cw, ay + aS); ctx.stroke();
    ctx.restore();
    /* 모서리 −b² 뺄셈 타일 */
    drawBox(ctx, ax + aS - bw, ay + aS - bw, bw, bw, { fill: "#fff0ec", stroke: "#e08a7a", hatch: "#f2b3a4", main: "−b²", sub: "−" + (b * b), color: "#b23c2a", radius: 3 });
    /* L 모양 이름 */
    if (aS - bw > 46) {
      drawBox(ctx, ax, ay, aS - bw, cw, { fill: "rgba(0,0,0,0)", main: "a(a−b)", sub: "= " + (a * (a - b)), color: "#5b3fd0" });
    }
    if (cw >= 24) {
      drawBox(ctx, ax, ay + cw, cw, bw, { fill: "rgba(0,0,0,0)", main: "b(a−b)", sub: "= " + (b * (a - b)), color: "#5b3fd0" });
    }
    if (horiz && aS >= 60 && ay + aS + 24 < H) {
      ctx.save();
      ctx.font = '900 12px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#5b3fd0";
      ctx.fillText("a² − b² = " + (a * a - b * b), ax + aS / 2, ay + aS + 13);
      ctx.restore();
    }
    dimH(ctx, ax, ax + aS, ay - 12, "a");
    dimV(ctx, ay, ay + aS, ax - 12, "a");

    /* 패널 B: (a + b) × (a − b) 직사각형 */
    drawBox(ctx, bx, by, a * s, bH, { fill: "#ede9fe", stroke: "#a78bfa", main: "a(a−b)", sub: "= " + (a * (a - b)), color: "#5b3fd0", radius: 4 });
    drawBox(ctx, bx + a * s, by, bw, bH, { fill: "#d9f5ef", stroke: "#5cc8b5", main: "b(a−b)", sub: "= " + (b * (a - b)), color: "#0b7a6f", radius: 4 });
    dimH(ctx, bx, bx + a * s, by - 12, "a");
    dimH(ctx, bx + a * s, bx + bW, by - 12, "b");
    dimV(ctx, by, by + bH, bx - 12, "a − b");

    /* 두 패널 사이 화살표 */
    ctx.save();
    ctx.fillStyle = "#7a5cf0";
    if (horiz) {
      var axx = ax + aS + gap / 2, ayy = ay + aS / 2;
      ctx.font = '900 24px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("→", axx, ayy - 6);
      ctx.font = '800 10.5px "Noto Sans KR",system-ui,sans-serif';
      ctx.fillStyle = "#6b7c90";
      ctx.fillText("잘라 돌려", axx, ayy + 14);
      ctx.fillText("붙이면", axx, ayy + 27);
    } else {
      var axy = ay + aS + gap / 2, axx2 = padL + availW / 2;
      ctx.font = '900 22px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("↓", axx2, axy);
      ctx.font = '800 10.5px "Noto Sans KR",system-ui,sans-serif';
      ctx.fillStyle = "#6b7c90";
      ctx.textAlign = "left";
      ctx.fillText("잘라 돌려 붙이면", axx2 + 20, axy + 1);
    }
    ctx.restore();
  }

  function drawL1Monic(a, b) {
    var ctx = l1Ctx, W = l1W, H = l1H;
    var padL = 44, padR = 18, padT = 40, padB = 16;
    var availW = W - padL - padR, availH = H - padT - padB;
    var XU = 2.2;
    var wu = XU + a, hu = XU + b;
    var s = Math.min(availW / wu, availH / hu);
    var gw = wu * s, gh = hu * s;
    var ox = padL + (availW - gw) / 2, oy = padT + (availH - gh) / 2;
    var X = XU * s, A = a * s, B = b * s;
    drawBox(ctx, ox, oy, X, X, { fill: "#ede9fe", stroke: "#a78bfa", main: "x²", color: "#5b3fd0" });
    drawBox(ctx, ox + X, oy, A, X, { fill: "#d9f5ef", stroke: "#5cc8b5", main: "ax", sub: "= " + xterm(a), color: "#0b7a6f" });
    drawBox(ctx, ox, oy + X, X, B, { fill: "#fff0e3", stroke: "#f5b07a", main: "bx", sub: "= " + xterm(b), color: "#a4570a" });
    drawBox(ctx, ox + X, oy + X, A, B, { fill: "#fff4cc", stroke: "#f0c04a", main: "ab", sub: "= " + (a * b), color: "#8a5a00" });
    dimH(ctx, ox, ox + X, oy - 12, "x");
    dimH(ctx, ox + X, ox + gw, oy - 12, "a = " + a);
    dimV(ctx, oy, oy + X, ox - 12, "x");
    dimV(ctx, oy + X, oy + gh, ox - 12, "b = " + b);
  }

  function drawL1() {
    if (!l1W || !l1H) return;
    l1Ctx.clearRect(0, 0, l1W, l1H);
    l1Ctx.fillStyle = "#fbfdff"; l1Ctx.fillRect(0, 0, l1W, l1H);
    if (l1.preset === 0) drawL1Sum(l1.a, l1.b);
    else if (l1.preset === 1) drawL1Diff(l1.a, l1.b);
    else if (l1.preset === 2) drawL1SqDiff(l1.a, l1.b);
    else drawL1Monic(l1.a, l1.b);
  }

  function updateL1() {
    var pr = L1[l1.preset];
    l1.a = clamp(l1.a, pr.minA, pr.maxA);
    l1.b = clamp(l1.b, pr.minB, pr.maxB);
    if (pr.key === "diff" || pr.key === "sqdiff") l1.b = Math.min(l1.b, l1.a - 1);
    l1ARange.min = pr.minA; l1ARange.max = pr.maxA; l1ARange.value = l1.a;
    l1BRange.min = 1; l1BRange.max = (pr.key === "diff" || pr.key === "sqdiff") ? l1.a - 1 : pr.maxB;
    l1BRange.value = l1.b;
    l1AOut.textContent = String(l1.a);
    l1BOut.textContent = String(l1.b);
    $("l1ALabel").textContent = pr.lblA;
    $("l1BLabel").textContent = pr.lblB;
    $("l1Hint").textContent = pr.hint;
    Array.prototype.forEach.call(l1Preset.querySelectorAll("button"), function (btn, i) {
      btn.setAttribute("aria-pressed", i === l1.preset ? "true" : "false");
    });

    var a = l1.a, b = l1.b;
    var st1l, st1, st2l, st2, st3l, st3, st4l, st4, formula, note;

    if (pr.key === "sum") {
      st1l = "주어진 식"; st1 = "(" + a + " + " + b + ")²";
      st2l = "전개 공식"; st2 = "a² + 2ab + b²";
      st3l = "타일 넓이 합"; st3 = (a * a) + " + " + (a * b) + " + " + (a * b) + " + " + (b * b);
      st4l = "계산 결과"; st4 = String((a + b) * (a + b));
      formula = "<b>" + st1 + "</b> <span class=\"answer\">= a² + 2ab + b² = " + (a * a) + " + 2·" + a + "·" + b + " + " + (b * b) + " = " + st4 + "</span>";
      note = "한 변이 a + b인 정사각형을 a, b 길이로 가르면 4조각 — a², ab, ab, b². 네 조각 넓이의 합이 그대로 전개식이에요.";
    } else if (pr.key === "diff") {
      st1l = "주어진 식"; st1 = "(" + a + " − " + b + ")²";
      st2l = "전개 공식"; st2 = "a² − 2ab + b²";
      st3l = "타일 넓이 합"; st3 = (a * a) + " − " + (a * b) + " − " + (a * b) + " + " + (b * b);
      st4l = "계산 결과"; st4 = String((a - b) * (a - b));
      formula = "<b>" + st1 + "</b> <span class=\"answer\">= a² − 2ab + b² = " + (a * a) + " − 2·" + a + "·" + b + " + " + (b * b) + " = " + st4 + "</span>";
      note = "큰 정사각형 a²에서 ab 직사각형 두 개(빨간 빗금)를 빼면 모서리 b²이 두 번 빠지므로 한 번 더해 줍니다. 보라색 (a − b)²이 결과예요.";
    } else if (pr.key === "sqdiff") {
      st1l = "주어진 식"; st1 = "(" + a + " + " + b + ")(" + a + " − " + b + ")";
      st2l = "전개 공식"; st2 = "a² − b²";
      st3l = "타일 넓이 합"; st3 = (a * a) + " − " + (b * b);
      st4l = "계산 결과"; st4 = String((a + b) * (a - b));
      formula = "<b>" + st1 + "</b> <span class=\"answer\">= a² − b² = " + (a * a) + " − " + (b * b) + " = " + st4 + "</span>";
      note = "한 변이 a인 정사각형에서 모서리 b²(빨간 빗금)을 떼어 낸 L 모양이 a² − b². 잘라 돌려 붙이면 가로 (a + b), 세로 (a − b)인 직사각형이 됩니다.";
    } else {
      st1l = "주어진 식"; st1 = "(x + " + a + ")(x + " + b + ")";
      st2l = "네 조각의 합"; st2 = "x² + " + xterm(a) + " + " + xterm(b) + " + " + (a * b);
      st3l = "동류항 정리"; st3 = "x² + " + xterm(a + b) + " + " + (a * b);
      st4l = "a + b · ab"; st4 = (a + b) + " · " + (a * b);
      formula = "<b>" + st1 + "</b> <span class=\"answer\">= x² + (a + b)x + ab = x² + " + xterm(a + b) + " + " + (a * b) + "</span>";
      note = "가로 (x + a), 세로 (x + b)인 직사각형을 네 조각 — x², ax, bx, ab으로 나눈 넓이의 합이 그대로 전개식이에요.";
    }

    $("l1St1l").textContent = st1l; $("l1St1").textContent = st1;
    $("l1St2l").textContent = st2l; $("l1St2").textContent = st2;
    $("l1St3l").textContent = st3l; $("l1St3").textContent = st3;
    $("l1St4l").textContent = st4l; $("l1St4").textContent = st4;
    $("l1Formula").innerHTML = formula;
    $("l1Note").textContent = note;
    $("l1Pill").textContent = st1;
    var l1Label = pr.title + " 넓이 모델 직사각형 그림 (" + st1 + ")";
    if (window.ToolMask) ToolMask.aria(l1Canvas, l1Label);
    else l1Canvas.setAttribute("aria-label", l1Label);
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce(st1 + " = " + st4 + "입니다.");
    drawL1();
  }

  function resizeL1() {
    var box = l1Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(Math.max(300, Math.min(cssW * 0.8, 440)));
    if (cssW === l1W && cssH === l1H) return;
    l1W = cssW; l1H = cssH;
    l1DPR = Math.min(window.devicePixelRatio || 1, 2);
    l1Canvas.width = Math.round(l1W * l1DPR);
    l1Canvas.height = Math.round(l1H * l1DPR);
    l1Canvas.style.height = l1H + "px";
    l1Ctx.setTransform(l1DPR, 0, 0, l1DPR, 0, 0);
    drawL1();
  }

  l1Preset.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-p]") : null;
    if (!btn) return;
    var p = parseInt(btn.getAttribute("data-p"), 10);
    var pr = L1[p];
    l1.preset = p; l1.a = pr.defA; l1.b = pr.defB;
    sfxPlay("click");
    updateL1();
  });
  l1ARange.addEventListener("input", function () {
    l1.a = parseInt(l1ARange.value, 10);
    updateL1();
  });
  l1BRange.addEventListener("input", function () {
    l1.b = parseInt(l1BRange.value, 10);
    updateL1();
  });
  l1ARange.addEventListener("change", function () { sfxPlay("click"); });
  l1BRange.addEventListener("change", function () { sfxPlay("click"); });

  /* ══════════════════════════════════════════════════════
     실험실 2 — 인수분해 대수 타일 · X자(크로스)
     ══════════════════════════════════════════════════════ */
  var l2Canvas = $("l2Canvas"), l2Ctx = l2Canvas.getContext("2d");
  var l2W = 0, l2H = 0, l2DPR = 1;
  var l2ARange = $("l2ARange"), l2BRange = $("l2BRange"), l2CRange = $("l2CRange");
  var l2Preset = $("l2Preset"), l2Steps = $("l2Steps");

  var L2_PRESETS = [
    { A: 1, B: 5, C: 6 },
    { A: 1, B: -5, C: 6 },
    { A: 1, B: 0, C: -9 },
    { A: 2, B: 7, C: 3 },
    { A: 2, B: -7, C: 3 },
    { A: 4, B: 4, C: 1 },
    { A: 2, B: 4, C: 2 }
  ];
  var STEP_LABELS = ["① 타일 세기", "② 직사각형 배열", "③ 가로·세로 읽기", "④ X자 확인"];
  var l2 = { A: 1, B: 5, C: 6, step: 3, f: null, g: 1, a2: 1, b2: 5, c2: 6, remExpr: "x² + 5x + 6" };

  function binStr(p, q) {
    var xs = p === 1 ? "x" : p + "x";
    if (q === 0) return xs;
    return xs + (q > 0 ? " + " + q : " " + MINUS + " " + Math.abs(q));
  }

  function factorStr(f) {
    if (f.p === f.r && f.q === f.s) {
      if (f.q === 0) return f.p === 1 ? "x²" : "(" + binStr(f.p, 0) + ")²";
      return "(" + binStr(f.p, f.q) + ")²";
    }
    if (f.q === 0 && f.s === 0) return binStr(f.p, 0) + " · " + binStr(f.r, 0);
    if (f.q === 0) return binStr(f.p, 0) + "(" + binStr(f.r, f.s) + ")";
    if (f.s === 0) return "(" + binStr(f.p, f.q) + ")" + binStr(f.r, 0);
    return "(" + binStr(f.p, f.q) + ")(" + binStr(f.r, f.s) + ")";
  }

  function orient(sol) {
    var p = sol.p, q = sol.q, r = sol.r, s = sol.s;
    function swap() { var tp = p, tq = q; p = r; q = s; r = tp; s = tq; }
    if (q < 0 && s > 0) swap();
    else if (q >= 0 && s >= 0) {
      if (p < r) swap();
      else if (p === r && q > s) swap();
    } else if (q <= 0 && s <= 0) {
      if (Math.abs(q) > Math.abs(s)) swap();
      else if (Math.abs(q) === Math.abs(s) && p < r) swap();
    }
    return { p: p, q: q, r: r, s: s };
  }

  function findFactors(A, B, C) {
    var sols = [], seen = {};
    function add(p, q, r, s) {
      var o = orient({ p: p, q: q, r: r, s: s });
      var k1 = o.p + "," + o.q + "|" + o.r + "," + o.s;
      var k2 = o.r + "," + o.s + "|" + o.p + "," + o.q;
      var key = k1 < k2 ? k1 : k2;
      if (seen[key]) return;
      seen[key] = true;
      sols.push(o);
    }
    for (var p = 1; p <= A; p++) {
      if (A % p !== 0) continue;
      var r = A / p;
      if (C === 0) {
        if (B % p === 0) add(p, 0, r, B / p);
        if (B % r === 0) add(p, B / r, r, 0);
      } else {
        for (var q = -Math.abs(C); q <= Math.abs(C); q++) {
          if (q === 0 || C % q !== 0) continue;
          var s = C / q;
          if (p * s + q * r === B) add(p, q, r, s);
        }
      }
    }
    if (!sols.length) return null;
    sols.sort(function (u, v) {
      var qu = u.q >= 0 ? 0 : 1, qv = v.q >= 0 ? 0 : 1;
      if (qu !== qv) return qu - qv;
      if (u.p !== v.p) return v.p - u.p;
      var au = Math.abs(u.q), av = Math.abs(v.q);
      if (au !== av) return au - av;
      return u.q - v.q;
    });
    return sols[0];
  }

  /* ── 완전 인수분해: 공통인수 g를 먼저 묶고 남은 식을 끝까지 인수분해 ── */
  function gcd2(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function factorAll(A, B, C) {
    var g = gcd2(gcd2(A, B), C) || 1;
    var a2 = A / g, b2 = B / g, c2 = C / g;
    var f = findFactors(a2, b2, c2);
    return { g: g, a2: a2, b2: b2, c2: c2, f: f, remExpr: polyStr([[a2, "x²"], [b2, "x"], [c2, ""]]) };
  }
  function fullStrOf(res) {
    if (res.f) return (res.g > 1 ? String(res.g) : "") + factorStr(res.f);
    if (res.g > 1) return res.g + "(" + res.remExpr + ")";
    return null;
  }
  function gwa(n) { var a = Math.abs(n) % 10; return (a === 2 || a === 4 || a === 5 || a === 9) ? "와" : "과"; }

  /* ── 대수 타일 한 칸 ─────────────────────────────────── */
  function drawGridTile(ctx, x, y, w, h, kind, neg, label) {
    if (w <= 0 || h <= 0) return;
    var fill, stroke, color, hatch = null;
    if (neg) {
      fill = "#fff0ec"; stroke = "#e08a7a"; color = "#b23c2a"; hatch = "#f2b3a4";
    } else if (kind === "x2") {
      fill = "#ede9fe"; stroke = "#a78bfa"; color = "#5b3fd0";
    } else if (kind === "x") {
      fill = "#d9f5ef"; stroke = "#5cc8b5"; color = "#0b7a6f";
    } else {
      fill = "#fff4cc"; stroke = "#f0c04a"; color = "#8a5a00";
    }
    ctx.save();
    var rad = Math.min(4, Math.min(w, h) * 0.15);
    rrectPath(ctx, x, y, w, h, rad);
    ctx.fillStyle = fill; ctx.fill();
    if (hatch) {
      ctx.save(); rrectPath(ctx, x, y, w, h, rad); ctx.clip();
      ctx.strokeStyle = hatch; ctx.lineWidth = 1.1;
      for (var d = -h; d < w + h; d += 8) {
        ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.4;
    rrectPath(ctx, x, y, w, h, rad); ctx.stroke();
    if (label) {
      var fbase = kind === "u" ? Math.min(w, h) * 0.42 : Math.min(w, h) * 0.32;
      var fs = fitText(ctx, label, w - 4, clamp(fbase, 8.5, 18), "900");
      var fitsH = fs <= h - 2;
      if (fs >= 8.5 && fitsH) {
        ctx.font = '900 ' + fs.toFixed(1) + 'px "Noto Sans KR",system-ui,sans-serif';
        ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
      }
    }
    ctx.restore();
  }

  /* ── 1단계: 타일을 종류별로 펼쳐 세기 ─────────────────── */
  function drawL2Loose(f) {
    var ctx = l2Ctx, W = l2W, H = l2H;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);
    var A = l2.a2, B = l2.b2, C = l2.c2;
    var bN = Math.abs(B), cN = Math.abs(C);
    var gx = 16, maxW = W - gx * 2;
    var x2s = 76, xLen = 64, xH = 26, us = 32;
    if (bN > 0) {
      xLen = clamp(Math.min(64, (maxW - (bN - 1) * 5) / bN), 16, 64);
      xH = clamp(xLen * 0.4, 10, 26);
    }
    if (cN > 0) us = clamp(Math.min(32, (maxW - (cN - 1) * 5) / cN), 10, 32);
    if (A > 0) x2s = clamp(Math.min(76, (maxW - (A - 1) * 6) / A), 18, 76);

    var groups = [
      { title: "x² 타일 " + A + "개", kind: "x2", n: A, w: x2s, h: x2s, neg: false },
      { title: (B < 0 ? "−x 타일 " : "x 타일 ") + bN + "개" + (bN === 0 ? " (없음)" : ""), kind: "x", n: bN, w: xLen, h: xH, neg: B < 0 },
      { title: (C < 0 ? "−1 타일 " : "1 타일 ") + cN + "개" + (cN === 0 ? " (없음)" : ""), kind: "u", n: cN, w: us, h: us, neg: C < 0 }
    ];
    var gapY = 12, titleH = 19, padV = 12, gg = 5;
    var msgH = f ? 0 : 26;
    var totalH = 0;
    groups.forEach(function (g) { totalH += titleH + (g.n > 0 ? g.h + 4 : 0) + gapY; });
    totalH += msgH - gapY;
    var y = Math.max(padV, (H - totalH) / 2);
    var fs = 13;

    groups.forEach(function (g) {
      ctx.fillStyle = "#33576a";
      ctx.font = '800 ' + fs + 'px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(g.title, gx, y + titleH / 2);
      y += titleH;
      if (g.n > 0) {
        var totalW = g.n * g.w + (g.n - 1) * gg;
        var sx = gx + Math.max(0, (maxW - totalW) / 2);
        for (var i = 0; i < g.n; i++) {
          var lbl = g.kind === "x2" ? "x²" : (g.kind === "x" ? (g.neg ? "−x" : "x") : (g.neg ? "−1" : "1"));
          drawGridTile(ctx, sx + i * (g.w + gg), y, g.w, g.h, g.kind, g.neg, lbl);
        }
        y += g.h + 4;
      }
      y += gapY;
    });

    if (!f) {
      ctx.fillStyle = "#b23c2a";
      ctx.font = '900 12.5px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("정수 범위에서는 이 타일들로 직사각형을 맞출 수 없어요", W / 2, H - 16);
    }
  }

  /* ── 2~4단계: 직사각형으로 배열한 타일 ─────────────────── */
  function drawL2Grid(f, step) {
    var ctx = l2Ctx, W = l2W, H = l2H;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    var XU = 2.2;
    var p = f.p, q = f.q, r = f.r, s = f.s;
    var Q = Math.abs(q), S = Math.abs(s);
    var wu = p * XU + Q, hu = r * XU + S;
    var showDims = step >= 3;
    var padL = showDims ? (masked ? 40 : 52) : 16;
    var padR = 16;
    var padT = showDims ? (masked ? 32 : 44) : 16;
    var padB = 16;
    var availW = W - padL - padR, availH = H - padT - padB;
    var scale = Math.min(availW / wu, availH / hu);
    var X = XU * scale;
    var gw = wu * scale, gh = hu * scale;
    var ox = padL + (availW - gw) / 2, oy = padT + (availH - gh) / 2;
    var rightX = ox + p * X, botY = oy + r * X;

    var per2 = X >= 28, perX = scale >= 22 && X >= 22, perU = scale >= 17;

    /* 1) x² 블록 */
    for (var i = 0; i < p; i++) {
      for (var j = 0; j < r; j++) {
        drawGridTile(ctx, ox + i * X, oy + j * X, X, X, "x2", false, per2 ? "x²" : "");
      }
    }
    /* 2) 오른쪽 세로 조각: Q칸 × r줄 (세로 x 타일), 부호는 q */
    var negQ = q < 0;
    for (var c = 0; c < Q; c++) {
      for (var rr = 0; rr < r; rr++) {
        drawGridTile(ctx, rightX + c * scale, oy + rr * X, scale, X, "x", negQ, perX ? (negQ ? "−x" : "x") : "");
      }
    }
    /* 3) 아래 가로 조각: p칸 × S줄 (가로 x 타일), 부호는 s */
    var negS = s < 0;
    for (var c2 = 0; c2 < p; c2++) {
      for (var ss = 0; ss < S; ss++) {
        drawGridTile(ctx, ox + c2 * X, botY + ss * scale, X, scale, "x", negS, perX ? (negS ? "−x" : "x") : "");
      }
    }
    /* 4) 모서리 1 타일: Q칸 × S줄, 부호는 q·s */
    var negC = (q < 0) !== (s < 0);
    for (var c3 = 0; c3 < Q; c3++) {
      for (var s3 = 0; s3 < S; s3++) {
        drawGridTile(ctx, rightX + c3 * scale, botY + s3 * scale, scale, scale, "u", negC, perU ? (negC ? "−1" : "1") : "");
      }
    }

    /* 칸이 작아 개별 글자를 못 넣은 블록은 묶음 이름 표시 */
    function summary(cx, cy, text, color) {
      ctx.save();
      ctx.font = '900 13px "Noto Sans KR",system-ui,sans-serif';
      var tw = ctx.measureText(text).width;
      var bw = Math.min(tw + 16, W - 8), bh = 22;
      ctx.fillStyle = "rgba(255,255,255,.9)";
      rrectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 11); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.3; rrectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 11); ctx.stroke();
      ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy + 0.5);
      ctx.restore();
    }
    if (!per2) summary(ox + p * X / 2, oy + r * X / 2, (p * r === 1 ? "" : (p * r) + "") + "x²", "#5b3fd0");
    if (!perX) {
      if (Q > 0 && r > 0) summary(rightX + Q * scale / 2, oy + r * X / 2, (negQ ? "−" : "") + (Q * r) + "x", negQ ? "#b23c2a" : "#0b7a6f");
      if (S > 0 && p > 0) summary(ox + p * X / 2, botY + S * scale / 2, (negS ? "−" : "") + (S * p) + "x", negS ? "#b23c2a" : "#0b7a6f");
    }
    if (!perU && Q > 0 && S > 0) summary(rightX + Q * scale / 2, botY + S * scale / 2, (negC ? "−" : "+") + (Q * S), negC ? "#b23c2a" : "#8a5a00");

    /* 가로·세로 길이 (3단계 이상) */
    if (showDims) {
      if (masked) {
        dimHTotal(ctx, ox, -1, ox + gw, oy - 12, "가로 = ?", "#7a5cf0");
        dimVTotal(ctx, oy, -1, oy + gh, ox - 14, "세로 = ?", "#7a5cf0");
      } else {
        dimHTotal(ctx, ox, rightX, ox + gw, oy - 12, "가로 = " + binStr(p, q), "#5b3fd0");
        dimVTotal(ctx, oy, botY, oy + gh, ox - 14, "세로 = " + binStr(r, s), "#5b3fd0");
      }
    }
  }

  function drawL2() {
    if (!l2W || !l2H) return;
    if (l2.step === 1 || !l2.f) drawL2Loose(l2.f);
    else drawL2Grid(l2.f, l2.step);
  }

  function resizeL2() {
    var box = l2Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(Math.max(280, Math.min(cssW * 0.68, 430)));
    if (cssW === l2W && cssH === l2H) return;
    l2W = cssW; l2H = cssH;
    l2DPR = Math.min(window.devicePixelRatio || 1, 2);
    l2Canvas.width = Math.round(l2W * l2DPR);
    l2Canvas.height = Math.round(l2H * l2DPR);
    l2Canvas.style.height = l2H + "px";
    l2Ctx.setTransform(l2DPR, 0, 0, l2DPR, 0, 0);
    drawL2();
  }

  /* ── X자(크로스) SVG ──────────────────────────────────── */
  function drawX(f) {
    var svg = $("l2XSvg");
    var pT = "?", qT = "?", rT = "?", sT = "?", psT = "?", rqT = "?", sumT = "?";
    var sumOK = false;
    if (f && !masked) {
      pT = String(f.p); qT = nfmt(f.q); rT = String(f.r); sT = nfmt(f.s);
      var ps = f.p * f.s, qr = f.q * f.r;
      psT = nfmt(ps); rqT = nfmt(qr); sumT = nfmt(l2.b2);
      sumOK = (ps + qr === l2.b2);
    }
    function node(cx, cy, label, fill, stroke, color) {
      var x = cx - 58, y = cy - 22;
      return '<rect x="' + x + '" y="' + y + '" width="116" height="44" rx="12" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6"/>' +
        '<text x="' + cx + '" y="' + (cy + 1) + '" text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="900" fill="' + color + '">' + label + '</text>';
    }
    function pill(cx, cy, w, label, stroke, color) {
      return '<rect x="' + (cx - w / 2) + '" y="' + (cy - 15) + '" width="' + w + '" height="30" rx="15" fill="#fff" stroke="' + stroke + '" stroke-width="1.4"/>' +
        '<text x="' + cx + '" y="' + (cy + 1) + '" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="900" fill="' + color + '">' + label + '</text>';
    }
    var html = "";
    html += '<text x="100" y="18" text-anchor="middle" font-size="12" font-weight="800" fill="#6b7c90">x의 계수</text>';
    html += '<text x="460" y="18" text-anchor="middle" font-size="12" font-weight="800" fill="#6b7c90">상수항</text>';
    html += '<text x="280" y="18" text-anchor="middle" font-size="12" font-weight="800" fill="#6b7c90">대각선 곱의 합</text>';
    html += '<line x1="100" y1="62" x2="460" y2="178" stroke="#0e9f8e" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>';
    html += '<line x1="100" y1="178" x2="460" y2="62" stroke="#f59f00" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>';
    html += node(100, 62, "p = " + pT, "#f4f1ff", "#c9bcf8", "#4a35a8");
    html += node(100, 178, "r = " + rT, "#f4f1ff", "#c9bcf8", "#4a35a8");
    html += node(460, 62, "q = " + qT, "#eafaf3", "#a9e0d2", "#0b6b60");
    html += node(460, 178, "s = " + sT, "#eafaf3", "#a9e0d2", "#0b6b60");
    html += pill(214, 164, 104, "r·q = " + rqT, "#f5b07a", "#a4570a");
    html += pill(344, 164, 104, "p·s = " + psT, "#5cc8b5", "#0b7a6f");
    var chip;
    if (!f) chip = "해당 쌍 없음";
    else if (masked) chip = "합 = ?";
    else chip = "합 = " + sumT + (sumOK ? " = b ✓" : "");
    html += '<rect x="198" y="102" width="164" height="36" rx="18" fill="#fff7e8" stroke="#f6d9a8" stroke-width="1.6"/>' +
      '<text x="280" y="121" text-anchor="middle" dominant-baseline="central" font-size="14.5" font-weight="900" fill="#a4610a">' + chip + '</text>';
    svg.innerHTML = html;
    var svgLabel = masked ? "X자 크로스 다이어그램 (가려짐)" :
      (f ? "X자 크로스: p는 " + f.p + ", q는 " + f.q + ", r은 " + f.r + ", s는 " + f.s + (l2.g > 1 ? " (공통인수 " + l2.g + "를 묶은 남은 식)" : "") : "X자 크로스 다이어그램 (해당하는 두 수 없음)");
    if (window.ToolMask) ToolMask.aria(svg, svgLabel);
    else svg.setAttribute("aria-label", svgLabel);

    var foot = $("l2XFoot");
    if (!f) {
      foot.innerHTML = masked ? "가려진 상태 — 빈 칸에 들어갈 두 수를 학생이 찾아보세요." :
        (l2.g > 1
          ? "공통인수 " + l2.g + "를 먼저 묶어 " + l2.g + "(" + l2.remExpr + ")까지는 되지만, 남은 식의 계수로 p·r = a/g, q·s = c/g, p·s + r·q = b/g를 만족하는 두 수가 없어요. → 더는 정수 범위에서 인수분해되지 않습니다."
          : "p·r = a, q·s = c, p·s + r·q = b를 만족하는 두 수가 없어요. → 정수 범위에서 인수분해되지 않습니다.");
    } else if (masked) {
      foot.innerHTML = "가려진 상태 — 왼쪽 x의 계수와 오른쪽 상수항, 대각선 곱의 합을 학생이 직접 말해 보세요.";
    } else {
      var ps2 = f.p * f.s, qr2 = f.q * f.r;
      foot.innerHTML = "p·r = " + (f.p * f.r) + " = x²의 계수 " + (l2.g > 1 ? "a/g = " + l2.a2 : "a") + " ✓ · q·s = " + nfmt(f.q * f.s) + " = 상수항 " + (l2.g > 1 ? "c/g = " + nfmt(l2.c2) : "c") + " ✓ · <b>p·s + r·q = " +
        wrapNeg(ps2) + " + " + wrapNeg(qr2) + " = " + nfmt(ps2 + qr2) + " = " + (l2.g > 1 ? "x의 계수 b/g = " + l2.b2 : "x의 계수 b") + " ✓</b>" +
        (l2.g > 1 ? " · 공통인수 " + l2.g + "는 앞에 따로 씁니다." : "");
    }
  }

  /* ── 약수 쌍 후보 표 (공통인수를 묶은 남은 식의 계수로 탐색) ── */
  function renderCand(res) {
    var table = $("l2CandTable"), title = $("l2CandTitle"), sub = $("l2CandSub"), note = $("l2CandNote");
    var A = res.a2, B = res.b2, C = res.c2, f = res.f, g = res.g;
    var prod = (A === 1) ? C : A * C;
    var symP = (A === 1) ? "c" : "a·c";
    var bSym = g > 1 ? (A === 1 ? "b/g" : "b/g") : "b";
    title.textContent = "🔎 곱이 " + symP + " = " + nfmt(prod) + ", 합이 " + bSym + " = " + nfmt(B) + "인 두 수 찾기";
    sub.textContent = (A === 1) ?
      "c의 약수 쌍을 모두 나열하고 합을 " + bSym + "와 비교해 보세요." + (g > 1 ? " (공통인수 " + g + "를 먼저 묶은 뒤)" : "") :
      "a·c의 약수 쌍 중 합이 " + bSym + "인 것을 찾으면 가운데 항을 쪼갤 수 있어요." + (g > 1 ? " (공통인수 " + g + "를 먼저 묶은 뒤)" : "");

    var rows = [];
    if (prod === 0) {
      rows.push({ u: 0, v: B, sum: B, match: true });
    } else {
      var ap = Math.abs(prod);
      for (var u = -ap; u <= ap; u++) {
        if (u === 0 || prod % u !== 0) continue;
        var v = prod / u;
        if (u > v) continue;
        rows.push({ u: u, v: v, sum: u + v, match: (u + v === B) });
      }
      rows.sort(function (a, b) { return (a.sum - b.sum) || (a.u - b.u); });
    }

    var html = "<thead><tr><th>#</th><th>두 수</th><th>곱</th><th>합</th><th>합 = " + (g > 1 ? "b/g" : "b") + " ?</th></tr></thead><tbody>";
    rows.forEach(function (r, i) {
      var isM = r.match && !masked;
      html += '<tr class="' + (isM ? "match" : "") + '">' +
        "<td>" + (i + 1) + "</td>" +
        '<td class="left">' + nfmt(r.u) + ", " + nfmt(r.v) + "</td>" +
        "<td>" + nfmt(prod) + "</td>" +
        "<td>" + nfmt(r.sum) + "</td>" +
        "<td>" + (isM ? "✓ " + bSym + "와 같음" : "—") + "</td></tr>";
    });
    html += "</tbody>";
    table.innerHTML = html;

    if (masked) {
      note.innerHTML = "가려진 상태 — 합이 " + bSym + " = " + nfmt(B) + "인 약수 쌍을 학생이 직접 찾아보세요.";
    } else if (!f) {
      note.innerHTML = "합이 " + bSym + " = " + nfmt(B) + "인 쌍이 없어요. → " + (g > 1
        ? "공통인수 " + g + "를 먼저 묶어 <b>" + g + "(" + res.remExpr + ")</b>까지는 인수분해되지만, 남은 식은 더 인수분해되지 않습니다."
        : "정수 범위에서는 인수분해되지 않습니다.");
    } else if (A === 1) {
      note.innerHTML = "합이 " + nfmt(B) + ", 곱이 " + nfmt(C) + "인 두 수는 <b>" + nfmt(f.q) + gwa(f.q) + " " + nfmt(f.s) + "</b> → " + (g > 1 ? "공통인수 " + g + "를 먼저 묶고 남은 식을 " : "") + "(" + binStr(1, f.q) + ")(" + binStr(1, f.s) + ") 로 인수분해!" + (g > 1 ? " 최종 결과 <b>" + fullStrOf(res) + "</b>" : "");
    } else {
      var m = f.p * f.s, n = f.q * f.r;
      note.innerHTML = "찾은 두 수 <b>" + nfmt(m) + ", " + nfmt(n) + "</b>로 가운데 항을 쪼개면 " +
        polyStr([[A, "x²"], [m, "x"], [n, "x"], [C, ""]]) + " → 공통인수로 묶어 <b>" + factorStr(f) + "</b>!" + (g > 1 ? " 공통인수 " + g + "를 붙인 최종 결과는 <b>" + fullStrOf(res) + "</b>" : "");
    }
  }

  function updateL2Note(f) {
    var A = l2.a2, B = l2.b2, C = l2.c2, step = l2.step, g = l2.g;
    var pre = g > 1 ? "공통인수 " + g + "를 먼저 묶고(" + l2.A + "x² " + (l2.B >= 0 ? "+ " : "− ") + Math.abs(l2.B) + "x " + (l2.C >= 0 ? "+ " : "− ") + Math.abs(l2.C) + " = " + g + "(" + l2.remExpr + ")), " : "";
    var msg;
    if (step === 1) {
      msg = "① " + (g > 1 ? pre : "식에 맞는 타일을 세어요. ") + "x² 타일 " + A + "개, " + (B < 0 ? "−x 타일 " : "x 타일 ") + Math.abs(B) +
        "개, " + (C < 0 ? "−1 타일 " : "1 타일 ") + Math.abs(C) + "개.";
      if (!f) msg += " 남은 식은 정수 범위에서 직사각형을 맞출 수 없어요.";
    } else if (!f) {
      msg = (g > 1 ? "공통인수 " + g + "를 묶어 " + g + "(" + l2.remExpr + ")까지는 인수분해되지만, " : "타일을 직사각형으로 맞출 수 없어요. ") +
        "남은 식의 계수로 아래 후보 표에서 합이 " + (g > 1 ? "b/g" : "b") + " = " + nfmt(B) + "인 약수 쌍이 없는지 확인해 보세요.";
    } else {
      var mixed = (f.q < 0) !== (f.s < 0);
      if (step === 2) {
        msg = "② " + pre + "타일을 겹치지 않게 직사각형으로 맞추면 가로와 세로가 각각 하나의 일차식이 돼요." +
          (mixed ? " (+x 타일과 −x 타일은 짝을 지어 0!)" : " 빨간 타일은 음수 부분이에요.");
      } else if (step === 3) {
        msg = masked ? "③ " + pre + "직사각형의 가로와 세로를 읽어 두 일차식의 곱을 말해 보세요." :
          "③ " + pre + "직사각형의 가로 " + binStr(f.p, f.q) + ", 세로 " + binStr(f.r, f.s) + " — 두 일차식의 곱 " + factorStr(f) + "" +
          (g > 1 ? " 에 공통인수 " + g + "를 붙인 " + fullStrOf(l2) + " 이 인수분해 결과예요." : " 이 인수분해 결과예요.");
      } else {
        msg = masked ? "④ " + pre + "X자 대각선 곱 두 개를 더하면 " + (g > 1 ? "b/g" : "x의 계수 b") + "가 되는지 학생이 확인해 보세요." :
          "④ " + pre + "X자에서 p·s + r·q = " + wrapNeg(f.p * f.s) + " + " + wrapNeg(f.q * f.r) + " = " + nfmt(B) + " 로 " + (g > 1 ? "b/g" : "x의 계수 b") + "와 같아요. p·r = " + (g > 1 ? "a/g" : "a") + ", q·s = " + (g > 1 ? "c/g" : "c") + "도 확인!" +
          (g > 1 ? " 최종 인수분해 결과는 " + fullStrOf(l2) + "입니다." : "");
      }
    }
    $("l2Note").textContent = msg;
  }

  function updateL2() {
    var A = l2.A, B = l2.B, C = l2.C;
    l2ARange.value = A; l2BRange.value = B; l2CRange.value = C;
    l2AOut.textContent = String(A);
    l2BOut.textContent = nfmt(B);
    l2COut.textContent = nfmt(C);

    var matched = -1;
    L2_PRESETS.forEach(function (p, i) { if (p.A === A && p.B === B && p.C === C) matched = i; });
    Array.prototype.forEach.call(l2Preset.querySelectorAll("button"), function (btn, i) {
      btn.setAttribute("aria-pressed", i === matched ? "true" : "false");
    });
    Array.prototype.forEach.call(l2Steps.querySelectorAll("button"), function (btn, i) {
      btn.setAttribute("aria-pressed", (i + 1) === l2.step ? "true" : "false");
    });
    $("l2StepBadge").textContent = STEP_LABELS[l2.step - 1];
    $("l2XCard").classList.toggle("focus", l2.step === 4);

    var res = factorAll(A, B, C);
    var f = res.f;
    l2.g = res.g; l2.a2 = res.a2; l2.b2 = res.b2; l2.c2 = res.c2; l2.remExpr = res.remExpr; l2.f = f;
    var fullStr = fullStrOf(res);
    var expr = polyStr([[A, "x²"], [B, "x"], [C, ""]]);
    $("l2St1").textContent = expr;
    $("l2Pill").textContent = expr;
    $("l2St2").textContent = f ? fullStr : (res.g > 1 ? fullStr + " (더는 인수분해 불가)" : "정수 범위에서 인수분해 불가");
    $("l2St3").textContent = (res.g > 1 ? "공통인수 " + res.g + " · " : "") + "x² " + A + " · x " + nfmt(B) + " · 상수 " + nfmt(C);
    if (f) {
      var ps = f.p * f.s, qr = f.q * f.r;
      $("l2St4").textContent = nfmt(ps) + " + " + wrapNeg(qr) + " = " + nfmt(res.b2) + " ✓" + (res.g > 1 ? " (÷" + res.g + ")" : "");
      $("l2Formula").innerHTML = "<b>" + expr + "</b> <span class=\"answer\">= " + fullStr + "</span>" +
        " <span class=\"muted\">· " + (res.g > 1 ? "공통인수 " + res.g + "를 먼저 묶고 남은 식을 끝까지 인수분해했어요." : "두 일차식의 곱을 전개하면 원래 식이 그대로 나옵니다.") + "</span>";
    } else if (res.g > 1) {
      $("l2St4").textContent = "해당 쌍 없음";
      $("l2Formula").innerHTML = "<b>" + expr + "</b> <span class=\"answer\">= " + fullStr + "</span>" +
        " <span class=\"muted\">· 공통인수 " + res.g + "를 묶었지만 남은 식 " + res.remExpr + "는 정수 범위에서 더 인수분해되지 않아요.</span>";
    } else {
      $("l2St4").textContent = "해당 쌍 없음";
      $("l2Formula").innerHTML = "<b>" + expr + "</b> <span class=\"answer\">→ 정수 범위에서 인수분해되지 않아요.</span>" +
        " <span class=\"muted\">· 아래 후보 표에서 합이 b인 약수 쌍이 없는지 확인하세요.</span>";
    }

    drawX(f);
    renderCand(res);
    updateL2Note(f);
    var tileLabel = "대수 타일 직사각형 그림 (" + expr + "" + (res.g > 1 ? " · 공통인수 " + res.g + "를 묶은 남은 식 " + res.remExpr : "") + " · " + STEP_LABELS[l2.step - 1] + ")";
    if (window.ToolMask) ToolMask.aria(l2Canvas, tileLabel);
    else l2Canvas.setAttribute("aria-label", tileLabel);
    drawL2();
    if (window.ToolMask) ToolMask.sync();
    if (!masked) {
      announce(expr + " = " + (f ? fullStr : (res.g > 1 ? fullStr + "까지 인수분해되고 더는 안 됩니다" : "정수 범위에서 인수분해되지 않습니다")) + ".");
    }
  }

  l2Preset.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-p]") : null;
    if (!btn) return;
    var p = parseInt(btn.getAttribute("data-p"), 10);
    var pre = L2_PRESETS[p];
    if (!pre) return;
    l2.A = pre.A; l2.B = pre.B; l2.C = pre.C;
    sfxPlay("chime");
    updateL2();
  });
  l2ARange.addEventListener("input", function () { l2.A = parseInt(l2ARange.value, 10); updateL2(); });
  l2BRange.addEventListener("input", function () { l2.B = parseInt(l2BRange.value, 10); updateL2(); });
  l2CRange.addEventListener("input", function () { l2.C = parseInt(l2CRange.value, 10); updateL2(); });
  l2ARange.addEventListener("change", function () { sfxPlay(l2.f ? "correct" : "click"); });
  l2BRange.addEventListener("change", function () { sfxPlay(l2.f ? "correct" : "click"); });
  l2CRange.addEventListener("change", function () { sfxPlay(l2.f ? "correct" : "click"); });
  l2Steps.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-step]") : null;
    if (!btn) return;
    l2.step = parseInt(btn.getAttribute("data-step"), 10) || 3;
    sfxPlay("reveal");
    updateL2();
  });

  /* ══════════════════════════════════════════════════════
     가리기 토글 · 초기화
     ══════════════════════════════════════════════════════ */
  l1MaskBtn = $("l1MaskBtn");
  l2MaskBtn = $("l2MaskBtn");
  function toggleMask() {
    masked = !masked;
    syncMask();
    sfxPlay("reveal");
    updateL1();
    updateL2();
  }
  l1MaskBtn.addEventListener("click", toggleMask);
  l2MaskBtn.addEventListener("click", toggleMask);

  if (window.ResizeObserver) {
    new ResizeObserver(resizeL1).observe(l1Canvas.parentElement);
    new ResizeObserver(resizeL2).observe(l2Canvas.parentElement);
  }
  window.addEventListener("resize", function () { resizeL1(); resizeL2(); });

  sfxInit();
  syncMask();
  updateL1();
  updateL2();
  resizeL1();
  resizeL2();
})();
