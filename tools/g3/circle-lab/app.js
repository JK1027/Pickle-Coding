/* 원의 성질 · 원주각 실험기 — 중3 6단원 도구
   실험실 1: 원주각과 중심각 · 반원의 원주각
   실험실 2: 현의 수직이등분선 · 두 현의 중심거리
   실험실 3: 원 밖의 점에서 그은 두 접선의 길이
   실험실 4: 원에 내접하는 사각형 · 접현각 */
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

  var D2R = Math.PI / 180, R2D = 180 / Math.PI;

  function $(id) { return document.getElementById(id); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function normDeg(d) { d = d % 360; return d < 0 ? d + 360 : d; }
  function ccwSpan(from, to) { var d = (to - from) % 360; return d < 0 ? d + 360 : d; }
  function round1(n) { return Math.round(n * 10) / 10; }
  function fmtNum(n) {
    var v = Math.round(n * 10) / 10;
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return v.toFixed(1);
  }
  function fmtDeg(n) { return fmtNum(n) + "°"; }
  function fmtCm1(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  function ptOnCircle(cx, cy, R, deg) {
    var t = deg * D2R;
    return { x: cx + R * Math.cos(t), y: cy - R * Math.sin(t) };
  }
  function pointerAngle(cx, cy, px, py) {
    return normDeg(Math.atan2(-(py - cy), px - cx) * R2D);
  }
  function canvasPos(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /* ══════════════════════════════════════════════════════
     캔버스 그리기 도우미
     ══════════════════════════════════════════════════════ */
  function paintBg(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fcfdff");
    g.addColorStop(1, "#f5fafc");
    ctx.save();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    /* 은은한 점 격자 */
    ctx.fillStyle = "rgba(122,92,240,0.11)";
    for (var y = 18; y < H; y += 26) {
      for (var x = 18; x < W; x += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function haloText(ctx, text, x, y, o) {
    o = o || {};
    var size = o.size || 13;
    var weight = o.weight || 800;
    var align = o.align || "center";
    ctx.save();
    ctx.font = weight + " " + size + 'px "Noto Sans KR","Apple SD Gothic Neo",system-ui,sans-serif';
    var tw = ctx.measureText(text).width;
    if (o.W) {
      if (align === "center") x = clamp(x, tw / 2 + 3, o.W - tw / 2 - 3);
      else if (align === "left") x = clamp(x, 3, Math.max(3, o.W - tw - 3));
      else x = clamp(x, tw + 3, o.W - 3);
      y = clamp(y, size / 2 + 2, o.H - size / 2 - 2);
    }
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(3.4, size * 0.34);
    ctx.strokeStyle = o.halo || "rgba(255,255,255,0.95)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = o.color || "#1e293b";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dot(ctx, x, y, color, o) {
    o = o || {};
    var r = o.r || 7.5;
    ctx.save();
    if (o.draggable) {
      ctx.beginPath();
      ctx.arc(x, y, r + 5.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    if (o.lw !== 0) {
      ctx.lineWidth = o.lw || 3;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    if (o.center) {
      ctx.beginPath();
      ctx.arc(x, y, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2, color, lw, dash) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function circleStroke(ctx, x, y, r, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /* 수학 각도(반시계) th1 → th2 (th2 > th1) 원호 */
  function arcMath(ctx, cx, cy, r, th1, th2, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -th1 * D2R, -th2 * D2R, true);
    ctx.stroke();
    ctx.restore();
  }

  /* 꼭짓점(vx,vy)에서 두 점 p1, p2를 향하는 작은 각 호( < 180° ) */
  function angleArc(ctx, vx, vy, p1x, p1y, p2x, p2y, radius, color, lw) {
    var a1 = Math.atan2(p1y - vy, p1x - vx);
    var a2 = Math.atan2(p2y - vy, p2x - vx);
    var diff = a2 - a1;
    while (diff <= -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(vx, vy, radius, a1, a2, diff < 0);
    ctx.stroke();
    ctx.restore();
    var mid = a1 + diff / 2;
    return {
      deg: Math.abs(diff) * R2D,
      ux: Math.cos(mid),
      uy: Math.sin(mid),
      midDeg: mid * R2D
    };
  }

  function rightAngle(ctx, vx, vy, p1x, p1y, p2x, p2y, size, color) {
    var u1x = p1x - vx, u1y = p1y - vy, l1 = Math.hypot(u1x, u1y) || 1;
    var u2x = p2x - vx, u2y = p2y - vy, l2 = Math.hypot(u2x, u2y) || 1;
    u1x /= l1; u1y /= l1; u2x /= l2; u2y /= l2;
    var s = size || 13;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(vx + u1x * s, vy + u1y * s);
    ctx.lineTo(vx + (u1x + u2x) * s, vy + (u1y + u2y) * s);
    ctx.lineTo(vx + u2x * s, vy + u2y * s);
    ctx.stroke();
    ctx.restore();
  }

  function tickMark(ctx, x1, y1, x2, y2, count, color, size) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    if (L < 8) return;
    var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, s = size || 5.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (var i = 0; i < count; i++) {
      var off = (i - (count - 1) / 2) * 5.2;
      ctx.beginPath();
      ctx.moveTo(mx + ux * off + nx * s, my + uy * off + ny * s);
      ctx.lineTo(mx + ux * off - nx * s, my + uy * off - ny * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 선분 바깥쪽에 길이 라벨 */
  function segLabel(ctx, ax, ay, bx, by, text, color, size, W, H, preferRight) {
    var mx = (ax + bx) / 2, my = (ay + by) / 2;
    var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L;
    var px = uy, py = -ux;
    if (preferRight && px < 0) { px = -px; py = -py; }
    var align = "center", ox = 0, oy = 0;
    if (px > 0.25) { align = "left"; ox = 9; }
    else if (px < -0.25) { align = "right"; ox = -9; }
    else { oy = (py >= 0 ? 1 : -1) * 12; }
    haloText(ctx, text, mx + px * 11 + ox, my + py * 11 + oy, {
      color: color, size: size, weight: 800, align: align, W: W, H: H
    });
  }

  /* ══════════════════════════════════════════════════════
     수업용 가리기 (전체 공유 상태)
     ══════════════════════════════════════════════════════ */
  var masked = false;
  var MASK_LABEL = {
    "l1MaskBtn": "🙈 각도·관계식 가리기",
    "l2MaskBtn": "🙈 길이·관계식 가리기",
    "l3MaskBtn": "🙈 길이·관계식 가리기",
    "l4MaskBtn": "🙈 각도·관계식 가리기"
  };
  function syncMask() {
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    Object.keys(MASK_LABEL).forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.setAttribute("aria-pressed", masked ? "true" : "false");
      b.textContent = masked ? "🙈 가리기 켜짐 — 눌러서 보이기" : MASK_LABEL[id];
    });
  }
  var l1MaskBtn, l2MaskBtn, l3MaskBtn, l4MaskBtn;
  function toggleMask() {
    masked = !masked;
    sfxPlay("reveal");
    syncMask();
    updateL1(); updateL2(); updateL3(); updateL4();
    if (window.ToolMask) ToolMask.sync();
  }

  /* ══════════════════════════════════════════════════════
     실험실 1 — 원주각과 중심각 · 반원의 원주각
     ══════════════════════════════════════════════════════ */
  var l1Canvas = $("l1Canvas"), l1Ctx = l1Canvas.getContext("2d");
  var l1W = 0, l1H = 0, l1DPR = 1;
  var L1_DEF = { a: 210, b: 330, p: 75, q: 140 };
  var l1 = { a: 210, b: 330, p: 75, q: 140 };
  var l1Drag = null;
  var l1SemiAtStart = false;
  var L1_MARGIN = 6;

  function l1Geom() {
    var R = Math.min(l1W * 0.36, l1H * 0.36);
    return { cx: l1W / 2, cy: l1H / 2, R: R };
  }
  function l1Vals() {
    var dAB = ccwSpan(l1.a, l1.b);
    var other = 360 - dAB;
    var aob = round1(dAB);
    function inArcAB(x) {
      var dx = ccwSpan(l1.a, x);
      return dx > 0.05 && dx < dAB - 0.05;
    }
    var pIn = inArcAB(l1.p), qIn = inArcAB(l1.q);
    var inscrP = round1((pIn ? other : dAB) / 2);
    var inscrQ = round1((qIn ? other : dAB) / 2);
    return {
      dAB: dAB, other: other, aob: aob,
      inscrP: inscrP, inscrQ: inscrQ, pIn: pIn, qIn: qIn,
      isSemi: Math.abs(dAB - 180) < 0.4
    };
  }
  function l1PtPos(g) {
    return {
      A: ptOnCircle(g.cx, g.cy, g.R, l1.a),
      B: ptOnCircle(g.cx, g.cy, g.R, l1.b),
      P: ptOnCircle(g.cx, g.cy, g.R, l1.p),
      Q: ptOnCircle(g.cx, g.cy, g.R, l1.q)
    };
  }
  function l1ClampPQ() {
    /* 반대 호 허용: P·Q는 원 위 어디든 가능하되, A·B와 너무 가깝지 않게만 유지 */
    ["p", "q"].forEach(function (k) {
      var sepA = Math.min(ccwSpan(l1.a, l1[k]), ccwSpan(l1[k], l1.a));
      if (sepA < L1_MARGIN) l1[k] = normDeg(l1.a + L1_MARGIN);
      var sepB = Math.min(ccwSpan(l1.b, l1[k]), ccwSpan(l1[k], l1.b));
      if (sepB < L1_MARGIN) l1[k] = normDeg(l1.b + L1_MARGIN);
    });
  }
  function l1NudgeFromEndpoints(ang, cur) {
    var sepA = Math.min(ccwSpan(l1.a, ang), ccwSpan(ang, l1.a));
    if (sepA < L1_MARGIN) {
      var dirA = ccwSpan(l1.a, ang) <= 180 ? 1 : -1;
      ang = normDeg(l1.a + dirA * L1_MARGIN);
    }
    var sepB = Math.min(ccwSpan(l1.b, ang), ccwSpan(ang, l1.b));
    if (sepB < L1_MARGIN) {
      var dirB = ccwSpan(l1.b, ang) <= 180 ? 1 : -1;
      ang = normDeg(l1.b + dirB * L1_MARGIN);
    }
    return ang;
  }
  function l1Hit(px, py) {
    var g = l1Geom(), pos = l1PtPos(g), best = null, bd = 28;
    ["A", "B", "P", "Q"].forEach(function (k) {
      var d = Math.hypot(pos[k].x - px, pos[k].y - py);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function l1ApplyDrag(key, px, py) {
    var g = l1Geom();
    var ang = pointerAngle(g.cx, g.cy, px, py);
    if (!g.R) return;
    if (key === "A") {
      var d = ccwSpan(ang, l1.b);
      if (d < 30) ang = normDeg(l1.b - 30);
      else if (d > 300) ang = normDeg(l1.b - 300);
      l1.a = ang;
      l1ClampPQ();
    } else if (key === "B") {
      var d2 = ccwSpan(l1.a, ang);
      if (d2 < 30) ang = normDeg(l1.a + 30);
      else if (d2 > 300) ang = normDeg(l1.a + 300);
      l1.b = ang;
      l1ClampPQ();
    } else {
      var nAng = l1NudgeFromEndpoints(ang, key);
      l1[key === "P" ? "p" : "q"] = nAng;
    }
  }

  function drawL1() {
    if (!l1W || !l1H) return;
    var ctx = l1Ctx, W = l1W, H = l1H;
    var g = l1Geom(), cx = g.cx, cy = g.cy, R = g.R;
    var fs = clamp(Math.min(W, H) / 34, 10.5, 14);
    var v = l1Vals();
    var pos = l1PtPos(g);
    paintBg(ctx, W, H);

    /* 원 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.restore();
    circleStroke(ctx, cx, cy, R, "#a9bdd2", 2.2);

    /* 강조 호 AB (A→B 반시계) · P/Q가 호 AB 위로 오면 나머지 호도 강조 */
    if (v.pIn || v.qIn) arcMath(ctx, cx, cy, R, l1.b, l1.b + v.other, "rgba(14,159,142,.55)", 4.5);
    arcMath(ctx, cx, cy, R, l1.a, l1.a + v.dAB, "#f59f00", 6.5);

    /* 중심각의 두 반지름 */
    line(ctx, cx, cy, pos.A.x, pos.A.y, "#f0a020", 2.2);
    line(ctx, cx, cy, pos.B.x, pos.B.y, "#f0a020", 2.2);

    /* 점 Q(보라) · 점 P(청록) 의 현 */
    line(ctx, pos.Q.x, pos.Q.y, pos.A.x, pos.A.y, "#8a70f5", 2.0);
    line(ctx, pos.Q.x, pos.Q.y, pos.B.x, pos.B.y, "#8a70f5", 2.0);
    line(ctx, pos.P.x, pos.P.y, pos.A.x, pos.A.y, "#0e9f8e", 2.4);
    line(ctx, pos.P.x, pos.P.y, pos.B.x, pos.B.y, "#0e9f8e", 2.4);

    var arcR = Math.max(22, R * 0.2);
    if (!masked) {
      /* 중심각 호 + 라벨 */
      arcMath(ctx, cx, cy, arcR, l1.a, l1.a + v.dAB, "#e07b0c", 2.6);
      var midA = l1.a + v.dAB / 2;
      var alx = cx + Math.cos(midA * D2R) * (arcR + 26);
      var aly = cy - Math.sin(midA * D2R) * (arcR + 26);
      haloText(ctx, "∠AOB = " + fmtDeg(v.aob) + (v.dAB > 180 ? " (반사각)" : ""), alx, aly, { color: "#9a5508", size: fs, W: W, H: H });

      /* 원주각 호 + 라벨 (P, Q — 각 점이 있는 호의 반대쪽 호로 계산) */
      var rAng = Math.max(18, R * 0.165);
      var resP = angleArc(ctx, pos.P.x, pos.P.y, pos.A.x, pos.A.y, pos.B.x, pos.B.y, rAng, "#0e9f8e", 2.6);
      haloText(ctx, "∠APB = " + fmtDeg(v.inscrP), pos.P.x + resP.ux * (rAng + 19), pos.P.y + resP.uy * (rAng + 19),
        { color: "#0b6f63", size: fs, W: W, H: H });
      var resQ = angleArc(ctx, pos.Q.x, pos.Q.y, pos.A.x, pos.A.y, pos.B.x, pos.B.y, rAng, "#6d4de0", 2.6);
      haloText(ctx, "∠AQB = " + fmtDeg(v.inscrQ), pos.Q.x + resQ.ux * (rAng + 19), pos.Q.y + resQ.uy * (rAng + 19),
        { color: "#4a31c0", size: fs, W: W, H: H });

      /* 90° 직각 표시 */
      var sq = clamp(R * 0.075, 10, 15);
      if (Math.abs(resP.deg - 90) < 0.7) rightAngle(ctx, pos.P.x, pos.P.y, pos.A.x, pos.A.y, pos.B.x, pos.B.y, sq, "#0b7a6f");
      if (Math.abs(resQ.deg - 90) < 0.7) rightAngle(ctx, pos.Q.x, pos.Q.y, pos.A.x, pos.A.y, pos.B.x, pos.B.y, sq, "#4a31c0");
    }

    /* 중심 O */
    dot(ctx, cx, cy, "#51657a", { r: 4.6, center: true, lw: 0 });
    haloText(ctx, "O", cx + 11, cy + 13, { color: "#3b4d5e", size: fs * 0.95, align: "left", W: W, H: H });

    /* 점 A, B, P, Q */
    var ld = R > 140 ? 20 : 17;
    function outer(name, p, color) {
      var ux = (p.x - cx) / R, uy = (p.y - cy) / R;
      haloText(ctx, name, p.x + ux * ld, p.y + uy * ld, { color: color, size: fs + 2.5, weight: 900, W: W, H: H });
    }
    dot(ctx, pos.Q.x, pos.Q.y, "#6d4de0", { draggable: true });
    dot(ctx, pos.P.x, pos.P.y, "#0e9f8e", { draggable: true });
    dot(ctx, pos.A.x, pos.A.y, "#d97706", { draggable: true });
    dot(ctx, pos.B.x, pos.B.y, "#d97706", { draggable: true });
    outer("Q", pos.Q, "#4a31c0");
    outer("P", pos.P, "#0b6f63");
    outer("A", pos.A, "#a45a05");
    outer("B", pos.B, "#a45a05");
  }

  function updateL1() {
    var v = l1Vals();
    $("l1AOB").textContent = fmtDeg(v.aob);
    $("l1APB").textContent = fmtDeg(v.inscrP);
    $("l1AQB").textContent = fmtDeg(v.inscrQ);
    var rel;
    if (v.pIn === v.qIn) {
      rel = v.pIn ? "∠APB = ∠AQB<br>= ½(360°−∠AOB)" : "∠APB = ∠AQB<br>= ½∠AOB";
      if (v.isSemi) rel = "∠APB = ∠AQB<br>둘 다 90° (직각!)";
    } else {
      rel = "∠APB + ∠AQB<br>= 180°" + (v.isSemi ? "<br>(둘 다 90°)" : "");
    }
    $("l1Rel").innerHTML = rel;
    var semiBtn = $("l1SemiBtn");
    semiBtn.setAttribute("aria-pressed", v.isSemi ? "true" : "false");
    semiBtn.textContent = v.isSemi ? "⭕ 반원 완성 — A·B가 지름의 양 끝!" : "⭕ A·B를 지름의 양 끝으로";
    $("l1Pill").textContent = masked ? "🙈 각도 가리기 중" : ("∠AOB = " + fmtDeg(v.aob));
    function angPart(name, inArc, ang) {
      return name + " = ½ × " + (inArc ? "(360° − ∠AOB)" : "∠AOB") + " = ½ × <span class=\"answer\">" +
        fmtDeg(inArc ? v.other : v.aob) + "</span> = <span class=\"answer\">" + fmtDeg(ang) + "</span>";
    }
    var f = angPart("∠APB", v.pIn, v.inscrP) + " · " + angPart("∠AQB", v.qIn, v.inscrQ);
    if (v.pIn !== v.qIn) {
      f += " · P와 Q가 서로 반대쪽 호에 있어 두 원주각의 합은 <span class=\"answer\">180°</span>!";
    } else if (v.pIn && v.qIn) {
      f += " · 점 P·Q가 호 AB 위에 있어 반대쪽 호(360° − ∠AOB)에 대한 원주각이에요.";
    } else {
      f += " · 점 P·Q를 반대쪽 호 위 어디로 옮겨도 각도는 <span class=\"answer\">" + fmtDeg(v.inscrP) + "</span> 그대로!";
    }
    if (v.isSemi) f += " · A·B가 지름의 양 끝이면 중심각 <span class=\"answer\">180°</span> → 원주각은 <span class=\"answer\">90°</span>(직각)!";
    $("l1Formula").innerHTML = f;
    var cLabel = masked ? "원주각과 중심각 실험 그림 (가려짐)"
      : "원주각과 중심각 실험 그림: 중심각 " + fmtDeg(v.aob) + ", ∠APB " + fmtDeg(v.inscrP) + (v.pIn ? "(호 AB 위)" : "(반대쪽 호)") + ", ∠AQB " + fmtDeg(v.inscrQ) + (v.qIn ? "(호 AB 위)" : "(반대쪽 호)");
    if (window.ToolMask) ToolMask.aria(l1Canvas, cLabel);
    else l1Canvas.setAttribute("aria-label", cLabel);
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("중심각 " + fmtDeg(v.aob) + ", ∠APB " + fmtDeg(v.inscrP) + ", ∠AQB " + fmtDeg(v.inscrQ) + "입니다.");
    drawL1();
  }

  function resizeL1() {
    var box = l1Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(clamp(cssW * 0.68, 290, 460));
    if (cssW === l1W && cssH === l1H) return;
    l1W = cssW; l1H = cssH;
    l1DPR = Math.min(window.devicePixelRatio || 1, 2);
    l1Canvas.width = Math.round(cssW * l1DPR);
    l1Canvas.height = Math.round(cssH * l1DPR);
    l1Canvas.style.height = cssH + "px";
    l1Ctx.setTransform(l1DPR, 0, 0, l1DPR, 0, 0);
    drawL1();
  }

  l1Canvas.addEventListener("pointerdown", function (e) {
    var pos = canvasPos(l1Canvas, e);
    var k = l1Hit(pos.x, pos.y);
    if (!k) return;
    l1Drag = k;
    l1SemiAtStart = l1Vals().isSemi;
    e.preventDefault();
    try { l1Canvas.setPointerCapture(e.pointerId); } catch (err) {}
    l1Canvas.style.cursor = "grabbing";
  });
  l1Canvas.addEventListener("pointermove", function (e) {
    var pos = canvasPos(l1Canvas, e);
    if (!l1Drag) {
      l1Canvas.style.cursor = l1Hit(pos.x, pos.y) ? "grab" : "default";
      return;
    }
    e.preventDefault();
    l1ApplyDrag(l1Drag, pos.x, pos.y);
    updateL1();
  });
  function l1DragEnd(e) {
    if (!l1Drag) return;
    l1Drag = null;
    l1Canvas.style.cursor = "default";
    if (l1Vals().isSemi && !l1SemiAtStart) sfxPlay("chime");
    if (e && e.pointerId != null) {
      try { l1Canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  l1Canvas.addEventListener("pointerup", l1DragEnd);
  l1Canvas.addEventListener("pointercancel", l1DragEnd);
  l1Canvas.addEventListener("pointerleave", function () { if (!l1Drag) l1Canvas.style.cursor = "default"; });

  $("l1SemiBtn").addEventListener("click", function () {
    var v = l1Vals();
    if (v.isSemi) l1.b = normDeg(l1.a + 120);
    else l1.b = normDeg(l1.a + 180);
    sfxPlay(l1Vals().isSemi ? "chime" : "click");
    l1ClampPQ();
    updateL1();
  });
  $("l1ResetBtn").addEventListener("click", function () {
    l1.a = L1_DEF.a; l1.b = L1_DEF.b; l1.p = L1_DEF.p; l1.q = L1_DEF.q;
    sfxPlay("click");
    updateL1();
  });

  /* ══════════════════════════════════════════════════════
     실험실 2 — 현의 수직이등분선 · 두 현의 중심거리
     ══════════════════════════════════════════════════════ */
  var l2Canvas = $("l2Canvas"), l2Ctx = l2Canvas.getContext("2d");
  var l2W = 0, l2H = 0, l2DPR = 1;
  var L2_R = 5; /* cm */
  var L2_DEF = { a: 216.87, b: 323.13, c: 53.13, d: 126.87, m: 270 };
  var l2 = { a: 216.87, b: 323.13, c: 53.13, d: 126.87, m: 270 };
  var l2Drag = null;
  var L2_MIN_SEP = 20;
  var l2DRange = $("l2DRange");

  function l2Geom() {
    var R = Math.min(l2W * 0.33, l2H * 0.36);
    return { cx: l2W / 2, cy: l2H / 2, R: Math.max(1, R) };
  }
  function chordGeom(cx, cy, R, ang1, ang2) {
    var p1 = ptOnCircle(cx, cy, R, ang1), p2 = ptOnCircle(cx, cy, R, ang2);
    var mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
    return {
      p1: p1, p2: p2, mid: { x: mx, y: my },
      halfPx: Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2,
      distPx: Math.hypot(mx - cx, my - cy)
    };
  }
  function l2Values() {
    var g = l2Geom();
    var ch1 = chordGeom(g.cx, g.cy, g.R, l2.a, l2.b);
    var ch2 = chordGeom(g.cx, g.cy, g.R, l2.c, l2.d);
    return {
      g: g, ch1: ch1, ch2: ch2,
      OM: ch1.distPx * L2_R / g.R,
      ON: ch2.distPx * L2_R / g.R,
      AM: ch1.halfPx * L2_R / g.R,
      CN: ch2.halfPx * L2_R / g.R
    };
  }
  function clampAwayFrom(ang, other, minSep) {
    var sep = ccwSpan(other, ang);
    if (sep < minSep) return normDeg(other + minSep);
    if (sep > 360 - minSep) return normDeg(other - minSep);
    return ang;
  }
  function l2UpdateMidDir() {
    var g = l2Geom();
    var pA = ptOnCircle(g.cx, g.cy, g.R, l2.a), pB = ptOnCircle(g.cx, g.cy, g.R, l2.b);
    var mx = (pA.x + pB.x) / 2 - g.cx, my = (pA.y + pB.y) / 2 - g.cy;
    if (Math.hypot(mx, my) > g.R * 0.03) l2.m = normDeg(Math.atan2(-my, mx) * R2D);
  }
  function l2Hit(px, py) {
    var g = l2Geom(), best = null, bd = 28;
    ["a", "b", "c", "d"].forEach(function (k) {
      var p = ptOnCircle(g.cx, g.cy, g.R, l2[k]);
      var d = Math.hypot(p.x - px, p.y - py);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function l2ApplyDrag(key, px, py) {
    var g = l2Geom();
    if (!g.R) return;
    var ang = pointerAngle(g.cx, g.cy, px, py);
    if (key === "a") { l2.a = clampAwayFrom(ang, l2.b, L2_MIN_SEP); l2UpdateMidDir(); }
    else if (key === "b") { l2.b = clampAwayFrom(ang, l2.a, L2_MIN_SEP); l2UpdateMidDir(); }
    else if (key === "c") { l2.c = clampAwayFrom(ang, l2.d, L2_MIN_SEP); }
    else if (key === "d") { l2.d = clampAwayFrom(ang, l2.c, L2_MIN_SEP); }
  }

  function drawL2() {
    if (!l2W || !l2H) return;
    var ctx = l2Ctx, W = l2W, H = l2H;
    var val = l2Values(), g = val.g, cx = g.cx, cy = g.cy, R = g.R;
    var ch1 = val.ch1, ch2 = val.ch2;
    var fs = clamp(Math.min(W, H) / 34, 10.5, 13.5);
    paintBg(ctx, W, H);

    /* 원 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.restore();
    circleStroke(ctx, cx, cy, R, "#a9bdd2", 2.2);

    /* 두 현 */
    line(ctx, ch1.p1.x, ch1.p1.y, ch1.p2.x, ch1.p2.y, "#0e9f8e", 3);
    line(ctx, ch2.p1.x, ch2.p1.y, ch2.p2.x, ch2.p2.y, "#7a5cf0", 3);

    /* 중심거리 OM, ON */
    var m1 = ch1.mid, m2 = ch2.mid;
    if (ch1.distPx > 2) line(ctx, cx, cy, m1.x, m1.y, "#0b7a6f", 2.4);
    if (ch2.distPx > 2) line(ctx, cx, cy, m2.x, m2.y, "#5b3fd0", 2.4);

    if (!masked) {
      var sq = clamp(R * 0.085, 9, 14);
      if (ch1.distPx > 6) rightAngle(ctx, m1.x, m1.y, cx, cy, ch1.p1.x, ch1.p1.y, sq, "#0b7a6f");
      if (ch2.distPx > 6) rightAngle(ctx, m2.x, m2.y, cx, cy, ch2.p1.x, ch2.p1.y, sq, "#5b3fd0");

      tickMark(ctx, ch1.p1.x, ch1.p1.y, m1.x, m1.y, 1, "#0b7a6f", 5.5);
      tickMark(ctx, m1.x, m1.y, ch1.p2.x, ch1.p2.y, 1, "#0b7a6f", 5.5);
      tickMark(ctx, ch2.p1.x, ch2.p1.y, m2.x, m2.y, 2, "#5b3fd0", 5.5);
      tickMark(ctx, m2.x, m2.y, ch2.p2.x, ch2.p2.y, 2, "#5b3fd0", 5.5);

      var OMd = round1(val.OM), ONd = round1(val.ON);
      if (ch1.distPx > 14) segLabel(ctx, cx, cy, m1.x, m1.y, "OM = " + OMd.toFixed(1), "#0b6f63", fs, W, H, true);
      if (ch2.distPx > 14) segLabel(ctx, cx, cy, m2.x, m2.y, "ON = " + ONd.toFixed(1), "#4a31c0", fs, W, H, true);
    }

    /* 점 A, B, C, D, M, N, O */
    var ld = R > 140 ? 19 : 16;
    function outer(px, py, name, color) {
      var ux = (px - cx) / R, uy = (py - cy) / R;
      haloText(ctx, name, px + ux * ld, py + uy * ld, { color: color, size: fs + 2.5, weight: 900, W: W, H: H });
    }
    function midLabel(m, distPx, name, color) {
      if (distPx > 5) {
        var ux = (m.x - cx) / distPx, uy = (m.y - cy) / distPx;
        haloText(ctx, name, m.x + ux * (fs * 1.5 + 6), m.y + uy * (fs * 1.5 + 6),
          { color: color, size: fs + 1.5, weight: 900, W: W, H: H });
      }
    }
    /* O */
    dot(ctx, cx, cy, "#51657a", { r: 4.6, center: true, lw: 0 });
    haloText(ctx, "O", cx + 11, cy + 13, { color: "#3b4d5e", size: fs * 0.95, align: "left", W: W, H: H });
    if (ch1.distPx > 5) {
      dot(ctx, m1.x, m1.y, "#0b7a6f", { r: 5.2 });
      midLabel(m1, ch1.distPx, "M", "#0b6f63");
    } else {
      haloText(ctx, "M = O", cx - 12, cy + 15, { color: "#0b6f63", size: fs * 0.95, align: "right", W: W, H: H });
    }
    if (ch2.distPx > 5) {
      dot(ctx, m2.x, m2.y, "#5b3fd0", { r: 5.2 });
      midLabel(m2, ch2.distPx, "N", "#4a31c0");
    }
    dot(ctx, ch1.p1.x, ch1.p1.y, "#0e9f8e", { draggable: true });
    dot(ctx, ch1.p2.x, ch1.p2.y, "#0e9f8e", { draggable: true });
    dot(ctx, ch2.p1.x, ch2.p1.y, "#7a5cf0", { draggable: true });
    dot(ctx, ch2.p2.x, ch2.p2.y, "#7a5cf0", { draggable: true });
    outer(ch1.p1.x, ch1.p1.y, "A", "#0b6f63");
    outer(ch1.p2.x, ch1.p2.y, "B", "#0b6f63");
    outer(ch2.p1.x, ch2.p1.y, "C", "#4a31c0");
    outer(ch2.p2.x, ch2.p2.y, "D", "#4a31c0");
  }

  function updateL2() {
    var val = l2Values();
    var AB = val.AM * 2, CD = val.CN * 2;
    var AMd = round1(val.AM), ABd = round1(AMd * 2), OMd = round1(val.OM);
    var CNd = round1(val.CN), CDd = round1(CNd * 2), ONd = round1(val.ON);
    var isDiam = OMd < 0.05;
    $("l2AMMB").textContent = AMd.toFixed(1) + " cm = " + AMd.toFixed(1) + " cm";
    $("l2OM").textContent = OMd.toFixed(1) + " cm";
    $("l2ON").textContent = ONd.toFixed(1) + " cm";
    $("l2Lens").innerHTML = "AB " + ABd.toFixed(1) + " cm<br>CD " + CDd.toFixed(1) + " cm";
    $("l2DOut").textContent = OMd.toFixed(1) + " cm";
    l2DRange.value = String(Math.round(clamp(val.OM, 0, 4.9) * 10) / 10);
    $("l2Pill").textContent = masked ? "🙈 길이·관계 가리기 중"
      : ("OM = " + OMd.toFixed(1) + " cm · ON = " + ONd.toFixed(1) + " cm");
    var f;
    if (isDiam) {
      f = "현 AB가 지름이면 중심거리 OM = <span class=\"answer\">0.0 cm</span> · AB = <span class=\"answer\">" + ABd.toFixed(1) + " cm</span> = 2 × 반지름 — 원에서 가장 긴 현이에요!";
    } else if (Math.abs(AB - CD) < 0.06) {
      f = "중심 O에서 현 AB에 내린 수선의 발 M은 현의 중점 → AM = MB. <span class=\"answer\">AB = CD = " + ABd.toFixed(1) + " cm</span> → 중심거리도 <span class=\"answer\">OM = ON = " + OMd.toFixed(1) + " cm</span> · 같은 길이의 두 현은 중심으로부터 같은 거리에 있어요.";
    } else if (AB > CD) {
      f = "중심 O에서 현 AB에 내린 수선의 발 M은 현의 중점 → AM = MB. <span class=\"answer\">AB " + ABd.toFixed(1) + " cm &gt; CD " + CDd.toFixed(1) + " cm</span> → <span class=\"answer\">OM " + OMd.toFixed(1) + " cm &lt; ON " + ONd.toFixed(1) + " cm</span> · 긴 현 AB가 중심에 더 가까워요!";
    } else {
      f = "중심 O에서 현 CD에 내린 수선의 발 N은 현의 중점 → CN = ND. <span class=\"answer\">CD " + CDd.toFixed(1) + " cm &gt; AB " + ABd.toFixed(1) + " cm</span> → <span class=\"answer\">ON " + ONd.toFixed(1) + " cm &lt; OM " + OMd.toFixed(1) + " cm</span> · 긴 현 CD가 중심에 더 가까워요!";
    }
    $("l2Formula").innerHTML = f;
    var l2Label = masked ? "현의 수직이등분선과 중심거리 그림 (가려짐)"
      : "현의 수직이등분선 실험 그림: AM = MB = " + AMd.toFixed(1) + " cm, 중심거리 OM " + OMd.toFixed(1) + " cm, ON " + ONd.toFixed(1) + " cm";
    if (window.ToolMask) ToolMask.aria(l2Canvas, l2Label);
    else l2Canvas.setAttribute("aria-label", l2Label);
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("AB " + ABd.toFixed(1) + " cm, CD " + CDd.toFixed(1) + " cm, 중심거리 OM " + OMd.toFixed(1) + " cm, ON " + ONd.toFixed(1) + " cm입니다.");
    drawL2();
  }

  function resizeL2() {
    var box = l2Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(clamp(cssW * 0.68, 290, 460));
    if (cssW === l2W && cssH === l2H) return;
    l2W = cssW; l2H = cssH;
    l2DPR = Math.min(window.devicePixelRatio || 1, 2);
    l2Canvas.width = Math.round(cssW * l2DPR);
    l2Canvas.height = Math.round(cssH * l2DPR);
    l2Canvas.style.height = cssH + "px";
    l2Ctx.setTransform(l2DPR, 0, 0, l2DPR, 0, 0);
    drawL2();
  }

  l2Canvas.addEventListener("pointerdown", function (e) {
    var pos = canvasPos(l2Canvas, e);
    var k = l2Hit(pos.x, pos.y);
    if (!k) return;
    l2Drag = k;
    e.preventDefault();
    try { l2Canvas.setPointerCapture(e.pointerId); } catch (err) {}
    l2Canvas.style.cursor = "grabbing";
  });
  l2Canvas.addEventListener("pointermove", function (e) {
    var pos = canvasPos(l2Canvas, e);
    if (!l2Drag) {
      l2Canvas.style.cursor = l2Hit(pos.x, pos.y) ? "grab" : "default";
      return;
    }
    e.preventDefault();
    l2ApplyDrag(l2Drag, pos.x, pos.y);
    updateL2();
  });
  function l2DragEnd(e) {
    if (!l2Drag) return;
    l2Drag = null;
    l2Canvas.style.cursor = "default";
    if (e && e.pointerId != null) {
      try { l2Canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  l2Canvas.addEventListener("pointerup", l2DragEnd);
  l2Canvas.addEventListener("pointercancel", l2DragEnd);
  l2Canvas.addEventListener("pointerleave", function () { if (!l2Drag) l2Canvas.style.cursor = "default"; });

  l2DRange.addEventListener("input", function () {
    var d = parseFloat(l2DRange.value);
    if (isNaN(d)) return;
    var half = Math.acos(clamp(d / L2_R, 0, 1)) * R2D;
    l2.a = normDeg(l2.m - half);
    l2.b = normDeg(l2.m + half);
    updateL2();
  });
  l2DRange.addEventListener("change", function () { sfxPlay("click"); });
  $("l2EqualBtn").addEventListener("click", function () {
    sfxPlay("click");
    var sp = ccwSpan(l2.a, l2.b);
    var span = sp <= 180 ? sp : 360 - sp;
    if (span >= 170) {
      l2.c = normDeg(l2.a + 90);
      l2.d = normDeg(l2.b + 90);
    } else {
      var mAB = sp <= 180 ? normDeg(l2.a + sp / 2) : normDeg(l2.b + (360 - sp) / 2);
      var m2 = normDeg(mAB + 180);
      l2.c = normDeg(m2 - span / 2);
      l2.d = normDeg(m2 + span / 2);
    }
    updateL2();
  });
  $("l2DiamBtn").addEventListener("click", function () {
    sfxPlay("click");
    l2.b = normDeg(l2.a + 180);
    updateL2();
  });
  $("l2ResetBtn").addEventListener("click", function () {
    sfxPlay("click");
    l2.a = L2_DEF.a; l2.b = L2_DEF.b; l2.c = L2_DEF.c; l2.d = L2_DEF.d; l2.m = L2_DEF.m;
    updateL2();
  });

  /* ══════════════════════════════════════════════════════
     실험실 3 — 원 밖의 점에서 그은 두 접선의 길이
     ══════════════════════════════════════════════════════ */
  var l3Canvas = $("l3Canvas"), l3Ctx = l3Canvas.getContext("2d");
  var l3W = 0, l3H = 0, l3DPR = 1;
  var L3_R = 5; /* cm */
  var L3_DEF = { wx: 10 * Math.cos(28 * D2R), wy: 10 * Math.sin(28 * D2R) };
  var l3 = { wx: L3_DEF.wx, wy: L3_DEF.wy };
  var l3Drag = false;

  function l3Geom() {
    var cx = l3W * 0.36, cy = l3H * 0.56;
    var R = Math.min(l3W * 0.30, l3H * 0.38, (l3W - cx - 26) / 1.8, (cy - 22) / 0.95, (l3H - cy - 22) / 0.6);
    R = Math.max(52, R);
    return { cx: cx, cy: cy, R: R };
  }
  function l3Px(g) {
    var sc = g.R / L3_R;
    return { x: g.cx + l3.wx * sc, y: g.cy - l3.wy * sc };
  }
  function l3Hit(g, px, py) {
    var P = l3Px(g);
    return Math.hypot(P.x - px, P.y - py) < 38;
  }
  function l3ApplyDrag(px, py) {
    var g = l3Geom();
    var pad = 24;
    px = clamp(px, pad, l3W - pad);
    py = clamp(py, pad, l3H - pad);
    var vx = px - g.cx, vy = py - g.cy;
    var d = Math.hypot(vx, vy);
    if (d < 1e-6) { vx = 1; vy = 0; d = 1; }
    var minD = g.R * 1.22, maxD = g.R * 2.85;
    if (d < minD) { vx = vx / d * minD; vy = vy / d * minD; }
    else if (d > maxD) { vx = vx / d * maxD; vy = vy / d * maxD; }
    /* 좁은 화면에서 원 밖으로 밀어낸 뒤 캔버스 좌·우·상·하 밖으로 이탈하지 않도록 보정 */
    var nx = clamp(g.cx + vx, pad, l3W - pad);
    var ny = clamp(g.cy + vy, pad, l3H - pad);
    vx = nx - g.cx; vy = ny - g.cy;
    if (Math.hypot(vx, vy) < minD) {
      if (nx <= pad + 1) {
        var dxMin = g.cx - pad;
        if (dxMin < minD) {
          var dyNeed = Math.sqrt(Math.max(0, minD * minD - dxMin * dxMin));
          var dir = vy >= 0 ? 1 : -1;
          var candY = g.cy + dir * dyNeed;
          if (candY < pad || candY > l3H - pad) candY = g.cy - dir * dyNeed;
          vy = clamp(candY, pad, l3H - pad) - g.cy;
        }
      }
      var d2 = Math.hypot(vx, vy);
      if (d2 > 1e-6 && d2 < minD && l3W - pad - g.cx >= minD) {
        vx = vx / d2 * minD; vy = vy / d2 * minD;
        if (g.cx + vx < pad) {
          vx = Math.abs(vx);
        }
        vx = clamp(g.cx + vx, pad, l3W - pad) - g.cx;
        vy = clamp(g.cy + vy, pad, l3H - pad) - g.cy;
      }
    }
    var sc = g.R / L3_R;
    l3.wx = vx / sc;
    l3.wy = -vy / sc;
  }

  function drawL3() {
    if (!l3W || !l3H) return;
    var ctx = l3Ctx, W = l3W, H = l3H;
    var g = l3Geom(), cx = g.cx, cy = g.cy, R = g.R;
    var fs = clamp(Math.min(W, H) / 34, 10.5, 13.5);
    var P = l3Px(g);
    var d = Math.hypot(P.x - cx, P.y - cy);
    if (d < R * 1.001) d = R * 1.001;
    var phi = Math.atan2(-(P.y - cy), P.x - cx);
    var alpha = Math.acos(clamp(R / d, -1, 1));
    var thA = (phi + alpha) * R2D, thB = (phi - alpha) * R2D;
    var A = ptOnCircle(cx, cy, R, thA), B = ptOnCircle(cx, cy, R, thB);
    var OPcm = Math.hypot(l3.wx, l3.wy);
    var PAd = round1(Math.sqrt(Math.max(0, OPcm * OPcm - L3_R * L3_R)));
    paintBg(ctx, W, H);

    /* 원 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.restore();
    circleStroke(ctx, cx, cy, R, "#a9bdd2", 2.2);

    /* 반지름 OA, OB / 대칭축 OP / 두 접선 */
    line(ctx, cx, cy, A.x, A.y, "#f0a020", 2.2);
    line(ctx, cx, cy, B.x, B.y, "#f0a020", 2.2);
    line(ctx, cx, cy, P.x, P.y, "#9db4c8", 1.8, [7, 6]);
    line(ctx, P.x, P.y, A.x, A.y, "#0e9f8e", 2.8);
    line(ctx, P.x, P.y, B.x, B.y, "#0e9f8e", 2.8);

    if (!masked) {
      var sq = clamp(R * 0.085, 9, 14);
      rightAngle(ctx, A.x, A.y, cx, cy, P.x, P.y, sq, "#c2700a");
      rightAngle(ctx, B.x, B.y, cx, cy, P.x, P.y, sq, "#c2700a");
      tickMark(ctx, P.x, P.y, A.x, A.y, 1, "#0b7a6f", 5.5);
      tickMark(ctx, P.x, P.y, B.x, B.y, 1, "#0b7a6f", 5.5);
      segLabel(ctx, P.x, P.y, A.x, A.y, "PA = " + PAd.toFixed(1), "#0b6f63", fs, W, H);
      segLabel(ctx, P.x, P.y, B.x, B.y, "PB = " + PAd.toFixed(1), "#0b6f63", fs, W, H);
    }

    /* 점 O, A, B, P */
    var ld = R > 140 ? 19 : 16;
    function outer(px, py, name, color) {
      var ux = (px - cx) / R, uy = (py - cy) / R;
      haloText(ctx, name, px + ux * ld, py + uy * ld, { color: color, size: fs + 2.5, weight: 900, W: W, H: H });
    }
    dot(ctx, cx, cy, "#51657a", { r: 4.6, center: true, lw: 0 });
    haloText(ctx, "O", cx + 11, cy + 13, { color: "#3b4d5e", size: fs * 0.95, align: "left", W: W, H: H });
    dot(ctx, A.x, A.y, "#d97706", { r: 6.8 });
    dot(ctx, B.x, B.y, "#d97706", { r: 6.8 });
    dot(ctx, P.x, P.y, "#6d4de0", { draggable: true });
    outer(A.x, A.y, "A", "#a45a05");
    outer(B.x, B.y, "B", "#a45a05");
    outer(P.x, P.y, "P", "#4a31c0");
  }

  function updateL3() {
    var OP = Math.hypot(l3.wx, l3.wy);
    var PA = Math.sqrt(Math.max(0, OP * OP - L3_R * L3_R));
    var PAd = round1(PA), OPd = round1(OP);
    $("l3PAPB").textContent = PAd.toFixed(1) + " cm = " + PAd.toFixed(1) + " cm";
    $("l3PA").textContent = PAd.toFixed(1) + " cm";
    $("l3PB").textContent = PAd.toFixed(1) + " cm";
    $("l3OP").textContent = OPd.toFixed(1) + " cm";
    $("l3Pill").textContent = masked ? "🙈 길이·관계 가리기 중" : ("PA = PB = " + PAd.toFixed(1) + " cm");
    var f = "원 밖의 점 P에서 원에 그은 두 접선은 길이가 같아요: <span class=\"answer\">PA = PB = " + PAd.toFixed(1) + " cm</span>";
    f += " · PA = √(OP² − OA²) = √(<span class=\"answer\">" + OPd.toFixed(1) + "</span>² − 5.0²) ≈ <span class=\"answer\">" + PAd.toFixed(1) + "</span> cm";
    f += " · △OAP ≡ △OBP (빗변 OP 공통, OA = OB) → ∠OAP = ∠OBP = 90°";
    $("l3Formula").innerHTML = f;
    var l3Label = masked ? "원 밖의 점에서 그은 접선의 길이 그림 (가려짐)"
      : "접선의 길이 실험 그림: PA = PB = " + PAd.toFixed(1) + " cm, OP = " + OPd.toFixed(1) + " cm";
    if (window.ToolMask) ToolMask.aria(l3Canvas, l3Label);
    else l3Canvas.setAttribute("aria-label", l3Label);
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("PA = PB = " + PAd.toFixed(1) + " cm, OP = " + OPd.toFixed(1) + " cm입니다.");
    drawL3();
  }

  function resizeL3() {
    var box = l3Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(clamp(cssW * 0.68, 290, 460));
    if (cssW === l3W && cssH === l3H) return;
    l3W = cssW; l3H = cssH;
    l3DPR = Math.min(window.devicePixelRatio || 1, 2);
    l3Canvas.width = Math.round(cssW * l3DPR);
    l3Canvas.height = Math.round(cssH * l3DPR);
    l3Canvas.style.height = cssH + "px";
    l3Ctx.setTransform(l3DPR, 0, 0, l3DPR, 0, 0);
    drawL3();
  }

  l3Canvas.addEventListener("pointerdown", function (e) {
    var pos = canvasPos(l3Canvas, e);
    if (!l3Hit(l3Geom(), pos.x, pos.y)) return;
    l3Drag = true;
    e.preventDefault();
    try { l3Canvas.setPointerCapture(e.pointerId); } catch (err) {}
    l3Canvas.style.cursor = "grabbing";
  });
  l3Canvas.addEventListener("pointermove", function (e) {
    var pos = canvasPos(l3Canvas, e);
    if (!l3Drag) {
      l3Canvas.style.cursor = l3Hit(l3Geom(), pos.x, pos.y) ? "grab" : "default";
      return;
    }
    e.preventDefault();
    l3ApplyDrag(pos.x, pos.y);
    updateL3();
  });
  function l3DragEnd(e) {
    if (!l3Drag) return;
    l3Drag = false;
    l3Canvas.style.cursor = "default";
    if (e && e.pointerId != null) {
      try { l3Canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  l3Canvas.addEventListener("pointerup", l3DragEnd);
  l3Canvas.addEventListener("pointercancel", l3DragEnd);
  l3Canvas.addEventListener("pointerleave", function () { if (!l3Drag) l3Canvas.style.cursor = "default"; });

  $("l3ResetBtn").addEventListener("click", function () {
    l3.wx = L3_DEF.wx; l3.wy = L3_DEF.wy;
    sfxPlay("click");
    updateL3();
  });

  /* ══════════════════════════════════════════════════════
     실험실 4 — 원에 내접하는 사각형 · 접현각
     ══════════════════════════════════════════════════════ */
  var l4Canvas = $("l4Canvas"), l4Ctx = l4Canvas.getContext("2d");
  var l4W = 0, l4H = 0, l4DPR = 1;
  var L4_DEF = { a: 200, b: 310, c: 40, d: 120 };
  var l4 = { a: 200, b: 310, c: 40, d: 120 };
  var l4Drag = null;
  var L4_ORDER = ["a", "b", "c", "d"];
  var L4_MIN_GAP = 15;

  function l4Geom() {
    var R = Math.min(l4W * 0.35, l4H * 0.36);
    return { cx: l4W / 2, cy: l4H / 2, R: Math.max(1, R) };
  }
  function l4Unit(deg) { var t = deg * D2R; return { x: Math.cos(t), y: Math.sin(t) }; }
  function angAt(v, p1, p2) {
    var x1 = p1.x - v.x, y1 = p1.y - v.y, x2 = p2.x - v.x, y2 = p2.y - v.y;
    return Math.atan2(Math.abs(x1 * y2 - y1 * x2), x1 * x2 + y1 * y2) * R2D;
  }
  function l4Values() {
    var uA = l4Unit(l4.a), uB = l4Unit(l4.b), uC = l4Unit(l4.c), uD = l4Unit(l4.d);
    var A = angAt(uA, uB, uD), B = angAt(uB, uC, uA);
    var Ad = round1(A), Cd = round1(180 - Ad), Bd = round1(B), Dd = round1(180 - Bd);
    var ut = { x: Math.cos((l4.a + 90) * D2R), y: Math.sin((l4.a + 90) * D2R) };
    var tanA = angAt(uA, { x: uA.x + ut.x, y: uA.y + ut.y }, uB);
    return { Ad: Ad, Bd: Bd, Cd: Cd, Dd: Dd, tanc: round1(tanA) };
  }
  function l4Hit(px, py) {
    var g = l4Geom(), best = null, bd = 28;
    L4_ORDER.forEach(function (k) {
      var p = ptOnCircle(g.cx, g.cy, g.R, l4[k]);
      var d = Math.hypot(p.x - px, p.y - py);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function l4ApplyDrag(key, px, py) {
    var g = l4Geom();
    if (!g.R) return;
    var ang = pointerAngle(g.cx, g.cy, px, py);
    var i = L4_ORDER.indexOf(key);
    var prev = l4[L4_ORDER[(i + 3) % 4]], next = l4[L4_ORDER[(i + 1) % 4]];
    var gap = ccwSpan(prev, next);
    var rel = ccwSpan(prev, ang);
    if (gap < L4_MIN_GAP * 2) gap = L4_MIN_GAP * 2;
    rel = clamp(rel, L4_MIN_GAP, gap - L4_MIN_GAP);
    l4[key] = normDeg(prev + rel);
  }

  function clipT(Ax, Ay, dx, dy, W, H, pad) {
    var tlo = -1e9, thi = 1e9;
    if (Math.abs(dx) > 1e-9) {
      var t1 = (pad - Ax) / dx, t2 = (W - pad - Ax) / dx;
      tlo = Math.max(tlo, Math.min(t1, t2));
      thi = Math.min(thi, Math.max(t1, t2));
    } else if (Ax < pad || Ax > W - pad) return null;
    if (Math.abs(dy) > 1e-9) {
      var t3 = (pad - Ay) / dy, t4 = (H - pad - Ay) / dy;
      tlo = Math.max(tlo, Math.min(t3, t4));
      thi = Math.min(thi, Math.max(t3, t4));
    } else if (Ay < pad || Ay > H - pad) return null;
    if (tlo >= thi) return null;
    return [tlo, thi];
  }

  function drawL4() {
    if (!l4W || !l4H) return;
    var ctx = l4Ctx, W = l4W, H = l4H;
    var g = l4Geom(), cx = g.cx, cy = g.cy, R = g.R;
    var fs = clamp(Math.min(W, H) / 34, 10.5, 13.5);
    var val = l4Values();
    var pts = {
      A: ptOnCircle(cx, cy, R, l4.a), B: ptOnCircle(cx, cy, R, l4.b),
      C: ptOnCircle(cx, cy, R, l4.c), D: ptOnCircle(cx, cy, R, l4.d)
    };
    paintBg(ctx, W, H);

    /* 원 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.restore();
    circleStroke(ctx, cx, cy, R, "#a9bdd2", 2.2);

    /* 강조 호 AB (A→B 반시계) */
    var abSpan = ccwSpan(l4.a, l4.b);
    arcMath(ctx, cx, cy, R, l4.a, l4.a + abSpan, "#f59f00", 5.5);

    /* 내접사각형 */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts.A.x, pts.A.y);
    ctx.lineTo(pts.B.x, pts.B.y);
    ctx.lineTo(pts.C.x, pts.C.y);
    ctx.lineTo(pts.D.x, pts.D.y);
    ctx.closePath();
    ctx.fillStyle = "rgba(122,92,240,0.07)";
    ctx.fill();
    ctx.strokeStyle = "#5b3fd0";
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();

    /* 점 A의 접선 (OA에 수직), 캔버스 안으로 클리핑 */
    var tx = -Math.sin(l4.a * D2R), ty = -Math.cos(l4.a * D2R);
    var tr = clipT(pts.A.x, pts.A.y, tx, ty, W, H, 12);
    if (tr) {
      line(ctx, pts.A.x + tx * tr[0], pts.A.y + ty * tr[0], pts.A.x + tx * tr[1], pts.A.y + ty * tr[1], "#f0a020", 2.2);
      var lx = pts.A.x + tx * (tr[0] + 24), ly = pts.A.y + ty * (tr[0] + 24);
      haloText(ctx, "접선", lx, ly, { color: "#a4610a", size: fs * 0.92, weight: 800, W: W, H: H });
    }

    /* 대각선 DB (∠ADB를 보기 위한 보조선) */
    line(ctx, pts.D.x, pts.D.y, pts.B.x, pts.B.y, "#e2a43a", 1.6, [6, 5]);

    if (!masked) {
      var arcR = clamp(R * 0.14, 17, 27);
      var rSub = clamp(R * 0.082, 10, 15);
      /* 네 내각 호 */
      var resA = angleArc(ctx, pts.A.x, pts.A.y, pts.B.x, pts.B.y, pts.D.x, pts.D.y, arcR, "#0e9f8e", 2.4);
      var resB = angleArc(ctx, pts.B.x, pts.B.y, pts.C.x, pts.C.y, pts.A.x, pts.A.y, arcR, "#0e9f8e", 2.4);
      var resC = angleArc(ctx, pts.C.x, pts.C.y, pts.D.x, pts.D.y, pts.B.x, pts.B.y, arcR, "#0e9f8e", 2.4);
      var resD = angleArc(ctx, pts.D.x, pts.D.y, pts.A.x, pts.A.y, pts.C.x, pts.C.y, arcR, "#0e9f8e", 2.4);
      var off = arcR + 14;
      function clearSpot(x0, y0, ux, uy, r0, minD) {
        var r = r0, x = x0 + ux * r, y = y0 + uy * r;
        for (var k = 0; k < 6; k++) {
          x = x0 + ux * r; y = y0 + uy * r;
          var ok = true;
          for (var n = 0; n < 4; n++) {
            var q = pts[L4_ORDER[n].toUpperCase()];
            if (Math.hypot(q.x - x, q.y - y) < minD) { ok = false; break; }
          }
          if (ok) break;
          r += 11;
        }
        return { x: x, y: y };
      }
      var minLb = clamp(fs * 2.5, 24, 36);
      var pA = clearSpot(pts.A.x, pts.A.y, resA.ux, resA.uy, off, minLb);
      var pB = clearSpot(pts.B.x, pts.B.y, resB.ux, resB.uy, off, minLb);
      var pC = clearSpot(pts.C.x, pts.C.y, resC.ux, resC.uy, off, minLb);
      var pD = clearSpot(pts.D.x, pts.D.y, resD.ux, resD.uy, off, minLb);
      haloText(ctx, fmtDeg(val.Ad), pA.x, pA.y, { color: "#0b6f63", size: fs * 0.96, weight: 900, W: W, H: H });
      haloText(ctx, fmtDeg(val.Bd), pB.x, pB.y, { color: "#0b6f63", size: fs * 0.96, weight: 900, W: W, H: H });
      haloText(ctx, fmtDeg(val.Cd), pC.x, pC.y, { color: "#0b6f63", size: fs * 0.96, weight: 900, W: W, H: H });
      haloText(ctx, fmtDeg(val.Dd), pD.x, pD.y, { color: "#0b6f63", size: fs * 0.96, weight: 900, W: W, H: H });

      /* 접현각 (점 A: 접선의 A→B 쪽 방향과 현 AB 사이) */
      var tanPx = pts.A.x + tx * 60, tanPy = pts.A.y + ty * 60;
      angleArc(ctx, pts.A.x, pts.A.y, tanPx, tanPy, pts.B.x, pts.B.y, rSub + 4, "#e07b0c", 2.6);
      /* 라벨은 강조한 호 AB의 바깥쪽(호 중간 방향 원 밖)에 두어 점과 겹치지 않게 */
      var midAB = l4.a + abSpan / 2;
      var padOut = R + clamp(fs * 2.2 + 8, 24, 40);
      var tText = "접현각 = " + fmtDeg(val.tanc) + " = ∠ADB";
      var tSize = fs * 0.94;
      ctx.save();
      ctx.font = "900 " + tSize + 'px "Noto Sans KR",system-ui,sans-serif';
      var tHalf = ctx.measureText(tText).width / 2;
      ctx.restore();
      var ldT = R > 140 ? 19 : 16;
      var blockers = [];
      ["A", "B", "C", "D"].forEach(function (k) {
        var bp = pts[k], bux = (bp.x - cx) / R, buy = (bp.y - cy) / R;
        blockers.push({ x: bp.x + bux * ldT, y: bp.y + buy * ldT, hw: 11, hh: 11 });
      });
      blockers.push({ x: pA.x, y: pA.y, hw: 24, hh: 10 });
      blockers.push({ x: pB.x, y: pB.y, hw: 24, hh: 10 });
      blockers.push({ x: pC.x, y: pC.y, hw: 24, hh: 10 });
      blockers.push({ x: pD.x, y: pD.y, hw: 24, hh: 10 });
      var deltas = [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40];
      var tlx = cx + Math.cos(midAB * D2R) * padOut;
      var tly = cy - Math.sin(midAB * D2R) * padOut;
      for (var di = 0; di < deltas.length; di++) {
        var ang = midAB + deltas[di];
        var tx2 = cx + Math.cos(ang * D2R) * padOut;
        var ty2 = cy - Math.sin(ang * D2R) * padOut;
        if (tx2 - tHalf < 3 || tx2 + tHalf > W - 3 || ty2 - tSize / 2 < 3 || ty2 + tSize / 2 > H - 3) continue;
        var hitB = false;
        for (var bi = 0; bi < blockers.length; bi++) {
          var bk = blockers[bi];
          if (Math.abs(tx2 - bk.x) < tHalf + bk.hw && Math.abs(ty2 - bk.y) < tSize / 2 + bk.hh) { hitB = true; break; }
        }
        if (!hitB) { tlx = tx2; tly = ty2; break; }
      }
      haloText(ctx, tText, tlx, tly,
        { color: "#a45a05", size: tSize, weight: 900, W: W, H: H });

      /* ∠ADB 호 (점 D: DA와 DB 사이) - 값은 접현각 라벨에서 함께 표시 */
      angleArc(ctx, pts.D.x, pts.D.y, pts.A.x, pts.A.y, pts.B.x, pts.B.y, rSub, "#e07b0c", 2.4);
    }

    /* 점 O, A, B, C, D */
    var ld = R > 140 ? 19 : 16;
    function outer(name, p, color) {
      var ux = (p.x - cx) / R, uy = (p.y - cy) / R;
      haloText(ctx, name, p.x + ux * ld, p.y + uy * ld, { color: color, size: fs + 2.5, weight: 900, W: W, H: H });
    }
    dot(ctx, cx, cy, "#51657a", { r: 4.6, center: true, lw: 0 });
    haloText(ctx, "O", cx + 11, cy + 13, { color: "#3b4d5e", size: fs * 0.95, align: "left", W: W, H: H });
    dot(ctx, pts.A.x, pts.A.y, "#6d4de0", { draggable: true });
    dot(ctx, pts.B.x, pts.B.y, "#6d4de0", { draggable: true });
    dot(ctx, pts.C.x, pts.C.y, "#6d4de0", { draggable: true });
    dot(ctx, pts.D.x, pts.D.y, "#6d4de0", { draggable: true });
    outer("A", pts.A, "#4a31c0");
    outer("B", pts.B, "#4a31c0");
    outer("C", pts.C, "#4a31c0");
    outer("D", pts.D, "#4a31c0");
  }

  function updateL4() {
    var v = l4Values();
    $("l4A").textContent = fmtDeg(v.Ad);
    $("l4B").textContent = fmtDeg(v.Bd);
    $("l4C").textContent = fmtDeg(v.Cd);
    $("l4D").textContent = fmtDeg(v.Dd);
    $("l4SumAC").textContent = fmtDeg(v.Ad) + " + " + fmtDeg(v.Cd) + " = 180°";
    $("l4SumBD").textContent = fmtDeg(v.Bd) + " + " + fmtDeg(v.Dd) + " = 180°";
    $("l4Pill").textContent = masked ? "🙈 각도·관계 가리기 중"
      : ("∠A + ∠C = 180° · 접현각 = " + fmtDeg(v.tanc));
    $("l4Formula").innerHTML = "마주보는 두 내각의 합은 항상 <b>180°</b>! ∠A + ∠C = <span class=\"answer\">" +
      fmtDeg(v.Ad) + " + " + fmtDeg(v.Cd) + " = 180°</span>, ∠B + ∠D = <span class=\"answer\">" +
      fmtDeg(v.Bd) + " + " + fmtDeg(v.Dd) + " = 180°</span> — 원에 내접하는 사각형의 성질이에요.";
    $("l4TanFormula").innerHTML = "접현각(접선과 현 AB가 이루는 각) = <span class=\"answer\">" + fmtDeg(v.tanc) +
      "</span> · 호 AB에 대한 원주각 ∠ADB = <span class=\"answer\">" + fmtDeg(v.tanc) +
      "</span> → <b>접현각 = ∠ADB</b>!";
    var l4Label = masked ? "원에 내접하는 사각형과 접현각 그림 (가려짐)"
      : "원에 내접하는 사각형 그림: ∠A " + fmtDeg(v.Ad) + ", ∠B " + fmtDeg(v.Bd) + ", ∠C " + fmtDeg(v.Cd) + ", ∠D " + fmtDeg(v.Dd);
    if (window.ToolMask) ToolMask.aria(l4Canvas, l4Label);
    else l4Canvas.setAttribute("aria-label", l4Label);
    if (window.ToolMask) ToolMask.sync();
    if (!masked) announce("∠A " + fmtDeg(v.Ad) + ", ∠C " + fmtDeg(v.Cd) + ", ∠B " + fmtDeg(v.Bd) + ", ∠D " + fmtDeg(v.Dd) + ", 접현각 " + fmtDeg(v.tanc) + "도입니다.");
    drawL4();
  }

  function resizeL4() {
    var box = l4Canvas.parentElement;
    var cssW = box.clientWidth; if (!cssW) return;
    var cssH = Math.round(clamp(cssW * 0.68, 290, 460));
    if (cssW === l4W && cssH === l4H) return;
    l4W = cssW; l4H = cssH;
    l4DPR = Math.min(window.devicePixelRatio || 1, 2);
    l4Canvas.width = Math.round(cssW * l4DPR);
    l4Canvas.height = Math.round(cssH * l4DPR);
    l4Canvas.style.height = cssH + "px";
    l4Ctx.setTransform(l4DPR, 0, 0, l4DPR, 0, 0);
    drawL4();
  }

  l4Canvas.addEventListener("pointerdown", function (e) {
    var pos = canvasPos(l4Canvas, e);
    var k = l4Hit(pos.x, pos.y);
    if (!k) return;
    l4Drag = k;
    e.preventDefault();
    try { l4Canvas.setPointerCapture(e.pointerId); } catch (err) {}
    l4Canvas.style.cursor = "grabbing";
  });
  l4Canvas.addEventListener("pointermove", function (e) {
    var pos = canvasPos(l4Canvas, e);
    if (!l4Drag) {
      l4Canvas.style.cursor = l4Hit(pos.x, pos.y) ? "grab" : "default";
      return;
    }
    e.preventDefault();
    l4ApplyDrag(l4Drag, pos.x, pos.y);
    updateL4();
  });
  function l4DragEnd(e) {
    if (!l4Drag) return;
    l4Drag = null;
    l4Canvas.style.cursor = "default";
    if (e && e.pointerId != null) {
      try { l4Canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  l4Canvas.addEventListener("pointerup", l4DragEnd);
  l4Canvas.addEventListener("pointercancel", l4DragEnd);
  l4Canvas.addEventListener("pointerleave", function () { if (!l4Drag) l4Canvas.style.cursor = "default"; });

  $("l4ResetBtn").addEventListener("click", function () {
    l4.a = L4_DEF.a; l4.b = L4_DEF.b; l4.c = L4_DEF.c; l4.d = L4_DEF.d;
    sfxPlay("click");
    updateL4();
  });

  /* ══════════════════════════════════════════════════════
     가리기 버튼 · 초기화 · 리사이즈
     ══════════════════════════════════════════════════════ */
  l1MaskBtn = $("l1MaskBtn"); l2MaskBtn = $("l2MaskBtn");
  l3MaskBtn = $("l3MaskBtn"); l4MaskBtn = $("l4MaskBtn");
  [l1MaskBtn, l2MaskBtn, l3MaskBtn, l4MaskBtn].forEach(function (b) {
    b.addEventListener("click", toggleMask);
  });

  function redrawAll() { drawL1(); drawL2(); drawL3(); drawL4(); }

  if (window.ResizeObserver) {
    new ResizeObserver(resizeL1).observe(l1Canvas.parentElement);
    new ResizeObserver(resizeL2).observe(l2Canvas.parentElement);
    new ResizeObserver(resizeL3).observe(l3Canvas.parentElement);
    new ResizeObserver(resizeL4).observe(l4Canvas.parentElement);
  }
  window.addEventListener("resize", function () {
    resizeL1(); resizeL2(); resizeL3(); resizeL4();
  });

  sfxInit();
  syncMask();
  resizeL1(); resizeL2(); resizeL3(); resizeL4();
  updateL1(); updateL2(); updateL3(); updateL4();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { redrawAll(); });
  }
})();
