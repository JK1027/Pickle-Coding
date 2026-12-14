/* ==========================================================================
   arcade/unit6-solid/js/engine.js — 입체 도형 공방 (9:16 실시간 슬라이스)
   --------------------------------------------------------------------------
   · 진짜 3D: 정점·면 메시를 원근 투영하고, 면별 조명·반투명 아크릴·바닥 그림자로 그린다.
   · 스와이프 베기: 드래그 방향/위치 → 후보 절단면으로 스냅 → 단면 예고선 →
     놓으면 메시를 두 조각으로 실제로 자른다(단면 캡 포함).
   · 물 붓기: 컵이 기울며 물줄기, 수면 파동, 물방울. 원뿔 1 : 구 2 : 원기둥 3.
   · 전개도: 조각 그리드를 3D 면으로 모핑해 접는다.
   data.js(30문제·오개념 코드)와 localStorage 키는 예전 그대로 호환.
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.UNIT6_DATA;
  var GAME = D.GAME, SHAPES = D.SHAPES, MISS = D.MISS, STAGES = D.STAGES;
  var A = global.Unit6Audio;

  var SAVE_KEY = 'arcade.' + GAME.unit + '.' + GAME.id + '.save';
  var SAVE_DEF = {
    version: 1, stage: 1,
    best: { score: 0, grade: '-', accuracy: 0, ta: 0, endless: 0 },
    misses: {}, updatedAt: ''
  };

  /* ------------------------------------------------------------------ util */
  function $(id) { return document.getElementById(id); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) { var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function now() { return performance.now(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

  /* ------------------------------------------------------------------- vec */
  function v3(x, y, z) { return { x: x, y: y, z: z }; }
  function add(a, b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
  function sub(a, b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
  function mul(a, k) { return v3(a.x * k, a.y * k, a.z * k); }
  function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  function cross(a, b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  function len(a) { return Math.sqrt(dot(a, a)) || 1e-9; }
  function unit(a) { var l = len(a); return v3(a.x / l, a.y / l, a.z / l); }
  function lerp3(a, b, t) { return v3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)); }
  function rotAxis(p, axis, ang) {
    var c = Math.cos(ang), s = Math.sin(ang), k = 1 - c;
    var x = p.x, y = p.y, z = p.z, ux = axis.x, uy = axis.y, uz = axis.z;
    return v3(
      (c + ux * ux * k) * x + (ux * uy * k - uz * s) * y + (ux * uz * k + uy * s) * z,
      (uy * ux * k + uz * s) * x + (c + uy * uy * k) * y + (uy * uz * k - ux * s) * z,
      (uz * ux * k - uy * s) * x + (uz * uy * k + ux * s) * y + (c + uz * uz * k) * z
    );
  }

  /* --------------------------------------------------------------- camera */
  var CAM = { yaw: -0.40, pitch: 0.335, dist: 6.6, focal: 6.0, cx: 0, cy: 0, s: 100 };
  var LIGHT = unit(v3(-0.42, 0.92, 0.58));
  var VIEW = unit(v3(0.28, 0.30, 1.0));

  function camPoint(p) {
    var ca = Math.cos(CAM.yaw), sa = Math.sin(CAM.yaw);
    var x1 = p.x * ca + p.z * sa;
    var z1 = -p.x * sa + p.z * ca;
    var cb = Math.cos(CAM.pitch), sb = Math.sin(CAM.pitch);
    var y2 = p.y * cb - z1 * sb;
    var z2 = p.y * sb + z1 * cb;
    return v3(x1, y2, z2 + CAM.dist);
  }
  function proj(p) {
    var c = camPoint(p);
    var k = CAM.focal / Math.max(0.25, c.z);
    return { x: CAM.cx + c.x * k * CAM.s, y: CAM.cy - c.y * k * CAM.s, z: c.z, k: k };
  }
  function projRaw(p) { /* s=1, cx=cy=0 기준 (fit 계산용) */
    var c = camPoint(p);
    var k = CAM.focal / Math.max(0.25, c.z);
    return { x: c.x * k, y: -c.y * k, z: c.z };
  }
  function fitView(mesh, W, H, rx, ry, rw, rh) {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, pts = mesh.points;
    for (var i = 0; i < pts.length; i++) {
      var q = projRaw(pts[i]);
      if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
      if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
    }
    var bw = Math.max(1e-3, maxX - minX), bh = Math.max(1e-3, maxY - minY);
    var s = Math.min(W * rw / bw, H * rh / bh);
    CAM.s = s;
    CAM.cx = W * rx + W * rw * 0.5 - (minX + maxX) * 0.5 * s;
    CAM.cy = H * ry + H * rh * 0.5 - (minY + maxY) * 0.5 * s;
    return s;
  }

  /* ---------------------------------------------------------------- meshes */
  var SEG = 44;

  function ring(r, y, n, a0) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = (a0 || 0) + i / n * Math.PI * 2;
      out.push(v3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return out;
  }
  function finalize(faces, center) {
    // 각 면의 법선을 바깥으로 정렬하고, 메시 정점 목록을 만든다.
    var pts = [];
    faces.forEach(function (f) {
      var p = f.pts;
      var n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
      var c = v3(0, 0, 0);
      p.forEach(function (q) { c = add(c, q); });
      c = mul(c, 1 / p.length);
      if (dot(n, sub(c, center)) < 0) { f.pts = p.slice().reverse(); }
      f.n = null;
      for (var i = 0; i < f.pts.length; i++) pts.push(f.pts[i]);
    });
    return { faces: faces, points: pts, center: center };
  }

  function meshCylinder(r, y0, y1, n) {
    n = n || SEG;
    var faces = [], i;
    var b = ring(r, y0, n), t = ring(r, y1, n);
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ pts: [b[i], t[i], t[j], b[j]], mat: 'side' });
    }
    faces.push({ pts: ring(r, y1, n), mat: 'cap' });
    faces.push({ pts: ring(r, y0, n), mat: 'cap' });
    return finalize(faces, v3(0, (y0 + y1) / 2, 0));
  }
  function meshCone(r, y0, y1, n) {
    n = n || SEG;
    var faces = [], i, apex = v3(0, y1, 0);
    var b = ring(r, y0, n);
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ pts: [b[i], apex, b[j]], mat: 'side' });
    }
    faces.push({ pts: ring(r, y0, n), mat: 'cap' });
    return finalize(faces, v3(0, y0 + (y1 - y0) * 0.25, 0));
  }
  function meshFrustum(r1, r2, y0, y1, n) {
    n = n || SEG;
    var faces = [], i;
    var b = ring(r1, y0, n), t = ring(r2, y1, n);
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ pts: [b[i], t[i], t[j], b[j]], mat: 'side' });
    }
    faces.push({ pts: ring(r2, y1, n), mat: 'cap' });
    faces.push({ pts: ring(r1, y0, n), mat: 'cap' });
    return finalize(faces, v3(0, (y0 + y1) / 2, 0));
  }
  function meshSphere(R, nLon, nLat) {
    nLon = nLon || 36; nLat = nLat || 20;
    var faces = [], i, j;
    for (j = 0; j < nLat; j++) {
      var p1 = Math.PI * j / nLat, p2 = Math.PI * (j + 1) / nLat;
      for (i = 0; i < nLon; i++) {
        var a1 = i / nLon * Math.PI * 2, a2 = (i + 1) / nLon * Math.PI * 2;
        var q = [];
        q.push(v3(R * Math.sin(p1) * Math.cos(a1), R * Math.cos(p1), R * Math.sin(p1) * Math.sin(a1)));
        q.push(v3(R * Math.sin(p1) * Math.cos(a2), R * Math.cos(p1), R * Math.sin(p1) * Math.sin(a2)));
        q.push(v3(R * Math.sin(p2) * Math.cos(a2), R * Math.cos(p2), R * Math.sin(p2) * Math.sin(a2)));
        q.push(v3(R * Math.sin(p2) * Math.cos(a1), R * Math.cos(p2), R * Math.sin(p2) * Math.sin(a1)));
        faces.push({ pts: q, mat: 'side' });
      }
    }
    return finalize(faces, v3(0, 0, 0));
  }
  function meshBox(a) {
    var V = [
      v3(-a, -a, a), v3(a, -a, a), v3(a, a, a), v3(-a, a, a),
      v3(-a, -a, -a), v3(a, -a, -a), v3(a, a, -a), v3(-a, a, -a)
    ];
    var idx = [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]];
    var faces = idx.map(function (f) { return { pts: f.map(function (i) { return V[i]; }), mat: 'side' }; });
    return finalize(faces, v3(0, 0, 0));
  }
  function meshTetra(a) {
    a = a || 0.78;
    var V = [v3(a, a, a), v3(a, -a, -a), v3(-a, a, -a), v3(-a, -a, a)];
    var idx = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
    var faces = idx.map(function (f) { return { pts: f.map(function (i) { return V[i]; }), mat: 'side' }; });
    return finalize(faces, v3(0, 0, 0));
  }
  var PRISM_R = 1.16;
  function meshPrism(y0, y1) {
    var base = [];
    for (var i = 0; i < 3; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 3;
      base.push(v3(Math.cos(a) * PRISM_R, 0, Math.sin(a) * PRISM_R));
    }
    var B = base.map(function (p) { return v3(p.x, y0, p.z); });
    var T = base.map(function (p) { return v3(p.x, y1, p.z); });
    var faces = [];
    for (var k = 0; k < 3; k++) {
      var m = (k + 1) % 3;
      faces.push({ pts: [B[k], T[k], T[m], B[m]], mat: 'side' });
    }
    faces.push({ pts: B, mat: 'cap' });
    faces.push({ pts: T, mat: 'cap' });
    return finalize(faces, v3(0, (y0 + y1) / 2, 0));
  }

  var SOLID = {
    cylinder: { top: 1, bottom: -1, r: 1 },
    cone: { top: 1, bottom: -1, r: 1 },
    frustum: { top: 1, bottom: -1, r: 1, r2: 0.56 },
    sphere: { top: 1.06, bottom: -1.06, r: 1.06 },
    cube: { top: 1.0, bottom: -1.0, r: 1.0 },
    prism: { top: 1, bottom: -1, r: PRISM_R }
  };

  function buildMesh(kind) {
    if (kind === 'cylinder') return meshCylinder(1, -1, 1);
    if (kind === 'cone') return meshCone(1, -1, 1);
    if (kind === 'frustum') return meshFrustum(1, 0.56, -1, 1);
    if (kind === 'sphere') return meshSphere(1.06, 30, 16);
    if (kind === 'cube') return meshBox(1.0);
    if (kind === 'prism') return meshPrism(-1, 1);
    if (kind === 'tetra') return meshTetra(0.78);
    return meshCylinder(1, -1, 1);
  }
  var MESH = {};
  function meshOf(kind) { if (!MESH[kind]) MESH[kind] = buildMesh(kind); return MESH[kind]; }

  /* --------------------------------------------------------- slice / cut */
  function sectionPolygon(faces, plane) {
    // 평면과 메시의 교차점을 모아 볼록 다각형 순서로 정렬
    var eps = 1e-6, pts = [], i, k;
    for (i = 0; i < faces.length; i++) {
      var p = faces[i].pts;
      for (k = 0; k < p.length; k++) {
        var a = p[k], b = p[(k + 1) % p.length];
        var da = dot(plane.n, a) - plane.d, db = dot(plane.n, b) - plane.d;
        if ((da > eps && db < -eps) || (da < -eps && db > eps)) {
          pts.push(lerp3(a, b, da / (da - db)));
        } else if (Math.abs(da) <= eps) {
          pts.push(a);
        }
      }
    }
    // 중복 제거
    var uniq = [];
    for (i = 0; i < pts.length; i++) {
      var dup = false;
      for (k = 0; k < uniq.length; k++) {
        if (len(sub(pts[i], uniq[k])) < 2e-3) { dup = true; break; }
      }
      if (!dup) uniq.push(pts[i]);
    }
    if (uniq.length < 3) return [];
    var c = v3(0, 0, 0);
    uniq.forEach(function (q) { c = add(c, q); });
    c = mul(c, 1 / uniq.length);
    var u = Math.abs(plane.n.y) > 0.9 ? unit(v3(1, 0, 0)) : unit(cross(plane.n, v3(0, 1, 0)));
    var w = unit(cross(plane.n, u));
    uniq.sort(function (A, B) {
      var a = sub(A, c), b = sub(B, c);
      return Math.atan2(dot(a, w), dot(a, u)) - Math.atan2(dot(b, w), dot(b, u));
    });
    return uniq;
  }

  /* 평면으로 메시 자르기: 위/아래 조각 + 단면 캡 */
  function splitMesh(mesh, plane) {
    var eps = 1e-6;
    var top = [], bot = [];
    mesh.faces.forEach(function (f) {
      var p = f.pts, d = p.map(function (q) { return dot(plane.n, q) - plane.d; });
      var anyT = d.some(function (x) { return x > eps; });
      var anyB = d.some(function (x) { return x < -eps; });
      if (!anyB) { top.push({ pts: p, mat: f.mat }); return; }
      if (!anyT) { bot.push({ pts: p, mat: f.mat }); return; }
      var A = [], B = [];
      for (var i = 0; i < p.length; i++) {
        var j = (i + 1) % p.length;
        var da = d[i], db = d[j];
        if (da >= 0) A.push(p[i]);
        if (da <= 0) B.push(p[i]);
        if ((da > eps && db < -eps) || (da < -eps && db > eps)) {
          var x = lerp3(p[i], p[j], da / (da - db));
          A.push(x); B.push(x);
        }
      }
      if (A.length >= 3) top.push({ pts: A, mat: f.mat });
      if (B.length >= 3) bot.push({ pts: B, mat: f.mat });
    });
    var sec = sectionPolygon(mesh.faces, plane);
    if (sec.length >= 3) {
      top.push({ pts: sec.slice(), mat: 'cut', nrm: plane.n });
      bot.push({ pts: sec.slice().reverse(), mat: 'cut', nrm: mul(plane.n, -1) });
    }
    return { top: { faces: top }, bottom: { faces: bot }, section: sec, plane: plane };
  }

  /* --------------------------------------------------------------- palette */
  var PAL = {
    cylinder: [92, 188, 226],
    cone: [255, 150, 102],
    frustum: [168, 144, 234],
    sphere: [84, 212, 170],
    cube: [255, 196, 90],
    prism: [136, 172, 248],
    water: [66, 160, 230]
  };

  /* ------------------------------------------------------------- 렌더 코어 */
  var TMP_FACES = [];
  function collectFace(out, pts, tr, extra) {
    var wp = new Array(pts.length), sp = new Array(pts.length);
    var zsum = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = tr ? tr(pts[i]) : pts[i];
      wp[i] = p;
      var q = proj(p);
      sp[i] = q;
      zsum += q.z;
    }
    var n = unit(cross(sub(wp[1], wp[0]), sub(wp[2], wp[0])));
    var c = v3(0, 0, 0);
    for (i = 0; i < wp.length; i++) c = add(c, wp[i]);
    c = mul(c, 1 / wp.length);
    var f = {
      sp: sp, wp: wp, n: n, c: c,
      z: zsum / pts.length,
      front: dot(n, VIEW) >= 0,
      mat: extra.mat, color: extra.color, alpha: extra.alpha,
      glow: extra.glow, nrm: extra.nrm || null, flat: !!extra.flat
    };
    out.push(f);
  }

  function drawFaces(ctx, list, opts) {
    opts = opts || {};
    var tinyFace = !!opts.tiny;
    list.sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      // 단면 캡은 카메라를 등지는 쪽(맞붙은 면)을 생략해 유리에 비쳐 보이지 않게
      if (f.mat === 'cut' && !f.front) continue;
      var n = f.nrm || f.n;
      var lam = Math.max(0, dot(n, LIGHT));
      var back = !f.front;
      var base = f.color;
      var l = f.mat === 'paper' ? (back ? 0.84 : (0.9 + 0.16 * lam))
        : (f.flat ? (back ? 0.86 : (0.94 + 0.12 * lam)) : (back ? 0.62 : (0.72 + 0.52 * lam)));
      var col = [
        clamp(base[0] * l + 18, 0, 255),
        clamp(base[1] * l + 18, 0, 255),
        clamp(base[2] * l + 18, 0, 255)
      ];
      var alpha = f.alpha * (back ? 0.62 : 1);
      var sp = f.sp;
      // 화면 바운딩 박스로 그라데이션(위쪽 밝게 = 반사광)
      var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (var k = 0; k < sp.length; k++) {
        if (sp[k].x < minX) minX = sp[k].x; if (sp[k].x > maxX) maxX = sp[k].x;
        if (sp[k].y < minY) minY = sp[k].y; if (sp[k].y > maxY) maxY = sp[k].y;
      }
      if (maxX - minX < 0.4 && maxY - minY < 0.4) continue;
      ctx.beginPath();
      ctx.moveTo(sp[0].x, sp[0].y);
      for (k = 1; k < sp.length; k++) ctx.lineTo(sp[k].x, sp[k].y);
      ctx.closePath();
      // 화면 면적이 작은 면(고분할 구·원기등)은 테두리를 생략해 깔끔하게
      var area2 = 0;
      for (k = 0; k < sp.length; k++) {
        var nk = sp[(k + 1) % sp.length];
        area2 += sp[k].x * nk.y - nk.x * sp[k].y;
      }
      var tiny = tinyFace || Math.abs(area2) / 2 < 26;

      var spec = Math.pow(Math.max(0, dot(n, unit(add(LIGHT, VIEW)))), 8);
      var g = null;
      if (f.mat !== 'paper') {
        try {
          g = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 1, maxY));
        } catch (e) { g = null; }
      }
      if (g) {
        g.addColorStop(0, rgba(mix(col, [255, 255, 255], 0.18 + spec * 0.42), alpha));
        g.addColorStop(0.55, rgba(col, alpha * 0.94));
        g.addColorStop(1, rgba(shade(col, 0.84), alpha * 0.88));
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = rgba(col, alpha);
      }
      ctx.fill();

      if (f.mat === 'cut') {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * Math.min(1, alpha + 0.2)) + ')';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(240,196,96,.75)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      } else if (f.mat === 'paper') {
        // 조각 칸 사이 이음만 메운다(격자선 없이 종이 면처럼)
        ctx.strokeStyle = rgba(col, alpha * 0.96);
        ctx.lineWidth = 1.2;
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else if (!tiny) {
        ctx.strokeStyle = rgba(shade(base, 0.55), 0.42);
        ctx.lineWidth = 0.8;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      if (opts.sparkle && f.mat === 'cut' && Math.random() < 0.02) {
        f.sparkAt = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
      }
    }
  }

  /* ------------------------------------------------------------- 배경(공방) */
  var BG = { cv: null, ctx: null, w: 0, h: 0, ready: false };
  function buildBackdrop(W, H, baseY) {
    if (!BG.cv) { BG.cv = document.createElement('canvas'); BG.ctx = BG.cv.getContext('2d'); }
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    BG.cv.width = Math.round(W * dpr); BG.cv.height = Math.round(H * dpr);
    BG.w = W; BG.h = H;
    var c = BG.ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    // 1) 따뜻한 공방 조명
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fff6e2');
    g.addColorStop(0.42, '#ffeed5');
    g.addColorStop(0.72, '#f9e0c1');
    g.addColorStop(1, '#eed3b0');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 2) 천장 등빛
    var lamp = c.createRadialGradient(W * 0.5, -H * 0.06, 2, W * 0.5, -H * 0.06, H * 0.62);
    lamp.addColorStop(0, 'rgba(255,246,214,.95)');
    lamp.addColorStop(0.45, 'rgba(255,238,196,.35)');
    lamp.addColorStop(1, 'rgba(255,238,196,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, W, H * 0.8);

    // 3) 흐릿한 선반·병 (뒤쪽)
    c.save();
    c.filter = 'blur(3px)';
    var shelfY = H * 0.20;
    c.fillStyle = 'rgba(214,170,118,.22)';
    c.fillRect(W * 0.02, shelfY, W * 0.96, H * 0.012);
    c.fillRect(W * 0.02, shelfY + H * 0.14, W * 0.96, H * 0.012);
    var jars = [[0.10, 0.055, 0.10], [0.19, 0.04, 0.075], [0.29, 0.05, 0.085], [0.72, 0.045, 0.09], [0.82, 0.06, 0.10], [0.91, 0.04, 0.07]];
    jars.forEach(function (j, i) {
      var x = W * j[0], w = W * j[1] * 0.9, hh = H * j[2];
      c.fillStyle = ['rgba(126,196,214,.30)', 'rgba(240,180,150,.30)', 'rgba(186,176,232,.28)', 'rgba(255,206,120,.30)', 'rgba(140,214,182,.28)', 'rgba(214,160,196,.26)'][i % 6];
      c.beginPath();
      c.roundRect ? c.roundRect(x - w / 2, shelfY - hh, w, hh, w * 0.3) : c.rect(x - w / 2, shelfY - hh, w, hh);
      c.fill();
    });
    // 벽의 빛무리(보케)
    for (var b = 0; b < 9; b++) {
      var bx = (b * 137 % 100) / 100 * W, by = H * (0.06 + (b * 53 % 100) / 100 * 0.34);
      var rr = W * (0.012 + (b % 4) * 0.006);
      c.fillStyle = 'rgba(255,242,205,' + (0.18 + (b % 3) * 0.06) + ')';
      c.beginPath(); c.arc(bx, by, rr, 0, 6.3); c.fill();
    }
    c.restore();

    // 4) 원목 작업대
    var top = Math.max(H * 0.55, baseY - H * 0.02);
    var deckTop = top;
    var wg = c.createLinearGradient(0, deckTop, 0, H);
    wg.addColorStop(0, '#e8bd8c');
    wg.addColorStop(0.14, '#dfae7b');
    wg.addColorStop(0.6, '#cf9a67');
    wg.addColorStop(1, '#b8834f');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(-W * 0.06, deckTop + H * 0.015);
    c.lineTo(W * 1.06, deckTop + H * 0.015);
    c.lineTo(W * 1.12, H * 1.02);
    c.lineTo(-W * 0.12, H * 1.02);
    c.closePath();
    c.fill();

    // 나뭇결
    c.save();
    c.beginPath();
    c.moveTo(-W * 0.06, deckTop + H * 0.015);
    c.lineTo(W * 1.06, deckTop + H * 0.015);
    c.lineTo(W * 1.12, H * 1.02);
    c.lineTo(-W * 0.12, H * 1.02);
    c.closePath();
    c.clip();
    for (var p = 0; p < 16; p++) {
      var y0 = deckTop + H * 0.03 + (H * 0.9) * Math.pow(p / 16, 1.55);
      c.strokeStyle = 'rgba(150,104,60,' + (0.05 + (p % 3) * 0.02) + ')';
      c.lineWidth = 1 + (p % 4) * 0.6;
      c.beginPath();
      c.moveTo(-W * 0.1, y0);
      for (var xx = -W * 0.1; xx < W * 1.1; xx += W * 0.1) {
        c.lineTo(xx, y0 + Math.sin((xx / W) * 6 + p) * 2.2);
      }
      c.stroke();
    }
    // 작업대 앞 코(두께)
    var eg = c.createLinearGradient(0, deckTop, 0, deckTop + H * 0.022);
    eg.addColorStop(0, 'rgba(255,238,208,.85)');
    eg.addColorStop(1, 'rgba(214,164,112,.0)');
    c.fillStyle = eg;
    c.fillRect(0, deckTop, W, H * 0.024);
    c.restore();

    // 5) 작업대 위 그림자 웅덩이
    var sg = c.createRadialGradient(W * 0.5, baseY, 2, W * 0.5, baseY, W * 0.55);
    sg.addColorStop(0, 'rgba(120,80,40,.20)');
    sg.addColorStop(0.55, 'rgba(120,80,40,.08)');
    sg.addColorStop(1, 'rgba(120,80,40,0)');
    c.fillStyle = sg;
    c.beginPath(); c.ellipse(W * 0.5, baseY, W * 0.5, H * 0.06, 0, 0, 6.3); c.fill();

    // 5b) 공방 소품 — 물병(왼쪽 아래) · 나무자(오른쪽 아래) · 종이
    c.save();
    // 종이 한 장
    c.fillStyle = 'rgba(255,252,242,.55)';
    c.beginPath();
    if (c.roundRect) c.roundRect(W * 0.06, H * 0.78, W * 0.24, H * 0.09, 8); else c.rect(W * 0.06, H * 0.78, W * 0.24, H * 0.09);
    c.fill();
    // 물병
    var jx = W * 0.1, jy = H * 0.86, jw = W * 0.1, jh = H * 0.1;
    c.fillStyle = 'rgba(180,225,245,.75)';
    c.beginPath();
    if (c.roundRect) c.roundRect(jx, jy - jh, jw, jh, jw * 0.28); else c.rect(jx, jy - jh, jw, jh);
    c.fill();
    c.fillStyle = 'rgba(90,170,215,.8)';
    c.beginPath();
    if (c.roundRect) c.roundRect(jx + 2, jy - jh * 0.62, jw - 4, jh * 0.62 - 2, jw * 0.24); else c.rect(jx + 2, jy - jh * 0.62, jw - 4, jh * 0.62);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath(); c.ellipse(jx + jw * 0.5, jy - jh, jw * 0.5, jh * 0.09, 0, 0, 6.3); c.fill();
    c.strokeStyle = 'rgba(120,90,55,.35)'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(jx + jw * 0.5, jy, jw * 0.5, jh * 0.09, 0, 0, 6.3); c.stroke();
    // 나무자
    c.save();
    c.translate(W * 0.72, H * 0.9);
    c.rotate(-0.06);
    c.fillStyle = 'rgba(247,214,150,.9)';
    c.fillRect(0, 0, W * 0.24, H * 0.022);
    c.strokeStyle = 'rgba(150,110,60,.55)'; c.lineWidth = 0.9;
    c.strokeRect(0, 0, W * 0.24, H * 0.022);
    for (var tk = 1; tk < 10; tk++) {
      c.beginPath();
      c.moveTo(W * 0.24 * tk / 10, 0);
      c.lineTo(W * 0.24 * tk / 10, H * 0.012);
      c.stroke();
    }
    c.restore();
    c.restore();

    // 6) 비네트
    var vg = c.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.3, W * 0.5, H * 0.46, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(120,80,40,0)');
    vg.addColorStop(1, 'rgba(96,62,28,.20)');
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);

    BG.ready = true;
  }

  var MOTES = [];
  function buildMotes(W, H) {
    MOTES.length = 0;
    for (var i = 0; i < 22; i++) {
      MOTES.push({ x: Math.random() * W, y: Math.random() * H * 0.75, r: rnd(0.6, 1.9), sp: rnd(4, 14), ph: rnd(0, 6.3), a: rnd(0.06, 0.22) });
    }
  }
  function drawMotes(ctx, W, H, t) {
    for (var i = 0; i < MOTES.length; i++) {
      var m = MOTES[i];
      var y = (m.y - t * 0.001 * m.sp) % (H * 0.85);
      if (y < 0) y += H * 0.85;
      var x = m.x + Math.sin(t * 0.0004 + m.ph) * 10;
      ctx.fillStyle = 'rgba(255,248,220,' + (m.a * (0.7 + 0.3 * Math.sin(t * 0.001 + m.ph))) + ')';
      ctx.beginPath(); ctx.arc(x, y, m.r, 0, 6.3); ctx.fill();
    }
  }

  /* ==================================================== 절단면 후보 정의 */
  var SEC = {
    cylinder: { perp: 'circle', axis: 'rect', tilt: 'ellipse' },
    cone: { perp: 'circle', axis: 'isoTriangle', tilt: 'ellipse' },
    frustum: { perp: 'circle', axis: 'trapezoid', tilt: 'ellipse' },
    sphere: { center: 'bigCircle', off: 'circle' },
    cube: { flat: 'square', edge: 'rect', corner: 'triangle', mid6: 'hexagon' },
    prism: { base: 'triangle', vert: 'rect' }
  };
  var NY = v3(0, 1, 0), NZ = v3(0, 0, 1);
  var N_TILT = unit(v3(0, 0.76, 0.65));
  var N_DIAG = unit(v3(1, 1, 1));
  var N_EDGE = unit(v3(1, -1, 0));

  /* gest: 화면에서 긋는 제스처 각도(도). drag:true면 긋는 위치가 절단 높이를 정한다. */
  function cutSpec(solid, id) {
    var round = (solid === 'cylinder' || solid === 'cone' || solid === 'frustum');
    if (round) {
      if (id === 'perp') return { n: NY, drag: true, range: 0.72, gest: 0 };
      if (id === 'axis') return { n: NZ, d: 0, gest: 90 };
      if (id === 'tilt') return { n: N_TILT, d: 0, gest: 45 };
    }
    if (solid === 'sphere') {
      if (id === 'center') return { n: NY, d: 0, gest: 0 };
      if (id === 'off') return { n: NY, d: 0.55, gest: 0 };
    }
    if (solid === 'cube') {
      if (id === 'flat') return { n: NY, drag: true, range: 0.66, gest: 0 };
      if (id === 'edge') return { n: N_EDGE, d: 0, gest: 90 };
      /* d = 1/√3 이면 세 꼭짓점을 '정확히' 지나 수치 오차로 육각형이 되기 쉬우므로
         0.58(중심에서 1.0046)로 아주 살짝 밖에 세워 진짜 삼각형 단면을 만든다. */
      if (id === 'corner') return { n: N_DIAG, d: 0.58, gest: 45 };
      if (id === 'mid6') return { n: N_DIAG, d: 0, gest: 45 };
    }
    if (solid === 'prism') {
      if (id === 'vert') return { n: NZ, d: 0, gest: 90 };
      if (id === 'base') return { n: NY, drag: true, range: 0.58, gest: 0 };
    }
    return { n: NY, d: 0, gest: 0 };
  }

  function centroid3(pts) {
    var c = v3(0, 0, 0);
    for (var i = 0; i < pts.length; i++) c = add(c, pts[i]);
    return mul(c, 1 / Math.max(1, pts.length));
  }

  /* --------------------------------------------------------- 게임 상태 */
  var ST = {
    screen: 'title', mode: 'lesson', stageIdx: 0, rounds: [], roundIdx: 0, round: null,
    paused: false, pauseT0: 0,
    phase: 'aim', attempts: 0, sel: 0, ok: false, score: 0, streak: 0, bestStreak: 0, lives: 3,
    tl: 0, tlMax: 0, taDone: false, roundStart: 0, roundEnd: 0, speedAt: 0,
    lastReport: 'lesson', lastTAKey: '', lastEndlessKey: '', cupCount: 0,
    pieces: {}, coeff: 0, revealed: 0, fever: false,
    stats: { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: 0, endedAt: 0 },
    save: null
  };

  /* --------------------------------------------------------------- scene */
  var sc = {
    W: 0, H: 0, dpr: 1, ctx: null, ready: false,
    kind: 'cylinder', mesh: null, baseY: 0, ctr: { x: 0, y: 0 }, rpx: 100,
    cands: [], drag: null, trail: [], hintDone: false,
    split: null, splitAt: 0, splitK: 0, flashAt: 0,
    parts: [], ripples: [], level: 0, levelShown: 0, pourTarget: 0, pouring: false,
    cupTilt: 0, cupTiltT: 0, slosh: 0, spilled: false,
    pieces: {}, folded: false, foldAt: 0, foldK: 0, netScale: 1, netPieces: [], netBox: null,
    shake: 0, liftT: 0, lw: 1, wide: false
  };

  /* 캔버스가 가로로 넓어지면(와이드) 선·글자 두께도 같은 비율로 키운다 */
  function inkK() { return sc.lw || 1; }

  /* 모드별 무대 영역(캔버스 대비 비율). 캔버스 비율을 세 단계로 나눈다 —
     wide(가로) · square(태블릿 세로) · tall(9:16 폰).
     square 단계가 필요한 이유: 768×1024 세로 태블릿에서 4:3 캔버스만 쓰면
     화면 위아래가 크게 비어 도형이 작게 보인다. */
  function sceneTier() {
    var ar = sc.W / Math.max(1, sc.H);
    return ar > 1.15 ? 'wide' : (ar > 0.84 ? 'square' : 'tall');
  }
  function sceneRegion(mode) {
    var t = sceneTier();
    if (mode === 'net') {
      if (t === 'wide') return { rx: 0.12, ry: 0.07, rw: 0.76, rh: 0.80 };
      if (t === 'square') return { rx: 0.08, ry: 0.07, rw: 0.84, rh: 0.82 };
      return { rx: 0.06, ry: 0.14, rw: 0.88, rh: 0.60 };
    }
    if (mode === 'pour') {
      if (t === 'wide') return { rx: 0.17, ry: 0.24, rw: 0.60, rh: 0.54 };
      if (t === 'square') return { rx: 0.18, ry: 0.33, rw: 0.62, rh: 0.50 };
      return { rx: 0.15, ry: 0.30, rw: 0.70, rh: 0.42 };
    }
    if (t === 'wide') return { rx: 0.14, ry: 0.18, rw: 0.72, rh: 0.70 };
    if (t === 'square') return { rx: 0.10, ry: 0.13, rw: 0.80, rh: 0.74 };
    return { rx: 0.09, ry: 0.17, rw: 0.80, rh: 0.52 };
  }

  function layoutScene(region) {
    region = region || { rx: 0.07, ry: 0.15, rw: 0.86, rh: 0.58 };
    sc.wide = sc.W / Math.max(1, sc.H) > 1.15;
    sc.lw = clamp(Math.min(sc.W, sc.H) / 560, 1, 2.1);
    fitView(sc.mesh, sc.W, sc.H, region.rx, region.ry, region.rw, region.rh);
    var c = proj(v3(0, 0, 0));
    sc.ctr = { x: c.x, y: c.y };
    var rx = proj(v3(1, 0, 0));
    sc.rpx = Math.max(12, Math.hypot(rx.x - c.x, rx.y - c.y));
    var b = SOLID[sc.kind] || SOLID.cylinder;
    sc.baseY = proj(v3(0, b.bottom, 0)).y;
    applyNetFit();
    buildBackdrop(sc.W, sc.H, sc.baseY);
    buildMotes(sc.W, sc.H);
  }

  /* 전개도는 캔버스 크기에 맞춰 매번 다시 맞춘다(리사이즈 대응) */
  function applyNetFit() {
    if (!sc.netBox || !sc.netPieces.length) return;
    var t = sceneTier();
    var kw = t === 'wide' ? 0.80 : (t === 'square' ? 0.86 : 0.82);
    var kh = t === 'wide' ? 0.74 : (t === 'square' ? 0.76 : 0.54);
    sc.netScale = Math.min(kw * sc.W / sc.netBox.bw, kh * sc.H / sc.netBox.bh) / Math.max(1, CAM.s);
  }

  function setCanvasSize(w, h) {
    if (!w || !h) return;
    sc.W = Math.round(w); sc.H = Math.round(h);
    sc.dpr = Math.min(2, global.devicePixelRatio || 1);
    var cvs = $('cv');
    cvs.width = Math.round(sc.W * sc.dpr);
    cvs.height = Math.round(sc.H * sc.dpr);
    sc.ctx = cvs.getContext('2d');
    sc.ctx.setTransform(sc.dpr, 0, 0, sc.dpr, 0, 0);
  }

  function buildCandidates(round) {
    var out = [];
    (round.cuts || []).forEach(function (cut) {
      var spec = cutSpec(sc.kind, cut.id);
      var plane = { n: spec.n, d: spec.drag ? 0 : spec.d };
      var sec = sectionPolygon(sc.mesh.faces, plane);
      var c3 = centroid3(sec);
      var p = proj(c3);
      out.push({
        id: cut.id, name: cut.name, spec: spec, plane: plane,
        section: sec, shape: SEC[sc.kind][cut.id], px: p.x, py: p.y, d: plane.d
      });
    });
    sc.cands = out;
    ST.sel = 0;
  }

  function buildScene(round) {
    sc.kind = round.mode === 'pour' ? round.vessel : round.solid;
    sc.mesh = meshOf(sc.kind);
    sc.split = null; sc.splitK = 0; sc.parts.length = 0; sc.trail.length = 0;
    sc.level = 0; sc.levelShown = 0; sc.pourTarget = 0; sc.pouring = false; sc.cupTilt = 0; sc.cupTiltT = 0;
    sc.spilled = false; sc.slosh = 0; sc.ripples.length = 0; sc.shake = 0;
    sc.folded = false; sc.foldK = 0; sc.drag = null; sc.liftT = 0;
    sc.netPieces = [];
    if (round.mode === 'net') buildNetPieces(round);
    layoutScene(sceneRegion(round.mode));
    buildCandidates(round);
    sc.ready = true;
  }

  /* ================================================================ 그리기 */
  function sceneBase(t) {
    var ctx = sc.ctx, W = sc.W, H = sc.H;
    ctx.clearRect(0, 0, W, H);
    if (BG.ready && BG.w === W && BG.h === H) ctx.drawImage(BG.cv, 0, 0, W, H);
    else {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fff6e2'); g.addColorStop(1, '#eed3b0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    drawMotes(ctx, W, H, t);
  }

  function drawShadow(ctx, r, bottom) {
    var pts = [], n = 40, i;
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      pts.push(proj(v3(Math.cos(a) * r * 1.04, bottom + 0.01, Math.sin(a) * r * 1.04)));
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    var g = ctx.createRadialGradient(sc.ctr.x, sc.baseY, 1, sc.ctr.x, sc.baseY, sc.rpx * 1.3);
    g.addColorStop(0, 'rgba(110,72,36,.32)');
    g.addColorStop(0.62, 'rgba(110,72,36,.14)');
    g.addColorStop(1, 'rgba(110,72,36,0)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function pushMeshFaces(list, faces, tr, color, alpha) {
    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      if (f.pts.length < 3) continue;
      collectFace(list, f.pts, tr, {
        mat: f.mat,
        color: f.mat === 'cut' ? mix([255, 252, 240], color, 0.14) : color,
        alpha: f.mat === 'cut' ? Math.min(0.94, alpha + 0.28) : alpha,
        flat: color === PAL.water
      });
    }
  }

  /* 실루엣 외곽선 — 둥근 입체는 면마다 선을 그리지 않고 외곽만 또렷하게 */
  function hullPoints(points) {
    var pts = [], i;
    for (i = 0; i < points.length; i++) {
      var q = proj(points[i]);
      pts.push([q.x, q.y]);
    }
    pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [];
    for (i = 0; i < pts.length; i++) {
      while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop();
      lo.push(pts[i]);
    }
    for (i = pts.length - 1; i >= 0; i--) {
      while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop();
      up.push(pts[i]);
    }
    lo.pop(); up.pop();
    return lo.concat(up);
  }
  function pathPoly(ctx, h) {
    if (!h || h.length < 3) return false;
    ctx.beginPath();
    ctx.moveTo(h[0][0], h[0][1]);
    for (var i = 1; i < h.length; i++) ctx.lineTo(h[i][0], h[i][1]);
    ctx.closePath();
    return true;
  }

  /* 물: 면을 겹치지 않고 실루엣 한 장 + 수면 타원으로 그린다(밴딩 없음) */
  function waterBody(ctx, kind, frac) {
    if (frac <= 0.004) return;
    var wm = waterMesh(kind, frac);
    if (!wm) return;
    var h = hullPoints(wm.points);
    if (!pathPoly(ctx, h)) return;
    var minY = 1e9, maxY = -1e9;
    h.forEach(function (p) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
    var g = ctx.createLinearGradient(0, minY, 0, maxY);
    g.addColorStop(0, 'rgba(126,208,246,.92)');
    g.addColorStop(0.5, 'rgba(74,170,228,.92)');
    g.addColorStop(1, 'rgba(40,130,196,.94)');
    ctx.fillStyle = g;
    ctx.fill();
    // 수면
    var y = waterLevelY(frac, kind), rad = levelRadius(frac, kind);
    var ringPts = [];
    for (var i = 0; i < 34; i++) {
      var a = i / 34 * Math.PI * 2;
      ringPts.push(proj(v3(Math.cos(a) * rad * 0.99, y, Math.sin(a) * rad * 0.99)));
    }
    ctx.beginPath();
    ctx.moveTo(ringPts[0].x, ringPts[0].y);
    for (i = 1; i < ringPts.length; i++) ctx.lineTo(ringPts[i].x, ringPts[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(178,232,255,.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  /* 유리 그릇: 면을 겹쳐 칠하지 않고 실루엣 한 장으로 그려 물이 비치게 */
  function glassShell(ctx, mesh, kind, rimColor, skipRim) {
    var h = hullPoints(mesh.points);
    if (!pathPoly(ctx, h)) return;
    var minY = 1e9, maxY = -1e9;
    h.forEach(function (p) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
    var g = ctx.createLinearGradient(0, minY, 0, maxY);
    /* 유리 그릇이 크림색 작업대 위에서 거의 보이지 않던 문제 — 푸른 기를 올려
       빈 그릇 상태에서도 형태가 읽히게 한다(물은 이 아래에 먼저 그려진다). */
    g.addColorStop(0, 'rgba(222,244,255,.62)');
    g.addColorStop(0.35, 'rgba(180,222,246,.34)');
    g.addColorStop(0.75, 'rgba(152,204,232,.40)');
    g.addColorStop(1, 'rgba(230,247,255,.54)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rimColor || 'rgba(120,170,200,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 위 테두리(입구)
    if (!skipRim && kind !== 'sphere') {
      var b = SOLID[kind] || SOLID.cylinder;
      var topRing = ring(kind === 'sphere' ? b.r : 0.985, b.top - (kind === 'sphere' ? 0 : 0.01), 30).map(proj);
      ctx.beginPath();
      ctx.moveTo(topRing[0].x, topRing[0].y);
      for (var i = 1; i < topRing.length; i++) ctx.lineTo(topRing[i].x, topRing[i].y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // 왼쪽 세로 하이라이트
    var lx = h[0][0], ly0 = minY, ly1 = maxY;
    var lg = ctx.createLinearGradient(0, ly0, 0, ly1);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.3, 'rgba(255,255,255,.55)');
    lg.addColorStop(0.7, 'rgba(255,255,255,.2)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = Math.max(2, (maxY - minY) * 0.02);
    ctx.beginPath();
    ctx.moveTo(lx + (h[1] ? (h[1][0] - h[0][0]) * 0.25 : 4), ly0 + (ly1 - ly0) * 0.1);
    ctx.lineTo(lx + 6, ly1 - (ly1 - ly0) * 0.1);
    ctx.stroke();
  }

  function hullOutline(ctx, points, color, w, gloss) {
    var h = hullPoints(points);
    if (!pathPoly(ctx, h)) return;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    h.forEach(function (p) {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    });
    ctx.save();
    if (gloss) {
      ctx.save();
      ctx.clip();
      var bw = maxX - minX, bh = maxY - minY;
      var gx = minX + bw * 0.32, gy = minY + bh * 0.22, gr = Math.max(8, Math.min(bw, bh) * 0.62);
      var rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
      rg.addColorStop(0, 'rgba(255,255,255,.5)');
      rg.addColorStop(0.45, 'rgba(255,255,255,.15)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(minX, minY, bw, bh);
      var rg2 = ctx.createRadialGradient(minX + bw * 0.82, minY + bh * 0.86, 1, minX + bw * 0.82, minY + bh * 0.86, gr * 0.7);
      rg2.addColorStop(0, 'rgba(255,255,255,.28)');
      rg2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg2;
      ctx.fillRect(minX, minY, bw, bh);
      ctx.restore();
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = (w || 1.5) + 1.5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function axisGuide(ctx) {
    if (sc.kind !== 'cylinder' && sc.kind !== 'cone' && sc.kind !== 'frustum') return;
    var b = SOLID[sc.kind];
    var a = proj(v3(0, b.bottom - 0.1, 0)), c = proj(v3(0, b.top + 0.24, 0));
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(122,88,42,.42)';
    ctx.lineWidth = 1.1 * inkK();
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(122,88,42,.7)';
    ctx.font = '800 ' + (9 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
    ctx.fillText('축', c.x + 4 * inkK(), c.y + 9 * inkK());
    ctx.restore();
  }

  function spawnParts(n, x, y, kind, spread) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(0.35, 1) * (spread || 130);
      sc.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        life: 0, max: rnd(360, 900), kind: kind || 'spark', r: rnd(1, 2.6),
        col: kind === 'drop' ? '116,196,240' : (kind === 'star' ? '255,232,150' : '255,255,255')
      });
    }
  }
  function updateParts(dt) {
    for (var i = sc.parts.length - 1; i >= 0; i--) {
      var p = sc.parts[i];
      p.life += dt;
      if (p.life > p.max) { sc.parts.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      p.vy += (p.kind === 'drop' ? 980 : 520) * dt / 1000;
      p.vx *= 0.985;
    }
    for (var r = sc.ripples.length - 1; r >= 0; r--) {
      sc.ripples[r].life += dt;
      if (sc.ripples[r].life > 900) sc.ripples.splice(r, 1);
    }
  }
  function drawParts(ctx) {
    for (var i = 0; i < sc.parts.length; i++) {
      var p = sc.parts[i], k = 1 - p.life / p.max;
      ctx.fillStyle = 'rgba(' + p.col + ',' + (0.85 * k) + ')';
      if (p.kind === 'drop') {
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.75, p.r * 1.35, 0, 0, 6.3); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.4, p.r * k), 0, 6.3); ctx.fill();
      }
    }
  }

  /* ------------------------------------------------------- 절단면 미리보기 */
  function sectionPlaneNow(cand) {
    return { n: cand.spec.n, d: cand.spec.drag ? cand.d : cand.spec.d };
  }
  function sectionNow(cand) {
    return cand.spec.drag ? sectionPolygon(sc.mesh.faces, sectionPlaneNow(cand)) : cand.section;
  }

  function drawSectionGlow(ctx, sec, t, strong) {
    if (!sec || sec.length < 3) return;
    var pts = sec.map(proj), i;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    var pul = 0.6 + 0.4 * Math.sin(t * 0.006);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.10 + 0.12 * pul) + ')';
    ctx.fill();
    ctx.shadowColor = 'rgba(126,240,255,.95)';
    ctx.shadowBlur = (strong ? 16 : 9) * inkK();
    ctx.strokeStyle = 'rgba(226,255,255,' + (0.82 + 0.18 * pul) + ')';
    ctx.lineWidth = (strong ? 3 : 2.2) * inkK();
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,232,160,.92)';
    ctx.lineWidth = 1.05 * inkK();
    ctx.stroke();
    ctx.restore();
  }

  function drawChip(ctx, txt, x, y, color) {
    ctx.save();
    var k = inkK();
    ctx.font = '800 ' + (10 * k).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
    var w = ctx.measureText(txt).width + 16 * k, h = 20 * k;
    x = clamp(x - w / 2, 4, sc.W - w - 4);
    y = clamp(y - h / 2, 4, sc.H - h - 4);
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.strokeStyle = color || 'rgba(120,200,235,.7)';
    ctx.lineWidth = 1.2 * k;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 9 * k); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); }
    ctx.fillStyle = '#1d5f80';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawPreview(t) {
    var cand = sc.cands[ST.sel];
    if (!cand) return;
    var ctx = sc.ctx;
    var sec = sectionNow(cand);
    var c3 = centroid3(sec);
    var cp = proj(c3);
    var g = cand.spec.gest * Math.PI / 180;
    var dx = Math.cos(g), dy = Math.sin(g);
    var L = Math.max(sc.W, sc.H) * 0.9;
    // 제스처 방향 안내선
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(90,160,190,.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cp.x - dx * L, cp.y - dy * L);
    ctx.lineTo(cp.x + dx * L, cp.y + dy * L);
    ctx.stroke();
    ctx.restore();
    drawSectionGlow(ctx, sec, t, !!sc.drag);
    var shape = (SHAPES[cand.shape] || {}).name || '';
    drawChip(ctx, cand.name + ' · ' + shape, cp.x, cp.y - 24 * inkK());
  }

  function drawTrail(ctx) {
    if (!sc.trail.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var i = 1; i < sc.trail.length; i++) {
      var a = sc.trail[i - 1], b = sc.trail[i];
      var age = (now() - b.t) / 320;
      if (age > 1) continue;
      var k = 1 - age;
      ctx.strokeStyle = 'rgba(210,250,255,' + (0.55 * k) + ')';
      ctx.lineWidth = 1 + 7 * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * k) + ')';
      ctx.lineWidth = 0.8 + 2 * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    var last = sc.trail[sc.trail.length - 1];
    var age2 = (now() - last.t) / 320;
    if (age2 < 1) {
      var g = ctx.createRadialGradient(last.x, last.y, 0, last.x, last.y, 16);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * (1 - age2)) + ')');
      g.addColorStop(1, 'rgba(180,245,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(last.x, last.y, 16, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------- 자른 조각 */
  function splitTransform(which, k) {
    var sp = sc.split;
    if (!sp) return null;
    var n = sp.plane.n, pivot = sp.pivot;
    var axis = Math.abs(n.y) > 0.92 ? v3(1, 0, 0) : unit(cross(n, v3(0, 1, 0)));
    var sep = (which === 'top' ? 1 : -0.5) * 0.46 * k;
    var ang = (which === 'top' ? 0.075 : -0.045) * k;
    return function (p) {
      var q = rotAxis(sub(p, pivot), axis, ang);
      return add(add(q, pivot), mul(n, sep));
    };
  }

  function drawSliceScene(t) {
    var ctx = sc.ctx;
    sceneBase(t);
    var b = SOLID[sc.kind] || SOLID.cylinder;
    drawShadow(ctx, b.r, b.bottom);
    axisGuide(ctx);
    var col = PAL[sc.kind] || PAL.cylinder;
    var roundSolid = (sc.kind === 'cylinder' || sc.kind === 'cone' || sc.kind === 'frustum' || sc.kind === 'sphere');
    var k = sc.split ? sc.splitK : 0;
    if (sc.split && k > 0.002) {
      var list = [];
      var tT = splitTransform('top', k), tB = splitTransform('bottom', k);
      pushMeshFaces(list, sc.split.top.faces, tT, col, roundSolid ? 0.58 : 0.72);
      pushMeshFaces(list, sc.split.bottom.faces, tB, mix(col, [190, 120, 60], 0.16), roundSolid ? 0.58 : 0.72);
      drawFaces(ctx, list, { tiny: roundSolid });
      if (roundSolid) {
        var tp = [], bp = [];
        sc.split.top.faces.forEach(function (f) { for (var i = 0; i < f.pts.length; i++) tp.push(f.pts[i]); });
        sc.split.bottom.faces.forEach(function (f) { for (var i = 0; i < f.pts.length; i++) bp.push(f.pts[i]); });
        hullOutline(ctx, tp.map(tT), 'rgba(64,104,138,.5)', 1.3 * inkK());
        hullOutline(ctx, bp.map(tB), 'rgba(120,84,52,.45)', 1.3 * inkK());
      }
      if (now() - sc.flashAt < 240) drawSectionGlow(ctx, sc.split.section, t, true);
    } else {
      var list2 = [];
      pushMeshFaces(list2, sc.mesh.faces, null, col, roundSolid ? 0.56 : 0.72);
      drawFaces(ctx, list2, { tiny: roundSolid });
      if (roundSolid) hullOutline(ctx, sc.mesh.points, 'rgba(52,96,132,.55)', 1.6 * inkK(), true);
    }
    if (ST.phase === 'aim') drawPreview(t);
    drawTrail(ctx);
    drawParts(ctx);
  }

  /* ================================================================ 물 붓기 */
  function waterLevelY(frac, kind) {
    frac = clamp(frac, 0, 1);
    if (kind !== 'sphere') return -1 + frac * 2;
    var R = 1.06, lo = 0, hi = 2 * R, mid, v;
    for (var i = 0; i < 26; i++) {
      mid = (lo + hi) / 2;
      v = mid * mid * (3 * R - mid) / (4 * R * R * R);
      if (v < frac) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2 - R;
  }
  function levelRadius(frac, kind) {
    if (kind !== 'sphere') return 1;
    var y = waterLevelY(frac, kind), R = 1.06;
    return Math.sqrt(Math.max(0.0004, R * R - y * y));
  }

  function waterMesh(kind, frac) {
    if (frac <= 0.004) return null;
    var y = waterLevelY(frac, kind);
    if (kind !== 'sphere') return meshCylinder(0.985, -1.0, Math.max(-0.985, y), 40);
    var R = 1.06, nLon = 32, nLat = 24, faces = [], j, i;
    for (j = 0; j < nLat; j++) {
      var p1 = Math.PI * j / nLat, p2 = Math.PI * (j + 1) / nLat;
      var y1 = R * Math.cos(p1), y2 = R * Math.cos(p2);
      if (y2 > y + 0.0005) continue;   // 수면보다 위에 있는 행은 물이 아니다
      for (i = 0; i < nLon; i++) {
        var a1 = i / nLon * Math.PI * 2, a2 = (i + 1) / nLon * Math.PI * 2;
        var q = [
          v3(R * Math.sin(p1) * Math.cos(a1), y1, R * Math.sin(p1) * Math.sin(a1)),
          v3(R * Math.sin(p1) * Math.cos(a2), y1, R * Math.sin(p1) * Math.sin(a2)),
          v3(R * Math.sin(p2) * Math.cos(a2), y2, R * Math.sin(p2) * Math.sin(a2)),
          v3(R * Math.sin(p2) * Math.cos(a1), y2, R * Math.sin(p2) * Math.sin(a1))
        ];
        // 수면 위로 솟은 꼭짓점은 수면 높이로 눌러 준다
        q = q.map(function (p) { return p.y > y ? v3(p.x, y, p.z) : p; });
        faces.push({ pts: q, mat: 'side' });
      }
    }
    var rr = Math.sqrt(Math.max(0.0004, R * R - y * y));
    faces.push({ pts: ring(rr, y, 30), mat: 'cap' });
    return finalize(faces, v3(0, (y - R) / 2, 0));
  }

  function surfaceRing(ctx, y, rad, t, color, w) {
    var pts = [], n = 32;
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      pts.push(proj(v3(Math.cos(a) * rad, y, Math.sin(a) * rad)));
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1.4;
    ctx.stroke();
  }

  var CUP_MESH = null;
  function cupMesh() {
    if (!CUP_MESH) CUP_MESH = meshFrustum(0.26, 0.44, -0.36, 0.36, 26);
    return CUP_MESH;
  }

  function drawPourScene(t) {
    var ctx = sc.ctx, kind = sc.kind;
    sceneBase(t);
    var b = SOLID[kind] || SOLID.cylinder;
    drawShadow(ctx, kind === 'sphere' ? 1.0 : 1.0, b.bottom);

    var frac = sc.levelShown;
    waterBody(ctx, kind, frac);
    glassShell(ctx, sc.mesh, kind, 'rgba(56,116,152,.55)');

    // 수면 링 + 물결
    if (frac > 0.02) {
      var y = waterLevelY(frac, kind), rad = levelRadius(frac, kind) * 0.985;
      ctx.save();
      surfaceRing(ctx, y, rad, t, 'rgba(255,255,255,.9)', 1.6);
      surfaceRing(ctx, y, rad * 0.985, t, 'rgba(150,225,255,.7)', 0.9);
      for (var r = 0; r < sc.ripples.length; r++) {
        var rp = sc.ripples[r], kk = rp.life / 900;
        if (kk > 1) continue;
        surfaceRing(ctx, y + 0.002, rad * (0.25 + kk * 0.9), t, 'rgba(255,255,255,' + (0.55 * (1 - kk)) + ')', 1.2);
      }
      // 수면 반짝임
      var g = ctx.createRadialGradient(proj(v3(-rad * 0.3, y, 0)).x, proj(v3(0, y, 0)).y, 1, proj(v3(0, y, 0)).x, proj(v3(0, y, 0)).y, Math.max(6, rad * sc.rpx));
      g.addColorStop(0, 'rgba(255,255,255,.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      var cp = proj(v3(0, y, 0));
      ctx.ellipse(cp.x, cp.y, rad * sc.rpx * 1.02, rad * sc.rpx * 0.34, 0, 0, 6.3);
      ctx.fill();
      ctx.restore();
    }

    // 컵
    var tilt = sc.cupTilt;
    var cupPos = v3(-0.86, 1.34 + Math.sin(t * 0.0012) * 0.03, 0.28);
    var tr = function (p) {
      var q = rotAxis(p, v3(0, 0, 1), -tilt * 1.02);
      q = rotAxis(q, v3(1, 0, 0), 0.10);
      return add(q, cupPos);
    };
    glassShell(ctx, { points: cupMesh().points.map(tr) }, 'cylinder', 'rgba(120,160,186,.55)', true);
    // 컵 테두리
    ctx.save();
    var lip = [], i;
    for (i = 0; i < 26; i++) {
      var a = i / 26 * Math.PI * 2;
      lip.push(proj(tr(v3(Math.cos(a) * 0.44, 0.36, Math.sin(a) * 0.44))));
    }
    ctx.beginPath();
    ctx.moveTo(lip[0].x, lip[0].y);
    for (i = 1; i < lip.length; i++) ctx.lineTo(lip[i].x, lip[i].y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();

    // 물줄기
    if (sc.pouring && sc.level < 1.03) {
      var spout = proj(tr(v3(0.44, 0.30, 0)));
      var top = proj(v3(0, waterLevelY(Math.max(frac, 0.02), kind), 0));
      var midx = (spout.x + top.x) / 2 - 6, midy = (spout.y + top.y) / 2;
      ctx.save();
      ctx.lineCap = 'round';
      var layers = [
        ['rgba(96,182,236,.55)', 13],
        ['rgba(140,212,248,.75)', 9],
        ['rgba(196,236,255,.9)', 5],
        ['rgba(255,255,255,.95)', 2]
      ];
      for (var s = 0; s < layers.length; s++) {
        ctx.strokeStyle = layers[s][0];
        ctx.lineWidth = layers[s][1];
        ctx.beginPath();
        ctx.moveTo(spout.x, spout.y);
        ctx.quadraticCurveTo(midx + Math.sin(t * 0.02 + s) * 2, midy, top.x, top.y);
        ctx.stroke();
      }
      ctx.restore();
      // 물방울 튐
      if (Math.random() < 0.7) {
        var kk = rnd(0.2, 0.85);
        var px2 = (1 - kk) * (1 - kk) * spout.x + 2 * (1 - kk) * kk * midx + kk * kk * top.x;
        var py2 = (1 - kk) * (1 - kk) * spout.y + 2 * (1 - kk) * kk * midy + kk * kk * top.y;
        spawnParts(1, px2 + rnd(-3, 3), py2, 'drop', 40);
      }
      if (Math.random() < 0.35) spawnParts(1, top.x + rnd(-8, 8), top.y, 'drop', 90);
      if (Math.random() < 0.12) sc.ripples.push({ life: 0 });
    }

    drawParts(ctx);
  }

  /* ================================================================ 전개도 */
  var NET_PLANE_Y = 0.12;
  function netWorld(p) {
    var a = CAM.yaw, s = sc.netScale;
    return v3(p.x * s * Math.cos(a), p.y * s + NET_PLANE_Y, p.x * s * Math.sin(a));
  }

  function gridRect(cx, cy, w, h, nu, nv) {
    var g = [];
    for (var j = 0; j <= nv; j++) {
      var row = [];
      for (var i = 0; i <= nu; i++) {
        row.push({ x: cx - w / 2 + w * i / nu, y: cy - h / 2 + h * j / nv });
      }
      g.push(row);
    }
    return g;
  }
  function polyDisc(cx, cy, r, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return out;
  }
  function gridSector(cx, cy, L, ang, nu, nv) {
    var g = [];
    for (var j = 0; j <= nv; j++) {
      var row = [];
      for (var i = 0; i <= nu; i++) {
        var a = ang * (i / nu);
        var r = L * (j / nv);
        row.push({ x: cx + Math.sin(a) * r, y: cy + Math.cos(a) * r });
      }
      g.push(row);
    }
    return g;
  }

  function buildNetPieces(round) {
    var solid = round.solid, pieces = [], i;
    var N = 32;
    if (solid === 'cylinder') {
      var W = Math.PI * 2, H = 2;
      // 옆면(직사각형) → 원기둥 옆면
      var g = gridRect(0, 0.75, W, H, 30, 3);
      var dg = [];
      for (var j = 0; j <= 3; j++) {
        var row = [];
        for (i = 0; i <= 30; i++) {
          var a = i / 30 * Math.PI * 2;
          row.push(v3(Math.cos(a), 1 - 2 * j / 3, Math.sin(a)));
        }
        dg.push(row);
      }
      pieces.push({ type: 'rect', label: '옆면', mode: 'grid', grid: g, dst: dg, color: [255, 243, 214], edge: 'rgba(90,140,180,.55)' });
      // 밑면 두 개
      [-1.9, 1.9].forEach(function (cx, k) {
        var p = polyDisc(cx, -1.5, 1, N);
        var cap = ring(1, k === 0 ? 1 : -1, N);
        pieces.push({ type: 'circle', label: '밑면', mode: 'poly', poly: p, dst: cap, color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
      });
    } else if (solid === 'cone') {
      var L = 3, ang = Math.PI * 2 / 3;
      var sg = gridSector(0, 1.62, L, ang, 26, 4);
      var dg2 = [];
      for (var j2 = 0; j2 <= 4; j2++) {
        var row2 = [];
        for (i = 0; i <= 26; i++) {
          var a2 = i / 26 * Math.PI * 2;
          var rr = 1 - j2 / 4;
          row2.push(v3(Math.cos(a2) * rr, 1 - 2 * (j2 / 4), Math.sin(a2) * rr));
        }
        dg2.push(row2);
      }
      pieces.push({ type: 'sector', label: '옆면', mode: 'grid', grid: sg, dst: dg2, color: [255, 238, 214], edge: 'rgba(190,120,70,.6)' });
      var pc = polyDisc(0, -2.35, 1, N);
      pieces.push({ type: 'circle', label: '밑면', mode: 'poly', poly: pc, dst: ring(1, -1, N), color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
    } else if (solid === 'tetra') {
      var a3 = 0.78;
      var V = [v3(a3, a3, a3), v3(a3, -a3, -a3), v3(-a3, a3, -a3), v3(-a3, -a3, a3)];
      var faces = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
      var side = 1.72, Rt = side / Math.sqrt(3);
      var c2 = { x: 0, y: 0.25 };
      var tri = [0, 1, 2].map(function (k) {
        var a4 = -Math.PI / 2 + k * Math.PI * 2 / 3;
        return { x: c2.x + Math.cos(a4) * Rt, y: c2.y + Math.sin(a4) * Rt };
      });
      var allTri = [tri];
      for (var e = 0; e < 3; e++) {
        var a5 = tri[(e + 1) % 3], b5 = tri[(e + 2) % 3], o = tri[e];
        var mx = (a5.x + b5.x) / 2, my = (a5.y + b5.y) / 2;
        allTri.push([a5, b5, { x: 2 * mx - o.x, y: 2 * my - o.y }]);
      }
      for (var f = 0; f < 4; f++) {
        var fv = faces[f].map(function (ix) { return V[ix]; });
        pieces.push({ type: 'triangle', label: '정삼각형', mode: 'poly', poly: allTri[f], dst: [fv[0], fv[1], fv[2]], color: [228, 246, 236], edge: 'rgba(60,140,110,.55)' });
      }
    } else if (solid === 'prism') {
      var rp = PRISM_R, pts2 = [];
      for (i = 0; i < 3; i++) {
        var ap = -Math.PI / 2 + i * Math.PI * 2 / 3;
        pts2.push({ x: Math.cos(ap) * rp, y: Math.sin(ap) * rp });
      }
      var pw = 1.36;
      for (var r3 = 0; r3 < 3; r3++) {
        var cx3 = (r3 - 1) * pw;
        var rectPts = [{ x: cx3 - pw / 2, y: -1 }, { x: cx3 + pw / 2, y: -1 }, { x: cx3 + pw / 2, y: 1 }, { x: cx3 - pw / 2, y: 1 }];
        var am = -Math.PI / 2 + (r3 + 1) * Math.PI * 2 / 3;
        var bm = -Math.PI / 2 + (r3 + 2) * Math.PI * 2 / 3;
        var dst2 = [
          v3(Math.cos(am) * rp, -1, Math.sin(am) * rp),
          v3(Math.cos(bm) * rp, -1, Math.sin(bm) * rp),
          v3(Math.cos(bm) * rp, 1, Math.sin(bm) * rp),
          v3(Math.cos(am) * rp, 1, Math.sin(am) * rp)
        ];
        pieces.push({ type: 'rect', label: '옆면', mode: 'poly', poly: rectPts, dst: dst2, color: [255, 243, 214], edge: 'rgba(90,140,180,.55)' });
      }
      [-2.95, 2.95].forEach(function (cx4, k2) {
        var triPts = pts2.map(function (p) { return { x: cx4 + p.x * 0.86, y: p.y * 0.86 }; });
        var yb = k2 === 0 ? 1 : -1;
        var dt = pts2.map(function (p) { return v3(p.x, yb, p.y); });
        if (k2 === 0) dt = dt.reverse();
        pieces.push({ type: 'triangle', label: '삼각형 밑면', mode: 'poly', poly: triPts, dst: dt, color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
      });
    }
    // 전개도 스케일: 캔버스 안에 들어가게
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    pieces.forEach(function (pc2) {
      var pts = pc2.mode === 'grid' ? pc2.grid.reduce(function (a, r) { return a.concat(r); }, []) : pc2.poly;
      pts.forEach(function (p) {
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      });
    });
    var bw = Math.max(0.1, maxX - minX), bh = Math.max(0.1, maxY - minY);
    sc.netBox = { bw: bw, bh: bh };
    sc.netCenter = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    // 중심 정렬
    pieces.forEach(function (pc3) {
      var shift = function (p) { return { x: p.x - sc.netCenter.x, y: p.y - sc.netCenter.y }; };
      if (pc3.mode === 'grid') pc3.grid = pc3.grid.map(function (row) { return row.map(shift); });
      else pc3.poly = pc3.poly.map(shift);
    });
    sc.netPieces = pieces;
  }

  function pieceWorld(p2, p3, e) {
    var a = netWorld(p2);
    if (!p3) return a;
    var q = lerp3(a, p3, e);
    q.y += Math.sin(Math.PI * e) * 0.16;
    return q;
  }

  function drawNetScene(t) {
    var round = ST.round;
    var ctx = sc.ctx;
    sceneBase(t);
    var list = [];
    var k = sc.foldK;
    // 접히는 애니메이션: 조각마다 조금씩 늦게
    var seen = {}, idx = 0;
    sc.netPieces.forEach(function (pc) {
      seen[pc.type] = (seen[pc.type] || 0) + 1;
      if ((ST.pieces[pc.type] || 0) < seen[pc.type]) {
        // 아직 놓지 않은 조각: 점선 윤곽만
        var ghost = [];
        if (pc.mode === 'grid') {
          var gg = pc.grid, nu0 = gg[0].length - 1, nv0 = gg.length - 1, i0;
          for (i0 = 0; i0 <= nu0; i0++) ghost.push(netWorld(gg[0][i0]));
          for (i0 = 1; i0 <= nv0; i0++) ghost.push(netWorld(gg[i0][nu0]));
          for (i0 = nu0 - 1; i0 >= 0; i0--) ghost.push(netWorld(gg[nv0][i0]));
          for (i0 = nv0 - 1; i0 >= 0; i0--) ghost.push(netWorld(gg[i0][0]));
        } else {
          pc.poly.forEach(function (p) { ghost.push(netWorld(p)); });
        }
        var gl2 = ghost.map(proj);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(150,140,120,.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gl2[0].x, gl2[0].y);
        for (var q2 = 1; q2 < gl2.length; q2++) ctx.lineTo(gl2[q2].x, gl2[q2].y);
        ctx.closePath(); ctx.stroke();
        ctx.restore();
        return;
      }
      idx++;
      var delay = 0.10 * (idx - 1);
      var e = k <= 0 ? 0 : easeInOut(clamp((k - delay) / (1 - delay || 1), 0, 1));
      if (pc.mode === 'grid') {
        var g = pc.grid, dg = pc.dst;
        var nu = g[0].length - 1, nv = g.length - 1;
        var wpts = [];
        for (var j = 0; j <= nv; j++) {
          var row = [];
          for (var i = 0; i <= nu; i++) row.push(pieceWorld(g[j][i], dg[j][i], e));
          wpts.push(row);
        }
        for (j = 0; j < nv; j++) {
          for (i = 0; i < nu; i++) {
            collectFace(list, [wpts[j][i], wpts[j][i + 1], wpts[j + 1][i + 1], wpts[j + 1][i]], null, {
              mat: 'paper', color: pc.color, alpha: 0.94
            });
          }
        }
      } else {
        var p2 = pc.poly, d2 = pc.dst, n2 = p2.length;
        var wp = [];
        for (var q = 0; q < n2; q++) wp.push(pieceWorld(p2[q], d2[q], e));
        var c3 = v3(0, 0, 0);
        wp.forEach(function (p) { c3 = add(c3, p); });
        c3 = mul(c3, 1 / n2);
        for (var s = 0; s < n2; s++) {
          collectFace(list, [c3, wp[s], wp[(s + 1) % n2]], null, { mat: 'paper', color: pc.color, alpha: 0.94 });
        }
      }
    });
    // 접힌 뒤 살짝 반짝
    if (sc.folded && k > 0.7) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gl = (k - 0.7) / 0.3;
      var g2 = ctx.createRadialGradient(sc.ctr.x, sc.ctr.y, 2, sc.ctr.x, sc.ctr.y, sc.rpx * 1.4);
      g2.addColorStop(0, 'rgba(255,250,220,' + (0.35 * gl * (1 - gl * 0.4)) + ')');
      g2.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, sc.W, sc.H);
      ctx.restore();
    }
    drawFaces(ctx, list, {});
    // 접힘이 끝나면 같은 자리에 메시를 덮어 단단한 입체로 마감
    if (sc.foldK > 0.86) {
      var cover = clamp((sc.foldK - 0.86) / 0.14, 0, 1);
      var mv = [];
      pushMeshFaces(mv, sc.mesh.faces, null, [246, 232, 200], 0.95 * cover);
      drawFaces(ctx, mv, { tiny: false });
      hullOutline(ctx, sc.mesh.points, 'rgba(150,120,70,' + (0.5 * cover) + ')', 1.4 * inkK(), true);
    }
    if (!sc.folded) {
      ctx.save();
      /* 작업대(진한 나무색) 위에 글자만 놓으면 읽기 어려워 — 흰 알약 배경을 깐다 */
      var k0 = inkK();
      ctx.font = '800 ' + (9.5 * k0).toFixed(1) + 'px ui-monospace,monospace';
      var txt = '전개도 · 조각을 골라 붙이세요';
      var tw = ctx.measureText(txt).width + 18 * k0;
      var th = 18 * k0;
      var cx0 = sc.W / 2 - tw / 2, cy0 = sc.H - th - 7 * k0;
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx0, cy0, tw, th, 9 * k0); ctx.fill(); }
      else ctx.fillRect(cx0, cy0, tw, th);
      ctx.fillStyle = 'rgba(122,88,42,.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, sc.W / 2, cy0 + th / 2 + 0.5);
      ctx.restore();
    }
    drawParts(ctx);
  }

  /* ============================================================ 타이틀 아트 */
  var TCV = null, TX = null, TW = 0, TH = 0;
  function drawTitleArt(t) {
    if (!TCV) { TCV = $('cv-title'); if (!TCV) return; TX = TCV.getContext('2d'); }
    var r = TCV.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    if (Math.round(r.width) !== TW || Math.round(r.height) !== TH) {
      TW = Math.round(r.width); TH = Math.round(r.height);
      TCV.width = Math.round(TW * dpr); TCV.height = Math.round(TH * dpr);
      TX.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    var ctx = TX;
    ctx.clearRect(0, 0, TW, TH);
    var g = ctx.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, '#fff8e8'); g.addColorStop(0.55, '#ffedcf'); g.addColorStop(1, '#f3d6b0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    var lamp = ctx.createRadialGradient(TW * 0.5, -TH * 0.1, 2, TW * 0.5, -TH * 0.1, TH * 0.8);
    lamp.addColorStop(0, 'rgba(255,246,210,.9)'); lamp.addColorStop(1, 'rgba(255,246,210,0)');
    ctx.fillStyle = lamp; ctx.fillRect(0, 0, TW, TH);
    // 작업대
    var deck = TH * 0.66;
    var wg = ctx.createLinearGradient(0, deck, 0, TH);
    wg.addColorStop(0, '#e9bd8c'); wg.addColorStop(1, '#c08a55');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-TW * 0.06, deck); ctx.lineTo(TW * 1.06, deck); ctx.lineTo(TW * 1.12, TH * 1.02); ctx.lineTo(-TW * 0.12, TH * 1.02);
    ctx.closePath(); ctx.fill();
    // 벽 선반 + 병
    var shelfY = TH * 0.20;
    ctx.fillStyle = 'rgba(206,164,112,.35)';
    ctx.fillRect(TW * 0.03, shelfY, TW * 0.94, TH * 0.008);
    [[0.13, 0.05, 0.10], [0.23, 0.04, 0.075], [0.72, 0.045, 0.09], [0.83, 0.055, 0.10]].forEach(function (j, i) {
      var x = TW * j[0], w = TW * j[1], hh = TH * j[2];
      ctx.fillStyle = ['rgba(126,196,214,.45)', 'rgba(240,180,150,.45)', 'rgba(186,176,232,.42)', 'rgba(255,206,120,.45)'][i % 4];
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - w / 2, shelfY - hh, w, hh, w * 0.3); else ctx.rect(x - w / 2, shelfY - hh, w, hh);
      ctx.fill();
    });

    var save = { s: CAM.s, cx: CAM.cx, cy: CAM.cy };
    CAM.yaw = -0.44; CAM.pitch = 0.34;
    // 원기둥 + 물
    var cyl = meshOf('cylinder');
    fitView(cyl, TW, TH, 0.00, 0.36, 0.40, 0.26);
    var list = [];
    pushMeshFaces(list, cyl.faces, null, PAL.cylinder, 0.58);
    var wm = waterMesh('cylinder', 0.62);
    if (wm) pushMeshFaces(list, wm.faces, null, PAL.water, 0.86);
    drawFaces(ctx, list, { tiny: true });
    hullOutline(ctx, cyl.points, 'rgba(52,96,132,.5)', 1.4, true);
    var yW = waterLevelY(0.62, 'cylinder');
    ctx.save(); surfaceRing(ctx, yW, 0.98, t, 'rgba(255,255,255,.9)', 1.3); ctx.restore();

    // 구
    var sph = meshOf('sphere');
    fitView(sph, TW, TH, 0.60, 0.24, 0.38, 0.28);
    var l2 = []; pushMeshFaces(l2, sph.faces, null, PAL.sphere, 0.52); drawFaces(ctx, l2, { tiny: true });
    hullOutline(ctx, sph.points, 'rgba(40,120,96,.5)', 1.4, true);

    // 원뿔(비스듬히 잘린 두 조각)
    var cone = meshOf('cone');
    fitView(cone, TW, TH, 0.30, 0.52, 0.42, 0.26);
    var plane = { n: unit(v3(0.2, 1, 0.1)), d: 0.08 };
    var sp = splitMesh(cone, plane);
    var kk = 0.62 + Math.sin(t * 0.0016) * 0.06;
    var pivot = centroid3(sp.section);
    var axis = unit(cross(plane.n, v3(0, 1, 0)));
    var trT = function (p) { return add(add(rotAxis(sub(p, pivot), axis, 0.12), pivot), mul(plane.n, 0.34 * kk)); };
    var trB = function (p) { return add(add(rotAxis(sub(p, pivot), axis, -0.05), pivot), mul(plane.n, -0.16 * kk)); };
    var l3 = [];
    pushMeshFaces(l3, sp.top.faces, trT, PAL.cone, 0.6);
    pushMeshFaces(l3, sp.bottom.faces, trB, mix(PAL.cone, [200, 130, 90], 0.2), 0.6);
    drawFaces(ctx, l3, { tiny: true });
    var conePtsTop = [], conePtsBot = [];
    sp.top.faces.forEach(function (ff) { for (var ii = 0; ii < ff.pts.length; ii++) conePtsTop.push(ff.pts[ii]); });
    sp.bottom.faces.forEach(function (ff) { for (var ii = 0; ii < ff.pts.length; ii++) conePtsBot.push(ff.pts[ii]); });
    hullOutline(ctx, conePtsTop.map(trT), 'rgba(160,90,50,.45)', 1.1);
    hullOutline(ctx, conePtsBot.map(trB), 'rgba(160,90,50,.4)', 1.1);

    // 칼날 궤적
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gx = TW * 0.18, gy = TH * 0.72, gx2 = TW * 0.86, gy2 = TH * 0.40;
    var lg = ctx.createLinearGradient(gx, gy, gx2, gy2);
    lg.addColorStop(0, 'rgba(160,240,255,0)');
    lg.addColorStop(0.4, 'rgba(200,250,255,.55)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = lg; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(TW * 0.5, TH * 0.5, gx2, gy2); ctx.stroke();
    ctx.restore();
    // 반짝이
    for (var i = 0; i < 14; i++) {
      var ph = i * 1.7, al = 0.28 + 0.5 * Math.abs(Math.sin(t * 0.0022 + ph));
      var sx = TW * (0.14 + ((i * 37) % 100) / 100 * 0.74);
      var sy = TH * (0.16 + ((i * 53) % 100) / 100 * 0.52);
      ctx.fillStyle = 'rgba(255,244,190,' + al + ')';
      ctx.beginPath(); ctx.arc(sx, sy, 1.1 + (i % 3) * 0.5, 0, 6.3); ctx.fill();
    }
    // 비네트
    var vg = ctx.createRadialGradient(TW / 2, TH * 0.48, TW * 0.3, TW / 2, TH * 0.48, TW * 0.8);
    vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(96,62,28,.18)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, TW, TH);
    CAM.s = save.s; CAM.cx = save.cx; CAM.cy = save.cy;
  }

  /* ====================================================== 오개념 다이어그램 */
  function shapePath(ctx, shape, cx, cy, s) {
    ctx.beginPath();
    if (shape === 'circle' || shape === 'bigCircle') {
      ctx.arc(cx, cy, s * (shape === 'bigCircle' ? 0.9 : 0.62), 0, 6.3);
    } else if (shape === 'ellipse') {
      ctx.ellipse(cx, cy, s * 0.92, s * 0.46, 0, 0, 6.3);
    } else if (shape === 'square') {
      ctx.rect(cx - s * 0.62, cy - s * 0.62, s * 1.24, s * 1.24);
    } else if (shape === 'rect') {
      ctx.rect(cx - s * 0.9, cy - s * 0.5, s * 1.8, s);
    } else if (shape === 'triangle') {
      ctx.moveTo(cx, cy - s * 0.8); ctx.lineTo(cx + s * 0.78, cy + s * 0.5); ctx.lineTo(cx - s * 0.78, cy + s * 0.5); ctx.closePath();
    } else if (shape === 'isoTriangle') {
      ctx.moveTo(cx, cy - s * 0.82); ctx.lineTo(cx + s * 0.58, cy + s * 0.55); ctx.lineTo(cx - s * 0.58, cy + s * 0.55); ctx.closePath();
    } else if (shape === 'trapezoid') {
      ctx.moveTo(cx - s * 0.42, cy - s * 0.55); ctx.lineTo(cx + s * 0.42, cy - s * 0.55);
      ctx.lineTo(cx + s * 0.78, cy + s * 0.5); ctx.lineTo(cx - s * 0.78, cy + s * 0.5); ctx.closePath();
    } else if (shape === 'hexagon') {
      for (var i = 0; i < 6; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 3;
        var x = cx + Math.cos(a) * s * 0.78, y = cy + Math.sin(a) * s * 0.78;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  }

  function drawDiag(cvs, d) {
    if (!cvs) return;
    var w = cvs.clientWidth || 74, h = cvs.clientHeight || 56;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    var ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    var gotName = d.kind === 'cut' ? (SHAPES[d.got] || {}).name : '';
    var tgtName = d.kind === 'cut' ? (SHAPES[d.target] || {}).name : '';
    if (d.kind === 'cut') {
      var s = Math.min(w * 0.19, h * 0.3);
      // 낸 단면
      ctx.strokeStyle = '#e2576f'; ctx.fillStyle = 'rgba(255,190,200,.35)'; ctx.lineWidth = 1.3;
      shapePath(ctx, d.got, w * 0.26, h * 0.46, s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b33049'; ctx.font = '700 7px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('낸 단면', w * 0.26, h * 0.88);
      // 목표
      ctx.strokeStyle = '#0b9d7a'; ctx.fillStyle = 'rgba(150,235,205,.35)'; ctx.lineWidth = 1.3;
      shapePath(ctx, d.target, w * 0.70, h * 0.46, s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b7d63';
      ctx.fillText('목표', w * 0.70, h * 0.88);
      ctx.font = '800 9px Pretendard,sans-serif'; ctx.fillStyle = '#c8d4e0'; ctx.fillText('→', w * 0.48, h * 0.5);
    } else if (d.kind === 'ratio') {
      // 원뿔 1 : 구 2 : 원기둥 3
      var vals = [1, 2, 3], names = ['뿔', '구', '기둥'];
      for (var i = 0; i < 3; i++) {
        var bh = (h - 16) * vals[i] / 3;
        var bx = w * 0.12 + i * w * 0.28;
        ctx.fillStyle = ['#ffb080', '#6edcba', '#8cd0f0'][i];
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, h - 10 - bh, w * 0.16, bh, 3); else ctx.rect(bx, h - 10 - bh, w * 0.16, bh);
        ctx.fill();
        ctx.fillStyle = '#6b7d92'; ctx.font = '700 7px Pretendard,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(names[i] + ' ' + vals[i], bx + w * 0.08, h - 2);
      }
    } else if (d.kind === 'base') {
      var s2 = Math.min(w * 0.16, h * 0.26);
      ctx.strokeStyle = '#59b6e8'; ctx.fillStyle = 'rgba(150,215,245,.4)'; ctx.lineWidth = 1.2;
      shapePath(ctx, 'circle', w * 0.24, h * 0.40, s2); ctx.fill(); ctx.stroke();
      shapePath(ctx, 'circle', w * 0.24, h * 0.72, s2 * 0.7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b6f96'; ctx.font = '700 7px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('원기둥 밑면 2', w * 0.26, h - 2);
      ctx.strokeStyle = '#e0a300'; ctx.fillStyle = 'rgba(255,225,150,.45)';
      shapePath(ctx, 'circle', w * 0.72, h * 0.55, s2 * 0.9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a06f00'; ctx.fillText('원뿔 밑면 1', w * 0.72, h - 2);
    } else if (d.kind === 'diam') {
      ctx.strokeStyle = '#8f7be8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(w * 0.34, h * 0.46, Math.min(w * 0.2, h * 0.32), 0, 6.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.34 - w * 0.2, h * 0.46); ctx.lineTo(w * 0.34 + w * 0.2, h * 0.46); ctx.stroke();
      ctx.fillStyle = '#6b5bb8'; ctx.font = '700 7.5px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('지름 4', w * 0.34, h * 0.9);
      ctx.fillStyle = '#e0a300';
      ctx.fillText('반지름 2', w * 0.74, h * 0.5);
      ctx.strokeStyle = '#e0a300';
      ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.46); ctx.lineTo(w * 0.9, h * 0.46); ctx.stroke();
    }
  }

  /* ================================================================= 흐름 */
  var LEGACY_KEY = 'arcade.6.solid-slice.save';   /* 2022 개정 교육과정 8단원 체제 이전 키 */
  function loadSave() {
    try {
      if (!global.localStorage.getItem(SAVE_KEY)) {
        var old = global.localStorage.getItem(LEGACY_KEY);
        if (old) {
          global.localStorage.setItem(SAVE_KEY, old);
          /* 이사가 끝난 옛 키는 지운다. 남겨 두면 '기기 기록 지우기' 직후
             loadSave가 옛 키를 되살려 기록이 지워지지 않는다. */
          global.localStorage.removeItem(LEGACY_KEY);
        }
      }
    } catch (e) { }
    ST.save = global.ArcadeSave.read(SAVE_KEY, SAVE_DEF);
    if (!ST.save.best) ST.save.best = { score: 0, grade: '-', accuracy: 0, ta: 0, endless: 0 };
    if (!ST.save.misses) ST.save.misses = {};
  }
  function writeSave() { ST.save.updatedAt = global.ArcadeSave.nowIso(); global.ArcadeSave.write(SAVE_KEY, ST.save); }

  function show(name) {
    ST.screen = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.setAttribute('data-screen', name);
    document.body.classList.toggle('playing', name === 'play');
    document.documentElement.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      /* 플레이 화면을 떠나면 콤보 팝업·토스트가 다음 화면을 가리지 않게 즉시 닫는다 */
      var cp = $('combo-pop'), ts = $('toast');
      if (cp) cp.classList.remove('show');
      if (ts) ts.classList.remove('show');
    }
    if (name === 'play') nudgeSize();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* 플레이 화면 전환 직후에는 레이아웃이 아직 안정되지 않을 수 있어
     몇 프레임에 걸쳐 캐비닛 크기를 다시 잡아 준다(폰·태블릿·PC 공통). */
  var nudgeT = [];
  function nudgeSize() {
    nudgeT.forEach(function (t) { global.clearTimeout(t); });
    nudgeT = [];
    [0, 120, 420].forEach(function (ms) {
      nudgeT.push(global.setTimeout(function () {
        if (ST.screen === 'play') sizeCabinet();
      }, ms));
    });
  }

  /* ============================================================= 일시정지 */
  function pauseGame() {
    if (ST.screen !== 'play' || !ST.round || ST.paused) return;
    ST.paused = true;
    ST.pauseT0 = now();
    stopPour();
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.remove('on');
    var stg = STAGES[ST.stageIdx] || STAGES[0];
    var nm = stg.name.replace(/^[^·]*·\s*/, '');
    $('pause-title').textContent = ST.mode === 'lesson' ? stg.badge + ' ' + nm
      : (ST.mode === 'endless' ? '∞ 무한 모드' : (ST.mode === 'timeattack' ? '⏱ 60초 타임어택' : '★ 챌린지 모드'));
    $('pause-goal').innerHTML = ST.round.prompt || '';
    var bits = [];
    if (ST.mode === 'lesson') {
      var done = 0;
      for (var s = 0; s < ST.stageIdx; s++) done += STAGES[s].rounds.length;
      bits.push('전체 ' + (done + ST.roundIdx + 1) + ' / ' + D.TOTAL_ROUNDS + '문제');
      bits.push('이 스테이지 ' + (ST.roundIdx + 1) + ' / ' + ST.rounds.length);
    } else if (ST.mode === 'timeattack') {
      bits.push('남은 시간 ' + (Math.max(0, ST.tl) / 1000).toFixed(1) + '초');
      bits.push('정답 ' + ST.stats.correct);
    } else if (ST.mode === 'endless') {
      bits.push('라운드 ' + (ST.roundIdx + 1));
      bits.push('목숨 ' + Math.max(0, ST.lives));
    } else {
      bits.push('라운드 ' + (ST.roundIdx + 1) + ' / ' + ST.rounds.length);
    }
    bits.push('점수 ' + ST.score);
    $('pause-stats').innerHTML = bits.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('');
    $('btn-restart').textContent = ST.mode === 'lesson' ? '이 스테이지 처음부터' : '이 모드 처음부터';
    $('pause-ov').classList.add('on');
    $('pause-ov').setAttribute('aria-hidden', 'false');
    document.body.classList.add('paused');
  }

  function closePause() {
    ST.paused = false;
    var ov = $('pause-ov');
    if (ov) { ov.classList.remove('on'); ov.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('paused');
  }

  function resumeGame() {
    if (!ST.paused) return;
    var d = now() - (ST.pauseT0 || now());
    ST.roundStart += d;
    if (ST.stats.startedAt) ST.stats.startedAt += d;
    if (sc.splitAt) sc.splitAt += d;
    if (sc.foldAt) sc.foldAt += d;
    lastT = now();
    closePause();
    if (ST.nextPending) { ST.nextPending = false; nextRound(); }
  }

  function restartHere() {
    closePause();
    if (ST.mode === 'lesson') {
      var snap = ST.stageSnap;
      if (snap) {
        ST.score = snap.score;
        ST.streak = 0; ST.bestStreak = snap.bestStreak;
        ST.stats = JSON.parse(JSON.stringify(snap.stats));
      }
      beginStage();
      return;
    }
    if (ST.mode === 'timeattack') startTimeAttack();
    else if (ST.mode === 'endless') startEndless();
    else startChallenge();
  }

  function goTitle() {
    if (ST.paused) closePause(true);
    var st = ST.save.stage || 1;
    var started = st > 1 || (ST.save.best.grade && ST.save.best.grade !== '-') || (ST.save.best.endless || 0) > 0;
    $('btn-continue').style.display = started ? '' : 'none';
    var bits = [];
    if (ST.save.best.grade && ST.save.best.grade !== '-') bits.push('수업 ' + ST.save.best.grade + '등급');
    if ((ST.save.best.ta || 0) > 0) bits.push('60초 ' + ST.save.best.ta + '점');
    if ((ST.save.best.endless || 0) > 0) bits.push('무한 ' + ST.save.best.endless + '점');
    $('title-best').innerHTML = bits.length ? '내 기록 · <b>' + bits.join(' · ') + '</b>' : '아직 기록이 없어요 — 한 판 돌려 볼까요?';
    $('record-ribbon').classList.remove('on');
    show('title');
    drawTitleArt(now());
  }

  function startLesson(resume) {
    ST.mode = 'lesson';
    ST.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.stageIdx = resume ? clamp((ST.save.stage || 1) - 1, 0, STAGES.length - 1) : 0;
    ST.score = 0; ST.streak = 0; ST.bestStreak = 0;
    ST.save.stage = Math.min(ST.save.stage || 1, STAGES.length);
    openIntro();
  }

  function openIntro() {
    var st = STAGES[ST.stageIdx];
    $('intro-badge').textContent = st.badge;
    $('intro-name').textContent = st.name;
    $('intro-concept').innerHTML = st.concept;
    $('intro-text').innerHTML = st.intro;
    $('intro-tip').innerHTML = st.tip;
    $('intro-rounds').textContent = st.rounds.length + '문제 · ' + (st.minutes || '3분');
    $('intro-step').textContent = (ST.stageIdx + 1) + ' / ' + STAGES.length;
    var dots = '';
    STAGES.forEach(function (s, i) {
      dots += '<span class="idot' + (i < ST.stageIdx ? ' done' : (i === ST.stageIdx ? ' on' : '')) + '"></span>';
    });
    $('intro-dots').innerHTML = dots;
    $('btn-intro-go').textContent = ST.stageIdx === 0 ? '튜토리얼 시작' : '스테이지 시작';
    show('intro');
  }

  function beginStage() {
    var st = STAGES[ST.stageIdx];
    ST.rounds = st.rounds.slice();
    ST.roundIdx = 0;
    var ps = ST.stats.perStage.filter(function (p) { return p.idx === ST.stageIdx; })[0];
    if (!ps) {
      ps = {
        idx: ST.stageIdx, badge: st.badge,
        name: st.name.replace(/^[^·]*·\s*/, ''),
        total: ST.rounds.length, firstTry: 0
      };
      ST.stats.perStage.push(ps);
    }
    show('play');
    requestAnimationFrame(function () { sizeCabinet(); startRound(); });
    /* '이 스테이지 처음부터'를 위해 스테이지 시작 시점 기록을 남긴다 */
    ST.stageSnap = {
      score: ST.score, bestStreak: ST.bestStreak,
      stats: JSON.parse(JSON.stringify(ST.stats))
    };
  }

  /* ------------------------------------------------------------- 캐비닛 크기 */
  /* 모바일 세로(767px 이하)는 9:16 캐비닛 그대로.
     태블릿·PC 가로(768px 이상)는 9:16 틀을 풀고, 가용 영역(최대 1120px 폭)을
     4:3 ~ 16:10 사이 비율로 꽉 채우는 와이드 캔버스로 키운다. */
  var WIDE_MIN_AR = 4 / 3, WIDE_MAX_AR = 16 / 10, WIDE_CAP = 1120, BAR_CAP = 880;
  function sizeCabinet() {
    if (ST.screen !== 'play') return;
    var cab = $('cabinet');
    if (!cab) return;
    var r = cab.getBoundingClientRect();
    var maxW = r.width, maxH = r.height, w, h;
    if ((global.innerWidth || 0) >= 768) {
      maxW = Math.min(maxW, WIDE_CAP);
      /* 캔버스 액자(10~11px 테두리)가 아래 조작 바를 덮지 않게 위아래 여유를 뺀다 */
      maxH = maxH - 24;
      if (!(maxW > 120) || !(maxH > 90)) return;
      /* 세로 태블릿(768×1024 등)은 가용 영역이 위아래로 길다. 4:3 하한을 그대로 두면
         캔버스 위아래가 절반씩 비어 도형이 작게 보이므로, 세로 화면에서는 정사각형 쪽까지 허용. */
      var portrait = (global.innerHeight || 0) > (global.innerWidth || 0) * 1.05;
      var ar = clamp(maxW / maxH, portrait ? 0.84 : WIDE_MIN_AR, WIDE_MAX_AR);
      w = Math.min(maxW, maxH * ar);
      h = w / ar;
    } else {
      maxW = Math.min(maxW, 560);
      maxH = maxH - 16;
      w = Math.min(maxW, maxH * 9 / 16);
      if (!(w > 40)) return;
      h = w * 16 / 9;
    }
    var wr = $('wrap');
    wr.style.width = w.toFixed(1) + 'px';
    wr.style.height = h.toFixed(1) + 'px';
    var barW = Math.min(w, BAR_CAP).toFixed(1) + 'px';
    $('hud').style.width = barW;
    $('play-head').style.width = barW;
    $('controls').style.width = barW;
    $('hud').classList.toggle('narrow', w < 392);
    var prevW = sc.W, prevH = sc.H;
    setCanvasSize(w, h);
    if (ST.round && !sc.skipRelayout && (Math.abs(prevW - sc.W) > 1 || Math.abs(prevH - sc.H) > 1)) layoutCurrentScene();
  }

  function layoutCurrentScene() {
    if (!ST.round) return;
    var sel = ST.sel;
    layoutScene(sceneRegion(ST.round.mode));
    buildCandidates(ST.round);
    ST.sel = clamp(sel, 0, Math.max(0, sc.cands.length - 1));
    renderTarget();
  }

  /* ---------------------------------------------------------------- 라운드 */
  function capOf() { var r = ST.round; return (r && r.vessel === 'sphere') ? 2 : 3; }

  function startRound() {
    var r = ST.round = ST.rounds[ST.roundIdx];
    ST.nextPending = false;
    ST.phase = 'aim'; ST.attempts = 0; ST.sel = 0; ST.cupCount = 0; ST.coeff = 0; ST.ok = false;
    ST.roundStart = now(); ST.pieces = {};
    (r.pieces || []).forEach(function (p) { ST.pieces[p.type] = 0; });
    ST.tlMax = 0;
    if (ST.mode === 'endless') {
      ST.tlMax = Math.max(11000, 24000 - ST.roundIdx * 1100);
      ST.tl = ST.tlMax;
      if (ST.roundIdx > 0 && ST.roundIdx % 4 === 0) { toast('속도 상승! 판정이 빨라집니다'); A.speedup(); }
    } else if (ST.mode === 'timeattack') {
      ST.tlMax = 60000;
    }
    $('prompt').innerHTML = r.prompt || '';
    var badge = ST.mode === 'lesson' ? STAGES[ST.stageIdx].badge
      : (ST.mode === 'endless' ? '∞' : (ST.mode === 'timeattack' ? '⏱' : '★'));
    var nm = ST.mode === 'lesson' ? STAGES[ST.stageIdx].name
      : (ST.mode === 'endless' ? '무한 모드' : (ST.mode === 'timeattack' ? '60초 타임어택' : '챌린지 모드'));
    $('hud-badge').textContent = badge;
    $('hud-name').textContent = nm;
    renderDots();
    updateHud();
    renderControls();
    setFeedback('');
    $('cup-meter').classList.toggle('on', r.mode === 'pour');
    $('swipe-hint').classList.toggle('hide', r.mode !== 'slice' || !!sc.hintDone);
    var hintTxt = $('swipe-hint').querySelector('em');
    if (hintTxt) hintTxt.textContent = r.mode === 'slice' ? '도형 위를 쓸어 베세요' : (r.mode === 'pour' ? '꾹 누르면 물이 나와요' : '전개도를 접어 보세요');
    $('timerbar').classList.toggle('on', ST.mode === 'endless' || ST.mode === 'timeattack');
    sc.skipRelayout = true;
    sizeCabinet();
    sc.skipRelayout = false;
    buildScene(r);
    renderTarget();
    updateMeter();
    setFever(ST.streak >= 3);
    renderSide();
    document.body.classList.remove('is-result');
  }

  function renderDots() {
    if (ST.mode === 'timeattack' || ST.mode === 'endless' || ST.mode === 'challenge') {
      $('hud-dots').innerHTML = '';
      return;
    }
    var n = ST.rounds.length, out = '';
    for (var i = 0; i < n; i++) out += '<span class="pdot' + (i < ST.roundIdx ? ' done' : (i === ST.roundIdx ? ' on' : '')) + '"></span>';
    $('hud-dots').innerHTML = out;
  }

  function updateHud() {
    $('hud-score').textContent = ST.score;
    var x = $('hud-extra');
    if (ST.mode === 'endless') {
      x.innerHTML = '<span class="hl">×' + Math.max(1, ST.streak) + '</span> ' + '♥'.repeat(Math.max(0, ST.lives));
      x.style.display = '';
    } else if (ST.mode === 'challenge') {
      x.innerHTML = '♥'.repeat(Math.max(0, ST.lives));
      x.style.display = '';
    } else if (ST.mode === 'timeattack') {
      x.innerHTML = '<span class="hl">⏱ ' + (ST.tl / 1000).toFixed(1) + 's</span>';
      x.style.display = '';
    } else x.style.display = 'none';
    if (ST.mode === 'lesson') {
      var done = 0;
      for (var s = 0; s < ST.stageIdx; s++) done += STAGES[s].rounds.length;
      $('hud-prog').textContent = (done + ST.roundIdx + 1) + '/' + D.TOTAL_ROUNDS;
    } else if (ST.mode === 'timeattack') {
      $('hud-prog').textContent = '정답 ' + ST.stats.correct;
    } else {
      $('hud-prog').textContent = 'R' + (ST.roundIdx + 1);
    }
    if (ST.tlMax > 0) {
      var f = clamp(ST.tl / ST.tlMax, 0, 1);
      $('timerfill').style.transform = 'scaleX(' + f + ')';
      $('timerfill').classList.toggle('low', f < 0.3);
    }
  }

  function setFever(on) {
    $('fever-badge').classList.toggle('on', on);
    document.body.classList.toggle('fever', on);
    if (on && !ST.fever) { A.fever(); popCombo(ST.streak); }
    ST.fever = on;
  }

  /* ------------------------------------------------------------ 목표 카드 */
  /* 물 붓기 목표 이름 — 목표량(answer/cap)에서 바로 만든다.
     '구 그릇의 절반'처럼 그릇이 같아도 양이 다른 문제에서 이름이 어긋나지 않게. */
  function pourGoalName(r) {
    if (!r) return '';
    if (r.vessel === 'sphere') {
      var fs = r.answer / 2;
      if (fs >= 0.999) return '구 그릇';
      if (Math.abs(fs - 0.5) < 0.02) return '구 절반';
      return '구 ' + Math.round(fs * 100) + '%';
    }
    if (r.ghost) return '구 하나만큼';
    var fc = r.answer / 3;
    if (fc >= 0.999) return '원기둥';
    if (Math.abs(fc - 1 / 3) < 0.02) return '원기둥 1/3';
    if (Math.abs(fc - 2 / 3) < 0.02) return '원기둥 2/3';
    return '원기둥 ' + Math.round(fc * 100) + '%';
  }

  function renderTarget() {
    var r = ST.round, card = $('target-card');
    if (!r) return;
    card.style.display = '';
    var cvs = $('cv-target'), dpr = Math.min(2, global.devicePixelRatio || 1);
    var w = 44, h = 44;
    cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    var ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (r.mode === 'slice') {
      $('tc-cap').textContent = '목표 단면';
      $('tc-name').textContent = SHAPES[r.target].name;
      ctx.strokeStyle = '#e0a300'; ctx.fillStyle = 'rgba(255,214,120,.28)'; ctx.lineWidth = 1.6;
      shapePath(ctx, r.target, w / 2, h / 2, Math.min(w, h) * 0.40);
      ctx.fill(); ctx.stroke();
    } else if (r.mode === 'pour') {
      $('tc-cap').textContent = '목표';
      $('tc-name').textContent = pourGoalName(r);
      ctx.strokeStyle = '#2f9fe0'; ctx.fillStyle = 'rgba(120,200,240,.22)'; ctx.lineWidth = 1.5;
      if (r.vessel === 'sphere') { ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.36, 0, 6.3); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.rect(w * 0.24, h * 0.2, w * 0.52, h * 0.6); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,200,240,.55)';
      if (r.vessel === 'sphere') { ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.36, 0.2, Math.PI - 0.2); ctx.fill(); }
      else { ctx.fillRect(w * 0.24, h * 0.52, w * 0.52, h * 0.28); }
    } else {
      $('tc-cap').textContent = '목표';
      $('tc-name').textContent = r.solid === 'cylinder' ? '원기둥 전개도'
        : r.solid === 'cone' ? '원뿔 전개도'
          : r.solid === 'prism' ? '삼각기둥' : '정사면체';
      ctx.strokeStyle = '#0b9d7a'; ctx.lineWidth = 1.3; ctx.fillStyle = 'rgba(150,235,205,.3)';
      if (r.solid === 'cylinder') {
        ctx.fillRect(w * 0.24, h * 0.3, w * 0.52, h * 0.2); ctx.strokeRect(w * 0.24, h * 0.3, w * 0.52, h * 0.2);
        ctx.beginPath(); ctx.arc(w * 0.2, h * 0.68, w * 0.13, 0, 6.3); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.8, h * 0.68, w * 0.13, 0, 6.3); ctx.fill(); ctx.stroke();
      } else if (r.solid === 'cone') {
        ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.2); ctx.lineTo(w * 0.86, h * 0.62); ctx.lineTo(w * 0.14, h * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.78, w * 0.12, 0, 6.3); ctx.fill(); ctx.stroke();
      } else if (r.solid === 'prism') {
        ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.62); ctx.lineTo(w * 0.76, h * 0.62); ctx.lineTo(w * 0.5, h * 0.26); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeRect(w * 0.24, h * 0.62, w * 0.52, h * 0.14);
      } else {
        shapePath(ctx, 'triangle', w / 2, h / 2, Math.min(w, h) * 0.42); ctx.fill(); ctx.stroke();
      }
    }
  }

  /* ---------------------------------------------------------------- 조작부 */
  var CUT_SHORT = {
    flat: '윗면 평행', edge: '모서리 세로', corner: '꼭짓점 비스듬', mid6: '중점 여섯',
    perp: '축에 수직', axis: '축 포함', tilt: '비스듬', center: '중심 지나게', off: '비껴가게',
    vert: '세로로', base: '밑면 평행'
  };
  function renderControls() {
    var r = ST.round, c = $('controls');
    if (!r) return;
    if (r.mode === 'slice') {
      var btns = r.cuts.map(function (cut, i) {
        return '<button class="cut-btn' + (i === ST.sel ? ' on' : '') + '" data-act="cut" data-i="' + i + '" type="button">' +
          '<span class="num">' + (i + 1) + '</span><span class="nm">' + esc(CUT_SHORT[cut.id] || cut.name) + '</span></button>';
      }).join('');
      c.innerHTML = '<div class="cut-row">' + btns + '</div>' +
        '<button class="btn lime big" data-act="commit" type="button">이 방향으로 베기 <span class="k">Enter</span></button>';
    } else if (r.mode === 'pour') {
      c.innerHTML = '<div class="pour-row">' +
        '<button class="btn hold" data-pour="hold" type="button">붓기<small>꾹</small></button>' +
        '<button class="btn" data-act="pour" type="button">+1컵</button>' +
        '<button class="btn" data-act="undo" type="button">−1컵</button>' +
        '<button class="btn" data-act="commit" type="button">확인</button></div>';
      var hb = c.querySelector('[data-pour="hold"]');
      if (hb) {
        hb.addEventListener('pointerdown', function (e) { e.preventDefault(); startPour(); });
        hb.addEventListener('pointerup', function (e) { e.preventDefault(); stopPour(); });
        hb.addEventListener('pointercancel', function () { stopPour(); });
        hb.addEventListener('pointerleave', function () { stopPour(); });
      }
    } else {
      var cards = (r.pieces || []).map(function (p) {
        var ic = p.type === 'circle' ? '●' : p.type === 'rect' ? '▭' : p.type === 'sector' ? '◔' : p.type === 'triangle' ? '△' : '■';
        var n = ST.pieces[p.type] || 0;
        return '<div class="piece' + (n > 0 ? ' live' : '') + '">' +
          '<span class="pc-ic">' + ic + '</span>' +
          '<span class="pc-lb">' + esc(p.label) + '</span>' +
          '<span class="pc-ctl">' +
            '<button data-act="minus" data-type="' + p.type + '" type="button" aria-label="' + esc(p.label) + ' 빼기">−</button>' +
            '<b>' + n + '</b>' +
            '<button data-act="plus" data-type="' + p.type + '" type="button" aria-label="' + esc(p.label) + ' 더하기">+</button>' +
          '</span></div>';
      }).join('');
      c.innerHTML = '<div class="piece-row">' + cards + '</div>' +
        (r.area ? '<div class="area-row" style="display:none"><span class="ar-lb">겉넓이</span>' +
          '<button class="step" data-act="minus-area" type="button">−</button>' +
          '<b class="ar-val">0π</b>' +
          '<button class="step" data-act="plus-area" type="button">+</button>' +
          '<button class="btn lime" data-act="commit-area" type="button">확인</button></div>' : '') +
        '<button class="btn lime big" data-act="fold" type="button">전개도 접기 <span class="k">Enter</span></button>';
    }
  }

  function updateMeter() {
    if (!ST.round || ST.round.mode !== 'pour') return;
    var cap = capOf(), cups = sc.level * cap;
    $('cup-val').textContent = (Math.round(cups * 10) / 10) + '컵 / ' + cap;
    $('cup-fill').style.width = clamp(sc.level, 0, 1) * 100 + '%';
  }

  /* ------------------------------------------------- PC 3단 콘솔 사이드 카드 */
  var MODE_INFO = {
    slice: {
      tag: '✂️ 스와이프 베기',
      desc: '도형 위를 쓸어 베거나 <b>칼날 방향</b>을 고른 뒤 [베기]를 누릅니다.',
      tip: '축에 수직 = 원, 축을 포함 = 직사각형 · 이등변삼각형 · 사다리꼴'
    },
    pour: {
      tag: '💧 물 붓기',
      desc: '화면을 <b>꾹 눌러</b> 물을 붓고, 목표 수위에서 [확인]을 누릅니다.',
      tip: '원뿔 1 : 구 2 : 원기둥 3 — 같은 반지름, 원기둥 높이 = 지름'
    },
    net: {
      tag: '📐 전개도 조립',
      desc: '조각 카드의 <b>− / +</b>로 전개도를 완성하고 [전개도 접기]를 누릅니다.',
      tip: '겉넓이 = 펼친 넓이 — 밑면 개수가 공식의 첫 항을 정합니다'
    }
  };
  function renderSide() {
    var stEl = $('side-stage');
    if (!stEl) return;                       /* 모바일·태블릿은 카드가 숨겨져 있음 */
    var st = STAGES[ST.stageIdx] || STAGES[0];
    var lesson = ST.mode === 'lesson';
    var nm = lesson
      ? st.name.replace(/^[^·]*·\s*/, '')
      : (ST.mode === 'endless' ? '무한 모드' : (ST.mode === 'timeattack' ? '60초 타임어택' : '챌린지 모드'));
    var badge = lesson ? st.badge : (ST.mode === 'endless' ? '∞' : (ST.mode === 'timeattack' ? '⏱' : '★'));
    var totalR = (ST.rounds && ST.rounds.length) || 0;
    var roundNo = Math.min(ST.roundIdx + 1, totalR || 1);
    var dots = '';
    if (lesson) {
      STAGES.forEach(function (s, i) {
        dots += '<i class="sdot' + (i < ST.stageIdx ? ' done' : (i === ST.stageIdx ? ' on' : '')) + '"></i>';
      });
    }
    stEl.innerHTML =
      '<div class="srow"><b>' + badge + '</b><span>' + esc(nm) + '</span></div>' +
      '<p class="ssub">' + (lesson
        ? (ST.stageIdx + 1) + ' / ' + STAGES.length + ' 스테이지 · ' + roundNo + ' / ' + (totalR || 1) + ' 문제'
        : '라운드 ' + (ST.roundIdx + 1)) + '</p>' +
      (dots ? '<div class="sdots">' + dots + '</div>' : '');

    var best = ST.save.best || {};
    var grade = (best.grade && best.grade !== '-') ? best.grade : '–';
    $('side-best').innerHTML =
      '<div class="sbestrow" data-hl="' + (grade !== '–') + '"><span>수업 최고</span><b>' + esc(String(grade)) + '</b></div>' +
      '<div class="sbestrow" data-hl="' + ((best.ta || 0) > 0) + '"><span>60초</span><b>' + (best.ta || 0) + '</b></div>' +
      '<div class="sbestrow" data-hl="' + ((best.endless || 0) > 0) + '"><span>무한</span><b>' + (best.endless || 0) + '</b></div>' +
      '<p class="snote">최고 점수 ' + (best.score || 0) + '점</p>';

    var r = ST.round;
    var info = (r && MODE_INFO[r.mode]) || MODE_INFO.slice;
    $('side-mode-tag').textContent = info.tag;
    var goal = '';
    if (r && r.mode === 'slice') goal = '목표 단면 <b>' + esc(SHAPES[r.target].name) + '</b>을 만들어 보세요.';
    else if (r && r.mode === 'pour') goal = '목표는 <b>' + esc(pourGoalName(r)) + '</b>.';
    else if (r && r.mode === 'net') goal = '이번엔 <b>' + esc(goalSolidName(r.solid)) + ' 전개도</b>를 접습니다.';
    $('side-mode').innerHTML = info.desc + (goal ? '<br>' + goal : '');
    var tip = (r && (r.hint || r.fillNote)) ? (r.hint || r.fillNote) : info.tip;
    $('side-tip').innerHTML = '💡 ' + esc(tip);
  }
  function goalSolidName(solid) {
    return solid === 'cylinder' ? '원기둥' : solid === 'cone' ? '원뿔'
      : solid === 'prism' ? '삼각기둥' : solid === 'tetra' ? '정사면체' : '입체';
  }

  function setFeedback(html, cls, diag) {
    var f = $('feedback');
    $('fb-body').innerHTML = html || '';
    f.className = 'feed' + (cls ? ' ' + cls : '');
    f.style.visibility = html ? 'visible' : 'hidden';
    var d = $('cv-diag');
    if (diag) {
      d.classList.remove('off');
      requestAnimationFrame(function () { drawDiag(d, diag); });
    } else {
      d.classList.add('off');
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
    el.textContent = (n >= 3 ? 'FEVER ×2 · 콤보 ×' + n : '콤보 ×' + n + '!');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); }, 900);
  }

  /* ---------------------------------------------------------------- 판정 */
  function registerMiss(code) {
    if (!code) return;
    ST.stats.misses[code] = (ST.stats.misses[code] || 0) + 1;
    ST.save.misses[code] = (ST.save.misses[code] || 0) + 1;
    writeSave();
  }
  function speedActive() {
    if (ST.mode === 'challenge') return true;
    if (ST.mode === 'lesson') return !STAGES[ST.stageIdx].tutorial;
    return false;
  }
  function takeSpeed() {
    if (!speedActive() || ST.attempts > 1) return 0;
    var el = now() - (ST.roundStart || now());
    return Math.max(0, Math.round(150 * (1 - el / 11000)));
  }
  function award(firstTime, base, speed) {
    if (firstTime) {
      ST.stats.firstTry++;
      var ps = ST.stats.perStage[ST.stats.perStage.length - 1];
      if (ps) ps.firstTry++;
      var mult = ST.streak >= 3 ? 2 : 1;
      ST.score += Math.round((base + ST.streak * 10) * mult) + (speed || 0) +
        (ST.mode === 'endless' ? Math.floor(ST.tl / 400) : 0);
      ST.streak++;
      ST.bestStreak = Math.max(ST.bestStreak, ST.streak);
      if ((ST.mode === 'endless' || ST.mode === 'timeattack') && ST.streak >= 2) popCombo(ST.streak);
    } else {
      ST.score += Math.round(base * 0.4);
    }
    setFever(ST.streak >= 3);
    updateHud();
  }
  function isRapid() { return ST.mode === 'endless' || ST.mode === 'challenge' || ST.mode === 'timeattack'; }
  function isLastRound() { return ST.roundIdx >= ST.rounds.length - 1; }

  /* ------------------------------------------------------------ 베기 커밋 */
  function commitSlice() {
    if (ST.phase !== 'aim' || !ST.round || ST.round.mode !== 'slice') return;
    var cand = sc.cands[ST.sel];
    if (!cand) return;
    var plane = sectionPlaneNow(cand);
    var split = splitMesh(sc.mesh, plane);
    if (split.section.length < 3) { toast('칼날이 도형을 스치지 않았어요'); return; }
    ST.attempts++;
    ST.stats.attempts++;
    var shape = cand.shape;
    sc.split = split;
    sc.split.pivot = centroid3(split.section);
    sc.splitAt = now(); sc.splitK = 0; sc.flashAt = now(); sc.shake = 1;
    ST.phase = 'cutting';
    ST.speedAt = takeSpeed();
    sc.hintDone = true;
    $('swipe-hint').classList.add('hide');
    A.slice();
    spawnParts(16, sc.ctr.x, sc.ctr.y, 'star', 200);
    setTimeout(function () { revealSlice(shape); }, 640);
  }

  function revealSlice(shape) {
    if (!ST.round || ST.screen !== 'play') return;
    ST.phase = 'result';
    var r = ST.round;
    var ok = shape === r.target;
    ST.ok = ok;
    markCutResult(ok);
    lockControls();
    var nx = '<button class="btn lime nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') +
      (isRapid() ? '' : ' <span class="k">Enter</span>') + '</button>';
    if (ok) {
      ST.stats.correct++;
      award(ST.attempts === 1, 120, ST.speedAt);
      A.correct(ST.streak);
      setFeedback('<b>맞았습니다 — ' + SHAPES[shape].name + (ST.speedAt ? ' · <span style="color:#a06f00">스피드 +' + ST.speedAt + '</span>' : '') + '</b>' +
        '<p>' + (r.win || '') + '</p>' + (r.credit ? '<p class="cr">' + r.credit + '</p>' : '') + nx, 'good');
      var cc = proj(sc.split.pivot);
      spawnParts(22, cc.x, cc.y, 'star', 240);
    } else {
      registerMiss(r.miss);
      ST.streak = 0; setFever(false);
      A.wrong();
      var note = (r.notes && r.notes[shape]) ? r.notes[shape] : '칼날 방향을 바꿔 다시 세워 보세요.';
      setFeedback('<b>단면이 ' + SHAPES[shape].name + '이 나왔어요</b><p>' + note + '</p>' +
        '<button class="btn nx" data-act="retry" type="button">다시 베기 <span class="k">R</span></button>', 'bad',
        { kind: 'cut', solid: r.solid, target: r.target, got: shape });
    }
    updateHud();
    if (isRapid()) onModeResult(ok);
  }

  /* ------------------------------------------------------------ 물 붓기 */
  function spill() {
    if (sc.spilled) return;
    sc.spilled = true;
    A.overflow();
    var p = proj(v3(0, waterLevelY(1, sc.kind), 0));
    spawnParts(14, p.x, p.y, 'drop', 160);
  }

  function commitPour() {
    if (ST.phase !== 'aim' || !ST.round || ST.round.mode !== 'pour') return;
    var r = ST.round;
    ST.attempts++; ST.stats.attempts++;
    stopPour();
    ST.phase = 'result';
    lockControls();
    var cap = capOf(), targetFrac = r.answer / cap;
    var level = clamp(sc.level, 0, 1.2);
    var diff = level - targetFrac;
    var ok = level <= 1.004 && Math.abs(diff) <= 0.10;
    ST.ok = ok;
    var nx = '<button class="btn lime nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + '</button>';
    var shownCups = Math.round(level * cap * 10) / 10;
    if (ok) {
      ST.stats.correct++;
      A.correct(ST.streak);
      award(ST.attempts === 1, 120, takeSpeed());
      var pp = proj(v3(0, waterLevelY(Math.min(1, level), sc.kind), 0));
      spawnParts(24, pp.x, pp.y, 'star', 200);
      setFeedback('<b>적중! ' + shownCups + '컵</b><p>' + (r.win || '') + '</p>' + nx, 'good');
    } else {
      registerMiss(r.miss);
      ST.streak = 0; setFever(false);
      var over = level > targetFrac + 0.10 || level > 1.004;
      if (over) spill(); else A.wrong();
      setFeedback('<b>' + (over ? '넘쳤어요' : '아직 덜 찼어요') + ' — ' + shownCups + '컵</b><p>' +
        (over ? (r.over || '넘쳤어요!') : (r.under || '조금 더 부어야 해요.')) + '</p>' +
        '<button class="btn nx" data-act="retry" type="button">다시 붓기 <span class="k">R</span></button>', 'bad',
        { kind: 'ratio', vessel: r.vessel });
    }
    updateHud();
    if (isRapid()) onModeResult(ok);
  }

  /* -------------------------------------------------------------- 전개도 */
  function commitFold() {
    if (ST.phase !== 'aim' || !ST.round || ST.round.mode !== 'net') return;
    var r = ST.round;
    var ok = true;
    (r.pieces || []).forEach(function (p) { if ((ST.pieces[p.type] || 0) !== p.need) ok = false; });
    if (!ok) {
      /* 전개도 조각을 틀린 것도 1회 시도 */
      ST.attempts++; ST.stats.attempts++;
      ST.ok = false;
      var cNeed = 0, cGot = ST.pieces.circle || 0;
      (r.pieces || []).forEach(function (p) { if (p.type === 'circle') cNeed = p.need; });
      registerMiss(cGot !== cNeed ? 'base-count' : r.miss);
      ST.streak = 0; setFever(false);
      A.wrong();
      var msg;
      if (r.solid === 'cone' && cNeed === 1 && cGot >= 2) msg = '원뿔의 밑면은 <b>1개</b>예요. 밑면 2개는 원기둥입니다.';
      else if (r.solid === 'cylinder' && cNeed === 2 && cGot === 1) msg = '원기둥은 위아래 <b>밑면이 2개</b>. 원 하나가 모자랍니다.';
      else if (r.solid === 'prism') msg = '삼각기둥은 삼각형 2장(밑면) + 직사각형 3장(옆면)입니다.';
      else msg = '조각의 모양과 개수를 다시 세어 보세요.';
      setFeedback('<b>전개도가 맞지 않아요</b><p>' + msg + '</p>' +
        '<button class="btn nx" data-act="unfold" type="button">다시 맞추기</button>', 'bad',
        { kind: (r.solid === 'cylinder' || r.solid === 'cone') ? 'base' : null });
      updateHud();
      if (isRapid()) onModeResult(false);
      return;
    }
    /* 겉넓이 문제는 [접기] → [π 계수 확인]을 한 번의 시도로 친다 */
    if (!r.area) { ST.attempts++; ST.stats.attempts++; }
    A.fold();
    sc.folded = true;
    sc.foldAt = now();
    ST.phase = r.area ? 'folded' : 'result';
    if (!r.area) lockControls();
    if (r.area) {
      setFeedback('<b>전개도 완성</b><p>' + (r.area.given || '') + ' — 이제 겉넓이를 π 단위로 맞춰 보세요.</p>', 'good');
      var ar = document.querySelector('.area-row');
      if (ar) ar.style.display = 'flex';
      var fb = document.querySelector('[data-act="fold"]');
      if (fb) fb.style.display = 'none';
      ST.coeff = 0;
      updateArea();
    } else {
      ST.stats.correct++;
      award(ST.attempts === 1, 120, takeSpeed());
      A.correct(ST.streak);
      setFeedback('<b>맞았습니다 — ' + (r.solid === 'tetra' ? '정사면체' : '삼각기둥') + '</b><p>' + (r.win || '') + '</p>' +
        (r.credit ? '<p class="cr">' + r.credit + '</p>' : '') +
        '<button class="btn lime nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + '</button>', 'good');
      updateHud();
      if (isRapid()) onModeResult(true);
    }
  }

  function commitArea() {
    var r = ST.round;
    if (ST.phase !== 'folded') return;
    ST.attempts++; ST.stats.attempts++;
    if (ST.coeff === r.area.answer) {
      ST.phase = 'result';
      ST.ok = true;
      lockControls();
      ST.stats.correct++;
      award(ST.attempts === 1, 120, takeSpeed());
      A.correct(ST.streak);
      setFeedback('<b>맞았습니다 — ' + r.area.answer + 'π</b><p>' + (r.win || '') + '</p>' +
        (r.area.eq ? '<p class="cr">' + r.area.eq + ' = ' + r.area.answer + 'π</p>' : '') +
        '<button class="btn lime nx" data-act="next" type="button">' + (isLastRound() ? '스테이지 마무리' : '다음 →') + '</button>', 'good');
      updateHud();
      if (isRapid()) onModeResult(true);
    } else {
      registerMiss(r.miss);
      ST.streak = 0; setFever(false);
      ST.ok = false;
      A.wrong();
      var msg = r.miss === 'radius-diameter'
        ? (r.diameter ? '지름 ' + r.diameter + '의 반지름은 <b>' + (r.diameter / 2) + '</b>. πr²에는 반지름을 넣어요.' : '반지름을 다시 확인하세요.')
        : '밑면의 개수를 다시 세어 보고, 밑면 + 옆면을 더해 보세요.';
      setFeedback('<b>' + ST.coeff + 'π 는 아니에요</b><p>' + msg + '</p>' +
        '<button class="btn nx" data-act="retry-area" type="button">다시 계산</button>', 'bad',
        { kind: r.miss === 'radius-diameter' ? 'diam' : 'base' });
      updateHud();
      if (isRapid()) onModeResult(false);
    }
  }

  function updateArea() {
    var el = document.querySelector('.ar-val');
    if (el) el.textContent = ST.coeff + 'π';
  }

  function onModeResult(ok) {
    $$('[data-act="next"]').forEach(function (n) { n.style.display = 'none'; });
    if (ST.mode === 'timeattack') {
      if (!ok) ST.tl = Math.max(0, ST.tl - 3000);
      setTimeout(nextRound, ok ? 640 : 900);
      return;
    }
    if (ST.mode === 'endless') {
      if (!ok) {
        ST.lives--;
        updateHud();
        if (ST.lives <= 0) { setTimeout(endlessEnd, 1400); return; }
        setTimeout(nextRound, 1300);
      } else setTimeout(nextRound, 900);
      return;
    }
    if (!ok) {
      ST.lives = 0; updateHud();
      setTimeout(function () { challengeEnd(false); }, 1400);
    } else setTimeout(nextRound, 900);
  }

  function nextRound() {
    if (ST.screen !== 'play') return;
    /* 일시정지 중에는 다음 문제로 넘기지 않는다 — 오버레이 뒤에서 판이 바뀌면
       학생이 보지 못한 새 문제의 시간만 흐르게 된다. 계속하기에서 이어서 넘긴다. */
    if (ST.paused) { ST.nextPending = true; return; }
    if (ST.mode === 'timeattack' && ST.taDone) return;
    if (ST.mode === 'lesson') {
      if (isLastRound()) { stageClear(); return; }
      ST.roundIdx++; startRound(); return;
    }
    if (ST.mode === 'endless') {
      ST.roundIdx++;
      ST.rounds[ST.roundIdx] = makeEndlessRound();
      startRound(); return;
    }
    if (ST.mode === 'timeattack') {
      ST.roundIdx++;
      ST.rounds[ST.roundIdx] = makeTARound();
      startRound(); return;
    }
    if (isLastRound()) { challengeEnd(true); return; }
    ST.roundIdx++; startRound();
  }

  function stageClear() {
    var st = STAGES[ST.stageIdx];
    var ps = ST.stats.perStage[ST.stats.perStage.length - 1];
    ST.save.stage = Math.max(ST.save.stage || 1, Math.min(STAGES.length + 1, ST.stageIdx + 2));
    writeSave();
    A.clear();
    $('clear-badge').textContent = st.badge;
    $('clear-title').textContent = st.name.replace(/^[^·]*·\s*/, '') + ' 클리어';
    $('clear-conc').innerHTML = st.concept;
    $('clear-rows').innerHTML =
      '<div class="cr"><span>첫 시도 정답</span><b>' + (ps ? ps.firstTry : 0) + ' / ' + (ps ? ps.total : 0) + '</b></div>' +
      '<div class="cr"><span>누적 점수</span><b>' + ST.score + '</b></div>' +
      '<div class="cr"><span>최고 콤보</span><b>×' + Math.max(1, ST.bestStreak) + '</b></div>' +
      '<div class="cr"><span>걸린 시간</span><b>' + global.ArcadeReport.fmtTime(now() - ST.stats.startedAt) + '</b></div>' +
      (st.credit ? '<div class="cr" style="grid-column:1/-1"><span>기억할 것</span><b style="font-family:inherit;font-size:11.5px">' + st.credit + '</b></div>' : '');
    var last = ST.stageIdx >= STAGES.length - 1;
    $('btn-clear-next').textContent = last ? '수업 마무리 리포트' : '다음 스테이지 →';
    show('clear');
  }

  /* -------------------------------------------------------------- 엔드 화면 */
  function gradeFor(firstTry, total, misses) {
    var p = total ? firstTry / total : 0, m = 0;
    Object.keys(misses).forEach(function (k) { m += misses[k]; });
    if (p >= 0.9 && m <= 1) return 'S';
    if (p >= 0.75) return 'A';
    if (p >= 0.55) return 'B';
    return 'C';
  }
  function missArr() {
    return Object.keys(ST.stats.misses).map(function (code) {
      return { code: code, count: ST.stats.misses[code], label: (MISS[code] || {}).label || code, note: (MISS[code] || {}).note || '' };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function showReport() {
    var st = ST.stats;
    st.endedAt = now();
    var nonTut = st.perStage.filter(function (p) { return p.idx > 0; });
    var pool = nonTut.length ? nonTut : st.perStage;
    var ntFirst = pool.reduce(function (a, p) { return a + p.firstTry; }, 0);
    var ntTotal = pool.reduce(function (a, p) { return a + p.total; }, 0);
    var grade = gradeFor(ntFirst, ntTotal, st.misses);
    var misses = missArr();
    var cleared = STAGES[Math.min(ST.stageIdx, STAGES.length - 1)];
    var data = {
      grade: grade,
      accuracy: ntTotal ? ntFirst / ntTotal : 0,
      firstTry: ntFirst, totalRounds: ntTotal,
      clearedLabel: cleared.badge + ' ' + cleared.name,
      elapsedMs: st.endedAt - (st.startedAt || st.endedAt),
      stages: st.perStage.map(function (p) { return { badge: STAGES[p.idx].badge, name: p.name, total: p.total, firstTry: p.firstTry }; }),
      misses: misses,
      teacherLine: misses.length ? ((MISS[misses[0].code] || {}).line || '') : '오늘은 단면과 부피 비를 모두 정확히 짚었습니다. 다음 단원으로 넘어가도 좋아요.',
      modeLabel: '수업 모드 · 6스테이지 · ' + D.TOTAL_ROUNDS + '문제',
      unitLabel: '7단원 · 입체도형의 성질',
      title: '수업 마무리 리포트'
    };
    var best = ST.save.best;
    var isNew = data.accuracy > (best.accuracy || 0) || best.grade === '-';
    if (isNew) {
      best.accuracy = data.accuracy; best.grade = data.grade;
      best.score = Math.max(best.score || 0, ST.score);
      writeSave();
    }
    global.ArcadeReport.mount($('report-mount'), data);
    mountLessonCert(grade, isNew, '수업 모드', best.score || 0);
    $('btn-teacher').style.display = '';
    ST.lastReport = 'lesson';
    $('report-best').textContent = '이 기기 최고 기록 · ' + best.grade + '등급 / 무한 모드 ' + (best.endless || 0) + '점';
    $('record-ribbon').classList.toggle('on', isNew);
    show('report');
  }

  function endlessEnd() {
    if (ST.screen === 'report') return;
    var best = ST.save.best;
    var isNew = ST.score > (best.endless || 0);
    if (isNew) { best.endless = ST.score; writeSave(); A.record(); } else A.clear();
    var rounds = ST.roundIdx;
    var data = {
      grade: gradeFor(Math.max(0, rounds), Math.max(1, rounds + 1), ST.stats.misses),
      accuracy: Math.min(1, rounds / Math.max(1, rounds + 1)),
      firstTry: rounds, totalRounds: rounds + 1,
      clearedLabel: '무한 모드 ' + rounds + '라운드',
      elapsedMs: now() - (ST.stats.startedAt || now()),
      stages: [], misses: missArr(),
      teacherLine: '무한 모드 ' + ST.score + '점' + (isNew ? ' — 개인 최고 기록 갱신!' : '') + '. 최고 콤보 ×' + ST.bestStreak + '. 같은 개념을 더 빠르게 다시 쓰는 연습입니다.',
      modeLabel: '무한 모드 · 콤보 ×' + ST.bestStreak,
      unitLabel: '7단원 · 입체도형의 성질',
      title: '무한 모드 결과'
    };
    global.ArcadeReport.mount($('report-mount'), data);
    mountLessonCert(data.grade, isNew, '무한 모드', best.endless || 0);
    ST.lastReport = 'endless';
    $('btn-teacher').style.display = '';
    $('report-best').textContent = '무한 모드 최고 ' + (best.endless || 0) + '점';
    $('record-ribbon').classList.toggle('on', isNew);
    show('report');
  }

  function challengeEnd(win) {
    if (ST.screen === 'report') return;
    var cleared = win ? 5 : ST.roundIdx;
    var grade = win ? 'S' : (ST.roundIdx >= 3 ? 'A' : (ST.roundIdx >= 2 ? 'B' : 'C'));
    A.clear();
    var data = {
      grade: grade, accuracy: cleared / 5, firstTry: cleared, totalRounds: 5,
      clearedLabel: '챌린지 ' + cleared + ' / 5',
      elapsedMs: now() - (ST.stats.startedAt || now()),
      stages: [], misses: missArr(),
      teacherLine: win ? '함정 5개를 실수 없이 통과했습니다 — S등급.' : '챌린지는 실수 1회에 끝납니다. 같은 함정을 한 번 더 확인하고 다시 도전해 보세요.',
      modeLabel: '챌린지 모드 · 실수 1회 종료',
      unitLabel: '7단원 · 입체도형의 성질',
      title: '챌린지 모드 결과'
    };
    global.ArcadeReport.mount($('report-mount'), data);
    mountLessonCert(grade, false, '챌린지 모드', ST.score || 0);
    ST.lastReport = 'challenge';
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
    STAGES.forEach(function (st) { st.rounds.forEach(function (r) { if (r.mode !== 'net') TA_POOL.push(r); }); });
    return TA_POOL;
  }
  function taKey(t) { return t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '') + ':' + (t.cuts ? t.cuts.length : 0); }
  function makeTARound() {
    var pool = taPool();
    var t = pool[Math.floor(Math.random() * pool.length)];
    for (var i = 0; i < 7 && ST.lastTAKey === taKey(t); i++) t = pool[Math.floor(Math.random() * pool.length)];
    ST.lastTAKey = taKey(t);
    return JSON.parse(JSON.stringify(t));
  }
  function dateStr() {
    var d = new Date();
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }
  function mountCert(d) {
    $('report-cert').innerHTML =
      '<div class="cert">' +
        (d.isNew ? '<div class="cert-new">NEW</div>' : '') +
        '<div class="cert-top">' + (d.tag || '60초 타임어택') + '</div>' +
        '<div class="cert-grade"' + (d.grade ? ' data-grade="' + d.grade + '"' : '') + '>' + d.grade + '</div>' +
        '<div class="cert-score">' + d.score.toLocaleString() + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>최대 콤보</span><b>×' + d.combo + '</b></div>' +
          '<div><span>정답</span><b>' + d.correct + '</b></div>' +
          '<div><span>정확도</span><b>' + Math.round(d.acc * 100) + '%</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + dateStr() + ' · 중1 수학 7단원 · 입체도형</div>' +
        '<div class="cert-best">개인 최고 ' + (d.best || 0).toLocaleString() + '점' + (d.isNew ? ' · 방금 갱신!' : '') + '</div>' +
      '</div>';
  }
  /* 수업·무한·챌린지 리포트에 붙는 등급 인증카드 (모든 모드 공통) */
  function mountLessonCert(grade, isNew, tag, bestScore) {
    mountCert({
      tag: tag, grade: grade, score: ST.score,
      combo: Math.max(1, ST.bestStreak), correct: ST.stats.correct || 0,
      acc: ST.stats.attempts ? (ST.stats.correct || 0) / ST.stats.attempts : 0,
      best: bestScore == null ? (ST.score || 0) : bestScore, isNew: !!isNew
    });
  }
  function startTimeAttack() {
    ST.mode = 'timeattack';
    ST.stageIdx = 0;
    ST.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.streak = 0; ST.bestStreak = 0; ST.lives = 0;
    ST.roundIdx = 0; ST.lastTAKey = ''; ST.taDone = false;
    ST.rounds = [makeTARound()];
    ST.tl = 60000; ST.tlMax = 60000;
    ST.lastReport = 'ta';
    show('play');
    requestAnimationFrame(function () { sizeCabinet(); startRound(); toast('60초! 최대한 많이 맞혀라'); });
  }
  function timeAttackEnd() {
    if (ST.taDone) return;
    ST.taDone = true;
    sc.pouring = false;
    var best = ST.save.best;
    var isNew = ST.score > (best.ta || 0);
    if (isNew) { best.ta = ST.score; writeSave(); A.record(); } else A.clear();
    var attempts = ST.stats.attempts || 0;
    var correct = ST.stats.correct || 0;
    var acc = attempts ? correct / attempts : 0;
    var grade = gradeFor(correct, Math.max(1, attempts), ST.stats.misses);
    var misses = missArr();
    global.ArcadeReport.mount($('report-mount'), {
      grade: grade,
      accuracy: acc,
      firstTry: correct, totalRounds: attempts,
      clearedLabel: '⏱ 60초 타임어택 · ' + correct + '문제 정답',
      elapsedMs: 60000,
      stages: [{ badge: '⏱', name: '60초 타임어택', total: attempts, firstTry: correct }],
      misses: misses,
      teacherLine: misses.length ? ((MISS[misses[0].code] || {}).line || '') : (attempts ? '60초 동안 한 문제도 틀리지 않았습니다 — 무한 모드로 넘어가 보세요.' : '이번 판에는 문제를 풀지 않았어요. 도형을 쓸어 베는 조작부터 다시 연습해 보세요.'),
      modeLabel: '60초 타임어택 · 콤보 ×' + ST.bestStreak,
      unitLabel: '7단원 · 입체도형의 성질',
      title: '60초 타임어택 리포트'
    });
    mountLessonCert(grade, isNew, '60초 타임어택', best.ta || 0);
    $('btn-teacher').style.display = '';
    $('report-best').textContent = '60초 타임어택 최고 ' + (best.ta || 0).toLocaleString() + '점';
    $('record-ribbon').classList.toggle('on', isNew);
    ST.lastReport = 'ta';
    show('report');
  }

  /* ------------------------------------------------------------------ 모드 */
  function makeEndlessRound() {
    var pool = D.ENDLESS_POOL;
    var t = pool[Math.floor(Math.random() * pool.length)];
    for (var tries = 0; tries < 6 && ST.lastEndlessKey === (t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '')); tries++) {
      t = pool[Math.floor(Math.random() * pool.length)];
    }
    ST.lastEndlessKey = t.solid + ':' + (t.target || t.vessel) + ':' + (t.answer || '');
    var r = JSON.parse(JSON.stringify(t));
    r.notes = r.notes || {};
    if (r.mode === 'slice') {
      r.prompt = '단면이 <b>' + SHAPES[r.target].name + '</b>이 되게 잘라라';
    } else {
      var nm = r.vessel === 'sphere' ? '구 그릇' : '원기둥 그릇';
      r.prompt = '원뿔 컵으로 <b>' + nm + '</b>을 가득 채워라';
      if (r.answer === 1) r.prompt = '원뿔 컵으로 <b>원기둥의 1/3</b>만 채워라';
    }
    return r;
  }
  function startEndless() {
    ST.mode = 'endless';
    ST.stageIdx = 0;
    ST.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.streak = 0; ST.bestStreak = 0; ST.lives = 3; ST.roundIdx = 0;
    ST.rounds = [makeEndlessRound()];
    show('play');
    requestAnimationFrame(function () { sizeCabinet(); startRound(); toast('콤보를 이어라 · 목숨 3개'); });
  }
  function startChallenge() {
    ST.mode = 'challenge';
    ST.stageIdx = STAGES.length - 1;
    ST.stats = { firstTry: 0, total: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.streak = 0; ST.bestStreak = 0; ST.lives = 1;
    var boss = STAGES[STAGES.length - 1].rounds;
    ST.rounds = shuffle(boss).slice(0, 5).map(function (r) { return JSON.parse(JSON.stringify(r)); });
    ST.roundIdx = 0;
    ST.lastReport = 'challenge';
    show('play');
    requestAnimationFrame(function () { sizeCabinet(); startRound(); toast('함정 5개 · 실수 1회면 종료'); });
  }

  /* ---------------------------------------------------------------- 액션 */
  function actPour() {
    if (ST.phase !== 'aim' || !ST.round || ST.round.mode !== 'pour') return;
    var cap = capOf();
    if (sc.level >= 1.02) return;
    sc.cupTiltT = 0.9;
    A.pour();
    /* 연타해도 목표량이 밀리지 않게 누적 목표(sc.pourTarget)에서 더한다 */
    var base = Math.max(sc.level, sc.pourTarget || 0);
    var target = Math.min(1.12, base + 1 / cap);
    sc.pourTarget = target;
    var from = sc.level, t0 = now();
    sc.slosh = 1;
    var anim = setInterval(function () {
      var k = clamp((now() - t0) / 420, 0, 1);
      sc.level = lerp(from, target, easeOut(k));
      sc.levelShown = Math.min(1, sc.level);
      updateMeter();
      if (k >= 1) { clearInterval(anim); sc.cupTiltT = 0; }
    }, 16);
    sc.ripples.push({ life: 0 });
  }
  function actUndo() {
    if (ST.phase !== 'aim' || sc.level <= 0) return;
    sc.level = Math.max(0, sc.level - 1 / capOf());
    sc.pourTarget = Math.max(0, Math.min(sc.pourTarget || 0, sc.level));
    sc.levelShown = Math.min(1, sc.level);
    if (sc.level <= 1) sc.spilled = false;
    A.tick();
    updateMeter();
  }
  function startPour() {
    if (ST.phase !== 'aim' || !ST.round || ST.round.mode !== 'pour' || sc.pouring) return;
    if (sc.level >= 1.02) return;
    sc.pouring = true;
    sc.cupTiltT = 0.95;
    sc.slosh = 1;
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.add('on');
    A.pourStart();
  }
  function stopPour() {
    if (!sc.pouring) return;
    sc.pouring = false;
    sc.cupTiltT = 0;
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.remove('on');
    A.pourStop();
  }
  function actNext() {
    if (isRapid()) return;
    if (!document.querySelector('[data-act="next"]')) return;
    nextRound();
  }
  function actRetry() {
    if (isRapid()) return;
    if (!ST.round) return;
    if (ST.phase === 'result' && ST.ok) return;
    ST.phase = 'aim';
    sc.spilled = false;
    sc.split = null; sc.splitK = 0;
    if (ST.round.mode === 'pour') { sc.level = 0; sc.levelShown = 0; sc.pourTarget = 0; }
    if (ST.round.mode === 'net') { sc.folded = false; sc.foldK = 0; }
    setFeedback('');
    renderControls();
    updateMeter();
    document.body.classList.remove('is-result');
  }
  function actUnfold() {
    sc.folded = false; sc.foldK = 0; ST.phase = 'aim';
    setFeedback(''); renderControls();
  }

  /* -------------------------------------------------------------- 렌더링 */
  var lastT = 0;
  function draw(ts) {
    if (ST.screen !== 'play' || !ST.round || !sc.ready) return;
    var ctx = sc.ctx;
    ctx.save();
    if (sc.shake > 0) {
      var s = sc.shake * 3;
      ctx.translate(rnd(-s, s), rnd(-s, s));
      sc.shake = Math.max(0, sc.shake - 0.06);
    }
    if (ST.round.mode === 'slice') drawSliceScene(ts);
    else if (ST.round.mode === 'pour') drawPourScene(ts);
    else drawNetScene(ts);
    ctx.restore();
  }

  function frame(ts) {
    var dt = Math.min(64, ts - lastT || 16);
    lastT = ts;
    if (ST.paused) { global.requestAnimationFrame(frame); return; }
    if (ST.screen === 'play' && ST.round) {
      if (ST.round.mode === 'pour') {
        if (sc.pouring && ST.phase === 'aim') {
          sc.level = Math.min(1.12, sc.level + dt / 1000 * 0.52);
          var cn = Math.floor(sc.level * capOf() + 1e-4);
          if (cn > ST.cupCount) { ST.cupCount = cn; A.tick(); sc.ripples.push({ life: 0 }); }
          if (sc.level > 1) spill();
          updateMeter();
        }
        sc.levelShown = lerp(sc.levelShown, Math.min(1, sc.level), Math.min(1, dt / 90));
        sc.cupTilt = lerp(sc.cupTilt, sc.cupTiltT, Math.min(1, dt / 110));
      }
      if (sc.split) sc.splitK = easeOut(clamp((now() - sc.splitAt) / 720, 0, 1));
      if (sc.folded) sc.foldK = easeInOut(clamp((now() - sc.foldAt) / 950, 0, 1));
      if (ST.mode === 'endless' && ST.phase === 'aim') {
        ST.tl -= dt;
        if (ST.tl <= 0) { ST.tl = 0; timeOut(); }
        if (((ts | 0) % 4) === 0) updateHud();
      }
      if (ST.mode === 'timeattack' && !ST.taDone) {
        ST.tl -= dt;
        if (((ts | 0) % 4) === 0) updateHud();
        if (ST.tl <= 0) { ST.tl = 0; timeAttackEnd(); }
      }
      updateParts(dt);
      try { draw(ts); }
      catch (err) { if (!frame._warned) { frame._warned = true; if (global.console) console.error('draw error', err); } }
    } else if (ST.screen === 'title') {
      try { drawTitleArt(ts); } catch (err) { if (!frame._warned) { frame._warned = true; if (global.console) console.error('title error', err); } }
    } else {
      updateParts(dt);
    }
    global.requestAnimationFrame(frame);
  }

  function timeOut() {
    if (ST.phase === 'result') return;
    ST.phase = 'result';
    ST.ok = false;
    lockControls();
    registerMiss(ST.round.miss);
    ST.streak = 0; setFever(false);
    ST.lives--;
    A.wrong();
    setFeedback('<b>시간 초과</b><p>다음 판은 더 빠르게. 같은 개념이에요.</p>', 'bad');
    updateHud();
    if (ST.lives <= 0) setTimeout(endlessEnd, 1300);
    else setTimeout(nextRound, 1300);
  }

  /* -------------------------------------------------------------- 입력 */
  function canvasPos(e) {
    var r = $('cv').getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function angDiff(a, b) {
    var d = Math.abs(((a - b) % 180 + 180) % 180);
    return Math.min(d, 180 - d);
  }

  function pickCandidate(p0, p1) {
    var dx = p1.x - p0.x, dy = p1.y - p0.y;
    var L = Math.hypot(dx, dy);
    if (L < 8) return null;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var nx = -dy / L, ny = dx / L;
    var off = (sc.ctr.x - p0.x) * nx + (sc.ctr.y - p0.y) * ny;
    var best = 0, bestScore = 1e9;
    for (var i = 0; i < sc.cands.length; i++) {
      var c = sc.cands[i];
      var da = angDiff(ang, c.spec.gest);
      var pen = 0;
      if (!c.spec.drag) {
        var g = c.spec.gest * Math.PI / 180;
        var cnx = -Math.sin(g), cny = Math.cos(g);
        var oi = (c.px - sc.ctr.x) * cnx + (c.py - sc.ctr.y) * cny;
        pen = Math.abs(oi - off) / sc.rpx * 62;
      }
      var score = da + pen;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    var sel = sc.cands[best];
    if (sel && sel.spec.drag) {
      sel.d = clamp(off / Math.max(20, sc.rpx * 0.95), -1, 1) * sel.spec.range;
    }
    return best;
  }

  function bindCanvas() {
    var cv = $('cv');
    var drag = null;

    cv.addEventListener('pointerdown', function (e) {
      if (!ST.round || ST.paused) return;
      A.unlock();
      if (ST.phase !== 'aim') return;
      if (ST.round.mode === 'pour') { startPour(); return; }
      if (ST.round.mode !== 'slice') return;
      var p = canvasPos(e);
      drag = { p0: p, p1: p, len: 0, id: e.pointerId };
      sc.trail.length = 0;
      sc.trail.push({ x: p.x, y: p.y, t: now() });
      cv.classList.add('slicing');
      try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      pickCandidate(p, { x: p.x + 1, y: p.y }); // 후보 유지
      e.preventDefault();
    });

    cv.addEventListener('pointermove', function (e) {
      if (!drag || ST.paused) return;
      var p = canvasPos(e);
      drag.len += Math.hypot(p.x - drag.p1.x, p.y - drag.p1.y);
      drag.p1 = p;
      sc.trail.push({ x: p.x, y: p.y, t: now() });
      if (sc.trail.length > 40) sc.trail.shift();
      var idx = pickCandidate(drag.p0, p);
      if (idx != null && idx !== ST.sel) {
        ST.sel = idx;
        markCutButtons();
        A.select(idx);
      }
      e.preventDefault();
    });

    function endDrag(e) {
      if (!drag) return;
      var p = e && e.clientX !== undefined ? canvasPos(e) : drag.p1;
      var dist = Math.hypot(p.x - drag.p0.x, p.y - drag.p0.y);
      var wasDrag = dist > 16;
      cv.classList.remove('slicing');
      drag = null;
      if (ST.phase !== 'aim') return;
      if (wasDrag) {
        var c = sc.cands[ST.sel];
        if (c) {
          // 도형을 가로질렀는가
          var sec = sectionNow(c);
          var crosses = dist > sc.rpx * 0.9;
          if (crosses) commitSlice();
        }
      }
      if (e) e.preventDefault();
    }
    cv.addEventListener('pointerup', function (e) {
      if (ST.round && ST.round.mode === 'pour') { stopPour(); return; }
      endDrag(e);
    });
    cv.addEventListener('pointercancel', function () { stopPour(); drag = null; cv.classList.remove('slicing'); });
    cv.addEventListener('pointerleave', function () { if (ST.round && ST.round.mode === 'pour') stopPour(); });
    global.addEventListener('blur', function () { stopPour(); });
  }

  function markCutButtons() {
    $$('.cut-btn').forEach(function (b, i) { b.classList.toggle('on', i === ST.sel); });
  }

  /* 정답/오답이 난 뒤에는 조작 바를 잠근다 — 결과 화면에서 '베기'를 다시 눌러도
     아무 일이 없어 손가락이 헛도는 일이 없도록. renderControls()가 다시 그리면 풀린다. */
  function lockControls() {
    var c = $('controls');
    if (!c) return;
    Array.prototype.forEach.call(c.querySelectorAll('button'), function (b) { b.disabled = true; });
  }
  /* 방은 버튼에 정답(초록)·오답(빨강)을 표시 */
  function markCutResult(ok) {
    $$('.cut-btn').forEach(function (b, i) {
      b.classList.toggle('good', !!ok && i === ST.sel);
      b.classList.toggle('bad', !ok && i === ST.sel);
    });
  }

  function bind() {
    bindCanvas();

    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      if (ST.paused) return;
      var act = b.getAttribute('data-act');
      if (act === 'cut') {
        if (ST.phase === 'result') { if (!ST.ok) actRetry(); else return; }
        ST.sel = parseInt(b.getAttribute('data-i'), 10) || 0;
        var cd = sc.cands[ST.sel];
        if (cd && cd.spec.drag) cd.d = 0;
        markCutButtons();
        A.select(ST.sel);
        return;
      }
      if (act === 'plus' || act === 'minus') {
        if (ST.phase === 'result') return;
        var tp = b.getAttribute('data-type');
        if (act === 'plus' && (ST.pieces[tp] || 0) < 8) ST.pieces[tp] = (ST.pieces[tp] || 0) + 1;
        if (act === 'minus' && (ST.pieces[tp] || 0) > 0) ST.pieces[tp] = (ST.pieces[tp] || 0) - 1;
        A.tick();
        setFeedback('');
        /* 접은 뒤 조각을 바꾸면 다시 펼친 것으로 친다(겉넓이 확인 전 상태로) */
        if (ST.phase === 'folded') {
          sc.folded = false; sc.foldK = 0; ST.phase = 'aim'; ST.coeff = 0;
          var ar0 = document.querySelector('.area-row');
          if (ar0) ar0.style.display = 'none';
        }
        renderControls();
        return;
      }
      if (act === 'plus-area') { ST.coeff = Math.min(80, ST.coeff + 1); A.tick(); updateArea(); return; }
      if (act === 'minus-area') { ST.coeff = Math.max(0, ST.coeff - 1); A.tick(); updateArea(); return; }
      if (act === 'retry-area') { ST.phase = 'folded'; setFeedback('<b>다시 계산</b><p>밑면 + 옆면을 다시 더해 보세요.</p>', 'bad'); return; }
      if (act === 'unfold') { actUnfold(); return; }
      if (act === 'next') { if (ST.phase === 'result') actNext(); return; }
      if (act === 'retry') { actRetry(); return; }
      /* 전개도 접수(겉넓이)는 phase가 'folded'일 때 눌러야 하므로 aim 가드보다 먼저 처리한다 */
      if (act === 'commit-area') { commitArea(); return; }
      if (ST.phase !== 'aim') return;
      if (act === 'commit') {
        if (!ST.round) return;
        if (ST.round.mode === 'slice') commitSlice();
        else if (ST.round.mode === 'pour') commitPour();
        return;
      }
      if (act === 'pour' || act === 'undo') {
        if (ST.phase === 'result') { if (ST.ok) return; actRetry(); }
      }
      if (act === 'pour') { actPour(); return; }
      if (act === 'undo') { actUndo(); return; }
      if (act === 'fold') { commitFold(); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && ST.screen === 'title') { A.unlock(); startLesson(false); return; }
      if (e.key === 'Escape' && $('help').classList.contains('on')) { $('help').classList.remove('on'); return; }
      if (ST.screen !== 'play' || !ST.round) return;
      var k = e.key;
      if (k === 'Escape') {
        e.preventDefault();
        if ($('help').classList.contains('on')) { $('help').classList.remove('on'); return; }
        if (ST.paused) resumeGame(); else pauseGame();
        return;
      }
      if (ST.paused) {
        if (k === 'Enter' || k === ' ') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (k >= '1' && k <= '6' && ST.round.mode === 'slice') {
        var i = parseInt(k, 10) - 1;
        if (i < sc.cands.length) {
          if (ST.phase === 'result') { if (!ST.ok) actRetry(); else return; }
          ST.sel = i;
          var cd = sc.cands[i];
          if (cd && cd.spec.drag) cd.d = 0;
          markCutButtons(); A.select(i);
        }
        e.preventDefault(); return;
      }
      if (k === 'Enter' || k === ' ') {
        if (k === ' ') { if (ST.round.mode === 'pour') { e.preventDefault(); actPour(); return; } }
        e.preventDefault();
        if (ST.phase === 'result') { actNext(); return; }
        if (ST.round.mode === 'slice') commitSlice();
        else if (ST.round.mode === 'pour') commitPour();
        else if (ST.phase === 'aim') commitFold();
        else if (ST.phase === 'folded') commitArea();
        return;
      }
      if ((k === 'r' || k === 'R') && ST.phase === 'result') { actRetry(); return; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        if (ST.round.mode === 'slice' && sc.cands.length) {
          var d2 = k === 'ArrowRight' ? 1 : -1;
          ST.sel = (ST.sel + d2 + sc.cands.length) % sc.cands.length;
          var cd2 = sc.cands[ST.sel];
          if (cd2 && cd2.spec.drag) cd2.d = 0;
          markCutButtons(); A.select(ST.sel);
          e.preventDefault();
        }
      }
    });
    $('btn-start').addEventListener('click', function () { A.unlock(); startLesson(false); });
    $('btn-continue').addEventListener('click', function () { A.unlock(); startLesson(true); });
    $('btn-intro-go').addEventListener('click', beginStage);
    $('btn-intro-back').addEventListener('click', goTitle);
    $('btn-clear-next').addEventListener('click', function () {
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      if (ST.screen !== 'clear') return;
      if (ST.stageIdx >= STAGES.length - 1) { showReport(); return; }
      ST.stageIdx++; openIntro();
    });
    $('btn-clear-ta').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-clear-home').addEventListener('click', function () { window.location.href = '../'; });
    $('btn-home').addEventListener('click', pauseGame);
    $('btn-guide').addEventListener('click', function () {
      if (ST.screen === 'play') pauseGame();
      $('help').classList.add('on');
    });
    $('btn-resume').addEventListener('click', resumeGame);
    $('btn-pause-guide').addEventListener('click', function () { $('help').classList.add('on'); });
    $('btn-restart').addEventListener('click', restartHere);
    $('btn-quit').addEventListener('click', goTitle);
    $('btn-report-again').addEventListener('click', function () {
      if (ST.lastReport === 'ta') { startTimeAttack(); return; }
      if (ST.lastReport === 'endless') { startEndless(); return; }
      if (ST.lastReport === 'challenge') { startChallenge(); return; }
      startLesson(false);
    });
    $('btn-report-home').addEventListener('click', function () { window.location.href = '../'; });
    $('btn-endless').addEventListener('click', function () { A.unlock(); startEndless(); });
    $('btn-challenge').addEventListener('click', function () { A.unlock(); startChallenge(); });
    $('btn-timeattack').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-how').addEventListener('click', function () { $('help').classList.add('on'); });
    $('btn-help-close').addEventListener('click', function () { $('help').classList.remove('on'); });
    $('btn-teacher').addEventListener('click', function () {
      var m = $('report-mount');
      m.parentNode.classList.toggle('teacher');
      this.textContent = m.parentNode.classList.contains('teacher') ? '학생 화면으로' : '교사용 크게 보기';
    });
    $('btn-reset').addEventListener('click', function () {
      if (!global.confirm('이 기기의 아케이드 기록을 지울까요? 되돌릴 수 없어요.')) return;
      global.ArcadeSave.reset(SAVE_KEY);
      loadSave();
      goTitle();
    });
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-sound2').addEventListener('click', toggleSound);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'm' && e.key !== 'M') return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      toggleSound();
    });

    var rt = null;
    function onResize() {
      if (rt) clearTimeout(rt);
      rt = setTimeout(function () {
        if (ST.screen === 'play') sizeCabinet();
        else if (ST.screen === 'title') drawTitleArt(now());
      }, 80);
    }
    global.addEventListener('resize', onResize);
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });
  }

  var soundOn = true;
  /* 소리 설정 키 — 다른 단원과 같은 게임별 키를 쓰고, 옛 전역 키도 함께 읽는다 */
  var SOUND_KEY = 'arcade.7.solid-slice.sound';
  function toggleSound() {
    soundOn = !soundOn;
    A.setEnabled(soundOn);
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    try { global.localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) { }
    try { global.localStorage.setItem('arcade.sound', soundOn ? '1' : '0'); } catch (e) { }
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    loadSave();
    try {
      var sv = global.localStorage.getItem(SOUND_KEY);
      if (sv === null) sv = global.localStorage.getItem('arcade.sound');
      if (sv === '0') { soundOn = false; A.setEnabled(false); }
    } catch (e) { }
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    bind();
    goTitle();
    global.requestAnimationFrame(frame);
  }

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { startTimeAttack(); }
    else if (m === 'endless') { startEndless(); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();

  global.UNIT6 = {
    state: ST, scene: sc,
    startLesson: startLesson, beginStage: beginStage, nextRound: nextRound,
    commitSlice: commitSlice, commitPour: commitPour, commitFold: commitFold, commitArea: commitArea,
    startEndless: startEndless, startChallenge: startChallenge, startTimeAttack: startTimeAttack,
    showReport: showReport, goTitle: goTitle, sizeCabinet: sizeCabinet,
    _geom: { meshOf: meshOf, splitMesh: splitMesh, sectionPolygon: sectionPolygon, cutSpec: cutSpec, CAM: CAM },
    _dbg: { buildScene: buildScene, startRound: startRound, renderControls: renderControls, commitSlice: commitSlice, revealSlice: revealSlice, layoutCurrentScene: layoutCurrentScene }
  };
})(window);
