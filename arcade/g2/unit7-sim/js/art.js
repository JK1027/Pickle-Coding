/* ==========================================================================
   arcade/g2/unit7-sim/js/art.js — 「닮음 스케일 슬라이스 · 피타고라스 직각 브리지」
   아트 레이어 (중2 Ⅶ단원)
   ─ 수정 계곡의 스케일 작업장: 생성 배경 2종 + 3D 캐릭터 스프라이트 2종
   ─ 캔버스 안쪽은 크리스털 작업대 · 놋쇠 슬라이더 · 계곡 직각 브리지
   ─ 게임 로직과 분리. 이미지가 없어도 도형 실루엣으로 끝까지 그린다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';
  var INK = '#22314a', SOFT = '#4f6484', DIM = '#8298b2';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', BRASS = '#d8a53c', BRASS_D = '#9c6f14';
  var MINT = '#2fbfa0', TEAL = '#2f9fe0', ROSE = '#e2576f', VIOLET = '#7a5cf0';
  var CRYST = '#3fd0b6', CRYST_D = '#1f8f86';
  var WOOD = '#cf9153', WOOD_D = '#9a6432', WOOD_L = '#e8b985';
  var FONT = '"Pretendard","Noto Sans KR",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace';

  function img(src) { var i = new Image(); i.src = src; return i; }

  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false };
  A.bg.wide.onload = function () { A.bg.okW = true; };
  A.bg.tall.onload = function () { A.bg.okT = true; };

  function spr(src) {
    var im = img(src), o = { im: im, ok: false, ratio: 1 };
    im.onload = function () { o.ok = true; o.ratio = im.naturalWidth / im.naturalHeight; };
    return o;
  }
  A.spr = { keeper: spr(BASE + 'spr/keeper.webp'), colossus: spr(BASE + 'spr/colossus.webp') };

  A.load = function (cb) {
    var n = 0;
    function tick() { n++; if (n >= 2 && cb) { cb(); cb = null; } }
    if (A.bg.wide.complete && A.bg.wide.naturalWidth) tick(); else A.bg.wide.onload = function () { A.bg.okW = true; tick(); };
    if (A.bg.tall.complete && A.bg.tall.naturalWidth) tick(); else A.bg.tall.onload = function () { A.bg.okT = true; tick(); };
    setTimeout(function () { if (cb) { cb(); cb = null; } }, 1800);
  };

  /* ------------------------------------------------------------- 기본 도구 */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0 ? 0 : (t > 1 ? 1 : 1 - Math.pow(1 - t, 3)); }
  A.clamp = clamp; A.lerp = lerp; A.ease = ease;

  function rr(ctx, x, y, w, h, r) {
    var k = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.arcTo(x + w, y, x + w, y + h, k);
    ctx.arcTo(x + w, y + h, x, y + h, k);
    ctx.arcTo(x, y + h, x, y, k);
    ctx.arcTo(x, y, x + w, y, k);
    ctx.closePath();
  }
  A.rr = rr;

  function txt(ctx, s, x, y, size, color, weight, align, alpha) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.font = (weight || 700) + ' ' + Math.round(size) + 'px ' + FONT;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  A.txt = txt;

  function mono(ctx, s, x, y, size, color, weight, align, alpha) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + MONO;
    ctx.fillStyle = color || DIM;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  A.mono = mono;

  function mtx(ctx, s, x, y, size, color, weight, align, maxW, minSize) {
    var sz = size, w;
    do {
      ctx.font = (weight || 800) + ' ' + Math.round(sz) + 'px ' + FONT;
      w = ctx.measureText(s).width;
      if (!maxW || w <= maxW) break;
      sz -= 0.6;
    } while (sz > (minSize || 7));
    ctx.save();
    ctx.font = (weight || 800) + ' ' + Math.round(sz) + 'px ' + FONT;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
    return sz;
  }
  A.mtx = mtx;

  function wrap(ctx, s, x, y, maxW, size, color, weight, lh, align, maxLines) {
    var words = String(s).split(' '), lines = [], cur = '';
    var sz = size;
    for (var k = 0; k < 2; k++) {
      ctx.font = weight + ' ' + Math.round(sz) + 'px ' + FONT;
      lines = []; cur = '';
      for (var i = 0; i < words.length; i++) {
        var t = cur ? cur + ' ' + words[i] : words[i];
        if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; }
        else cur = t;
      }
      if (cur) lines.push(cur);
      if (lines.length <= (maxLines || 2) || sz <= 8) break;
      sz -= 1;
    }
    var n = Math.min(lines.length, maxLines || 2);
    ctx.save();
    ctx.font = weight + ' ' + Math.round(sz) + 'px ' + FONT;
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    var y0 = y - (n - 1) * lh / 2;
    for (var j = 0; j < n; j++) ctx.fillText(lines[j], x, y0 + j * lh);
    ctx.restore();
    return sz;
  }
  A.wrap = wrap;

  function poly(ctx, pts, close) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
    }
    if (close !== false) ctx.closePath();
  }
  A.poly = poly;

  function dot(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }

  function shadow(ctx, x, y, rx, ry, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(24,44,64,' + (a || 0.22) + ')');
    g.addColorStop(1, 'rgba(24,44,64,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / Math.max(rx, ry));
    ctx.beginPath(); ctx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }

  function sprite(ctx, sp, cx, bottomY, hgt, alpha, flip) {
    if (!sp || !sp.ok) return false;
    var w = hgt * sp.ratio;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
    ctx.drawImage(sp.im, cx - w / 2, bottomY - hgt, w, hgt);
    ctx.restore();
    return true;
  }
  A.sprite = sprite;

  /* --------------------------------------------------------------- 레이아웃 */
  A.boardRect = function (w, h) {
    if (w / h > 1.18) return { x: w * 0.055, y: h * 0.030, w: w * 0.890, h: h * 0.940 };
    return { x: w * 0.026, y: h * 0.012, w: w * 0.948, h: h * 0.976 };
  };

  A.layout = function (bb, tall) {
    var pad = Math.max(6, bb.w * 0.020);
    var ix = bb.x + pad, iy = bb.y + pad, iw = bb.w - pad * 2;
    /* 최소 높이 하한은 작은 캔버스(낮은 가로 740×420·844×390·667×375)에서도
       상자들이 서로 넘치지 않게 bb.h에 맞춰 낮춘다 — 전에는 하한 합(15+46+32+42+18+여백)이
       캔버스 높이 250 안팎을 넘어 fig가 하한 80으로 밀리며 tool 상자를 9~22px 덮었다.
       통상 크기(1024×600 이상, 세로 풀블리드)에서는 비율 값이 하한보다 커 변화 없음. */
    /* R7: 568×320(캔버스 401×211, 보드 높이 198px)처럼 아주 낮은 판에서는 상자 최소
       높이 합이 보드 높이를 넘어 fig가 tool을 22px 덮었다(fig 70 고정 + 하한 합 116 +
       여백·패딩 26 = 212 > 198). 보드 높이가 220px 미만일 때만 머리·계곡 띠·도구 상자·간격의
       하한과 비율을 한 겹 낮춰 fig에 71px을 내주고, 문제 카드(24)·해설 띠(14)·fig 최소 70은
       유지한다 — 통상 크기(640×360 이상 보드 236px+)에서는 이 분기에 닿지 않아 변화 없다. */
    var short = bb.h < 220;
    var headH = clamp(bb.h * 0.041, short ? bb.h * 0.055 : 13, 26);
    var shelH = clamp(bb.h * (tall ? 0.140 : (short ? 0.150 : 0.180)), short ? bb.h * 0.120 : 32, 124);
    var probH = clamp(bb.h * (tall ? 0.112 : 0.100), 24, 74);
    var toolH = clamp(bb.h * (tall ? 0.196 : (short ? 0.140 : 0.158)), short ? bb.h * 0.135 : 32, 96);
    var notesH = clamp(bb.h * 0.062, 14, 42);
    var gap = clamp(bb.h * (short ? 0.008 : 0.011), short ? bb.h * 0.007 : 2.5, 9);
    var y = iy;
    var head = { x: ix, y: y, w: iw, h: headH };
    y += headH;
    var shel = { x: ix, y: y, w: iw, h: shelH };
    y += shelH + gap;
    var prob = { x: ix, y: y, w: iw, h: probH };
    y += probH + gap;
    var tool = { x: ix, y: bb.y + bb.h - pad - notesH - gap - toolH, w: iw, h: toolH };
    var notes = { x: ix, y: bb.y + bb.h - pad - notesH, w: iw, h: notesH };
    var fig = { x: ix, y: y, w: iw, h: Math.max(70, tool.y - gap - y) };
    return { head: head, shel: shel, prob: prob, fig: fig, tool: tool, notes: notes, pad: pad };
  };

  /* --------------------------------------------------------------- 배경 */
  A.drawBackdrop = function (ctx, w, h, tall, t, opt) {
    opt = opt || {};
    var im = tall ? A.bg.tall : A.bg.wide;
    var ok = tall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih) * (1 + 0.012 * Math.sin(t * 0.35));
      var dw = iw * s, dh = ih * s;
      ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2 - dh * 0.02, dw, dh);
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#cdeeff'); g.addColorStop(0.5, '#e9f9ff'); g.addColorStop(1, '#ddf6ec');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    var vg = ctx.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(255,252,235,.26)');
    vg.addColorStop(0.42, 'rgba(255,255,255,0)');
    vg.addColorStop(1, 'rgba(30,66,66,.18)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    if (opt.fever) drawFeverVeil(ctx, w, h, t);
  };

  /* --------------------------------------------------- 정적 레이어 캐시 (배경·판)
     매 프레임 다시 칠하던 큰 면(배경 사진+베일, 작업대 판)을 기기 픽셀 그대로 한 장에
     구워 두고 1:1로 복사한다. 소프트웨어 래스터에서도 412·430 폰(dpr 2) 60fps를 지키기
     위함(중2 5단원과 같은 방식). 배경 사진이 아직 안 왔으면 기존 drawBackdrop으로 그린다.
     판은 흔들림 translate 안에서 복사하므로 배경과 따로 둔다. */
  var LAYER = { bg: null, bgKey: '', board: null, boardKey: '' };
  function newLayer(cw, ch) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(cw)); c.height = Math.max(1, Math.round(ch));
    return c;
  }
  function dprOf(ctx) {
    try { var m = ctx.getTransform(); if (m && m.a > 0) return m.a; } catch (e) {}
    return 1;
  }
  function drawFeverVeil(ctx, w, h, t) {
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.06 * Math.sin(t * 3);
    var rg = ctx.createRadialGradient(w * 0.5, h * 0.1, 0, w * 0.5, h * 0.1, Math.max(w, h) * 0.9);
    rg.addColorStop(0, 'rgba(140,255,226,.95)'); rg.addColorStop(1, 'rgba(140,255,226,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  function paintBackdrop(ctx, w, h, tall) {
    var im = tall ? A.bg.tall : A.bg.wide;
    var iw = im.naturalWidth, ih = im.naturalHeight;
    var s = Math.max(w / iw, h / ih);
    var dw = iw * s, dh = ih * s;
    ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2 - dh * 0.02, dw, dh);
    var vg = ctx.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(255,252,235,.26)');
    vg.addColorStop(0.42, 'rgba(255,255,255,0)');
    vg.addColorStop(1, 'rgba(30,66,66,.18)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
  A.drawBackdropCached = function (ctx, w, h, tall, t, opt) {
    opt = opt || {};
    var ok = tall ? A.bg.okT : A.bg.okW;
    if (!ok) { A.drawBackdrop(ctx, w, h, tall, t, opt); return; }
    var dpr = dprOf(ctx), cw = ctx.canvas.width, ch = ctx.canvas.height;
    var key = [cw, ch, Math.round(w), Math.round(h), tall ? 1 : 0].join('|');
    if (LAYER.bgKey !== key || !LAYER.bg) {
      var c = newLayer(cw, ch), x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBackdrop(x, w, h, tall);
      LAYER.bg = c; LAYER.bgKey = key;
    }
    ctx.drawImage(LAYER.bg, 0, 0, cw, ch, 0, 0, cw / dpr, ch / dpr);
    if (opt.fever) drawFeverVeil(ctx, w, h, t);
  };

  /* --------------------------------------------------------------- 작업대 */
  function paintBoard(ctx, B, opt) {
    shadow(ctx, B.x + B.w / 2, B.y + B.h * 0.99, B.w * 0.5, B.h * 0.045, 0.30);
    var g = ctx.createLinearGradient(B.x, B.y, B.x, B.y + B.h);
    g.addColorStop(0, '#f7e7cd'); g.addColorStop(0.06, '#e7c9a3'); g.addColorStop(0.5, '#dcbb8e'); g.addColorStop(1, '#cda97c');
    ctx.save();
    rr(ctx, B.x, B.y, B.w, B.h, Math.max(12, B.w * 0.026));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    var pad = Math.max(4, B.w * 0.011);
    var inner = { x: B.x + pad, y: B.y + pad, w: B.w - pad * 2, h: B.h - pad * 2 };
    var gg = ctx.createLinearGradient(inner.x, inner.y, inner.x + inner.w * 0.4, inner.y + inner.h);
    gg.addColorStop(0, '#fbfffe'); gg.addColorStop(0.45, '#f0fbf9'); gg.addColorStop(1, '#e2f5f4');
    rr(ctx, inner.x, inner.y, inner.w, inner.h, Math.max(9, B.w * 0.020));
    ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save();
    rr(ctx, inner.x, inner.y, inner.w, inner.h, Math.max(9, B.w * 0.020)); ctx.clip();
    ctx.strokeStyle = 'rgba(60,150,170,.07)'; ctx.lineWidth = 1;
    var step = Math.max(18, inner.w * 0.045);
    for (var x = inner.x; x < inner.x + inner.w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, inner.y); ctx.lineTo(x, inner.y + inner.h); ctx.stroke();
    }
    for (var y = inner.y; y < inner.y + inner.h; y += step) {
      ctx.beginPath(); ctx.moveTo(inner.x, y); ctx.lineTo(inner.x + inner.w, y); ctx.stroke();
    }
    var sh = ctx.createLinearGradient(inner.x, inner.y, inner.x + inner.w, inner.y + inner.h * 0.7);
    sh.addColorStop(0, 'rgba(255,255,255,.5)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(inner.x, inner.y, inner.w, inner.h * 0.55);
    ctx.restore();
    var s = Math.max(3, B.w * 0.008);
    [[inner.x + 4, inner.y + 4], [inner.x + inner.w - 4, inner.y + 4],
    [inner.x + 4, inner.y + inner.h - 4], [inner.x + inner.w - 4, inner.y + inner.h - 4]].forEach(function (p) {
      dot(ctx, p[0], p[1], s, '#c9a45e');
      dot(ctx, p[0], p[1], s * 0.55, '#f0d79b');
      ctx.strokeStyle = 'rgba(120,86,30,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p[0] - s * 0.5, p[1]); ctx.lineTo(p[0] + s * 0.5, p[1]); ctx.stroke();
    });
    ctx.restore();
  }
  A.drawBoard = function (ctx, B, opt) { paintBoard(ctx, B, opt); };
  A.drawBoardCached = function (ctx, B) {
    var dpr = dprOf(ctx);
    var padL = 2, padT = 2, padR = 2, padB = Math.ceil(B.h * 0.06) + 2;
    var bw = Math.ceil((B.w + padL + padR) * dpr), bh = Math.ceil((B.h + padT + padB) * dpr);
    var x0 = B.x - padL, y0 = B.y - padT;
    var key = [bw, bh, Math.round(B.x * dpr), Math.round(B.y * dpr), Math.round(B.w * dpr), Math.round(B.h * dpr)].join('|');
    if (LAYER.boardKey !== key || !LAYER.board) {
      var c = newLayer(bw, bh), x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.translate(-x0, -y0);
      paintBoard(x, B);
      LAYER.board = c; LAYER.boardKey = key;
    }
    ctx.drawImage(LAYER.board, 0, 0, bw, bh, x0, y0, bw / dpr, bh / dpr);
  };

  A.deckHeader = function (ctx, B, left, right) {
    var y = B.y + Math.max(10, B.h * 0.022);
    mono(ctx, left, B.x + Math.max(10, B.w * 0.03), y, clamp(B.h * 0.020, 8, 12), '#a07f52', 800);
    if (right) mono(ctx, right, B.x + B.w - Math.max(10, B.w * 0.03), y, clamp(B.h * 0.022, 9, 13), '#9a6a3c', 800, 'right');
    ctx.strokeStyle = 'rgba(160,120,60,.22)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(B.x + B.w * 0.03, y + Math.max(7, B.h * 0.016));
    ctx.lineTo(B.x + B.w * 0.97, y + Math.max(7, B.h * 0.016));
    ctx.stroke();
  };

  /* ------------------------------------------------- 문제 카드 · 해설 노트 */
  A.drawProblemCard = function (ctx, r, text, opt) {
    opt = opt || {};
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.28));
    var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fbfdff');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(190,212,232,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.28)); ctx.clip();
    ctx.fillStyle = GOLD; ctx.fillRect(r.x, r.y, Math.max(3, r.w * 0.010), r.h);
    ctx.restore();
    var padL = Math.max(10, r.w * 0.032);
    var tagW = 0;
    if (opt.tag) {
      var fs = clamp(r.h * 0.24, 7.5, 10);
      ctx.font = '800 ' + Math.round(fs) + 'px ' + MONO;
      tagW = ctx.measureText(opt.tag).width + 12;
      var ty = r.y + r.h * 0.5;
      rr(ctx, r.x + padL, ty - fs * 0.85, tagW, fs * 1.7, fs);
      ctx.fillStyle = '#fff6e0'; ctx.fill();
      ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = 1; ctx.stroke();
      mono(ctx, opt.tag, r.x + padL + tagW / 2, ty, fs, '#a97500', 800, 'center');
    }
    var tx = r.x + padL + (tagW ? tagW + 8 : 0);
    var tw = r.x + r.w - padL - tx;
    wrap(ctx, text, tx + tw / 2, r.y + r.h * 0.5, tw, clamp(r.h * 0.33, 11, 17), INK, 800, clamp(r.h * 0.40, 13, 21), 'center', 2);
    ctx.restore();
  };

  A.drawNotes = function (ctx, r, notes, opt) {
    opt = opt || {};
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(10, r.h * 0.3));
    ctx.fillStyle = 'rgba(255,253,244,.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,168,.95)'; ctx.lineWidth = 1.2; ctx.stroke();
    var labelW = clamp(r.w * 0.13, 28, 44);
    var fs = clamp(r.h * 0.27, 8, 10);
    rr(ctx, r.x + 5, r.y + r.h / 2 - fs * 0.9, labelW, fs * 1.8, fs);
    ctx.fillStyle = '#fff3d6'; ctx.fill();
    mono(ctx, '해설', r.x + 5 + labelW / 2, r.y + r.h / 2, fs, '#a97500', 800, 'center');
    ctx.restore();
    var tx = r.x + labelW + 12, tw = r.w - labelW - 20;
    var lines = notes && notes.filter(function (s2) { return String(s2).length; }).slice(0, 2) || [];
    if (!lines.length) {
      mtx(ctx, opt.hint || '슬라이더를 밀거나 카드를 탭하세요', tx + tw / 2, r.y + r.h / 2, clamp(r.h * 0.30, 9, 12.5), '#9fb2c6', 700, 'center', tw, 7);
      return;
    }
    ctx.save();
    rr(ctx, tx - 2, r.y + 1, tw + 4, r.h - 2, 6); ctx.clip();
    var lh = r.h / (lines.length === 1 ? 1 : 2.05);
    for (var i = 0; i < lines.length; i++) {
      mtx(ctx, lines[i], tx + tw / 2, r.y + lh * (i + 0.5), clamp(lh * 0.52, 8, 12.5), INK, 800, 'center', tw - 4, 6.5);
    }
    ctx.restore();
  };

  /* ------------------------------------------------------- 계곡 진행 스트립 */
  function rock(ctx, x, yTop, w, h, flip) {
    ctx.save();
    var g = ctx.createLinearGradient(0, yTop, 0, yTop + h);
    g.addColorStop(0, '#e2ecf3'); g.addColorStop(0.4, '#bccfdc'); g.addColorStop(1, '#8ea3b4');
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x + w, yTop);
    ctx.lineTo(x + w, yTop + h * 0.70);
    ctx.lineTo(x + w * 0.70, yTop + h);
    ctx.lineTo(x, yTop + h);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(110,140,162,.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, yTop); ctx.lineTo(x + w, yTop);
    ctx.lineTo(x + w, yTop + h * 0.70); ctx.lineTo(x + w * 0.70, yTop + h); ctx.lineTo(x, yTop + h); ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1;
    for (var i = 1; i < 4; i++) {
      var yy = yTop + h * 0.22 * i;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy + h * 0.03); ctx.stroke();
    }
    ctx.restore();
    var gr = ctx.createLinearGradient(0, yTop - h * 0.06, 0, yTop + h * 0.05);
    gr.addColorStop(0, '#b6f09d'); gr.addColorStop(1, '#4fae66');
    ctx.beginPath(); ctx.ellipse(x + w / 2, yTop, w * 0.60, Math.min(w * 0.22, Math.max(2, h * 0.05)), 0, 0, Math.PI * 2);
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = 'rgba(70,140,90,.35)'; ctx.lineWidth = 1; ctx.stroke();
    /* 오른쪽 그늘 */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.62, yTop); ctx.lineTo(x + w, yTop);
    ctx.lineTo(x + w, yTop + h * 0.70); ctx.lineTo(x + w * 0.70, yTop + h);
    ctx.lineTo(x + w * 0.62, yTop + h); ctx.closePath();
    ctx.fillStyle = 'rgba(70,100,125,.16)'; ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function shard(ctx, x, baseY, w, h, hue) {
    ctx.save();
    var g = ctx.createLinearGradient(x, baseY - h, x, baseY);
    if (hue === 'gold') { g.addColorStop(0, 'rgba(255,240,190,.98)'); g.addColorStop(1, 'rgba(224,163,0,.55)'); }
    else { g.addColorStop(0, 'rgba(196,255,242,.98)'); g.addColorStop(1, 'rgba(47,191,160,.5)'); }
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x - w * 0.55, baseY - h * 0.42);
    ctx.lineTo(x, baseY - h);
    ctx.lineTo(x + w * 0.55, baseY - h * 0.42);
    ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
  }

  A.drawCanyon = function (ctx, r, st) {
    st = st || {};
    var t = st.t || 0, planks = st.planks || 0, total = st.total || 18;
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.2)); ctx.clip();
    var sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    sky.addColorStop(0, '#bce8ff'); sky.addColorStop(0.55, '#e2f8ff'); sky.addColorStop(1, '#eafcf3');
    ctx.fillStyle = sky; ctx.fillRect(r.x, r.y, r.w, r.h);
    for (var i = 0; i < 3; i++) {
      var cx = r.x + ((i * 0.42 + t * 0.008) % 1.3 - 0.15) * r.w;
      var cy = r.y + r.h * (0.16 + (i % 2) * 0.13);
      ctx.globalAlpha = 0.7; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(cx, cy, r.w * 0.10, r.h * 0.055, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    var gy = r.y + r.h * 0.60;
    var cw = Math.max(20, r.w * 0.135);
    var chh = r.h - (gy - r.y) + r.h * 0.02;
    rock(ctx, r.x - cw * 0.10, gy, cw, chh, false);
    rock(ctx, r.x + r.w - cw * 0.90, gy, cw, chh, true);

    /* 계곡 크리스털 — 절벽 사이에서 자란다 */
    var gx0 = r.x + cw * 0.80, gx1 = r.x + r.w - cw * 0.80;
    var base = r.y + r.h;
    for (var k = 0; k < 7; k++) {
      var px = gx0 + (gx1 - gx0) * (0.06 + k * 0.145);
      shard(ctx, px, base, (gx1 - gx0) * 0.10, r.h * (0.22 + (k % 3) * 0.09), k % 3 === 1 ? 'gold' : 'mint');
    }
    /* 계곡 안개 */
    var fog = ctx.createLinearGradient(0, gy, 0, r.y + r.h);
    fog.addColorStop(0, 'rgba(255,255,255,0)'); fog.addColorStop(1, 'rgba(226,252,255,.55)');
    ctx.fillStyle = fog; ctx.fillRect(gx0, gy, gx1 - gx0, r.y + r.h - gy);

    /* 다리 */
    var deckY = gy - r.h * 0.055;
    var x0 = r.x + cw * 0.78, x1 = r.x + r.w - cw * 0.78;
    var span = x1 - x0;
    var prog = clamp(planks / Math.max(1, total), 0, 1);
    var built = span * prog;
    ctx.save();
    if (built < span - 1) {
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(120,145,166,.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x0 + built, deckY); ctx.lineTo(x1, deckY); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (st.sag > 0) {
      ctx.translate(x0, deckY);
      ctx.rotate(Math.sin(t * 22) * st.sag * 0.03);
      ctx.translate(-x0, -deckY);
    }
    var seg = span / total;
    for (var p = 0; p < total; p++) {
      var px0 = x0 + seg * (p + 0.06);
      var pw = Math.min(seg * 0.88, x0 + built - px0);
      if (pw <= 0.5) break;
      var dg = ctx.createLinearGradient(0, deckY - r.h * 0.05, 0, deckY + r.h * 0.05);
      dg.addColorStop(0, WOOD_L); dg.addColorStop(0.5, WOOD); dg.addColorStop(1, WOOD_D);
      rr(ctx, px0, deckY - r.h * 0.022, pw, Math.max(3, r.h * 0.052), 1.6);
      ctx.fillStyle = dg; ctx.fill();
      ctx.strokeStyle = 'rgba(120,84,44,.32)'; ctx.lineWidth = 0.7; ctx.stroke();
    }
    /* 난간 */
    if (built > span * 0.45) {
      var railY = deckY - r.h * 0.115;
      ctx.strokeStyle = '#b07b45'; ctx.lineWidth = Math.max(1, r.h * 0.012);
      ctx.beginPath(); ctx.moveTo(x0, railY); ctx.lineTo(x0 + built, railY); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,104,54,.85)'; ctx.lineWidth = Math.max(0.7, r.h * 0.008);
      for (var q = 0; q <= total; q += 2) {
        var qx = x0 + seg * q;
        if (qx > x0 + built) break;
        ctx.beginPath(); ctx.moveTo(qx, railY); ctx.lineTo(qx, deckY - r.h * 0.015); ctx.stroke();
      }
    }
    if (planks > 0 && st.hit > 0) {
      var hx = Math.min(x0 + seg * planks, x1);
      ctx.save();
      ctx.globalAlpha = clamp(st.hit * 1.5, 0, 1);
      var rg2 = ctx.createRadialGradient(hx, deckY, 0, hx, deckY, r.h * 0.26);
      rg2.addColorStop(0, 'rgba(220,255,246,.98)'); rg2.addColorStop(1, 'rgba(120,240,215,0)');
      ctx.fillStyle = rg2; ctx.beginPath(); ctx.arc(hx, deckY, r.h * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    /* 작은 못 장식 */
    for (var s2 = 0; s2 < 4; s2++) dot(ctx, x0 + span * (0.12 + s2 * 0.25), deckY, 1.6, 'rgba(120,84,44,.5)');

    /* 왼쪽 — 작업장 주인 */
    var kh2 = r.h * 0.58, kw2 = kh2 * ((A.spr.keeper && A.spr.keeper.ratio) || 0.67);
    sprite(ctx, A.spr.keeper, r.x + Math.max(cw * 0.34, kw2 / 2 + 3), gy + r.h * 0.03, kh2, 0.99, false);
    /* 오른쪽 — 보스 또는 도착 깃발 */
    if (st.boss) {
      var bh2 = r.h * 0.50, bw2 = bh2 * ((A.spr.colossus && A.spr.colossus.ratio) || 1.2);
      /* 넓은 콜로서스 스프라이트가 오른쪽 벽에 걸리지 않게 안쪽으로 */
      var bcx = r.x + r.w - Math.max(cw * 0.36, bw2 / 2 + 5);
      ctx.save();
      if (st.boss.hit > 0) ctx.translate(Math.sin(t * 60) * st.boss.hit * 4, 0);
      sprite(ctx, A.spr.colossus, bcx, gy + r.h * 0.02, bh2, 1, true);
      ctx.restore();
      /* 보스 체력 — 콜로서스 왼쪽 하늘에 흰 알약으로 얹어 잘리지 않게 */
      var hp = st.boss.hp, max = st.boss.max;
      var pipW = Math.max(3.4, Math.min(8, r.w * 0.012)), pipGap = 2.2;
      var tw = max * pipW + (max - 1) * pipGap;
      var pipH = Math.max(3, r.h * 0.020);
      var fsB = clamp(r.h * 0.085, 6, 8.5);
      var bw3 = tw + fsB * 2.6 + 18;
      var bh3 = clamp(r.h * 0.145, 12, 18);
      var bx1 = bcx - bw2 / 2 - 8, by1 = r.y + 5;
      ctx.save();
      rr(ctx, bx1 - bw3, by1, bw3, bh3, bh3 / 2);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,224,168,.95)'; ctx.lineWidth = 1; ctx.stroke();
      mono(ctx, 'BOSS', bx1 - bw3 + 7, by1 + bh3 / 2, fsB, '#c23a55', 900, 'left');
      var px0 = bx1 - 7 - tw;
      for (var hI = 0; hI < max; hI++) {
        rr(ctx, px0 + hI * (pipW + pipGap), by1 + bh3 / 2 - pipH / 2, pipW, pipH, pipH / 2);
        ctx.fillStyle = hI < hp ? ROSE : 'rgba(226,87,111,.20)';
        ctx.fill();
      }
      ctx.restore();
    } else {
      var fx = r.x + r.w - cw * 0.36, fy = gy + r.h * 0.02;
      ctx.save();
      ctx.strokeStyle = BRASS_D; ctx.lineWidth = Math.max(1.2, r.h * 0.014);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - r.h * 0.30); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx, fy - r.h * 0.30);
      ctx.lineTo(fx + r.w * 0.065, fy - r.h * 0.255);
      ctx.lineTo(fx, fy - r.h * 0.205);
      ctx.closePath();
      ctx.fillStyle = prog > 0.97 ? '#ffd166' : 'rgba(255,209,102,.5)';
      ctx.fill();
      if (prog > 0.97) mtx(ctx, '도착!', fx - r.w * 0.02, fy - r.h * 0.36, clamp(r.h * 0.075, 8, 12), '#1f8a72', 900, 'center');
      ctx.restore();
    }

    /* 진행 라벨 */
    var lab = '다리 조각 ' + Math.min(planks, total) + ' / ' + total;
    var lh2 = clamp(r.h * 0.145, 12, 18);
    var lw = clamp(r.w * 0.235, 74, 118);
    rr(ctx, r.x + 7, r.y + 5, lw, lh2, lh2 / 2);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,168,.95)'; ctx.lineWidth = 1; ctx.stroke();
    mono(ctx, lab, r.x + 7 + lw / 2, r.y + 5 + lh2 / 2, clamp(lh2 * 0.56, 7.5, 10), '#a97500', 800, 'center');
    ctx.restore();
  };

  /* ------------------------------------------------------- 도형 공통 도구 */
  function figBox(r) {
    var w = r.w * 0.97;
    var h = Math.min(r.h * 0.99, r.w * 1.6);
    return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w: w, h: h };
  }
  /* 내용을 가운데로 모으는 상자 — 세로가 짧은 가로 화면에서 그림이 옆으로 늘어나지 않게 */
  function contentBox(fb, ratio) {
    var w = Math.min(fb.w, Math.max(320, fb.h * (ratio || 2.6)));
    return { x: fb.x + (fb.w - w) / 2, y: fb.y, w: w, h: fb.h };
  }
  A.contentBox = contentBox;
  A.figBox = figBox;

  function tick(ctx, p, q, n, color, size) {
    var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    var dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L;
    var s = size || 5;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8;
    for (var i = 0; i < n; i++) {
      var o = (i - (n - 1) / 2) * 3.4;
      ctx.beginPath();
      ctx.moveTo(mx + nx * s + dx / L * o, my + ny * s + dy / L * o);
      ctx.lineTo(mx - nx * s + dx / L * o, my - ny * s + dy / L * o);
      ctx.stroke();
    }
    ctx.restore();
  }

  function angleArc(ctx, p, q1, q2, rad, color, label, fs) {
    var a1 = Math.atan2(q1.y - p.y, q1.x - p.x), a2 = Math.atan2(q2.y - p.y, q2.x - p.x);
    var diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad, a1, a1 + diff, diff < 0); ctx.stroke();
    if (label) {
      var midA = a1 + diff / 2;
      var lr = rad + Math.max(8, fs * 0.95);
      mtx(ctx, label, p.x + Math.cos(midA) * lr, p.y + Math.sin(midA) * lr, fs || 12, color, 900, 'center');
    }
    ctx.restore();
  }

  function rightMark(ctx, p, q1, q2, size, color) {
    var u1 = { x: (q1.x - p.x), y: (q1.y - p.y) }, u2 = { x: (q2.x - p.x), y: (q2.y - p.y) };
    var l1 = Math.hypot(u1.x, u1.y) || 1, l2 = Math.hypot(u2.x, u2.y) || 1;
    u1.x /= l1; u1.y /= l1; u2.x /= l2; u2.y /= l2;
    var a = { x: p.x + u1.x * size, y: p.y + u1.y * size };
    var b = { x: p.x + u2.x * size, y: p.y + u2.y * size };
    var c = { x: p.x + (u1.x + u2.x) * size, y: p.y + (u1.y + u2.y) * size };
    ctx.save();
    ctx.strokeStyle = color || '#3a6a86'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  }

  /* 크리스털 판 — 닮음 도형 대용 (같은 모양이 커진다) */
  function plate(ctx, cx, cy, s, opt) {
    opt = opt || {};
    var w = s * 1.30, h = s * 1.02;
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    ctx.save();
    ctx.globalAlpha = (opt.alpha === undefined ? 1 : opt.alpha) * 0.14;
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.58, w * 0.46, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#22314a'; ctx.fill();
    ctx.restore();
    rr(ctx, cx - w / 2, cy - h / 2, w, h, s * 0.13);
    var g = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
    g.addColorStop(0, opt.a || '#f2feff'); g.addColorStop(1, opt.b || '#d5f1f7');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = opt.stroke || 'rgba(47,127,160,.8)';
    ctx.lineWidth = 2.2; ctx.stroke();
    /* 안쪽 결정 */
    var cw = s * 0.34, chh = s * 0.50;
    ctx.beginPath();
    ctx.moveTo(cx, cy - chh * 0.62);
    ctx.lineTo(cx + cw * 0.62, cy);
    ctx.lineTo(cx, cy + chh * 0.62);
    ctx.lineTo(cx - cw * 0.62, cy);
    ctx.closePath();
    ctx.fillStyle = opt.gem || 'rgba(255,255,255,.6)'; ctx.fill();
    ctx.strokeStyle = 'rgba(31,143,134,.45)'; ctx.lineWidth = 1; ctx.stroke();
    /* 모눈 */
    ctx.save(); rr(ctx, cx - w / 2, cy - h / 2, w, h, s * 0.13); ctx.clip();
    ctx.strokeStyle = 'rgba(70,150,170,.15)'; ctx.lineWidth = 1;
    for (var i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(cx - w / 2 + w * i / 4, cy - h / 2); ctx.lineTo(cx - w / 2 + w * i / 4, cy + h / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w / 2, cy - h / 2 + h * i / 3); ctx.lineTo(cx + w / 2, cy - h / 2 + h * i / 3); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /* ================================================================== ① */
  /* 스케일 작업대 — 슬라이더 · 넓이 게이지 · 부피 탱크                       */
  /* ================================================================== */
  A.sliderBox = function (r) {
    var fb = figBox(r);
    var h = clamp(r.h * 0.20, 18, 36);
    return { x: fb.x + fb.w * 0.04, y: fb.y + fb.h - h - r.h * 0.04, w: fb.w * 0.92, h: h };
  };
  A.sliderX = function (r, m) {
    var b = A.sliderBox(r);
    var k = clamp((m - 0.5) / 2.5, 0, 1);
    return b.x + b.w * k;
  };
  A.sliderM = function (r, x) {
    var b = A.sliderBox(r);
    var k = clamp((x - b.x) / b.w, 0, 1);
    return Math.round((0.5 + k * 2.5) * 2) / 2;
  };

  A.drawScale = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var cur = state.m === undefined ? 1 : state.m;
    var okM = st.m || 1.5;
    var mode = st.mode || 'length';
    var fb0 = figBox(r);
    var fb = contentBox(fb0, 3.0);
    var narrow = fb.w < fb.h * 1.6;
    var sb = A.sliderBox(r);
    var top = fb.y + fb.h * 0.03;
    var floorY = sb.y - clamp(fb.h * 0.10, 12, 22);
    var areaH = Math.max(50, floorY - top);
    var done = phase === 'ok';
    var showM = done ? okM : cur;
    var fs = clamp(areaH * 0.13, 9, 15);

    /* 계기판 — 가로 화면은 오른쪽, 세로 화면은 위쪽 */
    var cw0 = Math.min(fb.w * (narrow ? 0.52 : 0.34), 210);
    var ch0 = clamp(areaH * (narrow ? 0.34 : 0.90), 46, 100);
    var cx0 = narrow ? fb.x + fb.w - cw0 : fb.x + fb.w - cw0 - 4;
    var cy0 = narrow ? top : top + areaH * 0.02;
    var sceneW = narrow ? fb.w : fb.w - cw0 - 12;
    var sceneTop = narrow ? (cy0 + ch0 + 6) : top;
    var sceneH = Math.max(40, floorY - sceneTop);

    /* 바닥 */
    ctx.save();
    var fg = ctx.createLinearGradient(0, floorY - 2, 0, floorY + 10);
    fg.addColorStop(0, 'rgba(150,190,210,.4)'); fg.addColorStop(1, 'rgba(150,190,210,0)');
    ctx.fillStyle = fg; ctx.fillRect(fb.x + fb.w * 0.02, floorY, sceneW * 0.95, 10);
    ctx.strokeStyle = 'rgba(120,160,180,.32)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(fb.x + fb.w * 0.02, floorY); ctx.lineTo(fb.x + fb.w * 0.02 + sceneW * 0.96, floorY); ctx.stroke();
    ctx.restore();

    /* 판 크기 — 3배까지 들어가게 잡고, 넘치면 카메라가 살짝 물러난다 */
    var unit = Math.min(sceneH * 0.72, sceneW * 0.22);
    var zH = sceneH / Math.max(1, unit * showM * 1.04);
    var zW = (sceneW * 0.92) / Math.max(1, unit * showM * 1.32);
    var zoom = clamp(Math.min(1, zH, zW), 0.42, 1);
    var smS = unit * zoom, bgS = unit * showM * zoom;
    /* 세로형에서는 계기판 아래로만 그린다 */
    if (narrow) {
      var room2 = Math.max(30, (floorY - (cy0 + ch0 + 8)) / 1.10);
      if (bgS > room2) { var z2 = room2 / bgS; bgS *= z2; smS *= z2; }
    }
    var leftCx = fb.x + fb.w * 0.02 + sceneW * 0.17;
    var bigCx = fb.x + fb.w * 0.02 + sceneW * 0.52;
    var leftCy = floorY - smS * 0.52;
    var bigCy = floorY - bgS * 0.52;

    plate(ctx, leftCx, leftCy, smS, { a: '#eafcff', b: '#cdeef5', stroke: 'rgba(47,127,160,.8)' });
    if (done) {
      ctx.save();
      var rg = ctx.createRadialGradient(bigCx, bigCy, 0, bigCx, bigCy, bgS * 1.7);
      rg.addColorStop(0, 'rgba(255,238,170,.8)'); rg.addColorStop(1, 'rgba(255,238,170,0)');
      ctx.fillStyle = rg; ctx.fillRect(fb.x, sceneTop - 6, sceneW + 8, sceneH + 12);
      ctx.restore();
    }
    plate(ctx, bigCx, bigCy, bgS, {
      a: done ? '#fff6d6' : (phase === 'bad' ? '#fff2f4' : '#f3feff'),
      b: done ? '#ffe9a8' : (phase === 'bad' ? '#ffe1e7' : '#dcf4f8'),
      stroke: done ? '#d8a53c' : (phase === 'bad' ? '#e2576f' : 'rgba(47,159,224,.8)'),
      gem: done ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.6)'
    });

    /* 라벨 */
    var labelL = mode === 'length' ? (st.from + (st.unit || '')) : ('넓이 ' + (st.smallArea || 8));
    var bigVal = mode === 'length'
      ? (Math.round(st.from * showM * 100) / 100) + (st.unit || '')
      : (Math.round((st.smallArea || 8) * showM * showM * 100) / 100);
    var ly = floorY + fs * 1.05;
    function scaleBadge(text, x, color, size2, bg, stroke) {
      var w = size2 * (String(text).length * 0.92) + 12;
      ctx.save();
      rr(ctx, x - w / 2, ly - size2 * 0.88, w, size2 * 1.76, 7);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      mtx(ctx, text, x, ly, size2, color, 900, 'center');
    }
    scaleBadge(labelL, leftCx, '#3a6a86', fs, 'rgba(255,255,255,.9)', 'rgba(190,216,232,.9)');
    scaleBadge(done ? String(bigVal) : '?', bigCx, done ? '#a97500' : '#607690', fs * 1.15,
      done ? 'rgba(255,250,232,.96)' : 'rgba(255,255,255,.9)', done ? '#ffd98a' : 'rgba(190,216,232,.9)');

    /* 계기판 내용 — 넓이 · 부피 막대 */
    ctx.save();
    rr(ctx, cx0, cy0, cw0, ch0, 10);
    var cgx = ctx.createLinearGradient(cx0, cy0, cx0, cy0 + ch0);
    cgx.addColorStop(0, '#ffffff'); cgx.addColorStop(1, '#f1fafd');
    ctx.fillStyle = cgx; ctx.fill();
    ctx.strokeStyle = 'rgba(150,190,214,.95)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    var kA = clamp((showM * showM) / 9, 0, 1), kV = clamp((showM * showM * showM) / 27, 0, 1);
    function hbar(y, k, label, val, col) {
      var lx = cx0 + cw0 * 0.07, lw = cw0 * 0.86;
      mono(ctx, label, lx, y, clamp(ch0 * 0.17, 7, 10.5), '#3a6a86', 800, 'left');
      mono(ctx, val, lx + lw, y, clamp(ch0 * 0.17, 7, 10.5), done ? '#a97500' : '#8fa3b8', 800, 'right');
      var barY = y + ch0 * 0.10, barH = Math.max(5, ch0 * 0.10);
      rr(ctx, lx, barY, lw, barH, barH / 2);
      ctx.fillStyle = '#e9f2f8'; ctx.fill();
      rr(ctx, lx, barY, Math.max(barH, lw * k), barH, barH / 2);
      var gg = ctx.createLinearGradient(lx, 0, lx + lw, 0);
      gg.addColorStop(0, col[0]); gg.addColorStop(1, col[1]);
      ctx.fillStyle = gg; ctx.fill();
    }
    hbar(cy0 + ch0 * 0.26, kA, '넓이  m²', '×' + fmt2(showM * showM), ['#7fe3cf', '#2fbfa0']);
    hbar(cy0 + ch0 * 0.60, kV, '부피  m³', '×' + fmt2(showM * showM * showM), ['#8fd6ff', '#2f9fe0']);
    mtx(ctx, '판이 ' + fmt1(showM) + '배로 늘어나요', cx0 + cw0 * 0.5, cy0 + ch0 * 0.88,
      clamp(ch0 * 0.15, 7.5, 10.5), done ? '#a97500' : '#8fa3b8', 800, 'center', cw0 * 0.9, 7);

    /* 슬라이더 */
    var ty = sb.y + sb.h * 0.36, th = clamp(sb.h * 0.20, 3.5, 7);
    /* R7: 판이 좀은 568×320에서 슬라이더 배수 라벨(×1배)이 오른쪽 계기판의
       '판이 1배로 늘어나요' 글자 위에 겹쳤다 — 넓은 판(narrow 아님)에서 라벨이
       계기판 영역을 침범하면 계기판 왼쪽(장면 오른쪽 끝)으로 옮긴다 */
    var slTxt = '×' + fmt1(showM) + '배';
    var slSize = clamp(fb.h * 0.085, 9, 14);
    var slX = sb.x + sb.w;
    if (!narrow) {
      ctx.save();
      ctx.font = '900 ' + Math.round(slSize) + 'px ' + MONO;
      var slW = ctx.measureText(slTxt).width;
      ctx.restore();
      if (slX - slW < cx0 + cw0 - 1) slX = cx0 - 6;
    }
    mono(ctx, slTxt, slX, sb.y - clamp(fb.h * 0.05, 4, 8),
      slSize, done ? '#a97500' : '#2f5b7a', 900, 'right');
    rr(ctx, sb.x, ty - th / 2, sb.w, th, th / 2);
    var tg = ctx.createLinearGradient(sb.x, 0, sb.x + sb.w, 0);
    tg.addColorStop(0, '#dbe9f4'); tg.addColorStop(1, '#bcd8ea');
    ctx.fillStyle = tg; ctx.fill();
    var hx = A.sliderX(r, showM);
    rr(ctx, sb.x, ty - th / 2, Math.max(0, hx - sb.x), th, th / 2);
    var pg = ctx.createLinearGradient(sb.x, 0, hx, 0);
    pg.addColorStop(0, '#9ff0dd'); pg.addColorStop(1, '#2fbfa0');
    ctx.fillStyle = pg; ctx.fill();
    var MID = [0.5, 1, 1.5, 2, 2.5, 3];
    for (var i = 0; i < MID.length; i++) {
      var mx = A.sliderX(r, MID[i]);
      ctx.beginPath(); ctx.moveTo(mx, ty + th * 0.8); ctx.lineTo(mx, ty + th * 1.9);
      ctx.strokeStyle = 'rgba(90,120,150,.35)'; ctx.lineWidth = 1; ctx.stroke();
      mono(ctx, String(MID[i]), mx, ty + th * 2.9, clamp(sb.h * 0.30, 6.5, 9), '#9fb2c6', 800, 'center');
    }
    var kr = clamp(sb.h * 0.42, 7, 11);
    ctx.save(); ctx.globalAlpha = 0.18; dot(ctx, hx + 1, ty + 2, kr, '#22314a'); ctx.restore();
    dot(ctx, hx, ty, kr, '#fff');
    dot(ctx, hx, ty, kr * 0.72, done ? '#ffc53d' : (phase === 'bad' ? '#e2576f' : '#2fbfa0'));
    dot(ctx, hx, ty, kr * 0.3, 'rgba(255,255,255,.95)');
    if (phase === 'idle') {
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.28 * Math.sin(t * 3.4);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx, ty, kr * 1.6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  };

  function brains(phase, ok) { return phase === 'bad' ? '#ffe2e8' : ok; }
  function fmt1(v) { var s = (Math.round(v * 10) / 10).toFixed(1); return s.replace(/\.0$/, ''); }
  function fmt2(v) { var s = (Math.round(v * 100) / 100).toFixed(2); return s.replace(/0$/, '').replace(/\.0$/, ''); }

  /* ================================================================== ② */
  /* 닮음 조건 판정 — 삼각형 두 개와 표시                                     */
  function drawTriPair(ctx, r, st, opt) {
    opt = opt || {};
    var fb = figBox(r);
    var cond = st.cond || 'sss';
    var sides = st.sides || [[3, 4, 5], [6, 8, 10]];
    var lit = opt.phase === 'ok';
    var pad = { x: fb.x + fb.w * 0.03, y: fb.y + fb.h * 0.12, w: fb.w * 0.94, h: fb.h * 0.74 };
    var gw = Math.min(pad.w * 0.42, pad.h * 1.05), gap = Math.min(pad.w * 0.10, gw * 0.28);
    pad.x = pad.x + (pad.w - (gw * 2 + gap)) / 2;
    pad.w = gw * 2 + gap;
    var fs = clamp(r.h * 0.055, 8.5, 13);

    for (var k = 0; k < 2; k++) {
      var bx = pad.x + k * (gw + gap);
      /* R9: 두 닮은 삼각형은 크기가 달라야 한다 — 종전에는 둘 다 같은 크기라 '닮음'이 아니라 합동처럼 보였다.
         왼쪽 큰 삼각형(기준)과 같은 밑변 위에 오른쪽을 0.64배로 줄여 세운다 */
      var sc = k ? 0.64 : 1;
      var cx = bx + gw / 2, baseY = pad.y + pad.h * 0.90, sh = pad.h * 0.84 * sc;
      var P = {
        A: { x: cx + gw * 0.04 * sc, y: baseY - sh },
        B: { x: cx - gw * 0.46 * sc, y: baseY },
        C: { x: cx + gw * 0.44 * sc, y: baseY }
      };
      poly(ctx, [P.A, P.B, P.C]);
      var g = ctx.createLinearGradient(P.A.x, P.A.y, P.B.x, P.C.y);
      g.addColorStop(0, k ? 'rgba(255,248,226,.98)' : 'rgba(228,251,246,.98)');
      g.addColorStop(1, k ? 'rgba(255,231,172,.98)' : 'rgba(198,241,247,.98)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = lit ? '#d8a53c' : 'rgba(47,127,160,.85)';
      ctx.lineWidth = 2.2; ctx.stroke();
      if (lit) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,197,61,.85)'; ctx.shadowBlur = 14;
        ctx.strokeStyle = GOLD; ctx.stroke();
        ctx.restore();
      }
      var lbl = sides[k] || [3, 4, 5];
      /* 조건에 쓰인 정보만 적는다 — SSS는 세 변, SAS는 끼인 두 변(AB·AC)만,
         AA는 변 길이 없이 두 각만. 예전에는 SAS·AA에도 3·4·5 세 변을 다 적어
         SAS에서 3·4 사이가 90°인데 끼인각은 50°로 보이는 모순을 만들었다. */
      if (cond === 'sss') {
        mtx(ctx, String(lbl[2]), (P.B.x + P.C.x) / 2, baseY + fs * 1.3, fs, '#3a6a86', 900, 'center');
        mtx(ctx, String(lbl[0]), (P.A.x + P.B.x) / 2 - fs * 1.3, (P.A.y + P.B.y) / 2 + pad.h * 0.04 * sc, fs, '#3a6a86', 900, 'center');
        mtx(ctx, String(lbl[1]), (P.A.x + P.C.x) / 2 + fs * 1.3, (P.A.y + P.C.y) / 2 + pad.h * 0.04 * sc, fs, '#3a6a86', 900, 'center');
        tick(ctx, P.B, P.C, 2, '#c48d00', fs * 0.55);
        tick(ctx, P.A, P.B, 1, '#c48d00', fs * 0.55);
        tick(ctx, P.A, P.C, 3, '#c48d00', fs * 0.55);
      } else if (cond === 'sas') {
        mtx(ctx, String(lbl[0]), (P.A.x + P.B.x) / 2 - fs * 1.3, (P.A.y + P.B.y) / 2 + pad.h * 0.04 * sc, fs, '#3a6a86', 900, 'center');
        mtx(ctx, String(lbl[1]), (P.A.x + P.C.x) / 2 + fs * 1.3, (P.A.y + P.C.y) / 2 + pad.h * 0.04 * sc, fs, '#3a6a86', 900, 'center');
        tick(ctx, P.A, P.B, 2, '#c48d00', fs * 0.55);
        tick(ctx, P.A, P.C, 3, '#c48d00', fs * 0.55);
        angleArc(ctx, P.A, P.B, P.C, Math.min(gw, pad.h) * 0.22 * sc, '#7a5cf0', String(st.angle || 50) + '°', fs * 0.95);
      } else {
        angleArc(ctx, P.A, P.B, P.C, Math.min(gw, pad.h) * 0.22 * sc, '#7a5cf0', String((st.angles || [50, 60])[0]) + '°', fs * 0.95);
        angleArc(ctx, P.B, P.A, P.C, Math.min(gw, pad.h) * 0.26 * sc, '#c48d00', String((st.angles || [50, 60])[1]) + '°', fs * 0.95);
      }
      dot(ctx, P.A.x, P.A.y, 2.8, '#2f7fa0');
      dot(ctx, P.B.x, P.B.y, 2.8, '#2f7fa0');
      dot(ctx, P.C.x, P.C.y, 2.8, '#2f7fa0');
    }
    /* 사이 표시 */
    var ax = pad.x + gw + gap * 0.5, ay = pad.y + pad.h * 0.44;
    ctx.save();
    rr(ctx, ax - fs * 1.5, ay - fs * 0.95, fs * 3.0, fs * 1.9, fs * 0.8);
    ctx.fillStyle = lit ? 'rgba(255,246,214,.98)' : 'rgba(255,255,255,.95)';
    ctx.fill();
    ctx.strokeStyle = lit ? '#ffd98a' : 'rgba(190,216,232,.95)'; ctx.lineWidth = 1.4; ctx.stroke();
    mtx(ctx, '∽?', ax, ay, fs * 1.05, lit ? '#a97500' : '#8298b2', 900, 'center');
    ctx.restore();
    if (opt.phase === 'ok') {
      var name = cond === 'sss' ? 'SSS — 세 변의 비가 같다' : (cond === 'sas' ? 'SAS — 두 변의 비와 끼인각' : 'AA — 두 각이 같다');
      mtx(ctx, name, fb.x + fb.w * 0.5, fb.y + r.h * 0.045, clamp(r.h * 0.052, 8.5, 12.5), '#a97500', 900, 'center', fb.w * 0.94, 7);
    }
  }

  A.drawJudge = function (ctx, r, st, state) {
    drawTriPair(ctx, r, st, state || {});
  };

  /* ① 합동 판정 — 같은 크기 두 도형 */
  A.drawVerdict = function (ctx, r, st, state) {
    state = state || {};
    var fb = figBox(r);
    var ok = state.phase === 'ok';
    var s = Math.min(fb.h * 0.42, fb.w * 0.19);
    var cy = fb.y + fb.h * 0.56;
    plate(ctx, fb.x + fb.w * 0.29, cy, s, { a: '#eafcff', b: '#cdeef5', stroke: 'rgba(47,127,160,.85)' });
    plate(ctx, fb.x + fb.w * 0.66, cy, s, {
      a: ok ? '#fff6d6' : '#f6fdff', b: ok ? '#ffe9a8' : '#dcf2f6',
      stroke: ok ? '#d8a53c' : 'rgba(47,159,224,.85)', gem: ok ? 'rgba(255,255,255,.8)' : undefined
    });
    var fs = clamp(r.h * 0.055, 9, 13.5);
    mtx(ctx, '1', fb.x + fb.w * 0.29, cy + s * 0.78, fs, '#3a6a86', 900, 'center');
    mtx(ctx, '1', fb.x + fb.w * 0.66, cy + s * 0.78, fs, ok ? '#a97500' : '#3a6a86', 900, 'center');
    mtx(ctx, '닮음비 1 : 1', fb.x + fb.w * 0.475, fb.y + r.h * 0.11, clamp(r.h * 0.058, 9, 13.5), '#4f6484', 900, 'center');
    if (ok) {
      ctx.save();
      rr(ctx, fb.x + fb.w * 0.36, fb.y + r.h * 0.84, fb.w * 0.28, r.h * 0.14, 8);
      ctx.fillStyle = 'rgba(255,248,226,.98)'; ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.6; ctx.stroke();
      mtx(ctx, '= 합동', fb.x + fb.w * 0.5, fb.y + r.h * 0.91, clamp(r.h * 0.062, 9, 14), '#a97500', 900, 'center');
      ctx.restore();
    }
  };

  /* ================================================================== ③ */
  /* 넓이 게이지 · 부피 탱크                                                  */
  /* ================================================================== */
  A.drawGauge = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var fb = contentBox(figBox(r), 2.2);
    var mode = st.mode || 'area';
    var pr = String(st.ratio || '2:3').split(':');
    var a = parseFloat(pr[0]) || 2, b = parseFloat(pr[1]) || 3;
    var k = (mode === 'area-rev') ? 1.2 : (b / a);
    var done = phase === 'ok';
    var top = fb.y + fb.h * 0.16;
    var floorY = fb.y + fb.h * 0.84;
    /* 작은 판과 큰 판이 서로 가리지 않게 — 두 판이 차지할 폭(0.04~0.55)과 사이
       간격을 먼저 잡고, 그 안에 들어가는 크기로 판을 줄인다. 종전에는 큰 판이
       작은 판의 절반을 덮어 '닮음비 → 넓이비' 비교가 그림에서 읽히지 않았다. */
    var gapW = fb.w * 0.025;
    var baseS = Math.min((floorY - top) * 0.72, fb.w * 0.19, (fb.w * 0.51 - gapW) / (1.3 * (1 + k)));
    var s2 = baseS * k;
    if (1.03 * s2 > floorY - top) { var zf = (floorY - top) / (1.03 * s2); baseS *= zf; s2 *= zf; }
    var cxS = fb.x + fb.w * 0.04 + baseS * 0.65;
    var cxB = cxS + baseS * 0.65 + gapW + s2 * 0.65;
    var cy = floorY - baseS * 0.52;

    plate(ctx, cxS, cy, baseS, { a: '#eafcff', b: '#cdeef5', stroke: 'rgba(47,127,160,.8)' });
    mtx(ctx, pr[0], cxS, floorY + baseS * 0.18, clamp(r.h * 0.062, 9, 14), '#3a6a86', 900, 'center');

    var bigCy = floorY - s2 * 0.52;
    if (done) {
      ctx.save();
      var rg = ctx.createRadialGradient(cxB, bigCy, 0, cxB, bigCy, s2 * 1.8);
      rg.addColorStop(0, 'rgba(255,238,170,.85)'); rg.addColorStop(1, 'rgba(255,238,170,0)');
      ctx.fillStyle = rg; ctx.fillRect(fb.x, top - 8, fb.w * 0.56, floorY - top + 16);
      ctx.restore();
    }
    plate(ctx, cxB, bigCy, s2, {
      a: done ? '#fff6d6' : '#f3feff', b: done ? '#ffe9a8' : '#dcf4f8',
      stroke: done ? '#d8a53c' : (phase === 'bad' ? '#e2576f' : 'rgba(47,159,224,.8)'),
      gem: done ? 'rgba(255,255,255,.8)' : undefined
    });
    mtx(ctx, pr[1], cxB, floorY + baseS * 0.18, clamp(r.h * 0.062, 9, 14), done ? '#a97500' : '#3a6a86', 900, 'center');
    /* area-rev(넓이비 25:36 → 닮음비)에서는 주어진 비가 닮음비가 아니라 넓이비 */
    mtx(ctx, (mode === 'area-rev' ? '넓이비 ' : '닮음비 ') + (st.ratio || '2:3'), (cxS + cxB) / 2, fb.y + r.h * 0.06, clamp(r.h * 0.05, 8.5, 12), '#7d8da6', 800, 'center');

    /* 계기 — 넓이 반원 / 부피 탱크 */
    var gx0 = fb.x + fb.w * 0.56, gw0 = fb.w * 0.42;
    var gh = floorY - top, gy = top;
    var isVol = mode === 'volume';
    var fillK = done ? (isVol ? clamp(Math.pow(b / a, 3) / 8, 0.18, 1) : (mode === 'area-rev' ? 0.5 : clamp(Math.pow(b / a, 2) / 9, 0.14, 1))) : 0.12;
    var fs = clamp(r.h * 0.055, 8, 12);
    var cw2 = Math.min(gw0 * 0.44, 56);
    var cxg = gx0 + gw0 * 0.48;
    ctx.save();
    if (isVol) {
      var tx0 = cxg - cw2 / 2;
      ctx.beginPath();
      ctx.moveTo(tx0, gy); ctx.lineTo(tx0, gy + gh * 0.88);
      ctx.quadraticCurveTo(cxg, gy + gh * 0.88 + cw2 * 0.22, tx0 + cw2, gy + gh * 0.88);
      ctx.lineTo(tx0 + cw2, gy);
      ctx.closePath();
      ctx.fillStyle = '#f6fbff'; ctx.fill();
      ctx.strokeStyle = 'rgba(47,127,160,.45)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tx0, gy); ctx.lineTo(tx0, gy + gh * 0.88);
      ctx.quadraticCurveTo(cxg, gy + gh * 0.88 + cw2 * 0.22, tx0 + cw2, gy + gh * 0.88);
      ctx.lineTo(tx0 + cw2, gy);
      ctx.closePath(); ctx.clip();
      var wg = ctx.createLinearGradient(0, gy + gh * (1 - fillK), 0, gy + gh);
      wg.addColorStop(0, '#9ff0dd'); wg.addColorStop(1, '#1f9fd0');
      ctx.fillStyle = wg;
      ctx.fillRect(tx0, gy + gh * (1 - fillK), cw2, gh * fillK + 6);
      ctx.restore();
      mono(ctx, '부피', cxg, gy - fs * 0.9, fs, '#3a6a86', 800, 'center');
      if (done) mtx(ctx, '×' + fmt2(Math.pow(b / a, 3)) + '배', cxg, gy + gh * 0.88 + cw2 * 0.4 + fs, fs * 1.05, '#a97500', 900, 'center');
    } else {
      var rad = Math.min(gw0 * 0.26, gh * 0.66), cyg = gy + gh * 0.80;
      ctx.strokeStyle = 'rgba(47,127,160,.26)'; ctx.lineWidth = Math.max(6, rad * 0.22);
      ctx.beginPath(); ctx.arc(cxg, cyg, rad, Math.PI, Math.PI * 2); ctx.stroke();
      var ang = Math.PI + Math.PI * clamp(fillK, 0, 1);
      ctx.strokeStyle = done ? '#2fbfa0' : 'rgba(143,240,221,.85)'; ctx.lineWidth = Math.max(6, rad * 0.22);
      ctx.beginPath(); ctx.arc(cxg, cyg, rad, Math.PI, ang); ctx.stroke();
      var nx = cxg + Math.cos(ang) * rad * 0.8, ny = cyg + Math.sin(ang) * rad * 0.8;
      ctx.strokeStyle = done ? '#a97500' : '#7d8da6'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cxg, cyg); ctx.lineTo(nx, ny); ctx.stroke();
      dot(ctx, cxg, cyg, 4, done ? '#c48d00' : '#7d8da6');
      mono(ctx, '넓이', cxg, gy - fs * 0.9, fs, '#3a6a86', 800, 'center');
      if (done) mtx(ctx, '×' + fmt2(mode === 'area-rev' ? 1.44 : Math.pow(b / a, 2)) + '배', cxg, cyg + rad * 0.35 + fs * 1.1, fs * 1.05, '#a97500', 900, 'center');
    }
    ctx.restore();

    if (done) {
      var card = null;
      (st.cards || []).forEach(function (c) { if (c.ok) card = c; });
      var cap = mode === 'volume' ? '부피비 ' : (mode === 'area-rev' ? '닮음비 ' : '넓이비 ');
      mtx(ctx, cap + (card ? card.label : ''), fb.x + fb.w * 0.295, fb.y + r.h * 0.135,
        clamp(r.h * 0.065, 9, 14.5), '#a97500', 900, 'center', fb.w * 0.55, 7);
    } else if (phase === 'bad') {
      mtx(ctx, '게이지가 어긋났어요', fb.x + fb.w * 0.295, fb.y + r.h * 0.135,
        clamp(r.h * 0.052, 8, 12), ROSE, 900, 'center');
    }
  };

  /* ================================================================== ④ */
  /* 직각 브리지 — 세 변 조립                                                 */
  /* ================================================================== */
  A.drawBridge = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var fb = figBox(r);
    var sides = (st.sides || [3, 4, null]).slice();
    var unit = st.unit || '';
    var filled = (state.pick !== undefined && state.pick !== -1 && phase !== 'idle')
      ? (st.cards || [])[state.pick] : null;
    /* 빈 자리(또는 판별 문제의 빗변 자리)에 고른 카드를 끼운다 — 판별 문제는 sides에
       null이 없어 지금까지 고른 카드가 끼워지지 않았고, 오답을 고른 순간 빗변 자리에
       정답(가장 긴 변 6)이 드러나 버렸다 */
    var slotIdx = (st.classify && phase !== 'idle') ? 2 : -1;
    if (slotIdx < 0) {
      for (var si = 0; si < 3; si++) if (sides[si] === null) { slotIdx = si; break; }
    }
    var show = sides.slice();
    if (filled && slotIdx >= 0) show[slotIdx] = filled.v;
    var A0 = show[0], B0 = show[1], C0 = show[2];
    /* 판별 문제는 빗변 자리를 '?'로 남긴다 */
    var slotC = (C0 === null) || (st.classify && phase === 'idle');
    var shownC = (st.classify && phase === 'idle') ? null : C0;

    var deckY0 = fb.y + fb.h * 0.20;
    var deckH = Math.max(8, fb.h * 0.062);
    var gorgeTop = deckY0 - fb.h * 0.02, gorgeBot = fb.y + fb.h * 0.98;
    var clw = Math.max(18, fb.w * 0.13);

    /* 계곡 */
    ctx.save();
    var ggr = ctx.createLinearGradient(0, gorgeTop, 0, gorgeBot);
    ggr.addColorStop(0, 'rgba(198,238,255,.7)'); ggr.addColorStop(1, 'rgba(120,205,220,.35)');
    ctx.fillStyle = ggr;
    ctx.fillRect(fb.x + clw * 0.7, gorgeTop, fb.w - clw * 1.4, gorgeBot - gorgeTop);
    for (var q = 0; q < 5; q++) {
      var cxp = fb.x + clw * 0.9 + (fb.w - clw * 1.8) * (0.12 + q * 0.19);
      shard(ctx, cxp, gorgeBot, (fb.w - clw * 1.8) * 0.11, (gorgeBot - gorgeTop) * (0.26 + (q % 3) * 0.11), q % 2 ? 'gold' : 'mint');
    }
    var fog2 = ctx.createLinearGradient(0, gorgeBot - (gorgeBot - gorgeTop) * 0.4, 0, gorgeBot);
    fog2.addColorStop(0, 'rgba(226,252,255,0)'); fog2.addColorStop(1, 'rgba(226,252,255,.55)');
    ctx.fillStyle = fog2;
    ctx.fillRect(fb.x + clw * 0.7, gorgeBot - (gorgeBot - gorgeTop) * 0.4, fb.w - clw * 1.4, (gorgeBot - gorgeTop) * 0.4);
    ctx.restore();
    rock(ctx, fb.x - clw * 0.1, gorgeTop, clw, gorgeBot - gorgeTop, false);
    rock(ctx, fb.x + fb.w - clw * 0.9, gorgeTop, clw, gorgeBot - gorgeTop, true);

    /* 직각 삼자리 — 상판 아래에 매달린다. A(왼쪽 위) B(오른쪽 위) C(오른쪽 아래) */
    var aN = Math.abs(A0) || 3, bN = Math.abs(B0) || 4;
    var legScale = Math.min((fb.w * 0.52) / Math.max(1, aN), (fb.h * 0.66) / Math.max(1, bN));
    var Aw = aN * legScale, Bh = bN * legScale;
    var ax = fb.x + fb.w * 0.50 - Aw / 2;
    var P = { A: { x: ax, y: deckY0 }, B: { x: ax + Aw, y: deckY0 }, C: { x: ax + Aw, y: deckY0 + Bh } };
    /* 직각이 아닌 삼각형 판별(4·5·6)의 정답 화면 — 직각 틀에 빗변을 끼워 '가장 긴 변² ≠
       나머지 두 변의 제곱의 합'이라 해 놓고 직각삼각형 모양으로 보이면 그림과 판정이
       어긋난다. 실제 세 변 길이로 예각(또는 둔각) 삼각형 좌표를 계산해 그린다. */
    if (st.classify && phase === 'ok') {
      var sAB = aN, sBC = bN, sAC = Math.abs(C0) || 1;
      var cosB = clamp((sAB * sAB + sBC * sBC - sAC * sAC) / (2 * sAB * sBC), -1, 1);
      var sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
      var x0r = Math.min(-sAB, -sBC * cosB, 0), x1r = Math.max(-sAB, -sBC * cosB, 0);
      var wW = Math.max(0.001, x1r - x0r), wH = Math.max(0.001, sBC * sinB);
      var ns = Math.min(fb.w * 0.52 / wW, fb.h * 0.66 / wH);
      var ox = fb.x + fb.w * 0.50 - ((x0r + x1r) / 2) * ns;   /* B를 원점(0,0)에 둔 좌표 → 화면 좌표 */
      P = {
        A: { x: ox - sAB * ns, y: deckY0 },
        B: { x: ox, y: deckY0 },
        C: { x: ox - sBC * cosB * ns, y: deckY0 + sBC * sinB * ns }
      };
      Aw = sAB * ns; Bh = wH * ns;
    }

    /* 세 변 — 빔 */
    function beam(p, q, label, isSlot, idx) {
      var okAll = phase === 'ok';
      var wdt = Math.max(6, fb.h * 0.052);
      ctx.save();
      ctx.lineCap = 'round';
      if (isSlot) {
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = phase === 'idle' ? '#d8a53c' : '#e2576f';
        ctx.lineWidth = Math.max(2.4, wdt * 0.42);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      } else {
        var grd = ctx.createLinearGradient(p.x, p.y, q.x, q.y);
        grd.addColorStop(0, okAll ? '#ffe6a0' : BRASS);
        grd.addColorStop(1, okAll ? '#d8a53c' : BRASS_D);
        ctx.strokeStyle = grd; ctx.lineWidth = wdt;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = wdt * 0.3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      ctx.restore();
      var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      var nx = -(q.y - p.y), ny = (q.x - p.x);
      var L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      var off = Math.max(16, wdt * 1.3) * (idx === 2 ? 1 : 1);
      var lx = mx + nx * off, ly = my + ny * off;
      var isMissing = (label === null || label === undefined);
      var txt2 = isMissing ? '?' : (label + unit);
      var fsL = clamp(fb.h * 0.085, 9, 16);
      ctx.save();
      var tw2 = fsL * (String(txt2).length * 0.74) + 14;
      rr(ctx, lx - tw2 / 2, ly - fsL * 0.86, tw2, fsL * 1.72, 7);
      ctx.fillStyle = isMissing ? (phase === 'idle' ? 'rgba(255,247,224,.99)' : 'rgba(255,240,244,.99)') : 'rgba(255,255,255,.97)';
      ctx.fill();
      ctx.strokeStyle = isMissing ? (phase === 'idle' ? '#ffd166' : '#ffc2cd') : 'rgba(200,170,110,.75)';
      ctx.lineWidth = 1.8; ctx.stroke();
      mtx(ctx, txt2, lx, ly, fsL, isMissing ? (phase === 'idle' ? '#a97500' : '#c23a55') : '#5a3f08', 900, 'center');
      ctx.restore();
      /* 빈 자리 반짝 */
      if (isMissing && phase === 'idle') {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 3.6);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.restore();
      }
    }
    beam(P.A, P.C, slotC ? null : shownC, slotC, 2);
    beam(P.A, P.B, A0, A0 === null, 0);
    beam(P.B, P.C, B0, B0 === null, 1);

    /* 직각 표시 */
    if (phase === 'ok' && !st.classify) {
      rightMark(ctx, P.B, P.A, P.C, Math.min(Aw, Bh) * 0.18, '#c48d00');
      ctx.save();
      ctx.shadowColor = 'rgba(255,197,61,.9)'; ctx.shadowBlur = 16;
      ctx.strokeStyle = 'rgba(255,197,61,.95)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(P.A.x, P.A.y); ctx.lineTo(P.B.x, P.B.y); ctx.lineTo(P.C.x, P.C.y); ctx.stroke();
      ctx.restore();
    }

    /* 판정 띠 */
    if (phase === 'ok' || phase === 'bad') {
      var okAll = phase === 'ok';
      var l1 = Math.abs(A0 || 0), l2 = Math.abs(B0 || 0), l3 = Math.abs(shownC || C0 || 0);
      var hyp = Math.max(l1, l2, l3);
      var sum2 = l1 * l1 + l2 * l2 + l3 * l3 - hyp * hyp;
      var msg;
      if (okAll) {
        msg = st.classify
          ? ('가장 긴 변 ' + hyp + '² = ' + (hyp * hyp) + '  ≠  나머지 두 변의 제곱의 합 ' + sum2)
          : (Math.min(l1, l2) + '² + ' + Math.max(l1, l2) + '² = ' + sum2 + ' = ' + hyp + '²');
      } else if (st.classify) {
        /* 오답을 빗변 자리에 놓았을 때는 고른 수가 아니라 '가장 긴 변부터 놓으라'는 안내를 준다 */
        var longest = 0;
        for (var li = 0; li < sides.length; li++) if (sides[li] !== null && sides[li] > longest) longest = sides[li];
        var eul = (longest % 10 === 0 || [1, 3, 6, 7, 8].indexOf(longest % 10) >= 0) ? '을' : '를';
        msg = '가장 긴 변 ' + longest + eul + ' 빗변 자리에 놓아야 해요';
      } else {
        msg = l1 + '²+' + l2 + '² = ' + (l1 * l1 + l2 * l2) + '  vs  ' + l3 + '² = ' + (l3 * l3);
      }
      var title = okAll ? (st.classify ? '직각삼각형이 아니에요' : '다리가 곧게 섰어요') : '다리가 꺾였어요';
      ctx.save();
      var bx2 = fb.x + fb.w * 0.5, by2 = fb.y + fb.h * 0.94;
      var bw2 = Math.min(fb.w * 0.92, 340), bh2 = clamp(fb.h * 0.17, 17, 32);
      rr(ctx, bx2 - bw2 / 2, by2 - bh2 / 2, bw2, bh2, bh2 * 0.34);
      ctx.fillStyle = okAll ? 'rgba(255,251,235,.98)' : 'rgba(255,244,246,.98)';
      ctx.fill();
      ctx.strokeStyle = okAll ? '#ffd98a' : '#ffc2cd'; ctx.lineWidth = 1.8; ctx.stroke();
      mtx(ctx, title + ' · ' + msg, bx2, by2, clamp(bh2 * 0.42, 8, 12), okAll ? '#a97500' : '#c23a55', 900, 'center', bw2 - 14, 7);
      ctx.restore();
    } else {
      mtx(ctx, st.classify ? '가장 긴 변을 빗변 자리에 놓으세요' : '빈 자리에 변 카드를 넣으세요',
        fb.x + fb.w * 0.5, fb.y + fb.h * 0.035, clamp(r.h * 0.046, 8, 11.5), '#7d8da6', 800, 'center', fb.w * 0.9, 7);
    }
  };

  /* ================================================================== ⑤ */
  /* 평행선 비 채우기                                                        */
  /* ================================================================== */
  A.drawFill = function (ctx, r, st, state) {
    state = state || {};
    var phase = state.phase || 'idle';
    var fb = figBox(r);
    var filled = (state.pick !== undefined && state.pick !== -1 && phase !== 'idle') ? (st.cards || [])[state.pick] : null;
    var known = (st.known || [2, 3, 4]).slice();
    var ans = filled ? filled.v : null;
    var pw2 = Math.min(fb.w * 0.62, fb.h * 1.15);
    var pad = { x: fb.x + (fb.w - pw2) / 2, y: fb.y + fb.h * 0.14, w: pw2, h: fb.h * 0.74 };
    var Apex = { x: pad.x + pad.w * 0.5, y: pad.y };
    var BL = { x: pad.x, y: pad.y + pad.h };
    var BR = { x: pad.x + pad.w, y: pad.y + pad.h };
    var t1 = 0.46;
    var DL = { x: lerp(Apex.x, BL.x, t1), y: lerp(Apex.y, BL.y, t1) };
    var DR = { x: lerp(Apex.x, BR.x, t1), y: lerp(Apex.y, BR.y, t1) };

    poly(ctx, [Apex, BL, BR]);
    var g = ctx.createLinearGradient(0, pad.y, 0, pad.y + pad.h);
    g.addColorStop(0, 'rgba(228,251,247,.92)'); g.addColorStop(1, 'rgba(198,238,250,.92)');
    ctx.fillStyle = g; ctx.fill();
    ctx.save();
    ctx.strokeStyle = phase === 'ok' ? '#c48d00' : 'rgba(47,127,160,.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(DL.x, DL.y); ctx.lineTo(DR.x, DR.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(BL.x, BL.y); ctx.lineTo(BR.x, BR.y); ctx.stroke();
    ctx.restore();
    /* 평행 표시 */
    [[DL, DR], [BL, BR]].forEach(function (e) {
      var mx = (e[0].x + e[1].x) / 2, my = (e[0].y + e[1].y) / 2;
      ctx.save();
      ctx.strokeStyle = '#c48d00'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 4, my - 5); ctx.lineTo(mx + 2, my + 5);
      ctx.moveTo(mx + 2, my - 5); ctx.lineTo(mx + 8, my + 5); ctx.stroke();
      ctx.restore();
    });
    var fs = clamp(r.h * 0.070, 10, 16);
    /* 왼쪽 광선 — 2, 3 */
    mtx(ctx, String(known[0]), (Apex.x + DL.x) / 2 - fs * 1.5, (Apex.y + DL.y) / 2, fs, '#3a6a86', 900, 'center');
    mtx(ctx, String(known[1]), (DL.x + BL.x) / 2 - fs * 1.5, (DL.y + BL.y) / 2, fs, '#3a6a86', 900, 'center');
    /* 오른쪽 광선 — 4, x */
    mtx(ctx, String(known[2]), (Apex.x + DR.x) / 2 + fs * 1.5, (Apex.y + DR.y) / 2, fs, '#3a6a86', 900, 'center');
    var sc = { x: (DR.x + BR.x) / 2 + fs * 1.35, y: (DR.y + BR.y) / 2 };
    var isOk = phase === 'ok';
    ctx.save();
    var tw = fs * 1.75, thh = fs * 1.75;
    rr(ctx, sc.x - tw / 2, sc.y - thh / 2, tw, thh, 7);
    ctx.fillStyle = isOk ? 'rgba(255,251,235,.99)' : 'rgba(255,248,228,.99)';
    ctx.fill();
    ctx.strokeStyle = isOk ? '#ffd98a' : '#ffd166'; ctx.lineWidth = 1.8; ctx.stroke();
    if (!isOk) { ctx.globalAlpha = 0.35 + 0.3 * Math.sin((state.t || 0) * 3.6); ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    mtx(ctx, ans === null ? 'x' : String(ans), sc.x, sc.y, fs, isOk ? '#a97500' : '#8a6100', 900, 'center');
    /* 비 표시 */
    mtx(ctx, (st.ratio || '2:3'), fb.x + fb.w * 0.5, fb.y + fb.h * 0.055, clamp(r.h * 0.05, 8, 12), '#4f6484', 900, 'center');
  };

  /* 길이·둘레 값 고르기                                                     */
  A.drawValue = function (ctx, r, st, state) {
    state = state || {};
    var phase = state.phase || 'idle';
    var fb = figBox(r);
    var v = st.visual || 'perimeter';
    var fs = clamp(r.h * 0.055, 9, 13.5);
    if (v === 'perimeter') {
      var s = Math.min(fb.h * 0.36, fb.w * 0.16);
      var cy = fb.y + fb.h * 0.58;
      plate(ctx, fb.x + fb.w * 0.24, cy, s, { a: '#eafcff', b: '#cdeef5', stroke: 'rgba(47,127,160,.85)' });
      var s2 = Math.min(s * 1.6, fb.h * 0.58);
      plate(ctx, fb.x + fb.w * 0.62, cy - (s2 - s) * 0.35, s2, {
        a: phase === 'ok' ? '#fff6d6' : '#f4feff', b: phase === 'ok' ? '#ffe9a8' : '#dcf4f8',
        stroke: phase === 'ok' ? '#d8a53c' : 'rgba(47,159,224,.85)', gem: phase === 'ok' ? 'rgba(255,255,255,.8)' : undefined
      });
      function vbadge(text, x, y, color) {
        var w = fs * (String(text).length * 0.92) + 12;
        ctx.save();
        rr(ctx, x - w / 2, y - fs * 0.88, w, fs * 1.76, 7);
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
        ctx.strokeStyle = 'rgba(190,216,232,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
        mtx(ctx, text, x, y, fs, color, 900, 'center');
      }
      vbadge('둘레 ' + (st.smallP || 12), fb.x + fb.w * 0.24, cy + s * 0.86 + 2, '#3a6a86');
      vbadge('둘레 ?', fb.x + fb.w * 0.62, cy + s2 * 0.80 + 2, phase === 'ok' ? '#a97500' : '#607690');
      mtx(ctx, '닮음비 ' + (st.ratio || '3:5'), fb.x + fb.w * 0.45, fb.y + r.h * 0.10, clamp(r.h * 0.056, 9, 13), '#4f6484', 900, 'center');
      if (phase === 'ok') {
        var c = null; (st.cards || []).forEach(function (x) { if (x.ok) c = x; });
        mtx(ctx, '둘레 ' + (c ? c.label : '20'), fb.x + fb.w * 0.45, fb.y + r.h * 0.90, clamp(r.h * 0.058, 9, 13.5), '#a97500', 900, 'center');
      }
      return;
    }
    /* 중점연결선 */
    var pw3 = Math.min(fb.w * 0.60, fb.h * 1.25);
    var pad = { x: fb.x + (fb.w - pw3) / 2, y: fb.y + fb.h * 0.18, w: pw3, h: fb.h * 0.66 };
    var A = { x: pad.x + pad.w * 0.5, y: pad.y };
    var B = { x: pad.x, y: pad.y + pad.h };
    var C = { x: pad.x + pad.w, y: pad.y + pad.h };
    poly(ctx, [A, B, C]);
    var g = ctx.createLinearGradient(A.x, A.y, B.x, C.y);
    g.addColorStop(0, 'rgba(230,252,248,.96)'); g.addColorStop(1, 'rgba(200,238,250,.96)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(47,127,160,.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    var M1 = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    var M2 = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = phase === 'ok' ? '#c48d00' : '#7a5cf0'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(M1.x, M1.y); ctx.lineTo(M2.x, M2.y); ctx.stroke();
    ctx.restore();
    dot(ctx, M1.x, M1.y, 3.8, '#fff'); dot(ctx, M1.x, M1.y, 2.4, '#7a5cf0');
    dot(ctx, M2.x, M2.y, 3.8, '#fff'); dot(ctx, M2.x, M2.y, 2.4, '#7a5cf0');
    mtx(ctx, String(st.base || 10), (B.x + C.x) / 2, C.y + fs * 1.25, fs, '#3a6a86', 900, 'center');
    var c2 = null; (st.cards || []).forEach(function (x) { if (x.ok) c2 = x; });
    if (phase === 'ok') {
      ctx.save();
      var tw = fs * 1.8;
      rr(ctx, (M1.x + M2.x) / 2 - tw / 2, (M1.y + M2.y) / 2 - fs * 1.9 - fs * 0.9, tw, fs * 1.8, 7);
      ctx.fillStyle = 'rgba(255,251,235,.99)'; ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      mtx(ctx, String(c2 ? c2.label : '5'), (M1.x + M2.x) / 2, (M1.y + M2.y) / 2 - fs * 1.9, fs, '#a97500', 900, 'center');
    } else {
      mtx(ctx, '?', (M1.x + M2.x) / 2, (M1.y + M2.y) / 2 - fs * 1.4, fs, '#8a6100', 900, 'center');
    }
    mtx(ctx, '중점연결선', pad.x + pad.w * 0.30, fb.y + r.h * 0.06, clamp(r.h * 0.046, 8, 11.5), '#7d8da6', 800, 'center');
  };

  /* ---------------------------------------------------------- 선택 카드 */
  A.drawOptions = function (ctx, r, opts, state) {
    state = state || {};
    var n = opts.length;
    if (!n) return [];
    var gap = Math.max(5, r.w * 0.012);
    var vertical = (n > 3 && r.w < 330) || (r.w < 210 && n > 2);
    var boxes = [];
    var pick = state.pick, phase = state.phase || 'idle';
    for (var i = 0; i < n; i++) {
      var o = opts[i];
      var card;
      if (vertical) {
        var ch = (r.h - gap * (n - 1)) / n;
        card = { x: r.x, y: r.y + i * (ch + gap), w: r.w, h: ch };
      } else {
        var cw = (r.w - gap * (n - 1)) / n;
        card = { x: r.x + i * (cw + gap), y: r.y, w: cw, h: r.h };
      }
      var st2 = 'idle';
      if (pick === i) st2 = phase === 'ok' ? 'ok' : (phase === 'bad' ? 'bad' : 'idle');
      /* 맞는 카드 표시는 두 번 틀려 정답을 공개할 때(state.reveal)만 — 첫 오답에서는
         맞는 카드가 초록으로 보이지 않게 한다 */
      if (phase !== 'idle' && o.ok && state.reveal) st2 = 'ok';
      drawOptionCard(ctx, card, o, st2, i, i === state.focus);
      boxes.push({ id: 'opt', i: i, x: card.x, y: card.y, w: card.w, h: card.h });
    }
    return boxes;
  };

  function drawOptionCard(ctx, c, o, state, i, focused) {
    var pad = Math.max(3, c.h * 0.08);
    ctx.save();
    if (state === 'bad') { ctx.translate(Math.sin(Date.now() / 40) * 1.6, 0); }
    rr(ctx, c.x, c.y, c.w, c.h, Math.min(12, c.h * 0.28));
    var g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff9'); g.addColorStop(1, '#e2faf1'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff7f8'); g.addColorStop(1, '#ffe9ee'); }
    else { g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff7e6'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#ffc2cd' : (focused ? '#7fc4e8' : '#ffe0a8'));
    ctx.lineWidth = focused && state === 'idle' ? 2.4 : 1.8; ctx.stroke();
    var bs = Math.min(c.h * 0.42, c.w * 0.16, 22);
    var bx = c.x + pad + bs * 0.5, by = c.y + c.h / 2;
    ctx.beginPath(); ctx.arc(bx, by, bs / 2, 0, Math.PI * 2);
    ctx.fillStyle = state === 'ok' ? '#2fbfa0' : (state === 'bad' ? '#e2576f' : '#ffffff');
    ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#ffc2cd' : '#ffd98a');
    ctx.lineWidth = 1.4; ctx.stroke();
    mono(ctx, String(i + 1), bx, by + 0.5, bs * 0.58, state === 'idle' ? '#a97500' : '#fff', 900, 'center');
    var tx = c.x + pad * 2 + bs;
    var tw = c.w - (tx - c.x) - pad;
    var label = String(o.label);
    var lines = label.split(' — ');
    if (lines.length > 1) {
      var head = lines[0], sub = lines[1];
      /* '닮음 — SSS (세 변의 비)' → 큰 글씨 '닮음 — SSS', 작은 글씨 '(세 변의 비)' — 조건 이름이 먼저 눈에 들어오게 */
      var pm = sub.match(/^(.*?)\s*(\(.*\))\s*$/);
      if (pm) { head = head + ' — ' + pm[1]; sub = pm[2]; }
      mtx(ctx, head, tx + tw / 2, c.y + c.h * 0.36, clamp(c.h * 0.30, 9, 15), state === 'ok' ? '#0f7f6a' : (state === 'bad' ? '#c23a55' : INK), 900, 'center', tw - 4, 7);
      mtx(ctx, sub, tx + tw / 2, c.y + c.h * 0.70, clamp(c.h * 0.23, 7.5, 11.5), state === 'ok' ? '#2f8a72' : (state === 'bad' ? '#c86a7c' : SOFT), 700, 'center', tw - 4, 6.5);
    } else {
      mtx(ctx, label, tx + tw / 2, c.y + c.h / 2, clamp(c.h * 0.32, 9.5, 16), state === 'ok' ? '#0f7f6a' : (state === 'bad' ? '#c23a55' : INK), 900, 'center', tw - 4, 7);
    }
    if (state === 'ok') {
      ctx.save();
      ctx.strokeStyle = 'rgba(47,191,160,.9)'; ctx.lineWidth = 2;
      ctx.beginPath();
      var cxk = c.x + c.w - pad - bs * 0.5, cyk = c.y + c.h / 2;
      ctx.moveTo(cxk - bs * 0.22, cyk); ctx.lineTo(cxk - bs * 0.04, cyk + bs * 0.18); ctx.lineTo(cxk + bs * 0.26, cyk - bs * 0.2);
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------- 도면 워터마크 */
  A.drawBlueprint = function (ctx, r, t) {
    var fb = figBox(r);
    var cx = fb.x + fb.w * 0.5, cy = fb.y + fb.h * 0.5;
    var rad = Math.min(fb.w, fb.h) * 0.46;
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#2f8fa0';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(cx - rad, cy + rad * 0.5); ctx.lineTo(cx + rad * 0.4, cy + rad * 0.5);
    ctx.lineTo(cx + rad * 0.4, cy - rad * 0.2);
    ctx.stroke();
    ctx.restore();
  };

  /* ---------------------------------------------------------- 파티클 */
  A.drawDust = function (ctx, list, t) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var k = 1 - p.t / p.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k) * 0.9;
      ctx.fillStyle = p.color || '#ffd166';
      ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t - 40 * p.t * p.t, Math.max(0.4, p.r * k), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  };

  A.spark = function (S, x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 120;
      S.dust.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        r: 1.4 + Math.random() * 2.8, t: 0, dur: 0.5 + Math.random() * 0.5, color: color || '#ffd166'
      });
    }
  };

  /* --------------------------------------------------------------- 타이틀 */
  A.drawTitle = function (ctx, w, h, t) {
    var im = A.bg.wide, ok = A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih);
      var dw = iw * s, dh = ih * s;
      ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#cdeeff'); g.addColorStop(1, '#e6fbef');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    var ov = ctx.createLinearGradient(0, 0, 0, h);
    ov.addColorStop(0, 'rgba(255,255,255,.10)');
    ov.addColorStop(0.55, 'rgba(255,255,255,.04)');
    ov.addColorStop(1, 'rgba(16,52,58,.34)');
    ctx.fillStyle = ov; ctx.fillRect(0, 0, w, h);

    /* 슬라이더로 커지는 크리스털 판 — 이 단원의 시그니처 */
    var small = h >= 260;
    var base = Math.min(w * (small ? 0.105 : 0.13), h * (small ? 0.20 : 0.26));
    var m = 1 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.85));
    var bigX = w * (small ? 0.56 : 0.52), cy = h * (small ? 0.48 : 0.44);
    if (small) {
      plate(ctx, w * 0.36, cy + base * 0.22, base, { a: 'rgba(255,255,255,.92)', b: 'rgba(210,246,255,.9)', stroke: 'rgba(255,255,255,.98)' });
    }
    plate(ctx, bigX, cy + base * 0.22 - (base * m - base) * 0.55, base * (small ? m : m * 0.9),
      { a: 'rgba(255,250,225,.95)', b: 'rgba(255,222,140,.95)', stroke: 'rgba(255,255,255,.98)' });
    /* 슬라이더 막대 */
    ctx.save();
    var sy = h * 0.72;
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(2, h * 0.006);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.30, sy); ctx.lineTo(w * 0.70, sy); ctx.stroke();
    var hx = w * 0.30 + (w * 0.40) * ((m - 1) / 0.45);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(hx, sy, Math.max(4, h * 0.012), 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* 브리지 — 오른쪽 위 */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = Math.max(1.6, h * 0.005);
    var bx = w * 0.63, byy = h * 0.30, bw2 = w * 0.22, bh2 = h * 0.13;
    ctx.beginPath();
    ctx.moveTo(bx, byy); ctx.lineTo(bx + bw2, byy);
    ctx.lineTo(bx + bw2, byy + bh2);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, byy); ctx.lineTo(bx + bw2, byy + bh2); ctx.stroke();
    ctx.restore();

    /* 캐릭터 */
    var bob = Math.sin(t * 1.6) * 4;
    sprite(ctx, A.spr.keeper, w * 0.13, h * 0.905 + bob, h * 0.27, 1, false);
    sprite(ctx, A.spr.colossus, w * 0.87, h * 0.885 - bob, h * 0.185, 0.98, true);

    if (h >= 260) {
      ctx.save();
      var cg = ctx.createLinearGradient(0, h * 0.78, 0, h);
      cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,253,244,.92)');
      ctx.fillStyle = cg; ctx.fillRect(0, h * 0.78, w, h * 0.22);
      mtx(ctx, '길이는 m배, 넓이는 m²배 — 다리를 곧게 세우면 건널 수 있다', w * 0.5, h * 0.92,
        clamp(h * 0.040, 8.5, 13), '#4f6484', 800, 'center', w * 0.86, 8);
      ctx.restore();
    }
  };

  global.Art7 = A;
})(window);
