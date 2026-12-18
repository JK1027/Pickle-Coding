/* ==========================================================================
   arcade/unit8-data/js/art.js — 「데이터 팩트체크 · 통계 관제소」 그래픽
   · 배경(뉴스룸/통계 관제소) 위에 유리 관제 보드를 그리고, 그 안에
     계급 칸 · 히스토그램 · 보고서 카드(표/막대/줄기와 잎/비교)를 그린다.
   · 모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', SKY = '#4dabf7', MINT = '#2fbfa0', VIOLET = '#8b7cf0';
  var ROSE = '#e2576f';

  var IMG = { wide: null, tall: null, inspector: null, boss: null, loaded: 0, total: 4 };

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['inspector', 'spr/inspector.webp'], ['boss', 'spr/distorter.webp']
    ];
    list.forEach(function (it) {
      var im = new Image();
      im.onload = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.onerror = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.src = './assets/' + it[1];
      IMG[it[0]] = im;
    });
    if (!IMG.wide) IMG.wide = new Image();
  }

  /* ------------------------------------------------------------------ util */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function txt(ctx, s, x, y, size, color, weight, align, base) {
    ctx.save();
    ctx.font = (weight || 700) + ' ' + size + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function measure(ctx, s, size, weight) {
    ctx.save();
    ctx.font = (weight || 700) + ' ' + size + 'px ' + SANS;
    var w = ctx.measureText(s).width;
    ctx.restore();
    return w;
  }
  function fitSize(ctx, s, maxW, size, weight, min) {
    var n = size;
    while (n > (min || 8) && measure(ctx, s, n, weight) > maxW) n -= 0.5;
    return n;
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.width) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }

  /* -------------------------------------------------------------- backdrop */
  function drawBackdrop(ctx, w, h, tall, t) {
    var img = tall ? IMG.tall : IMG.wide;
    if (!cover(ctx, img, w, h)) {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    /* 위아래를 살짝 밝게 — 관제 보드가 떠 보이도록 */
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.30)');
    g.addColorStop(0.18, 'rgba(255,255,255,0)');
    g.addColorStop(0.82, 'rgba(255,252,240,0)');
    g.addColorStop(1, 'rgba(255,250,232,.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    /* 관제소 느낌의 아주 옅은 스캔 라인 */
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = '#2f6f92';
    ctx.lineWidth = 1;
    for (var y = ((t * 14) % 6); y < h; y += 6) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------- 정적 레이어 캐시
     관제 보드와 보고서 종이는 매 프레임 같은 모양인데 shadowBlur(최대 40)가
     큰 라운드 사각형에 걸려 PC 와이드(1160×807)에서 프레임마다 9ms 가까이
     래스터화에 쓰였다 → 한 번 그려 두고 통째로 blit 한다.
     캐시 캔버스도 본 화면과 같은 dpr 변환으로 그려 픽셀이 1:1 로 같다. */
  var _layer = { board: null, paper: null };
  function ctxDpr(ctx) {
    try { var m = ctx.getTransform(); return Math.abs(m.a) || 1; } catch (e) { return 1; }
  }
  function layerOf(slot, key, dpr, x, y, w, h, draw) {
    var c0 = _layer[slot];
    if (c0 && c0.key === key) return c0;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * dpr));
    cv.height = Math.max(1, Math.ceil(h * dpr));
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.translate(-x, -y);
    draw(c);
    c0 = { key: key, cv: cv, x: x, y: y, w: cv.width / dpr, h: cv.height / dpr };
    _layer[slot] = c0;
    return c0;
  }

  /* ----------------------------------------------------------------- board */
  /* 배경 + 관제 보드를 한 장으로 합쳐 둔 정적 레이어 — 레이아웃이 바뀔 때만 다시 만든다.
     프레임마다 배경 그림·스캔라인·보드 그림자를 다시 그리지 않고 통째로 blit. */
  var _static = null;
  function buildStatic(w, h, tall, B, dpr) {
    var s = dpr || 1;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * s));
    cv.height = Math.max(1, Math.round(h * s));
    var c = cv.getContext('2d');
    c.setTransform(s, 0, 0, s, 0, 0);
    drawBackdrop(c, w, h, tall, 0);
    if (B) drawBoardRaw(c, B, {});
    _static = { cv: cv, w: w, h: h, dpr: s };
  }
  function drawStatic(ctx, w, h) {
    if (!_static || _static.w !== w || _static.h !== h) return false;
    if (Math.abs(ctxDpr(ctx) - _static.dpr) > 0.01) return false;
    ctx.drawImage(_static.cv, 0, 0, w, h);
    return true;
  }

  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    if (opts.dim) { drawBoardRaw(ctx, b, opts); return; }
    var dpr = ctxDpr(ctx);
    var pad = 72;
    var key = [Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h), dpr].join(',');
    var ly = layerOf('board', key, dpr, b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, function (c) {
      drawBoardRaw(c, b, {});
    });
    ctx.drawImage(ly.cv, ly.x, ly.y, ly.w, ly.h);
  }

  function drawBoardRaw(ctx, b, opts) {
    opts = opts || {};
    ctx.save();
    /* 그림자 */
    ctx.shadowColor = 'rgba(31,71,110,.28)';
    ctx.shadowBlur = Math.min(40, b.w * 0.05);
    ctx.shadowOffsetY = 10;
    var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.55, 'rgba(250,253,255,.93)');
    g.addColorStop(1, 'rgba(255,250,235,.96)');
    ctx.fillStyle = opts.dim ? 'rgba(255,255,255,.66)' : g;
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(28, b.w * 0.045));
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.lineWidth = Math.max(2, b.w * 0.004);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(28, b.w * 0.045));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(197,220,238,.75)';
    ctx.lineWidth = 1;
    rr(ctx, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, Math.min(27, b.w * 0.043));
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ bins */
  /* mode 'rows'  : 줄기와 잎 (세로로 쌓인 줄기 행)
     mode 'cols'  : 계급 칸 (가로로 늘어선 칸 + 위로 자라는 막대) */
  function layoutBins(b, bins, mode, tall) {
    var pad = Math.max(10, b.w * 0.035);
    var top = b.y + Math.max(30, b.h * (mode === 'rows' ? 0.07 : 0.095));
    var bottom = b.y + b.h - Math.max(10, b.h * 0.03);
    var L = { mode: mode, rects: [], area: null };
    if (mode === 'rows') {
      var areaH = bottom - top;
      var rowH = Math.min(areaH / bins.length, b.h * 0.2);
      var totalH = rowH * bins.length;
      var startY = top + (areaH - totalH) / 2;
      var rowW = Math.min(b.w - pad * 2, Math.max(360, b.h * 1.15));
      var rowX = b.x + (b.w - rowW) / 2;
      for (var i = 0; i < bins.length; i++) {
        L.rects.push({ x: rowX, y: startY + i * rowH + 2, w: rowW, h: rowH - 4 });
      }
      L.area = { x: rowX, y: startY, w: rowW, h: totalH };
    } else {
      var binH = Math.min(b.h * 0.24, tall ? b.h * 0.2 : b.h * 0.22);
      var binY = bottom - binH;
      var binW = (b.w - pad * 2) / bins.length;
      for (var j = 0; j < bins.length; j++) {
        L.rects.push({ x: b.x + pad + j * binW + 2, y: binY, w: binW - 4, h: binH });
      }
      var axisPad = Math.max(16, b.w * 0.05);
      L.area = { x: b.x + pad + axisPad, y: top, w: b.w - pad * 2 - axisPad, h: binY - top };
      L.baseY = binY;
    }
    return L;
  }

  function drawBins(ctx, L, bins, counts, leaves, opts) {
    opts = opts || {};
    var flash = opts.flash || -1, shake = opts.shake || 0;
    if (L.mode === 'rows') {
      var maxLeaves = 1;
      leaves.forEach(function (a) { maxLeaves = Math.max(maxLeaves, a.length); });
      L.rects.forEach(function (r, i) {
        var active = i === flash;
        ctx.save();
        ctx.translate(active ? Math.sin(shake * 40) * 3 : 0, 0);
        ctx.fillStyle = active ? 'rgba(255,243,214,.96)' : 'rgba(255,255,255,.72)';
        rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.3));
        ctx.fill();
        ctx.strokeStyle = active ? '#ffb43d' : 'rgba(196,220,240,.9)';
        ctx.lineWidth = active ? 2.5 : 1.5;
        ctx.stroke();
        /* 줄기 */
        var stemW = Math.max(38, r.w * 0.16);
        ctx.fillStyle = 'rgba(255,236,190,.85)';
        rr(ctx, r.x + 3, r.y + 3, stemW, r.h - 6, 10); ctx.fill();
        var fs = Math.min(r.h * 0.4, stemW * 0.4, 30);
        txt(ctx, bins[i].label.replace('줄기', ''), r.x + 3 + stemW / 2, r.y + r.h / 2 + fs * 0.36, fs, GOLD_D, 900, 'center');
        txt(ctx, '줄기', r.x + 3 + stemW / 2, r.y + r.h - 6, Math.max(8, fs * 0.42), '#a98a4a', 700, 'center');
        /* 잎 */
        var lv = leaves[i] || [];
        var lx = r.x + stemW + 14;
        var size = Math.min(r.h * 0.62, (r.w - stemW - 22) / Math.max(1, lv.length));
        size = Math.min(size, 34);
        lv.forEach(function (d, k) {
          ctx.save();
          var scale = (opts.leafPop && opts.leafPop[i] === k) ? opts.leafPopScale || 1.25 : 1;
          var cx = lx + size * 0.55 + k * (size * 0.86);
          ctx.translate(cx, r.y + r.h / 2);
          ctx.scale(scale, scale);
          ctx.fillStyle = '#fff';
          rr(ctx, -size * 0.34, -size * 0.46, size * 0.68, size * 0.92, size * 0.2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,197,61,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
          txt(ctx, String(d), 0, size * 0.24, size * 0.62, INK, 900, 'center');
          ctx.restore();
        });
        ctx.restore();
      });
      /* 아래 남는 자리에 규칙 힌트 + 감찰관 */
      var bb = opts.board || { x: L.rects[0].x - 10, y: L.area.y, w: L.rects[0].w + 20, h: L.area.h + 20 };
      var freeY = L.area.y + L.area.h + 6;
      var freeH = (bb.y + bb.h - 8) - freeY;
      if (opts.hint && freeH > 34) {
        var ph = Math.min(freeH - 6, Math.max(34, bb.h * 0.085));
        var padL = Math.max(10, bb.w * 0.035);
        var pw = Math.min(bb.w - padL * 2, Math.max(200, bb.w * 0.7));
        var px2 = bb.x + (bb.w - pw) / 2, py2 = freeY + (freeH - ph) / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(255,252,240,.95)';
        rr(ctx, px2, py2, pw, ph, ph / 2); ctx.fill();
        ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
        var ih2 = ph * 0.92;
        drawInspector(ctx, px2 + ph * 0.12, py2 + ph * 0.06, ih2, { alpha: 0.98 });
        var tx2 = px2 + ph * 0.12 + ih2 * 0.82 + 8;
        var fs2 = fitSize(ctx, opts.hint, (px2 + pw - 12) - tx2, Math.min(ph * 0.42, 14), 900, 8);
        txt(ctx, opts.hint, tx2, py2 + ph * 0.62, fs2, '#8a6100', 900);
      }
      return;
    }

    /* cols + 막대 : 히스토그램 축 */
    var maxC = 1;
    counts.forEach(function (c) { maxC = Math.max(maxC, c); });
    /* 눈금 숫자가 정수로 떨어지고, 막대 높이가 그 눈금과 정확히 맞도록 4칸 배수로 잡는다.
       (예전에는 막대에 0.92를 곱해 도수 5짜리 막대가 눈금 4.6쯤에서 멈췄다) */
    var SEG = 4;
    var scaleMax = Math.max(SEG, Math.ceil(maxC * 1.15 / SEG) * SEG);
    var bwAll = L.rects.length ? (L.rects[L.rects.length - 1].x + L.rects[L.rects.length - 1].w - L.rects[0].x) : 600;
    var areaTop = L.area.y + 4;
    var areaH = L.area.h - 6;
    /* 눈금 · 격자 */
    ctx.save();
    ctx.strokeStyle = 'rgba(150,180,205,.28)';
    ctx.lineWidth = 1;
    if (ctx.setLineDash) ctx.setLineDash([5, 5]);
    for (var gI = 1; gI <= SEG; gI++) {
      var gy = L.baseY - (areaH * gI / SEG);
      ctx.beginPath(); ctx.moveTo(L.area.x, gy); ctx.lineTo(L.area.x + L.area.w, gy); ctx.stroke();
    }
    ctx.restore();
    for (var tI = 0; tI <= SEG; tI++) {
      var vv = Math.round(scaleMax * tI / SEG), yy = L.baseY - (areaH * tI / SEG);
      txt(ctx, String(vv), L.area.x - 6, yy + 4, Math.min(13, Math.max(9, bwAll * 0.011)), DIM, 800, 'right');
    }
    /* 축 이름은 축 위쪽 바깥에 — 맨 위 눈금 숫자와 겹치지 않게 */
    txt(ctx, '도수', L.area.x - 6, L.area.y - 12, Math.min(12, Math.max(9, bwAll * 0.01)), '#8fa6bd', 800, 'right');
    ctx.save();
    ctx.strokeStyle = 'rgba(120,148,176,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(L.area.x, L.area.y); ctx.lineTo(L.area.x, L.baseY); ctx.stroke();
    ctx.restore();
    L.rects.forEach(function (r, i) {
      var c = counts[i] || 0;
      var active = i === flash;
      /* 칸 */
      ctx.save();
      ctx.fillStyle = active ? 'rgba(255,243,214,.96)' : 'rgba(255,255,255,.74)';
      rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.28));
      ctx.fill();
      ctx.strokeStyle = active ? '#ffb43d' : 'rgba(196,220,240,.95)';
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.stroke();

      /* 막대 */
      var bh = Math.max(0, (c / scaleMax) * areaH);
      if (c > 0) {
        var bx = r.x + r.w * 0.07, bw = r.w * 0.86;
        var by = r.y - bh;
        var gb = ctx.createLinearGradient(0, by, 0, r.y);
        gb.addColorStop(0, '#7fd7ff');
        gb.addColorStop(1, '#2f9fe0');
        ctx.fillStyle = gb;
        rr(ctx, bx, by, bw, bh + 6, Math.min(8, bw * 0.25));
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
        /* 도수 숫자 */
        var ns = Math.min(r.w * 0.4, 22);
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        rr(ctx, r.x + r.w / 2 - ns * 0.62, by - ns * 1.15, ns * 1.24, ns * 0.95, ns * 0.3);
        ctx.fill();
        txt(ctx, String(c), r.x + r.w / 2, by - ns * 0.42, ns * 0.7, '#1b6ea8', 900, 'center');
      }
      /* 칸 라벨 */
      var l1 = bins[i].label, l2 = bins[i].sub || '';
      var f1 = fitSize(ctx, l1, r.w - 6, Math.min(r.w * 0.26, 15), 900, 7);
      txt(ctx, l1, r.x + r.w / 2, r.y + r.h * 0.52, f1, INK, 900, 'center');
      if (l2) {
        var f2 = fitSize(ctx, l2, r.w - 6, Math.min(r.w * 0.24, 13), 700, 7);
        txt(ctx, l2, r.x + r.w / 2, r.y + r.h * 0.52 + f1 * 1.05, f2, DIM, 700, 'center');
      }
      ctx.restore();
    });
  }

  /* ------------------------------------------------------------------ chip */
  function drawChip(ctx, c, t) {
    var s = c.scale === undefined ? 1 : c.scale;
    var size = c.size * s;
    ctx.save();
    ctx.globalAlpha = c.alpha === undefined ? 1 : c.alpha;
    ctx.translate(c.x, c.y);
    if (c.rot) ctx.rotate(c.rot);
    /* 그림자 */
    ctx.save();
    ctx.shadowColor = 'rgba(31,71,110,.28)';
    ctx.shadowBlur = size * 0.4;
    ctx.shadowOffsetY = size * 0.16;
    var g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
    if (c.state === 'bad') { g.addColorStop(0, '#ffd9e0'); g.addColorStop(1, '#ffb3c1'); }
    else if (c.state === 'ok') { g.addColorStop(0, '#d8f9ee'); g.addColorStop(1, '#a6edda'); }
    else { g.addColorStop(0, '#fffdf4'); g.addColorStop(1, '#ffe9b8'); }
    ctx.fillStyle = g;
    rr(ctx, -size * 0.92, -size * 0.56, size * 1.84, size * 1.12, size * 0.34);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = c.state === 'bad' ? '#ff8fa3' : (c.state === 'ok' ? '#5fd3b6' : '#f0b429');
    ctx.lineWidth = Math.max(1.5, size * 0.055);
    rr(ctx, -size * 0.92, -size * 0.56, size * 1.84, size * 1.12, size * 0.34);
    ctx.stroke();
    txt(ctx, String(c.text), 0, size * 0.24, size * 0.78, INK, 900, 'center');
    /* 스캔 점 */
    if (c.state !== 'ok' && c.state !== 'bad') {
      ctx.fillStyle = 'rgba(196,141,0,.35)';
      ctx.beginPath(); ctx.arc(size * 0.72, -size * 0.34, size * 0.09, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------ 보고서 카드 */
  function cardLayout(rect, task) {
    var card = task.card || {};
    var p = Math.max(10, Math.min(rect.w * 0.05, 26));
    var x = rect.x + p, y = rect.y + p, w = rect.w - p * 2, h = rect.h - p * 2;
    var L = { type: card.type, x: x, y: y, w: w, h: h, pad: p, spots: [], card: card, task: task };

    var headH = Math.max(16, Math.min(26, h * 0.085));
    L.headH = headH;
    L.bodyY = y + headH + Math.max(4, h * 0.015);
    var by = L.bodyY, bh = (y + h) - by;
    L.bodyH = bh;

    if (card.type === 'table') {
      var footH = card.foot ? Math.max(18, Math.min(30, bh * 0.13)) : 0;
      var headRow = Math.max(20, Math.min(34, bh * 0.14));
      var rowH = (bh - footH - headRow) / card.rows.length;
      var cols = card.head.length;
      var colW = w / cols;
      L.headRow = headRow; L.rowH = rowH; L.colW = colW; L.cols = cols; L.footH = footH;
      L.cells = [];
      for (var r = 0; r < card.rows.length; r++) {
        L.cells.push([]);
        for (var c = 0; c < cols; c++) {
          L.cells[r].push({ x: x + c * colW, y: by + headRow + r * rowH, w: colW, h: rowH });
        }
      }
      L.foot = footH ? { x: x, y: by + headRow + card.rows.length * rowH, w: w, h: footH } : null;
    } else if (card.type === 'bars') {
      var labelH = Math.max(14, Math.min(26, bh * 0.13));
      var footH2 = card.foot ? Math.max(14, Math.min(24, bh * 0.12)) : 0;
      var axisW = Math.max(24, w * 0.11);
      var chartX = x + axisW, chartW = w - axisW;
      var chartY = by + Math.max(6, bh * 0.06);
      var chartH = bh - labelH - footH2 - (chartY - by);
      var values = card.values || [];
      var rawMax = 1, rawMin = Infinity;
      values.forEach(function (v) { rawMax = Math.max(rawMax, v); rawMin = Math.min(rawMin, v); });
      function niceStep(x) { if (x <= 1) return 1; if (x <= 2) return 2; if (x <= 3) return 3; if (x <= 5) return 5; return Math.ceil(x / 5) * 5; }
      var step, maxV, minV = 0;
      if (card.clipped) {
        step = 2;
        minV = step * Math.floor((rawMin - 0.5) / step);
        if (minV < 1) minV = 1;
        if (minV >= rawMin) minV = Math.max(1, rawMin - step);
        maxV = step * Math.ceil(rawMax * 1.1 / step);
        if (maxV <= minV) maxV = minV + step * 4;
      } else {
        step = niceStep(rawMax * 1.06 / 4);
        maxV = Math.ceil(rawMax * 1.06 / step) * step;
      }
      L.chartX = chartX; L.chartY = chartY; L.chartW = chartW; L.chartH = chartH;
      L.baseY = chartY + chartH; L.maxV = maxV; L.minV = minV; L.labelH = labelH; L.footH = footH2;
      var n = values.length;
      var slotW = chartW / n, bw = slotW;
      L.bars = values.map(function (v, i) {
        var hh = ((v - minV) / (maxV - minV)) * chartH;
        return { x: chartX + i * slotW + (slotW - bw) / 2, y: L.baseY - hh, w: bw, h: hh, i: i, v: v };
      });
      L.axis = { x: x - 4, y: chartY - 4, w: axisW + 10, h: chartH + 8 };
      var endR = Math.max(18, chartW * 0.09);
      L.end = { x: chartX + chartW - endR, y: math_clamp(L.baseY - chartH * 0.55, chartY, L.baseY - endR), w: endR, h: Math.max(endR * 2.4, chartH * 0.6) };
      L.foot = footH2 ? { x: x, y: by + bh - footH2, w: w, h: footH2 } : null;
      L.labelY = L.baseY + labelH * 0.72;
    } else if (card.type === 'leaf') {
      var rows = card.rows;
      /* '줄기' 머리글 자리를 비워 둔다 — 아주 낮은 카드(누운 휴대폰)에서 첫 줄기 숫자와 겹치지 않게 */
      var leafHead = Math.min(18, bh * 0.065);
      var rowH2 = (bh - leafHead) / rows.length;
      var stemW = Math.max(40, w * 0.19);
      L.rowH = rowH2; L.stemW = stemW; L.rowYs = []; L.leafHead = leafHead;
      L.leafCells = [];
      var maxLv = 1;
      rows.forEach(function (o) { maxLv = Math.max(maxLv, o.leaves.length); });
      var sz = Math.min(rowH2 * 0.62, 78, (w - stemW - 20) / Math.max(4, maxLv) * 0.9);
      L.leafSize = sz;
      var slotW = Math.min(sz * 1.2, (w - stemW - 20) / Math.max(3, maxLv));
      rows.forEach(function (o, ri) {
        var ry = by + leafHead + ri * rowH2;
        L.rowYs.push(ry);
        var cells = [];
        o.leaves.forEach(function (d, k) {
          cells.push({ x: x + stemW + 12 + k * slotW, y: ry + rowH2 / 2 - sz * 0.56, w: sz, h: sz * 1.1 });
        });
        L.leafCells.push(cells);
      });
    } else if (card.type === 'claim') {
      var groups = card.groups || [];
      var gh = groups.length ? Math.min(bh * 0.36, 210) : 0;
      L.groups = [];
      if (groups.length) {
        var gw = w / groups.length;
        groups.forEach(function (g, i) {
          L.groups.push({ x: x + i * gw + 6, y: by, w: gw - 12, h: gh });
        });
      }
      /* 보기 위에 함께 보여줄 작은 줄기와 잎 그림 */
      L.leafFig = null;
      if (card.leafRows && card.leafRows.length) {
        var figGap = Math.max(6, bh * 0.03);
        var figH = Math.min(bh * 0.44, Math.max(70, bh * 0.3));
        L.leafFig = { x: x, y: by + gh + (groups.length ? figGap : 0), w: w, h: figH };
        gh = L.leafFig.y + figH - by;
      }
      var cy = by + gh + ((groups.length || L.leafFig) ? Math.max(8, bh * 0.04) : 0);
      var avail = (y + h) - cy;
      var nCl = (card.claims || []).length;
      var gap = Math.max(6, avail * 0.05);
      var chH = Math.min((avail - gap * (nCl - 1)) / nCl, Math.max(86, bh * 0.2));
      var blockH = chH * nCl + gap * (nCl - 1);
      var startY = cy + Math.max(0, (avail - blockH) / 2);
      L.claims = (card.claims || []).map(function (s, i) {
        return { x: x, y: startY + i * (chH + gap), w: w, h: chH, i: i, s: s };
      });
    }

    /* 스팟 → 사각형 */
    (task.spots || []).forEach(function (sp) {
      var rect2 = null;
      if (sp.foot && L.foot) rect2 = L.foot;
      else if (sp.axis && L.axis) rect2 = L.axis;
      else if (sp.end && L.end) rect2 = L.end;
      else if (sp.i !== undefined && L.bars) rect2 = L.bars[sp.i];
      else if (sp.c !== undefined && L.claims) rect2 = L.claims[sp.c];
      else if (sp.r !== undefined && sp.k !== undefined && L.leafCells) rect2 = L.leafCells[sp.r][sp.k];
      else if (sp.r !== undefined && sp.c !== undefined && L.cells) rect2 = L.cells[sp.r][sp.c];
      L.spots.push(rect2 || { x: 0, y: 0, w: 0, h: 0 });
    });
    return L;
  }

  function math_clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* 보고서 종이(그림자·테두리·머리띠) — 정적 캐시용 */
  function drawCardPaper(ctx, rect, L) {
    var rad = Math.min(20, rect.w * 0.03);
    ctx.save();
    ctx.shadowColor = 'rgba(31,71,110,.26)';
    ctx.shadowBlur = Math.min(34, rect.w * 0.045);
    ctx.shadowOffsetY = 8;
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    g.addColorStop(0, '#fffdf6');
    g.addColorStop(1, '#fff8ea');
    ctx.fillStyle = g;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#ffe3ae';
    ctx.lineWidth = Math.max(2, rect.w * 0.0035);
    rr(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.stroke();
    /* 머리띠 */
    ctx.fillStyle = 'rgba(255,226,160,.55)';
    ctx.beginPath();
    ctx.moveTo(rect.x + rad, rect.y);
    ctx.lineTo(rect.x + rect.w - rad, rect.y);
    ctx.arcTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rad, rad);
    ctx.lineTo(rect.x + rect.w, L.bodyY - 2);
    ctx.lineTo(rect.x, L.bodyY - 2);
    ctx.lineTo(rect.x, rect.y + rad);
    ctx.arcTo(rect.x, rect.y, rect.x + rad, rect.y, rad);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCard(ctx, rect, task, opts) {
    opts = opts || {};
    var L = cardLayout(rect, task);
    var card = L.card;
    /* 종이 + 머리띠 — 모양이 같은 프레임이라 캐시해서 통째로 blit */
    var dpr = ctxDpr(ctx);
    var pad = 60;
    var pkey = [Math.round(rect.x), Math.round(rect.y), Math.round(rect.w), Math.round(rect.h), Math.round(L.bodyY), dpr].join(',');
    var ply = layerOf('paper', pkey, dpr, rect.x - pad, rect.y - pad, rect.w + pad * 2, rect.h + pad * 2, function (c) {
      drawCardPaper(c, rect, L);
    });
    ctx.drawImage(ply.cv, ply.x, ply.y, ply.w, ply.h);

    /* 제목 */
    var headS = Math.min(14, L.headH * 0.72);
    txt(ctx, '검사 보고서 · ' + (opts.docNo || 'DATA-' + (opts.seq || 1)), rect.x + L.pad, rect.y + L.headH * 0.5 + L.pad * 0.5, headS, '#a97500', 900, 'left', 'middle');
    if (card.foot) {
      /* 각주는 아래쪽에 따로 그린다 */
    }
    var stamp = opts.ask === 'right' ? '정답 칸을 탭' : '위조된 곳을 탭';
    txt(ctx, stamp, rect.x + rect.w - L.pad, rect.y + L.headH * 0.5 + L.pad * 0.5, headS * 0.92, '#a97500', 800, 'right', 'middle');

    var marks = opts.marks || {};
    function mark(i, rect2) {
      if (marks.guide === i) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,180,61,.95)'; ctx.lineWidth = 3;
        if (ctx.setLineDash) ctx.setLineDash([7, 5]);
        ctx.shadowColor = 'rgba(255,197,61,.85)'; ctx.shadowBlur = 16;
        rr(ctx, rect2.x, rect2.y, rect2.w, rect2.h, 8); ctx.stroke();
        ctx.restore();
      }
      if (marks.ok === i) {
        ctx.save(); ctx.strokeStyle = '#37c3a4'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(55,195,164,.7)'; ctx.shadowBlur = 14;
        rr(ctx, rect2.x, rect2.y, rect2.w, rect2.h, 8); ctx.stroke(); ctx.restore();
      } else if (marks.bad === i) {
        ctx.save(); ctx.strokeStyle = '#e2576f'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(226,87,111,.7)'; ctx.shadowBlur = 14;
        rr(ctx, rect2.x, rect2.y, rect2.w, rect2.h, 8); ctx.stroke(); ctx.restore();
      }
    }
    (L.spots || []).forEach(function (r, i) { mark(i, r); });

    if (card.type === 'table') {
      drawTable(ctx, L);
    } else if (card.type === 'bars') {
      drawBarsCard(ctx, L);
    } else if (card.type === 'leaf') {
      drawLeafCard(ctx, L);
    } else if (card.type === 'claim') {
      drawClaimCard(ctx, L);
    }
    return L;
  }

  function drawTable(ctx, L) {
    var card = L.card;
    var fs = Math.min(L.colW * 0.24, L.rowH * 0.46, 17);
    /* 헤더 */
    ctx.save();
    ctx.fillStyle = '#fff4d9';
    rr(ctx, L.x, L.bodyY, L.w, L.headRow + 2, 8); ctx.fill();
    ctx.restore();
    for (var c = 0; c < L.cols; c++) {
      var hx = L.x + c * L.colW + L.colW / 2;
      txt(ctx, card.head[c], hx, L.bodyY + L.headRow * 0.68, Math.min(fs * 0.95, L.headRow * 0.44), '#8a6100', 900, 'center');
    }
    /* 행 */
    for (var r = 0; r < card.rows.length; r++) {
      ctx.save();
      ctx.fillStyle = r % 2 ? 'rgba(247,251,255,.9)' : 'rgba(255,255,255,.92)';
      ctx.fillRect(L.x, L.bodyY + L.headRow + r * L.rowH, L.w, L.rowH);
      ctx.restore();
      for (var cc = 0; cc < L.cols; cc++) {
        var s = card.rows[r][cc];
        var cx = L.x + cc * L.colW + L.colW / 2;
        var size = fitSize(ctx, s, L.colW - 10, fs, 800, 7);
        txt(ctx, s, cx, L.bodyY + L.headRow + r * L.rowH + L.rowH * 0.66, size, cc === 0 ? SOFT : INK, 800, 'center');
      }
    }
    /* 격자 */
    ctx.save();
    ctx.strokeStyle = 'rgba(226,204,160,.75)'; ctx.lineWidth = 1;
    for (var i = 0; i <= L.cols; i++) {
      var lx = L.x + i * L.colW;
      ctx.beginPath(); ctx.moveTo(lx, L.bodyY); ctx.lineTo(lx, L.bodyY + L.headRow + card.rows.length * L.rowH); ctx.stroke();
    }
    for (var j = 0; j <= card.rows.length; j++) {
      var ly = L.bodyY + L.headRow + j * L.rowH;
      ctx.beginPath(); ctx.moveTo(L.x, ly); ctx.lineTo(L.x + L.w, ly); ctx.stroke();
    }
    ctx.restore();
    /* 합계 칸 */
    if (L.foot) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,243,214,.95)';
      rr(ctx, L.foot.x, L.foot.y, L.foot.w, L.foot.h, 8); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      var fs2 = fitSize(ctx, card.foot, L.foot.w - 16, L.foot.h * 0.52, 900, 8);
      txt(ctx, card.foot, L.foot.x + L.foot.w / 2, L.foot.y + L.foot.h * 0.64, fs2, '#8a6100', 900, 'center');
    }
  }

  function drawBarsCard(ctx, L) {
    var card = L.card;
    var n = card.values.length;
    var slotW = L.chartW / n;
    /* 축 */
    ctx.save();
    ctx.strokeStyle = 'rgba(120,148,176,.65)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L.chartX, L.chartY); ctx.lineTo(L.chartX, L.baseY); ctx.lineTo(L.chartX + L.chartW, L.baseY); ctx.stroke();
    ctx.restore();
    /* 눈금 */
    var stepV = Math.max(1, Math.round((L.maxV - L.minV) / 4));
    var ticks = Math.floor((L.maxV - L.minV) / stepV);
    for (var k = 0; k <= ticks; k++) {
      var v = L.minV + stepV * k;
      var y = L.baseY - (L.chartH * ((v - L.minV) / (L.maxV - L.minV)));
      ctx.save();
      ctx.strokeStyle = 'rgba(150,180,205,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L.chartX + 3, y); ctx.lineTo(L.chartX + L.chartW, y); ctx.stroke();
      ctx.restore();
      /* 축을 자른 그래프는 끊김 표시와 눈금 숫자가 겹치지 않게 더 바깥에 */
      txt(ctx, String(Math.round(v)), L.chartX - (card.clipped ? 11 : 6), y + 3.5, Math.min(11, L.chartH * 0.1), DIM, 800, 'right');
    }
    /* 축을 자른 표시 — 캡션은 맨 아래 각주로 옮겨 x축 라벨과 겹치지 않게 */
    if (card.clipped) {
      ctx.save();
      ctx.strokeStyle = '#e2576f'; ctx.lineWidth = 2.5;
      var zy = L.baseY - 1;
      ctx.beginPath();
      ctx.moveTo(L.chartX - 5, zy - 3); ctx.lineTo(L.chartX + 4, zy - 11);
      ctx.moveTo(L.chartX - 5, zy + 5); ctx.lineTo(L.chartX + 4, zy - 3);
      ctx.stroke();
      ctx.restore();
    }
    /* 막대 */
    L.bars.forEach(function (b) {
      var g = ctx.createLinearGradient(0, b.y, 0, L.baseY);
      g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#3aa7e8');
      ctx.fillStyle = g;
      ctx.fillRect(b.x, b.y, b.w, Math.max(1, b.h));
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x, b.y, b.w, Math.max(1, b.h));
      txt(ctx, String(b.v), b.x + b.w / 2, b.y - 5, Math.min(12, L.chartH * 0.12), INK, 900, 'center');
      txt(ctx, card.labels[b.i], b.x + b.w / 2, L.labelY, fitSize(ctx, card.labels[b.i], slotW - 2, Math.min(11, L.labelH * 0.7), 700, 6), SOFT, 700, 'center');
    });
    /* 도수분포다각형 */
    if (card.line) {
      ctx.save();
      ctx.strokeStyle = '#e2576f';
      ctx.lineWidth = Math.max(2, L.chartH * 0.012);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(L.chartX, L.baseY); /* 왼쪽 끝은 0에서 닫혀 있음 */
      L.bars.forEach(function (b) { ctx.lineTo(b.x + b.w / 2, b.y); });
      ctx.stroke();
      ctx.restore();
      /* 닫히지 않은 오른쪽 끝 — 점 강조 */
      var last = L.bars[L.bars.length - 1];
      ctx.save();
      ctx.fillStyle = '#e2576f';
      ctx.beginPath(); ctx.arc(last.x + last.w / 2, last.y, Math.max(3, L.chartH * 0.018), 0, 6.29); ctx.fill();
      ctx.restore();
    }
    if (L.foot) {
      /* 자른 축의 시작 눈금은 계산된 실제 minV 로 적는다 — 생성 문항의 각주가
         그래프 눈금과 어긋나지 않게 */
      var footTxt = card.clipped ? ('세로축 ' + L.minV + '에서 시작 (0 생략)') : card.foot;
      txt(ctx, footTxt, L.x + L.w / 2, L.foot.y + L.foot.h * 0.68, fitSize(ctx, footTxt, L.w - 8, L.foot.h * 0.6, 800, 8), card.clipped ? '#c23a55' : '#a97500', 800, 'center');
    }
  }

  function drawLeafCard(ctx, L) {
    var card = L.card;
    /* 줄기 | 잎 표 */
    ctx.save();
    ctx.fillStyle = 'rgba(255,244,217,.9)';
    rr(ctx, L.x, L.bodyY, L.stemW - 6, L.bodyH, 10); ctx.fill();
    ctx.restore();
    txt(ctx, '줄기', L.x + (L.stemW - 6) / 2, L.bodyY + (L.leafHead || Math.min(14, L.bodyH * 0.07)) * 0.78, Math.min(10, L.rowH * 0.28), '#a97a1a', 800, 'center');
    var fs = Math.min(L.rowH * 0.5, L.stemW * 0.4);
    card.rows.forEach(function (o, i) {
      var cy = L.rowYs[i] + L.rowH / 2;
      txt(ctx, o.stem, L.x + (L.stemW - 6) / 2, cy + fs * 0.36, fs, GOLD_D, 900, 'center');
      /* 잎 */
      L.leafCells[i].forEach(function (cell, k) {
        ctx.save();
        ctx.fillStyle = '#fff';
        rr(ctx, cell.x, cell.y, cell.w, cell.h, cell.w * 0.22); ctx.fill();
        ctx.strokeStyle = 'rgba(255,197,61,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
        txt(ctx, String(o.leaves[k]), cell.x + cell.w / 2, cell.y + cell.h * 0.7, Math.min(cell.h * 0.62, cell.w * 0.66), INK, 900, 'center');
        ctx.restore();
      });
      /* 행 구분선 */
      ctx.save();
      ctx.strokeStyle = 'rgba(226,204,160,.6)';
      ctx.beginPath();
      ctx.moveTo(L.x, L.rowYs[i] + L.rowH);
      ctx.lineTo(L.x + L.w, L.rowYs[i] + L.rowH);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawClaimCard(ctx, L) {
    var card = L.card;
    if (card.lead) {
      var leadS = fitSize(ctx, card.lead, L.w - 10, Math.min(L.bodyH * 0.075, 15), 800, 8);
      txt(ctx, card.lead, L.x + L.w / 2, L.bodyY - Math.min(4, L.bodyH * 0.02), leadS, SOFT, 800, 'center', 'bottom');
    }
    if (L.leafFig && card.leafRows) drawMiniLeaf(ctx, L.leafFig, card.leafRows);
    (L.groups || []).forEach(function (gr, gi) {
      var g = card.groups[gi];
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      rr(ctx, gr.x, gr.y + 4, gr.w, gr.h - 4, 12); ctx.fill();
      ctx.strokeStyle = g.color === 'violet' ? '#cfc4ff' : '#bfe2ff';
      ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      var cx = gr.x + gr.w / 2;
      txt(ctx, g.name, cx, gr.y + gr.h * 0.26, Math.min(gr.h * 0.2, 14), INK, 900, 'center');
      txt(ctx, g.n + '명 중 ' + g.hit + '명', cx, gr.y + gr.h * 0.5, Math.min(gr.h * 0.19, 13), SOFT, 800, 'center');
      /* 작은 비율 막대 */
      var bw = gr.w * 0.72, bx = cx - bw / 2, by2 = gr.y + gr.h * 0.74;
      ctx.save();
      ctx.fillStyle = '#eef4fa';
      rr(ctx, bx, by2, bw, Math.max(8, gr.h * 0.13), 99); ctx.fill();
      ctx.fillStyle = g.color === 'violet' ? '#a08ff5' : '#57b6ef';
      rr(ctx, bx, by2, bw * (g.hit / g.n), Math.max(8, gr.h * 0.13), 99); ctx.fill();
      ctx.restore();
      txt(ctx, Math.round(g.hit / g.n * 100) + '%', cx, gr.y + gr.h * 0.96, Math.min(gr.h * 0.16, 11), DIM, 800, 'center');
    });
    (L.claims || []).forEach(function (cl) {
      ctx.save();
      ctx.fillStyle = '#fff';
      rr(ctx, cl.x, cl.y, cl.w, cl.h, Math.min(14, cl.h * 0.35)); ctx.fill();
      ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      var size = fitSize(ctx, cl.s, cl.w - 24, Math.min(cl.h * 0.44, 18), 900, 8);
      txt(ctx, cl.s, cl.x + cl.w / 2, cl.y + cl.h * 0.62, size, INK, 900, 'center');
    });
  }

  /* ------------------------------------------------------- 작은 줄기와 잎 그림 */
  /* claim 카드 위에 붙는 축소판 — 눈으로 잎을 셀 수 있게 그린다 */
  function drawMiniLeaf(ctx, r, rows) {
    var n = rows.length || 1;
    var rowH = r.h / n;
    var stemW = Math.max(26, Math.min(r.w * 0.16, 54));
    var maxLv = 1;
    rows.forEach(function (o) { maxLv = Math.max(maxLv, o.leaves.length); });
    var slotW = Math.min((r.w - stemW - 18) / Math.max(1, maxLv), rowH * 0.92);
    var sz = Math.min(slotW * 0.84, rowH * 0.66);
    /* 내용 폭에 맞춘 가운데 판 — 넓은 화면에서 흰 여백만 커지지 않게 */
    var need = stemW + 18 + maxLv * (sz * 1.16) + 14;
    var pw = Math.min(r.w, Math.max(need, Math.min(r.w, 190)));
    var px = r.x + (r.w - pw) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(247,251,255,.9)';
    rr(ctx, px, r.y, pw, r.h, Math.min(14, rowH * 0.26));
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,220,240,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,244,217,.95)';
    rr(ctx, px + 2, r.y + 2, stemW, r.h - 4, Math.min(11, rowH * 0.22));
    ctx.fill();
    ctx.restore();
    txt(ctx, '줄기', px + 2 + stemW / 2, r.y + Math.min(11, rowH * 0.26), Math.min(9, rowH * 0.22), '#a97a1a', 800, 'center');
    rows.forEach(function (o, i) {
      var cy = r.y + rowH * i + rowH / 2 + Math.min(4, rowH * 0.06);
      txt(ctx, o.stem, px + 2 + stemW / 2, cy + sz * 0.36, Math.min(sz * 0.72, rowH * 0.44), GOLD_D, 900, 'center');
      var lx = px + stemW + 12;
      o.leaves.forEach(function (d, k) {
        var cx = lx + k * (sz * 1.16);
        var cyy = r.y + rowH * i + rowH / 2;
        ctx.save();
        ctx.fillStyle = '#fff';
        rr(ctx, cx, cyy - sz * 0.5, sz * 0.92, sz, sz * 0.22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,197,61,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
        txt(ctx, String(d), cx + sz * 0.46, cyy + sz * 0.22, sz * 0.62, INK, 900, 'center');
      });
      if (i < rows.length - 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(226,204,160,.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px + 4, r.y + rowH * (i + 1)); ctx.lineTo(px + pw - 4, r.y + rowH * (i + 1)); ctx.stroke();
        ctx.restore();
      }
    });
  }

  /* --------------------------------------------------------------- 캐릭터 */
  function drawInspector(ctx, x, y, h, opts) {
    opts = opts || {};
    var img = IMG.inspector;
    if (!img || !img.width) return;
    var w = h * (img.width / img.height);
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (opts.tilt) {
      ctx.translate(x, y + h);
      ctx.rotate(opts.tilt);
      ctx.translate(-x, -(y + h));
    }
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
    return w;
  }
  function drawBoss(ctx, x, y, h, opts) {
    opts = opts || {};
    var img = IMG.boss;
    if (!img || !img.width) return;
    var w = h * (img.width / img.height);
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    var jit = opts.hit ? (Math.random() - 0.5) * h * 0.06 : 0;
    ctx.translate(x + jit, y);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function drawTitle(ctx, w, h, t) {
    drawBackdrop(ctx, w, h, h > w * 1.15, t);
    var S0 = Math.min(w, h);

    /* 떠다니는 자료 칩 */
    var chips = [['17', 0.15, 0.15, 0], ['0.3', 0.70, 0.10, 1.3], ['20', 0.46, 0.05, 2.4], ['36', 0.84, 0.27, 3.1]];
    chips.forEach(function (c, i) {
      var xx = w * c[1], yy = h * c[2] + Math.sin(t * 0.9 + c[3]) * S0 * 0.014;
      drawChip(ctx, { x: xx, y: yy, size: S0 * 0.072, text: c[0], scale: 0.84, alpha: 0.94, rot: Math.sin(t * 0.7 + i) * 0.07 });
    });

    /* 검사 보고서 카드 + 자라나는 막대 */
    var cw = w * 0.48, chh = h * 0.30, cx = w * 0.06, cy = h * (h < w * 0.75 ? 0.46 : 0.57);
    ctx.save();
    ctx.translate(cx + cw / 2, cy + chh / 2);
    ctx.rotate(-0.035);
    ctx.translate(-(cx + cw / 2), -(cy + chh / 2));
    ctx.save();
    ctx.shadowColor = 'rgba(31,71,110,.30)';
    ctx.shadowBlur = S0 * 0.05;
    ctx.shadowOffsetY = S0 * 0.014;
    ctx.fillStyle = '#fffdf6';
    rr(ctx, cx, cy, cw, chh, Math.min(16, cw * 0.05));
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2;
    rr(ctx, cx, cy, cw, chh, Math.min(16, cw * 0.05)); ctx.stroke();
    txt(ctx, '검사 보고서', cx + cw * 0.07, cy + chh * 0.17, Math.min(chh * 0.11, 12), '#a97500', 900);
    var vals = [3, 5, 6, 4, 2];
    var baseY = cy + chh * 0.86, slot = cw * 0.86 / 5, bx0 = cx + cw * 0.07;
    ctx.save();
    ctx.strokeStyle = 'rgba(120,148,176,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx0 - 2, baseY); ctx.lineTo(bx0 + slot * 5, baseY); ctx.stroke();
    ctx.restore();
    vals.forEach(function (v, i) {
      var grow = 0.78 + 0.22 * Math.sin(t * 1.8 + i * 0.55);
      var hh = (v / 6.4) * chh * 0.56 * grow;
      var g = ctx.createLinearGradient(0, baseY - hh, 0, baseY);
      g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#3aa7e8');
      ctx.fillStyle = g;
      rr(ctx, bx0 + i * slot + slot * 0.14, baseY - hh, slot * 0.72, hh + 2, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1;
      rr(ctx, bx0 + i * slot + slot * 0.14, baseY - hh, slot * 0.72, hh + 2, 4); ctx.stroke();
    });
    /* 적발 도장 */
    ctx.save();
    ctx.translate(cx + cw * 0.80, cy + chh * 0.72);
    ctx.rotate(-0.16);
    var sw = cw * 0.42;
    ctx.strokeStyle = 'rgba(226,87,111,.9)'; ctx.lineWidth = 3;
    rr(ctx, -sw / 2, -sw * 0.19, sw, sw * 0.38, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,248,.75)';
    rr(ctx, -sw / 2, -sw * 0.19, sw, sw * 0.38, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(226,87,111,.9)'; ctx.lineWidth = 2.5;
    rr(ctx, -sw / 2, -sw * 0.19, sw, sw * 0.38, 6); ctx.stroke();
    ctx.fillStyle = '#d63a56';
    ctx.font = '900 ' + (sw * 0.2) + 'px "Pretendard","Noto Sans KR",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('적발!', 0, 1);
    ctx.restore();
    ctx.restore();

    /* 감찰관 */
    var ih = Math.min(h * 0.50, w * 0.46);
    drawInspector(ctx, w * 0.54, h * (h < w * 0.75 ? 0.17 : 0.24) + Math.sin(t * 1.1) * S0 * 0.01, ih, { tilt: Math.sin(t * 0.8) * 0.02 });
  }

  global.Art8 = {
    load: load,
    IMG: IMG,
    rr: rr, txt: txt,
    drawBackdrop: drawBackdrop,
    buildStatic: buildStatic,
    drawStatic: drawStatic,
    drawBoard: drawBoard,
    layoutBins: layoutBins,
    drawBins: drawBins,
    drawChip: drawChip,
    cardLayout: cardLayout,
    drawCard: drawCard,
    drawInspector: drawInspector,
    drawBoss: drawBoss,
    drawTitle: drawTitle,
    fitSize: fitSize,
    measure: measure
  };
})(window);
