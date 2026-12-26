/* 제곱근 · 실수 수직선 실험기 — 중3 1단원 도구 */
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
    clampTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  /* ════════════════════════════════════════════════════════
     공통 도우미
     ════════════════════════════════════════════════════════ */
  function $(id) { return document.getElementById(id); }
  function each(list, fn) { Array.prototype.forEach.call(list || [], fn); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function nstr(x) { return String(x).replace(/-/g, "−"); }
  function round4(x) { return Number(x).toFixed(4); }
  function niceVal(x) {
    var r = Math.round(x);
    if (Math.abs(x - r) < 1e-9) return nstr(r);
    return nstr(Number(x).toFixed(4));
  }
  function approxText(x) {
    var r = Math.round(x);
    if (Math.abs(x - r) < 1e-9) return nstr(r);
    return nstr(Number(x).toFixed(4)) + "…";
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a;
  }

  /* √n = a√b (b는 제곱 인수가 없는 수) */
  function simplifySqrt(n) {
    var a = 1, b = n, p = 2;
    for (p = 2; p * p <= b; p++) {
      while (b % (p * p) === 0) { b /= (p * p); a *= p; }
    }
    return { a: a, b: b };
  }
  function primeFactors(n) {
    var out = [], d = 2;
    while (d * d <= n) {
      while (n % d === 0) { out.push(d); n /= d; }
      d++;
    }
    if (n > 1) out.push(n);
    return out;
  }
  function factorPowers(n) {
    var f = primeFactors(n), res = [];
    f.forEach(function (p) {
      var last = res[res.length - 1];
      if (last && last.p === p) last.e++;
      else res.push({ p: p, e: 1 });
    });
    return res;
  }
  /* S = a² + b² (a ≥ b ≥ 0). b > 0인 분해가 있으면 그것을 우선한다. */
  function sumOfTwoSquares(S) {
    for (var a = Math.floor(Math.sqrt(S)); a >= 1; a--) {
      var rem = S - a * a;
      var b = Math.round(Math.sqrt(rem));
      if (b <= a && b * b === rem && b > 0) return { a: a, b: b };
    }
    var r = Math.round(Math.sqrt(S));
    if (r * r === S) return { a: r, b: 0 };
    return null;
  }

  /* 근호 HTML: coef·√rad */
  function radHtml(coef, rad) {
    if (coef === 0) return "0";
    if (rad === 1) return nstr(coef);
    var sign = coef < 0 ? "−" : "";
    var ac = Math.abs(coef);
    return sign + (ac === 1 ? "" : String(ac)) +
      '<span class="rad"><span class="rt">√</span><span class="rb">' + rad + "</span></span>";
  }
  function sqrtHtml(rad) { return radHtml(1, rad); }
  function termHtml(coef, rad) {
    if (rad === 1) return nstr(coef);
    if (coef === 1) return sqrtHtml(rad);
    return nstr(coef) + sqrtHtml(rad);
  }
  function fracHtml(numHtml, denHtml) {
    return '<span class="frac"><span class="num">' + numHtml + '</span><span class="den">' + denHtml + "</span></span>";
  }
  /* terms: [{c, r}], den: 정수 분모 */
  function exprHtml(terms, den) {
    var s = "";
    terms.forEach(function (t) {
      if (!t || t.c === 0) return;
      var piece = radHtml(Math.abs(t.c), t.r);
      if (s === "") s += (t.c < 0 ? "−" : "") + piece;
      else s += " " + (t.c < 0 ? "−" : "+") + " " + piece;
    });
    if (s === "") s = "0";
    if (den && den !== 1) s = fracHtml(s, String(den));
    return s;
  }
  function fracNumHtml(num, den) {
    if (den < 0) { num = -num; den = -den; }
    var g = gcd(num, den);
    num /= g; den /= g;
    if (den === 1) return nstr(num);
    return fracHtml(nstr(num), String(den));
  }
  /* 분수 꼴로 감싸되 분모가 ±1이면 생략 */
  function overHtml(numHtml, den) {
    if (den === 1) return numHtml;
    if (den === -1) return "−" + numHtml;
    return fracHtml(numHtml, String(den));
  }

  /* 숫자 입력: 범위 안이면 즉시 반영, 벗어난 값은 change 때 보정 */
  function wireInt(el, min, max, onChange) {
    if (!el) return;
    el.addEventListener("input", function () {
      var raw = el.value.trim();
      if (raw === "") return;
      var v = parseInt(raw, 10);
      if (isNaN(v)) return;
      if (v >= min && v <= max) onChange(v);
    });
    el.addEventListener("change", function () {
      var raw = parseInt(el.value, 10);
      var v = isNaN(raw) ? min : clamp(raw, min, max);
      if (isNaN(raw) || raw !== v) showClamp("입력 범위는 " + min + "~" + max + "예요. " + v + "으로 맞췄어요.");
      el.value = String(v);
      onChange(v);
    });
  }

  /* ════════════════════════════════════════════════════════
     수업용 가리기 토글 (모든 실험실 공통)
     ════════════════════════════════════════════════════════ */
  var masked = false;
  var maskToggles = document.querySelectorAll(".mask-toggle");
  each(maskToggles, function (b) { b.setAttribute("data-off", b.textContent); });

  function setMasked(on) {
    masked = !!on;
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    each(maskToggles, function (b) {
      b.setAttribute("aria-pressed", masked ? "true" : "false");
      b.textContent = masked ? "🙉 가리기 해제" : b.getAttribute("data-off");
    });
    var bar = $("maskBar");
    if (bar) bar.classList.toggle("on", masked);
    drawLab1();
    if (window.ToolMask) ToolMask.sync();
  }
  each(maskToggles, function (b) {
    b.addEventListener("click", function () { sfxPlay("reveal"); setMasked(!masked); });
  });

  /* ════════════════════════════════════════════════════════
     실험실 1 — 정사각형 넓이와 제곱근 · 수직선 작도
     ════════════════════════════════════════════════════════ */
  var canvas = $("sqrtCanvas");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var W = 0, H = 0, DPR = 1;
  var S = 5, pRef = 0;
  var animT = 1, animStart = 0, animRunning = false, rafId = null;
  var ANIM_DUR = 1150;
  var reduceMotion = false;
  try { reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}

  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function geomLab1() {
    var side = Math.sqrt(S);
    var sq = sumOfTwoSquares(S);
    var kind = (sq && sq.b > 0) ? "tilted" : "upright";
    var a = kind === "tilted" ? sq.a : 0;
    var b = kind === "tilted" ? sq.b : 0;
    var lo = Math.floor(Math.min(pRef - side, 0) - 0.6);
    var hi = Math.ceil(Math.max(pRef + side, 0) + 0.6);
    if (hi - lo < 4) { hi += 1; lo -= 1; }
    var top = kind === "tilted" ? (a + b) : side;
    var padX = 14, padTop = 24, padBottom = 66;
    var span = hi - lo;
    var availW = Math.max(40, W - 2 * padX);
    var availH = Math.max(60, H - padTop - padBottom);
    var unit = Math.min(availW / span, availH / (top + 0.55));
    if (!isFinite(unit) || unit <= 0) unit = 20;
    var x0 = padX + (availW - span * unit) / 2;
    var yBase = H - padBottom;
    return {
      side: side, kind: kind, a: a, b: b, lo: lo, hi: hi, span: span,
      unit: unit, x0: x0, yBase: yBase, top: top
    };
  }
  function gx(g, v) { return g.x0 + (v - g.lo) * g.unit; }
  function gy(g, hgt) { return g.yBase - hgt * g.unit; }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function drawPill(c, x, y, w, h, bg, border, lw) {
    roundRect(c, x, y, w, h, 9);
    c.fillStyle = bg; c.fill();
    if (border) { c.strokeStyle = border; c.lineWidth = lw || 1.2; c.stroke(); }
  }
  function measureLabel(c, text, font) {
    c.save(); c.font = font;
    var w = c.measureText(text).width;
    c.restore();
    return w;
  }
  function haloTxt(c, text, x, y, color, font, align, baseline) {
    c.save();
    c.font = font || '800 11.5px "Noto Sans KR",system-ui,sans-serif';
    c.textAlign = align || "center";
    c.textBaseline = baseline || "middle";
    c.lineJoin = "round";
    c.lineWidth = 4.5;
    c.strokeStyle = "rgba(251,253,255,.94)";
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
    c.restore();
  }

  function drawLab1() {
    if (!ctx || !W || !H) return;
    var g = geomLab1();
    var u = g.unit, yB = g.yBase, px = gx(g, pRef);
    var side = g.side;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, W, H);

    /* ── 모눈 격자 (기준점 p를 원점으로) ── */
    var kMin = Math.ceil(g.lo - pRef), kMax = Math.floor(g.hi - pRef);
    var topGridUnits = Math.ceil(g.top + 0.6);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, yB); ctx.clip();
    ctx.strokeStyle = "#e6f0f7"; ctx.lineWidth = 1;
    for (var k = kMin; k <= kMax; k++) {
      var vx = gx(g, pRef + k);
      ctx.beginPath(); ctx.moveTo(vx, 0); ctx.lineTo(vx, yB); ctx.stroke();
    }
    for (var j = 1; j <= topGridUnits; j++) {
      var hy = gy(g, j);
      if (hy < 0) break;
      ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
    }
    ctx.fillStyle = "#cbdae6";
    for (var k2 = kMin; k2 <= kMax; k2++) {
      var vx2 = gx(g, pRef + k2);
      for (var j2 = 1; j2 <= topGridUnits; j2++) {
        var hy2 = gy(g, j2);
        if (hy2 < 2) break;
        ctx.beginPath(); ctx.arc(vx2, hy2, 1.1, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    /* ── 정사각형 · 직각삼각형 ── */
    var sqPts = [];
    if (g.kind === "tilted") {
      var a = g.a, b = g.b;
      /* 둘레 정사각형 (점선) */
      var bx0 = gx(g, pRef - b), bx1 = gx(g, pRef + a), byTop = gy(g, a + b);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "#b9c9d8"; ctx.lineWidth = 1.4;
      ctx.strokeRect(bx0, byTop, bx1 - bx0, yB - byTop);
      ctx.restore();
      /* 네 모서리 직각삼각형 */
      var tri = [
        [[-b, 0], [0, 0], [-b, a]],
        [[0, 0], [a, 0], [a, b]],
        [[a, b], [a, a + b], [a - b, a + b]],
        [[-b, a], [a - b, a + b], [-b, a + b]]
      ];
      ctx.fillStyle = "rgba(14,159,142,.11)";
      ctx.strokeStyle = "rgba(60,150,135,.55)";
      ctx.lineWidth = 1.2;
      tri.forEach(function (t) {
        ctx.beginPath();
        t.forEach(function (pt, i) {
          var sx = gx(g, pRef + pt[0]), sy = gy(g, pt[1]);
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      /* 직각 표시 (a, 0) 안쪽 */
      var rr = Math.min(9, u * 0.22);
      if (rr > 4) {
        var cx = gx(g, pRef + a), cy = yB;
        ctx.strokeStyle = "rgba(60,150,135,.9)"; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - rr, cy); ctx.lineTo(cx - rr, cy - rr); ctx.lineTo(cx, cy - rr);
        ctx.stroke();
      }
      /* 변 a, b 라벨 (아래 오른쪽 삼각형) — 작은 정사각형에서는 생략 */
      var compactTilt = (g.side * u) < 96;
      if (u >= 25 && !compactTilt) {
        haloTxt(ctx, "a=" + a, gx(g, pRef + a / 2), yB - Math.min(15, u * 0.26), "#0d7a6c",
          '800 11px "Noto Sans KR",system-ui,sans-serif', "center");
        haloTxt(ctx, "b=" + b, gx(g, pRef + a) - Math.min(16, u * 0.28), gy(g, b / 2) + 1, "#0d7a6c",
          '800 11px "Noto Sans KR",system-ui,sans-serif', "right");
      }
      sqPts = [[0, 0], [a, b], [a - b, a + b], [-b, a]];
    } else {
      sqPts = [[0, 0], [side, 0], [side, side], [0, side]];
    }

    /* 정사각형 본체 */
    ctx.beginPath();
    sqPts.forEach(function (pt, i) {
      var sx = gx(g, pRef + pt[0]), sy = gy(g, pt[1]);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(122,92,240,.16)";
    ctx.fill();
    ctx.strokeStyle = "#6a4bd8";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();

    /* 한 변 라벨 √S */
    if (g.kind === "tilted") {
      var compactTL = (g.side * u) < 96;
      if (!compactTL) {
        var mx = gx(g, pRef + g.a / 2), my = gy(g, g.b / 2);
        /* A→B 변의 안쪽(왼쪽) 법선 방향: (-b, a)/side */
        var ox = (-g.b / side) * 17, oy = (-g.a / side) * 17;
        haloTxt(ctx, "√" + S, mx + ox, my + oy, "#4a31c0",
          '900 12px "Noto Sans KR",system-ui,sans-serif', "center");
      }
      /* 넓이 라벨 */
      var cenX = gx(g, pRef + (g.a - g.b) / 2), cenY = gy(g, (g.a + g.b) / 2);
      haloTxt(ctx, "S=" + S, cenX, cenY, "#3f2ea8",
        '900 ' + (compactTL ? 11.5 : 12) + 'px "Noto Sans KR",system-ui,sans-serif', "center");
    } else {
      haloTxt(ctx, "√" + S, gx(g, pRef + side / 2), gy(g, side) - 11, "#4a31c0",
        '900 12px "Noto Sans KR",system-ui,sans-serif', "center");
      haloTxt(ctx, "S=" + S, gx(g, pRef + side / 2), gy(g, side / 2), "#3f2ea8",
        '900 12px "Noto Sans KR",system-ui,sans-serif', "center");
    }

    /* ── 수직선 ── */
    var xL = 8, xR = W - 8;
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xL, yB); ctx.lineTo(xR - 2, yB); ctx.stroke();
    ctx.fillStyle = "#334155";
    ctx.beginPath(); ctx.moveTo(xR + 3, yB); ctx.lineTo(xR - 8, yB - 5); ctx.lineTo(xR - 8, yB + 5); ctx.closePath(); ctx.fill();

    /* 정수 눈금 */
    var tickStep = u < 24 ? 2 : 1;
    ctx.font = '700 11px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (var v = Math.ceil(g.lo); v <= Math.floor(g.hi); v++) {
      var tx = gx(g, v);
      if (tx < 10 || tx > W - 10) continue;
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(tx, yB); ctx.lineTo(tx, yB + 6); ctx.stroke();
      if (v % tickStep === 0 || v === 0) {
        ctx.fillStyle = "#52657a";
        ctx.fillText(nstr(v), tx, yB + 8);
      }
    }

    /* 기준점 p 눈금 + 라벨 칩 */
    ctx.strokeStyle = "#e07b0c"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px, yB - 5); ctx.lineTo(px, yB + 8); ctx.stroke();
    var pTxt = "p = " + nstr(pRef);
    var pFont = '800 10.5px "Noto Sans KR",system-ui,sans-serif';
    var pw = measureLabel(ctx, pTxt, pFont) + 14, ph = 17;
    var pLeft = clamp(px - pw / 2, 4, Math.max(4, W - 4 - pw));
    drawPill(ctx, pLeft, yB + 25, pw, ph, "#fff4e0", "#f0b473", 1.2);
    ctx.font = pFont; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#b35a05"; ctx.fillText(pTxt, pLeft + pw / 2, yB + 25 + ph / 2 + 0.5);

    /* ── 컴퍼스 호 애니메이션 ── */
    var R = side * u;
    var th0 = g.kind === "tilted" ? Math.atan2(g.b, g.a) : Math.PI / 2;
    var e = easeInOut(clamp(animT, 0, 1));
    var thR = th0 * (1 - e);
    var thL = th0 + (Math.PI - th0) * e;

    if (animT < 1) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, yB); ctx.clip();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = "rgba(245,159,0,.38)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(px, yB, R, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.lineCap = "round"; ctx.strokeStyle = "#f59f00"; ctx.lineWidth = 2.8;
    if (e > 0.001) {
      ctx.beginPath(); ctx.arc(px, yB, R, -th0, -thR, false); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, yB, R, -th0, -thL, true); ctx.stroke();
    }
    if (animT < 1) {
      var pxR = px + R * Math.cos(thR), pyR = yB - R * Math.sin(thR);
      var pxL = px + R * Math.cos(thL), pyL = yB - R * Math.sin(thL);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(224,123,12,.75)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, yB); ctx.lineTo(pxR, pyR); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, yB); ctx.lineTo(pxL, pyL); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#e07b0c";
      ctx.beginPath(); ctx.arc(pxR, pyR, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(pxL, pyL, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    /* ── 도착점 마커 + 위치 라벨 칩 ── */
    var landed = animT >= 0.985;
    if (landed) {
      var plusV = pRef + side, minusV = pRef - side;
      var xPlus = gx(g, plusV), xMinus = gx(g, minusV);
      [[xPlus, 1, plusV], [xMinus, -1, minusV]].forEach(function (it) {
        var mxs = it[0], sgn = it[1], val = it[2];
        ctx.beginPath(); ctx.arc(mxs, yB, 6.8, 0, Math.PI * 2);
        ctx.fillStyle = "#6a4bd8"; ctx.fill();
        ctx.lineWidth = 2.4; ctx.strokeStyle = "#fff"; ctx.stroke();

        /* 라벨 칩 (좁은 캔버스에서는 작게) */
        var narrow = W < 460;
        var chH = narrow ? 30 : 34;
        var padC = narrow ? 12 : 16;
        var gapM = narrow ? 4 : 6;
        var top = yB - (narrow ? 7 : 9) - chH;
        if (masked) {
          var mw = narrow ? 46 : 58;
          var ml;
          if (sgn > 0) { ml = mxs + gapM; if (ml + mw > W - 4) ml = W - 4 - mw; }
          else { ml = mxs - gapM - mw; if (ml < 4) ml = 4; }
          ml = clamp(ml, 4, Math.max(4, W - 4 - mw));
          drawPill(ctx, ml, top, mw, chH, "#edf2f6", "#d2dde6", 1.4);
          ctx.save();
          ctx.font = '900 ' + (narrow ? 13 : 15) + 'px "Noto Sans KR",system-ui,sans-serif';
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillStyle = "#8ea1b3";
          ctx.fillText("?", ml + mw / 2, top + chH / 2 + 1);
          ctx.restore();
        } else {
          var t1 = "p " + (sgn > 0 ? "+" : "−") + " √" + S;
          var exactInt = simplifySqrt(S).b === 1;
          var t2 = (exactInt ? "= " : "≈ ") + niceVal(val);
          var f1 = narrow ? '800 9.5px "Noto Sans KR",system-ui,sans-serif' : '800 10px "Noto Sans KR",system-ui,sans-serif';
          var f2 = narrow ? '900 12px "Noto Sans KR",system-ui,sans-serif' : '900 13px "Noto Sans KR",system-ui,sans-serif';
          var w1 = measureLabel(ctx, t1, f1), w2 = measureLabel(ctx, t2, f2);
          var cw = Math.max(w1, w2, narrow ? 30 : 34) + padC;
          var cl;
          if (sgn > 0) { cl = mxs + gapM; if (cl + cw > W - 4) cl = W - 4 - cw; }
          else { cl = mxs - gapM - cw; if (cl < 4) cl = 4; }
          cl = clamp(cl, 4, Math.max(4, W - 4 - cw));
          /* 점 ↔ 칩 연결 실 */
          if (mxs >= cl && mxs <= cl + cw) {
            ctx.save();
            ctx.setLineDash([2, 3]);
            ctx.strokeStyle = "rgba(106,75,216,.55)"; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(mxs, top + chH); ctx.lineTo(mxs, yB - 8); ctx.stroke();
            ctx.restore();
          }
          drawPill(ctx, cl, top, cw, chH, "#ffffff", "#c9b8fb", 1.5);
          ctx.save();
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = f1; ctx.fillStyle = "#6b5bb0";
          ctx.fillText(t1, cl + cw / 2, top + (narrow ? 9.5 : 10.5));
          ctx.font = f2; ctx.fillStyle = "#12232f";
          ctx.fillText(t2, cl + cw / 2, top + (narrow ? 21 : 23.5));
          ctx.restore();
        }
      });
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH;
    if (cssW >= 560) cssH = Math.round(clamp(cssW * 0.66, 380, 460));
    else cssH = Math.round(clamp(cssW * 0.92, 280, 400));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawLab1();
  }

  function tickAnim(ts) {
    if (!animRunning) return;
    var t = (ts - animStart) / ANIM_DUR;
    if (t >= 1) {
      animT = 1; animRunning = false; rafId = null;
      drawLab1();
      return;
    }
    animT = t;
    drawLab1();
    rafId = requestAnimationFrame(tickAnim);
  }
  function startAnim() {
    if (!ctx) return;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (reduceMotion) {
      animT = 1; animRunning = false; drawLab1();
      return;
    }
    animStart = (window.performance && performance.now) ? performance.now() : Date.now();
    animT = 0; animRunning = true;
    rafId = requestAnimationFrame(tickAnim);
  }
  function finishAnimNow() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    animRunning = false; animT = 1;
  }

  function posText(sign) {
    if (pRef === 0) return (sign > 0 ? "" : "−") + "√" + S;
    return nstr(pRef) + (sign > 0 ? " + " : " − ") + "√" + S;
  }

  function updateLab1() {
    S = clamp(Math.round(S), 1, 25);
    var side = Math.sqrt(S), sim = simplifySqrt(S), sq = sumOfTwoSquares(S);
    var isInt = sim.b === 1;
    var n = Math.floor(side);
    var plus = pRef + side, minus = pRef - side;

    if ($("sOut")) $("sOut").textContent = "S = " + S;
    if ($("sInput") && $("sInput").value !== String(S)) $("sInput").value = S;
    if ($("sRange") && $("sRange").value !== String(S)) $("sRange").value = S;
    if ($("pRange") && $("pRange").value !== String(pRef)) $("pRange").value = pRef;
    if ($("pOut")) $("pOut").textContent = "p = " + nstr(pRef);
    var lgTri = $("lgTri");
    if (lgTri) lgTri.hidden = !(sq && sq.b > 0);
    each($("sPresets") && $("sPresets").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-s"), 10) === S ? "true" : "false");
    });

    /* 수치 카드 (가리기 대상은 .answer) */
    $("stSide").textContent = isInt ? ("√" + S + " = " + sim.a) : ("√" + S + " ≈ " + round4(side));
    $("stArea").textContent = "S = " + S;
    if (isInt) {
      $("stBetween").textContent = "√" + S + " = " + sim.a + " (정수)";
      $("stApprox").textContent = sim.a + " (정확한 값)";
    } else {
      $("stBetween").textContent = n + " < √" + S + " < " + (n + 1);
      $("stApprox").textContent = round4(side) + "…";
    }
    var rel = isInt ? " = " : " ≈ ";
    $("stPlusLab").textContent = posText(1);
    $("stMinusLab").textContent = posText(-1);
    $("stPlus").textContent = niceVal(plus);
    $("stMinus").textContent = niceVal(minus);

    /* 식 요약 */
    var ansSpan = function (t) { return '<span class="answer">' + t + "</span>"; };
    var html;
    if (isInt) {
      html = S + " = " + sim.a + "² (완전제곱수) → 한 변 <b>√" + S + " = </b>" + ansSpan(String(sim.a));
    } else if (sq && sq.b > 0) {
      html = S + " = " + sq.a + "² + " + sq.b + "² → 직각삼각형의 빗변이 <b>√" + S + "</b> ≈ " +
        ansSpan(round4(side) + "…") + " · " + ansSpan(n + " &lt; √" + S + " &lt; " + (n + 1));
    } else {
      var simp = sim.a > 1 ? (" = " + ansSpan(termHtml(sim.a, sim.b))) : "";
      html = S + "은 두 정수 제곱의 합이 아니에요 → 한 변 <b>√" + S + "</b>" + simp + " ≈ " +
        ansSpan(round4(side) + "…") + " · " + ansSpan(n + " &lt; √" + S + " &lt; " + (n + 1));
    }
    html += ' <span class="muted">·</span> 수직선: ' + posText(1) + rel + ansSpan(niceVal(plus)) +
      ", " + posText(-1) + rel + ansSpan(niceVal(minus));
    $("sFormula").innerHTML = html;

    /* 작도 메모 */
    var note = $("sNote");
    if (isInt) {
      note.textContent = "완전제곱수 S = " + sim.a + "²이면 한 변은 정확히 " + sim.a + ". 컴퍼스 반지름 √" + S + " = " +
        sim.a + "이 그대로 수직선에 내려옵니다.";
    } else if (sq && sq.b > 0) {
      var A = sq.a, B = sq.b, big = A + B, bb = big * big, triA = A * B / 2, four = 4 * triA;
      note.textContent = "격자 위 기울어진 정사각형: 둘레 정사각형 (" + A + " + " + B + ")² = " + bb +
        "에서 직각삼각형 4개(하나의 넓이 " + A + "×" + B + "÷2 = " + nstr(triA) + ")를 빼면 " +
        bb + " − " + nstr(four) + " = " + S + ". 한 변의 길이가 √" + S + "예요.";
    } else {
      note.textContent = "S = " + S + "은 두 정수 제곱의 합(a² + b²)으로 나타낼 수 없어 격자점만으로는 기울어진 정사각형을 그릴 수 없어요. " +
        "대신 한 변이 √" + S + "인 정사각형을 수직선 위에 세워 컴퍼스로 길이를 옮겼습니다.";
    }
    note.hidden = false;

    if (canvas) {
      var cLabel = "넓이 " + S + "인 정사각형의 한 변 √" + S + "을 컴퍼스로 수직선에 옮겨 " +
        posText(1) + rel + niceVal(plus) + "와 " + posText(-1) + rel + niceVal(minus) + "를 표시한 그림";
      if (window.ToolMask) ToolMask.aria(canvas, cLabel);
      else canvas.setAttribute("aria-label", cLabel);
    }
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("넓이 " + S + "일 때 한 변은 " + stSide.textContent + ", " + stBetween.textContent + "입니다.");
  }

  function setS(v) {
    S = clamp(Math.round(v), 1, 25);
    updateLab1();
    startAnim();
  }

  /* 이벤트 연결 */
  if (canvas) {
    wireInt($("sInput"), 1, 25, function (v) { setS(v); });
    if ($("sRange")) $("sRange").addEventListener("input", function () { setS(parseFloat($("sRange").value)); });
    each($("sPresets") && $("sPresets").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { sfxPlay("reveal"); setS(parseInt(b.getAttribute("data-s"), 10)); });
    });
    if ($("pRange")) $("pRange").addEventListener("input", function () {
      pRef = parseFloat($("pRange").value);
      if (isNaN(pRef)) pRef = 0;
      finishAnimNow();
      updateLab1();
      drawLab1();
    });
    if ($("replayBtn")) $("replayBtn").addEventListener("click", function () { sfxPlay("click"); startAnim(); });
    if (window.ResizeObserver) new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
    window.addEventListener("resize", resizeCanvas);
  }

  /* ════════════════════════════════════════════════════════
     실험실 2 — 제곱수 꺼내기 √N → a√b
     ════════════════════════════════════════════════════════ */
  var Nval = 72;

  function pcolor(p) { return p === 2 ? "c2" : p === 3 ? "c3" : p === 5 ? "c5" : p === 7 ? "c7" : "cx"; }
  function primeChip(p) { return '<span class="fc ' + pcolor(p) + '">' + p + "</span>"; }
  function powHtml(p, e) {
    if (e === 1) return primeChip(p);
    return '<span class="pf ' + pcolor(p) + '">' + p + "<sup>" + e + "</sup></span>";
  }

  function updateLab2() {
    Nval = clamp(Math.round(Nval), 2, 999);
    if ($("nInput") && $("nInput").value !== String(Nval)) $("nInput").value = Nval;
    if ($("nOut")) $("nOut").textContent = "N = " + Nval;
    each($("nPresets") && $("nPresets").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-n"), 10) === Nval ? "true" : "false");
    });

    var sim = simplifySqrt(Nval);
    var a = sim.a, b = sim.b, side = Math.sqrt(Nval);
    var isPerfect = (b === 1);
    var isSimple = (a === 1);
    var powers = factorPowers(Nval);
    var facs = primeFactors(Nval);

    $("nProblem").innerHTML = sqrtHtml(Nval);

    var badge = $("nBadge"), res = $("nResult"), approxEl = $("nApprox");
    if (isPerfect) {
      badge.className = "v-badge int"; badge.textContent = "완전제곱수 · 근호가 사라져요";
      res.innerHTML = "√" + Nval + " = " + a;
      approxEl.textContent = "근삿값은 정확히 " + a + " (유리수)";
    } else if (isSimple) {
      badge.className = "v-badge plain"; badge.textContent = "이미 가장 간단한 근호";
      res.innerHTML = sqrtHtml(Nval);
      approxEl.textContent = "근삿값 ≈ " + round4(side) + "…";
    } else {
      badge.className = "v-badge simplify"; badge.textContent = "제곱수 꺼내기";
      res.innerHTML = radHtml(a, b);
      approxEl.textContent = "근삿값 ≈ " + a + " × √" + b + " ≈ " + round4(side) + "…";
    }

    /* ① 소인수분해 */
    var pfHtml = '<div class="pf-wrap"><b class="eq-num">' + Nval + '</b><span class="pf times">=</span>';
    facs.forEach(function (p, i) {
      if (i) pfHtml += '<span class="pf times">×</span>';
      pfHtml += primeChip(p);
    });
    pfHtml += "</div>";
    pfHtml += '<div class="pf-wrap"><span class="pf times">=</span>';
    powers.forEach(function (pw, i) {
      if (i) pfHtml += '<span class="pf times">×</span>';
      pfHtml += powHtml(pw.p, pw.e);
    });
    pfHtml += "</div>";
    pfHtml += '<p class="step-note">' +
      (facs.length === 1 && facs[0] === Nval
        ? "<b>" + Nval + "</b>은 소수라 더 작은 수로 나눌 수 없어요."
        : "<b>" + Nval + "</b>을 가장 작은 소수부터 차례로 나누어 소인수분해했어요.") +
      "</p>";
    $("pfBody").innerHTML = pfHtml;

    /* ② 짝짓기 */
    var pairHtml = "";
    var hasPair = false, hasLeft = false;
    if (a > 1) hasPair = true;
    if (b > 1) hasLeft = true;
    pairHtml += '<div class="pair-grid">';
    powers.forEach(function (pw) {
      var pairs = Math.floor(pw.e / 2), rem = pw.e % 2;
      for (var i = 0; i < pairs; i++) {
        pairHtml += '<span class="pair-box"><span class="chips">' + primeChip(pw.p) + primeChip(pw.p) +
          '</span><span class="cap">' + pw.p + "² = " + (pw.p * pw.p) + " 한 쌍</span></span>";
      }
      if (rem) {
        pairHtml += '<span class="left-box"><span class="chips">' + primeChip(pw.p) +
          '</span><span class="cap">짝 없음 · 남음</span></span>';
      }
    });
    pairHtml += "</div>";

    if (a > 1 && b > 1) {
      pairHtml += '<div class="eq-line" style="margin-bottom:4px">' + Nval + ' <span class="op">=</span> <span class="answer"><b>' + a + '²</b> <span class="op">×</span> <b>' + b +
        '</b> <span class="op">=</span> ' + (a * a) + ' <span class="op">×</span> ' + b + "</span></div>";
    } else if (a > 1 && b === 1) {
      pairHtml += '<div class="eq-line" style="margin-bottom:4px">' + Nval + ' <span class="op">=</span> <span class="answer"><b>' + a + '²</b> <span class="op">=</span> ' + (a * a) + "</span></div>";
    } else {
      pairHtml += '<div class="eq-line" style="margin-bottom:4px"><span class="muted">짝을 이루는 소인수가 없어요.</span></div>';
    }

    var pairNote;
    if (a > 1 && b > 1) {
      pairNote = "짝지어진 소인수에서 대표를 하나씩 골라 곱하면 <b>a = <span class=\"answer\">" + a +
        "</span></b>, 짝을 못 이룬 소인수의 곱은 <b>b = <span class=\"answer\">" + b + "</span></b>예요.";
    } else if (a > 1 && b === 1) {
      pairNote = "모든 소인수가 짝을 이뤄 근호 안에 남는 수가 없어요(<b>b = <span class=\"answer\">1</span></b>).";
    } else {
      pairNote = "모든 소인수가 한 번씩만 있어 <b>짝</b>이 없어요. 근호 밖으로 꺼낼 수 있는 수가 없습니다(<b>a = <span class=\"answer\">1</span></b>).";
    }
    pairHtml += '<p class="step-note">' + pairNote + "</p>";
    $("pairBody").innerHTML = pairHtml;

    /* ③ 근호 밖으로 */
    var pull = '<div class="eq-lines">';
    if (a > 1 && b > 1) {
      pull += '<div class="eq-line big">√' + Nval + ' <span class="op">=</span> <span class="answer">√(' + a + "² × " + b + ")</span></div>";
      pull += '<div class="eq-line big"><span class="op">=</span> <span class="answer">√(' + a + "²) <span class=\"op\">×</span> √" + b + "</span></div>";
      pull += '<div class="eq-line big"><span class="op">=</span> <span class="answer">' + radHtml(a, b) + '</span> <span class="muted">≈</span> <span class="answer">' + round4(side) + "…</span></div>";
    } else if (a > 1 && b === 1) {
      pull += '<div class="eq-line big">√' + Nval + ' <span class="op">=</span> <span class="answer">√(' + a + "²)</span></div>";
      pull += '<div class="eq-line big"><span class="op">=</span> <span class="answer">' + a + "</span></div>";
    } else {
      pull += '<div class="eq-line big">√' + Nval + ' <span class="muted">— 짝이 되는 소인수가 없어</span> <span class="answer">√' + Nval + "</span> <span class=\"muted\">그대로</span></div>";
    }
    pull += "</div>";
    pull += '<p class="step-note">' +
      (a > 1
        ? "쌍이 되는 소인수는 하나씩 근호 밖으로 나오고(√(a²) = a), 남는 소인수는 근호 안에 그대로 남아요. √(a² × b) = a√b."
        : "근호 안에 제곱 인수가 없으면 더 이상 꺼낼 수 없어요.") +
      "</p>";
    $("pullBody").innerHTML = pull;

    /* 확인 메모 */
    var note = $("nNote");
    if (a > 1 && b > 1) {
      note.innerHTML = "확인: (" + a + "√" + b + ")² = " + (a * a) + " × " + b + " = " + Nval +
        " ✓ · 근삿값 <span class=\"answer\">≈ " + round4(side) + "…</span>";
    } else if (isPerfect) {
      note.innerHTML = "확인: √" + Nval + "은 제곱해서 " + Nval + "이 되는 양수, 바로 " +
        '<span class="answer">' + a + "</span>이에요.";
    } else {
      note.innerHTML = "확인: " + Nval + "은 제곱 인수가 없는 수(또는 소수)라 √" + Nval + "이 가장 간단한 근호예요 · 근삿값 <span class=\"answer\">≈ " +
        round4(side) + "…</span>";
    }
    note.hidden = false;
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("근호 " + Nval + "은 " + (isPerfect ? a + "이고 완전제곱수입니다" : (isSimple ? "이미 가장 간단한 근호입니다" : a + "루트 " + b + "꼴로 간단히 됩니다")) + ".");
  }

  function setN(v) { Nval = clamp(Math.round(v), 2, 999); updateLab2(); }
  wireInt($("nInput"), 2, 999, function (v) { setN(v); });
  each($("nPresets") && $("nPresets").querySelectorAll("button"), function (b) {
    b.addEventListener("click", function () { sfxPlay("reveal"); setN(parseInt(b.getAttribute("data-n"), 10)); });
  });

  /* ════════════════════════════════════════════════════════
     실험실 3 — 근호 덧셈·뺄셈 & 분모의 유리화
     ════════════════════════════════════════════════════════ */
  var ADD_PRESETS = [
    { k1: 1, b1: 12, k2: 1, b2: 27, op: "+" },
    { k1: 1, b1: 8, k2: 1, b2: 18, op: "+" },
    { k1: 1, b1: 75, k2: 1, b2: 12, op: "-" },
    { k1: 1, b1: 50, k2: 1, b2: 32, op: "-" },
    { k1: 1, b1: 20, k2: 1, b2: 45, op: "-" },
    { k1: 2, b1: 3, k2: 5, b2: 3, op: "+" },
    { k1: 3, b1: 8, k2: 1, b2: 18, op: "-" },
    { k1: 1, b1: 72, k2: 1, b2: 18, op: "-" },
    { k1: 1, b1: 2, k2: 1, b2: 3, op: "+" }
  ];
  var RAT_PRESETS = [
    { kind: "mono", c: 6, a: 1, b: 3 },
    { kind: "mono", c: 1, a: 1, b: 2 },
    { kind: "mono", c: 3, a: 1, b: 12 },
    { kind: "mono", c: 4, a: 1, b: 8 },
    { kind: "mono", c: 5, a: 1, b: 5 },
    { kind: "mono", c: 12, a: 2, b: 3 },
    { kind: "bin", k: 1, a: 3, s: -1, b: 2 },
    { kind: "bin", k: 1, a: 5, s: 1, b: 2 },
    { kind: "bin", k: 3, a: 7, s: 1, b: 2 },
    { kind: "bin", k: 2, a: 6, s: 1, b: 2 },
    { kind: "bin", k: 1, a: 8, s: 1, b: 2 },
    { kind: "bin", k: 4, a: 5, s: -1, b: 2 }
  ];

  var calcMode = "add";
  var addState = { k1: 1, b1: 12, k2: 1, b2: 27, op: "+" };
  var ratType = "mono";
  var monoState = { c: 6, a: 1, b: 3 };
  var binState = { k: 1, a: 3, s: -1, b: 2 };

  function addProblemHtml(st) {
    return termHtml(st.k1, st.b1) + ' <span class="op">' + (st.op === "+" ? "+" : "−") + "</span> " + termHtml(st.k2, st.b2);
  }
  function monoProblemHtml(st) {
    var den = (st.a === 1 ? "" : String(st.a)) + sqrtHtml(st.b);
    return fracHtml(String(st.c), den);
  }
  function binDenHtml(st) {
    return sqrtHtml(st.a) + " " + (st.s > 0 ? "+" : "−") + " " + sqrtHtml(st.b);
  }
  function binProblemHtml(st) {
    return fracHtml(String(st.k), binDenHtml(st));
  }
  function addKey(s) { return [s.k1, s.b1, s.op, s.k2, s.b2].join("|"); }
  function ratKey(s) {
    return s.kind === "mono" ? ["mono", s.c, s.a, s.b].join("|") : ["bin", s.k, s.a, s.s, s.b].join("|");
  }

  function renderAddPresets() {
    var wrap = $("addPresets");
    if (!wrap) return;
    wrap.innerHTML = ADD_PRESETS.map(function (p, i) {
      return '<button type="button" data-idx="' + i + '" aria-pressed="false">' + addProblemHtml(p) + "</button>";
    }).join("");
    each(wrap.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        var p = ADD_PRESETS[parseInt(b.getAttribute("data-idx"), 10)];
        addState = { k1: p.k1, b1: p.b1, k2: p.k2, b2: p.b2, op: p.op };
        sfxPlay("reveal");
        syncAddInputs();
        updateAdd();
      });
    });
  }
  function renderRatPresets() {
    var wrap = $("ratPresets");
    if (!wrap) return;
    var list = RAT_PRESETS.filter(function (p) { return p.kind === ratType; });
    wrap.innerHTML = list.map(function (p, i) {
      var html = p.kind === "mono" ? monoProblemHtml(p) : binProblemHtml(p);
      return '<button type="button" data-idx="' + i + '" aria-pressed="false">' + html + "</button>";
    }).join("");
    each(wrap.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        var p = list[parseInt(b.getAttribute("data-idx"), 10)];
        if (p.kind === "mono") monoState = { c: p.c, a: p.a, b: p.b };
        else binState = { k: p.k, a: p.a, s: p.s, b: p.b };
        sfxPlay("reveal");
        syncRatInputs();
        updateRat();
      });
    });
  }
  function syncAddPresetPressed() {
    var key = addKey(addState);
    each($("addPresets") && $("addPresets").children, function (b) {
      var p = ADD_PRESETS[parseInt(b.getAttribute("data-idx"), 10)];
      b.setAttribute("aria-pressed", p && addKey(p) === key ? "true" : "false");
    });
  }
  function syncRatPresetPressed() {
    var key = ratKey(ratType === "mono" ? Object.assign({ kind: "mono" }, monoState) : Object.assign({ kind: "bin" }, binState));
    var list = RAT_PRESETS.filter(function (p) { return p.kind === ratType; });
    each($("ratPresets") && $("ratPresets").children, function (b) {
      var p = list[parseInt(b.getAttribute("data-idx"), 10)];
      b.setAttribute("aria-pressed", p && ratKey(p) === key ? "true" : "false");
    });
  }
  function syncAddInputs() {
    if ($("k1")) $("k1").value = addState.k1;
    if ($("b1")) $("b1").value = addState.b1;
    if ($("k2")) $("k2").value = addState.k2;
    if ($("b2")) $("b2").value = addState.b2;
    each($("addOp") && $("addOp").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-op") === addState.op ? "true" : "false");
    });
  }
  function syncRatInputs() {
    if ($("cIn")) $("cIn").value = monoState.c;
    if ($("aIn")) $("aIn").value = monoState.a;
    if ($("bIn")) $("bIn").value = monoState.b;
    if ($("kbIn")) $("kbIn").value = binState.k;
    if ($("abIn")) $("abIn").value = binState.a;
    if ($("bbIn")) $("bbIn").value = binState.b;
    each($("binSign") && $("binSign").querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-sign"), 10) === binState.s ? "true" : "false");
    });
    if ($("monoInputs")) $("monoInputs").hidden = ratType !== "mono";
    if ($("binInputs")) $("binInputs").hidden = ratType !== "bin";
  }

  /* ── 근호 덧셈·뺄셈 ── */
  function updateAdd() {
    var st = addState;
    var s1 = simplifySqrt(st.b1), s2 = simplifySqrt(st.b2);
    var a1 = st.k1 * s1.a, r1 = s1.b;
    var a2 = st.k2 * s2.a, r2 = s2.b;
    var op = st.op;
    var same = (r1 === r2);
    var diff = (op === "+") ? "+" : "−";
    var diffW = (op === "+") ? "+" : "-";
    var resCoeff = same ? (op === "+" ? a1 + a2 : a1 - a2) : null;

    $("addOut").innerHTML = addProblemHtml(st);
    $("cProblem").innerHTML = addProblemHtml(st);
    syncAddPresetPressed();

    /* ① 각 근호 간단히 */
    function simpRow(origK, origB, newC, newR) {
      var changed = !(origK === newC && origB === newR);
      return '<div class="eq-line">' + termHtml(origK, origB) + ' <span class="op">=</span> ' +
        '<span class="eq-tag' + (changed ? "" : " plain") + '">' + termHtml(newC, newR) + "</span>" +
        ' <span class="muted">' + (changed ? "← 제곱수 꺼내기" : "← 이미 간단") + "</span></div>";
    }
    var h1 = '<div class="eq-lines">' + simpRow(st.k1, st.b1, a1, r1) + simpRow(st.k2, st.b2, a2, r2) + "</div>";
    if (s1.a > 1 || s2.a > 1) {
      h1 += '<p class="step-note">근호 안에 제곱 인수가 있으면 먼저 <b>제곱수 꺼내기(√N = a√b)</b>로 간단히 해요.</p>';
    }
    $("ct1").textContent = "각 근호를 먼저 간단히";
    $("cs1").innerHTML = h1;

    /* ② 근호 안 비교 */
    $("ct2").textContent = "근호 안이 같은지 확인";
    if (same) {
      $("cs2").innerHTML = '<div class="eq-line">근호 안 <span class="eq-tag good">' + r1 + '</span> · <span class="eq-tag good">' + r2 +
        '</span> <span class="muted">→ 같아요 ✓</span></div>' +
        '<p class="step-note good">근호 안이 모두 ' + r1 + "로 같아요. 계수끼리만 계산하면 됩니다.</p>";
    } else {
      $("cs2").innerHTML = '<div class="eq-line">근호 안 <span class="eq-tag plain">' + r1 + '</span> · <span class="eq-tag plain">' + r2 +
        '</span> <span class="muted">→ 달라요 ✗</span></div>' +
        '<p class="step-note warn">근호 안이 ' + r1 + "과 " + r2 + "로 달라서 한 항으로 합칠 수 없어요. 그대로 두는 것이 답입니다.</p>";
    }

    /* ③ 계수 계산 + 결과 */
    $("ct3").textContent = "계수끼리 계산";
    var finalTerms, badgeCls, badgeTxt;
    if (same) {
      if (resCoeff === 0) {
        finalTerms = [];
        badgeCls = "rat"; badgeTxt = "근호 계산 결과";
        $("cs3").innerHTML = '<div class="eq-line big"><span class="answer">0</span></div>' +
          '<p class="step-note">계수가 ' + a1 + " " + diff + " " + a2 + " = 0이 되어 결과는 0이에요.</p>";
      } else {
        finalTerms = [{ c: resCoeff, r: r1 }];
        badgeCls = "rat"; badgeTxt = "근호 계산 결과";
        $("cs3").innerHTML = '<div class="eq-lines">' +
          '<div class="eq-line">계수 계산: <b>' + a1 + " " + diff + " " + a2 + ' = <span class="answer">' + nstr(resCoeff) + "</span></b></div>" +
          '<div class="eq-line big">' + termHtml(a1, r1) + ' <span class="op">' + diff + "</span> " + termHtml(a2, r2) +
          ' <span class="op">=</span> <span class="answer">' + exprHtml(finalTerms, 1) + "</span></div>" +
          "</div>" +
          '<p class="step-note">' + (resCoeff < 0 ? "계수가 음수면 부호를 앞에 쓰고(예: −√5), " : "") +
          "계수가 1이면 1은 쓰지 않아요.</p>";
      }
    } else {
      finalTerms = [{ c: a1, r: r1 }, { c: (op === "+" ? a2 : -a2), r: r2 }];
      badgeCls = "plain"; badgeTxt = "합칠 수 없음";
      $("cs3").innerHTML = '<div class="eq-line big">' + termHtml(a1, r1) + ' <span class="op">' + diff + "</span> " +
        termHtml(a2, r2) + ' <span class="muted">— 그대로</span></div>' +
        '<p class="step-note warn">근호 안이 다르면 계수를 더하거나 뺄 수 없어요. 두 항을 그대로 씁니다.</p>';
    }

    $("cBadge").className = "v-badge " + badgeCls;
    $("cBadge").textContent = badgeTxt;
    $("cResult").innerHTML = finalTerms.length ? exprHtml(finalTerms, 1) : "0";

    var approxVal = st.k1 * Math.sqrt(st.b1) + (op === "+" ? 1 : -1) * st.k2 * Math.sqrt(st.b2);
    $("cApprox").textContent = "근삿값 ≈ " + approxText(approxVal);

    $("cNote").innerHTML = "근호의 덧셈·뺄셈: <b>먼저 근호를 간단히</b> → 근호 안이 같은 항끼리 <b>계수만 계산</b>. " +
      (same ? "여기서는 근호 안이 모두 " + r1 + "예요." : "여기서는 근호 안이 " + r1 + "과 " + r2 + "로 달라 더 이상 합칠 수 없어요.");
    $("cNote").hidden = false;
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("근호 계산 결과는 " + (finalTerms.length ? $("cResult").textContent : "0") + "입니다.");
  }

  /* ── 분모의 유리화: c / (a√b) ── */
  function updateRatMono() {
    var st = monoState;
    var c = st.c, a = st.a, b = st.b;
    var denHtml = (a === 1 ? "" : String(a)) + sqrtHtml(b);
    var ab = a * b;
    var simB = simplifySqrt(b);
    var m = simB.a, n = simB.b;
    var cm = c * m;
    var g = gcd(cm, ab);
    var p = cm / g, q = ab / g;

    $("ratOut").innerHTML = monoProblemHtml(st);
    $("cProblem").innerHTML = monoProblemHtml(st);
    syncRatPresetPressed();

    /* ① 분모·분자에 √b 곱하기 */
    $("ct1").textContent = "분모·분자에 √" + b + " 곱하기";
    var cPrefix = c === 1 ? "" : String(c);
    var h1 = '<div class="eq-line big">' +
      fracHtml(String(c), denHtml) + ' <span class="op">=</span> ' +
      fracHtml(cPrefix + sqrtHtml(b), denHtml + " × " + sqrtHtml(b)) + ' <span class="op">=</span> ' +
      fracHtml(cPrefix + sqrtHtml(b), String(ab)) +
      "</div>";
    h1 += '<p class="step-note">분모의 √' + b + "를 없애려고 <b>분모·분자에 같은 √" + b + "</b>를 곱했어요. (√" + b + ")² = " + b +
      (a > 1 ? ", 그리고 " + a + " × " + b + " = " + ab : "") + "</p>";
    $("cs1").innerHTML = h1;

    /* ② 근호 정리 & 약분 */
    $("ct2").textContent = "근호 정리 & 약분";
    var h2 = '<div class="eq-lines">';
    if (m > 1) {
      h2 += '<div class="eq-line">√' + b + ' <span class="op">=</span> <span class="eq-tag">' + termHtml(m, n) +
        '</span> <span class="muted">← 제곱수 꺼내기 (' + b + " = " + (m * m) + " × " + n + ")</span></div>";
      h2 += '<div class="eq-line big">' + fracHtml(c + sqrtHtml(b), String(ab)) + ' <span class="op">=</span> ' +
        fracHtml(cm + sqrtHtml(n), String(ab)) +
        (g > 1 ? ' <span class="op">=</span> <span class="answer">' + fracHtml(termHtml(p, n), String(q)) + "</span>" : "") + "</div>";
    } else {
      h2 += '<div class="eq-line">√' + b + ' <span class="eq-tag plain">이미 가장 간단한 근호</span></div>';
      if (g > 1) {
        h2 += '<div class="eq-line big">' + fracHtml(c + sqrtHtml(b), String(ab)) + ' <span class="op">=</span> ' +
          '<span class="answer">' + fracHtml(termHtml(p, n), String(q)) + "</span></div>";
      }
    }
    h2 += "</div>";
    h2 += '<p class="step-note">' +
      (g > 1 ? "분자와 분모를 최대공약수 <b>" + g + "</b>로 약분했어요." : "더 이상 약분되지 않아요.") +
      (n === 1 ? " 근호 안이 제곱수가 되어 정수만 남았어요." : "") + "</p>";
    $("cs2").innerHTML = h2;

    /* ③ 결과 확인 · 검산 */
    $("ct3").textContent = "결과 확인 · 검산";
    var finalHtml = exprHtml([{ c: p, r: n }], q);
    var resNum = p * Math.sqrt(n) / q;
    var h3 = '<div class="eq-lines">' +
      '<div class="eq-line big">' + fracHtml(String(c), denHtml) + ' <span class="op">=</span> <span class="answer">' + finalHtml +
      '</span> <span class="muted">≈</span> <span class="answer">' + approxText(resNum) + "</span></div>" +
      '<div class="eq-line hide-while-masked"><span class="eq-tag good">검산</span> 결과² = ' + fracNumHtml(p * p * n, q * q) +
      " · 원래 식² = " + fracNumHtml(c * c, a * a * b) + " <span class=\"muted\">— 서로 같아요 ✓</span></div>" +
      "</div>" +
      '<p class="step-note">' + (q > 1 ? "결과가 분수 꼴이면 분모를 유리수로 둔 채 가장 간단한 모양으로 정리합니다." : "분모가 1이 되어 근호 항(또는 정수) 하나로 정리됐어요.") + "</p>";
    $("cs3").innerHTML = h3;

    $("cBadge").className = "v-badge rat";
    $("cBadge").textContent = "분모의 유리화";
    $("cResult").innerHTML = finalHtml;
    $("cApprox").textContent = "근삿값 ≈ " + approxText(c / (a * Math.sqrt(b)));
    $("cNote").innerHTML = "<b>분모의 유리화</b>: 분모에 √" + b + "가 있으면 분모·분자에 같은 √" + b +
      "를 곱해 분모를 정수 " + b + "로 만들어요. 곱한 뒤에는 근호를 간단히 하고 약분합니다.";
    $("cNote").hidden = false;
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("분모의 유리화 결과는 " + $("cResult").textContent + "입니다.");
  }

  /* ── 분모의 유리화: k / (√a ± √b) ── */
  function updateRatBin() {
    var st = binState;
    var k = st.k, a = st.a, b = st.b, s = st.s;
    var denExpr = binDenHtml(st);
    var conjExpr = sqrtHtml(a) + " " + (s > 0 ? "−" : "+") + " " + sqrtHtml(b);

    $("ratOut").innerHTML = binProblemHtml(st);
    $("cProblem").innerHTML = binProblemHtml(st);
    syncRatPresetPressed();

    /* ── 분모 0 차단: 차(√a − √b)에서 a = b이면 분모 √a − √b = 0 ── */
    if (a === b && s < 0) {
      $("ct1").textContent = "분모가 0이 되는 입력";
      $("cs1").innerHTML = '<div class="eq-line big"><span class="answer">계산할 수 없음</span></div>' +
        '<p class="step-note warn">√' + a + "과 √" + b + "가 같아서 분모 √" + a + " − √" + b + " = 0이 됩니다.</p>";
      $("ct2").textContent = "왜 안 되나요?";
      $("cs2").innerHTML = '<div class="eq-lines"><div class="eq-line">√' + a + " − √" + b + " = √" + a + " − √" + a + " = " + a + " − " + b + ' = <span class="answer">0</span></div></div>' +
        '<p class="step-note warn">분모가 0이면 0으로 나누는 것이라 계산할 수 없어요. (NaN이나 무한대를 답으로 보여 주지 않습니다.)</p>';
      $("ct3").textContent = "해결 방법";
      $("cs3").innerHTML = '<p class="step-note">a와 b를 <b>서로 다른 수</b>로 바꾸세요. 예를 들어 √3 − √2는 a = 3, b = 2로 다릅니다. a ≠ b이면 (√a)² − (√b)² = a − b ≠ 0이라 분모를 유리화할 수 있어요. (부호가 +인 √a + √a = 2√a는 0이 아니라서 a = b여도 계산할 수 있어요.)</p>';
      $("cBadge").className = "v-badge plain";
      $("cBadge").textContent = "분모 0 · 계산 불가";
      $("cResult").innerHTML = "—";
      $("cApprox").textContent = "분모 √a − √b에서 a = b이면 분모가 0이라 계산할 수 없어요. a ≠ b로 바꿔 주세요.";
      $("cNote").innerHTML = "<b>분모 0 안내</b>: 분모가 √a − √b이고 a = b이면 √a − √b = 0이 되어 0으로 나누게 됩니다. a ≠ b인 값으로 바꿔 주세요. (부호가 +이면 a = b여도 계산할 수 있어요.)";
      $("cNote").hidden = false;
      if (window.ToolMask) ToolMask.sync();
      if (!masked) announce("a와 b가 같아 분모가 0이 됩니다. 계산할 수 없어요. a와 b를 서로 다른 수로 바꿔 주세요.");
      return;
    }

    /* ── 합(√a + √b)에서 a = b: √a + √a = 2√a ≠ 0이므로 k/(2√a) = k√a/(2a)로 계산 ── */
    if (a === b) {
      var simSame = simplifySqrt(a);
      var mA = simSame.a, nA = simSame.b;       /* √a = mA√nA */
      var denC = 2 * mA;                        /* 2√a = denC·√nA */
      var prod = denC * nA;                     /* (denC√nA)·√nA = denC·nA */
      var gS = gcd(k, prod);
      if (gS < 1) gS = 1;
      var pS = k / gS, qS = prod / gS;
      var resNumS = k / (2 * Math.sqrt(a));
      var denSimp = (denC === 1 ? "" : String(denC)) + sqrtHtml(nA);
      var origDen = "2" + sqrtHtml(a);

      $("ct1").textContent = "분모 정리: √" + a + " + √" + a + " = 2√" + a;
      var hs1 = '<div class="eq-line big">' +
        fracHtml(String(k), denExpr) + ' <span class="op">=</span> ' +
        fracHtml(String(k), origDen) +
        (mA > 1 ? ' <span class="op">=</span> ' + fracHtml(String(k), denSimp) : "") +
        "</div>";
      hs1 += '<p class="step-note">근호 안이 같으므로 √' + a + " + √" + a + " = <b>2√" + a + "</b>이고, 분모는 0이 아니에요." +
        (mA > 1 ? " √" + a + " = " + termHtml(mA, nA) + "이므로 2√" + a + " = " + termHtml(denC, nA) + "로 간단히 해요." : "") + "</p>";
      $("cs1").innerHTML = hs1;

      $("ct2").textContent = "분모·분자에 √" + nA + " 곱하기 · 약분";
      var hs2;
      if (nA === 1) {
        hs2 = '<div class="eq-line big">' + fracHtml(String(k), denSimp) +
          ' <span class="op">=</span> <span class="answer">' + exprHtml([{ c: pS, r: 1 }], qS) + "</span></div>";
      } else {
        hs2 = '<div class="eq-line big">' + fracHtml(String(k), denSimp) + ' <span class="op">=</span> ' +
          fracHtml(String(k) + sqrtHtml(nA), String(denC) + " × " + nA) +
          ' <span class="op">=</span> ' +
          fracHtml(String(k) + sqrtHtml(nA), String(prod)) +
          ' <span class="op">=</span> <span class="answer">' + exprHtml([{ c: pS, r: nA }], qS) + "</span></div>";
      }
      hs2 += '<p class="step-note">(2√' + a + ") × √" + nA + " = " + denC + " × " + nA + " = " + prod +
        "이라 분모의 근호가 사라졌어요. " + (gS > 1 ? "분자와 분모를 최대공약수 <b>" + gS + "</b>로 약분했어요." : "더 이상 약분되지 않아요.") + "</p>";
      $("cs2").innerHTML = hs2;

      $("ct3").textContent = "결과 확인 · 검산";
      var finalSame = exprHtml([{ c: pS, r: nA }], qS);
      var hs3 = '<div class="eq-lines">' +
        '<div class="eq-line big">' + fracHtml(String(k), denExpr) + ' <span class="op">=</span> <span class="answer">' + finalSame +
        '</span> <span class="muted">≈</span> <span class="answer">' + approxText(resNumS) + "</span></div>" +
        '<div class="eq-line hide-while-masked"><span class="eq-tag good">검산</span> 결과² = ' + fracNumHtml(pS * pS * nA, qS * qS) +
        " · 원래 식² = " + fracNumHtml(k * k, 4 * a) + " <span class=\"muted\">— 서로 같아요 ✓</span></div>" +
        "</div>" +
        '<p class="step-note">√a + √a = 2√a는 0이 아니므로 분모의 유리화가 그대로 진행돼요. a = b라도 부호가 −이면 √a − √b = 0이 되어 계산할 수 없어요.</p>';
      $("cs3").innerHTML = hs3;

      $("cBadge").className = "v-badge rat";
      $("cBadge").textContent = "분모의 유리화";
      $("cResult").innerHTML = finalSame;
      $("cApprox").textContent = "근삿값 ≈ " + approxText(resNumS);
      $("cNote").innerHTML = "<b>분모의 유리화</b>: a = b이고 부호가 +이면 분모는 √a + √a = 2√a라서 0이 아니에요. 분모·분자에 √" + nA +
        "를 곱해 분모의 근호를 없애고 약분했어요.";
      $("cNote").hidden = false;
      if (window.ToolMask) ToolMask.sync();
      if (!masked) announce("분모의 유리화 결과는 " + $("cResult").textContent + "입니다.");
      return;
    }

    var d0 = a - b;
    var flip = d0 < 0;
    var d = Math.abs(d0);

    $("ratOut").innerHTML = binProblemHtml(st);
    $("cProblem").innerHTML = binProblemHtml(st);
    syncRatPresetPressed();

    /* ① 켤레를 곱하기 */
    $("ct1").textContent = "분모의 켤레 곱하기";
    var h1 = '<div class="eq-line big">' +
      fracHtml(String(k), denExpr) + ' <span class="op">=</span> ' +
      fracHtml((k === 1 ? "" : String(k)) + "(" + conjExpr + ")", "(" + denExpr + ")(" + conjExpr + ")") +
      "</div>";
    h1 += '<p class="step-note">분모를 제곱의 차로 만들려고 <b>켤레</b>인 (' + conjExpr + ")를 분모·분자에 곱했어요.</p>";
    $("cs1").innerHTML = h1;

    /* ② 분모 정리 */
    $("ct2").textContent = "분모는 제곱의 차";
    var h2 = '<div class="eq-lines">' +
      '<div class="eq-line">(' + denExpr + ")(" + conjExpr + ') <span class="op">=</span> (√' + a + ")² − (√" + b + ")² <span class=\"op\">=</span> " + a + " − " + b + " = " + nstr(d0) + "</div>";
    h2 += '<div class="eq-line big"><span class="op">=</span> ' +
      overHtml((flip ? "−" : "") + (k === 1 ? "" : String(k)) + "(" + conjExpr + ")", d0) +
      (flip ? ' <span class="op">=</span> ' + overHtml("−" + (k === 1 ? "" : String(k)) + "(" + conjExpr + ")", d) : "") + "</div>";
    h2 += "</div>";
    h2 += '<p class="step-note">(√a + √b)(√a − √b) = (√a)² − (√b)² = a − b로 분모의 근호가 사라졌어요.' +
      (flip ? " 분모가 음수라 분자·분모의 부호를 바꿔 분모를 양수로 맞췄습니다." : "") + "</p>";
    $("cs2").innerHTML = h2;

    /* ③ 분자 정리 & 약분 */
    $("ct3").textContent = "분자 정리 & 약분";
    var simA = simplifySqrt(a), simB = simplifySqrt(b);
    var ma = simA.a, na = simA.b, mb = simB.a, nb = simB.b;
    var sgnFlip = flip ? -1 : 1;
    var tA = { c: sgnFlip * k * ma, r: na };
    var tB = { c: sgnFlip * (-s) * k * mb, r: nb };

    var h3 = '<div class="eq-lines">';
    if (ma > 1 || mb > 1) {
      var simpParts = [];
      if (ma > 1) simpParts.push("√" + a + " = " + termHtml(ma, na));
      if (mb > 1) simpParts.push("√" + b + " = " + termHtml(mb, nb));
      h3 += '<div class="eq-line">' + simpParts.join(" · ") + ' <span class="muted">← 제곱수 꺼내기</span></div>';
    }

    var finalTerms, denFinal, resNum = k / (Math.sqrt(a) + s * Math.sqrt(b));
    var finalLine = "";
    if (na === nb) {
      var coeff = tA.c + tB.c;
      var g2 = gcd(Math.abs(coeff), d);
      if (g2 < 1) g2 = 1;
      finalTerms = coeff === 0 ? [] : [{ c: coeff / g2, r: na }];
      denFinal = d / g2;
      finalLine = overHtml(exprHtml([tA, tB], 1), d) +
        (na === 1 ? "" : ' <span class="muted">— 근호 안이 ' + na + "로 같아 합쳐요</span>") +
        ' <span class="op">=</span> <span class="answer">' + exprHtml(finalTerms, denFinal) + "</span>" +
        ' <span class="muted">≈</span> <span class="answer">' + approxText(resNum) + "</span>";
    } else {
      var g3 = gcd(gcd(Math.abs(tA.c), Math.abs(tB.c)), d);
      if (g3 < 1) g3 = 1;
      finalTerms = [{ c: tA.c / g3, r: na }, { c: tB.c / g3, r: nb }];
      denFinal = d / g3;
      var inter = overHtml(exprHtml([tA, tB], 1), d);
      finalLine = (g3 > 1
          ? inter + ' <span class="op">=</span> <span class="answer">' + exprHtml(finalTerms, denFinal) + "</span>"
          : '<span class="answer">' + exprHtml(finalTerms, denFinal) + "</span>") +
        ' <span class="muted">≈</span> <span class="answer">' + approxText(resNum) + "</span>";
    }
    h3 += '<div class="eq-line big">' + finalLine + "</div></div>";
    h3 += '<p class="step-note">분자를 분배해 정리하고, 근호 안이 같으면 합친 뒤 분모와 공통으로 나눌 수 있으면 약분해요.</p>';
    $("cs3").innerHTML = h3;

    var finalHtml = exprHtml(finalTerms, denFinal);
    $("cBadge").className = "v-badge rat";
    $("cBadge").textContent = "분모의 유리화";
    $("cResult").innerHTML = finalHtml;
    $("cApprox").textContent = "근삿값 ≈ " + approxText(resNum);
    $("cNote").innerHTML = "<b>분모의 유리화</b>: 분모가 √a ± √b 꼴이면 켤레 √a ∓ √b를 분모·분자에 곱해 (√a)² − (√b)² = a − b로 만들어요. " +
      "분자는 분배한 뒤 근호 안이 같으면 합치고 약분합니다.";
    $("cNote").hidden = false;
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("분모의 유리화 결과는 " + $("cResult").textContent + "입니다.");
  }

  function updateRat() {
    if (ratType === "mono") updateRatMono();
    else updateRatBin();
  }
  function updateCalc() {
    if (calcMode === "add") updateAdd();
    else updateRat();
  }

  /* 이벤트 연결 — 실험실 3 */
  function initLab3() {
    if (!$("calcMode")) return;
    each($("calcMode").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        sfxPlay("click");
        calcMode = b.getAttribute("data-mode");
        each($("calcMode").querySelectorAll("button"), function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        $("addBox").hidden = calcMode !== "add";
        $("ratBox").hidden = calcMode !== "rat";
        updateCalc();
      });
    });

    renderAddPresets();
    renderRatPresets();
    syncAddInputs();
    syncRatInputs();

    wireInt($("k1"), 1, 9, function (v) { addState.k1 = v; updateAdd(); });
    wireInt($("b1"), 2, 99, function (v) { addState.b1 = v; updateAdd(); });
    wireInt($("k2"), 1, 9, function (v) { addState.k2 = v; updateAdd(); });
    wireInt($("b2"), 2, 99, function (v) { addState.b2 = v; updateAdd(); });
    each($("addOp") && $("addOp").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        sfxPlay("click");
        addState.op = b.getAttribute("data-op");
        syncAddInputs();
        updateAdd();
      });
    });

    each($("ratType") && $("ratType").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        sfxPlay("click");
        ratType = b.getAttribute("data-type");
        each($("ratType").querySelectorAll("button"), function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        if ($("monoInputs")) $("monoInputs").hidden = ratType !== "mono";
        if ($("binInputs")) $("binInputs").hidden = ratType !== "bin";
        renderRatPresets();
        syncRatInputs();
        updateRat();
      });
    });

    wireInt($("cIn"), 1, 30, function (v) { monoState.c = v; updateRat(); });
    wireInt($("aIn"), 1, 9, function (v) { monoState.a = v; updateRat(); });
    wireInt($("bIn"), 2, 50, function (v) { monoState.b = v; updateRat(); });

    wireInt($("kbIn"), 1, 20, function (v) { binState.k = v; updateRat(); });
    wireInt($("abIn"), 2, 30, function (v) { binState.a = v; updateRat(); });
    wireInt($("bbIn"), 2, 30, function (v) { binState.b = v; updateRat(); });
    each($("binSign") && $("binSign").querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () {
        sfxPlay("click");
        binState.s = parseInt(b.getAttribute("data-sign"), 10);
        syncRatInputs();
        updateRat();
      });
    });
  }

  /* ════════════════════════════════════════════════════════
     시작
     ════════════════════════════════════════════════════════ */
  sfxInit();
  each(document.querySelectorAll('input[type="range"], input[type="number"]'), function (el) {
    el.addEventListener("change", function () { sfxPlay("click"); });
  });
  if (canvas) {
    resizeCanvas();
    updateLab1();
    startAnim();
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(function () { drawLab1(); });
    }
  }
  updateLab2();
  initLab3();
  updateCalc();
})();
