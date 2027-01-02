/* 일차함수 기울기·절편 실험기 — 중2 도구 */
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
  var stALabel = document.getElementById("stALabel"), stXLabel = document.getElementById("stXLabel");
  var maskBtn = document.getElementById("maskBtn"), sfxBtn = document.getElementById("sfxBtn");
  var masked = false;

  var PRESETS = [
    { a: 1, b: 2 },
    { a: 2, b: -3 },
    { a: -1, b: 4 },
    { a: 0.5, b: 1 },
    { a: 1, b: 2, a2: 1, b2: -3, cmp: true },
    { a: 2, b: 1, a2: -0.5, b2: 3, cmp: true },
    { a: 0, b: 4 }
  ];

  var a = 1, b = 2, a2 = 1, b2 = -3, compare = false;
  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;

  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r).replace("-", "−");
  }
  function gcd(x, y) { x = Math.abs(x); y = Math.abs(y); while (y) { var t = x % y; x = y; y = t; } return x || 1; }
  /* 유리수 num/den → { text: 기약분수 또는 유한소수, approx: 순환소수의 ≈ 근삿값 } — system-lab의 ratInfo() 방식 */
  function ratInfo(num, den) {
    if (!den) return { text: "—", approx: "" };
    if (den < 0) { num = -num; den = -den; }
    var g = gcd(num, den);
    var n = num / g, d = den / g;
    if (d === 1) return { text: fmt(n), approx: "" };
    var dd = d, twos = 0, fives = 0;
    while (dd % 2 === 0) { dd /= 2; twos++; }
    while (dd % 5 === 0) { dd /= 5; fives++; }
    if (dd === 1) {
      var digits = Math.max(twos, fives);
      var s = (n / d).toFixed(digits);
      if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
      return { text: s.replace("-", "−"), approx: "" };
    }
    return { text: (n + "/" + d).replace("-", "−"), approx: (n / d).toFixed(2).replace("-", "−") };
  }
  /* 한국어 조사 — 숫자(또는 식) 끝소리의 받침 여부: 0·1·3·6·7·8(영·일·삼·육·칠·팔), x(엑스)는 받침 없음 */
  function lastDigit(ch) { return "0123456789".indexOf(ch); }
  function hasBatchimStr(s) {
    var ch = String(s).replace(/\s+$/, "").slice(-1);
    if (ch === "x") return false;
    var d = lastDigit(ch);
    return d === 0 || d === 1 || d === 3 || d === 6 || d === 7 || d === 8;
  }
  function josaStr(s, withB, withoutB) { return hasBatchimStr(s) ? withB : withoutB; }
  /* '로/으로' — ㄹ 받침(1·7·8)은 '로', 그 외 받침(0·3·6)만 '으로' */
  function roJosa(s) {
    var d = lastDigit(String(s).slice(-1));
    return (d === 0 || d === 3 || d === 6) ? "으로" : "로";
  }
  function poly(terms) {
    var s = "";
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (Math.abs(c) < 1e-9) return;
      var neg = c < 0, ac = Math.abs(Math.round(c * 100) / 100);
      var coef = (v !== "" && ac === 1) ? "" : fmt(ac);
      var piece = coef + v;
      if (!s) s = (neg ? "−" : "") + piece;
      else s += (neg ? " − " : " + ") + piece;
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

    /* 슬라이더 눈금(a: 0.1, b: 0.5)을 정수로 바꿔 정확한 유리수로 계산 */
    var A = Math.round(a * 10), B = Math.round(b * 10);
    var A2 = Math.round(a2 * 10), B2 = Math.round(b2 * 10);

    var expr = lineExpr(a, b);
    /* a = 0이면 일차함수가 아니라 상수함수 y = b */
    if (a === 0) {
      linFormula.textContent = expr + " — 상수함수 (a = 0이므로 일차함수가 아님)";
      stALabel.textContent = masked ? "기울기 a" : "기울기 a (상수함수)";
      stXLabel.textContent = masked ? "x절편 (−b/a)" : "x절편 (a = 0)";
    } else {
      linFormula.textContent = expr + "   (기울기 " + fmt(a) + ", y절편 " + fmt(b) + ")";
      stALabel.textContent = "기울기 a";
      stXLabel.textContent = "x절편 (−b/a)";
    }

    stA.textContent = fmt(a);
    /* y절편은 '수' b, 그래프가 y축과 만나는 점은 (0, b) — 둘을 구분해 표기 */
    stB.textContent = fmt(b) + " (점 (0, " + fmt(b) + "))";
    if (a === 0) {
      /* b ≠ 0이면 x축과 나란해 만나지 않음(없음), b = 0이면 그래프가 x축 자체(모든 x) */
      stX.textContent = b === 0 ? "모든 수 (x축)" : "없음";
      stSlope.textContent = b === 0 ? "x축과 일치하는 직선 (y = 0)" : "x가 변해도 y는 " + fmt(b) + roJosa(fmt(b)) + " 일정";
    } else {
      var xr = ratInfo(-B, A);
      stX.textContent = xr.text + (xr.approx ? " ≈ " + xr.approx : "") + " (점 (" + xr.text + ", 0))";
      if (a > 0) stSlope.textContent = "x가 1 커지면 y는 " + fmt(a) + " 증가";
      else stSlope.textContent = "x가 1 커지면 y는 " + fmt(Math.abs(a)) + " 감소";
    }

    if (compare) {
      var t;
      if (A === A2) {
        if (B === B2) {
          var e1 = lineExpr(a, b), e2 = lineExpr(a2, b2);
          t = "두 직선 " + e1 + josaStr(e1, "과", "와") + " " + e2 + josaStr(e2, "은", "는") + " 기울기와 절편이 모두 같아 일치합니다(같은 직선).";
        } else {
          t = "두 직선은 기울기가 " + fmt(a) + roJosa(fmt(a)) + " 같고 절편이 달라 평행합니다 — 아무리 늘여도 만나지 않습니다.";
        }
        if (a === 0) t += " (기울기 0인 상수함수 y = b는 일차함수가 아닙니다.)";
      } else {
        var rx = ratInfo(B2 - B, A - A2);
        var ry = ratInfo(A * (B2 - B) + B * (A - A2), 10 * (A - A2));
        t = "두 직선은 점 (" + rx.text + ", " + ry.text + ")에서 만납니다.";
        var ap = [];
        if (rx.approx) ap.push("x ≈ " + rx.approx);
        if (ry.approx) ap.push("y ≈ " + ry.approx);
        if (ap.length) t += " (" + ap.join(", ") + ")";
        if (A * A2 === -100) {
          t += " 기울기의 곱이 " + fmt(a) + " × " + fmt(a2) + " = −1이라 두 직선은 수직으로 만납니다. (심화)";
        }
        if (a === 0 || a2 === 0) t += " (기울기 0인 직선은 상수함수 y = b로, 일차함수가 아닙니다.)";
      }
      compareNote.hidden = false;
      compareNote.textContent = t;
    } else {
      compareNote.hidden = true;
    }
    var ariaFull = a === 0
      ? "상수함수 " + expr + "의 그래프가 그려진 좌표평면. x축과 나란한 직선입니다."
      : "일차함수 " + expr + "의 그래프가 그려진 좌표평면";
    if (compare) ariaFull += ". 비교 직선 " + lineExpr(a2, b2) + "도 함께 그려져 있습니다.";
    if (window.ToolMask) ToolMask.aria(canvas, ariaFull); else canvas.setAttribute("aria-label", ariaFull);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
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
      /* x절편 점·라벨 자리에 겹치는 눈금 숫자는 건너뜀 */
      if (a !== 0 && Math.abs(tx - X(-b / a)) < 20) continue;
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

  function txt(text, x, y, color, align, font) {
    ctx.font = font || '800 11.5px "Noto Sans KR",system-ui,sans-serif';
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

    var FONT = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
    /* 절편 라벨 자리를 먼저 정해 두고(삼각형 라벨과 겹침 회피), 그대로 그린다 */
    var yInt = [X(0), Y(b)];
    var yVis = yInt[1] >= 4 && yInt[1] <= H - 4;
    var ylY = yInt[1] < 24 ? yInt[1] + 17 : yInt[1] - 14;
    var ylab = "(0, " + fmt(b) + ")";
    var yLabEnd = yInt[0] - 9;
    var taken = [];
    if (yVis) {
      ctx.font = FONT;
      var yw = ctx.measureText(ylab).width;
      taken.push({ x1: yLabEnd - yw - 3, x2: yLabEnd + 3, y1: ylY - 9, y2: ylY + 9 });
    }
    var xInfo = null;
    if (a !== 0) {
      var xint = -b / a, xPix = X(xint);
      if (xPix >= 8 && xPix <= W - 8 && Math.abs(xint) <= xHalf) {
        var xr = ratInfo(-Math.round(b * 10), Math.round(a * 10));
        var xlab = "(" + xr.text + ", 0)";
        ctx.font = FONT;
        var xw = ctx.measureText(xlab).width;
        var xly = a > 0 ? Y(0) + 18 : Y(0) - 16;
        var xl, xa;
        if (xint < 0) { xl = xPix - 8; xa = "right"; } else { xl = xPix + 8; xa = "left"; }
        if (xa === "left" && xl + xw > W - 6) { xl = xPix - 8; xa = "right"; }
        if (xa === "right" && xl - xw < 6) { xl = xPix + 8; xa = "left"; }
        var ax1 = xa === "left" ? xl : xl - xw, ax2 = xa === "left" ? xl + xw : xl;
        /* 라벨 블록의 세로 범위 (a>0이면 ≈ 근삿값이 아래, a<0이면 위) */
        var xry1 = a > 0 ? xly - 9 : xly - (xr.approx ? 20 : 9);
        var xry2 = a > 0 ? xly + (xr.approx ? 20 : 9) : xly + 9;
        taken.push({ x1: ax1 - 4, x2: ax2 + 4, y1: xry1 - 2, y2: xry2 + 2 });
        xInfo = { xPix: xPix, xr: xr, xlab: xlab, xl: xl, xa: xa, xly: xly };
      }
    }
    function hitsTaken(c1, c2, y) {
      for (var i = 0; i < taken.length; i++) {
        var rc = taken[i];
        if (!(c2 < rc.x1 || c1 > rc.x2 || y + 9 < rc.y1 || y - 9 > rc.y2)) return true;
      }
      return false;
    }

    /* 기울기 삼각형 (x가 1만큼 늘 때) */
    if (a !== 0) {
      var ax = Math.abs(b) <= 6.5 ? 0 : -b / a;
      if (!isFinite(ax)) ax = 0;
      ax = Math.max(-xHalf + 0.6, Math.min(xHalf - 1.6, ax));
      var y0 = a * ax + b, y1 = a * (ax + 1) + b;
      if (Math.abs(y0) > 8.6 || Math.abs(y1) > 8.6) {
        var axTry = Math.max(-xHalf + 0.6, Math.min(xHalf - 1.6, Math.round(-b / a)));
        var yt0 = a * axTry + b, yt1 = a * (axTry + 1) + b;
        if (Math.abs(yt0) <= 10.5 && Math.abs(yt1) <= 10.5) {
          ax = axTry; y0 = yt0; y1 = yt1;
        } else {
          ax = Math.max(-xHalf + 0.6, Math.min(xHalf - 1.6, 0));
          y0 = a * ax + b; y1 = a * (ax + 1) + b;
        }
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
          ctx.font = FONT;
          var dxLab = "Δx = 1", dyLab = "Δy = " + fmt(a);
          var dxW = ctx.measureText(dxLab).width, dyW = ctx.measureText(dyLab).width;
          var dyY = (pB[1] + pC[1]) / 2;
          if (a < 0) {
            /* a < 0이면 삼각형이 밑변 아래로 그려지므로 Δx 라벨은 위쪽(pB[1] - 12)에 두고,
               y절편·x절편 라벨과 겹치지 않는 가로 자리를 골라 배치 */
            var dY = pB[1] - 12;
            var rowRight = -Infinity;
            for (var ri = 0; ri < taken.length; ri++) {
              var rr = taken[ri];
              if (!(dY + 9 < rr.y1 || dY - 9 > rr.y2)) rowRight = Math.max(rowRight, rr.x2);
            }
            var cands = [{ x: Math.max(rowRight + 8, pA[0] + 10), a: "left" }];
            cands.push({ x: pA[0] + 10, a: "left" });
            cands.push({ x: pB[0] + 6, a: "left" });
            cands.push({ x: pA[0] - 4, a: "right" });
            cands.push({ x: (pA[0] + pB[0]) / 2, a: "center" });
            var pick = null;
            for (var ci = 0; ci < cands.length; ci++) {
              var cd = cands[ci];
              var c1 = cd.a === "left" ? cd.x : cd.a === "center" ? cd.x - dxW / 2 : cd.x - dxW;
              var c2 = c1 + dxW;
              if (c1 < 4 || c2 > W - 4) continue;
              if (hitsTaken(c1, c2, dY)) continue;
              pick = { x: cd.x, a: cd.a, c1: c1, c2: c2 };
              break;
            }
            if (!pick) {
              var fx = Math.max(6, Math.min(W - 6 - dxW, pA[0] + 6));
              pick = { x: fx, a: "left", c1: fx, c2: fx + dxW };
            }
            txt(dxLab, pick.x, dY, "#a4610a", pick.a);
          } else {
            var dXc = (pA[0] + pB[0]) / 2, dXy = pB[1] + 14;
            txt(dxLab, dXc, dXy, "#a4610a", "center");
          }
          /* Δy 라벨: 절편 라벨과 겹치면 왼쪽에 */
          var dxR = pB[0] + 7, dxAl = "left";
          if (hitsTaken(dxR, dxR + dyW, dyY)) { dxR = pB[0] - 6; dxAl = "right"; }
          txt(dyLab, dxR, dyY, "#a4610a", dxAl);
        }
        ctx.restore();
      }
    }

    /* y절편 (그래프가 y축과 만나는 점) */
    if (yVis) {
      ctx.beginPath(); ctx.arc(yInt[0], yInt[1], 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f59f00"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      txt(ylab, yLabEnd, ylY, "#a4610a", "right");
    }
    /* x절편 (그래프가 x축과 만나는 점 — 기약분수로 정확히) */
    if (xInfo) {
      ctx.beginPath(); ctx.arc(xInfo.xPix, Y(0), 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0b8a7a"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      txt(xInfo.xlab, xInfo.xl, xInfo.xly, "#0b6b60", xInfo.xa);
      if (xInfo.xr.approx) {
        txt("≈ " + xInfo.xr.approx, xInfo.xl, xInfo.xly + (a > 0 ? 13 : -13), "#0b6b60", xInfo.xa, '800 10.5px "Noto Sans KR",system-ui,sans-serif');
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
    SFX.click();
    update();
  });
  [aRange, bRange, a2Range, b2Range].forEach(function (r) {
    r.addEventListener("change", function () { SFX.tick(); });
  });

  linPreset.addEventListener("change", function () {
    var p = PRESETS[parseInt(linPreset.value, 10)] || PRESETS[0];
    a = p.a; b = p.b;
    compare = !!p.cmp;
    if (p.cmp) { a2 = p.a2; b2 = p.b2; }
    compareToggle.setAttribute("aria-pressed", compare ? "true" : "false");
    compareToggle.textContent = compare ? "비교 직선 숨기기" : "비교 직선 보기 (파랑)";
    compareControls.hidden = !compare;
    SFX.click();
    update();
  });

  /* 가리기·효과음 토글 */
  maskBtn.addEventListener("click", function () {
    masked = !masked;
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 식·그래프·절편 보이기" : "🙈 식·그래프·절편 가리기";
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    if (!masked) SFX.reveal(); else SFX.click();
    update();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();
})();
