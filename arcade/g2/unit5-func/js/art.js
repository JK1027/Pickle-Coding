/* ==========================================================================
   arcade/g2/unit5-func/js/art.js — 「기울기 레이저 조준 · 그래프 레이더」 그래픽
   · 구름 위 레이더 데크의 유리 레이더 판 · 표적 점 · 레이저 직선
   · a(기울기) · b(y절편) 이중 손잡이 콘솔 · 실시간 식 표시
   · 함수 후보 카드 · 판정 카드(미니 그래프) · 레이더 파수꾼(보스)
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#b38600', SKY = '#4dabf7';
  var MINT = '#2fbfa0', MINT_D = '#1f8f78', ROSE = '#e2576f', VIOLET = '#8b7cf0';
  var BRASS = '#c9a227', CREAM = '#fffdf4';

  var IMG = { wide: null, tall: null, operator: null, boss: null, loaded: 0, total: 4 };

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['operator', 'spr/operator.webp'], ['boss', 'spr/radar-boss.webp']
    ];
    IMG.loaded = 0;
    list.forEach(function (it) {
      var im = new Image();
      im.onload = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.onerror = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.src = './assets/' + it[1];
      IMG[it[0]] = im;
    });
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function txt(ctx, s, x, y, size, color, weight, align, base) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function mtx(ctx, s, x, y, size, color, weight, align, base) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + MONO;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function measure(ctx, s, size, weight, mono) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + (mono ? MONO : SANS);
    return ctx.measureText(s).width;
  }
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 14 : blur;
    ctx.shadowOffsetY = offY === undefined ? 5 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  /* 매 프레임 같은 자리·같은 색으로 다시 만드는 그라데이션은 캔버스별로 한 번만 만들어 둔다 */
  function cachedGrad(ctx, key, make) {
    var c = ctx.__gc || (ctx.__gc = {});
    var g = c[key];
    if (!g) {
      if (Object.keys(c).length > 64) { ctx.__gc = {}; c = ctx.__gc; }
      g = c[key] = make(ctx);
    }
    return g;
  }
  function rectKey(prefix, r) {
    return prefix + '|' + Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(r.w) + ',' + Math.round(r.h);
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.width || !img.complete) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }
  function wrap(ctx, s, maxW, size, weight) {
    var words = String(s).split(' ');
    var out = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (measure(ctx, test, size, weight) > maxW && cur) { out.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) out.push(cur);
    return out;
  }
  function fit(ctx, s, maxW, size, weight) {
    var z = size;
    while (z > 8 && measure(ctx, s, z, weight) > maxW) z -= 0.5;
    return z;
  }

  /* -------------------------------------------------------------- backdrop */
  function paintBackdrop(ctx, w, h, tall, opts) {
    opts = opts || {};
    var img = tall ? IMG.tall : IMG.wide;
    if (!cover(ctx, img, w, h)) {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    var veil = cachedGrad(ctx, 'veil|' + Math.round(h), function (c2) {
      var v = c2.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, 'rgba(255,255,255,.42)');
      v.addColorStop(0.42, 'rgba(255,255,255,.18)');
      v.addColorStop(1, 'rgba(255,250,235,.32)');
      return v;
    });
    ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
    if (opts.dim) { ctx.fillStyle = 'rgba(24,42,66,.28)'; ctx.fillRect(0, 0, w, h); }
  }
  /* 금빛 부유 입자 */
  function drawParticles(ctx, w, h, tall, t) {
    var n = tall ? 12 : 18;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      var ph = (t * 0.30 + i * 0.41) % 1;
      py = (py + Math.sin(t * 0.4 + i) * 8 - ph * 12 + h) % h;
      var a = 0.07 + 0.13 * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,232,160,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.3 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawBackdrop(ctx, w, h, tall, t, opts) {
    paintBackdrop(ctx, w, h, tall, opts);
    drawParticles(ctx, w, h, tall, t);
  }

  /* --------------------------------------------------- 정적 레이어 캐시 (배경·판)
     매 프레임 다시 칠하던 큰 면(배경 사진+베일, 게임 판)을 기기 픽셀 그대로 한 장에 구워 두고
     1:1로 복사한다 — 소프트웨어 래스터에서도 430×932(dpr 2) 60fps를 지키기 위함.
     판은 흔들림 translate 안에서 복사하므로 배경과 따로 둔다. */
  var LAYER = { bg: null, bgKey: '', board: null, boardKey: '', boardPad: null };
  function newLayer(cw, ch) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(cw)); c.height = Math.max(1, Math.round(ch));
    return c;
  }
  function dprOf(ctx) {
    try { var m = ctx.getTransform(); if (m && m.a > 0) return m.a; } catch (e) {}
    return 1;
  }
  function drawBackdropCached(ctx, w, h, tall, t) {
    var img = tall ? IMG.tall : IMG.wide;
    if (!img || !img.complete || !img.width) { drawBackdrop(ctx, w, h, tall, t, {}); return; }
    var dpr = dprOf(ctx), cw = ctx.canvas.width, ch = ctx.canvas.height;
    var key = [cw, ch, Math.round(w), Math.round(h), tall ? 1 : 0, dpr].join('|');
    if (LAYER.bgKey !== key || !LAYER.bg) {
      var c = newLayer(cw, ch), x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBackdrop(x, w, h, tall, {});
      LAYER.bg = c; LAYER.bgKey = key;
    }
    ctx.drawImage(LAYER.bg, 0, 0, cw, ch, 0, 0, w, h);
    drawParticles(ctx, w, h, tall, t);
  }
  function drawBoardCached(ctx, b) {
    var dpr = dprOf(ctx);
    /* [R9] 판 아래 부드러운 그림자 두 장은 판 밖으로 10px까지 내려간다 — 캐시 높이를
       +14 기기 픽셀(고정)로 두면 dpr=2에서 7px밖에 안 돼 그림자 밑두리가 잘렸다.
       그림자 두께를 dpr로 곱해(14 CSS px) 잡는다 */
    var bw = Math.ceil(b.w * dpr) + 4, bh = Math.ceil((b.h + 14) * dpr) + 2;
    var key = [bw, bh, Math.round(b.x * dpr), Math.round(b.y * dpr), Math.round(b.w * dpr), Math.round(b.h * dpr), dpr].join('|');
    if (LAYER.boardKey !== key || !LAYER.board) {
      var c = newLayer(bw, bh), x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.translate(2 / dpr - b.x, -b.y);
      paintBoard(x, b);
      LAYER.board = c; LAYER.boardKey = key;
    }
    ctx.drawImage(LAYER.board, 0, 0, bw, bh, b.x - 2 / dpr, b.y, bw / dpr, bh / dpr);
  }

  /* ------------------------------------------------------------------ board */
  function paintBoard(ctx, b) {
    ctx.save();
    var g = cachedGrad(ctx, rectKey('board', b), function (c2) {
      var g1 = c2.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g1.addColorStop(0, 'rgba(255,255,255,.90)');
      g1.addColorStop(0.55, 'rgba(255,255,255,.80)');
      g1.addColorStop(1, 'rgba(255,252,244,.84)');
      return g1;
    });
    /* 큰 사각형에 흐린 그림자(shadowBlur)를 쒸우는 대신 겹치지 않는 얇은 판 두 장으로 부드러운 그림자를 만든다 */
    var rd = Math.min(24, b.w * 0.042);
    ctx.fillStyle = 'rgba(31,71,110,.05)';
    rr(ctx, b.x, b.y + 10, b.w, b.h, rd); ctx.fill();
    ctx.fillStyle = 'rgba(31,71,110,.07)';
    rr(ctx, b.x, b.y + 5, b.w, b.h, rd); ctx.fill();
    ctx.fillStyle = g;
    rr(ctx, b.x, b.y, b.w, b.h, rd);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(210,224,238,.7)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  function drawBoard(ctx, b) { paintBoard(ctx, b); }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(8, Math.min(11.5, b.w * 0.022));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.0, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.0, fs, '#b6c4d4', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind, st) {
    var pad = clamp(b.w * 0.030, 7, 16);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 11;
    inner.y += headH; inner.h -= headH;

    /* 피드백 카드 자리 — 피드백 카드는 캔버스 맨 아래에 겹쳐 뜨므로 그 높이를 비워 둔다 */
    var feedH = clamp(b.h * 0.125, 46, 80);
    inner.h -= feedH;

    var gap = clamp(inner.h * 0.018, 4, 9);
    var pickish = (kind === 'pick' || kind === 'multi');
    var pH = clamp(inner.h * (pickish ? 0.14 : 0.115), pickish ? 42 : 34, pickish ? 62 : 58);
    var problem = { x: inner.x, y: inner.y, w: inner.w, h: pH };
    var rest = { x: inner.x, y: inner.y + pH + gap, w: inner.w, h: inner.h - pH - gap };

    var out = { inner: inner, problem: problem, rest: rest, kind: kind, gap: gap };

    if (kind === 'aim') {
      out.plates = null; out.hint = null;
      if (rest.w > 540 && rest.w / rest.h > 1.12) {
        /* PC 와이드 — 레이더 옆에 손잡이 콘솔을 세운다 */
        var conW = clamp(rest.w * 0.30, 224, 320);
        out.radar = { x: rest.x, y: rest.y, w: rest.w - conW - gap, h: rest.h };
        out.console = { x: rest.x + rest.w - conW, y: rest.y, w: conW, h: rest.h };
        out.sideConsole = true;
        return out;
      }
      var conH = clamp(Math.min(rest.h * 0.36, Math.max(108, rest.w * 0.55)), 92, 182);
      var radarH = Math.max(120, rest.h - conH - gap);
      out.radar = { x: rest.x, y: rest.y, w: rest.w, h: radarH };
      out.console = { x: rest.x, y: rest.y + radarH + gap, w: rest.w, h: conH };
      out.sideConsole = false;
      return out;
    }

    if (kind === 'tap') {
      var hintH = 14;
      var rh2 = Math.max(120, rest.h - hintH - 2);
      var rw2 = Math.min(rest.w, rh2 * 1.12);
      var rx2 = rest.x + (rest.w - rw2) / 2;
      out.radar = { x: rx2, y: rest.y, w: rw2, h: rh2 };
      out.hint = { x: rx2, y: rest.y + rest.h - hintH, w: rw2, h: hintH };
      out.console = null; out.plates = null;
      return out;
    }

    /* pick — 두 장 세로 / multi — 네 장 2×2 */
    out.radar = null; out.console = null;
    var n = kind === 'multi' ? 4 : 2;
    /* 글자만 있는 판정 카드(pick) — PC 와이드에서는 두 장을 나란히, 높이는 내용에 맞게 줄인다 */
    var textOnly = kind === 'pick' && st && st.opts && !st.opts.some(function (o) { return o.line || o.plot; });
    var cols = kind === 'multi' ? 2 : (textOnly && rest.w >= 660 ? 2 : 1);
    var rows = n / cols;
    var g2 = Math.max(5, gap);
    var cw = (rest.w - g2 * (cols - 1)) / cols;
    var chh = Math.min((rest.h - g2 * (rows - 1)) / rows, clamp(rest.h * 0.42, 108, 200));
    if (textOnly) chh = Math.min(chh, cols === 2 ? 150 : (rest.w < 560 ? 116 : 148));
    var blockH = chh * rows + g2 * (rows - 1);
    var top0 = rest.y + Math.max(0, (rest.h - blockH) / 2);
    out.plates = [];
    for (var i = 0; i < n; i++) {
      var cx = i % cols, cy = Math.floor(i / cols);
      out.plates.push({
        x: rest.x + cx * (cw + g2), y: top0 + cy * (chh + g2),
        w: cw, h: chh, idx: i
      });
    }
    out.hint = null;
    return out;
  }

  /* --------------------------------------------------------- problem card */
  function drawProblemCard(ctx, r, label, opts) {
    opts = opts || {};
    var prd = Math.min(15, r.h * 0.30);
    ctx.save();
    ctx.fillStyle = 'rgba(31,71,110,.05)';
    rr(ctx, r.x, r.y + 4, r.w, r.h, prd); ctx.fill();
    ctx.fillStyle = opts.fill || 'rgba(255,253,247,.96)';
    rr(ctx, r.x, r.y, r.w, r.h, prd);
    ctx.fill();
    ctx.strokeStyle = opts.stroke || '#ffe0a8';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(255,197,61,.9)';
    rr(ctx, r.x + 5, r.y + r.h * 0.20, 3.5, r.h * 0.60, 2);
    ctx.fill();
    ctx.restore();
    mtx(ctx, opts.tag || 'GRAPH RADAR', r.x + r.w - 8, r.y + Math.max(9, r.h * 0.17), Math.max(7, Math.min(9, r.h * 0.11)), '#c9d4e0', 700, 'right');
    var fs = Math.min(r.h * 0.36, r.w * 0.068, 16);
    while (fs > 9 && measure(ctx, label, fs, 900) > r.w - 26) fs -= 0.5;
    txt(ctx, label, r.x + r.w / 2, r.y + r.h * 0.62, fs, INK, 900, 'center');
  }

  /* ================================================================ RADAR */
  function radarGeom(r, o) {
    var padL = Math.max(16, r.w * 0.045), padR = 7, padT = 6, padB = Math.max(13, r.h * 0.055);
    var gw = Math.max(40, r.w - padL - padR), gh = Math.max(40, r.h - padT - padB);
    var gx = (o.gx || [-1, 6]).slice(), gy = (o.gy || [-5, 6]).slice();
    var sx = gx[1] - gx[0], sy = gy[1] - gy[0];
    if (sx <= 0) sx = 1;
    if (sy <= 0) sy = 1;
    var cell = Math.min(gw / sx, gh / sy);
    var nx = Math.min(gw / cell, sx * 1.45), ny = Math.min(gh / cell, sy * 1.35);
    if (nx > sx + 0.02) { var ex = nx - sx; gx[0] -= ex * 0.5; gx[1] += ex * 0.5; }
    if (ny > sy + 0.02) { var ey = ny - sy; gy[0] -= ey * 0.5; gy[1] += ey * 0.5; }
    var spanX = gx[1] - gx[0], spanY = gy[1] - gy[0];
    var ox = r.x + padL + Math.max(0, (gw - spanX * cell) / 2);
    var oy = r.y + padT + Math.max(0, (gh - spanY * cell) / 2);
    function px(x) { return ox + (x - gx[0]) * cell; }
    function py(y) { return oy + (gy[1] - y) * cell; }
    /* plot 은 레이더 판 안쪽(클리핑·축선 범위)이고, ox/oy 는 가운데 정렬된
       모눈의 원점이다. 예전에는 plot.x = ox 로 두어 모눈이 가운데로 밀린
       만큼 plot 이 판 오른쪽 밖으로 넘쳐 — 축선·눈금·x 라벨이 레이더
       테두리 밖(모바일 풀블리드에서는 화면 끝)까지 그려졌다. */
    return {
      px: px, py: py, cell: cell, gx: gx, gy: gy, ox: ox, oy: oy,
      plot: { x: r.x + padL, y: r.y + padT, w: gw, h: gh }
    };
  }
  function clipPlot(ctx, g, extra) {
    var e = extra || 1;
    ctx.beginPath();
    ctx.rect(g.plot.x - e, g.plot.y - e, g.plot.w + e * 2, g.plot.h + e * 2);
    ctx.clip();
  }

  function drawRadar(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var g = radarGeom(r, o);

    /* 유리 레이더 판 */
    ctx.save();
    var gd = cachedGrad(ctx, rectKey('radar', r), function (c2) {
      var g1 = c2.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      g1.addColorStop(0, 'rgba(250,254,255,.99)');
      g1.addColorStop(0.55, 'rgba(240,251,255,.97)');
      g1.addColorStop(1, 'rgba(255,252,244,.99)');
      return g1;
    });
    var rdr = Math.min(20, r.w * 0.05);
    ctx.fillStyle = 'rgba(31,71,110,.05)';
    rr(ctx, r.x, r.y + 6, r.w, r.h, rdr); ctx.fill();
    ctx.fillStyle = 'rgba(31,71,110,.07)';
    rr(ctx, r.x, r.y + 3, r.w, r.h, rdr); ctx.fill();
    ctx.fillStyle = gd;
    rr(ctx, r.x, r.y, r.w, r.h, rdr);
    ctx.fill();
    ctx.strokeStyle = o.glow ? 'rgba(255,197,61,.95)' : 'rgba(255,214,120,.8)';
    ctx.lineWidth = o.glow ? 2.6 : 1.8;
    ctx.stroke();
    /* 유리 반사 */
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(20, r.w * 0.05));
    ctx.clip();
    var sh = cachedGrad(ctx, rectKey('shine', r), function (c2) {
      var g1 = c2.createLinearGradient(r.x, r.y, r.x + r.w * 0.5, r.y + r.h * 0.6);
      g1.addColorStop(0, 'rgba(255,255,255,.55)');
      g1.addColorStop(1, 'rgba(255,255,255,0)');
      return g1;
    });
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x + r.w * 0.55, r.y);
    ctx.lineTo(r.x + r.w * 0.18, r.y + r.h);
    ctx.lineTo(r.x, r.y + r.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();

    /* 모눈 */
    ctx.save();
    clipPlot(ctx, g, 0);
    ctx.strokeStyle = 'rgba(48,120,170,.17)';
    ctx.lineWidth = 1;
    for (var ix = Math.ceil(g.gx[0]); ix <= Math.floor(g.gx[1]); ix++) {
      ctx.beginPath(); ctx.moveTo(g.px(ix), g.plot.y); ctx.lineTo(g.px(ix), g.plot.y + g.plot.h); ctx.stroke();
    }
    for (var iy = Math.ceil(g.gy[0]); iy <= Math.floor(g.gy[1]); iy++) {
      ctx.beginPath(); ctx.moveTo(g.plot.x, g.py(iy)); ctx.lineTo(g.plot.x + g.plot.w, g.py(iy)); ctx.stroke();
    }
    ctx.restore();

    /* 축 */
    var hasX = g.gy[0] <= 0 && g.gy[1] >= 0;
    var hasY = g.gx[0] <= 0 && g.gx[1] >= 0;
    ctx.save();
    clipPlot(ctx, g, 2);
    ctx.strokeStyle = 'rgba(70,105,140,.72)';
    ctx.lineWidth = 1.7;
    if (hasX) { ctx.beginPath(); ctx.moveTo(g.plot.x, g.py(0)); ctx.lineTo(g.plot.x + g.plot.w, g.py(0)); ctx.stroke(); }
    if (hasY) { ctx.beginPath(); ctx.moveTo(g.px(0), g.plot.y); ctx.lineTo(g.px(0), g.plot.y + g.plot.h); ctx.stroke(); }
    ctx.restore();

    /* 눈금 숫자 */
    var fs = Math.max(6.5, Math.min(10.5, g.cell * 0.40));
    /* [R9] x축·y축 칸 수를 따로 보고 홀수 눈금을 건너뛴다 — 전에는 x축 너비만 보고 판단해
       x는 넓고 y는 좁은 레이더에서도 y축 홀수 눈금이 빠졌다 */
    var dense = (g.gx[1] - g.gx[0]) > 9;
    var denseY = (g.gy[1] - g.gy[0]) > 9;
    for (var vx = Math.ceil(g.gx[0]); vx <= Math.floor(g.gx[1]); vx++) {
      if (vx === 0) continue;
      if (dense && vx % 2 !== 0) continue;
      var tx = g.px(vx);
      if (tx < g.plot.x + fs * 0.8 || tx > g.plot.x + g.plot.w - fs * 0.8) continue;
      mtx(ctx, String(vx), tx, (hasX ? g.py(0) : g.plot.y + g.plot.h) + fs + 2, fs, 'rgba(90,115,145,.85)', 700, 'center');
    }
    for (var vy = Math.ceil(g.gy[0]); vy <= Math.floor(g.gy[1]); vy++) {
      if (vy === 0) continue;
      if (denseY && vy % 2 !== 0) continue;
      var ty = g.py(vy);
      if (ty < g.plot.y + fs * 0.7 || ty > g.plot.y + g.plot.h - fs * 0.2) continue;
      mtx(ctx, String(vy), (hasY ? g.px(0) : g.plot.x) - 4, ty + 1, fs, 'rgba(90,115,145,.85)', 700, 'right', 'middle');
    }
    if (hasX && hasY) mtx(ctx, 'O', g.px(0) - 4, g.py(0) + fs + 2, fs, 'rgba(90,115,145,.9)', 800, 'right');
    mtx(ctx, 'x', g.plot.x + g.plot.w - 2, (hasX ? g.py(0) : g.plot.y + g.plot.h) - 4, fs + 1, 'rgba(70,105,140,.9)', 900, 'right');
    mtx(ctx, 'y', (hasY ? g.px(0) : g.plot.x) + 4, g.plot.y + fs, fs + 1, 'rgba(70,105,140,.9)', 900, 'left');

    /* x = k 세로 안내선 */
    if (o.vguide !== undefined && o.vguide !== null) {
      ctx.save();
      clipPlot(ctx, g, 1);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(120,90,200,.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.px(o.vguide), g.plot.y);
      ctx.lineTo(g.px(o.vguide), g.plot.y + g.plot.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      var vgy = (hasX ? g.py(0) : g.plot.y + g.plot.h) + fs * 2 + 4;
      mtx(ctx, 'x=' + o.vguide, g.px(o.vguide), clamp(vgy, r.y + 8, r.y + r.h - 4), fs, 'rgba(120,90,200,.9)', 800, 'center');
    }

    /* 참조(고스트) 직선 */
    if (o.ghost) {
      ctx.save();
      clipPlot(ctx, g, 1);
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = 'rgba(120,140,165,.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.px(g.gx[0]), g.py(o.ghost.a * g.gx[0] + o.ghost.b));
      ctx.lineTo(g.px(g.gx[1]), g.py(o.ghost.a * g.gx[1] + o.ghost.b));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* 후보 점 (tapdot) */
    if (o.dots) {
      o.dots.forEach(function (d, i) {
        var cx = g.px(d.x), cy = g.py(d.y);
        var sel = o.dotSel === i;
        var on = o.dotState && o.dotState[i];
        ctx.save();
        if (on === true) {
          var rg = ctx.createRadialGradient(cx, cy, 1, cx, cy, g.cell * 0.9);
          rg.addColorStop(0, 'rgba(255,197,61,.8)');
          rg.addColorStop(1, 'rgba(255,197,61,0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = on === false ? '#e2576f' : '#2f6fd8';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (sel) {
          ctx.strokeStyle = 'rgba(30,111,208,.95)';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(cx, cy, Math.max(11, g.cell * 0.34), 0, Math.PI * 2); ctx.stroke();
        }
        /* 후보 점 이름과 좌표 — A(1, 3) 처럼 한 덩어리로 읽히게 */
        var dl = (i === 0 ? 'A' : 'B') + ' (' + d.x + ', ' + d.y + ')';
        var dfs = Math.max(8, Math.min(11.5, g.cell * 0.30));
        var dlw = measure(ctx, dl, dfs, 800, true) + 10;
        var dlx = clamp(cx - dlw / 2, r.x + 2, r.x + r.w - dlw - 2);
        var dly = clamp(cy - dfs - 15, r.y + 2, r.y + r.h - 16);
        ctx.fillStyle = sel ? 'rgba(232,244,255,.98)' : 'rgba(255,255,255,.95)';
        ctx.strokeStyle = sel ? 'rgba(30,111,208,.9)' : 'rgba(170,190,215,.95)';
        ctx.lineWidth = 1.2;
        rr(ctx, dlx, dly, dlw, dfs + 8, 5);
        ctx.fill(); ctx.stroke();
        mtx(ctx, dl, dlx + dlw / 2, dly + (dfs + 8) / 2, dfs, sel ? '#1e6fd0' : '#3d5d86', 900, 'center', 'middle');
        ctx.restore();
      });
    }

    /* 두 직선 (cross) */
    if (o.lines) {
      o.lines.forEach(function (ln, i) {
        ctx.save();
        clipPlot(ctx, g, 1);
        ctx.strokeStyle = i === 0 ? 'rgba(30,111,208,.62)' : 'rgba(196,141,0,.7)';
        ctx.lineWidth = 2.2;
        if (i === 1) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(g.px(g.gx[0]), g.py(ln.a * g.gx[0] + ln.b));
        ctx.lineTo(g.px(g.gx[1]), g.py(ln.a * g.gx[1] + ln.b));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });
    }

    /* 표적 점 */
    if (o.targets) {
      o.targets.forEach(function (tp) {
        var cx = g.px(tp.x), cy = g.py(tp.y);
        var hot = !!tp.on;
        var hitK = tp.hit || 0;
        ctx.save();
        if (hot || hitK > 0) {
          var rad = g.cell * (0.85 + (1 - hitK) * 0.7);
          var rg2 = ctx.createRadialGradient(cx, cy, 1, cx, cy, rad);
          rg2.addColorStop(0, 'rgba(255,197,61,' + (0.55 + 0.35 * (hot ? 1 : 0)) + ')');
          rg2.addColorStop(1, 'rgba(255,197,61,0)');
          ctx.fillStyle = rg2;
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
        }
        var pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        ctx.strokeStyle = hot ? 'rgba(224,163,0,.98)' : 'rgba(226,87,111,.9)';
        ctx.lineWidth = hot ? 2.8 : 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, clamp(g.cell * 0.26, 6.5, 15) + (hot ? pulse * 1.8 : 0), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = hot ? 'rgba(255,197,61,.95)' : 'rgba(255,255,255,.9)';
        ctx.strokeStyle = hot ? '#b38600' : 'rgba(226,87,111,.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.4, g.cell * 0.09), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        /* 좌표 라벨 — 표적이 무엇을 요구하는지 */
        var lab = tp.label !== undefined ? tp.label : ('(' + tp.x + ', ' + tp.y + ')');
        var lw = measure(ctx, lab, Math.max(8, g.cell * 0.28), 800, true) + 9;
        var lx = clamp(cx - lw / 2, r.x + 3, r.x + r.w - lw - 3);
        var ly = clamp(cy - Math.max(15, g.cell * 0.46), r.y + 2, r.y + r.h - 15);
        ctx.fillStyle = hot ? 'rgba(255,250,232,.98)' : 'rgba(255,255,255,.95)';
        ctx.strokeStyle = hot ? 'rgba(224,163,0,.85)' : 'rgba(255,190,205,.95)';
        ctx.lineWidth = 1.2;
        rr(ctx, lx, ly, lw, 14, 5);
        ctx.fill(); ctx.stroke();
        mtx(ctx, lab, lx + lw / 2, ly + 7.5, Math.max(8, g.cell * 0.28), hot ? '#8a6100' : '#a3344a', 900, 'center', 'middle');
        ctx.restore();
      });
    }

    /* 레이저 직선 */
    if (o.line) {
      var a = o.line.a, b = o.line.b;
      ctx.save();
      clipPlot(ctx, g, 2);
      var x0 = g.gx[0], x1 = g.gx[1];
      var X0 = g.px(x0), Y0 = g.py(a * x0 + b), X1 = g.px(x1), Y1 = g.py(a * x1 + b);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,120,60,' + (0.16 + 0.05 * Math.sin(t * 6)) + ')';
      ctx.lineWidth = Math.max(9, g.cell * 0.30);
      ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,170,50,.55)';
      ctx.lineWidth = Math.max(4, g.cell * 0.13);
      ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.lineWidth = Math.max(1.4, g.cell * 0.045);
      ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.restore();
    }

    /* 커서 (교점 찍기) */
    if (o.cursor) {
      var cx2 = g.px(o.cursor.x), cy2 = g.py(o.cursor.y);
      ctx.save();
      if (o.cursorState === 'bad') {
        ctx.strokeStyle = 'rgba(226,87,111,.95)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx2, cy2, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx2 - 5, cy2 - 5); ctx.lineTo(cx2 + 5, cy2 + 5);
        ctx.moveTo(cx2 + 5, cy2 - 5); ctx.lineTo(cx2 - 5, cy2 + 5);
        ctx.stroke();
      } else if (o.cursorState === 'ok') {
        ctx.fillStyle = '#ffc53d';
        ctx.strokeStyle = '#b38600';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx2, cy2, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(30,111,208,.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx2, cy2, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(30,111,208,.5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx2, cy2 - 12); ctx.lineTo(cx2, cy2 + 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx2 - 12, cy2); ctx.lineTo(cx2 + 12, cy2); ctx.stroke();
      }
      var lab2 = '(' + o.cursor.x + ', ' + o.cursor.y + ')';
      var lw2 = measure(ctx, lab2, 10, 800, true) + 10;
      var lx2 = clamp(cx2 - lw2 / 2, r.x + 2, r.x + r.w - lw2 - 2);
      var ly2 = clamp(cy2 - 27, r.y + 2, r.y + r.h - 16);
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.2;
      rr(ctx, lx2, ly2, lw2, 15, 5);
      ctx.fill(); ctx.stroke();
      mtx(ctx, lab2, lx2 + lw2 / 2, ly2 + 8, 10, INK, 800, 'center', 'middle');
      ctx.restore();
    }

    /* 발사 실패 빔 — 옆으로 흘러 나간다 */
    if (o.beam && o.beam.t < 0.55) {
      var k = o.beam.t / 0.55;
      var by = g.py(o.beam.atY === undefined ? 0 : o.beam.atY);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = 'rgba(255,80,80,.85)';
      ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.moveTo(g.plot.x + g.plot.w * 0.10, by + (o.beam.dir || 1) * 4);
      ctx.lineTo(g.plot.x + g.plot.w * (0.10 + 0.95 * k), by + (o.beam.dir || 1) * g.plot.h * 0.45 * k);
      ctx.stroke();
      ctx.restore();
    }

    if (!o.hits) o.hits = [];
    o.hits.push({ id: 'radar', x: r.x, y: r.y, w: r.w, h: r.h });
    g.rect = r;
    return g;
  }

  /* ================================================================ KNOBS */
  /* 식(LIVE y = ax + b) 기둥 — 손잡이 콘솔과 타이틀 미리보기가 함께 쓴다 */
  function drawEqBox(ctx, r, o) {
    o = o || {};
    var eqH = clamp(r.h * 0.34, 22, 36);
    var eqR = Math.min(11, eqH * 0.36);
    ctx.save();
    ctx.fillStyle = 'rgba(31,71,110,.05)';
    rr(ctx, r.x, r.y + 3, r.w, eqH, eqR); ctx.fill();
    ctx.fillStyle = 'rgba(255,253,244,.97)';
    ctx.strokeStyle = o.hitAll ? 'rgba(78,203,113,.95)' : 'rgba(255,214,120,.95)';
    ctx.lineWidth = o.hitAll ? 2.2 : 1.6;
    rr(ctx, r.x, r.y, r.w, eqH, eqR);
    ctx.fill(); ctx.stroke();
    mtx(ctx, 'LIVE', r.x + 7, r.y + eqH / 2 + 0.5, Math.max(7, Math.min(9, eqH * 0.30)), '#c3cfdc', 800, 'left', 'middle');
    var eq = eqString(o.a, o.b);
    var efs = Math.min(eqH * 0.62, 22);
    efs = fit(ctx, eq, r.w - 54, efs, 900);
    mtx(ctx, eq, r.x + r.w / 2 + 8, r.y + eqH / 2 + 1, efs, o.hitAll ? '#1f8a72' : INK, 900, 'center', 'middle');
    ctx.restore();
    return eqH;
  }
  function drawKnobs(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    ctx.save();

    /* 식 표시 */
    var eqH = drawEqBox(ctx, r, o);

    /* 손잡이 두 개 */
    var ty0 = r.y + eqH + Math.max(3, r.h * 0.03);
    var trackH = r.h - eqH - Math.max(3, r.h * 0.03) - 2;
    var gap = Math.max(6, r.w * 0.02);
    var kw = Math.min(r.w - 16, Math.max(230, r.w * 0.56));
    var kx = r.x + (r.w - kw) / 2;
    var colW = (kw - gap) / 2;
    var knobs = [
      { key: 'a', label: '기울기 a', val: o.a, lock: o.aLock, range: o.aRange || [-3, 3], step: 0.5, col: 0 },
      { key: 'b', label: 'y절편 b', val: o.b, lock: o.bLock, range: o.bRange || [-5, 5], step: 1, col: 1 }
    ];
    knobs.forEach(function (k) {
      var x = kx + k.col * (colW + gap);
      var cx = x + colW / 2;
      var labH = 13;
      var badgeH = 13;
      /* [R9] 트랙 끝을 값 배지 높이만큼 올려 둔다 — 전에는 배지가 콘솔 판 밖으로 10px
         삐져나와 판 아래 여백·피드백 자리까지 덮었다 */
      var top = ty0 + labH, bot = ty0 + trackH - badgeH - 2;
      var usable = Math.max(18, bot - top - 10);
      var midY = top + 5;
      var vmin = k.range[0], vmax = k.range[1];
      var valK = clamp((k.val - vmin) / (vmax - vmin), 0, 1);

      /* 라벨 */
      txt(ctx, k.label, x + 2, ty0 + 10, Math.max(8, Math.min(10.5, colW * 0.10)), k.lock ? DIM : SOFT, 800);

      /* 트랙 */
      var trackW = Math.max(7, Math.min(11, colW * 0.10));
      var tx = cx - trackW / 2;
      ctx.save();
      ctx.fillStyle = k.lock ? 'rgba(206,220,234,.85)' : 'rgba(220,234,247,.98)';
      rr(ctx, tx, midY, trackW, usable, trackW / 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(168,190,214,.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      /* 눈금 */
      var nT = Math.round((vmax - vmin) / k.step);
      for (var i = 0; i <= nT; i++) {
        var vv = vmin + i * k.step;
        var yy = midY + usable - (i / nT) * usable;
        var isZero = Math.abs(vv) < 1e-9;
        ctx.strokeStyle = isZero ? 'rgba(120,140,165,.85)' : 'rgba(190,208,226,.95)';
        ctx.lineWidth = isZero ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(tx - (isZero ? 4 : 2), yy);
        ctx.lineTo(tx + trackW + (isZero ? 4 : 2), yy);
        ctx.stroke();
      }
      /* 채워진 부분 */
      var hy = midY + usable - valK * usable;
      var fg = cachedGrad(ctx, 'kfg|' + Math.round(cx) + ',' + Math.round(hy) + ',' + Math.round(trackW) + ',' + Math.round(midY) + ',' + Math.round(usable), function (c2) {
        var g1 = c2.createLinearGradient(cx, midY + usable, cx, midY);
        g1.addColorStop(0, 'rgba(255,197,61,.35)');
        g1.addColorStop(1, 'rgba(255,197,61,.95)');
        return g1;
      });
      ctx.fillStyle = k.lock ? 'rgba(160,180,200,.45)' : fg;
      rr(ctx, tx + 0.5, hy, trackW - 1, midY + usable - hy, (trackW - 1) / 2);
      ctx.fill();
      ctx.restore();

      /* 손잡이 */
      var hr = Math.max(8, Math.min(12, colW * 0.11));
      ctx.save();
      shadow(ctx, 'rgba(31,71,110,.25)', 8, 3);
      var hg = cachedGrad(ctx, 'khg|' + (k.lock ? 'L' : 'G') + Math.round(cx) + ',' + Math.round(hy) + ',' + Math.round(hr), function (c2) {
        var h1 = c2.createRadialGradient(cx - hr * 0.3, hy - hr * 0.4, 1, cx, hy, hr);
        if (k.lock) { h1.addColorStop(0, '#e8eef5'); h1.addColorStop(1, '#aebccd'); }
        else { h1.addColorStop(0, '#fff6d8'); h1.addColorStop(1, '#e0a300'); }
        return h1;
      });
      ctx.fillStyle = hg;
      ctx.strokeStyle = k.lock ? 'rgba(150,170,190,.9)' : '#8a6100';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      noShadow(ctx);
      if (o.dragging === k.key) {
        ctx.strokeStyle = 'rgba(255,197,61,.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, hy, hr + 4 + Math.sin(t * 8) * 1.2, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      /* 값 표시 */
      var vs = fmtVal(k.val, k.key);
      var vibW = Math.max(26, colW * 0.42);
      ctx.save();
      ctx.fillStyle = k.lock ? 'rgba(240,245,250,.98)' : 'rgba(255,252,240,.98)';
      ctx.strokeStyle = k.lock ? 'rgba(190,205,222,.95)' : 'rgba(255,214,120,.95)';
      ctx.lineWidth = 1.2;
      rr(ctx, cx - vibW / 2, bot + 2, vibW, badgeH, 5);
      ctx.fill(); ctx.stroke();
      mtx(ctx, (k.lock ? '🔒' : '') + vs, cx, bot + 2 + badgeH / 2 + 0.5, Math.max(8, Math.min(10.5, vibW * 0.32)), k.lock ? DIM : '#8a6100', 900, 'center', 'middle');
      ctx.restore();

      if (o.hits) o.hits.push({
        id: 'knob' + (k.key === 'a' ? 'A' : 'B'),
        x: x, y: top - 2, w: colW, h: usable + 8,
        range: k.range, top: midY, bot: midY + usable, lock: k.lock
      });
    });

    ctx.restore();
  }
  function eqTerm(a) {
    if (a === 0) return '0';
    if (a === 1) return 'x';
    if (a === -1) return '−x';
    if (a === 0.5) return '½x';
    if (a === -0.5) return '−½x';
    if (Math.abs(a - Math.round(a)) < 1e-9) return (a < 0 ? '−' : '') + Math.abs(Math.round(a)) + 'x';
    return String(a).replace('-', '−') + 'x';
  }
  function eqTail(a, b) {
    var bb = Math.round(b * 10) / 10;
    if (bb === 0) return '';
    var abs = (Math.abs(bb - Math.round(bb)) < 1e-9) ? String(Math.abs(Math.round(bb))) : String(Math.abs(bb));
    if (a === 0) return (bb < 0 ? '−' : '') + abs;
    return (bb < 0 ? ' − ' : ' + ') + abs;
  }
  /* 완성된 식 문자열 — a = 0 이면 y = b 로 */
  function eqString(a, b) {
    if (Math.abs(a) < 1e-9) {
      var bb = Math.round(b * 10) / 10;
      return 'y = ' + (bb < 0 ? '−' : '') + ((Math.abs(bb - Math.round(bb)) < 1e-9) ? String(Math.abs(Math.round(bb))) : String(Math.abs(bb)));
    }
    return 'y = ' + eqTerm(a) + eqTail(a, b);
  }
  function fmtVal(v, key) {
    var s;
    if (Math.abs(v - Math.round(v)) < 1e-9) s = (v < 0 ? '−' : '') + Math.abs(Math.round(v));
    else if (Math.abs(v - 0.5) < 1e-9) s = '½';
    else if (Math.abs(v + 0.5) < 1e-9) s = '−½';
    else s = String(v).replace('-', '−');
    return s;
  }

  /* --------------------------------------------------------------- plates */
  function drawPlate(ctx, r, label, o) {
    o = o || {};
    var state = o.state || 'idle';
    ctx.save();
    var g = cachedGrad(ctx, rectKey('plate|' + state + (o.sel ? 's' : ''), r), function (c2) {
      var g1 = c2.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      if (state === 'ok') { g1.addColorStop(0, '#f2fff8'); g1.addColorStop(1, '#dcfaee'); }
      else if (state === 'bad') { g1.addColorStop(0, '#fff6f8'); g1.addColorStop(1, '#ffe7ed'); }
      else if (o.sel) { g1.addColorStop(0, '#fffdf2'); g1.addColorStop(1, '#fff4d6'); }
      else { g1.addColorStop(0, '#ffffff'); g1.addColorStop(1, '#fff9ea'); }
      return g1;
    });
    /* 큰 카드에 shadowBlur 12를 매 프레임 씌우면 와이드 PC에서 프레임이 떨어졌다(1920 다지선다 51fps) →
       판과 같은 방법으로 얇게 겹친 두 장으로 그림자를 만든다 */
    var prad = Math.min(16, r.h * 0.20);
    ctx.fillStyle = state === 'bad' ? 'rgba(226,87,111,.09)' : 'rgba(31,71,110,.055)';
    rr(ctx, r.x, r.y + 9, r.w, r.h, prad); ctx.fill();
    ctx.fillStyle = state === 'bad' ? 'rgba(226,87,111,.13)' : 'rgba(31,71,110,.08)';
    rr(ctx, r.x, r.y + 4, r.w, r.h, prad); ctx.fill();
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, prad);
    ctx.fill();
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.95)' : state === 'bad' ? 'rgba(226,87,111,.95)'
      : o.sel ? 'rgba(224,163,0,.95)' : 'rgba(255,214,120,.9)';
    ctx.lineWidth = o.sel ? 2.6 : 2;
    ctx.stroke();
    if (o.sel) {
      ctx.save();
      ctx.fillStyle = 'rgba(224,163,0,.95)';
      ctx.beginPath(); ctx.arc(r.x + r.w - 13, r.y + 13, 8, 0, Math.PI * 2); ctx.fill();
      mtx(ctx, '✓', r.x + r.w - 13, r.y + 14, 10, '#fff', 900, 'center', 'middle');
      ctx.restore();
    }

    var boxW = 0;
    if (o.plot || o.line) {
      boxW = Math.min(r.h * 1.10, r.w * 0.36);
      /* 미니 그래프가 세로로 길게 느려지지 않게 거의 정사각형으로 */
      var bw = boxW - 14;
      var bh = Math.min(r.h * 0.68, Math.max(40, bw * 1.05));
      var box = { x: r.x + 10, y: r.y + (r.h - bh) / 2, w: bw, h: bh };
      if (o.plot) drawMiniPlot(ctx, box, o.plot, state);
      else drawMiniLine(ctx, box, o.line, state);
    }
    if (o.key) {
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.3;
      rr(ctx, r.x + 6, r.y + 6, 19, 18, 6);
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.key, r.x + 15.5, r.y + 18, 10, DIM, 900, 'center', 'middle');
    }
    var fs = Math.min(r.h * 0.28, r.w * ((o.line || o.plot) ? 0.095 : 0.085), (o.line || o.plot) ? 20 : 23);
    var maxW = r.w - boxW - (o.key ? 46 : 22);
    while (fs > 9 && measure(ctx, label, fs, 900) > maxW) fs -= 0.5;
    var lines = wrap(ctx, label, maxW, fs, 900);
    if (lines.length > 2) { fs *= 0.86; lines = wrap(ctx, label, maxW, fs, 900); }
    var lh = fs * 1.24;
    var y0 = r.y + r.h / 2 - (lines.length - 1) * lh / 2 + (fs * 0.06);
    var tx = (o.line || o.plot) ? r.x + boxW + 14 : r.x + r.w / 2 + (o.key ? 8 : 0);
    lines.slice(0, 3).forEach(function (ln, i) {
      txt(ctx, ln, tx, y0 + i * lh, fs, state === 'bad' ? '#a3344a' : INK, 900, (o.line || o.plot) ? 'left' : 'center', 'middle');
    });
    if (o.hits) o.hits.push({ id: 'plate', i: o.i || 0, x: r.x, y: r.y, w: r.w, h: r.h });
    ctx.restore();
  }

  /* 미니 그래프 — 직선 · 포물선 · 반비례 */
  function drawMiniPlot(ctx, r, spec, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(246,252,255,.98)';
    ctx.strokeStyle = 'rgba(196,214,232,.95)';
    ctx.lineWidth = 1.2;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill(); ctx.stroke();
    var pad = 7;
    var gx0 = r.x + pad, gy0 = r.y + r.h - pad;
    var gw = r.w - pad * 2, gh = r.h - pad * 2;
    var xr = 4, yr = 4;
    var cell = Math.min(gw / (xr * 2), gh / (yr * 2));
    var ox = r.x + r.w / 2, oy = r.y + r.h / 2;
    function px(x) { return ox + x * cell; }
    function py(y) { return oy - y * cell; }
    ctx.strokeStyle = 'rgba(150,172,196,.85)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ox - gw / 2, oy); ctx.lineTo(ox + gw / 2, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy + gh / 2); ctx.lineTo(ox, oy - gh / 2); ctx.stroke();
    ctx.save();
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7);
    ctx.clip();
    ctx.strokeStyle = state === 'bad' ? 'rgba(226,87,111,.9)' : 'rgba(224,140,0,.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    var i, first = true;
    if (spec.kind === 'quad') {
      for (i = -2.0; i <= 2.0001; i += 0.1) {
        var qy = i * i * 0.55;
        if (qy > yr * 0.98) continue;
        if (first) { ctx.moveTo(px(i), py(qy)); first = false; } else ctx.lineTo(px(i), py(qy));
      }
    } else if (spec.kind === 'inv') {
      for (i = -3.2; i <= 3.2001; i += 0.05) {
        if (Math.abs(i) < 0.32) { first = true; continue; }
        var iy = 1.1 / i;
        if (Math.abs(iy) > yr) { first = true; continue; }
        if (first) { ctx.moveTo(px(i), py(iy)); first = false; } else ctx.lineTo(px(i), py(iy));
      }
    } else {
      var a = spec.a || 1, b = spec.b || 0;
      var k = 0.7;
      ctx.moveTo(px(-xr), py((a * (-xr) + b) * k));
      ctx.lineTo(px(xr), py((a * xr + b) * k));
    }
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawMiniLine(ctx, r, ln, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(246,252,255,.95)';
    ctx.strokeStyle = 'rgba(196,214,232,.9)';
    ctx.lineWidth = 1.2;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill(); ctx.stroke();
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    var span = Math.min(r.w, r.h) * 0.36;
    ctx.strokeStyle = 'rgba(150,172,196,.9)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(cx - span, cy); ctx.lineTo(cx + span, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + span); ctx.lineTo(cx, cy - span); ctx.stroke();
    var a = ln.a || 0, b = ln.b || 0;
    var x0 = -1.6, x1 = 1.6;
    var u = span / 1.6;
    ctx.save();
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7);
    ctx.clip();
    ctx.strokeStyle = state === 'bad' ? 'rgba(226,87,111,.85)' : 'rgba(224,140,0,.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + x0 * u, cy - (a * x0 + b) * u * 0.6);
    ctx.lineTo(cx + x1 * u, cy - (a * x1 + b) * u * 0.6);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* --------------------------------------------------------------- 흔적 */
  function drawFloats(ctx, parts) {
    if (!parts) return;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.t > p.dur) continue;
      var k = p.t / p.dur;
      var y = p.y - 26 * k;
      var a = k < 0.15 ? k / 0.15 : (1 - Math.max(0, (k - 0.55) / 0.45));
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.font = '900 ' + (Math.round(21 + 4 * Math.min(1, k / 0.25))) + 'px ' + MONO;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.strokeText(p.s, p.x, y);
      ctx.fillStyle = '#1f8a72';
      ctx.fillText(p.s, p.x, y);
      ctx.restore();
    }
  }

  /* 스텝 아래 빈 자리를 채우는 개념 한 줄 카드 (판정·분류처럼 그래프가 없는 스텝) */
  function drawConceptNote(ctx, r, text, label) {
    if (!r || r.h < 34 || !text) return;
    ctx.save();
    var g = cachedGrad(ctx, rectKey('note', r), function (c2) {
      var g1 = c2.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      g1.addColorStop(0, 'rgba(255,253,244,.96)');
      g1.addColorStop(1, 'rgba(255,248,230,.96)');
      return g1;
    });
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(255,214,120,.9)';
    ctx.lineWidth = 1.4;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.30));
    ctx.fill(); ctx.stroke();
    var fs = Math.max(10.5, Math.min(13.5, r.h * 0.235));
    var lfs = Math.max(8, fs * 0.8);
    mtx(ctx, label || '개념', r.x + 12, r.y + r.h / 2 + 1, lfs, '#a97500', 900, 'left', 'middle');
    var tx = r.x + 12 + measure(ctx, label || '개념', lfs, 900, true) + 9;
    var maxW = r.w - (tx - r.x) - 12;
    var lines = wrap(ctx, text, maxW, fs, 800);
    if (lines.length > 2) { fs *= 0.88; lines = wrap(ctx, text, maxW, fs, 800); }
    lines = lines.slice(0, 2);
    var lh = fs * 1.3;
    var y0 = r.y + r.h / 2 - (lines.length - 1) * lh / 2 + 1;
    lines.forEach(function (ln, i) { txt(ctx, ln, tx, y0 + i * lh, fs, '#6b5320', 800, 'left', 'middle'); });
    ctx.restore();
  }

  function drawSparks(ctx, parts) {
    if (!parts) return;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.t > p.dur) continue;
      var k = p.t / p.dur;
      var x = p.x + p.vx * p.t;
      var y = p.y + p.vy * p.t + 70 * p.t * p.t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
      ctx.fillStyle = i % 3 === 0 ? '#fff3c4' : '#ffc53d';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.8, p.r * (1 - k * 0.4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------- sprites */
  function drawOperator(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.operator;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      var bob = Math.sin((opts.t || 0) * 2.2) * h * 0.014;
      if (opts.glow) {
        var g = ctx.createRadialGradient(x, y + bob - h * 0.5, 2, x, y + bob - h * 0.5, h * 0.75);
        g.addColorStop(0, 'rgba(255,214,120,.32)');
        g.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y + bob - h * 0.5, h * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.drawImage(im, x - w / 2, y - h + bob, w, h);
    }
    ctx.restore();
  }
  function drawBossImg(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.boss;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    }
    ctx.restore();
  }

  function drawBossStrip(ctx, r, boss, t) {
    ctx.save();
    var brd = Math.min(13, r.h * 0.4);
    ctx.fillStyle = 'rgba(31,71,110,.05)';
    rr(ctx, r.x, r.y + 4, r.w, r.h, brd); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    rr(ctx, r.x, r.y, r.w, r.h, brd);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,.95)';
    ctx.lineWidth = 1.4; ctx.stroke();

    var imgH = r.h * 0.96;
    var bob = Math.sin(t * 2.0) * r.h * 0.02;
    drawBossImg(ctx, r.x + imgH * 0.40, r.y + r.h * 0.99 + bob, imgH, { alpha: 1 });
    txt(ctx, '레이더 파수꾼', r.x + imgH * 1.02, r.y + r.h * 0.44, Math.max(9, r.h * 0.25), INK, 900);
    txt(ctx, boss.sub || ('지금 조준 ' + boss.hp + ' / ' + boss.max), r.x + imgH * 1.02, r.y + r.h * 0.80, Math.max(8, r.h * 0.19), DIM, 800);

    var segW = Math.min(17, (r.w * 0.28) / Math.max(1, boss.max));
    var bx = r.x + r.w - 10 - segW * boss.max;
    for (var i = 0; i < boss.max; i++) {
      ctx.fillStyle = i < boss.hp ? 'rgba(226,87,111,.9)' : 'rgba(210,224,238,.9)';
      rr(ctx, bx + i * segW, r.y + r.h * 0.22, segW * 0.76, r.h * 0.24, 2.5);
      ctx.fill();
    }
    txt(ctx, '남은 표적 ' + boss.hp + '/' + boss.max, r.x + r.w - 10, r.y + r.h * 0.84, Math.max(8, r.h * 0.20), DIM, 800, 'right');
    ctx.restore();
  }

  /* ---------------------------------------------------------------- title */
  function drawTitle(ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var tall = h > w * 1.05;
    if (!cover(ctx, tall ? IMG.tall : IMG.wide, w, h)) {
      var bg0 = ctx.createLinearGradient(0, 0, 0, h);
      bg0.addColorStop(0, '#eaf7ff'); bg0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = bg0; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    ctx.fillRect(0, 0, w, h);

    var pad = w * 0.065;
    var rw = w - pad * 2;
    var conH = Math.min(h * 0.28, 108);
    var rh = Math.min(h * 0.60, rw * 1.02, h - conH - 16);
    var rr0 = { x: pad, y: h * (tall ? 0.07 : 0.06), w: rw, h: rh };
    /* 0.5 단위로 딱 떨어지는 값만 — 식이 깔끔하게 보이도록 */
    var a = Math.round((1.2 + Math.sin(t * 0.9) * 0.6) * 2) / 2;
    var b = Math.round(1.4 + Math.cos(t * 0.7) * 1.1);
    var targets = [
      { x: 2, y: Math.round(a * 2 + b), on: false },
      { x: 4, y: Math.round(a * 4 + b), on: false }
    ];
    drawRadar(ctx, rr0, {
      gx: [-2, 5], gy: [-3, 7], t: t,
      line: { a: a, b: b }, targets: targets,
      ghost: { a: -1, b: 6 }
    });
    var conR = { x: pad, y: rr0.y + rh + Math.max(5, h * 0.015), w: rw, h: conH };
    if (conR.y + 20 < h) {
      if (conR.y + conH > h - 2) conR.h = Math.max(38, h - 2 - conR.y);
      /* 카드가 낮은 휴대폰 타이틀(320×180·171×96)에서는 손잡이 트랙이 20px도 안 남아
         값 칩이 카드 아래로 잘렸다 → 손잡이를 그릴 높이가 될 때만 그리고, 아니면 식 기둥만 보여 준다 */
      if (conR.h >= 88) drawKnobs(ctx, conR, { a: a, b: b, t: t, aRange: [-3, 3], bRange: [-5, 5], hits: [] });
      else drawEqBox(ctx, { x: conR.x, y: conR.y, w: conR.w, h: conR.h }, { a: a, b: b });
    }
  }

  global.Art5 = {
    load: load, rr: rr, txt: txt, mtx: mtx, measure: measure, clamp: clamp, lerp: lerp,
    shadow: shadow, noShadow: noShadow, wrap: wrap, fit: fit,
    drawBackdrop: drawBackdrop, drawBackdropCached: drawBackdropCached, drawBoard: drawBoard, drawBoardCached: drawBoardCached, deckHeader: deckHeader, layout: layout,
    drawProblemCard: drawProblemCard, drawRadar: drawRadar, drawKnobs: drawKnobs, drawEqBox: drawEqBox,
    drawPlate: drawPlate, drawMiniPlot: drawMiniPlot, drawSparks: drawSparks, drawFloats: drawFloats, drawConceptNote: drawConceptNote, drawBossStrip: drawBossStrip,
    drawTitle: drawTitle, drawOperator: drawOperator, eqTerm: eqTerm, eqTail: eqTail, eqString: eqString, fmtVal: fmtVal,
    IMG: IMG
  };
})(window);
