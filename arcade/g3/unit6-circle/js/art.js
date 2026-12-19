/* ==========================================================================
   arcade/g3/unit6-circle/js/art.js — 「원의 성질 레이저 공방」 그래픽
   · 크림 천문대 원형 경기장 · 원과 현 · 접선 · 리플렉터 광선 · 수직 못
   · 원 위 라벨은 겹치지 않게 배치하고, 그린 각도·정답 각도는 화면에 남긴다
   ========================================================================== */
(function (global) {
  'use strict';

  var PI = Math.PI;
  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', GOLD_DD = '#9a6b00';
  var SKY = '#2f9fe0', TEAL = '#1e9bd6', GREEN = '#2fbfa0', GREEN_D = '#12836c';
  var ROSE = '#e2576f', ROSE_D = '#b83a55';
  var LASER = '#19b6e8', LASER_D = '#0d79a8';
  var NAVY = '#2b4666';

  var IMG = { wide: null, tall: null, loaded: 0, total: 2 };
  var labelBoxes = [];
  var _vw = 360, _vh = 520;

  /* ---------------------------------------------------------------- 정적 레이어 캐시
     매 프레임 그라데이션·shadowBlur·고정 그림을 다시 그리지 않도록 오프스크린 캔버스에 한 번 그려 둔다.
     크기·dpr·도형이 바뀌면 그때만 다시 만든다. */
  var _cache = { bg: null, bgKey: '', circ: [], strip: null, stripKey: '', title: null, titleKey: '' };
  function mkCanvas(pxW, pxH) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(pxW)); c.height = Math.max(1, Math.ceil(pxH));
    return c;
  }

  function load(cb) {
    if (IMG.loaded >= IMG.total) { if (cb) cb(); return; }
    [['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg']].forEach(function (it) {
      var im = new Image();
      im.onload = function () { IMG[it[0]] = im; IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.onerror = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.src = './assets/' + it[1];
    });
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rad(d) { return d * PI / 180; }
  function norm(d) { while (d <= -180) d += 360; while (d > 180) d -= 360; return d; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function dirDeg(a, b) { return Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / PI; }
  function unit(deg) { var a = rad(deg); return { x: Math.cos(a), y: -Math.sin(a) }; }
  function add(a, deg, len) { var u = unit(deg); return { x: a.x + u.x * len, y: a.y + u.y * len }; }
  function midOf(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function pt(cx, cy, R, deg) {
    var a = rad(deg);
    return { x: cx + R * Math.cos(a), y: cy - R * Math.sin(a), a: deg };
  }
  function midDir(d1, d2) { return d1 + norm(d2 - d1) / 2; }
  function easeOut(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }
  function fmtT(deg) { var v = Math.round(deg * 2) / 2; return (v % 1 === 0 ? String(v) : v.toFixed(1)) + '°'; }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function font(size, weight) {
    return (weight || 800) + ' ' + size + 'px "Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  }
  function mfont(size, weight) {
    return (weight || 800) + ' ' + size + 'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.complete || !img.width) return false;
    var s = Math.max(w / img.width, h / img.height);
    var iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    return true;
  }

  /* --------------------------------------------------------- 라벨 (겹침 검수) */
  var _twCache = {};
  function textW(ctx, s, f) {
    var key = f + '|' + s;
    var v = _twCache[key];
    if (v === undefined) {
      ctx.save(); ctx.font = f; v = ctx.measureText(s).width; ctx.restore();
      if (Object.keys(_twCache).length > 500) _twCache = {};
      _twCache[key] = v;
    }
    return v;
  }

  function pillLabel(ctx, text, x, y, opt) {
    opt = opt || {};
    var size = opt.size || 13;
    var f = opt.mono ? mfont(size, opt.weight || 800) : font(size, opt.weight || 800);
    var tw = textW(ctx, text, f);
    var padX = opt.padX === undefined ? 5 : opt.padX;
    var ph = size + 7;
    var pw = tw + padX * 2;
    /* 캔버스 밖으로 잘리지 않게 중앙 좌표를 살짝 당긴다 */
    var xmin = pw / 2 + 3, xmax = _vw - pw / 2 - 3;
    if (xmax >= xmin) x = clamp(x, xmin, xmax);
    var ymin = ph / 2 + 3, ymax = _vh - ph / 2 - 3;
    if (ymax >= ymin) y = clamp(y, ymin, ymax);
    var bx = x - pw / 2, by = y - ph / 2;
    ctx.save();
    ctx.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    if (opt.bg !== null) {
      ctx.fillStyle = opt.bg || 'rgba(255,255,255,.90)';
      rr(ctx, bx, by, pw, ph, ph / 2);
      ctx.fill();
      if (opt.border) {
        ctx.strokeStyle = opt.border; ctx.lineWidth = opt.bw || 1.4; ctx.stroke();
      }
    }
    ctx.fillStyle = opt.color || INK;
    ctx.font = f;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.6);
    ctx.restore();
    if (opt.record !== false) labelBoxes.push({ text: text, x: bx, y: by, w: pw, h: ph });
    return { x: bx, y: by, w: pw, h: ph, cx: x, cy: y };
  }

  /* ====================================================================== */
  /*  레이아웃 · 도형 계산                                                    */
  /* ====================================================================== */
  function viewLayout(w, h) {
    var board = { x: 6, y: 6, w: w - 12, h: h - 12 };
    var strip = { x: 16, y: h - 52, w: w - 32, h: 40 };
    var area = { x: board.x + 10, y: board.y + 28, w: board.w - 20, h: strip.y - 12 - (board.y + 28) };
    return { board: board, strip: strip, area: area };
  }

  function geomOf(view, scene) {
    var w = view.w, h = view.h;
    var V = viewLayout(w, h), A = V.area;
    var cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    var R = Math.min(A.w * 0.335, A.h * 0.40);
    var g = { kind: scene.kind, cx: cx, cy: cy, R: R, V: V, area: A, pts: {}, scene: scene };
    var O = { x: cx, y: cy };
    g.pts.O = O;

    switch (scene.kind) {
      case 'chord': {
        var ratio = Math.min(0.92, scene.d / scene.r);
        var half = Math.sqrt(Math.max(0.02, 1 - ratio * ratio));
        var aAng = Math.atan2(-ratio, -half) * 180 / PI;
        var bAng = Math.atan2(-ratio, half) * 180 / PI;
        g.pts.A = pt(cx, cy, R, aAng);
        g.pts.B = pt(cx, cy, R, bAng);
        g.pts.H = { x: cx, y: cy + ratio * R };
        g.ratio = ratio; g.halfRatio = half;
        g.perpDir = -90;
        break;
      }
      case 'tangentNail': {
        var cx2 = A.x + A.w * 0.44;
        g.cx = cx2; g.pts.O = { x: cx2, y: cy };
        g.pts.A = pt(cx2, cy, R, 0);
        g.pts.T = { x: cx2 + R, y: cy - R * 1.12 };
        g.tanTop = cy - R * 1.12; g.tanBot = cy + R * 1.12;
        break;
      }
      case 'twoTangents': {
        var ratioPT = scene.ratio || 1.72;
        R = Math.min(A.w * 0.26, A.h * 0.34);
        var cx3 = A.x + A.w * 0.36;
        var alpha = Math.acos(1 / ratioPT) * 180 / PI;
        g.R = R; g.cx = cx3; g.cy = cy;
        g.pts.O = { x: cx3, y: cy };
        g.pts.P = { x: cx3 + ratioPT * R, y: cy };
        g.pts.A = pt(cx3, cy, R, alpha);
        g.pts.B = pt(cx3, cy, R, -alpha);
        g.alpha = alpha; g.ratioPT = ratioPT;
        break;
      }
      case 'half': {
        var hf = scene.central / 2;
        g.pts.A = pt(cx, cy, R, 90 + hf);
        g.pts.B = pt(cx, cy, R, 90 - hf);
        g.pts.C = pt(cx, cy, R, 270);
        g.central = scene.central;
        break;
      }
      case 'double': {
        var ins = scene.inscribed;
        g.pts.A = pt(cx, cy, R, 90 + ins);
        g.pts.B = pt(cx, cy, R, 90 - ins);
        g.pts.C = pt(cx, cy, R, 270);
        g.inscribed = ins;
        break;
      }
      case 'sameArc': {
        var ang = scene.angle;
        g.pts.A = pt(cx, cy, R, 90 + ang);
        g.pts.B = pt(cx, cy, R, 90 - ang);
        g.pts.C = pt(cx, cy, R, 230);
        g.pts.D = pt(cx, cy, R, 310);
        g.ins = ang;
        break;
      }
      case 'semicircle': {
        g.pts.A = pt(cx, cy, R, 180);
        g.pts.B = pt(cx, cy, R, 0);
        g.pts.C = pt(cx, cy, R, 90);
        break;
      }
      case 'cyclic': {
        var a = scene.aAngle;
        var Bdeg = 45, Ddeg = (45 + 360 - 2 * a) % 360, Adeg = (45 + (360 - 2 * a) / 2) % 360, Cdeg = (45 - a + 360) % 360;
        g.pts.A = pt(cx, cy, R, Adeg);
        g.pts.B = pt(cx, cy, R, Bdeg);
        g.pts.C = pt(cx, cy, R, Cdeg);
        g.pts.D = pt(cx, cy, R, Ddeg);
        g.aDeg = a; g.angs = { A: Adeg, B: Bdeg, C: Cdeg, D: Ddeg };
        break;
      }
      case 'thales': {
        g.pts.B = pt(cx, cy, R, 210);
        g.pts.C = pt(cx, cy, R, 30);
        g.pts.A = pt(cx, cy, R, 110);
        break;
      }
      case 'tangentChord': {
        var a12 = scene.angle;
        g.pts.A = pt(cx, cy, R, 90);
        g.pts.B = pt(cx, cy, R, 90 - 2 * a12);
        g.pts.C = pt(cx, cy, R, 180);
        g.pts.T = { x: cx + R * 1.1, y: cy - R };
        g.tanL = cx - R * 1.1; g.tanR = cx + R * 1.1; g.tanY = cy - R;
        g.given = a12;
        break;
      }
      case 'tangentQuad': {
        var p = scene.pAngle;
        var ratioQ = 1 / Math.sin(rad(p / 2));
        var alphaQ = 90 - p / 2;
        var cx4 = A.x + A.w * 0.36;
        R = Math.min(A.w * 0.27, A.h * 0.34, (A.x + A.w - 26 - cx4) / ratioQ);
        g.R = R; g.cx = cx4; g.cy = cy;
        g.pts.O = { x: cx4, y: cy };
        g.pts.P = { x: cx4 + ratioQ * R, y: cy };
        g.pts.A = pt(cx4, cy, R, alphaQ);
        g.pts.B = pt(cx4, cy, R, -alphaQ);
        g.ratioQ = ratioQ; g.pDeg = p; g.alphaQ = alphaQ;
        break;
      }
    }
    return g;
  }

  /* 리플렉터 회전축·기준 방향·목표 각도 (도형에서 직접 계산) */
  function hingeOf(g) {
    var k = g.kind, P = g.pts, h, baseDir, targetDir, len;
    switch (k) {
      case 'tangentNail':
        h = P.A; baseDir = 90; targetDir = dirDeg(P.A, P.O); len = g.R; break;
      case 'half':
        h = P.C; baseDir = dirDeg(h, P.B); targetDir = dirDeg(h, P.A); len = dist(h, P.A); break;
      case 'double':
        h = P.O; baseDir = dirDeg(P.O, P.B); targetDir = dirDeg(P.O, P.A); len = g.R * 0.96; break;
      case 'sameArc':
        h = P.D; baseDir = dirDeg(h, P.B); targetDir = dirDeg(h, P.A); len = dist(h, P.A); break;
      case 'semicircle':
        h = P.C; baseDir = dirDeg(h, P.B); targetDir = dirDeg(h, P.A); len = dist(h, P.A); break;
      case 'cyclic':
        h = P.C; baseDir = dirDeg(h, P.B); targetDir = dirDeg(h, P.D); len = dist(h, P.D); break;
      case 'tangentChord':
        h = P.C; baseDir = dirDeg(h, P.B); targetDir = dirDeg(h, P.A); len = dist(h, P.A); break;
      case 'tangentQuad':
        h = P.O; baseDir = dirDeg(P.O, P.B); targetDir = dirDeg(P.O, P.A); len = g.R * 0.92; break;
      default: return null;
    }
    var delta = norm(targetDir - baseDir);
    var sweep = delta >= 0 ? 1 : -1;
    return {
      x: h.x, y: h.y, baseDir: baseDir, targetDir: targetDir,
      sweep: sweep, target: Math.abs(delta), len: len
    };
  }

  function hingeAt(scene, view) {
    var g = geomOf(view, scene);
    var h = hingeOf(g);
    if (!h) return null;
    h.geom = g;
    return h;
  }

  /* ====================================================================== */
  /*  그리기 기본                                                             */
  /* ====================================================================== */
  /* --------------------------------------------------------- 배경·보드 (캐시) */
  function paintBackdropRaw(ctx, w, h, tall) {
    ctx.clearRect(0, 0, w, h);
    var drew = cover(ctx, tall ? IMG.tall : IMG.wide, w, h) || cover(ctx, IMG.wide, w, h) || cover(ctx, IMG.tall, w, h);
    if (!drew) {
      var bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#bfe8ff'); bg.addColorStop(0.55, '#fff7e6'); bg.addColorStop(1, '#ffe9bd');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    }
    /* UI 카드가 읽히도록 밝은 막 */
    var veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255,251,240,.52)');
    veil.addColorStop(0.5, 'rgba(255,250,236,.62)');
    veil.addColorStop(1, 'rgba(255,247,228,.74)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
  }

  function paintBoardRaw(ctx, w, h) {
    var bx = 6, by = 6, bw = w - 12, bh = h - 12;
    ctx.save();
    ctx.shadowColor = 'rgba(31,71,110,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(255,253,247,.90)';
    rr(ctx, bx, by, bw, bh, 20); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
    rr(ctx, bx + 1, by + 1, bw - 2, bh - 2, 19); ctx.stroke();
    ctx.strokeStyle = 'rgba(224,163,0,.22)'; ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    rr(ctx, bx + 7, by + 7, bw - 14, bh - 14, 15); ctx.stroke();
    ctx.restore();
  }

  function drawBackdrop(ctx, w, h, tall, t, dpr) {
    dpr = dpr || 1;
    var key = w + 'x' + h + '|' + (tall ? 't' : 'w') + '|' + dpr + '|' + IMG.loaded;
    if (_cache.bgKey !== key) {
      var cv = mkCanvas(w * dpr, h * dpr);
      var c2 = cv.getContext('2d');
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBackdropRaw(c2, w, h, tall);
      paintBoardRaw(c2, w, h);
      _cache.bg = cv; _cache.bgKey = key;
    }
    ctx.drawImage(_cache.bg, 0, 0, w, h);
  }

  function paintCircleBaseRaw(ctx, g) {
    var cx = g.cx, cy = g.cy, R = g.R;
    /* 바깥 골드 헤일로 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, PI * 2);
    ctx.strokeStyle = 'rgba(255,197,61,.34)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R + 11, 0, PI * 2);
    ctx.strokeStyle = 'rgba(255,197,61,.16)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    /* 원판 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI * 2);
    var gr = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.34, R * 0.1, cx, cy, R);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.62, '#fffaf0');
    gr.addColorStop(1, '#ffefd0');
    ctx.fillStyle = gr;
    ctx.shadowColor = 'rgba(31,71,110,.20)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
    ctx.fill();
    ctx.restore();

    /* 테두리 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI * 2);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.restore();

    /* 30° 눈금 (천문대 원반) */
    ctx.save();
    for (var d = 0; d < 360; d += 30) {
      var p1 = pt(cx, cy, R + 4, d), p2 = pt(cx, cy, R + (d % 90 === 0 ? 10 : 7), d);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = d % 90 === 0 ? 'rgba(196,141,0,.55)' : 'rgba(196,141,0,.32)';
      ctx.lineWidth = d % 90 === 0 ? 2 : 1.4; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
  }

  function drawCircleBase(ctx, g, dpr) {
    dpr = dpr || 1;
    var pad = 26, S = Math.ceil((g.R + pad) * 2);
    var key = g.kind + '|' + g.cx.toFixed(2) + '|' + g.cy.toFixed(2) + '|' + g.R.toFixed(2) + '|' + dpr;
    var hit = null;
    for (var i = 0; i < _cache.circ.length; i++) if (_cache.circ[i].key === key) { hit = _cache.circ[i]; break; }
    if (!hit) {
      var cv = mkCanvas(S * dpr, S * dpr);
      var c2 = cv.getContext('2d');
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2.translate(-(g.cx - S / 2), -(g.cy - S / 2));
      paintCircleBaseRaw(c2, g);
      hit = { key: key, cv: cv, S: S };
      _cache.circ.push(hit);
      if (_cache.circ.length > 6) _cache.circ.shift();
    }
    ctx.drawImage(hit.cv, g.cx - hit.S / 2, g.cy - hit.S / 2, hit.S, hit.S);
  }

  function seg(ctx, a, b, o) {
    o = o || {};
    ctx.save();
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = o.color || NAVY;
    ctx.lineWidth = o.lw || 2.8; ctx.lineCap = o.cap || 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.glow) {
      /* shadowBlur 대신 넓고 옅은 밑줄을 겹쳐 매 프레임 그림자 비용 없이 발광 */
      var ga = o.alpha === undefined ? 1 : o.alpha;
      ctx.save(); ctx.strokeStyle = o.glowColor || o.color || GOLD;
      ctx.globalAlpha = ga * 0.18; ctx.lineWidth = (o.lw || 2.8) + o.glow; ctx.stroke();
      ctx.globalAlpha = ga * 0.26; ctx.lineWidth = (o.lw || 2.8) + o.glow * 0.5; ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = o.color || NAVY; ctx.lineWidth = o.lw || 2.8; ctx.globalAlpha = ga;
    }
    ctx.stroke();
    ctx.restore();
  }

  function dot(ctx, p, o) {
    o = o || {};
    var r = o.r || 4.2;
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 2.6, 0, PI * 2);
    ctx.fillStyle = o.halo || '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2);
    ctx.fillStyle = o.color || NAVY; ctx.fill();
    ctx.restore();
  }

  function vertex(ctx, name, p, outDir, distOut, opt) {
    opt = opt || {};
    dot(ctx, p, opt);
    var q = add(p, outDir, distOut || 19);
    pillLabel(ctx, name, q.x, q.y, {
      size: opt.size || 13, color: opt.labelColor || INK,
      bg: opt.bg || 'rgba(255,255,255,.92)', border: opt.border || 'rgba(43,70,102,.16)'
    });
  }

  function arcBetween(ctx, v, d1, d2, r, o) {
    o = o || {};
    var delta = norm(d2 - d1);
    var ccw = delta >= 0;
    var a1 = -rad(d1), a2 = -rad(d2);
    if (o.fill !== null && o.fill !== undefined) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(v.x, v.y);
      ctx.arc(v.x, v.y, r, a1, a2, ccw);
      ctx.closePath();
      ctx.fillStyle = o.fill; ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(v.x, v.y, r, a1, a2, ccw);
    ctx.strokeStyle = o.stroke || GOLD_D; ctx.lineWidth = o.lw || 2.6; ctx.lineCap = 'round';
    if (o.dash) ctx.setLineDash(o.dash);
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.glow) {
      /* shadowBlur 대신 넓고 옅은 호를 밑에 겹쳐 발광 */
      var ga = o.alpha === undefined ? 1 : o.alpha;
      ctx.save(); ctx.strokeStyle = o.stroke || GOLD; ctx.lineWidth = (o.lw || 2.6) + o.glow;
      ctx.globalAlpha = ga * 0.20; ctx.stroke();
      ctx.globalAlpha = ga * 0.26; ctx.lineWidth = (o.lw || 2.6) + o.glow * 0.5; ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = o.stroke || GOLD_D; ctx.lineWidth = o.lw || 2.6; ctx.globalAlpha = ga;
    }
    ctx.stroke();
    ctx.restore();
  }

  function rightMark(ctx, v, d1, d2, size, o) {
    o = o || {};
    var u1 = unit(d1), u2 = unit(d2);
    var a = { x: v.x + u1.x * size, y: v.y + u1.y * size };
    var b = { x: v.x + (u1.x + u2.x) * size, y: v.y + (u1.y + u2.y) * size };
    var c = { x: v.x + u2.x * size, y: v.y + u2.y * size };
    ctx.save();
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y);
    ctx.strokeStyle = o.color || GOLD_D; ctx.lineWidth = o.lw || 2.2; ctx.lineJoin = 'round';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    ctx.stroke();
    ctx.restore();
  }

  function tickMark(ctx, a, b, n, o) {
    o = o || {};
    var m = midOf(a, b);
    var d = dirDeg(a, b) + 90;
    var u = unit(d);
    var hw = 4.2;
    ctx.save();
    ctx.strokeStyle = o.color || GOLD_D; ctx.lineWidth = o.lw || 2.2; ctx.lineCap = 'round';
    for (var i = 0; i < (n || 1); i++) {
      var off = (i - ((n || 1) - 1) / 2) * 4.4;
      var c = { x: m.x + (b.x - a.x) / dist(a, b) * off, y: m.y + (b.y - a.y) / dist(a, b) * off };
      ctx.beginPath();
      ctx.moveTo(c.x - u.x * hw, c.y - u.y * hw);
      ctx.lineTo(c.x + u.x * hw, c.y + u.y * hw);
      ctx.stroke();
    }
    ctx.restore();
  }

  function laserRay(ctx, x, y, deg, len, o) {
    o = o || {};
    var col = o.color || LASER;
    var end = add({ x: x, y: y }, deg, len);
    var alpha = o.alpha === undefined ? 1 : o.alpha;
    var lw = o.lw || 3.6;
    var glow = o.glow === undefined ? 12 : o.glow;
    ctx.save();
    ctx.lineCap = 'round';
    if (glow > 0) {
      /* 매 프레임 그라데이션·shadowBlur를 만들지 않고, 넓고 옅은 선을 밑에 겹쳐 발광을 만든다 */
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = col;
      ctx.globalAlpha = alpha * 0.14; ctx.lineWidth = lw + Math.min(16, glow * 1.3); ctx.stroke();
      ctx.globalAlpha = alpha * 0.22; ctx.lineWidth = lw + Math.min(8, glow * 0.6); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(end.x, end.y);
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha;
    ctx.stroke();
    ctx.restore();
    if (o.knob !== false) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(end.x, end.y, 11, 0, PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
      ctx.beginPath(); ctx.arc(end.x, end.y, 8.5, 0, PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(end.x, end.y, 3.4, 0, PI * 2);
      ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    }
    return end;
  }

  function nailIcon(ctx, x, y, s, o) {
    o = o || {};
    ctx.save();
    ctx.translate(x, y);
    /* 그림자 없이 — 밑판을 살짝 깁는다 */
    ctx.beginPath(); ctx.ellipse(0, s * 0.84, s * 0.34, s * 0.12, 0, 0, PI * 2);
    ctx.fillStyle = 'rgba(31,71,110,.18)'; ctx.fill();
    /* 머리 */
    ctx.beginPath(); ctx.ellipse(0, -s * 0.45, s * 0.52, s * 0.26, 0, 0, PI * 2);
    ctx.fillStyle = o.head || GOLD; ctx.fill();
    ctx.strokeStyle = GOLD_DD; ctx.lineWidth = 1.4; ctx.stroke();
    /* 몸통 */
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.28); ctx.lineTo(s * 0.18, -s * 0.28);
    ctx.lineTo(s * 0.12, s * 0.62); ctx.lineTo(0, s * 0.86); ctx.lineTo(-s * 0.12, s * 0.62);
    ctx.closePath();
    ctx.fillStyle = o.body || '#dfe7f1'; ctx.fill();
    ctx.strokeStyle = '#8fa3ba'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
  }

  /* ====================================================================== */
  /*  문제 장면 그리기                                                        */
  /* ====================================================================== */
  function sceneChord(ctx, g, S) {
    var P = g.pts, sub = S.sub, r = S.round, sc = r.scene;
    var A = P.A, B = P.B, H = P.H, O = P.O;

    /* 반지름 OA (문제에 따라 보여 준다) */
    var showRadius = sc.mode === 'chord' || sc.mode === 'distance';
    if (showRadius) {
      seg(ctx, O, A, { color: 'rgba(43,70,102,.55)', lw: 2, dash: [4, 4] });
    }
    /* 현 AB */
    seg(ctx, A, B, { color: sub.locked ? NAVY : '#40587a', lw: 3.4 });
    var abMid = midOf(A, B);

    if (sub.locked) {
      /* 수선 OH · 직각 표시 */
      seg(ctx, O, H, { color: sub.reveal || sub.solved ? GOLD_D : NAVY, lw: 2.8 });
      rightMark(ctx, H, dirDeg(H, O), dirDeg(H, A), 10, { color: GOLD_D });
      tickMark(ctx, A, H, 1, { color: sub.reveal || sub.solved ? GOLD_D : NAVY });
      tickMark(ctx, H, B, 1, { color: sub.reveal || sub.solved ? GOLD_D : NAVY });
    } else {
      /* 수선 조준 광선 */
      var pd = g.perpDir + (S.plumb || 0);
      laserRay(ctx, O.x, O.y, pd, g.R * 0.68, { color: LASER, lw: 3.4, glow: 10, alpha: 0.95 });
      if (Math.abs(S.plumb || 0) > 2) {
        var d1 = g.perpDir, d2 = pd;
        arcBetween(ctx, O, d1, d2, 22, { stroke: LASER, lw: 2.2 });
      }
    }

    /* 꼭짓점 라벨 */
    vertex(ctx, 'A', A, A.a, 20);
    vertex(ctx, 'B', B, B.a, 20);
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x, O.y - 17, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });

    /* 주어진 값 · 물음표 */
    if (showRadius) {
      var rl = add(midOf(O, A), dirDeg(O, A) - 90, 14);
      pillLabel(ctx, String(sc.r), rl.x, rl.y, { size: 12, mono: true, color: SOFT, bg: 'rgba(255,255,255,.86)' });
    }
    if (sc.mode === 'distance' && sc.chordLabel) {
      if (!sub.solved && !sub.reveal) {
        pillLabel(ctx, sc.chordLabel, abMid.x, abMid.y + 22, { size: 12.5, mono: true, color: INK, bg: 'rgba(255,255,255,.90)' });
      }
    }
    var answerOn = sub.reveal || sub.solved;
    if (sub.locked) {
      if (sc.mode === 'chord') {
        pillLabel(ctx, String(sc.d), (O.x + H.x) / 2 + 15, (O.y + H.y) / 2, { size: 12, mono: true, color: SOFT, bg: 'rgba(255,255,255,.86)' });
        var lh = midOf(A, H), rh = midOf(H, B);
        if (answerOn) {
          pillLabel(ctx, String(g.halfRatio * sc.r), lh.x, lh.y - 17, { size: 13, mono: true, color: GOLD_DD, bg: 'rgba(255,247,224,.96)', border: 'rgba(224,163,0,.4)' });
          pillLabel(ctx, String(g.halfRatio * sc.r), rh.x, rh.y - 17, { size: 13, mono: true, color: GOLD_DD, bg: 'rgba(255,247,224,.96)', border: 'rgba(224,163,0,.4)' });
          pillLabel(ctx, '현 AB = ' + Math.round(g.halfRatio * 2 * sc.r), H.x, H.y + 24, { size: 12.5, weight: 900, color: sub.solved ? GREEN_D : GOLD_DD, bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)', border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)' });
        } else {
          pillLabel(ctx, '?', lh.x, lh.y - 17, { size: 13, mono: true, color: TEAL, bg: 'rgba(255,255,255,.92)', border: 'rgba(30,155,214,.35)' });
        }
      } else if (sc.mode === 'distance') {
        var lh2 = midOf(A, H), rh2 = midOf(H, B);
        pillLabel(ctx, String(g.halfRatio * sc.r), lh2.x, lh2.y - 17, { size: 12.5, mono: true, color: SOFT, bg: 'rgba(255,255,255,.90)' });
        if (answerOn) {
          pillLabel(ctx, String(sc.chordLabel), abMid.x, abMid.y + 22, { size: 12.5, mono: true, color: GOLD_DD, bg: 'rgba(255,247,224,.96)' });
          pillLabel(ctx, String(sc.d), (O.x + H.x) / 2 + 15, (O.y + H.y) / 2, { size: 13, mono: true, color: sub.solved ? GREEN_D : GOLD_DD, bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)', border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)' });
        } else {
          pillLabel(ctx, '?', (O.x + H.x) / 2 + 16, (O.y + H.y) / 2, { size: 13, mono: true, color: TEAL, bg: 'rgba(255,255,255,.92)', border: 'rgba(30,155,214,.35)' });
        }
      } else if (sc.mode === 'bisect') {
        if (sub.solved || sub.reveal) {
          pillLabel(ctx, '이등분', H.x, H.y + 24, { size: 12.5, weight: 900, color: sub.solved ? GREEN_D : GOLD_DD, bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)', border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)' });
          if (sub.reveal) {
            pillLabel(ctx, '=', H.x, H.y - 18, { size: 14, weight: 900, color: GOLD_DD });
          }
        }
      }
    }
  }

  function sceneTangentNail(ctx, g, S) {
    var P = g.pts, sub = S.sub;
    var A = P.A, O = P.O;
    /* 접선 */
    seg(ctx, { x: A.x, y: g.tanTop }, { x: A.x, y: g.tanBot }, { color: '#8a6100', lw: 3.0 });
    /* 반지름 OA */
    seg(ctx, O, A, { color: NAVY, lw: 2.8 });
    dot(ctx, P.T, { color: '#8a6100', r: 3.4 });

    /* 리플렉터 광선 — A에서 접선 방향(위)을 기준으로 돈다 */
    var h = hingeOf(g);
    var ang = sub.solved ? 90 : (S.ang || 0);
    var rayDir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, A, h.baseDir, rayDir, g.R * 0.44, { stroke: LASER, lw: 2.6, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, A.x, A.y, rayDir, g.R * 0.95, { color: LASER, lw: 3.6 });
    } else {
      arcBetween(ctx, A, h.baseDir, h.targetDir, g.R * 0.44, { stroke: GOLD_D, lw: 3.0, fill: 'rgba(255,197,61,.22)', glow: 10 });
      laserRay(ctx, A.x, A.y, h.targetDir, g.R * 0.95, { color: GOLD_D, lw: 3.6, glow: 12 });
      rightMark(ctx, A, h.baseDir, h.targetDir, 13, { color: GOLD_D, lw: 2.6 });
    }
    if (sub.reveal && !sub.solved) {
      arcBetween(ctx, A, h.baseDir, h.targetDir, g.R * 0.44, { stroke: GOLD_D, lw: 2.6, dash: [5, 4], alpha: 0.95 });
    }

    vertex(ctx, 'A', A, 0, 19);
    vertex(ctx, 'T', P.T, 82, 16, { color: '#8a6100', size: 12 });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x - 15, O.y + 15, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });

    if (sub.solved || sub.reveal) {
      var mid = midDir(h.baseDir, h.targetDir);
      var lp = add(A, mid, g.R * 0.44 + 28);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + '90°', lp.x, lp.y, {
        size: 13, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }
  }

  function sceneTwoTangents(ctx, g, S) {
    var P = g.pts, sub = S.sub;
    var A = P.A, B = P.B, O = P.O, Pp = P.P;
    /* 접선 PA, PB */
    seg(ctx, Pp, A, { color: NAVY, lw: 3.0 });
    seg(ctx, Pp, B, { color: NAVY, lw: 3.0 });
    /* 반지름 OA, OB */
    seg(ctx, O, A, { color: sub.locked ? GOLD_D : 'rgba(43,70,102,.5)', lw: sub.locked ? 2.6 : 2, dash: sub.locked ? null : [4, 4] });
    seg(ctx, O, B, { color: sub.locked ? GOLD_D : 'rgba(43,70,102,.5)', lw: sub.locked ? 2.6 : 2, dash: sub.locked ? null : [4, 4] });

    if (sub.locked) {
      rightMark(ctx, A, dirDeg(A, O), dirDeg(A, Pp), 10, { color: GOLD_D });
      rightMark(ctx, B, dirDeg(B, O), dirDeg(B, Pp), 10, { color: GOLD_D });
      /* 합동 삼각형 강조 */
      ctx.save();
      ctx.globalAlpha = 0.10;
      ctx.beginPath(); ctx.moveTo(Pp.x, Pp.y); ctx.lineTo(A.x, A.y); ctx.lineTo(O.x, O.y); ctx.closePath();
      ctx.fillStyle = GREEN; ctx.fill();
      ctx.beginPath(); ctx.moveTo(Pp.x, Pp.y); ctx.lineTo(B.x, B.y); ctx.lineTo(O.x, O.y); ctx.closePath();
      ctx.fillStyle = SKY; ctx.fill();
      ctx.restore();
    }

    /* 못 트레이 */
    var tray = { x: g.area.x + 6, y: g.area.y + g.area.h - 44, w: 46, h: 38 };
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    rr(ctx, tray.x, tray.y, tray.w, tray.h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(224,163,0,.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.stroke();
    ctx.restore();
    if (!sub.locked) {
      /* 접점 B에 못 자리 표시 */
      ctx.save();
      var pulse = 1 + Math.sin(S.t * 4) * 0.12;
      ctx.beginPath(); ctx.arc(B.x, B.y, 13 * pulse, 0, PI * 2);
      ctx.strokeStyle = 'rgba(224,163,0,.75)'; ctx.lineWidth = 2.2; ctx.setLineDash([3, 3]); ctx.stroke();
      ctx.restore();
      if (S.nail && S.nail.drag) {
        nailIcon(ctx, S.nail.x, S.nail.y, 15, {});
      } else {
        nailIcon(ctx, tray.x + tray.w / 2, tray.y + tray.h / 2 - 2, 15, {});
      }
    } else {
      nailIcon(ctx, B.x, B.y, 15, {});
    }

    vertex(ctx, 'A', A, g.alpha, 19);
    vertex(ctx, 'B', B, -g.alpha, 19);
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x - 15, O.y + 15, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
    dot(ctx, Pp, { color: '#8a6100' });
    pillLabel(ctx, 'P', Pp.x + 15, Pp.y, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(224,163,0,.4)' });

    /* 길이 라벨 */
    var pa = g.scene.paLabel || '6';
    var mpa = midOf(Pp, A);
    var opa = add(mpa, dirDeg(O, mpa), 16);
    pillLabel(ctx, 'PA = ' + pa, opa.x, opa.y, { size: 12, weight: 900, mono: true, color: '#6b5320', bg: 'rgba(255,250,235,.95)', border: 'rgba(224,163,0,.35)' });
    var mpb = midOf(Pp, B);
    var opb = add(mpb, dirDeg(O, mpb), 16);
    if (sub.reveal || sub.solved) {
      pillLabel(ctx, 'PB = ' + pa, opb.x, opb.y, {
        size: 12.5, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    } else if (sub.locked) {
      pillLabel(ctx, 'PB = ?', opb.x, opb.y, { size: 12, weight: 900, mono: true, color: TEAL, bg: 'rgba(255,255,255,.94)', border: 'rgba(30,155,214,.35)' });
    }
  }

  function sceneHalf(ctx, g, S) {
    var P = g.pts, sub = S.sub, O = P.O, A = P.A, B = P.B, C = P.C;
    var h = hingeOf(g);
    /* 중심각 광선 OA, OB */
    seg(ctx, O, A, { color: GOLD_D, lw: 3.0, glow: 6, glowColor: GOLD });
    seg(ctx, O, B, { color: GOLD_D, lw: 3.0, glow: 6, glowColor: GOLD });
    var dA = dirDeg(O, A), dB = dirDeg(O, B);
    arcBetween(ctx, O, dB, dA, g.R * 0.34, { stroke: GOLD_D, lw: 2.8, fill: 'rgba(255,197,61,.18)' });
    /* 현 CA, CB */
    seg(ctx, C, A, { color: NAVY, lw: 2.8 });
    seg(ctx, C, B, { color: NAVY, lw: 2.8 });

    /* 리플렉터 광선 */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, C, h.baseDir, rdir, 26, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, C.x, C.y, rdir, h.len, { color: LASER, lw: 3.6 });
    }
    if (sub.reveal || sub.solved) {
      var col = sub.solved ? GOLD_D : GOLD_D;
      arcBetween(ctx, C, h.baseDir, h.targetDir, 28, {
        stroke: col, lw: 2.8, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, C.x, C.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.4, glow: 12 });
      var lp = add(C, midDir(h.baseDir, h.targetDir), 48);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 13, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }
    /* 주어진 중심각 라벨은 광선 위에 얹혀 읽히도록 마지막에 그린다 */
    var gc = midDir(dB, dA);
    var gpos = add(O, gc, g.R * 0.56);
    pillLabel(ctx, fmtT(g.central), gpos.x, gpos.y, { size: 13, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    vertex(ctx, 'A', A, A.a, 19, { labelColor: GOLD_DD });
    vertex(ctx, 'B', B, B.a, 19, { labelColor: GOLD_DD });
    vertex(ctx, 'C', C, 270, 19, { labelColor: TEAL });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x - 15, O.y + 15, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
  }

  function sceneDouble(ctx, g, S) {
    var P = g.pts, sub = S.sub, O = P.O, A = P.A, B = P.B, C = P.C;
    var h = hingeOf(g);
    /* 현 CA, CB */
    seg(ctx, C, A, { color: NAVY, lw: 2.8 });
    seg(ctx, C, B, { color: NAVY, lw: 2.8 });
    /* 중심각 가이드 광선 */
    seg(ctx, O, A, { color: 'rgba(196,141,0,.5)', lw: 2, dash: [4, 4] });
    seg(ctx, O, B, { color: 'rgba(196,141,0,.5)', lw: 2, dash: [4, 4] });

    var dBtoA = dirDeg(O, B), dA = dirDeg(O, A);
    /* 주어진 원주각 35° */
    var cB = dirDeg(C, B), cA = dirDeg(C, A);
    arcBetween(ctx, C, cB, cA, 28, { stroke: GOLD_D, lw: 2.6, fill: 'rgba(255,197,61,.18)' });
    var gp = add(C, midDir(cB, cA), 48);
    pillLabel(ctx, fmtT(g.inscribed), gp.x, gp.y, { size: 13, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    /* 리플렉터(중심 O) */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, O, h.baseDir, rdir, g.R * 0.32, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, O.x, O.y, rdir, h.len, { color: LASER, lw: 3.6 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, O, h.baseDir, h.targetDir, g.R * 0.34, {
        stroke: GOLD_D, lw: 2.8, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, O.x, O.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.4, glow: 12 });
      var lp = add(O, midDir(h.baseDir, h.targetDir), g.R * 0.56);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 13, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, A.a, 19);
    vertex(ctx, 'B', B, B.a, 19);
    vertex(ctx, 'C', C, 270, 19, { labelColor: TEAL });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x - 15, O.y + 15, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
  }

  function sceneSameArc(ctx, g, S) {
    var P = g.pts, sub = S.sub, O = P.O, A = P.A, B = P.B, C = P.C, D = P.D;
    var h = hingeOf(g);
    seg(ctx, C, A, { color: NAVY, lw: 2.4 });
    seg(ctx, C, B, { color: NAVY, lw: 2.4 });
    seg(ctx, D, A, { color: NAVY, lw: 2.4 });
    seg(ctx, D, B, { color: NAVY, lw: 2.4 });

    /* C의 원주각 (주어진 값) */
    var cB = dirDeg(C, B), cA = dirDeg(C, A);
    arcBetween(ctx, C, cB, cA, 25, { stroke: GOLD_D, lw: 2.4, fill: 'rgba(255,197,61,.18)' });
    var gp = add(C, midDir(cB, cA), 43);
    pillLabel(ctx, fmtT(g.ins), gp.x, gp.y, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    /* D의 리플렉터 */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, D, h.baseDir, rdir, 25, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, D.x, D.y, rdir, h.len, { color: LASER, lw: 3.4 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, D, h.baseDir, h.targetDir, 25, {
        stroke: GOLD_D, lw: 2.6, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, D.x, D.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.2, glow: 12 });
      var lp = add(D, midDir(h.baseDir, h.targetDir), 44);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 12.5, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, A.a, 19);
    vertex(ctx, 'B', B, B.a, 19);
    vertex(ctx, 'C', C, 230, 19, { labelColor: TEAL });
    vertex(ctx, 'D', D, 310, 19, { labelColor: TEAL });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x, O.y + 17, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
  }

  function sceneSemicircle(ctx, g, S) {
    var P = g.pts, sub = S.sub, O = P.O, A = P.A, B = P.B, C = P.C;
    var h = hingeOf(g);
    seg(ctx, A, B, { color: NAVY, lw: 3.4 });
    seg(ctx, C, A, { color: NAVY, lw: 2.8 });
    seg(ctx, C, B, { color: NAVY, lw: 2.8 });
    /* 지름 위 180° 표시 */
    arcBetween(ctx, O, 0, 180, g.R * 0.30, { stroke: 'rgba(196,141,0,.55)', lw: 2.2, dash: [4, 4] });
    pillLabel(ctx, '180°', O.x, O.y - 20, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.95)', border: 'rgba(224,163,0,.35)' });

    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, C, h.baseDir, rdir, 30, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, C.x, C.y, rdir, h.len, { color: LASER, lw: 3.6 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, C, h.baseDir, h.targetDir, 30, {
        stroke: GOLD_D, lw: 2.8, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, C.x, C.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.4, glow: 12 });
      var lp = add(C, midDir(h.baseDir, h.targetDir), 48);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 13, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, 180, 19);
    vertex(ctx, 'B', B, 0, 19);
    vertex(ctx, 'C', C, 90, 19, { labelColor: TEAL });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x, O.y + 17, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
  }

  function sceneCyclic(ctx, g, S) {
    var P = g.pts, sub = S.sub, A = P.A, B = P.B, C = P.C, D = P.D;
    var h = hingeOf(g);
    /* 내접사각형 */
    ctx.save();
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.lineTo(D.x, D.y); ctx.closePath();
    ctx.fillStyle = 'rgba(255,197,61,.07)'; ctx.fill();
    ctx.restore();
    seg(ctx, A, B, { color: NAVY, lw: 2.8 });
    seg(ctx, B, C, { color: NAVY, lw: 2.8 });
    seg(ctx, C, D, { color: NAVY, lw: 2.8 });
    seg(ctx, D, A, { color: NAVY, lw: 2.8 });

    /* ∠A = 110° (주어진 값) */
    var aB = dirDeg(A, B), aD = dirDeg(A, D);
    arcBetween(ctx, A, aB, aD, 25, { stroke: GOLD_D, lw: 2.4, fill: 'rgba(255,197,61,.18)' });
    var gp = add(A, midDir(aB, aD), 43);
    pillLabel(ctx, fmtT(g.aDeg), gp.x, gp.y, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    /* ∠C 리플렉터 */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, C, h.baseDir, rdir, 25, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, C.x, C.y, rdir, h.len, { color: LASER, lw: 3.4 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, C, h.baseDir, h.targetDir, 25, {
        stroke: GOLD_D, lw: 2.6, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, C.x, C.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.2, glow: 12 });
      var lp = add(C, midDir(h.baseDir, h.targetDir), 44);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 12.5, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, g.angs.A, 19, { labelColor: GOLD_DD });
    vertex(ctx, 'B', B, g.angs.B, 19);
    vertex(ctx, 'C', C, g.angs.C, 19, { labelColor: TEAL });
    vertex(ctx, 'D', D, g.angs.D, 19);
  }

  function sceneThales(ctx, g, S) {
    var P = g.pts, sub = S.sub, A = P.A, B = P.B, C = P.C, O = P.O;
    seg(ctx, A, B, { color: NAVY, lw: 2.8 });
    seg(ctx, B, C, { color: NAVY, lw: 2.8 });
    seg(ctx, C, A, { color: NAVY, lw: 2.8 });
    /* ∠A = 90° */
    var aB = dirDeg(A, B), aC = dirDeg(A, C);
    rightMark(ctx, A, aB, aC, 12, { color: GOLD_D, lw: 2.4 });
    arcBetween(ctx, A, aB, aC, 30, { stroke: GOLD_D, lw: 2.2, fill: 'rgba(255,197,61,.14)' });
    var gp = add(A, midDir(aB, aC), 48);
    pillLabel(ctx, '90°', gp.x, gp.y, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    if (sub.solved || sub.reveal) {
      seg(ctx, B, C, {
        color: GOLD_D, lw: 4.0, glow: 10, glowColor: GOLD,
        dash: sub.solved ? null : [7, 5]
      });
      dot(ctx, O, { color: GOLD_D });
      var mp = midOf(B, C);
      var lp = add(mp, dirDeg(O, mp) - 90, 26);
      pillLabel(ctx, '지름 BC', lp.x, lp.y, {
        size: 12.5, weight: 900,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }
    vertex(ctx, 'A', A, 110, 19);
    vertex(ctx, 'B', B, 210, 19);
    vertex(ctx, 'C', C, 30, 19);
    dot(ctx, O, { color: 'rgba(43,70,102,.55)', r: 3.2 });
  }

  function sceneTangentChord(ctx, g, S) {
    var P = g.pts, sub = S.sub, A = P.A, B = P.B, C = P.C, T = P.T;
    var h = hingeOf(g);
    /* 접선 AT */
    seg(ctx, { x: g.tanL, y: g.tanY }, { x: g.tanR, y: g.tanY }, { color: '#8a6100', lw: 3.0 });
    dot(ctx, T, { color: '#8a6100', r: 3.4 });
    /* 현 AB, CA, CB */
    seg(ctx, A, B, { color: NAVY, lw: 3.0 });
    seg(ctx, C, A, { color: NAVY, lw: 2.6 });
    seg(ctx, C, B, { color: NAVY, lw: 2.6 });

    /* 접현각 50° (주어진 값) — 접선 오른쪽 방향과 현 AB */
    var tangDir = 0;
    var aToB = dirDeg(A, B);
    arcBetween(ctx, A, tangDir, aToB, 34, { stroke: GOLD_D, lw: 2.4, fill: 'rgba(255,197,61,.18)' });
    var gp = add(A, midDir(tangDir, aToB), 52);
    pillLabel(ctx, fmtT(g.given), gp.x, gp.y, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    /* ∠ACB 리플렉터 */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, C, h.baseDir, rdir, 28, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, C.x, C.y, rdir, h.len, { color: LASER, lw: 3.4 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, C, h.baseDir, h.targetDir, 28, {
        stroke: GOLD_D, lw: 2.8, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, C.x, C.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.2, glow: 12 });
      var lp = add(C, midDir(h.baseDir, h.targetDir), 46);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 12.5, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, 90, 20, { labelColor: GOLD_DD });
    vertex(ctx, 'B', B, B.a, 19);
    vertex(ctx, 'C', C, 180, 19, { labelColor: TEAL });
    pillLabel(ctx, 'T', T.x - 2, T.y - 15, { size: 12, color: '#8a6100', bg: 'rgba(255,250,235,.94)', border: 'rgba(224,163,0,.35)' });
  }

  function sceneTangentQuad(ctx, g, S) {
    var P = g.pts, sub = S.sub, O = P.O, Pp = P.P, A = P.A, B = P.B;
    var h = hingeOf(g);
    /* 두 접선 PA, PB */
    seg(ctx, Pp, A, { color: NAVY, lw: 3.0 });
    seg(ctx, Pp, B, { color: NAVY, lw: 3.0 });
    /* 반지름 OA, OB */
    seg(ctx, O, A, { color: NAVY, lw: 2.4 });
    seg(ctx, O, B, { color: NAVY, lw: 2.4 });
    /* 접점의 직각 */
    rightMark(ctx, A, dirDeg(A, O), dirDeg(A, Pp), 9, { color: GOLD_D });
    rightMark(ctx, B, dirDeg(B, O), dirDeg(B, Pp), 9, { color: GOLD_D });

    /* ∠P = 60° (주어진 값) */
    var pA = dirDeg(Pp, A), pB = dirDeg(Pp, B);
    arcBetween(ctx, Pp, pA, pB, 24, { stroke: GOLD_D, lw: 2.4, fill: 'rgba(255,197,61,.18)' });
    var gp = add(Pp, midDir(pA, pB), 40);
    pillLabel(ctx, fmtT(g.pDeg), gp.x, gp.y, { size: 12.5, weight: 900, mono: true, color: GOLD_DD, bg: 'rgba(255,248,226,.96)', border: 'rgba(224,163,0,.4)' });

    /* ∠AOB 리플렉터 */
    var ang = sub.solved ? h.target : (S.ang || 0);
    var rdir = h.baseDir + h.sweep * ang;
    if (!sub.solved) {
      arcBetween(ctx, O, h.baseDir, rdir, g.R * 0.32, { stroke: LASER, lw: 2.4, fill: 'rgba(25,182,232,.10)' });
      laserRay(ctx, O.x, O.y, rdir, h.len, { color: LASER, lw: 3.6 });
    }
    if (sub.reveal || sub.solved) {
      arcBetween(ctx, O, h.baseDir, h.targetDir, g.R * 0.34, {
        stroke: GOLD_D, lw: 2.8, fill: 'rgba(255,197,61,.20)',
        dash: sub.solved ? null : [5, 4], glow: sub.solved ? 10 : 0
      });
      if (sub.solved) laserRay(ctx, O.x, O.y, h.targetDir, h.len, { color: GOLD_D, lw: 3.4, glow: 12 });
      var lp = add(O, midDir(h.baseDir, h.targetDir), g.R * 0.62);
      pillLabel(ctx, (sub.solved ? '' : '정답 ') + fmtT(h.target), lp.x, lp.y, {
        size: 12.5, weight: 900, mono: true,
        color: sub.solved ? GREEN_D : GOLD_DD,
        bg: sub.solved ? 'rgba(236,255,249,.97)' : 'rgba(255,247,224,.97)',
        border: sub.solved ? 'rgba(47,191,160,.55)' : 'rgba(224,163,0,.45)'
      });
    }

    vertex(ctx, 'A', A, g.alphaQ, 19);
    vertex(ctx, 'B', B, -g.alphaQ, 19);
    vertex(ctx, 'P', Pp, 0, 17, { labelColor: '#8a6100' });
    dot(ctx, O, { color: NAVY });
    pillLabel(ctx, 'O', O.x - 15, O.y + 17, { size: 13, bg: 'rgba(255,255,255,.94)', border: 'rgba(43,70,102,.16)' });
  }

  /* ====================================================================== */
  /*  접힘 애니메이션 · 하단 게이지                                            */
  /* ====================================================================== */
  function drawFold(ctx, g, S) {
    if (!S.fold) return;
    var f = S.fold;
    if (f.t < 0) return;
    var k = clamp(f.t / f.dur, 0, 1);
    var e = easeOut(k);
    var h = hingeOf(g);
    if (g.kind === 'half' || (g.kind === 'semicircle')) {
      /* 중심각 광선이 절반으로 접힌다: 80°→40° (180°→90°) */
      var O = g.pts.O;
      var dB = dirDeg(O, g.pts.B);
      var from = g.kind === 'semicircle' ? 180 : g.central;
      var to = g.kind === 'semicircle' ? 90 : g.central / 2;
      var span = lerp(from, to, e);
      var dir = g.kind === 'semicircle' ? 1 : 1;
      var d2 = g.kind === 'semicircle' ? dB + dir * span : dB + dir * span;
      arcBetween(ctx, O, dB, d2, g.R * 0.50, { stroke: GOLD, lw: 5.0, glow: 14, alpha: 0.95 });
      /* 접히는 값은 하단 리플렉터 게이지가 함께 줄어들며 보여 준다 */
    } else if (g.kind === 'double') {
      var O2 = g.pts.O;
      var dB2 = dirDeg(O2, g.pts.B);
      var span2 = lerp(g.inscribed, g.inscribed * 2, e);
      arcBetween(ctx, O2, dB2, dB2 + span2, g.R * 0.44, { stroke: GOLD, lw: 5.0, glow: 14, alpha: 0.95 });
    } else if (g.kind === 'sameArc') {
      /* 같은 호를 따라 C에서 D로 빛이 미끄러진다 */
      var ang = lerp(230, 310, e);
      var p = pt(g.cx, g.cy, g.R, ang);
      ctx.save();
      ctx.beginPath(); ctx.arc(g.cx, g.cy, g.R, -rad(230), -rad(310), false);
      ctx.strokeStyle = 'rgba(255,197,61,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, PI * 2);
      ctx.fillStyle = 'rgba(255,197,61,.25)'; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.restore();
    } else if (g.kind === 'tangentChord' || g.kind === 'cyclic' || g.kind === 'tangentQuad' || g.kind === 'tangentNail') {
      /* 관계 강조: 금빛 펄스 링 */
      var hx = h.x, hy = h.y;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.beginPath(); ctx.arc(hx, hy, 14 + 46 * e, 0, PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.restore();
    }
  }

  function drawStrip(ctx, g, S, dpr) {
    var st = g.V.strip, r = S.round, sub = S.sub;
    dpr = dpr || 1;
    var sk = st.x + ',' + st.y + ',' + st.w + ',' + st.h + '|' + dpr;
    if (_cache.stripKey !== sk) {
      var scv = mkCanvas(st.w * dpr, st.h * dpr);
      var s2 = scv.getContext('2d');
      s2.setTransform(dpr, 0, 0, dpr, 0, 0);
      s2.translate(-st.x, -st.y);
      s2.save();
      s2.shadowColor = 'rgba(31,71,110,.14)'; s2.shadowBlur = 12; s2.shadowOffsetY = 4;
      s2.fillStyle = 'rgba(255,255,255,.96)';
      rr(s2, st.x, st.y, st.w, st.h, 14); s2.fill();
      s2.restore();
      s2.save();
      s2.strokeStyle = 'rgba(255,224,160,.95)'; s2.lineWidth = 1.6;
      rr(s2, st.x, st.y, st.w, st.h, 14); s2.stroke();
      s2.restore();
      _cache.strip = scv; _cache.stripKey = sk;
    }
    ctx.drawImage(_cache.strip, st.x, st.y, st.w, st.h);

    var label = '', value = '', hint = '', vcol = INK;
    if (r.type === 'reflect') {
      label = '리플렉터';
      var v = sub.solved || sub.reveal && sub.phase === 'done' ? S.target : S.ang;
      if (S.fold && sub.solved) {
        var kk = easeOut(clamp(S.fold.t / S.fold.dur, 0, 1));
        var fromV = (g.kind === 'double') ? (S.target / 2) : (g.kind === 'half' ? S.target * 2 : S.target);
        if (g.kind === 'half' || g.kind === 'double') v = lerp(fromV, S.target, kk);
      }
      v = Math.round(v * 2) / 2;
      value = (v % 1 === 0 ? String(v) : v.toFixed(1)) + '°';
      vcol = sub.solved ? GREEN_D : (sub.reveal ? GOLD_DD : TEAL);
      var folding = sub.solved && S.fold && S.fold.t < S.fold.dur;
      var fh = '';
      if (folding) {
        if (g.kind === 'half' || g.kind === 'semicircle') fh = '절반으로 접는 중! ÷2';
        else if (g.kind === 'double') fh = '두 배로 펴는 중! ×2';
        else if (g.kind === 'sameArc') fh = '같은 호로 옮기는 중!';
        else if (g.kind === 'tangentChord') fh = '접현각 = 원주각!';
        else if (g.kind === 'cyclic') fh = '마주 보는 각 = 180°';
        else if (g.kind === 'tangentQuad') fh = '90+90+P+O = 360°';
        else if (g.kind === 'tangentNail') fh = '접선 ⊥ 반지름!';
      }
      hint = (folding && fh) ? fh : (sub.solved ? '정확히 맞혔어요!' : (sub.reveal ? '정답에 맞춰 다시 쏘세요' : '끌어 돌리기 · Enter 발사'));
    } else if (r.type === 'perp') {
      label = '수선';
      if (sub.locked) { value = '수직'; vcol = sub.solved ? GREEN_D : GOLD_DD; hint = sub.solved ? '수선 완료!' : '아래 보기에서 고르세요'; }
      else {
        var dev = Math.abs(S.plumb || 0);
        value = dev < 1.2 ? '0°' : Math.round(dev) + '°';
        vcol = dev < 7 ? GREEN_D : TEAL;
        hint = '현에 수직으로 내리세요';
      }
    } else if (r.type === 'nail') {
      label = '수직 못';
      if (sub.locked) { value = '90°'; vcol = sub.solved ? GREEN_D : GOLD_DD; hint = sub.solved ? '수직 확인!' : '아래 보기에서 고르세요'; }
      else { value = '?'; vcol = TEAL; hint = '못을 접점 B로 끌어다 놓으세요'; }
    } else {
      label = '판정'; value = sub.solved ? '✓' : '?'; vcol = sub.solved ? GREEN_D : TEAL;
      hint = sub.solved ? '정답 확인!' : '아래 보기에서 고르세요';
    }

    /* 왼쪽 라벨 */
    ctx.save();
    ctx.font = font(10.5, 800); ctx.fillStyle = DIM; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(label, st.x + 14, st.y + st.h / 2 + 0.5);
    ctx.restore();
    /* 값 */
    ctx.save();
    ctx.font = mfont(18, 900); ctx.fillStyle = vcol; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(value, st.x + 68, st.y + st.h / 2 + 0.5);
    ctx.restore();
    /* 안내 — 남는 폭에 맞추어 크기 조절 */
    var hx1 = st.x + 68 + textW(ctx, value, mfont(18, 900)) + 12;
    var maxW = st.x + st.w - 12 - hx1;
    if (maxW > 40) {
      var hs = 10.8, hw = textW(ctx, hint, font(hs, 700));
      if (hw > maxW) { hs = Math.max(8.6, hs * maxW / hw); hw = textW(ctx, hint, font(hs, 700)); }
      ctx.save();
      ctx.font = font(hs, 700); ctx.fillStyle = SOFT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(hint, st.x + st.w - 13, st.y + st.h / 2 + 0.5);
      ctx.restore();
    }
  }

  /* ====================================================================== */
  /*  게임 화면 전체                                                          */
  /* ====================================================================== */
  function drawGame(ctx, view, S) {
    var w = view.w, h = view.h;
    _vw = w; _vh = h;
    labelBoxes = [];
    var dpr = view.dpr || 1;
    if (!S || !S.round) { drawBackdrop(ctx, w, h, view.tall, 0, dpr); return; }
    var g = (S.geom && S.geom.scene === S.round.scene) ? S.geom : geomOf(view, S.round.scene);
    drawBackdrop(ctx, w, h, view.tall, S.t, dpr);

    /* 캔버스 안 작은 제목 */
    ctx.save();
    ctx.font = font(9.5, 800); ctx.fillStyle = 'rgba(196,141,0,.85)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('CIRCLE LASER ATELIER', 20, 20);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(79,100,132,.75)';
    ctx.fillText((S.mode === 'campaign' ? (S.stageBadge || '') + ' ' + (S.stageLabel || '') : S.stageLabel || ''), w - 20, 20);
    ctx.restore();

    drawCircleBase(ctx, g, dpr);

    switch (g.kind) {
      case 'chord': sceneChord(ctx, g, S); break;
      case 'tangentNail': sceneTangentNail(ctx, g, S); break;
      case 'twoTangents': sceneTwoTangents(ctx, g, S); break;
      case 'half': sceneHalf(ctx, g, S); break;
      case 'double': sceneDouble(ctx, g, S); break;
      case 'sameArc': sceneSameArc(ctx, g, S); break;
      case 'semicircle': sceneSemicircle(ctx, g, S); break;
      case 'cyclic': sceneCyclic(ctx, g, S); break;
      case 'thales': sceneThales(ctx, g, S); break;
      case 'tangentChord': sceneTangentChord(ctx, g, S); break;
      case 'tangentQuad': sceneTangentQuad(ctx, g, S); break;
      default: break;
    }

    drawFold(ctx, g, S);
    drawStrip(ctx, g, S, dpr);

    /* 떠오르는 점수·파편 */
    (S.texts || []).forEach(function (x) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - x.t / 1.0);
      ctx.font = mfont(x.size || 17, 900);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      /* shadowBlur 대신 흰 테두리 글씨를 먼저 깔아 읽히게 */
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineJoin = 'round';
      ctx.strokeText(x.s, x.x, x.y);
      ctx.fillStyle = x.color || GREEN_D;
      ctx.fillText(x.s, x.x, x.y);
      ctx.restore();
    });
    (S.sparks || []).forEach(function (sp) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - sp.t / 0.7);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r || 2.6, 0, PI * 2);
      ctx.fillStyle = sp.color || GOLD; ctx.fill();
      ctx.restore();
    });

    /* 플래시 */
    if (S.flash && S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, S.flash * 0.55);
      ctx.fillStyle = S.flashColor || '#ffd166';
      rr(ctx, 6, 6, w - 12, h - 12, 20); ctx.fill();
      ctx.restore();
    }
  }

  /* ====================================================================== */
  /*  타이틀 미리보기                                                         */
  /* ====================================================================== */
  /* 타이틀 배경·원판(정적) — 한 번만 그려 두고 매 프레임 복사한다 */
  function paintTitleBg(ctx, w, h) {
    ctx.save();
    rr(ctx, 0, 0, w, h, 26); ctx.clip();
    if (!cover(ctx, IMG.wide, w, h) && !cover(ctx, IMG.tall, w, h)) {
      var bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#bfe8ff'); bg.addColorStop(1, '#fff3d6');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = 'rgba(255,251,240,.38)'; ctx.fillRect(0, 0, w, h);
    var cx = w / 2, cy = h * 0.52, R = Math.min(w * 0.29, h * 0.30);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R + 5, 0, PI * 2);
    ctx.strokeStyle = 'rgba(255,197,61,.45)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI * 2);
    var gr = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.65, '#fffaf0'); gr.addColorStop(1, '#ffefd0');
    ctx.fillStyle = gr; ctx.shadowColor = 'rgba(31,71,110,.22)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI * 2);
    ctx.strokeStyle = NAVY; ctx.lineWidth = Math.max(2.4, R * 0.035); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawTitle(ctx, w, h, t) {
    _vw = w; _vh = h;
    var dpr = 1;
    try { var m = ctx.getTransform(); if (m && m.a) dpr = m.a; } catch (e) {}
    var key = w + 'x' + h + '|' + dpr.toFixed(2) + '|' + IMG.loaded;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (_cache.titleKey !== key) {
      var tcv = mkCanvas(w * dpr, h * dpr);
      var tc2 = tcv.getContext('2d');
      tc2.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintTitleBg(tc2, w, h);
      _cache.title = tcv; _cache.titleKey = key;
    }
    ctx.drawImage(_cache.title, 0, 0, w, h);
    rr(ctx, 0, 0, w, h, 26); ctx.clip();
    var cx = w / 2, cy = h * 0.52, R = Math.min(w * 0.29, h * 0.30);

    var A = pt(cx, cy, R, 130), B = pt(cx, cy, R, 50), C = pt(cx, cy, R, 270), O = { x: cx, y: cy };
    seg(ctx, O, A, { color: GOLD_D, lw: 2.6, glow: 5, glowColor: GOLD });
    seg(ctx, O, B, { color: GOLD_D, lw: 2.6, glow: 5, glowColor: GOLD });
    seg(ctx, C, A, { color: NAVY, lw: 2.2 });
    seg(ctx, C, B, { color: NAVY, lw: 2.2 });

    /* 0.6초 주기로 80°→40° 접혔다 펴지는 미리보기 */
    var ph = (Math.sin(t * 1.15) * 0.5 + 0.5);
    var span = lerp(40, 80, ph);
    arcBetween(ctx, O, 50, 50 + span, R * 0.40, { stroke: GOLD_D, lw: 2.4, fill: 'rgba(255,197,61,.20)' });
    var angC = lerp(22, 40, ph);
    laserRay(ctx, C.x, C.y, 70 + angC, dist(C, A), { color: LASER, lw: 2.8, glow: 10 });
    arcBetween(ctx, C, 70, 70 + angC, R * 0.24, { stroke: LASER, lw: 2, fill: 'rgba(25,182,232,.10)' });

    dot(ctx, A, { r: 3.4 }); dot(ctx, B, { r: 3.4 }); dot(ctx, C, { r: 3.4 }); dot(ctx, O, { r: 3.0 });
    ctx.save();
    ctx.font = font(Math.max(9.5, R * 0.11), 900);
    ctx.fillStyle = GOLD_DD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(span) + '°', cx, cy - R * 0.52);
    ctx.fillStyle = GREEN_D;
    ctx.fillText(Math.round(angC) + '°', cx, cy + R * 0.50);
    ctx.restore();

    /* 반짝임 */
    for (var i = 0; i < 6; i++) {
      var sx = cx + Math.cos(t * 0.7 + i * 1.7) * R * (1.15 + 0.1 * Math.sin(t + i));
      var sy = cy + Math.sin(t * 0.9 + i * 2.1) * R * 1.12;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
      ctx.fillStyle = '#ffe081';
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  global.ArtCircle = {
    load: load,
    geomOf: geomOf,
    hingeAt: hingeAt,
    drawGame: drawGame,
    drawTitle: drawTitle,
    labels: function () { return labelBoxes; }
  };
})(window);
