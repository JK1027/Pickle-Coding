/* ==========================================================================
   arcade/unit7-solid/js/render3d.js — 입체 공방 러시 3D 렌더 코어
   --------------------------------------------------------------------------
   · 정점·면 메시를 원근 투영하고, 면별 조명·반투명 아크릴로 그린다.
   · 회전체(평면도형을 축 둘레로 돌린 면) 메시를 각도 범위만큼 잘라 만든다 —
     스핀 게이지가 차오르는 동안 '깎여 나가는' 표면을 그대로 보여 주기 위한 것.
   · 절단면(단면) 계산·메시 분할, 물(수면) 메시, 유리 그릇, 실루엣 외곽선.
   게임 흐름은 engine.js가 담당한다.
   ========================================================================== */
(function (global) {
  'use strict';

  var R = {};

  /* ---------------------------------------------------------------- util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) { var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
  function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

  /* 그라데이션 캐시 — 같은 색·세로 범위의 면 그라데이션을 매 프레임 새로 만들지 않는다 */
  var _gc = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function faceGrad(ctx, key, make) {
    if (!_gc) return make();
    var m = _gc.get(ctx);
    if (!m) { m = new Map(); _gc.set(ctx, m); }
    var g = m.get(key);
    if (!g) { if (m.size > 900) m.clear(); g = make(); m.set(key, g); }
    return g;
  }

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
    var pts = [];
    faces.forEach(function (f) {
      var p = f.pts;
      if (p.length < 3) return;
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
  function meshSphere(Rr, nLon, nLat) {
    nLon = nLon || 36; nLat = nLat || 20;
    var faces = [], i, j;
    for (j = 0; j < nLat; j++) {
      var p1 = Math.PI * j / nLat, p2 = Math.PI * (j + 1) / nLat;
      for (i = 0; i < nLon; i++) {
        var a1 = i / nLon * Math.PI * 2, a2 = (i + 1) / nLon * Math.PI * 2;
        var q = [];
        q.push(v3(Rr * Math.sin(p1) * Math.cos(a1), Rr * Math.cos(p1), Rr * Math.sin(p1) * Math.sin(a1)));
        q.push(v3(Rr * Math.sin(p1) * Math.cos(a2), Rr * Math.cos(p1), Rr * Math.sin(p1) * Math.sin(a2)));
        q.push(v3(Rr * Math.sin(p2) * Math.cos(a2), Rr * Math.cos(p2), Rr * Math.sin(p2) * Math.sin(a2)));
        q.push(v3(Rr * Math.sin(p2) * Math.cos(a1), Rr * Math.cos(p2), Rr * Math.sin(p2) * Math.sin(a1)));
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

  /* ============================================================ 회전체 메시
     프로파일(r, y)을 y축 둘레로 a0~a1 만큼 회전시킨 면. 프로파일이 축(r=0)에
     닿아 있으면 밑면·윗면까지 한 번에 만들어진다(원기둥·원뿔·구·원뿔대).  */
  var PROFILES = {
    cylinder: [[0, -1], [1, -1], [1, 1], [0, 1]],
    cone: [[0, -1], [1, -1], [0.001, 1]],
    frustum: [[0, -1], [1, -1], [0.56, 1], [0, 1]],
    sphere: (function () {
      var a = [], N = 14;
      for (var i = 0; i <= N; i++) {
        var t = -Math.PI / 2 + i / N * Math.PI;
        a.push([Math.cos(t) * 1.0, Math.sin(t) * 1.0]);
      }
      a[0][0] = 0; a[N][0] = 0;
      return a;
    })()
  };
  var REV = {}, REVFULL = {};
  function revPoint(r, y, a) { return v3(r * Math.cos(a), y, r * Math.sin(a)); }

  /* a0~a1 범위의 회전면. ends=true면 시작·끝 단면(프로파일 다각형)까지 닫는다. */
  function meshRev(kind, a0, a1, n, ends) {
    var prof = PROFILES[kind] || PROFILES.cylinder;
    n = n || 34;
    var faces = [], i, s;
    var span = a1 - a0;
    for (s = 0; s < prof.length - 1; s++) {
      var p = prof[s], q = prof[s + 1];
      if (Math.abs(p[0] - q[0]) < 1e-5 && Math.abs(p[1] - q[1]) < 1e-5) continue;
      if (p[0] < 1e-5 && q[0] < 1e-5) continue;                 /* 축 위 변은 면이 없다 */
      for (i = 0; i < n; i++) {
        var a = a0 + span * i / n, b = a0 + span * (i + 1) / n;
        faces.push({
          pts: [revPoint(p[0], p[1], a), revPoint(p[0], p[1], b), revPoint(q[0], q[1], b), revPoint(q[0], q[1], a)],
          mat: 'side'
        });
      }
    }
    if (ends) {
      [a0, a1].forEach(function (ang, k) {
        var poly = prof.map(function (pt) { return revPoint(pt[0], pt[1], ang); });
        if (k === 1) poly = poly.slice().reverse();
        faces.push({ pts: poly, mat: 'cap' });
      });
    }
    return finalize(faces, v3(0, 0, 0));
  }
  function revMeshOf(kind) {
    if (!REVFULL[kind]) REVFULL[kind] = meshRev(kind, 0, Math.PI * 2, kind === 'sphere' ? 40 : 44, false);
    return REVFULL[kind];
  }
  function revMeshPart(kind, a) {
    return meshRev(kind, 0, Math.max(0.02, a), kind === 'sphere' ? 26 : 32, false);
  }
  /* 프로파일 다각형의 3D 점(회전각 a 위치의 평면도형) */
  function profilePoly(kind, a) {
    var prof = PROFILES[kind] || PROFILES.cylinder;
    return prof.map(function (pt) { return revPoint(pt[0], pt[1], a); });
  }

  /* --------------------------------------------------------- slice / cut */
  function sectionPolygon(faces, plane) {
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
    tetra: [150, 226, 190],
    water: [66, 160, 230]
  };

  /* ------------------------------------------------------------- 렌더 코어 */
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
    out.push({
      sp: sp, wp: wp, n: n, c: c,
      z: zsum / pts.length,
      front: dot(n, VIEW) >= 0,
      mat: extra.mat, color: extra.color, alpha: extra.alpha,
      glow: extra.glow, nrm: extra.nrm || null, flat: !!extra.flat
    });
  }

  function drawFaces(ctx, list, opts) {
    opts = opts || {};
    var tinyFace = !!opts.tiny;
    list.sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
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
      if (alpha <= 0.01) continue;
      var sp = f.sp;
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
      var area2 = 0;
      for (k = 0; k < sp.length; k++) {
        var nk = sp[(k + 1) % sp.length];
        area2 += sp[k].x * nk.y - nk.x * sp[k].y;
      }
      var tiny = tinyFace || Math.abs(area2) / 2 < 26;

      var spec = Math.pow(Math.max(0, dot(n, unit(add(LIGHT, VIEW)))), 8);
      var g = null;
      if (f.mat !== 'paper') {
        var gk = 'f|' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + '|' + (alpha * 50 | 0) + '|' + (minY | 0) + '|' + (maxY | 0) + '|' + (spec * 16 | 0);
        try {
          g = faceGrad(ctx, gk, function () {
            var g0 = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 1, maxY));
            g0.addColorStop(0, rgba(mix(col, [255, 255, 255], 0.18 + spec * 0.42), alpha));
            g0.addColorStop(0.55, rgba(col, alpha * 0.94));
            g0.addColorStop(1, rgba(shade(col, 0.84), alpha * 0.88));
            return g0;
          });
        } catch (e) { g = null; }
      }
      if (g) {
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
        ctx.strokeStyle = rgba(col, alpha * 0.96);
        ctx.lineWidth = 1.2;
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else if (!tiny && !opts.noStroke) {
        ctx.strokeStyle = rgba(shade(base, 0.55), 0.42 * Math.min(1, alpha + 0.3));
        ctx.lineWidth = 0.8;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }
  }

  /* --------------------------------------------------------- 공방 배경(캔버스) */
  function makeBackdrop(W, H, baseY) {
    var cv = document.createElement('canvas');
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    /* 1) 따뜻한 공방 조명 */
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fff6e2');
    g.addColorStop(0.42, '#ffeed5');
    g.addColorStop(0.72, '#f9e0c1');
    g.addColorStop(1, '#eed3b0');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    /* 2) 천장 등빛 */
    var lamp = c.createRadialGradient(W * 0.5, -H * 0.06, 2, W * 0.5, -H * 0.06, H * 0.62);
    lamp.addColorStop(0, 'rgba(255,246,214,.95)');
    lamp.addColorStop(0.45, 'rgba(255,238,196,.35)');
    lamp.addColorStop(1, 'rgba(255,238,196,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, W, H * 0.8);

    /* 3) 뒤쪽 선반·병·공구 (흐리게) */
    c.save();
    c.filter = 'blur(3px)';
    var shelfY = H * 0.14;
    c.fillStyle = 'rgba(214,170,118,.22)';
    c.fillRect(W * 0.02, shelfY, W * 0.96, H * 0.011);
    c.fillRect(W * 0.02, shelfY + H * 0.115, W * 0.96, H * 0.011);
    var jars = [[0.09, 0.055, 0.085], [0.17, 0.04, 0.062], [0.26, 0.05, 0.072], [0.73, 0.045, 0.076], [0.82, 0.06, 0.086], [0.91, 0.04, 0.058]];
    jars.forEach(function (j, i) {
      var x = W * j[0], w = W * j[1] * 0.9, hh = H * j[2];
      c.fillStyle = ['rgba(126,196,214,.30)', 'rgba(240,180,150,.30)', 'rgba(186,176,232,.28)', 'rgba(255,206,120,.30)', 'rgba(140,214,182,.28)', 'rgba(214,160,196,.26)'][i % 6];
      c.beginPath();
      if (c.roundRect) c.roundRect(x - w / 2, shelfY - hh, w, hh, w * 0.3); else c.rect(x - w / 2, shelfY - hh, w, hh);
      c.fill();
    });
    /* 공구 걸이 — 렌치·톱 실루엣 */
    c.strokeStyle = 'rgba(150,112,66,.20)';
    c.lineWidth = Math.max(2, W * 0.012);
    c.lineCap = 'round';
    [0.34, 0.40, 0.46].forEach(function (fx, i) {
      c.beginPath();
      c.moveTo(W * fx, shelfY + H * 0.012);
      c.lineTo(W * fx, shelfY + H * 0.072 + i * H * 0.006);
      c.stroke();
    });
    c.beginPath();
    c.moveTo(W * 0.57, shelfY + H * 0.016);
    c.lineTo(W * 0.64, shelfY + H * 0.016);
    c.lineTo(W * 0.655, shelfY + H * 0.10);
    c.lineTo(W * 0.552, shelfY + H * 0.10);
    c.closePath();
    c.fillStyle = 'rgba(160,120,74,.16)';
    c.fill();
    for (var b = 0; b < 9; b++) {
      var bx = (b * 137 % 100) / 100 * W, by = H * (0.04 + (b * 53 % 100) / 100 * 0.26);
      var rr = W * (0.012 + (b % 4) * 0.006);
      c.fillStyle = 'rgba(255,242,205,' + (0.18 + (b % 3) * 0.06) + ')';
      c.beginPath(); c.arc(bx, by, rr, 0, 6.3); c.fill();
    }
    c.restore();

    /* 4) 원목 작업대 */
    var top = Math.max(H * 0.50, baseY - H * 0.04);
    var wg = c.createLinearGradient(0, top, 0, H);
    wg.addColorStop(0, '#e8bd8c');
    wg.addColorStop(0.14, '#dfae7b');
    wg.addColorStop(0.6, '#cf9a67');
    wg.addColorStop(1, '#b8834f');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(-W * 0.06, top + H * 0.015);
    c.lineTo(W * 1.06, top + H * 0.015);
    c.lineTo(W * 1.12, H * 1.02);
    c.lineTo(-W * 0.12, H * 1.02);
    c.closePath();
    c.fill();

    c.save();
    c.beginPath();
    c.moveTo(-W * 0.06, top + H * 0.015);
    c.lineTo(W * 1.06, top + H * 0.015);
    c.lineTo(W * 1.12, H * 1.02);
    c.lineTo(-W * 0.12, H * 1.02);
    c.closePath();
    c.clip();
    for (var p = 0; p < 16; p++) {
      var y0 = top + H * 0.03 + (H * 0.9) * Math.pow(p / 16, 1.55);
      c.strokeStyle = 'rgba(150,104,60,' + (0.05 + (p % 3) * 0.02) + ')';
      c.lineWidth = 1 + (p % 4) * 0.6;
      c.beginPath();
      c.moveTo(-W * 0.1, y0);
      for (var xx = -W * 0.1; xx < W * 1.1; xx += W * 0.1) {
        c.lineTo(xx, y0 + Math.sin((xx / W) * 6 + p) * 2.2);
      }
      c.stroke();
    }
    var eg = c.createLinearGradient(0, top, 0, top + H * 0.022);
    eg.addColorStop(0, 'rgba(255,238,208,.85)');
    eg.addColorStop(1, 'rgba(214,164,112,.0)');
    c.fillStyle = eg;
    c.fillRect(0, top, W, H * 0.024);
    c.restore();

    /* 5) 작업대 위 그림자 웅덩이 */
    var sg = c.createRadialGradient(W * 0.5, baseY, 2, W * 0.5, baseY, W * 0.55);
    sg.addColorStop(0, 'rgba(120,80,40,.20)');
    sg.addColorStop(0.55, 'rgba(120,80,40,.08)');
    sg.addColorStop(1, 'rgba(120,80,40,0)');
    c.fillStyle = sg;
    c.beginPath(); c.ellipse(W * 0.5, baseY, W * 0.5, H * 0.06, 0, 0, 6.3); c.fill();

    /* 6) 공방 소품 — 톱밥 통, 자, 종이 */
    c.save();
    c.fillStyle = 'rgba(255,252,242,.42)';
    c.beginPath();
    if (c.roundRect) c.roundRect(W * 0.03, H * 0.44, W * 0.20, H * 0.07, 8); else c.rect(W * 0.03, H * 0.44, W * 0.20, H * 0.07);
    c.fill();
    c.save();
    c.translate(W * 0.75, H * 0.47);
    c.rotate(-0.05);
    c.fillStyle = 'rgba(247,214,150,.85)';
    c.fillRect(0, 0, W * 0.22, H * 0.018);
    c.strokeStyle = 'rgba(150,110,60,.5)'; c.lineWidth = 0.9;
    c.strokeRect(0, 0, W * 0.22, H * 0.018);
    for (var tk = 1; tk < 10; tk++) {
      c.beginPath();
      c.moveTo(W * 0.22 * tk / 10, 0);
      c.lineTo(W * 0.22 * tk / 10, H * 0.009);
      c.stroke();
    }
    c.restore();
    c.restore();

    /* 7) 비네트 */
    var vg = c.createRadialGradient(W * 0.5, H * 0.44, Math.min(W, H) * 0.3, W * 0.5, H * 0.44, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(120,80,40,0)');
    vg.addColorStop(1, 'rgba(96,62,28,.20)');
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);

    return cv;
  }

  function buildMotes(W, H) {
    var out = [];
    for (var i = 0; i < 22; i++) {
      out.push({ x: Math.random() * W, y: Math.random() * H * 0.75, r: rnd(0.6, 1.9), sp: rnd(4, 14), ph: rnd(0, 6.3), a: rnd(0.06, 0.22) });
    }
    return out;
  }
  function drawMotes(ctx, motes, W, H, t) {
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var y = (m.y - t * 0.001 * m.sp) % (H * 0.85);
      if (y < 0) y += H * 0.85;
      var x = m.x + Math.sin(t * 0.0004 + m.ph) * 10;
      ctx.fillStyle = 'rgba(255,248,220,' + (m.a * (0.7 + 0.3 * Math.sin(t * 0.001 + m.ph))) + ')';
      ctx.beginPath(); ctx.arc(x, y, m.r, 0, 6.3); ctx.fill();
    }
  }

  /* ------------------------------------------------------------ 도형 그리기 */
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
      /* 광택 그라데이션은 모양이 그대로면 재사용한다 — 전개도 접힘 뒤처럼 매 프레임 그리는 장면에서
         그라데이션을 새로 만들던 부하를 없앤다 */
      var rg = faceGrad(ctx, 'hl|' + (gx | 0) + '|' + (gy | 0) + '|' + (gr | 0), function () {
        var g = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
        g.addColorStop(0, 'rgba(255,255,255,.5)');
        g.addColorStop(0.45, 'rgba(255,255,255,.15)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        return g;
      });
      ctx.fillStyle = rg;
      ctx.fillRect(minX, minY, bw, bh);
      var hx2 = minX + bw * 0.82, hy2 = minY + bh * 0.86;
      var rg2 = faceGrad(ctx, 'hl2|' + (hx2 | 0) + '|' + (hy2 | 0) + '|' + (gr | 0), function () {
        var g = ctx.createRadialGradient(hx2, hy2, 1, hx2, hy2, gr * 0.7);
        g.addColorStop(0, 'rgba(255,255,255,.28)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        return g;
      });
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

  /* --------------------------------------------------------------- 물(회전체) */
  function waterLevelY(frac, kind) {
    frac = clamp(frac, 0, 1);
    if (kind !== 'sphere') return -1 + frac * 2;
    var Rr = 1.06, lo = 0, hi = 2 * Rr, mid, v;
    for (var i = 0; i < 26; i++) {
      mid = (lo + hi) / 2;
      v = mid * mid * (3 * Rr - mid) / (4 * Rr * Rr * Rr);
      if (v < frac) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2 - Rr;
  }
  function levelRadius(frac, kind) {
    if (kind !== 'sphere') return 1;
    var y = waterLevelY(frac, kind), Rr = 1.06;
    return Math.sqrt(Math.max(0.0004, Rr * Rr - y * y));
  }
  function waterMesh(kind, frac) {
    if (frac <= 0.004) return null;
    var y = waterLevelY(frac, kind);
    if (kind !== 'sphere') return meshCylinder(0.985, -1.0, Math.max(-0.985, y), 40);
    var Rr = 1.06, nLon = 30, nLat = 22, faces = [], j, i;
    for (j = 0; j < nLat; j++) {
      var p1 = Math.PI * j / nLat, p2 = Math.PI * (j + 1) / nLat;
      var y1 = Rr * Math.cos(p1), y2 = Rr * Math.cos(p2);
      if (y2 > y + 0.0005) continue;
      for (i = 0; i < nLon; i++) {
        var a1 = i / nLon * Math.PI * 2, a2 = (i + 1) / nLon * Math.PI * 2;
        var q = [
          v3(Rr * Math.sin(p1) * Math.cos(a1), y1, Rr * Math.sin(p1) * Math.sin(a1)),
          v3(Rr * Math.sin(p1) * Math.cos(a2), y1, Rr * Math.sin(p1) * Math.sin(a2)),
          v3(Rr * Math.sin(p2) * Math.cos(a2), y2, Rr * Math.sin(p2) * Math.sin(a2)),
          v3(Rr * Math.sin(p2) * Math.cos(a1), y2, Rr * Math.sin(p2) * Math.sin(a1))
        ];
        q = q.map(function (p) { return p.y > y ? v3(p.x, y, p.z) : p; });
        faces.push({ pts: q, mat: 'side' });
      }
    }
    var rr = Math.sqrt(Math.max(0.0004, Rr * Rr - y * y));
    faces.push({ pts: ring(rr, y, 30), mat: 'cap' });
    return finalize(faces, v3(0, (y - Rr) / 2, 0));
  }
  function waterBody(ctx, kind, frac) {
    if (frac <= 0.004) return;
    var wm = waterMesh(kind, frac);
    if (!wm) return;
    var h = hullPoints(wm.points);
    if (!pathPoly(ctx, h)) return;
    var minY = 1e9, maxY = -1e9;
    h.forEach(function (p) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
    var g = faceGrad(ctx, 'wb|' + Math.round(minY / 3) + '|' + Math.round(maxY / 3), function () {
      var g0 = ctx.createLinearGradient(0, minY, 0, maxY);
      g0.addColorStop(0, 'rgba(126,208,246,.92)');
      g0.addColorStop(0.5, 'rgba(74,170,228,.92)');
      g0.addColorStop(1, 'rgba(40,130,196,.94)');
      return g0;
    });
    ctx.fillStyle = g;
    ctx.fill();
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
  function glassShell(ctx, mesh, kind, rimColor, skipRim) {
    var h = hullPoints(mesh.points);
    if (!pathPoly(ctx, h)) return;
    var minY = 1e9, maxY = -1e9;
    h.forEach(function (p) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
    var g = faceGrad(ctx, 'gs|' + Math.round(minY / 3) + '|' + Math.round(maxY / 3), function () {
      var g0 = ctx.createLinearGradient(0, minY, 0, maxY);
      g0.addColorStop(0, 'rgba(222,244,255,.62)');
      g0.addColorStop(0.35, 'rgba(180,222,246,.34)');
      g0.addColorStop(0.75, 'rgba(152,204,232,.40)');
      g0.addColorStop(1, 'rgba(230,247,255,.54)');
      return g0;
    });
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rimColor || 'rgba(120,170,200,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (!skipRim && kind !== 'sphere') {
      var b = SOLID[kind] || SOLID.cylinder;
      var topRing = ring(0.985, b.top - 0.01, 30).map(proj);
      ctx.beginPath();
      ctx.moveTo(topRing[0].x, topRing[0].y);
      for (var i = 1; i < topRing.length; i++) ctx.lineTo(topRing[i].x, topRing[i].y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    var lx = h[0][0], ly0 = minY, ly1 = maxY;
    var lg = faceGrad(ctx, 'gl|' + Math.round(minY / 3) + '|' + Math.round(maxY / 3), function () {
      var l0 = ctx.createLinearGradient(0, ly0, 0, ly1);
      l0.addColorStop(0, 'rgba(255,255,255,0)');
      l0.addColorStop(0.3, 'rgba(255,255,255,.55)');
      l0.addColorStop(0.7, 'rgba(255,255,255,.2)');
      l0.addColorStop(1, 'rgba(255,255,255,0)');
      return l0;
    });
    ctx.strokeStyle = lg;
    ctx.lineWidth = Math.max(2, (maxY - minY) * 0.02);
    ctx.beginPath();
    ctx.moveTo(lx + (h[1] ? (h[1][0] - h[0][0]) * 0.25 : 4), ly0 + (ly1 - ly0) * 0.1);
    ctx.lineTo(lx + 6, ly1 - (ly1 - ly0) * 0.1);
    ctx.stroke();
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

  /* ---------------------------------------------------------- 도형 실루엣 */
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
    } else if (shape === 'rightTri') {
      ctx.moveTo(cx - s * 0.62, cy - s * 0.78); ctx.lineTo(cx - s * 0.62, cy + s * 0.62); ctx.lineTo(cx + s * 0.86, cy + s * 0.62); ctx.closePath();
    } else if (shape === 'halfCircle') {
      ctx.arc(cx - s * 0.5, cy, s * 0.86, -Math.PI / 2, Math.PI / 2, false);
      ctx.closePath();
    } else if (shape === 'trapezoid') {
      ctx.moveTo(cx - s * 0.42, cy - s * 0.55); ctx.lineTo(cx + s * 0.42, cy - s * 0.55);
      ctx.lineTo(cx + s * 0.78, cy + s * 0.5); ctx.lineTo(cx - s * 0.78, cy + s * 0.5); ctx.closePath();
    } else if (shape === 'rTrap') {
      ctx.moveTo(cx - s * 0.66, cy - s * 0.7); ctx.lineTo(cx - s * 0.06, cy - s * 0.7);
      ctx.lineTo(cx + s * 0.18, cy + s * 0.6); ctx.lineTo(cx - s * 0.66, cy + s * 0.6); ctx.closePath();
    } else if (shape === 'hexagon') {
      for (var i = 0; i < 6; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 3;
        var x = cx + Math.cos(a) * s * 0.78, y = cy + Math.sin(a) * s * 0.78;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  }
  /* 입체 실루엣(단면·부피 다이어그램용) */
  function solidPath(ctx, solid, cx, cy, s) {
    ctx.beginPath();
    if (solid === 'sphere') { ctx.arc(cx, cy, s * 0.84, 0, 6.3); }
    else if (solid === 'cylinder') { ctx.rect(cx - s * 0.60, cy - s * 0.80, s * 1.20, s * 1.60); }
    else if (solid === 'cone') {
      ctx.moveTo(cx, cy - s * 0.92); ctx.lineTo(cx + s * 0.70, cy + s * 0.80);
      ctx.lineTo(cx - s * 0.70, cy + s * 0.80); ctx.closePath();
    } else {
      ctx.moveTo(cx - s * 0.44, cy - s * 0.80); ctx.lineTo(cx + s * 0.44, cy - s * 0.80);
      ctx.lineTo(cx + s * 0.74, cy + s * 0.80); ctx.lineTo(cx - s * 0.74, cy + s * 0.80); ctx.closePath();
    }
  }

  R.clamp = clamp; R.lerp = lerp; R.easeOut = easeOut; R.easeInOut = easeInOut; R.easeOutBack = easeOutBack;
  R.rnd = rnd; R.esc = esc; R.rgba = rgba; R.mix = mix; R.shade = shade;
  R.v3 = v3; R.add = add; R.sub = sub; R.mul = mul; R.dot = dot; R.cross = cross; R.len = len; R.unit = unit;
  R.lerp3 = lerp3; R.rotAxis = rotAxis;
  R.CAM = CAM; R.LIGHT = LIGHT; R.VIEW = VIEW;
  R.camPoint = camPoint; R.proj = proj; R.projRaw = projRaw; R.fitView = fitView;
  R.ring = ring; R.finalize = finalize;
  R.meshOf = meshOf; R.SOLID = SOLID; R.PRISM_R = PRISM_R;
  R.PROFILES = PROFILES; R.meshRev = meshRev; R.revMeshOf = revMeshOf; R.revMeshPart = revMeshPart; R.profilePoly = profilePoly; R.revPoint = revPoint;
  R.sectionPolygon = sectionPolygon; R.splitMesh = splitMesh;
  R.PAL = PAL; R.collectFace = collectFace; R.drawFaces = drawFaces;
  R.makeBackdrop = makeBackdrop; R.buildMotes = buildMotes; R.drawMotes = drawMotes;
  R.hullPoints = hullPoints; R.pathPoly = pathPoly; R.hullOutline = hullOutline;
  R.waterLevelY = waterLevelY; R.levelRadius = levelRadius; R.waterMesh = waterMesh;
  R.waterBody = waterBody; R.glassShell = glassShell; R.surfaceRing = surfaceRing; R.cupMesh = cupMesh;
  R.shapePath = shapePath; R.solidPath = solidPath;

  global.U7R = R;
})(window);
