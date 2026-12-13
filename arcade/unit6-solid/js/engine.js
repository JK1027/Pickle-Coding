/* ==========================================================================
   6단원 · 입체도형 — 도형 슬라이스 · 물 채우기
   engine.js — 렌더 · 조작 · 판정 · 피드백 · 리포트
   의존: data.js · audio.js · ../js/save.js · ../js/report.js
   ========================================================================== */
(function () {
  'use strict';

  var D = window.UNIT6_DATA;
  var GAME = D.GAME, SHAPES = D.SHAPES, MISS = D.MISS, STAGES = D.STAGES;
  var A = window.Unit6Audio;
  var SAVE_KEY = 'arcade.' + GAME.unit + '.' + GAME.id + '.save';
  var SAVE_DEF = {
    version: 1,
    stage: 1,
    best: { score: 0, grade: '-', accuracy: 0, endless: 0, ta: 0 },
    misses: {},
    updatedAt: null
  };

  /* ---------------------------------------------------------------- util */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { var c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function now() { return performance.now(); }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------- geometry */
  var V = { s: 100, cx: 0, cy: 0, w: 600, h: 400 };
  var K = 0.94, KY = 0.34;

  function P(p) {
    return [V.cx + (p[0] - p[2]) * K * V.s, V.cy - p[1] * V.s + (p[0] + p[2]) * KY * V.s];
  }
  function circle3(r, y, n) {
    var out = [], N = n || 56;
    for (var i = 0; i < N; i++) {
      var t = i / N * Math.PI * 2;
      out.push([r * Math.cos(t), y, r * Math.sin(t)]);
    }
    return out;
  }
  function pathFrom(ctx, pts, close) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    if (close !== false) ctx.closePath();
  }
  function hull(points) {
    var pts = points.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (pts.length < 3) return pts;
    var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    var lower = [], upper = [], i;
    for (i = 0; i < pts.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) lower.pop();
      lower.push(pts[i]);
    }
    for (i = pts.length - 1; i >= 0; i--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) upper.pop();
      upper.push(pts[i]);
    }
    lower.pop(); upper.pop();
    return lower.concat(upper);
  }
  function centroid(pts) {
    var x = 0, y = 0;
    pts.forEach(function (p) { x += p[0]; y += p[1]; });
    return [x / pts.length, y / pts.length];
  }
  function scalePoly(pts, f) {
    var c = centroid(pts);
    return pts.map(function (p) { return [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]; });
  }

  var SOLID = {
    cylinder: { h: 2, r: 1 },
    cone: { h: 2, r: 1 },
    frustum: { h: 1.6, r1: 1, r2: 0.55 },
    sphere: { R: 1 },
    cube: { a: 0.85 },
    prism: { h: 1.8, r: 1 }
  };
  /* 삼각기둥 밑면: 앞 꼭짓점이 +z (관찰자 쪽) */
  var PRISM_V = [[0, 0, 1], [0.866, 0, -0.5], [-0.866, 0, -0.5]];

  function solidKeyPoints(solid) {
    if (solid === 'cylinder') { var c = SOLID.cylinder; return circle3(c.r, 0, 16).concat(circle3(c.r, c.h, 16)); }
    if (solid === 'cone') { var k = SOLID.cone; return circle3(k.r, 0, 16).concat([[0, k.h, 0]]); }
    if (solid === 'frustum') { var f = SOLID.frustum; return circle3(f.r1, 0, 16).concat(circle3(f.r2, f.h, 16)); }
    if (solid === 'sphere') { var s = SOLID.sphere; return [[s.R, 0, 0], [-s.R, 0, 0], [0, 0, s.R], [0, 0, -s.R], [0, s.R, 0], [0, -s.R, 0]]; }
    if (solid === 'cube') {
      var a = SOLID.cube.a, out = [];
      for (var i = 0; i < 8; i++) out.push([(i & 1 ? a : -a), (i & 2 ? a : -a), (i & 4 ? a : -a)]);
      return out;
    }
    var p = SOLID.prism;
    return PRISM_V.map(function (v) { return [v[0], 0, v[2]]; }).concat(PRISM_V.map(function (v) { return [v[0], p.h, v[2]]; }));
  }

  function layout(points, fx, fy, fit, maxS) {
    var raw = points.map(function (p) { return [(p[0] - p[2]) * K, -p[1] + (p[0] + p[2]) * KY]; });
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    raw.forEach(function (p) {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    });
    var bw = Math.max(0.001, maxX - minX), bh = Math.max(0.001, maxY - minY);
    var s = Math.min(V.w * (fit || 0.62) / bw, V.h * (fit || 0.62) / bh);
    if (maxS) s = Math.min(s, maxS);
    V.s = s;
    V.cx = V.w * (fx === undefined ? 0.5 : fx) - ((minX + maxX) / 2) * s;
    V.cy = V.h * (fy === undefined ? 0.5 : fy) - ((minY + maxY) / 2) * s;
  }

  /* ---------------------------------------------------------------- canvas */
  function begin(cv, ctx) {
    var r = cv.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    V.w = W; V.h = H;
    return { w: W, h: H };
  }

  function floorShadow(ctx, cx, cy, rx, ry) {
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    g.addColorStop(0, 'rgba(46,86,128,.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, Math.max(0.1, ry / rx));
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  }

  function glassGradient(ctx, y0, y1) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(255,255,255,.94)');
    g.addColorStop(0.42, 'rgba(198,231,251,.72)');
    g.addColorStop(1, 'rgba(160,208,243,.62)');
    return g;
  }
  function strokeBody(ctx) { ctx.strokeStyle = 'rgba(56,96,146,.85)'; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; }
  function dashed(ctx, pts, color, w) {
    ctx.save(); ctx.setLineDash([4, 5]);
    ctx.strokeStyle = color || 'rgba(120,160,205,.45)';
    ctx.lineWidth = w || 1.1;
    pathFrom(ctx, pts); ctx.stroke(); ctx.restore();
  }
  function axisLine(ctx, top, bottom, label) {
    if (V.plain) return;   /* 타이틀 아트의 장식 도형에는 축선을 그리지 않는다 */
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(206,132,14,.38)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(bottom[0], bottom[1]); ctx.stroke();
    ctx.restore();
    if (label && !V.plain) {
      ctx.save();
      ctx.fillStyle = 'rgba(160,105,20,.85)';
      ctx.font = '600 10.5px system-ui, sans-serif';
      ctx.fillText(label, top[0] + 7, top[1] + 12);
      ctx.restore();
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ------------------------------------------------------ solid renderers */
  function drawCylinder(ctx) {
    var c = SOLID.cylinder;
    var bot = circle3(c.r, 0, 64), top = circle3(c.r, c.h, 64);
    var botP = bot.map(P), topP = top.map(P);
    var sil = hull(topP.concat(botP));

    pathFrom(ctx, sil);
    ctx.fillStyle = glassGradient(ctx, V.cy - V.s, V.cy + V.s);
    ctx.fill();

    var back = [], front = [];
    bot.forEach(function (p, i) { (p[0] + p[2] > 0 ? front : back).push(botP[i]); });
    if (back.length > 2) dashed(ctx, back.concat([back[0]]), 'rgba(108,148,190,.42)');

    strokeBody(ctx);
    pathFrom(ctx, sil); ctx.stroke();
    pathFrom(ctx, topP); ctx.stroke();

    if (front.length > 2) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(48,88,138,.95)';
      ctx.lineWidth = 2.1;
      front.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = 0.5;
    pathFrom(ctx, topP); ctx.fillStyle = 'rgba(176,214,244,.55)'; ctx.fill();
    ctx.restore();
    axisLine(ctx, P([0, c.h + 0.16, 0]), P([0, -0.14, 0]), '축');
  }

  function drawCone(ctx) {
    var c = SOLID.cone;
    var base = circle3(c.r, 0, 64), baseP = base.map(P), apex = P([0, c.h, 0]);
    var sil = hull(baseP.concat([apex]));
    pathFrom(ctx, sil);
    ctx.fillStyle = glassGradient(ctx, apex[1], V.cy + V.s);
    ctx.fill();

    var back = [], front = [];
    base.forEach(function (p, i) { (p[0] + p[2] > 0 ? front : back).push(baseP[i]); });
    if (back.length > 2) dashed(ctx, back.concat([back[0]]), 'rgba(108,148,190,.42)');
    if (front.length > 2) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(48,88,138,.95)';
      ctx.lineWidth = 2.1;
      front.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    strokeBody(ctx);
    pathFrom(ctx, sil); ctx.stroke();
    axisLine(ctx, apex, P([0, -0.1, 0]), '축');
    ctx.beginPath(); ctx.arc(apex[0], apex[1], 3.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(48,88,138,.95)'; ctx.fill();
  }

  function drawFrustum(ctx) {
    var f = SOLID.frustum;
    var bot = circle3(f.r1, 0, 64), top = circle3(f.r2, f.h, 64);
    var botP = bot.map(P), topP = top.map(P);
    var sil = hull(topP.concat(botP));
    pathFrom(ctx, sil);
    ctx.fillStyle = glassGradient(ctx, V.cy - V.s, V.cy + V.s);
    ctx.fill();

    var back = [], front = [];
    bot.forEach(function (p, i) { (p[0] + p[2] > 0 ? front : back).push(botP[i]); });
    if (back.length > 2) dashed(ctx, back.concat([back[0]]), 'rgba(108,148,190,.42)');
    if (front.length > 2) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(48,88,138,.95)';
      ctx.lineWidth = 2.1;
      front.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    strokeBody(ctx);
    pathFrom(ctx, sil); ctx.stroke();
    pathFrom(ctx, topP); ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.5;
    pathFrom(ctx, topP); ctx.fillStyle = 'rgba(176,214,244,.55)'; ctx.fill();
    ctx.restore();
    axisLine(ctx, P([0, f.h + 0.14, 0]), P([0, -0.14, 0]), '축');
  }

  function drawSphere(ctx) {
    var s = SOLID.sphere;
    var c = P([0, 0, 0]);
    var R = s.R * V.s;
    floorShadow(ctx, c[0], c[1] + R * 0.98, R * 0.92, R * 0.2);

    var g = ctx.createRadialGradient(c[0] - R * 0.35, c[1] - R * 0.4, R * 0.08, c[0], c[1], R * 1.15);
    g.addColorStop(0, 'rgba(255,255,255,.75)');
    g.addColorStop(0.55, 'rgba(150,205,240,.32)');
    g.addColorStop(1, 'rgba(130,190,230,.18)');
    ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.9; ctx.stroke();

    if (V.s < 45) return;   /* 작은 장식 구에는 적도선을 그리지 않는다 */
    var eq = circle3(s.R, 0, 64);
    var back = [], front = [];
    eq.forEach(function (p, i) { (p[0] + p[2] > 0 ? front : back).push(P(p)); });
    if (back.length > 2) dashed(ctx, back.concat([back[0]]), 'rgba(56,96,146,.35)');
    if (front.length > 2) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(86,132,178,.55)';
      ctx.lineWidth = 1.2;
      front.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
    }
    axisLine(ctx, P([0, s.R + 0.16, 0]), P([0, -s.R - 0.16, 0]), '축');
  }

  var CUBE_FACES = [
    { n: [0, 1, 0], v: [4, 5, 7, 6] }, { n: [1, 0, 0], v: [1, 3, 7, 5] },
    { n: [0, 0, 1], v: [2, 3, 7, 6] }, { n: [0, -1, 0], v: [0, 1, 3, 2] },
    { n: [-1, 0, 0], v: [0, 2, 6, 4] }, { n: [0, 0, -1], v: [0, 1, 5, 4] }
  ];
  var CUBE_EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];

  function drawCube(ctx) {
    var a = SOLID.cube.a, V3 = [], i;
    for (i = 0; i < 8; i++) V3.push([(i & 1 ? a : -a), (i & 2 ? a : -a), (i & 4 ? a : -a)]);
    var pr = V3.map(P);
    var sil = hull(pr);
    pathFrom(ctx, sil);
    ctx.fillStyle = glassGradient(ctx, V.cy - V.s, V.cy + V.s);
    ctx.fill();

    CUBE_FACES.forEach(function (f) {
      var d = f.n[0] + f.n[1] * 0.68 + f.n[2];
      if (d > 0) {
        ctx.beginPath();
        f.v.forEach(function (idx, k) { k ? ctx.lineTo(pr[idx][0], pr[idx][1]) : ctx.moveTo(pr[idx][0], pr[idx][1]); });
        ctx.closePath();
        ctx.fillStyle = 'rgba(150,205,240,' + (0.1 + 0.05 * d) + ')';
        ctx.fill();
      }
    });

    CUBE_EDGES.forEach(function (e) {
      var A1 = V3[e[0]], B1 = V3[e[1]];
      var far = (A1[0] < 0 && B1[0] < 0) || (A1[1] < 0 && B1[1] < 0) || (A1[2] < 0 && B1[2] < 0);
      ctx.beginPath();
      ctx.moveTo(pr[e[0]][0], pr[e[0]][1]); ctx.lineTo(pr[e[1]][0], pr[e[1]][1]);
      if (far) {
        ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(108,148,190,.42)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(56,96,146,.9)'; ctx.lineWidth = 1.7; ctx.stroke();
      }
    });
  }

  function drawPrism(ctx) {
    var p = SOLID.prism;
    var pts = PRISM_V.map(function (v) { return [v[0], 0, v[2]]; })
      .concat(PRISM_V.map(function (v) { return [v[0], p.h, v[2]]; }));
    var pr = pts.map(P);
    var sil = hull(pr);
    pathFrom(ctx, sil);
    ctx.fillStyle = glassGradient(ctx, V.cy - V.s, V.cy + V.s);
    ctx.fill();

    /* 밑면 삼각형 */
    var tri = [0, 1, 2].map(function (i) { return pr[i]; });
    ctx.beginPath();
    tri.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(150,205,240,.28)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56,96,146,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    var triT = [3, 4, 5].map(function (i) { return pr[i]; });
    ctx.beginPath();
    triT.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.7; ctx.stroke();

    for (var i = 0; i < 3; i++) {
      var far = pts[i][2] < 0;
      ctx.beginPath();
      ctx.moveTo(pr[i][0], pr[i][1]); ctx.lineTo(pr[i + 3][0], pr[i + 3][1]);
      if (far) { ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(108,148,190,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
      else { ctx.strokeStyle = 'rgba(56,96,146,.9)'; ctx.lineWidth = 1.8; ctx.stroke(); }
    }
    strokeBody(ctx);
    pathFrom(ctx, sil); ctx.stroke();
    axisLine(ctx, P([0, p.h + 0.14, 0]), P([0, -0.14, 0]), '축');
  }

  function drawSolid(ctx, solid) {
    if (solid === 'cylinder') { floorShadow(ctx, V.cx, V.cy + SOLID.cylinder.h * 0.5 * V.s + 8, V.s * 0.95, V.s * 0.18); drawCylinder(ctx); }
    else if (solid === 'cone') { floorShadow(ctx, V.cx, V.cy + SOLID.cone.h * 0.5 * V.s + 8, V.s * 0.85, V.s * 0.16); drawCone(ctx); }
    else if (solid === 'frustum') { floorShadow(ctx, V.cx, V.cy + SOLID.frustum.h * 0.5 * V.s + 8, V.s * 0.95, V.s * 0.18); drawFrustum(ctx); }
    else if (solid === 'sphere') { drawSphere(ctx); }
    else if (solid === 'cube') { floorShadow(ctx, V.cx, V.cy + SOLID.cube.a * V.s + 10, V.s * 1.05, V.s * 0.22); drawCube(ctx); }
    else if (solid === 'prism') { floorShadow(ctx, V.cx, V.cy + SOLID.prism.h * 0.5 * V.s + 8, V.s * 0.9, V.s * 0.16); drawPrism(ctx); }
  }

  /* -------------------------------------------------------------- section */
  function section3D(solid, cut) {
    var c = SOLID.cylinder, k = SOLID.cone, f = SOLID.frustum, s = SOLID.sphere, a = SOLID.cube.a;
    if (solid === 'cylinder') {
      if (cut === 'perp') return { poly: circle3(c.r, c.h * 0.52, 64), shape: 'circle' };
      if (cut === 'axis') return { poly: [[0, 0.02, -c.r], [0, 0.02, c.r], [0, c.h, c.r], [0, c.h, -c.r]], shape: 'rect' };
      return { poly: circle3(c.r, c.h * 0.5, 64).map(function (p) { return [p[0], p[1] + 0.62 * p[2], p[2]]; }), shape: 'ellipse' };
    }
    if (solid === 'cone') {
      if (cut === 'perp') { var y = k.h * 0.56; return { poly: circle3(k.r * (1 - y / k.h), y, 64), shape: 'circle' }; }
      if (cut === 'axis') return { poly: [[0, 0, -k.r], [0, 0, k.r], [0, k.h, 0]], shape: 'isoTriangle' };
      var yt = k.h * 0.68, rt = k.r * (1 - yt / k.h);
      return { poly: circle3(rt, yt, 64).map(function (p) { return [p[0], p[1] + 0.55 * p[2], p[2]]; }), shape: 'ellipse' };
    }
    if (solid === 'frustum') {
      if (cut === 'perp') { var yy = f.h * 0.5, rr = f.r1 + (f.r2 - f.r1) * 0.5; return { poly: circle3(rr, yy, 64), shape: 'circle' }; }
      if (cut === 'axis') return { poly: [[0, 0, -f.r1], [0, 0, f.r1], [0, f.h, f.r2], [0, f.h, -f.r2]], shape: 'trapezoid' };
      return { poly: circle3(f.r1 * 0.72, f.h * 0.62, 64).map(function (p) { return [p[0], p[1] + 0.5 * p[2], p[2]]; }), shape: 'ellipse' };
    }
    if (solid === 'sphere') {
      if (cut === 'center') return { poly: circle3(s.R, 0, 64), shape: 'bigCircle' };
      var rr2 = Math.sqrt(Math.max(0.01, s.R * s.R - 0.3025));
      return { poly: circle3(rr2, 0.55, 64), shape: 'circle' };
    }
    if (solid === 'prism') {
      var p = SOLID.prism;
      if (cut === 'base') {
        var y2 = p.h * 0.55;
        return { poly: PRISM_V.map(function (v) { return [v[0], y2, v[2]]; }), shape: 'triangle' };
      }
      return { poly: [[0, 0, 1], [0, 0, -0.5], [0, p.h, -0.5], [0, p.h, 1]], shape: 'rect' };
    }
    /* cube */
    if (cut === 'flat') return { poly: [[-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, a]], shape: 'square' };
    if (cut === 'edge') return { poly: [[a, a, a], [a, -a, a], [-a, -a, -a], [-a, a, -a]], shape: 'rect' };
    if (cut === 'corner') return { poly: [[a, a, -a], [a, -a, a], [-a, a, a]], shape: 'triangle' };
    return {
      poly: [[0, a, -a], [a, 0, -a], [a, -a, 0], [0, -a, a], [-a, 0, a], [-a, a, 0]],
      shape: 'hexagon'
    };
  }

  function drawSectionFace(ctx, sec, state2, t) {
    var pts = sec.poly.map(P);
    var isBad = state2 === 'bad';
    var pulse = 0.9 + 0.1 * Math.sin(t / 260);

    ctx.save();
    pathFrom(ctx, pts);
    var g = ctx.createLinearGradient(0, V.cy - V.s, 0, V.cy + V.s);
    if (isBad) {
      g.addColorStop(0, 'rgba(255,180,195,.55)');
      g.addColorStop(1, 'rgba(240,170,190,.4)');
    } else {
      g.addColorStop(0, 'rgba(255,214,120,.75)');
      g.addColorStop(1, 'rgba(245,190,95,.5)');
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = isBad ? 'rgba(226,110,140,.45)' : 'rgba(240,170,60,.55)';
    ctx.shadowBlur = 20 * pulse;
    ctx.strokeStyle = isBad ? 'rgba(220,120,150,.95)' : 'rgba(196,124,18,1)';
    ctx.lineWidth = 2.3;
    pathFrom(ctx, pts); ctx.stroke();
    ctx.restore();
  }

  function drawBlade(ctx, sec, t) {
    var pts = sec.poly.map(P);
    var big = scalePoly(pts, 1.2);
    var pulse = 0.55 + 0.2 * Math.sin(t / 300);

    ctx.save();
    pathFrom(ctx, big);
    ctx.fillStyle = 'rgba(236,110,140,' + (0.08 * pulse) + ')';
    ctx.fill();
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(236,110,140,' + (0.5 + 0.25 * pulse) + ')';
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.setLineDash([]);
    ctx.shadowColor = 'rgba(236,110,140,.7)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(236,110,140,.98)';
    ctx.lineWidth = 2;
    pathFrom(ctx, pts); ctx.stroke();
    ctx.restore();
  }

  function drawCutSweep(ctx, sec, prog) {
    var pts = sec.poly.map(P);
    var c = centroid(pts), R = 0;
    pts.forEach(function (p) { R = Math.max(R, Math.hypot(p[0] - c[0], p[1] - c[1])); });
    var ang = -Math.PI / 2 + prog * Math.PI * 2;
    ctx.save();
    ctx.translate(c[0], c[1]); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 1.7, 0);
    var g = ctx.createLinearGradient(0, 0, R * 1.7, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(250,190,70,.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  function shapePath(ctx, shape, cx, cy, s) {
    ctx.beginPath();
    if (shape === 'circle' || shape === 'bigCircle') {
      ctx.arc(cx, cy, s, 0, Math.PI * 2);
    } else if (shape === 'ellipse') {
      ctx.ellipse(cx, cy, s * 1.18, s * 0.62, 0, 0, Math.PI * 2);
    } else if (shape === 'rect') {
      ctx.rect(cx - s * 1.08, cy - s * 0.74, s * 2.16, s * 1.48);
    } else if (shape === 'square') {
      ctx.rect(cx - s * 0.88, cy - s * 0.88, s * 1.76, s * 1.76);
    } else if (shape === 'triangle') {
      ctx.moveTo(cx, cy - s * 1.02); ctx.lineTo(cx + s, cy + s * 0.8); ctx.lineTo(cx - s, cy + s * 0.8); ctx.closePath();
    } else if (shape === 'isoTriangle') {
      ctx.moveTo(cx, cy - s * 1.15); ctx.lineTo(cx + s * 0.84, cy + s * 0.8); ctx.lineTo(cx - s * 0.84, cy + s * 0.8); ctx.closePath();
    } else if (shape === 'trapezoid') {
      ctx.moveTo(cx - s * 0.56, cy - s * 0.82); ctx.lineTo(cx + s * 0.56, cy - s * 0.82);
      ctx.lineTo(cx + s * 1.02, cy + s * 0.8); ctx.lineTo(cx - s * 1.02, cy + s * 0.8); ctx.closePath();
    } else if (shape === 'hexagon') {
      for (var i = 0; i < 6; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 3;
        var x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
    } else {
      ctx.arc(cx, cy, s, 0, Math.PI * 2);
    }
  }

  function drawSectionCard(ctx, w, h, sec, prog, ok, target) {
    if (prog <= 0) return;
    var cw = clamp(w * 0.27, 100, 176), chh = cw * 1.05;
    var cx = w - cw / 2 - 10, cy = Math.max(chh / 2 + 8, h * 0.42);
    var sc = easeOut(prog);
    var alpha = clamp(prog * 1.6, 0, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    var x0 = -cw / 2, y0 = -chh / 2;
    roundRect(ctx, x0, y0, cw, chh, 12);
    var g = ctx.createLinearGradient(0, y0, 0, y0 + chh);
    g.addColorStop(0, 'rgba(240,249,255,.97)');
    g.addColorStop(1, 'rgba(255,255,255,.97)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(206,132,14,.8)' : 'rgba(110,145,185,.55)';
    ctx.lineWidth = 1.4; ctx.stroke();

    /* 빛무리 */
    var rg = ctx.createRadialGradient(0, -8, 2, 0, -8, cw * 0.55);
    rg.addColorStop(0, ok ? 'rgba(255,196,70,.4)' : 'rgba(200,120,150,.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    roundRect(ctx, x0, y0, cw, chh, 12); ctx.fill();

    ctx.save();
    shapePath(ctx, sec.shape, 0, -chh * 0.16, Math.min(cw * 0.2, 28));
    var sg = ctx.createLinearGradient(0, -30, 0, 30);
    if (ok) { sg.addColorStop(0, 'rgba(255,206,96,.9)'); sg.addColorStop(1, 'rgba(240,180,80,.6)'); }
    else { sg.addColorStop(0, 'rgba(230,170,190,.75)'); sg.addColorStop(1, 'rgba(190,120,148,.5)'); }
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(196,124,18,1)' : 'rgba(120,150,185,.9)';
    ctx.lineWidth = 2; ctx.stroke();
    if (sec.shape === 'bigCircle') {
      ctx.beginPath(); ctx.arc(0, -chh * 0.16, cw * 0.08, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(206,132,14,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = ok ? 'rgba(52,84,120,.98)' : 'rgba(78,106,138,.95)';
    ctx.font = '800 ' + Math.round(cw * 0.105) + 'px system-ui, sans-serif';
    ctx.fillText(SHAPES[sec.shape] ? SHAPES[sec.shape].name : '', 0, chh / 2 - 34);
    if (!ok && target) {
      ctx.fillStyle = 'rgba(78,106,138,.95)';
      ctx.font = '600 ' + Math.round(cw * 0.086) + 'px system-ui, sans-serif';
      ctx.fillText('목표  ' + (SHAPES[target] ? SHAPES[target].name : ''), 0, chh / 2 - 15);
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  /* ------------------------------------------------------------- particles */
  var parts = [];

  function spawnShards(sec, n) {
    var pts = sec.poly.map(P);
    var c = centroid(pts);
    for (var i = 0; i < (n || 22); i++) {
      var p = pts[Math.floor(Math.random() * pts.length)];
      var dx = p[0] - c[0], dy = p[1] - c[1];
      var len = Math.max(1, Math.hypot(dx, dy));
      var sp = 0.05 + Math.random() * 0.14;
      parts.push({
        x: p[0], y: p[1],
        vx: dx / len * sp * 40 + (Math.random() - 0.5) * 0.06,
        vy: dy / len * sp * 26 - 0.05 - Math.random() * 0.07,
        life: 520 + Math.random() * 420, age: 0,
        size: 1.6 + Math.random() * 2.4,
        color: Math.random() < 0.55 ? '246,178,54' : '255,214,120',
        type: Math.random() < 0.4 ? 'shard' : 'spark'
      });
    }
  }
  function spawnSparks(x, y, n, spread) {
    for (var i = 0; i < (n || 18); i++) {
      var a = Math.random() * Math.PI * 2, sp = 0.08 + Math.random() * 0.22;
      parts.push({
        x: x + (Math.random() - 0.5) * (spread || 20),
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.1,
        life: 500 + Math.random() * 400, age: 0,
        size: 1.4 + Math.random() * 2.2,
        color: Math.random() < 0.6 ? '96,196,226' : '250,196,72',
        type: 'spark'
      });
    }
  }
  function spawnDrops(x, y, n) {
    for (var i = 0; i < (n || 10); i++) {
      parts.push({
        x: x + (Math.random() - 0.5) * 26, y: y,
        vx: (Math.random() - 0.5) * 0.14, vy: 0.02 + Math.random() * 0.08,
        life: 700 + Math.random() * 300, age: 0,
        size: 1.6 + Math.random() * 1.8,
        color: '140,215,255', type: 'drop'
      });
    }
  }
  function updateParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'drop') p.vy += 0.0009 * dt;
      else p.vy += 0.00045 * dt;
      if (p.type === 'shard') p.vx *= 0.995;
    }
  }
  function drawParts(ctx) {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var a = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(' + p.color + ',.95)';
      ctx.shadowColor = 'rgba(' + p.color + ',.8)';
      ctx.shadowBlur = 8;
      if (p.type === 'shard') {
        ctx.translate(p.x, p.y); ctx.rotate(p.age / 90);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ pour */
  /* 물 높이를 '월드 y'로 돌려준다. 원기둥은 바닥이 y=0, 구는 중심이 y=0. */
  function waterLevelY(frac, kind) {
    if (kind === 'cylinder') return frac * 2;
    var R = 1, lo = 0, hi = 2 * R, mid, v;
    for (var i = 0; i < 40; i++) {
      mid = (lo + hi) / 2;
      v = (mid * mid * (3 * R - mid)) / (4 * R * R * R);
      if (v < frac) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2 - R;
  }
  function vesselClip(ctx, kind) {
    if (kind === 'cylinder') {
      var bot = circle3(1, 0, 64).map(P), top = circle3(1, 2, 64).map(P);
      pathFrom(ctx, hull(top.concat(bot)));
    } else {
      var c = P([0, 0, 0]);
      ctx.beginPath(); ctx.arc(c[0], c[1], V.s, 0, Math.PI * 2);
    }
  }

  function drawWater(ctx, kind, frac, t) {
    if (frac <= 0.002) return;
    var y = waterLevelY(frac, kind);
    var levelPx = P([0, y, 0])[1];
    var slosh = state.slosh || 0;

    ctx.save();
    vesselClip(ctx, kind); ctx.clip();

    var g = ctx.createLinearGradient(0, levelPx, 0, V.cy + V.s);
    g.addColorStop(0, 'rgba(150,220,255,.85)');
    g.addColorStop(0.45, 'rgba(86,178,240,.72)');
    g.addColorStop(1, 'rgba(52,140,215,.72)');
    ctx.fillStyle = g;
    ctx.fillRect(0, levelPx, V.w, V.h - levelPx);

    /* 수면 — 출렁임 */
    var rAt = (kind === 'cylinder') ? 1 : Math.sqrt(Math.max(0.001, 1 - y * y));
    var pts = [], N = 64;
    for (var i = 0; i < N; i++) {
      var th = i / N * Math.PI * 2;
      var wob = 1 + slosh * 0.035 * Math.sin(th * 3 + t / 210) + slosh * 0.02 * Math.sin(th * 5 - t / 160);
      pts.push(P([rAt * Math.cos(th) * wob, y + slosh * 0.012 * Math.sin(th * 2 + t / 180), rAt * Math.sin(th) * wob]));
    }
    pathFrom(ctx, pts);
    ctx.fillStyle = 'rgba(225,248,255,.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* 잔물결 */
    var ph = (t / 700) % 1;
    var cc = centroid(pts);
    ctx.beginPath();
    ctx.ellipse(cc[0], cc[1], rAt * V.s * (0.55 + 0.45 * ph), rAt * V.s * 0.15 * (0.55 + 0.45 * ph), 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - ph)) + ')';
    ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  function drawTicks(ctx, kind, w, h) {
    var marks = kind === 'cylinder' ? [1 / 3, 2 / 3] : [0.5];
    ctx.save();
    ctx.font = '600 9.5px system-ui, sans-serif';
    marks.forEach(function (f) {
      var y = waterLevelY(f, kind);
      var pt = P([0, y, 0]);
      var half = (kind === 'cylinder' ? V.s * 0.86 : V.s * 0.55);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(90,140,185,.4)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pt[0] - half, pt[1]); ctx.lineTo(pt[0] + half, pt[1]); ctx.stroke();
      ctx.fillStyle = 'rgba(80,120,160,.8)';
      ctx.fillText(kind === 'cylinder' ? (f === 1 / 3 ? '1/3' : '2/3') : '1/2', pt[0] + half + 4, pt[1] + 3);
    });
    ctx.restore();
  }

  function drawVesselBack(ctx, kind) {
    if (kind === 'sphere') {
      var c = P([0, 0, 0]), R = V.s;
      var g = ctx.createRadialGradient(c[0] - R * 0.35, c[1] - R * 0.4, R * 0.08, c[0], c[1], R * 1.12);
      g.addColorStop(0, 'rgba(255,255,255,.6)');
      g.addColorStop(0.6, 'rgba(150,205,240,.28)');
      g.addColorStop(1, 'rgba(130,190,230,.16)');
      ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      return;
    }
    var bot = circle3(1, 0, 64), top = circle3(1, 2, 64);
    var sil = hull(top.map(P).concat(bot.map(P)));
    pathFrom(ctx, sil);
    ctx.fillStyle = 'rgba(188,220,246,.38)';
    ctx.fill();
  }

  function drawVesselFront(ctx, kind) {
    if (kind === 'sphere') {
      var c = P([0, 0, 0]), R = V.s;
      ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(48,88,138,.95)'; ctx.lineWidth = 2.2; ctx.stroke();
      /* 입구 */
      ctx.beginPath();
      ctx.ellipse(c[0], c[1] - R * 0.985, R * 0.26, R * 0.095, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(126,172,212,.88)'; ctx.fill();
      ctx.strokeStyle = 'rgba(48,88,138,.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(c[0], c[1] - R * 0.985, R * 0.26, R * 0.095, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.strokeStyle = 'rgba(56,96,146,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      return;
    }
    var bot = circle3(1, 0, 64), top = circle3(1, 2, 64);
    var botP = bot.map(P), topP = top.map(P);
    var sil = hull(topP.concat(botP));
    strokeBody(ctx);
    pathFrom(ctx, sil); ctx.stroke();
    ctx.beginPath();
    topP.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(178,214,244,.5)'; ctx.fill();
    ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.8; ctx.stroke();
  }

  function drawCup(ctx, w, h, t, tilt) {
    var sc = Math.min(w, h);
    var r = sc * 0.072, H = sc * 0.19;
    var cx = Math.max(58, w * 0.12), cy = h * 0.78;
    floorShadow(ctx, cx, cy + H * 0.55 + 4, r * 1.5, r * 0.34);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    var rimY = -H * 0.45, apexY = H * 0.55;
    ctx.beginPath();
    ctx.moveTo(-r, rimY);
    ctx.lineTo(0, apexY);
    ctx.lineTo(r, rimY);
    ctx.ellipse(0, rimY, r, r * 0.3, 0, 0, Math.PI, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(190,232,255,.6)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(48,88,138,.85)';
    ctx.lineWidth = 1.7; ctx.stroke();

    /* 입구 */
    ctx.beginPath();
    ctx.ellipse(0, rimY, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(150,190,225,.72)'; ctx.fill();
    ctx.strokeStyle = 'rgba(60,100,145,.8)'; ctx.lineWidth = 1.4; ctx.stroke();

    /* 눈금 */
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, apexY - H * 0.34); ctx.lineTo(r * 0.55, apexY - H * 0.34);
    ctx.strokeStyle = 'rgba(90,140,185,.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    /* 라벨 */
    ctx.save();
    ctx.fillStyle = 'rgba(72,104,140,.9)';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('원뿔 컵', cx, cy + H * 0.55 + 22);
    ctx.textAlign = 'left';
    ctx.restore();

    if (tilt < -0.08) {
      var sx = cx + Math.sin(-tilt) * H * 0.9 + r * 0.8, sy = cy - H * 0.5;
      var tgt = state.round.vessel === 'sphere' ? P([0, 1, 0]) : P([0, 2, 0]);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + tgt[0]) / 2, sy - 22, tgt[0] - V.s * 0.04, tgt[1] + 4);
      ctx.strokeStyle = 'rgba(86,178,240,.9)';
      ctx.lineWidth = 3.4;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -(t / 26) % 12;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawGauge(ctx, w, h, t) {
    var gw = 104, gh = 88;
    var x = w - gw - 10, y = 10;
    ctx.save();
    roundRect(ctx, x, y, gw, gh, 11);
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    ctx.strokeStyle = 'rgba(120,155,195,.4)';
    ctx.lineWidth = 1;
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(72,104,140,.9)';
    ctx.font = '700 8.5px system-ui, sans-serif';
    ctx.fillText('부피 비 1 : 2 : 3', x + 10, y + 14);

    var caps = [1, 2, 3], labels = ['뿔', '구', '기둥'];
    var baseY = y + gh - 16, unitH = 14, bw = 12;
    var targetCap = state.round.vessel === 'sphere' ? 2 : 3;
    for (var i = 0; i < 3; i++) {
      var bx = x + 16 + i * 28;
      var barH = caps[i] * unitH;
      ctx.fillStyle = 'rgba(120,165,210,.16)';
      roundRect(ctx, bx, baseY - barH, bw, barH, 3); ctx.fill();
      var fill = Math.min(state.poured, caps[i]) * unitH;
      if (fill > 0) {
        var gg = ctx.createLinearGradient(0, baseY - fill, 0, baseY);
        gg.addColorStop(0, 'rgba(120,200,250,.95)');
        gg.addColorStop(1, 'rgba(52,140,215,.9)');
        ctx.fillStyle = gg;
        roundRect(ctx, bx, baseY - fill, bw, fill, 3); ctx.fill();
      }
      if (caps[i] === targetCap) {
        ctx.strokeStyle = 'rgba(206,132,14,' + (0.5 + 0.3 * Math.sin(t / 300)) + ')';
        ctx.lineWidth = 1.3;
        roundRect(ctx, bx - 2, baseY - barH - 2, bw + 4, barH + 4, 5); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(72,104,140,.9)';
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], bx + bw / 2, baseY + 12);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  }

  function drawOverflow(ctx, kind, w, h, t) {
    if (!state.spilled) return;
    var since = t - (state.overflowAt || 0);
    if (since > 1600) return;
    var a = clamp(1 - since / 1600, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(86,178,240,.9)';
    ctx.fillStyle = 'rgba(150,220,255,.75)';
    ctx.lineWidth = 2;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(228,84,116,.95)';
    ctx.fillText('넘침!', w - 74, 34);
    ctx.restore();
  }

  function drawPourScene(ctx, w, h, t) {
    var r = state.round;
    var kind = r.vessel;
    var pts = kind === 'cylinder'
      ? circle3(1, 0, 16).concat(circle3(1, 2, 16))
      : [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
    var hasGauge = (r.gauge || state.phase === 'result') && !r.ghost;
    layout(pts, r.ghost ? 0.62 : 0.53, 0.50, 0.5, Math.min(w, h) * 0.30);

    if (r.ghost === 'sphere') {
      ctx.save();
      ctx.translate(-V.s * 1.75, 0);
      ctx.globalAlpha = 0.6;
      var c = P([0, 0, 0]);
      ctx.beginPath(); ctx.arc(c[0], c[1], V.s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(150,205,240,.22)'; ctx.fill();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(56,96,146,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(72,104,140,.9)';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('구 하나 = 2컵', c[0], c[1] + V.s + 20);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    floorShadow(ctx, V.cx, V.cy + V.s * 1.02 + 8, V.s * 0.9, V.s * 0.18);
    drawVesselBack(ctx, kind);
    drawWater(ctx, kind, state.waterShown, t);
    drawVesselFront(ctx, kind);
    if (r.vessel === 'cylinder' && state.poured <= 3) drawTicks(ctx, kind, w, h);

    if (state.phase === 'result') {
      var ty = waterLevelY(state.lastTargetFrac || 1, kind);
      var tp = P([0, ty, 0]);
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(206,132,14,.9)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(tp[0] - V.s * 1.3, tp[1]);
      ctx.lineTo(tp[0] + V.s * 1.3, tp[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(206,132,14,.95)';
      ctx.font = '700 10.5px system-ui, sans-serif';
      ctx.fillText('목표', tp[0] + V.s * 1.32, tp[1] + 4);
      ctx.restore();
    }

    drawCup(ctx, w, h, t, state.cupTilt);
    if (state.phase === 'aim') hint(w, h, '화면을 꾹 눌러 물 붓기 · 떼면 멈춤', w < 460 ? 34 : 0);
    drawOverflow(ctx, kind, w, h, t);
    if (hasGauge) drawGauge(ctx, w, h, t);

    /* 컵 카운터 */
    ctx.save();
    var label = '물 ' + (Math.round(state.poured * 10) / 10) + '컵';
    ctx.font = '700 12px system-ui, sans-serif';
    var tw = ctx.measureText(label).width;
    roundRect(ctx, w - tw - 34, h - 40, tw + 22, 28, 8);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.strokeStyle = 'rgba(120,165,210,.3)';
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(72,104,140,.95)';
    ctx.fillText(label, w - tw - 23, h - 21);
    ctx.restore();
  }

  /* ------------------------------------------------------------------- net */
  function drawPiece(ctx, type, x, y, size, size2, on, t, flip) {
    ctx.save();
    ctx.translate(x, y);
    var stroke = on ? 'rgba(206,132,14,.95)' : 'rgba(110,150,190,.5)';
    var fill = on ? 'rgba(255,200,90,.35)' : 'rgba(118,168,214,.1)';
    ctx.setLineDash(on ? [] : [6, 6]);
    ctx.lineWidth = on ? 2 : 1.3;
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;

    if (type === 'rect') {
      ctx.beginPath(); ctx.rect(-size / 2, -size2 / 2, size, size2); ctx.fill(); ctx.stroke();
    } else if (type === 'circle') {
      ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (type === 'sector') {
      var R = size, ang = Math.PI * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, -Math.PI / 2 - ang / 2, -Math.PI / 2 + ang / 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2 - ang / 2, -Math.PI / 2 + ang / 2);
      ctx.strokeStyle = on ? 'rgba(206,132,14,.55)' : 'rgba(110,150,190,.35)'; ctx.stroke();
    } else if (type === 'square') {
      ctx.beginPath(); ctx.rect(-size / 2, -size / 2, size, size); ctx.fill(); ctx.stroke();
    } else {
      var s = size, hh = s * Math.sqrt(3) / 2;
      ctx.beginPath();
      if (flip === 1) { ctx.moveTo(-s / 2, -hh / 3); ctx.lineTo(s / 2, -hh / 3); ctx.lineTo(0, hh * 2 / 3); }
      else { ctx.moveTo(-s / 2, hh / 3); ctx.lineTo(s / 2, hh / 3); ctx.lineTo(0, -hh * 2 / 3); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function netLabel(ctx, txt, x, y, on) {
    ctx.save();
    ctx.fillStyle = on ? 'rgba(196,124,18,.95)' : 'rgba(110,145,185,.7)';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function drawNet(ctx, w, h, t) {
    var r = state.round, pieces = state.pieces;
    var cx = w * 0.52, cy = h * 0.5;
    var base = Math.min(w, h) * 0.27;

    ctx.save();
    ctx.translate(cx, cy);

    if (r.solid === 'cylinder') {
      var rectW = base * 2.1, rectH = base * 0.9;
      drawPiece(ctx, 'rect', 0, 0, rectW, rectH, pieces.rect >= 1, t);
      drawPiece(ctx, 'circle', 0, -rectH * 0.5 - base * 0.44, base * 0.44, null, pieces.circle >= 1, t);
      drawPiece(ctx, 'circle', 0, rectH * 0.5 + base * 0.44, base * 0.44, null, pieces.circle >= 2, t);
      netLabel(ctx, '옆면', 0, 4, pieces.rect >= 1);
      netLabel(ctx, '밑면', 0, -rectH * 0.5 - base * 0.44 - base * 0.44 - 7, pieces.circle >= 1);
      netLabel(ctx, '밑면', 0, rectH * 0.5 + base * 0.44 + base * 0.44 + 15, pieces.circle >= 2);
    } else if (r.solid === 'cone') {
      var R = base * 0.98;
      drawPiece(ctx, 'sector', 0, -base * 0.08, R, null, pieces.sector >= 1, t);
      drawPiece(ctx, 'circle', 0, base * 0.98, base * 0.36, null, pieces.circle >= 1, t);
      netLabel(ctx, '옆면 (부채꼴)', 0, -base * 0.55, pieces.sector >= 1);
      netLabel(ctx, '밑면', 0, base * 0.98 + base * 0.36 + 14, pieces.circle >= 1);
    } else if (r.solid === 'tetra') {
      var side = base * 0.8, hh = side * Math.sqrt(3) / 2;
      for (var i = 0; i < 4; i++) {
        var px = (i - 1.5) * side * 0.5;
        var py = (i % 2 ? -hh / 2 : hh / 2) * 0.95;
        drawPiece(ctx, 'triangle', px, py, side, null, pieces.triangle >= i + 1, t, i % 2 ? 1 : -1);
      }
      netLabel(ctx, '정삼각형 4장', 0, base * 1.05, pieces.triangle >= 4);
    } else if (r.solid === 'prism') {
      var rw = base * 0.62, rh = base * 1.05;
      for (var j = 0; j < 3; j++) {
        drawPiece(ctx, 'rect', (j - 1) * (rw + 3), 0, rw, rh, pieces.rect >= j + 1, t);
      }
      drawPiece(ctx, 'triangle', 0, -rh / 2 - base * 0.3, rw * 0.95, null, pieces.triangle >= 1, t, 1);
      drawPiece(ctx, 'triangle', 0, rh / 2 + base * 0.3, rw * 0.95, null, pieces.triangle >= 2, t, -1);
      netLabel(ctx, '옆면 3장', 0, 4, pieces.rect >= 3);
      netLabel(ctx, '밑면', 0, -rh / 2 - base * 0.3 - rw * 0.5, pieces.triangle >= 1);
      netLabel(ctx, '밑면', 0, rh / 2 + base * 0.3 + rw * 0.6, pieces.triangle >= 2);
    }
    ctx.restore();

    var extra = 0;
    Object.keys(pieces).forEach(function (k) {
      var need = 0;
      (r.pieces || []).forEach(function (p) { if (p.type === k) need = p.need; });
      extra += Math.max(0, pieces[k] - need);
    });
    if (extra > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(226,84,112,.98)';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText('남는 조각 ' + extra + '개', 16, 26);
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- icons */
  function drawTargetArt(kind, shape) {
    var cv = $('cv-target'), ctx = cv.getContext('2d');
    var r = cv.getBoundingClientRect();
    if (!r.width) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    var w = r.width, h = r.height, cx = w / 2, cy = h / 2;

    if (kind === 'shape') {
      ctx.save();
      shapePath(ctx, shape, cx, cy, Math.min(w, h) * 0.33);
      ctx.fillStyle = 'rgba(255,200,90,.35)';
      ctx.strokeStyle = 'rgba(206,132,14,.95)';
      ctx.lineWidth = 1.8;
      ctx.fill(); ctx.stroke();
      if (shape === 'bigCircle') {
        ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.12, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(206,132,14,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.restore();
    } else if (kind === 'vessel') {
      var s = Math.min(w, h) * 0.30;
      ctx.strokeStyle = 'rgba(48,88,138,.95)'; ctx.lineWidth = 1.8;
      ctx.fillStyle = 'rgba(150,205,240,.35)';
      if (shape === 'cylinder') {
        ctx.beginPath(); ctx.rect(cx - s, cy - s * 1.05, s * 2, s * 2.1); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy - s * 1.05, s, s * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy + s * 1.05, s, s * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx, cy, s * 1.02, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy - s * 1.02, s * 0.22, s * 0.08, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      var s2 = Math.min(w, h) * 0.30;
      ctx.strokeStyle = 'rgba(48,88,138,.95)'; ctx.lineWidth = 1.7;
      ctx.fillStyle = 'rgba(150,205,240,.3)';
      if (shape === 'cylinder') {
        ctx.beginPath(); ctx.rect(cx - s2, cy - s2, s2 * 2, s2 * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy - s2, s2, s2 * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (shape === 'cone') {
        ctx.beginPath(); ctx.moveTo(cx, cy - s2 * 1.2); ctx.lineTo(cx - s2, cy + s2); ctx.lineTo(cx + s2, cy + s2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy + s2, s2, s2 * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (shape === 'prism') {
        ctx.beginPath(); ctx.moveTo(cx, cy - s2 * 1.1); ctx.lineTo(cx + s2, cy + s2 * 0.4); ctx.lineTo(cx - s2, cy + s2 * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - s2 * 0.5, cy + s2 * 0.4); ctx.lineTo(cx - s2 * 0.5, cy + s2 * 1.2); ctx.lineTo(cx, cy + s2 * 1.5); ctx.lineTo(cx + s2 * 0.5, cy + s2 * 1.2); ctx.lineTo(cx + s2 * 0.5, cy + s2 * 0.4); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(cx, cy - s2 * 1.05); ctx.lineTo(cx + s2, cy + s2 * 0.6); ctx.lineTo(cx - s2, cy + s2 * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.setLineDash([3, 3]);
        ctx.moveTo(cx - s2 * 0.5, cy + s2 * 0.6); ctx.lineTo(cx, cy + s2 * 1.15); ctx.lineTo(cx + s2 * 0.5, cy + s2 * 0.6);
        ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }

  /* ------------------------------------------------------- 오개념 다이어그램 */
  function diagCtx() {
    var cv = $('cv-diag'), ctx = cv.getContext('2d');
    var r = cv.getBoundingClientRect();
    if (!r.width) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    return { ctx: ctx, w: r.width, h: r.height };
  }

  function dlabel(ctx, txt, x, y, color, align, size) {
    ctx.save();
    ctx.fillStyle = color || 'rgba(70,98,130,.9)';
    ctx.font = '700 ' + (size || 9.5) + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function miniSide(ctx, solid, x, y, w, h, cut, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = 'rgba(118,168,214,.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (solid === 'cylinder' || solid === 'prism') {
      ctx.rect(x - w / 2, y - h / 2, w, h);
    } else if (solid === 'cone') {
      ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w / 2, y + h / 2); ctx.lineTo(x - w / 2, y + h / 2); ctx.closePath();
    } else if (solid === 'frustum') {
      ctx.moveTo(x - w * 0.3, y - h / 2); ctx.lineTo(x + w * 0.3, y - h / 2);
      ctx.lineTo(x + w / 2, y + h / 2); ctx.lineTo(x - w / 2, y + h / 2); ctx.closePath();
    } else if (solid === 'sphere') {
      ctx.arc(x, y, Math.min(w, h) / 2, 0, Math.PI * 2);
    } else {
      ctx.rect(x - w / 2, y - h / 2, w, h);
    }
    ctx.fill(); ctx.stroke();

    /* 칼날 */
    ctx.beginPath();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(228,84,116,.95)';
    ctx.lineWidth = 1.4;
    if (cut === 'perp') { ctx.moveTo(x - w / 2 - 3, y + h * 0.08); ctx.lineTo(x + w / 2 + 3, y + h * 0.08); }
    else if (cut === 'axis') { ctx.moveTo(x, y - h / 2 - 3); ctx.lineTo(x, y + h / 2 + 3); }
    else if (cut === 'tilt') { ctx.moveTo(x - w / 2 - 3, y + h * 0.28); ctx.lineTo(x + w / 2 + 3, y - h * 0.28); }
    else if (cut === 'flat') { ctx.moveTo(x - w / 2 - 3, y + h * 0.25); ctx.lineTo(x + w / 2 + 3, y + h * 0.25); }
    else if (cut === 'edge') { ctx.moveTo(x, y - h / 2 - 3); ctx.lineTo(x, y + h / 2 + 3); }
    else if (cut === 'corner' || cut === 'mid6') { ctx.moveTo(x - w / 2 - 3, y + h * 0.32); ctx.lineTo(x + w / 2 + 3, y - h * 0.32); }
    else if (cut === 'base') { ctx.moveTo(x - w / 2 - 3, y + h * 0.1); ctx.lineTo(x + w / 2 + 3, y + h * 0.1); }
    else if (cut === 'center') { ctx.moveTo(x - w / 2 - 3, y); ctx.lineTo(x + w / 2 + 3, y); }
    else if (cut === 'off') { ctx.moveTo(x - w / 2 - 3, y - h * 0.26); ctx.lineTo(x + w / 2 + 3, y - h * 0.26); }
    else { ctx.moveTo(x - w / 2 - 3, y); ctx.lineTo(x + w / 2 + 3, y); }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawDiag(d) {
    var c = diagCtx();
    if (!c) return;
    var ctx = c.ctx, w = c.w, h = c.h;
    ctx.clearRect(0, 0, w, h);

    if (d.kind === 'cut') {
      var pw = w * 0.46;
      miniSide(ctx, d.solid, w * 0.25, h * 0.42, pw * 0.55, h * 0.52, d.targetCut, 'rgba(206,132,14,.9)');
      dlabel(ctx, '목표 · ' + (SHAPES[d.target] || {}).name, w * 0.25, h - 10, 'rgba(206,132,14,.95)');
      miniSide(ctx, d.solid, w * 0.74, h * 0.42, pw * 0.55, h * 0.52, d.gotCut, 'rgba(120,152,188,.9)');
      dlabel(ctx, '이번 칼날 · ' + (SHAPES[d.got] || {}).name, w * 0.74, h - 10, 'rgba(78,106,138,.9)');
      ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(60,100,145,.18)';
      ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 22); ctx.stroke(); ctx.restore();
    } else if (d.kind === 'ratio') {
      var items = [
        { k: 'cone', cap: 1, n: '원뿔', x: 0.17 },
        { k: 'sphere', cap: 2, n: '구', x: 0.5 },
        { k: 'cylinder', cap: 3, n: '원기둥', x: 0.83 }
      ];
      items.forEach(function (it) {
        var gx = w * it.x, top = 22, hgt = 36;
        var on = it.k === d.vessel;
        var col = on ? 'rgba(206,132,14,.95)' : 'rgba(60,120,170,.75)';
        ctx.save();
        ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        ctx.fillStyle = on ? 'rgba(255,196,70,.3)' : 'rgba(150,205,240,.22)';
        ctx.beginPath();
        if (it.k === 'cone') {
          ctx.moveTo(gx, top); ctx.lineTo(gx + 13, top + hgt); ctx.lineTo(gx - 13, top + hgt); ctx.closePath();
        } else if (it.k === 'sphere') {
          ctx.arc(gx, top + hgt / 2, 16, 0, Math.PI * 2);
        } else {
          ctx.rect(gx - 11, top, 22, hgt);
        }
        ctx.fill(); ctx.stroke();
        var uw = 9, gap = 3, total = it.cap * uw + (it.cap - 1) * gap;
        for (var u = 0; u < it.cap; u++) {
          var ux = gx - total / 2 + u * (uw + gap), uy = top + hgt + 10;
          ctx.fillStyle = on ? 'rgba(206,132,14,.8)' : 'rgba(60,150,215,.6)';
          ctx.fillRect(ux, uy, uw, 9);
        }
        ctx.fillStyle = on ? 'rgba(206,132,14,.98)' : 'rgba(70,98,130,.9)';
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.n + ' ' + it.cap + '컵', gx, h - 8);
        ctx.restore();
      });
    } else if (d.kind === 'great') {
      var gx = w * 0.3, gy = h * 0.46, gr = h * 0.35;
      ctx.save();
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx - gr, gy); ctx.lineTo(gx + gr, gy);
      ctx.strokeStyle = 'rgba(206,132,14,.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(gx, gy, gr, gr * 0.26, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(206,132,14,.5)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.ellipse(gx, gy - gr * 0.55, gr * 0.83, gr * 0.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(60,120,170,.75)'; ctx.stroke();
      ctx.restore();
      dlabel(ctx, '중심을 지나면 대원', w * 0.75, gy - 6, 'rgba(206,132,14,.95)', 'center', 10);
      dlabel(ctx, '비껴가면 작은 원', w * 0.75, gy + 12, 'rgba(78,106,138,.9)', 'center', 9);
    } else if (d.kind === 'cube') {
      var bx = w * 0.3, by = h * 0.48, bs = h * 0.56;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx - bs / 2, by - bs / 2); ctx.lineTo(bx + bs / 2, by - bs / 2);
      ctx.lineTo(bx + bs / 2, by + bs / 2); ctx.lineTo(bx - bs / 2, by + bs / 2); ctx.closePath();
      ctx.fillStyle = 'rgba(118,168,214,.12)';
      ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - bs / 2, by + bs * 0.18); ctx.lineTo(bx + bs / 2, by - bs * 0.28);
      ctx.strokeStyle = 'rgba(206,132,14,.95)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(206,132,14,.45)';
      ctx.beginPath(); ctx.moveTo(bx - bs / 2, by - bs / 2); ctx.lineTo(bx - bs / 2, by + bs / 2); ctx.stroke();
      ctx.restore();
      dlabel(ctx, '비스듬히 → 정삼각형', w * 0.72, by, 'rgba(206,132,14,.95)', 'center', 10);
      dlabel(ctx, '수평 → 정사각형', w * 0.72, by + 16, 'rgba(78,106,138,.9)', 'center', 9);
    } else if (d.kind === 'base') {
      var nx = w * 0.28, ny = h * 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(48,88,138,.85)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(nx - 34, ny - 12, 68, 24);
      ctx.beginPath(); ctx.arc(nx, ny - 26, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(nx, ny + 26, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,196,70,.45)';
      ctx.beginPath(); ctx.arc(nx, ny - 26, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(nx, ny + 26, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      dlabel(ctx, '원기둥 · 밑면 2개', nx, h - 8, 'rgba(206,132,14,.95)');

      var ox = w * 0.72, oy = h * 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(48,88,138,.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 26); ctx.arc(ox, oy - 4, 22, -Math.PI * 0.72, -Math.PI * 0.28); ctx.closePath();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(ox, oy + 24, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,196,70,.45)'; ctx.fill(); ctx.stroke();
      ctx.restore();
      dlabel(ctx, '원뿔 · 밑면 1개', ox, h - 8, 'rgba(206,132,14,.95)');
    } else if (d.kind === 'diam') {
      var dx = w * 0.3, dy = h * 0.48, dr = h * 0.32;
      ctx.save();
      ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(48,88,138,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx - dr, dy); ctx.lineTo(dx + dr, dy);
      ctx.strokeStyle = 'rgba(206,132,14,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + dr, dy);
      ctx.strokeStyle = 'rgba(226,84,112,.95)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
      dlabel(ctx, '지름 4', dx, dy - 7, 'rgba(206,132,14,.95)', 'center', 9);
      dlabel(ctx, '반지름 2', dx + dr / 2, dy + 13, 'rgba(226,84,112,.95)', 'center', 9.5);
      dlabel(ctx, 'πr² 의 r은 반지름', w * 0.74, dy, 'rgba(78,106,138,.9)', 'center', 10);
    }
  }

  /* --------------------------------------------------------------- title art */
  function drawTitleArt(t) {
    var cv = $('cv-title');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var r = cv.getBoundingClientRect();
    if (!r.width) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * dpr)) {
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);

    V.w = r.width; V.h = r.height;
    V.plain = true;
    var bob = Math.sin(t / 1400) * 4;
    var base = Math.min(r.width, r.height);
    V.s = base * 0.215;
    V.cx = r.width * 0.48;
    V.cy = r.height * 0.56 + bob;

    drawCylinder(ctx);
    /* 물 */
    var saveFrac = state.waterShown;
    state.waterShown = 0.66;
    drawWater(ctx, 'cylinder', 0.66, t);
    state.waterShown = saveFrac;

    /* 떠 있는 단면 디스크 */
    var dp = P([0, 2.55, 0]);
    ctx.save();
    ctx.translate(dp[0], dp[1] - 6 + bob * 0.6);
    var g = ctx.createLinearGradient(0, -18, 0, 18);
    g.addColorStop(0, 'rgba(255,206,96,.95)');
    g.addColorStop(1, 'rgba(232,164,52,.75)');
    ctx.beginPath(); ctx.ellipse(0, 0, base * 0.14, base * 0.055, 0, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(206,132,14,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();

    /* 칼날 */
    ctx.save();
    ctx.setLineDash([9, 8]);
    ctx.strokeStyle = 'rgba(236,110,140,.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r.width * 0.08, r.height * 0.72);
    ctx.lineTo(r.width * 0.94, r.height * 0.36);
    ctx.stroke();
    ctx.restore();

    /* 작은 원뿔 + 구 */
    var oldS = V.s, oldX = V.cx, oldY = V.cy;
    V.s = base * 0.115; V.cx = r.width * 0.86; V.cy = r.height * 0.70 + bob * 0.7;
    drawCone(ctx);
    V.s = base * 0.07; V.cx = r.width * 0.12; V.cy = r.height * 0.30 + bob * 0.4;
    drawSphere(ctx);
    V.s = oldS; V.cx = oldX; V.cy = oldY;
    V.plain = false;
  }

  /* ----------------------------------------------------------------- state */
  var state = {
    screen: 'title',
    mode: 'lesson',
    stageIdx: 0,
    rounds: [],
    roundIdx: 0,
    round: null,
    sel: 0,
    phase: 'aim',
    attempts: 0,
    poured: 0,
    level: 0,
    pouring: false,
    lastCupTick: 0,
    waterShown: 0,
    slosh: 0,
    spilled: false,
    fever: false,
    roundStart: 0,
    lastReport: 'lesson',
    lastEndlessKey: '',
    taDone: false,
    overflowAt: 0,
    lastTargetFrac: 1,
    pieces: {},
    folded: false,
    coeff: 0,
    cupTilt: 0,
    cupTiltTarget: 0,
    revealAt: 0,
    lastResult: null,
    shake: 0,
    stats: { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: 0, endedAt: 0 },
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: 3,
    tl: 0,
    tlMax: 0,
    save: null
  };

  function loadSave() { state.save = window.ArcadeSave.read(SAVE_KEY, SAVE_DEF); }
  function writeSave() { state.save.updatedAt = window.ArcadeSave.nowIso(); window.ArcadeSave.write(SAVE_KEY, state.save); }

  /* ------------------------------------------------------------------ flow */
  function show(name) {
    state.screen = name;
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) {
      s.classList.toggle('on', s.getAttribute('data-screen') === name);
    });
    document.body.setAttribute('data-screen', name);
    if (name === 'play') setTimeout(function () { draw(now()); }, 0);
  }

  function goTitle() {
    var st = state.save.stage;
    var started = st > 1 || state.save.best.grade !== '-' || (state.save.best.endless || 0) > 0;
    $('btn-continue').style.display = (started && st <= STAGES.length && state.save.stage <= STAGES.length) ? '' : 'none';
    var bits = [];
    if (state.save.best.grade !== '-') bits.push('수업 모드 ' + state.save.best.grade + '등급');
    if ((state.save.best.ta || 0) > 0) bits.push('60초 최고 ' + state.save.best.ta + '점');
    if ((state.save.best.endless || 0) > 0) bits.push('무한 모드 ' + state.save.best.endless + '점');
    $('title-best').textContent = bits.length ? '내 기록 · ' + bits.join(' · ') : '아직 기록이 없어요';
    $('record-ribbon').classList.remove('on');
    show('title');
  }

  function startLesson(resume) {
    state.mode = 'lesson';
    state.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    state.stageIdx = resume ? clamp(state.save.stage - 1, 0, STAGES.length - 1) : 0;
    state.score = 0; state.streak = 0; state.bestStreak = 0;
    state.save.stage = Math.min(state.save.stage, STAGES.length);
    openIntro();
  }

  function openIntro() {
    var st = STAGES[state.stageIdx];
    $('intro-badge').textContent = st.badge;
    $('intro-name').textContent = st.name;
    $('intro-concept').innerHTML = st.concept;
    $('intro-text').innerHTML = st.intro;
    $('intro-tip').innerHTML = st.tip;
    $('intro-rounds').textContent = st.rounds.length + '문제 · ' + (st.minutes || '3분');
    $('intro-step').textContent = (state.stageIdx + 1) + ' / ' + STAGES.length;
    var dots = '';
    STAGES.forEach(function (s, i) {
      dots += '<span class="idot' + (i < state.stageIdx ? ' done' : (i === state.stageIdx ? ' on' : '')) + '"></span>';
    });
    $('intro-dots').innerHTML = dots;
    $('btn-intro-go').textContent = state.stageIdx === 0 ? '튜토리얼 시작' : '스테이지 시작';
    show('intro');
  }

  function beginStage() {
    var st = STAGES[state.stageIdx];
    state.rounds = st.rounds.slice();
    state.roundIdx = 0;
    var ps = state.stats.perStage.filter(function (p) { return p.idx === state.stageIdx; })[0];
    if (!ps) {
      ps = {
        idx: state.stageIdx, badge: st.badge,
        name: st.name.replace(/^[^·]*·\s*/, ''),
        total: state.rounds.length, firstTry: 0
      };
      state.stats.perStage.push(ps);
    }
    show('play');
    startRound();
  }

  function startRound() {
    state.round = state.rounds[state.roundIdx];
    state.sel = 0;
    state.phase = 'aim';
    state.attempts = 0;
    state.poured = 0;
    state.level = 0;
    state.pouring = false;
    state.lastCupTick = 0;
    state.roundStart = now();
    state.waterShown = 0;
    state.slosh = 0;
    state.spilled = false;
    state.pieces = {};
    state.folded = false;
    state.coeff = 0;
    state.cupTilt = 0;
    state.cupTiltTarget = 0;
    state.revealAt = 0;
    state.lastResult = null;
    state.shake = 0;
    parts.length = 0;

    var r = state.round;
    if (r.mode === 'net') (r.pieces || []).forEach(function (p) { state.pieces[p.type] = 0; });
    state.tlMax = 0;
    if (state.mode === 'endless') {
      state.tlMax = Math.max(11000, 24000 - state.roundIdx * 1100);
      state.tl = state.tlMax;
      if (state.roundIdx > 0 && state.roundIdx % 4 === 0) { toast('속도 상승! 판정이 빨라집니다'); A.speedup(); }
    } else if (state.mode === 'timeattack') {
      state.tlMax = 60000;
    }

    $('prompt').innerHTML = r.prompt || '';
    var badge = state.mode === 'lesson' ? STAGES[state.stageIdx].badge
      : (state.mode === 'endless' ? '∞' : (state.mode === 'timeattack' ? '⏱' : '★'));
    var nm = state.mode === 'lesson' ? STAGES[state.stageIdx].name
      : (state.mode === 'endless' ? '무한 모드' : (state.mode === 'timeattack' ? '60초 타임어택' : '챌린지 모드'));
    $('hud-badge').textContent = badge;
    $('hud-name').textContent = nm;
    renderDots();
    updateHud();
    renderTarget();
    renderControls();
    setFeedback('', '');
    document.body.classList.remove('is-result');
    syncFever();
  }

  function renderDots() {
    if (state.mode === 'timeattack') {
      $('hud-dots').innerHTML = '';
      $('hud-prog').textContent = '정답 ' + state.stats.correct;
      return;
    }
    var n = state.rounds.length, out = '';
    for (var i = 0; i < n; i++) {
      out += '<span class="pdot' + (i < state.roundIdx ? ' done' : (i === state.roundIdx ? ' on' : '')) + '"></span>';
    }
    $('hud-dots').innerHTML = out;
    var done = 0;
    for (var s = 0; s < state.stageIdx; s++) done += STAGES[s].rounds.length;
    var total = state.mode === 'lesson' ? D.TOTAL_ROUNDS : 5;
    var cur = state.mode === 'lesson' ? done + state.roundIdx + 1 : state.roundIdx + 1;
    $('hud-prog').textContent = state.mode === 'lesson'
      ? '전체 ' + cur + ' / ' + total
      : (state.mode === 'endless' ? '라운드 ' + cur : '함정 ' + cur + ' / 5');
  }

  function updateHud() {
    $('hud-score').textContent = state.score;
    var x = $('hud-extra');
    if (state.mode === 'endless') {
      x.innerHTML = '<span class="hl">콤보 ×' + Math.max(1, state.streak) + '</span> · ' + '♥'.repeat(Math.max(0, state.lives));
      x.style.display = '';
    } else if (state.mode === 'challenge') {
      x.innerHTML = '기회 ' + '♥'.repeat(Math.max(0, state.lives));
      x.style.display = '';
    } else if (state.mode === 'timeattack') {
      var secs = (state.tl / 1000);
      x.innerHTML = '<span class="hl">⏱ ' + secs.toFixed(1) + 's</span>';
      x.style.display = '';
      $('hud-prog').textContent = '정답 ' + state.stats.correct;
    } else {
      x.style.display = 'none';
    }
  }

  function renderTarget() {
    var r = state.round, card = $('target-card');
    card.style.display = '';
    if (r.mode === 'slice') {
      $('tc-cap').textContent = '목표 단면';
      $('tc-name').textContent = SHAPES[r.target].name;
      drawTargetArt('shape', r.target);
    } else if (r.mode === 'pour') {
      $('tc-cap').textContent = '목표';
      $('tc-name').textContent = r.vessel === 'sphere' ? (r.ghost ? '구 절반' : '구 그릇') : (r.ghost ? '구 하나만큼' : '원기둥 그릇');
      drawTargetArt('vessel', r.vessel);
    } else {
      $('tc-cap').textContent = '목표';
      $('tc-name').textContent = r.solid === 'cylinder' ? '원기둥 전개도'
        : r.solid === 'cone' ? '원뿔 전개도'
          : r.solid === 'prism' ? '삼각기둥 전개도' : '정사면체 전개도';
      drawTargetArt('solid', r.solid);
    }
  }

  /* --------------------------------------------------------------- controls */
  function renderControls() {
    var r = state.round, c = $('controls');
    if (r.mode === 'slice') {
      var cutBtns = r.cuts.map(function (cut, i) {
        return '<button class="cut-btn' + (i === state.sel ? ' on' : '') + '" data-act="cut" data-i="' + i + '" type="button">' +
          '<span class="num">' + (i + 1) + '</span>' + cut.name + '</button>';
      }).join('');
      c.innerHTML =
        '<div class="cut-row">' + cutBtns + '</div>' +
        '<button class="btn primary big" data-act="commit" id="btn-commit" type="button">베기 <span class="k">Enter</span></button>';
    } else if (r.mode === 'pour') {
      c.innerHTML =
        '<div class="pour-row">' +
          '<button class="btn primary big" data-act="pour" id="btn-pour" type="button">한 컵 붓기 <span class="k">Space</span></button>' +
          '<button class="btn ghost" data-act="undo" type="button">한 컵 빼기</button>' +
          '<button class="btn amber" data-act="commit" id="btn-commit" type="button">그만 · 확인</button>' +
        '</div>';
    } else {
      var cards = (r.pieces || []).map(function (p) {
        var ic = p.type === 'circle' ? '●' : p.type === 'rect' ? '▭' : p.type === 'sector' ? '◔' : p.type === 'triangle' ? '△' : '■';
        return '<div class="piece' + (state.pieces[p.type] > 0 ? ' live' : '') + '">' +
          '<span class="pc-ic">' + ic + '</span>' +
          '<span class="pc-lb">' + p.label + '</span>' +
          '<span class="pc-ctl">' +
            '<button data-act="minus" data-type="' + p.type + '" type="button" aria-label="' + p.label + ' 빼기">−</button>' +
            '<b>' + (state.pieces[p.type] || 0) + '</b>' +
            '<button data-act="plus" data-type="' + p.type + '" type="button" aria-label="' + p.label + ' 더하기">+</button>' +
          '</span></div>';
      }).join('');
      c.innerHTML =
        '<div class="piece-row">' + cards + '</div>' +
        '<button class="btn primary big" data-act="fold" id="btn-commit" type="button">접기 <span class="k">Enter</span></button>' +
        '<div class="area-row" style="display:none">' +
          '<span class="ar-lb">겉넓이</span>' +
          '<button class="step" data-act="minus-area" type="button">−</button>' +
          '<b class="ar-val">0π</b>' +
          '<button class="step" data-act="plus-area" type="button">+</button>' +
          '<button class="btn primary" data-act="commit-area" type="button">확인</button>' +
        '</div>';
    }
  }

  function setFeedback(html, cls, diag) {
    var f = $('feedback');
    $('fb-body').innerHTML = html || '';
    f.className = 'feedback' + (cls ? ' ' + cls : '');
    f.style.visibility = html ? 'visible' : 'hidden';
    var d = $('cv-diag');
    if (diag) {
      d.style.display = 'block';
      requestAnimationFrame(function () { drawDiag(diag); });
    } else {
      d.style.display = 'none';
    }
  }

  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function popCombo(n) {
    var el = $('combo-pop');
    el.textContent = '콤보 ×' + n + '!';
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  /* ---------------------------------------------------------------- judge */
  var SEC = {
    cylinder: { perp: 'circle', axis: 'rect', tilt: 'ellipse' },
    cone: { perp: 'circle', axis: 'isoTriangle', tilt: 'ellipse' },
    frustum: { perp: 'circle', axis: 'trapezoid', tilt: 'ellipse' },
    sphere: { center: 'bigCircle', off: 'circle' },
    cube: { flat: 'square', edge: 'rect', corner: 'triangle', mid6: 'hexagon' },
    prism: { base: 'triangle', vert: 'rect' }
  };

  function registerAttempt() { state.attempts++; state.stats.attempts++; }
  function registerMiss(code) {
    state.stats.misses[code] = (state.stats.misses[code] || 0) + 1;
    state.save.misses[code] = (state.save.misses[code] || 0) + 1;
    writeSave();
  }
  function speedActive() {
    if (state.mode === 'challenge') return true;
    if (state.mode === 'lesson') return !STAGES[state.stageIdx].tutorial;
    return false;
  }
  function speedBonus() {
    if (!speedActive() || state.phase !== 'aim') return 0;
    var el = now() - (state.roundStart || now());
    return Math.max(0, Math.round(150 * (1 - el / 11000)));
  }
  function feverOn() { return state.streak >= 3; }
  function isRapid() { return state.mode === 'endless' || state.mode === 'challenge' || state.mode === 'timeattack'; }
  function syncFever() {
    var on = feverOn() && state.mode !== 'title' && state.screen === 'play';
    $('fever-badge').classList.toggle('on', on);
    document.body.classList.toggle('fever', on);
    if (on && !state.fever) { state.fever = true; A.fever(); toast('🔥 피버! 정답마다 점수 2배'); }
    if (!on && state.fever) { state.fever = false; if (state.screen === 'play') A.feverOff(); }
  }
  function award(firstTime, base, speed) {
    if (firstTime) {
      state.stats.firstTry++;
      var ps = state.stats.perStage[state.stats.perStage.length - 1];
      if (ps) ps.firstTry++;
      var mult = feverOn() ? 2 : 1;
      state.score += Math.round((base + state.streak * 10) * mult) + (speed || 0) +
        (state.mode === 'endless' ? Math.floor(state.tl / 400) : 0);
      state.streak++;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if ((state.mode === 'endless' || state.mode === 'timeattack') && state.streak >= 2) popCombo(state.streak);
    } else {
      state.score += Math.round(base * 0.4);
    }
    syncFever();
    updateHud();
  }

  function commitSlice() {
    if (state.phase !== 'aim') return;
    var r = state.round;
    var cut = r.cuts[state.sel];
    var shape = SEC[r.solid][cut.id];
    registerAttempt();
    state.lastResult = shape;
    state.speedAtCommit = state.attempts === 1 ? speedBonus() : 0;
    state.phase = 'cutting';
    state.cutAt = now();
    state.revealAt = now();
    state.shake = 0;
    A.slice();
    spawnShards(section3D(r.solid, cut.id), 10);

    setTimeout(function () {
      state.phase = 'result';
      document.body.classList.add('is-result');
      var ok = shape === r.target;
      state.ok = ok;
      if (ok) {
        state.stats.correct++;
        var spd = state.speedAtCommit || 0;
        award(state.attempts === 1, 120, spd);
        A.correct(state.streak);
        setFeedback('<b>맞았습니다 — ' + SHAPES[shape].name + (spd > 0 ? ' · <span style="color:#b06f00">스피드 +' + spd + '</span>' : '') + '</b><p>' + (r.win || '') + '</p>' +
          (r.credit ? '<p class="cr">' + r.credit + '</p>' : '') +
          '<button class="btn primary small nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + ' <span class="k">Enter</span></button>', 'good');
      } else {
        registerMiss(r.miss);
        state.streak = 0;
        syncFever();
        var note = (r.notes && r.notes[shape]) ? r.notes[shape] : '칼날 방향을 바꿔 다시 세워 보세요.';
        A.wrong();
        setFeedback('<b>단면이 ' + SHAPES[shape].name + '이 나왔어요</b><p>' + note + '</p>' +
          '<button class="btn small nx" data-act="retry" type="button">다시 베기 <span class="k">R</span></button>', 'bad',
          { kind: 'cut', solid: r.solid, target: r.target, got: shape, targetCut: cutIdForShape(r, r.target, true), gotCut: cut.id });
      }
      updateHud();
      if (isRapid()) onModeResult(ok);
    }, 700);
  }

  function cutIdForShape(r, shape, fallback) {
    for (var i = 0; i < r.cuts.length; i++) {
      if (SEC[r.solid][r.cuts[i].id] === shape) return r.cuts[i].id;
    }
    return fallback ? r.cuts[0].id : '';
  }

  function commitPour() {
    if (state.phase !== 'aim') return;
    var r = state.round;
    registerAttempt();
    state.speedAtCommit = state.attempts === 1 ? speedBonus() : 0;
    state.phase = 'result';
    document.body.classList.add('is-result');
    var cap = r.vessel === 'sphere' ? 2 : 3;
    var targetFrac = r.answer / cap;
    state.lastTargetFrac = targetFrac;
    var level = clamp(state.level, 0, 1.2);
    var diff = level - targetFrac;
    var ok = level <= 1.004 && Math.abs(diff) <= 0.08;
    state.ok = ok;
    if (ok) {
      state.stats.correct++;
      var spd2 = state.speedAtCommit || 0;
      award(state.attempts === 1, 120, spd2);
      A.correct(state.streak);
      var lvl = Math.min(1, level);
      spawnSparks(P([0, waterLevelY(lvl, r.vessel), 0])[0],
        P([0, waterLevelY(lvl, r.vessel), 0])[1], 26, V.s * 0.9);
      setFeedback('<b>적중! ' + (Math.round(level * cap * 10) / 10) + '컵' + (spd2 > 0 ? ' · <span style="color:#b06f00">스피드 +' + spd2 + '</span>' : '') + '</b><p>' + (r.win || '') + '</p>' +
        '<button class="btn primary small nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + ' <span class="k">Enter</span></button>', 'good');
    } else {
      registerMiss(r.miss);
      state.streak = 0;
      syncFever();
      var over = level > targetFrac + 0.08 || level > 1.004;
      var msg = over ? (r.over || '넘쳤어요!') : (r.under || '조금 더 부어야 해요.');
      if (over) { state.spilled = true; state.overflowAt = now(); A.overflow(); }
      else A.wrong();
      setFeedback('<b>' + (over ? '넘쳤어요' : '아직 덜 찼어요') + ' — ' + (Math.round(level * cap * 10) / 10) + '컵</b><p>' + msg + '</p>' +
        '<button class="btn small nx" data-act="retry" type="button">다시 붓기 <span class="k">R</span></button>', 'bad',
        { kind: 'ratio', vessel: r.vessel });
    }
    updateHud();
    if (isRapid()) onModeResult(ok);
  }

  function commitFold() {
    if (state.phase !== 'aim') return;
    var r = state.round;
    registerAttempt();
    state.speedAtCommit = state.attempts === 1 ? speedBonus() : 0;
    var ok = true;
    (r.pieces || []).forEach(function (p) {
      if ((state.pieces[p.type] || 0) !== p.need) ok = false;
    });
    if (!ok) {
      var cNeed = 0;
      (r.pieces || []).forEach(function (p) { if (p.type === 'circle') cNeed = p.need; });
      var extraCircle = (state.pieces.circle || 0) !== cNeed;
      registerMiss(extraCircle ? 'base-count' : r.miss);
      state.streak = 0;
      syncFever();
      A.wrong();
      var msg;
      if (r.solid === 'cone' && cNeed === 1 && (state.pieces.circle || 0) >= 2) msg = '원뿔의 밑면은 <b>1개</b>예요. 밑면 2개는 원기둥입니다.';
      else if (r.solid === 'cylinder' && cNeed === 2 && (state.pieces.circle || 0) === 1) msg = '원기둥은 위아래 <b>밑면이 2개</b>. 원 하나가 모자랍니다.';
      else if (r.solid === 'prism') msg = '삼각기둥은 삼각형 2장(밑면) + 직사각형 3장(옆면)입니다.';
      else msg = '조각의 모양과 개수를 다시 세어 보세요.';
      setFeedback('<b>전개도가 맞지 않아요</b><p>' + msg + '</p>' +
        '<button class="btn small nx" data-act="unfold" type="button">다시 맞추기</button>', 'bad',
        { kind: (r.solid === 'cylinder' || r.solid === 'cone') ? 'base' : null });
      return;
    }
    A.fold();
    state.folded = true;
    state.phase = 'folded';
    document.body.classList.add('is-result');
    if (r.area) {
      setFeedback('<b>전개도 완성</b><p>' + (r.area.given || '') + ' — 이제 겉넓이를 π 단위로 맞춰 보세요.</p>', 'good');
      var ar = document.querySelector('.area-row');
      if (ar) ar.style.display = 'flex';
      var fb = $('btn-commit');
      if (fb) fb.style.display = 'none';
      state.coeff = 0;
      updateArea();
    } else {
      state.stats.correct++;
      award(state.attempts === 1, 120, state.attempts === 1 ? (state.speedAtCommit || 0) : 0);
      A.correct(state.streak);
      setFeedback('<b>맞았습니다 — ' + (r.solid === 'tetra' ? '정사면체' : '삼각기둥') + '</b><p>' + (r.win || '') + '</p>' +
        (r.credit ? '<p class="cr">' + r.credit + '</p>' : '') +
        '<button class="btn primary small nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + '</button>', 'good');
      updateHud();
      if (isRapid()) onModeResult(true);
    }
  }

  function commitArea() {
    var r = state.round;
    if (state.phase !== 'folded') return;
    registerAttempt();
    if (state.coeff === r.area.answer) {
      state.phase = 'result';
      document.body.classList.add('is-result');
      state.ok = true;
      state.stats.correct++;
      award(state.attempts === 1, 120, state.attempts === 1 ? (state.speedAtCommit || 0) : 0);
      A.correct(state.streak);
      setFeedback('<b>맞았습니다 — ' + r.area.answer + 'π</b><p>' + (r.win || '') + '</p>' +
        (r.area.eq ? '<p class="cr">' + r.area.eq + ' = ' + r.area.answer + 'π</p>' : '') +
        '<button class="btn primary small nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + ' <span class="k">Enter</span></button>', 'good');
      updateHud();
      if (isRapid()) onModeResult(true);
    } else {
      registerMiss(r.miss);
      state.streak = 0;
      syncFever();
      A.wrong();
      var msg = r.miss === 'radius-diameter'
        ? (r.diameter ? '지름 ' + r.diameter + '의 반지름은 <b>' + (r.diameter / 2) + '</b>. πr²에는 반지름을 넣어요.' : '반지름을 다시 확인하세요.')
        : '밑면의 개수를 다시 세어 보고, 밑면 + 옆면을 더해 보세요.';
      setFeedback('<b>' + state.coeff + 'π 는 아니에요</b><p>' + msg + '</p>' +
        '<button class="btn small nx" data-act="retry-area" type="button">다시 계산</button>', 'bad',
        { kind: r.miss === 'radius-diameter' ? 'diam' : 'base' });
    }
  }

  function onModeResult(ok) {
    var nx = document.querySelector('[data-act="next"]');
    if (nx) nx.style.display = 'none';
    if (state.mode === 'timeattack') {
      if (!ok) state.tl = Math.max(0, state.tl - 3000);
      setTimeout(nextRound, ok ? 720 : 950);
      return;
    }
    if (state.mode === 'endless') {
      if (!ok) {
        state.lives--;
        updateHud();
        if (state.lives <= 0) { setTimeout(endlessEnd, 1500); return; }
        setTimeout(nextRound, 1500);
      } else {
        setTimeout(nextRound, 1000);
      }
    } else {
      if (!ok) {
        state.lives = 0; updateHud();
        setTimeout(function () { challengeEnd(false); }, 1500);
      } else {
        setTimeout(nextRound, 1000);
      }
    }
  }

  function isLastRound() { return state.roundIdx >= state.rounds.length - 1; }

  function nextRound() {
    if (state.screen !== 'play') return;
    if (state.mode === 'timeattack' && state.taDone) return;
    if (state.mode === 'lesson') {
      if (isLastRound()) { stageClear(); return; }
      state.roundIdx++; startRound(); return;
    }
    if (state.mode === 'endless') {
      state.roundIdx++;
      state.rounds[state.roundIdx] = makeEndlessRound();
      startRound(); return;
    }
    if (state.mode === 'timeattack') {
      state.roundIdx++;
      state.rounds[state.roundIdx] = makeTARound();
      startRound(); return;
    }
    if (isLastRound()) { challengeEnd(true); return; }
    state.roundIdx++; startRound();
  }

  function stageClear() {
    var st = STAGES[state.stageIdx];
    var ps = state.stats.perStage[state.stats.perStage.length - 1];
    state.save.stage = Math.max(state.save.stage, Math.min(STAGES.length + 1, state.stageIdx + 2));
    writeSave();
    A.clear();

    $('clear-badge').textContent = st.badge;
    $('clear-title').textContent = st.name.replace(/^[^·]*·\s*/, '') + ' 클리어';
    $('clear-conc').innerHTML = st.concept;
    $('clear-stat').innerHTML = '이번 스테이지 첫 시도 정답 <b>' + (ps ? ps.firstTry : 0) + ' / ' + (ps ? ps.total : 0) + '</b><br>누적 점수 ' + state.score;
    $('clear-credit').innerHTML = st.credit ? st.credit : '';
    var last = state.stageIdx >= STAGES.length - 1;
    $('btn-clear-next').textContent = last ? '수업 마무리 리포트' : '다음 스테이지 →';
    show('clear');
  }

  /* ------------------------------------------------------------ end screens */
  function gradeFor(firstTry, total, misses) {
    var p = total ? firstTry / total : 0;
    var m = 0;
    Object.keys(misses).forEach(function (k) { m += misses[k]; });
    if (p >= 0.9 && m <= 1) return 'S';
    if (p >= 0.75) return 'A';
    if (p >= 0.55) return 'B';
    return 'C';
  }

  function missArr() {
    return Object.keys(state.stats.misses).map(function (code) {
      return { code: code, count: state.stats.misses[code], label: (MISS[code] || {}).label || code, note: (MISS[code] || {}).note || '' };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function showReport() {
    var st = state.stats;
    st.endedAt = now();
    var nonTut = st.perStage.filter(function (p) { return p.idx > 0; });
    var pool = nonTut.length ? nonTut : st.perStage;
    var ntFirst = pool.reduce(function (a, p) { return a + p.firstTry; }, 0);
    var ntTotal = pool.reduce(function (a, p) { return a + p.total; }, 0);
    var grade = gradeFor(ntFirst, ntTotal, st.misses);
    var misses = missArr();

    var clearedIdx = Math.min(state.stageIdx, STAGES.length - 1);
    var cleared = STAGES[clearedIdx];
    var data = {
      grade: grade,
      accuracy: ntTotal ? ntFirst / ntTotal : 0,
      firstTry: ntFirst,
      totalRounds: ntTotal,
      clearedLabel: cleared.badge + ' ' + cleared.name,
      elapsedMs: st.endedAt - (st.startedAt || st.endedAt),
      stages: st.perStage.map(function (p) {
        return { badge: STAGES[p.idx].badge, name: p.name, total: p.total, firstTry: p.firstTry };
      }),
      misses: misses,
      teacherLine: misses.length ? (MISS[misses[0].code] || {}).line || '' : '오늘은 단면과 부피 비를 모두 정확히 짚었습니다. 다음 단원으로 넘어가도 좋아요.',
      modeLabel: '수업 모드 · 6스테이지 · ' + D.TOTAL_ROUNDS + '문제',
      title: '수업 마무리 리포트'
    };

    var best = state.save.best;
    if (data.accuracy > (best.accuracy || 0) || best.grade === '-') {
      best.accuracy = data.accuracy;
      best.grade = data.grade;
      best.score = Math.max(best.score || 0, state.score);
      writeSave();
    }
    window.ArcadeReport.mount($('report-mount'), data);
    $('btn-teacher').style.display = '';
    state.lastReport = 'lesson';
    $('report-best').textContent = '이 기기 최고 기록 · ' + state.save.best.grade + '등급 / 무한 모드 ' + (state.save.best.endless || 0) + '점';
    $('record-ribbon').classList.remove('on');
    show('report');
  }

  function endlessEnd() {
    var best = state.save.best;
    var isNew = state.score > (best.endless || 0);
    if (isNew) { best.endless = state.score; writeSave(); A.record(); }
    A.clear();
    var rounds = state.roundIdx + (state.roundIdx > 0 ? 0 : 0);
    var data = {
      grade: gradeFor(Math.max(0, rounds), Math.max(1, rounds + 1), state.stats.misses),
      accuracy: Math.min(1, rounds / Math.max(1, rounds + 1)),
      firstTry: rounds, totalRounds: rounds + 1,
      clearedLabel: '무한 모드 ' + rounds + '라운드',
      elapsedMs: now() - (state.stats.startedAt || now()),
      stages: [],
      misses: missArr(),
      teacherLine: '무한 모드 ' + state.score + '점' + (isNew ? ' — 개인 최고 기록 갱신!' : '') + '. 최고 콤보 ×' + state.bestStreak + '. 같은 개념을 더 빠르게 다시 쓰는 연습입니다.',
      modeLabel: '무한 모드 · 콤보 ×' + state.bestStreak,
      title: '무한 모드 결과'
    };
    window.ArcadeReport.mount($('report-mount'), data);
    state.lastReport = 'endless';
    $('btn-teacher').style.display = '';
    $('report-best').textContent = '무한 모드 최고 ' + (state.save.best.endless || 0) + '점';
    $('record-ribbon').classList.toggle('on', isNew);
    show('report');
  }

  function challengeEnd(win) {
    var cleared = win ? 5 : state.roundIdx;
    var grade = win ? 'S' : (state.roundIdx >= 3 ? 'A' : (state.roundIdx >= 2 ? 'B' : 'C'));
    A.clear();
    var data = {
      grade: grade,
      accuracy: cleared / 5,
      firstTry: cleared, totalRounds: 5,
      clearedLabel: '챌린지 ' + cleared + ' / 5',
      elapsedMs: now() - (state.stats.startedAt || now()),
      stages: [],
      misses: missArr(),
      teacherLine: win ? '함정 5개를 실수 없이 통과했습니다 — S등급.' : '챌린지는 실수 1회에 끝납니다. 같은 함정을 한 번 더 확인하고 다시 도전해 보세요.',
      modeLabel: '챌린지 모드 · 실수 1회 종료',
      title: '챌린지 모드 결과'
    };
    window.ArcadeReport.mount($('report-mount'), data);
    state.lastReport = 'challenge';
    $('btn-teacher').style.display = '';
    $('report-best').textContent = '챌린지 · ' + (win ? 'S등급 달성' : cleared + '라운드 통과');
    $('record-ribbon').classList.remove('on');
    show('report');
  }

  /* ------------------------------------------------------- 60초 타임어택 */
  var TA_POOL = null;
  function taPool() {
    if (TA_POOL) return TA_POOL;
    TA_POOL = [];
    STAGES.forEach(function (st) {
      st.rounds.forEach(function (r) { if (r.mode !== 'net') TA_POOL.push(r); });
    });
    return TA_POOL;
  }
  function taKey(t) { return t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '') + ':' + (t.cuts ? t.cuts.length : 0); }
  function makeTARound() {
    var pool = taPool();
    var t = pool[Math.floor(Math.random() * pool.length)];
    for (var i = 0; i < 7 && state.lastTAKey === taKey(t); i++) t = pool[Math.floor(Math.random() * pool.length)];
    state.lastTAKey = taKey(t);
    return JSON.parse(JSON.stringify(t));
  }
  function taGrade(sc) {
    if (sc >= 4000) return 'S+';
    if (sc >= 2800) return 'S';
    if (sc >= 1800) return 'A';
    if (sc >= 1000) return 'B';
    return 'C';
  }
  function dateStr() {
    var d = new Date();
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }
  function mountCert(d) {
    $('record-ribbon').classList.remove('on');
    $('report-mount').innerHTML =
      '<div class="cert">' +
        (d.isNew ? '<div class="cert-new">NEW</div>' : '') +
        '<div class="cert-top"><span>60초 타임어택</span></div>' +
        '<div class="cert-grade" data-grade="' + d.grade + '">' + d.grade + '</div>' +
        '<div class="cert-score">' + d.score.toLocaleString() + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>최대 콤보</span><b>×' + d.combo + '</b></div>' +
          '<div><span>정답</span><b>' + d.correct + '</b></div>' +
          '<div><span>정확도</span><b>' + Math.round(d.acc * 100) + '%</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + dateStr() + ' · 중1 수학 6단원 · 입체도형</div>' +
        '<div class="cert-best">개인 최고 ' + (d.best || 0).toLocaleString() + '점' + (d.isNew ? ' · 방금 갱신!' : '') + '</div>' +
      '</div>';
  }
  function startTimeAttack() {
    state.mode = 'timeattack';
    state.stageIdx = 0;
    state.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    state.score = 0; state.streak = 0; state.bestStreak = 0; state.lives = 0;
    state.roundIdx = 0;
    state.lastTAKey = '';
    state.rounds = [makeTARound()];
    state.tl = 60000; state.tlMax = 60000; state.taDone = false;
    state.lastReport = 'ta';
    $('btn-teacher').style.display = 'none';
    show('play');
    startRound();
    toast('60초! 최대한 많이 맞혀라');
  }
  function timeAttackEnd() {
    if (state.taDone) return;
    state.taDone = true;
    state.pouring = false;
    var best = state.save.best;
    var isNew = state.score > (best.ta || 0);
    if (isNew) { best.ta = state.score; writeSave(); }
    if (isNew) A.record(); else A.clear();
    var acc = state.stats.attempts ? state.stats.correct / state.stats.attempts : 0;
    mountCert({
      grade: taGrade(state.score), score: state.score, combo: state.bestStreak,
      correct: state.stats.correct, acc: acc, best: state.save.best.ta || 0, isNew: isNew
    });
    $('report-title') && ($('report-title').textContent = '60초 타임어택');
    $('report-best').textContent = '';
    show('report');
  }

  /* ----------------------------------------------------------------- modes */
  function makeEndlessRound() {
    var pool = D.ENDLESS_POOL;
    var t = pool[Math.floor(Math.random() * pool.length)];
    for (var tries = 0; tries < 6 && state.lastEndlessKey === (t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '')); tries++) {
      t = pool[Math.floor(Math.random() * pool.length)];
    }
    state.lastEndlessKey = t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '');
    var r = JSON.parse(JSON.stringify(t));
    if (r.mode === 'slice') {
      r.prompt = '단면이 <b>' + SHAPES[r.target].name + '</b>이 되게 잘라라';
      r.notes = {};
    } else {
      var nm = r.vessel === 'sphere' ? '구 그릇' : '원기둥 그릇';
      r.prompt = '원뿔 컵으로 <b>' + nm + '</b>을 가득 채워라';
      r.prompt = r.answer === 1 ? '원뿔 컵으로 <b>원기둥의 1/3</b>만 채워라' : r.prompt;
    }
    return r;
  }

  function startEndless() {
    state.mode = 'endless';
    state.stageIdx = 0;
    state.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    state.score = 0; state.streak = 0; state.bestStreak = 0; state.lives = 3; state.roundIdx = 0;
    state.rounds = [makeEndlessRound()];
    show('play');
    startRound();
  }

  function startChallenge() {
    state.mode = 'challenge';
    state.stageIdx = STAGES.length - 1;
    state.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    state.score = 0; state.streak = 0; state.bestStreak = 0; state.lives = 1;
    var boss = STAGES[STAGES.length - 1].rounds;
    state.rounds = shuffle(boss).slice(0, 5).map(function (r) { return JSON.parse(JSON.stringify(r)); });
    state.roundIdx = 0;
    show('play');
    startRound();
  }

  /* ------------------------------------------------------------------ draw */
  var cv, ctx;

  function draw(t) {
    if (state.screen !== 'play' || !state.round) return;
    var dim = begin(cv, ctx);
    var r = state.round;

    var shake = 0;
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - 0.06);
      shake = state.shake * 5;
    }
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    if (r.mode === 'slice') drawSliceScene(dim.w, dim.h, t);
    else if (r.mode === 'pour') drawPourScene(ctx, dim.w, dim.h, t);
    else drawNetScene(dim.w, dim.h, t);

    drawParts(ctx);
    ctx.restore();

    if (state.mode === 'endless' || state.mode === 'timeattack') {
      var frac = state.tlMax ? clamp(state.tl / state.tlMax, 0, 1) : 1;
      ctx.save();
      ctx.fillStyle = 'rgba(34,49,74,.12)';
      ctx.fillRect(0, 0, dim.w, 4);
      ctx.fillStyle = frac < 0.22 ? 'rgba(228,80,110,.98)' : (frac < 0.45 ? 'rgba(206,132,14,.95)' : 'rgba(70,190,175,.95)');
      ctx.fillRect(0, 0, dim.w * frac, 4);
      ctx.restore();
    } else if (state.phase === 'aim') {
      drawSpeed(ctx, dim.w, dim.h, t);
    }
    if (state.mode === 'timeattack' && state.phase === 'aim') drawPB(ctx, dim.w, dim.h);
  }

  function drawPB(ctx, w, h) {
    var pb = state.save.best.ta || 0;
    if (!pb) return;
    var beaten = state.score > pb;
    var txt = beaten ? 'PB 돌파!' : '최고 ' + pb.toLocaleString();
    ctx.save();
    ctx.font = '700 11px system-ui, sans-serif';
    var tw = ctx.measureText(txt).width;
    roundRect(ctx, w - tw - 26, 12, tw + 18, 22, 11);
    ctx.fillStyle = beaten ? 'rgba(255,196,70,.45)' : 'rgba(255,255,255,.92)';
    ctx.strokeStyle = beaten ? 'rgba(206,132,14,.8)' : 'rgba(120,155,195,.45)';
    ctx.lineWidth = 1.1;
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = beaten ? 'rgba(180,112,10,.98)' : 'rgba(72,104,140,.9)';
    ctx.fillText(txt, w - tw - 17, 27);
    ctx.restore();
  }

  function drawSpeed(ctx, w, h, t) {
    if (!speedActive()) return;
    var b = speedBonus();
    if (b < 5) return;
    var bw = 158, bh = 24, x = w / 2 - bw / 2, y = 9;
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 12);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.strokeStyle = 'rgba(206,132,14,' + (0.3 + 0.35 * (b / 150)) + ')';
    ctx.lineWidth = 1.2;
    ctx.fill(); ctx.stroke();

    var innerW = bw - 6;
    var f = b / 150;
    if (f > 0.01) {
      var g = ctx.createLinearGradient(x, 0, x + innerW, 0);
      g.addColorStop(0, 'rgba(206,132,14,.9)');
      g.addColorStop(1, 'rgba(240,120,145,.9)');
      ctx.fillStyle = g;
      roundRect(ctx, x + 3, y + bh - 5, innerW * f, 2.6, 2);
      ctx.fill();
    }
    ctx.fillStyle = b > 60 ? 'rgba(180,112,10,.98)' : 'rgba(78,106,138,.9)';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ 스피드 +' + b, w / 2, y + 14);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawSliceScene(w, h, t) {
    var r = state.round;
    layout(solidKeyPoints(r.solid), 0.44, 0.55, 0.64);
    drawSolid(ctx, r.solid);

    var cut = r.cuts[state.sel];
    var sec = section3D(r.solid, cut.id);

    if (state.phase === 'aim') {
      drawBlade(ctx, sec, t);
      hint(w, h, '화면을 끌어 칼날을 돌려요 · 버튼도 됩니다');
    } else if (state.phase === 'cutting') {
      var p = clamp((t - state.cutAt) / 420, 0, 1);
      drawBlade(ctx, sec, t);
      drawCutSweep(ctx, sec, p);
      if (p > 0.6) drawSectionFace(ctx, sec, 'good', t);
    } else {
      drawSectionFace(ctx, sec, state.ok ? 'good' : 'bad', t);
      var prog = clamp((t - state.revealAt - 260) / 520, 0, 1);
      drawSectionCard(ctx, w, h, sec, prog, state.ok, r.target);
      if (state.ok) {
        var c = centroid(sec.poly.map(P));
        if (Math.random() < 0.06 && parts.length < 90) spawnSparks(c[0], c[1], 1, V.s);
      }
    }
  }

  function hint(w, h, text, dy) {
    ctx.save();
    ctx.font = '600 11.5px system-ui, sans-serif';
    var tw = ctx.measureText(text).width;
    var y = h - 33 - (dy || 0);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    roundRect(ctx, w / 2 - tw / 2 - 12, y, tw + 24, 23, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(60,88,122,.95)';
    ctx.fillText(text, w / 2 - tw / 2, y + 16);
    ctx.restore();
  }

  function drawNetScene(w, h, t) {
    ctx.save();
    ctx.strokeStyle = 'rgba(86,132,178,.14)';
    ctx.lineWidth = 1;
    for (var x = 0; x < w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (var y = 0; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.restore();

    drawNet(ctx, w, h, t);

    if (state.phase === 'folded' || state.phase === 'result') {
      ctx.save();
      ctx.fillStyle = 'rgba(206,132,14,.9)';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(state.round.solid === 'tetra' ? '정사면체 · 정삼각형 4장'
        : state.round.solid === 'prism' ? '삼각기둥 · 삼각형 2 + 직사각형 3' : '전개도 완성', 16, 28);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------ animations */
  var lastT = 0;
  function frame(ts) {
    var t = ts || now();
    var dt = Math.min(50, t - lastT || 16);
    lastT = t;

    if (state.screen === 'play' && state.round) {
      if (state.round.mode === 'pour') {
        var cap = state.round.vessel === 'sphere' ? 2 : 3;
        if (state.pouring && state.phase === 'aim') {
          state.level = Math.min(1.12, state.level + dt / 1000 * 0.55);
          var cupNow = Math.floor(state.level * cap + 0.0001);
          if (cupNow > state.lastCupTick) { state.lastCupTick = cupNow; A.tick(); }
          if (state.level > 1) spillNow();
        }
        state.poured = state.level * cap;
        state.waterShown = lerp(state.waterShown, Math.min(1, state.level), Math.min(1, dt / 70));
        state.cupTilt = lerp(state.cupTilt, state.cupTiltTarget, Math.min(1, dt / 80));
        state.slosh = state.pouring ? 0.65 : lerp(state.slosh, 0, Math.min(1, dt / 700));
      }
      if (state.mode === 'endless' && state.phase !== 'result') {
        state.tl -= dt;
        if (state.tl <= 0) { state.tl = 0; timeOut(); }
      }
      if (state.mode === 'timeattack') {
        state.tl -= dt;
        state.hudAcc = (state.hudAcc || 0) + dt;
        if (state.hudAcc > 100) { state.hudAcc = 0; updateHud(); }
        if (state.tl <= 0) { state.tl = 0; if (!state.taDone) timeAttackEnd(); }
      }
      draw(t);
    } else if (state.screen === 'title') {
      drawTitleArt(t);
    }

    updateParts(dt);
    requestAnimationFrame(frame);
  }

  function timeOut() {
    if (state.phase === 'result') return;
    state.phase = 'result';
    state.ok = false;
    registerMiss(state.round.miss);
    state.streak = 0;
    syncFever();
    state.lives--;
    A.wrong();
    setFeedback('<b>시간 초과</b><p>다음 판은 더 빠르게. 같은 개념이에요.</p>', 'bad');
    updateHud();
    if (state.lives <= 0) setTimeout(endlessEnd, 1300);
    else setTimeout(nextRound, 1300);
  }

  /* --------------------------------------------------------------- actions */
  function capOf() { return state.round.vessel === 'sphere' ? 2 : 3; }

  /* 한 컵 버튼(폴백) */
  function actPour() {
    if (state.phase !== 'aim') return;
    var cap =capOf();
    if (state.level >= 1.1) return;
    state.level = Math.min(1.12, state.level + 1 / cap);
    state.waterShown = Math.min(1, state.level);
    state.cupTiltTarget = -0.5;
    state.slosh = 1;
    A.pour();
    setTimeout(function () { state.cupTiltTarget = 0; }, 430);
    if (state.level > 1) spillNow();
    setFeedback('', '');
  }

  function actUndo() {
    if (state.phase !== 'aim' || state.level <= 0) return;
    state.level = Math.max(0, state.level - 1 / capOf());
    state.waterShown = Math.min(1, state.level);
    if (state.level <= 1) state.spilled = false;
    A.tick();
  }

  function spillNow() {
    if (state.spilled) return;
    state.spilled = true;
    state.overflowAt = now();
    A.splashBig();
    var rim = P([0, 2, 0]);
    spawnDrops(rim[0], rim[1], 12);
  }

  function startPour() {
    if (state.phase !== 'aim' || state.round.mode !== 'pour' || state.pouring) return;
    if (state.level >= 1.1) return;
    state.pouring = true;
    state.cupTiltTarget = -0.5;
    state.slosh = 1;
    A.pourStart();
  }
  function stopPour() {
    if (!state.pouring) return;
    state.pouring = false;
    state.cupTiltTarget = 0;
    A.pourStop();
  }

  function actNext() {
    if (isRapid()) return;
    if (!document.querySelector('[data-act="next"]')) return;
    nextRound();
  }

  function actRetry() {
    if (isRapid()) return;
    state.phase = 'aim';
    state.spilled = false;
    setFeedback('', '');
    document.body.classList.remove('is-result');
  }

  function updateArea() {
    var el = document.querySelector('.ar-val');
    if (el) el.textContent = state.coeff + 'π';
  }

  /* ---------------------------------------------------------------- events */
  function bind() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'cut') {
        if (state.phase === 'result') actRetry();
        state.sel = parseInt(b.getAttribute('data-i'), 10);
        document.querySelectorAll('.cut-btn').forEach(function (x, i) { x.classList.toggle('on', i === state.sel); });
        A.select(state.sel);
        return;
      }
      if (act === 'plus' || act === 'minus') {
        var tp = b.getAttribute('data-type');
        if (act === 'plus' && state.pieces[tp] < 8) state.pieces[tp]++;
        if (act === 'minus' && state.pieces[tp] > 0) state.pieces[tp]--;
        A.tick();
        renderControls();
        return;
      }
      if (act === 'plus-area') { state.coeff = Math.min(60, state.coeff + 1); A.tick(); updateArea(); return; }
      if (act === 'minus-area') { state.coeff = Math.max(0, state.coeff - 1); A.tick(); updateArea(); return; }
      if (act === 'retry-area') { state.phase = 'folded'; setFeedback('<b>다시 계산</b><p>밑면 + 옆면을 다시 더해 보세요.</p>', 'bad'); return; }
      if (act === 'unfold') { state.folded = false; state.phase = 'aim'; setFeedback('', ''); document.body.classList.remove('is-result'); renderControls(); return; }

      if (state.phase !== 'aim' && act !== 'commit-area' && act !== 'next' && act !== 'retry') return;

      switch (act) {
        case 'commit':
          if (state.round.mode === 'slice') commitSlice();
          else if (state.round.mode === 'pour') commitPour();
          break;
        case 'pour': actPour(); break;
        case 'undo': actUndo(); break;
        case 'fold': commitFold(); break;
        case 'commit-area': commitArea(); break;
        case 'next': actNext(); break;
        case 'retry': actRetry(); break;
      }
    });

    /* drag — 칼날 회전 / 물 붓기 폴백 */
    var drag = { on: false, x: 0, y: 0, acc: 0, moved: false };
    cv.addEventListener('pointerdown', function (e) {
      if (state.phase !== 'aim') return;
      if (state.round.mode === 'pour') { startPour(); return; }
      drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.acc = 0; drag.moved = false;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag.on) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.acc += dx;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) drag.moved = true;
      var r = state.round;
      if (r.mode === 'slice' && Math.abs(drag.acc) > 44) {
        var dir = drag.acc > 0 ? 1 : -1;
        state.sel = (state.sel + dir + r.cuts.length) % r.cuts.length;
        drag.acc = 0;
        A.select(state.sel);
        document.querySelectorAll('.cut-btn').forEach(function (x, i) { x.classList.toggle('on', i === state.sel); });
      } else if (r.mode === 'pour' && drag.acc > 56) {
        drag.acc = 0;
        actPour();
      }
    });
    cv.addEventListener('pointerup', function () {
      if (state.pouring) { stopPour(); return; }
      if (!drag.on) return;
      drag.on = false;
    });
    cv.addEventListener('pointercancel', function () { drag.on = false; stopPour(); });
    cv.addEventListener('pointerleave', function () { stopPour(); });
    window.addEventListener('blur', function () { stopPour(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && state.screen === 'title') { startLesson(false); return; }
      if (state.screen !== 'play') return;
      var k = e.key;
      if (k >= '1' && k <= '6' && state.round.mode === 'slice') {
        var i = parseInt(k, 10) - 1;
        if (i < state.round.cuts.length) {
          if (state.phase === 'result') actRetry();
          state.sel = i;
          document.querySelectorAll('.cut-btn').forEach(function (x, j) { x.classList.toggle('on', j === state.sel); });
          A.select(i);
        }
        e.preventDefault(); return;
      }
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        if (state.phase === 'result') { actNext(); return; }
        if (state.round.mode === 'slice') commitSlice();
        else if (state.round.mode === 'pour') { if (k === ' ') actPour(); else commitPour(); }
        else {
          if (state.phase === 'aim') commitFold();
          else if (state.phase === 'folded') commitArea();
        }
      }
      if ((k === 'r' || k === 'R') && state.phase === 'result') actRetry();
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        if (state.round.mode === 'slice') {
          var d = k === 'ArrowRight' ? 1 : -1;
          state.sel = (state.sel + d + state.round.cuts.length) % state.round.cuts.length;
          document.querySelectorAll('.cut-btn').forEach(function (x, j) { x.classList.toggle('on', j === state.sel); });
          A.select(state.sel);
        }
      }
      if (k === 'Escape') goTitle();
    });

    $('btn-start').addEventListener('click', function () { A.unlock(); startLesson(false); });
    $('btn-continue').addEventListener('click', function () { A.unlock(); startLesson(true); });
    $('btn-intro-go').addEventListener('click', beginStage);
    $('btn-intro-back').addEventListener('click', goTitle);
    $('btn-clear-next').addEventListener('click', function () {
      if (state.stageIdx >= STAGES.length - 1) { showReport(); return; }
      state.stageIdx++; openIntro();
    });
    $('btn-home').addEventListener('click', function () { goTitle(); });
    $('btn-report-again').addEventListener('click', function () {
      if (state.lastReport === 'ta') { startTimeAttack(); return; }
      if (state.lastReport === 'endless') { startEndless(); return; }
      if (state.lastReport === 'challenge') { startChallenge(); return; }
      startLesson(false);
    });
    $('btn-report-home').addEventListener('click', function () { window.location.href = '../'; });
    $('btn-endless').addEventListener('click', function () { A.unlock(); startEndless(); });
    $('btn-challenge').addEventListener('click', function () { A.unlock(); startChallenge(); });
    $('btn-timeattack').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-clear-ta').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-how').addEventListener('click', function () { $('help').classList.add('on'); });
    $('btn-help-close').addEventListener('click', function () { $('help').classList.remove('on'); });
    $('btn-teacher').addEventListener('click', function () {
      if (state.lastReport === 'ta') return;
      var m = $('report-mount');
      m.classList.toggle('teacher');
      this.textContent = m.classList.contains('teacher') ? '학생 화면으로' : '교사용 크게 보기';
    });
    $('btn-reset').addEventListener('click', function () {
      if (!window.confirm('이 기기의 아케이드 기록을 지울까요? 되돌릴 수 없어요.')) return;
      window.ArcadeSave.reset(SAVE_KEY);
      loadSave();
      goTitle();
    });
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-sound2').addEventListener('click', toggleSound);
    window.addEventListener('resize', function () {
      if (state.screen === 'play' && state.round) renderTarget();
    });
  }

  var soundOn = true;
  function toggleSound() {
    soundOn = !soundOn;
    A.setEnabled(soundOn);
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    try { localStorage.setItem('arcade.sound', soundOn ? '1' : '0'); } catch (e) {}
  }

  /* ----------------------------------------------------------------- boot */
  function boot() {
    cv = $('cv');
    ctx = cv.getContext('2d');
    loadSave();
    try {
      if (localStorage.getItem('arcade.sound') === '0') { soundOn = false; A.setEnabled(false); }
    } catch (e) {}
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    bind();
    goTitle();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.UNIT6 = {
    state: state,
    startLesson: startLesson, beginStage: beginStage,
    commitSlice: commitSlice, commitPour: commitPour, commitFold: commitFold, commitArea: commitArea,
    nextRound: nextRound, startEndless: startEndless, startChallenge: startChallenge, showReport: showReport,
    goTitle: goTitle
  };
})();
