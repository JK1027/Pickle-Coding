/* ==========================================================================
   arcade/g2/unit6-geom/js/art.js — 「기하 성질 쉘터 · 작도 공방」 아트 레이어
   ─ 구름 위 잔디 섬의 작도 공방: 생성 배경 2종 + 3D 캐릭터 스프라이트 2종
   ─ 캔버스 안쪽은 흐린 유리 작업대 · 놋쇠 자 · 매달린 컴퍼스 톤
   ─ 게임 로직과 분리. 이미지가 없어도 도형 실루엣으로 끝까지 그린다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';
  var INK = '#22314a', SOFT = '#4f6484', DIM = '#8298b2';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', BRASS = '#d8a53c', BRASS_D = '#9c6f14';
  var MINT = '#2fbfa0', TEAL = '#2f9fe0', ROSE = '#e2576f', VIOLET = '#7a5cf0';
  var WOOD = '#cf9153', WOOD_D = '#9a6432', WOOD_L = '#e8b985';
  var PAPER = '#fffdf4';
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
  A.spr = { builder: spr(BASE + 'spr/architect.webp'), golem: spr(BASE + 'spr/golem.webp') };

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

  /* 폭에 맞춰 글자를 줄여 한 줄로 */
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

  /* 두 줄까지 줄바꿈 — 폭에 맞춰 글자 크기 결정 */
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
    g.addColorStop(0, 'rgba(30,52,40,' + (a || 0.22) + ')');
    g.addColorStop(1, 'rgba(30,52,40,0)');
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

  A.layout = function (bb, tall, kind) {
    var pad = Math.max(6, bb.w * 0.020);
    var ix = bb.x + pad, iy = bb.y + pad, iw = bb.w - pad * 2, ih = bb.h - pad * 2;
    var headH = clamp(bb.h * 0.041, 15, 26);
    var shelH = clamp(bb.h * (tall ? 0.155 : 0.205), 52, 138);
    var probH = clamp(bb.h * (tall ? 0.118 : 0.115), 34, 80);
    var toolH = clamp(bb.h * (tall ? 0.195 : 0.165), 40, 96);
    var notesH = clamp(bb.h * 0.070, 20, 46);
    var gap = clamp(bb.h * 0.011, 3, 9);
    var y = iy;
    var head = { x: ix, y: y, w: iw, h: headH };
    y += headH;
    var shelter = { x: ix, y: y, w: iw, h: shelH };
    y += shelH + gap;
    var prob = { x: ix, y: y, w: iw, h: probH };
    y += probH + gap;
    var tool = { x: ix, y: bb.y + bb.h - pad - notesH - gap - toolH, w: iw, h: toolH };
    var notes = { x: ix, y: bb.y + bb.h - pad - notesH, w: iw, h: notesH };
    var fig = { x: ix, y: y, w: iw, h: Math.max(80, tool.y - gap - y) };
    return { head: head, shelter: shelter, prob: prob, fig: fig, tool: tool, notes: notes, pad: pad };
  };

  /* --------------------------------------------------------------- 배경
     배경 사진 + 위쪽 햇빛·아래쪽 그늘은 크기별로 한 번만 그려 캐시하고 매 프레임 1:1로 붙인다. */
  var bgCache = null;
  A.drawBackdrop = function (ctx, w, h, tall, t, opt) {
    opt = opt || {};
    var im = tall ? A.bg.tall : A.bg.wide;
    var ok = tall ? A.bg.okT : A.bg.okW;
    var dpr = 1;
    try { var tf = ctx.getTransform ? ctx.getTransform() : null; dpr = tf && tf.a ? Math.min(2, Math.max(1, tf.a)) : 1; } catch (e) { dpr = 1; }
    if (ok && im.naturalWidth) {
      var key = w + 'x' + h + (tall ? 't' : 'w') + '@' + dpr.toFixed(2);
      if (!bgCache || bgCache.key !== key) {
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
        var c2 = cv.getContext('2d');
        c2.scale(dpr, dpr);
        var iw = im.naturalWidth, ih = im.naturalHeight;
        var s = Math.max(w / iw, h / ih);
        var dw = iw * s, dh = ih * s;
        c2.drawImage(im, (w - dw) / 2, (h - dh) / 2 - dh * 0.02, dw, dh);
        var vg0 = c2.createLinearGradient(0, 0, 0, h);
        vg0.addColorStop(0, 'rgba(255,252,235,.28)');
        vg0.addColorStop(0.42, 'rgba(255,255,255,0)');
        vg0.addColorStop(1, 'rgba(40,70,60,.16)');
        c2.fillStyle = vg0; c2.fillRect(0, 0, w, h);
        bgCache = { key: key, cv: cv };
      }
      ctx.drawImage(bgCache.cv, 0, 0, w, h);
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#bfe9ff'); g.addColorStop(0.5, '#e8f7ff'); g.addColorStop(1, '#dff6e6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 6; i++) {
        var cx = ((i * 0.23 + t * 0.01) % 1.2 - 0.1) * w, cy = (0.12 + (i % 3) * 0.26) * h;
        ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.18, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + w * 0.1, cy - h * 0.03, w * 0.1, h * 0.04, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      /* 위쪽 햇빛 · 아래쪽 그늘 */
      var vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,252,235,.28)');
      vg.addColorStop(0.42, 'rgba(255,255,255,0)');
      vg.addColorStop(1, 'rgba(40,70,60,.16)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }
    if (opt.fever) {
      ctx.save();
      ctx.globalAlpha = 0.12 + 0.06 * Math.sin(t * 3);
      var rg = ctx.createRadialGradient(w * 0.5, h * 0.1, 0, w * 0.5, h * 0.1, Math.max(w, h) * 0.9);
      rg.addColorStop(0, 'rgba(255,214,110,.95)'); rg.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };

  /* --------------------------------------------------------------- 작업대
     나무 틀·유리 상판·모눈·반사·나사는 정적인 그림이라 크기별로 한 번만 그려
     캔버스에 캐시해 둔다(매 프레임 그라데이션·그리드 선을 다시 긋지 않게). */
  var boardCache = null;
  A.drawBoard = function (ctx, B, opt) {
    var dpr = 1;
    try { var tf = ctx.getTransform ? ctx.getTransform() : null; dpr = tf && tf.a ? Math.min(2, Math.max(1, tf.a)) : 1; } catch (e) { dpr = 1; }
    var key = Math.round(B.x) + ',' + Math.round(B.y) + ',' + Math.round(B.w) + ',' + Math.round(B.h) + ',' + dpr.toFixed(2);
    if (!boardCache || boardCache.key !== key) {
      var m = 3;
      var cv = document.createElement('canvas');
      cv.width = Math.ceil((B.w + m * 2) * dpr);
      cv.height = Math.ceil((B.h * 1.08 + m * 2) * dpr);
      var c2 = cv.getContext('2d');
      c2.scale(dpr, dpr);
      c2.translate(m - B.x, m - B.y);
      drawBoardNow(c2, B, opt);
      boardCache = { key: key, cv: cv, ox: B.x - m, oy: B.y - m, w: cv.width / dpr, h: cv.height / dpr };
    }
    ctx.drawImage(boardCache.cv, boardCache.ox, boardCache.oy, boardCache.w, boardCache.h);
  };

  function drawBoardNow(ctx, B, opt) {
    opt = opt || {};
    shadow(ctx, B.x + B.w / 2, B.y + B.h * 0.99, B.w * 0.5, B.h * 0.045, 0.30);
    /* 나무 테두리 */
    var g = ctx.createLinearGradient(B.x, B.y, B.x, B.y + B.h);
    g.addColorStop(0, '#f7e3c4'); g.addColorStop(0.06, '#e6c49a'); g.addColorStop(0.5, '#dcb888'); g.addColorStop(1, '#cfa678');
    ctx.save();
    rr(ctx, B.x, B.y, B.w, B.h, Math.max(12, B.w * 0.026));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    /* 유리 상판 */
    var pad = Math.max(4, B.w * 0.011);
    var inner = { x: B.x + pad, y: B.y + pad, w: B.w - pad * 2, h: B.h - pad * 2 };
    var gg = ctx.createLinearGradient(inner.x, inner.y, inner.x + inner.w * 0.4, inner.y + inner.h);
    gg.addColorStop(0, '#fbfffd'); gg.addColorStop(0.45, '#f2fbf7'); gg.addColorStop(1, '#e9f6f4');
    rr(ctx, inner.x, inner.y, inner.w, inner.h, Math.max(9, B.w * 0.020));
    ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    /* 모눈 */
    ctx.save();
    rr(ctx, inner.x, inner.y, inner.w, inner.h, Math.max(9, B.w * 0.020)); ctx.clip();
    ctx.strokeStyle = 'rgba(70,140,180,.075)'; ctx.lineWidth = 1;
    var step = Math.max(18, inner.w * 0.048);
    for (var x = inner.x; x < inner.x + inner.w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, inner.y); ctx.lineTo(x, inner.y + inner.h); ctx.stroke();
    }
    for (var y = inner.y; y < inner.y + inner.h; y += step) {
      ctx.beginPath(); ctx.moveTo(inner.x, y); ctx.lineTo(inner.x + inner.w, y); ctx.stroke();
    }
    /* 유리 반사 */
    var sh = ctx.createLinearGradient(inner.x, inner.y, inner.x + inner.w, inner.y + inner.h * 0.7);
    sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(inner.x, inner.y, inner.w, inner.h * 0.55);
    ctx.restore();
    /* 놋쇠 나사 4개 */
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

  A.deckHeader = function (ctx, B, left, right, t) {
    var y = B.y + Math.max(10, B.h * 0.022);
    mono(ctx, left, B.x + Math.max(10, B.w * 0.03), y, clamp(B.h * 0.020, 8, 12), '#a8865e', 800);
    if (right) mono(ctx, right, B.x + B.w - Math.max(10, B.w * 0.03), y, clamp(B.h * 0.022, 9, 13), '#b0603c', 800, 'right');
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
    /* 왼쪽 골드 바 */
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
    wrap(ctx, text, tx + tw / 2, r.y + r.h * 0.5, tw, clamp(r.h * 0.34, 11, 17), INK, 800, clamp(r.h * 0.40, 13, 21), 'center', 2);
    ctx.restore();
  };

  A.drawNotes = function (ctx, r, notes, opt) {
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
      mtx(ctx, '조각을 움직여 성질을 확인하세요', tx + tw / 2, r.y + r.h / 2, clamp(r.h * 0.30, 9, 12.5), '#9fb2c6', 700, 'center', tw, 7);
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

  /* ------------------------------------------------------------- 쉘터(다리) */
  function island(ctx, cx, cy, iw, ih, t) {
    /* 잔디 윗면 */
    var g = ctx.createLinearGradient(0, cy - ih * 0.5, 0, cy + ih * 0.6);
    g.addColorStop(0, '#9fe68a'); g.addColorStop(0.55, '#5fbf72'); g.addColorStop(1, '#3d9a5e');
    ctx.beginPath(); ctx.ellipse(cx, cy, iw, ih * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(44,110,70,.35)'; ctx.lineWidth = 1; ctx.stroke();
    /* 돌 아래 */
    ctx.beginPath();
    ctx.moveTo(cx - iw * 0.92, cy + ih * 0.18);
    ctx.quadraticCurveTo(cx - iw * 0.7, cy + ih * 1.15, cx, cy + ih * 1.35);
    ctx.quadraticCurveTo(cx + iw * 0.7, cy + ih * 1.15, cx + iw * 0.92, cy + ih * 0.18);
    ctx.closePath();
    var sg = ctx.createLinearGradient(0, cy, 0, cy + ih * 1.35);
    sg.addColorStop(0, '#b7a173'); sg.addColorStop(1, '#8d7a52');
    ctx.fillStyle = sg; ctx.fill();
    /* 잔디 결 */
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * iw * 0.22, cy + ih * 0.10, iw * 0.30, ih * 0.10, 0, 0, Math.PI);
      ctx.stroke();
    }
  }

  A.drawShelter = function (ctx, r, st) {
    st = st || {};
    var t = st.t || 0, braces = st.braces || 0, total = st.total || 17;
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.2)); ctx.clip();
    /* 하늘 */
    var sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    sky.addColorStop(0, '#cbeaff'); sky.addColorStop(0.5, '#e7f8ff'); sky.addColorStop(1, '#fbfff0');
    ctx.fillStyle = sky; ctx.fillRect(r.x, r.y, r.w, r.h);
    /* 구름 */
    for (var i = 0; i < 4; i++) {
      var cx = r.x + ((i * 0.31 + t * 0.010) % 1.2 - 0.1) * r.w;
      var cy = r.y + r.h * (0.20 + (i % 3) * 0.17);
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(cx, cy, r.w * 0.12, r.h * 0.075, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + r.w * 0.07, cy - r.h * 0.035, r.w * 0.075, r.h * 0.055, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    var iw = r.w * 0.155, ih = r.h * 0.30;
    var baseY = r.y + r.h * 0.72;
    var leftX = r.x + r.w * 0.135, rightX = r.x + r.w * 0.885;
    island(ctx, leftX, baseY, iw, ih, t);
    island(ctx, rightX, baseY, iw, ih, t);

    /* 다리 — 성질을 맞힌 만큼 deck 이 자란다 */
    var bx0 = leftX + iw * 0.62, bx1 = rightX - iw * 0.62;
    var span = bx1 - bx0;
    var prog = clamp(braces / Math.max(1, total), 0, 1);
    var built = span * prog;
    var top = baseY - r.h * 0.30, bot = baseY - r.h * 0.175;
    var sag = st.sag || 0;

    /* 아직 놓이지 않은 구간 */
    if (built < span - 1) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(140,160,180,.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(bx0 + built, bot); ctx.lineTo(bx1, bot); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    if (sag > 0) {
      ctx.translate(bx0, bot);
      ctx.rotate(Math.sin(t * 24) * sag * 0.03);
      ctx.translate(-bx0, -bot);
    }
    var seg = span / total;
    /* 세로 기둥 */
    ctx.strokeStyle = WOOD_D; ctx.lineWidth = Math.max(1.1, r.h * 0.012);
    for (var p = 0; p <= total; p++) {
      var px = bx0 + seg * p;
      if (px > bx0 + built + 0.5) break;
      ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, bot); ctx.stroke();
    }
    /* 위아래 장선 */
    if (built > 1) {
      ctx.strokeStyle = WOOD; ctx.lineWidth = Math.max(1.6, r.h * 0.022);
      ctx.beginPath(); ctx.moveTo(bx0, bot); ctx.lineTo(bx0 + built, bot); ctx.stroke();
      ctx.lineWidth = Math.max(1.4, r.h * 0.018);
      ctx.beginPath(); ctx.moveTo(bx0, top); ctx.lineTo(bx0 + built, top); ctx.stroke();
      /* X 버팀대 */
      ctx.strokeStyle = 'rgba(168,116,58,.95)'; ctx.lineWidth = Math.max(1.2, r.h * 0.016);
      for (var k = 0; k < total; k++) {
        var sx = bx0 + seg * k;
        if (sx + seg > bx0 + built + 0.5) break;
        ctx.beginPath();
        ctx.moveTo(sx, top); ctx.lineTo(sx + seg, bot);
        ctx.moveTo(sx + seg, top); ctx.lineTo(sx, bot);
        ctx.stroke();
        /* 못 */
        dot(ctx, sx, top, Math.max(1.2, r.h * 0.011), '#f6dda0');
        dot(ctx, sx + seg, bot, Math.max(1.2, r.h * 0.011), '#f6dda0');
      }
    }
    /* 새로 박힌 버팀대 반짝 */
    if (braces > 0 && st.hit > 0) {
      var hx = Math.min(bx0 + seg * braces, bx1);
      ctx.save();
      ctx.globalAlpha = clamp(st.hit * 1.6, 0, 1);
      var rg2 = ctx.createRadialGradient(hx, bot, 0, hx, bot, r.h * 0.30);
      rg2.addColorStop(0, 'rgba(255,244,190,.98)'); rg2.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = rg2; ctx.beginPath(); ctx.arc(hx, bot, r.h * 0.30, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    /* 왼쪽 — 공방 주인 */
    sprite(ctx, A.spr.builder, leftX - iw * 0.05, baseY + r.h * 0.06, r.h * 0.62, 0.98, false);

    /* 오른쪽 — 보스 또는 도착지 파빌리온 */
    if (st.golem) {
      ctx.save();
      if (st.golem.hit > 0) ctx.translate(Math.sin(t * 60) * st.golem.hit * 4, 0);
      sprite(ctx, A.spr.golem, rightX + iw * 0.02, baseY + r.h * 0.04, r.h * 0.66, 1, false);
      /* 이름표 + 체력 핍 — 이름표 왼쪽에 핍을 나란히 두어 골렘 얼굴을 가리지 않게 */
      var hp = st.golem.hp, max = st.golem.max;
      var nmW = clamp(r.w * 0.14, 58, 96), nmH = clamp(r.h * 0.115, 12, 18);
      var nmX = Math.min(rightX, r.x + r.w - nmW / 2 - 6);
      var nameY = r.y + r.h * 0.165;
      rr(ctx, nmX - nmW / 2, nameY - nmH / 2, nmW, nmH, nmH / 2);
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,194,205,.95)'; ctx.lineWidth = 1; ctx.stroke();
      mtx(ctx, '사각형 골렘', nmX, nameY + 0.5, clamp(nmH * 0.54, 6.5, 10), '#a3344a', 900, 'center', nmW - 8, 6);
      var pipW = clamp(r.w * 0.0085, 4.5, 8), pipH = clamp(r.h * 0.048, 4.5, 7.5), pipGap = 2.5;
      var tw = max * pipW + (max - 1) * pipGap;
      var hpPad = 5, hpH = Math.max(pipH + 4.4, nmH * 0.66);
      var px0 = nmX - nmW / 2 - 6 - tw;
      rr(ctx, px0 - hpPad, nameY - hpH / 2, tw + hpPad * 2, hpH, hpH / 2);
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,194,205,.95)'; ctx.lineWidth = 1; ctx.stroke();
      for (var hI = 0; hI < max; hI++) {
        rr(ctx, px0 + hI * (pipW + pipGap), nameY - pipH / 2, pipW, pipH, pipH / 2);
        ctx.fillStyle = hI < hp ? ROSE : 'rgba(226,87,111,.18)';
        ctx.fill();
      }
      ctx.restore();
    } else {
      /* 파빌리온 — 다리가 닿을 목적지 */
      var px3 = rightX, py3 = baseY - ih * 0.30;
      var pw3 = iw * 0.52, ph3 = ih * 0.66;
      ctx.save();
      ctx.fillStyle = '#f4ecdc'; ctx.strokeStyle = 'rgba(150,120,70,.5)'; ctx.lineWidth = 1;
      for (var c = -1; c <= 1; c += 2) {
        rr(ctx, px3 + c * pw3 * 0.32 - 1.6, py3, 3.2, ph3, 1.5); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(px3, py3, pw3 * 0.5, ph3 * 0.34, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = '#8fd0e8'; ctx.fill();
      ctx.strokeStyle = 'rgba(70,140,170,.7)'; ctx.stroke();
      dot(ctx, px3, py3 - ph3 * 0.36, 2.2, '#ffd166');
      ctx.restore();
      if (prog > 0.97) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        mtx(ctx, '도착!', px3, r.y + r.h * 0.24, clamp(r.h * 0.07, 8, 12), '#1f8a72', 900, 'center');
        ctx.restore();
      }
    }

    /* 안내 라벨 */
    var lab = '버팀대 ' + Math.min(braces, total) + ' / ' + total;
    var lw = clamp(r.w * 0.185, 74, 118), lh2 = clamp(r.h * 0.155, 13, 19);
    rr(ctx, r.x + 7, r.y + 5, lw, lh2, lh2 / 2);
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,168,.95)'; ctx.lineWidth = 1; ctx.stroke();
    mono(ctx, lab, r.x + 7 + lw / 2, r.y + 5 + lh2 / 2, clamp(lh2 * 0.55, 7.5, 10), '#a97500', 800, 'center');
    ctx.restore();
  };

  /* ------------------------------------------------------- 도형 공통 도구 */
  function centroid(P) { return { x: (P.A.x + P.B.x + P.C.x) / 3, y: (P.A.y + P.B.y + P.C.y) / 3 }; }
  function mid(p, q) { return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
  function dist(p, q) { return Math.hypot(p.x - q.x, p.y - q.y); }

  function circumcenter(P) {
    var ax = P.A.x, ay = P.A.y, bx = P.B.x, by = P.B.y, cx = P.C.x, cy = P.C.y;
    var d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-6) return centroid(P);
    var ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    var uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return { x: ux, y: uy };
  }
  function incenter(P) {
    var a = dist(P.B, P.C), b = dist(P.A, P.C), c = dist(P.A, P.B);
    var s = a + b + c;
    return { x: (a * P.A.x + b * P.B.x + c * P.C.x) / s, y: (a * P.A.y + b * P.B.y + c * P.C.y) / s };
  }

  function figBox(r) {
    var w = Math.min(r.w * 0.94, r.h * 1.62);
    var h = Math.min(r.h * 0.96, r.w * 0.94);
    return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w: w, h: h };
  }
  A.figBox = figBox;

  A.triPts = function (kind, r) {
    var w = r.w, h = r.h;
    if (kind === 'right') {
      return { A: { x: r.x + w * 0.20, y: r.y + h * 0.20 }, B: { x: r.x + w * 0.20, y: r.y + h * 0.84 }, C: { x: r.x + w * 0.86, y: r.y + h * 0.84 } };
    }
    if (kind === 'obtuse') {
      /* 둔각(약 114°)이 또렷하고 외심이 그림 상자 안에 들어오는 크기 — 가로로 넓은 상자에서도 도형이 퍼지지 않는다 */
      var hb = Math.min(w * 0.42, h * 0.56), ht = h * 0.36;
      return {
        A: { x: r.x + w * 0.50, y: r.y + h * 0.84 - ht },
        B: { x: r.x + w * 0.50 - hb, y: r.y + h * 0.84 },
        C: { x: r.x + w * 0.50 + hb, y: r.y + h * 0.84 }
      };
    }
    if (kind === 'iso') {
      return { A: { x: r.x + w * 0.50, y: r.y + h * 0.14 }, B: { x: r.x + w * 0.18, y: r.y + h * 0.86 }, C: { x: r.x + w * 0.82, y: r.y + h * 0.86 } };
    }
    return { A: { x: r.x + w * 0.50, y: r.y + h * 0.16 }, B: { x: r.x + w * 0.16, y: r.y + h * 0.84 }, C: { x: r.x + w * 0.84, y: r.y + h * 0.84 } };
  };

  function drawTri(ctx, P, opt) {
    opt = opt || {};
    poly(ctx, [P.A, P.B, P.C]);
    var g = ctx.createLinearGradient(P.A.x, P.A.y, P.B.x, P.C.y);
    g.addColorStop(0, opt.fill0 || 'rgba(214,245,235,.96)');
    g.addColorStop(1, opt.fill1 || 'rgba(196,232,248,.96)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = opt.stroke || 'rgba(47,127,160,.85)';
    ctx.lineWidth = opt.lw || 2;
    ctx.stroke();
    if (opt.glow) {
      ctx.save();
      ctx.shadowColor = 'rgba(255,197,61,.85)'; ctx.shadowBlur = 16;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
  }

  function vertexDots(ctx, P, size, labels, color) {
    var keys = ['A', 'B', 'C'];
    for (var i = 0; i < 3; i++) {
      var p = P[keys[i]];
      dot(ctx, p.x, p.y, size, '#fff');
      dot(ctx, p.x, p.y, size * 0.62, color || '#2f7fa0');
      if (labels !== false) {
        mtx(ctx, keys[i], p.x + (keys[i] === 'A' ? 0 : (keys[i] === 'B' ? -size * 2 : size * 2)),
          p.y + (keys[i] === 'A' ? -size * 2.2 : size * 2.2), size * 1.5, '#3a6a86', 900, 'center');
      }
    }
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
      var lr = rad + Math.max(9, fs * 1.1);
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
    ctx.strokeStyle = color || '#3a6a86'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  }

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

  /* --------------------------------------------------- ① 조각 접기(fold) */
  A.drawFold = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle', k = clamp(state.foldT || 0, 0, 1);
    var fb = figBox(r);
    var pad = { x: fb.x + fb.w * 0.08, y: fb.y + fb.h * 0.05, w: fb.w * 0.84, h: fb.h * 0.86 };
    var P = A.triPts('iso', pad);
    var tri = st.tri || { apex: 60, base: 60 };
    var given = st.given || 'apex';
    var showAll = !!state.showAll;
    var fs = clamp(r.h * 0.075, 10, 18);
    var arcR = Math.min(r.w, r.h) * 0.085;

    shadow(ctx, (P.B.x + P.C.x) / 2, P.C.y + r.h * 0.02, r.w * 0.28, r.h * 0.045, 0.18);
    drawTri(ctx, P, { glow: phase === 'ok' });

    /* 접는 선 */
    var midBC = mid(P.B, P.C);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(122,92,240,.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(P.A.x, P.A.y); ctx.lineTo(midBC.x, midBC.y); ctx.stroke();
    ctx.restore();

    /* 접히는 오른쪽 반쪽 */
    if (k > 0.001) {
      var f = ease(k);
      var A2 = { x: P.A.x, y: P.A.y };
      /* R9: 접는 선(밑변 수직이등분선)을 축으로 C가 B 자리에 겹쳐야 한다 — 종전에는 midBC로 접혀
         밑변 중점에 멈췄다(이등변삼각형의 두 밑각이 겹치는 그림이 안 됨) */
      var C2 = { x: lerp(P.C.x, P.B.x, f), y: lerp(P.C.y, P.B.y, f) };
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.35 * f;
      poly(ctx, [A2, midBC, C2]);
      var fg = ctx.createLinearGradient(A2.x, A2.y, C2.x, C2.y);
      fg.addColorStop(0, 'rgba(255,255,255,.92)'); fg.addColorStop(1, 'rgba(255,246,220,.92)');
      ctx.fillStyle = fg; ctx.fill();
      ctx.strokeStyle = 'rgba(200,168,96,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
      /* 겹친 밑각 표시 */
      if (f > 0.85) {
        angleArc(ctx, P.B, P.A, P.C, arcR, '#c48d00', tri.base + '°', fs);
        ctx.save();
        ctx.globalAlpha = 1;
        mtx(ctx, '겹쳐요', (P.B.x + P.C.x) / 2, P.C.y + r.h * 0.13, fs * 0.9, '#c48d00', 900, 'center');
        ctx.restore();
      }
    }

    /* 각 표시 */
    if (given === 'apex') {
      angleArc(ctx, P.A, P.B, P.C, arcR, '#c48d00', tri.apex + '°', fs);
      var showB = (phase === 'ok' || showAll) ? tri.base + '°' : '?';
      angleArc(ctx, P.B, P.A, P.C, arcR * 0.9, (phase === 'ok' || showAll) ? MINT : '#8aa6bd', showB, fs);
      if (phase !== 'ok' && !showAll) angleArc(ctx, P.C, P.A, P.B, arcR * 0.9, '#8aa6bd', '?', fs);
      else angleArc(ctx, P.C, P.A, P.B, arcR * 0.9, MINT, tri.base + '°', fs);
    } else {
      angleArc(ctx, P.B, P.A, P.C, arcR * 0.9, '#c48d00', tri.base + '°', fs);
      angleArc(ctx, P.C, P.A, P.B, arcR * 0.9, '#c48d00', tri.base + '°', fs);
      angleArc(ctx, P.A, P.B, P.C, arcR, phase === 'ok' ? MINT : '#8aa6bd', phase === 'ok' ? tri.apex + '°' : '?', fs);
    }
    /* 변 표시 — 두 다리 같음 */
    tick(ctx, P.A, P.B, 1, 'rgba(47,127,160,.85)', 6);
    tick(ctx, P.A, P.C, 1, 'rgba(47,127,160,.85)', 6);
    vertexDots(ctx, P, Math.max(2.4, r.h * 0.016), true);
  };

  /* ------------------------------------------- ② 직각삼각형 조각(piece) */
  A.drawPiece = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var parts = st.parts || 'hyp-angle';
    var anim = clamp(state.anim || 0, 0, 1);

    /* 조인트 패널 */
    var fb = figBox(r);
    var bx = fb.x + fb.w * 0.06, byTop = fb.y + fb.h * 0.08;
    var bw = fb.w * 0.60, bh = fb.h * 0.70;
    var corner = { x: bx, y: byTop + bh };
    /* 두 빔 */
    ctx.save();
    var beamW = clamp(r.h * 0.085, 8, 26);
    var wg = ctx.createLinearGradient(0, corner.y - beamW, 0, corner.y + beamW);
    wg.addColorStop(0, WOOD_L); wg.addColorStop(0.5, WOOD); wg.addColorStop(1, WOOD_D);
    rr(ctx, bx - beamW * 0.5, corner.y - beamW, bw + beamW, beamW * 2, 4); ctx.fillStyle = wg; ctx.fill();
    rr(ctx, bx - beamW * 0.5, byTop, beamW, bh + beamW, 4); ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,.45)'; ctx.lineWidth = 1; ctx.stroke();
    /* 나뭇결 */
    ctx.strokeStyle = 'rgba(120,84,44,.22)';
    for (var i = 0; i < 5; i++) {
      var yy = corner.y + (i - 2) * beamW * 0.32;
      ctx.beginPath(); ctx.moveTo(bx, yy); ctx.lineTo(bx + bw, yy); ctx.stroke();
    }
    ctx.restore();

    /* 빈 슬롯 (목표 삼각형) — 조각과 같은 크기의 홈 */
    var sw = Math.min(bw * 0.66, fb.w * 0.32), sh = Math.min(bh * 0.62, fb.h * 0.40);
    var slotA = { x: bx, y: corner.y - sh };
    var slotB = { x: bx, y: corner.y };
    var slotC = { x: bx + sw, y: corner.y };
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(47,127,160,.55)'; ctx.lineWidth = 1.8;
    poly(ctx, [slotA, slotB, slotC]); ctx.stroke();
    ctx.restore();
    ctx.save();
    poly(ctx, [slotA, slotB, slotC]);
    ctx.fillStyle = 'rgba(47,159,224,.055)'; ctx.fill();
    ctx.restore();
    rightMark(ctx, slotB, slotA, slotC, Math.min(bw, bh) * 0.13, 'rgba(47,127,160,.8)');

    /* 조각 */
    var pw = sw, ph = sh;
    var from = { x: fb.x + fb.w * 0.78, y: fb.y + fb.h * 0.34 };
    var to = { x: bx + sw / 2, y: corner.y - sh / 2 };
    var wob = 0, rot = 0;
    if (phase === 'bad') {
      wob = Math.sin((state.animT || 0) * 26) * 0.16 * Math.max(0, 1 - (state.animT || 0) * 0.7);
      rot = wob;
    }
    var mv = phase === 'ok' ? ease(anim) : (phase === 'bad' ? ease(Math.min(1, anim * 2.2)) * 0.42 : 0);
    var cx = lerp(from.x, to.x, mv), cy = lerp(from.y, to.y, mv);
    var hov = phase === 'idle' ? Math.sin(t * 2) * r.h * 0.008 : 0;

    ctx.save();
    ctx.translate(cx, cy + hov);
    ctx.rotate(rot + (phase === 'idle' ? Math.sin(t * 1.4) * 0.035 : 0));
    if (phase === 'ok') { ctx.shadowColor = 'rgba(255,197,61,.9)'; ctx.shadowBlur = 14; }
    var pp = [
      { x: -pw / 2, y: -ph / 2 }, { x: -pw / 2, y: ph / 2 }, { x: pw / 2, y: ph / 2 }
    ];
    /* 오른쪽 위 꼭짓점 = 빗변 끝 */
    var triP = [{ x: -pw / 2, y: ph / 2 }, { x: -pw / 2, y: -ph / 2 }, { x: pw / 2, y: ph / 2 }];
    poly(ctx, triP);
    var pg = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
    pg.addColorStop(0, '#fff6dd'); pg.addColorStop(0.5, '#ffe9b8'); pg.addColorStop(1, '#f6d38d');
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();

    /* 조각 위 표시 — 빗변 · 변 · 각 */
    ctx.save();
    ctx.translate(cx, cy + hov);
    ctx.rotate(rot + (phase === 'idle' ? Math.sin(t * 1.4) * 0.035 : 0));
    var v = { R: { x: -pw / 2, y: ph / 2 }, T: { x: -pw / 2, y: -ph / 2 }, H: { x: pw / 2, y: ph / 2 } };
    /* 빗변 (T-H) 이중 눈금 */
    tick(ctx, v.T, v.H, 2, '#8a5a12', 5);
    if (parts === 'hyp-angle') {
      angleArc(ctx, v.H, v.R, v.T, Math.min(pw, ph) * 0.30, '#c48d00', 'α', Math.min(pw, ph) * 0.24);
    } else if (parts === 'hyp-side') {
      tick(ctx, v.R, v.H, 1, '#8a5a12', 5);
    } else {
      tick(ctx, v.R, v.H, 1, '#8a5a12', 5);
      angleArc(ctx, v.T, v.R, v.H, Math.min(pw, ph) * 0.30, '#d94a63', '≠', Math.min(pw, ph) * 0.24);
      /* 표시된 각은 끼인각이 아님 — 빨간 파선 */
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(217,74,99,.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(v.T.x + 6, v.T.y + 4); ctx.lineTo(v.H.x - 6, v.H.y - 6); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    /* 판정 스탬프 */
    if (phase === 'ok') {
      var s = clamp((state.animT || 0) * 2, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.9 * s;
      ctx.translate(bx + bw * 0.72, byTop + bh * 0.20);
      ctx.rotate(-0.12);
      rr(ctx, -r.w * 0.10, -r.h * 0.055, r.w * 0.20, r.h * 0.11, 6);
      ctx.fillStyle = 'rgba(255,250,235,.96)'; ctx.fill();
      ctx.strokeStyle = '#1f8a72'; ctx.lineWidth = 2; ctx.stroke();
      mtx(ctx, '합동', 0, 0, clamp(r.h * 0.058, 9, 15), '#1f8a72', 900, 'center');
      ctx.restore();
    } else if (phase === 'bad') {
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.translate(bx + bw * 0.72, byTop + bh * 0.20);
      ctx.rotate(0.08);
      rr(ctx, -r.w * 0.12, -r.h * 0.055, r.w * 0.24, r.h * 0.11, 6);
      ctx.fillStyle = 'rgba(255,245,247,.96)'; ctx.fill();
      ctx.strokeStyle = ROSE; ctx.lineWidth = 2; ctx.stroke();
      mtx(ctx, '흔들림', 0, 0, clamp(r.h * 0.052, 8.5, 14), ROSE, 900, 'center');
      ctx.restore();
    }

    /* 부품 설명 — st.hideCap 이면 숨긴다(정답을 직접 묻는 문항용).
       정답을 맞히기 전에는 주어진 부품만 적고(RHA·RHS 이름과 결론 규칙은 감춘다),
       맞힌 뒤(ok·정답 확인)에 합동 이름과 규칙 한 줄을 함께 보여 준다.
       종전에는 첫 스텝부터 '빗변 + 한 예각 (RHA) / … → RHA 합동'이 적혀 있어
       합동 조건을 고르는 문항의 답이 그림 아래에 그대로 노출됐다. */
    var cap = parts === 'hyp-angle' ? '빗변 + 한 예각 (RHA)' : (parts === 'hyp-side' ? '빗변 + 한 변 (RHS)' : '빗변 + 한 변 + 그 변이 아닌 각');
    var capIdle = parts === 'hyp-angle' ? '빗변 + 한 예각' : (parts === 'hyp-side' ? '빗변 + 한 변' : '빗변 + 한 변 + 그 변이 아닌 각');
    var rule = parts === 'hyp-angle' ? '직각 · 빗변 · 예각 → RHA 합동'
      : (parts === 'hyp-side' ? '직각 · 빗변 · 한 변 → RHS 합동' : '끼인각이 아니면 두 가지로 갈라져 합동이 아님');
    /* 캡션 두 줄 — 그림 영역 밖으로 넘치지 않게 위로 끌어올린다 */
    var capH = clamp(r.h * 0.055, 8.5, 12), ruleH = clamp(r.h * 0.048, 8, 11);
    var capGap = Math.max(capH * 0.95, r.h * 0.075);
    var capY = corner.y + beamW + Math.max(11, r.h * 0.055);
    var ruleY = capY + capGap;
    var capOver = (ruleY + ruleH * 0.55) - (r.y + r.h - 1);
    if (capOver > 0) { capY -= capOver; ruleY -= capOver; }
    if (!st.hideCap) {
      var solved = phase === 'ok';
      mtx(ctx, solved ? cap : capIdle, bx + bw * 0.5, capY, capH,
        parts === 'hyp-noninc' ? '#c23a55' : '#3a6a86', 800, 'center', bw * 1.3, 7);
      if (solved) {
        mtx(ctx, rule, bx + bw * 0.5, ruleY, ruleH,
          '#7d8da6', 700, 'center', bw * 1.3, 6.5);
      }
    }

    /* SSA — 두 가지 삼각형이 생긴다 */
    if (parts === 'hyp-noninc' && phase === 'ok') {
      ctx.save();
      ctx.globalAlpha = 0.5;
      var g1 = { x: bx + bw * 0.55, y: byTop + bh * 0.35 };
      var g2 = { x: bx + bw * 0.82, y: byTop + bh * 0.62 };
      [g1, g2].forEach(function (o, i) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(i ? 0.42 : -0.18);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(217,74,99,.85)'; ctx.lineWidth = 1.4;
        poly(ctx, [{ x: -pw * 0.4, y: ph * 0.3 }, { x: -pw * 0.28, y: -ph * 0.32 }, { x: pw * 0.4, y: ph * 0.3 }]);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }
  };

  /* --------------------------------------------- ③④ 컴퍼스 작도(compass) */
  A.drawCompass = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var triKind = st.tri || 'right';
    var centerKind = st.center || 'circum';
    var fb = figBox(r);
    var pad = { x: fb.x + fb.w * 0.07, y: fb.y + fb.h * 0.06, w: fb.w * 0.86, h: fb.h * 0.84 };
    var P = A.triPts(triKind, pad);
    var CC = circumcenter(P), IC = incenter(P);

    /* 컴퍼스로 그리는 원 세 개
       못(pin) 고르기 문항(spots 있음)은 고른 못의 key를 state.pick으로 받는다.
       판단 카드(verdict/value)의 내심 그림처럼 못이 없는 그림은 state.pick이
       카드 인덱스(0·1…)라 그대로 쓰면 centroid(무게중심) 자리에 원과 I가 그려졌다 —
       맞힌 뒤에는 찾는 중심(incent/circum)에 그리게 한다. */
    var spotDefs = st.spots || [];
    var pickKey = (spotDefs.length ? state.pick : (phase === 'ok' ? centerKind : '')) || '';
    /* 삼각형을 먼저 채운 뒤 원·반지름·거리 표시를 그린다 — 종전에는 원과 거리 선을 먼저 그려
       삼각형 채움(96% 불투명)이 덮어, 내심의 내접원과 세 변까지의 거리·눈금이 보이지 않았다. */
    drawTri(ctx, P, { glow: phase === 'ok' });
    if (phase !== 'idle' && pickKey) {
      var C0 = spotPos(pickKey, P, CC, IC, pad);
      var rA = dist(C0, P.A), rB = dist(C0, P.B), rC = dist(C0, P.C);
      var isOk = phase === 'ok';
      var a = isOk ? 1 : 0.9;
      ctx.save();
      if (centerKind === 'circum') {
        if (isOk) {
          ctx.save();
          ctx.globalAlpha = 0.95;
          var rad = Math.max(rA, rB, rC);
          var rg = ctx.createRadialGradient(C0.x, C0.y, rad * 0.72, C0.x, C0.y, rad);
          rg.addColorStop(0, 'rgba(47,159,224,0)'); rg.addColorStop(1, 'rgba(47,159,224,.20)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(C0.x, C0.y, rad, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#d8a53c'; ctx.lineWidth = 2.6;
          ctx.shadowColor = 'rgba(255,197,61,.8)'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(C0.x, C0.y, rad, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          /* 반지름 세 개 */
          [P.A, P.B, P.C].forEach(function (p, i) {
            ctx.save();
            ctx.strokeStyle = 'rgba(47,127,160,.85)'; ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(C0.x, C0.y); ctx.lineTo(p.x, p.y); ctx.stroke();
            ctx.restore();
            /* 길이 조건이 없는 위치 찾기 문항 — 없는 수치(5) 대신 같은 길이 눈금 하나 */
            tick(ctx, C0, p, 1, '#1f7a8c', clamp(r.h * 0.022, 4.5, 7.5));
          });
        } else {
          [[rA, P.A], [rB, P.B], [rC, P.C]].forEach(function (pair, i) {
            ctx.save();
            ctx.strokeStyle = 'rgba(226,87,111,.62)'; ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.arc(C0.x, C0.y, pair[0], 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
            /* 길이가 서로 다르다는 것은 눈금 개수(1·2·3개)로 보여 준다 */
            tick(ctx, C0, pair[1], i + 1, ROSE, clamp(r.h * 0.022, 4.5, 7.5));
          });
        }
      } else {
        /* 내심 — 세 변까지 거리 */
        var sides = [[P.B, P.C, 0], [P.A, P.C, 1], [P.A, P.B, 2]];
        var ds = sides.map(function (s) { return distPointLine(C0, s[0], s[1]); });
        if (isOk) {
          var rd = Math.min.apply(null, ds);
          ctx.save();
          ctx.strokeStyle = '#d8a53c'; ctx.lineWidth = 2.4;
          ctx.shadowColor = 'rgba(255,197,61,.8)'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(C0.x, C0.y, rd, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          sides.forEach(function (s) {
            var f = foot(C0, s[0], s[1]);
            ctx.save();
            ctx.strokeStyle = 'rgba(47,127,160,.9)'; ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(C0.x, C0.y); ctx.lineTo(f.x, f.y); ctx.stroke();
            ctx.restore();
            rightMark(ctx, f, C0, (f.x === s[0].x && f.y === s[0].y) ? s[1] : s[0], 5, 'rgba(47,127,160,.8)');
            /* 길이 조건이 없는 위치 찾기 문항 — 없는 수치(2) 대신 같은 거리 눈금 하나 */
            tick(ctx, C0, f, 1, '#1f7a8c', clamp(r.h * 0.022, 4.5, 7.5));
          });
        } else {
          sides.forEach(function (s, i) {
            var f = foot(C0, s[0], s[1]);
            ctx.save();
            ctx.strokeStyle = 'rgba(226,87,111,.62)'; ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(C0.x, C0.y); ctx.lineTo(f.x, f.y); ctx.stroke();
            ctx.restore();
            /* 거리가 서로 다르다는 것은 눈금 개수(1·2·3개)로 보여 준다 */
            tick(ctx, C0, f, i + 1, ROSE, clamp(r.h * 0.022, 4.5, 7.5));
          });
        }
      }
      ctx.restore();
    }

    vertexDots(ctx, P, Math.max(2.4, r.h * 0.015), true);
    /* 각의 이등분선 (내심 문제) — 반대쪽 변과 만나는 곳까지만 긋는다(넓은 화면에서 그림 밖으로 튀지 않게) */
    if (centerKind === 'incent') {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(122,92,240,.55)'; ctx.lineWidth = 1.3;
      var rayMax = Math.max(fb.w, fb.h) * 2;
      [[P.A, P.B, P.C], [P.B, P.A, P.C], [P.C, P.A, P.B]].forEach(function (q) {
        var v = q[0], p1 = q[1], p2 = q[2];
        var u1 = { x: p1.x - v.x, y: p1.y - v.y }, u2 = { x: p2.x - v.x, y: p2.y - v.y };
        var l1 = Math.hypot(u1.x, u1.y) || 1, l2 = Math.hypot(u2.x, u2.y) || 1;
        var dx = u1.x / l1 + u2.x / l2, dy = u1.y / l1 + u2.y / l2;
        var dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        var sx = p2.x - p1.x, sy = p2.y - p1.y;
        var den = dx * sy - dy * sx;
        var end = { x: v.x + dx * rayMax, y: v.y + dy * rayMax };
        if (Math.abs(den) > 1e-6) {
          var tt = ((p1.x - v.x) * sy - (p1.y - v.y) * sx) / den;
          if (tt > 0 && tt < rayMax) end = { x: v.x + dx * tt, y: v.y + dy * tt };
        }
        ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(end.x, end.y);
        ctx.stroke();
      });
      ctx.restore();
    }
    /* 수직이등분선 (외심 문제) */
    if (centerKind === 'circum') {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(122,92,240,.45)'; ctx.lineWidth = 1.3;
      [[P.A, P.B], [P.B, P.C], [P.C, P.A]].forEach(function (e) {
        var m = mid(e[0], e[1]);
        var nx = -(e[1].y - e[0].y), ny = (e[1].x - e[0].x);
        var L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
        var len = Math.min(r.w, r.h) * 0.34;
        ctx.beginPath(); ctx.moveTo(m.x - nx * len, m.y - ny * len); ctx.lineTo(m.x + nx * len, m.y + ny * len); ctx.stroke();
        dot(ctx, m.x, m.y, 2, 'rgba(122,92,240,.7)');
      });
      ctx.restore();
    }

    /* 못(pin) — 번호 핀. 이름은 캔버스 아래 카드에 있다 */
    var boxes = [];
    var pinR = clamp(Math.min(r.w, r.h) * 0.034, 7, 13);
    for (var i = 0; i < spotDefs.length; i++) {
      var sp = spotDefs[i];
      var pos = spotPos(sp.key, P, CC, IC, pad);
      var isPicked = pickKey === sp.key;
      var state2 = isPicked ? (phase === 'ok' ? 'ok' : (phase === 'bad' ? 'bad' : 'idle')) : 'idle';
      var ring = state2 === 'ok' ? MINT : (state2 === 'bad' ? ROSE : 'rgba(184,134,11,.55)');
      /* 핀 그림자 */
      ctx.save();
      ctx.globalAlpha = 0.18; dot(ctx, pos.x + 1, pos.y + 2, pinR, '#22314a');
      ctx.restore();
      dot(ctx, pos.x, pos.y, pinR, '#fff');
      dot(ctx, pos.x, pos.y, pinR * 0.86, state2 === 'ok' ? '#2fbfa0' : (state2 === 'bad' ? '#e2576f' : '#e9c377'));
      dot(ctx, pos.x, pos.y, pinR * 0.60, state2 === 'ok' ? '#1f8a72' : (state2 === 'bad' ? '#c23a55' : '#b8860b'));
      mono(ctx, String(i + 1), pos.x, pos.y + 0.5, pinR * 0.95, '#fffdf0', 900, 'center');
      if (isPicked) {
        ctx.save();
        ctx.strokeStyle = ring; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, pinR * 1.75, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (phase === 'idle' && !isPicked) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3 + i);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, pinR * 1.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      boxes.push({ id: 'pin', key: sp.key, x: pos.x - pinR * 2.0, y: pos.y - pinR * 2.0, w: pinR * 4.0, h: pinR * 4.0 });
    }
    /* 고른 중심 이름 표시 */
    if (phase !== 'idle' && pickKey) {
      var ppos = spotPos(pickKey, P, CC, IC, pad);
      var nm = 'O';
      if (centerKind === 'incent') nm = 'I';
      if (phase === 'ok') {
        dot(ctx, ppos.x, ppos.y, Math.max(2.6, r.h * 0.014), '#c48d00');
        mtx(ctx, nm, ppos.x + r.w * 0.045, ppos.y - r.h * 0.05, clamp(r.h * 0.06, 9, 14), '#a97500', 900, 'center');
      }
    }
    /* 매달린 컴퍼스 장식 */
    drawCompassIcon(ctx, fb.x + fb.w * 0.92, fb.y + fb.h * 0.10, Math.min(fb.w, fb.h) * 0.085, t, phase);
    return boxes;
  };

  /* 점 p가 삼각형 P 안(변 포함)에 있는지 — 무게중심 좌표의 부호로 판정 */
  function inTri(p, P) {
    var d1 = (p.x - P.B.x) * (P.A.y - P.B.y) - (P.A.x - P.B.x) * (p.y - P.B.y);
    var d2 = (p.x - P.C.x) * (P.B.y - P.C.y) - (P.B.x - P.C.x) * (p.y - P.C.y);
    var d3 = (p.x - P.A.x) * (P.C.y - P.A.y) - (P.C.x - P.A.x) * (p.y - P.A.y);
    var neg = (d1 < 0) || (d2 < 0) || (d3 < 0), pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
    return !(neg && pos);
  }

  function spotPos(key, P, CC, IC, pad) {
    var long = longestSide(P);
    switch (key) {
      case 'mid-hyp': return mid(long[0], long[1]);
      case 'vertex-right': return P.B;
      case 'vertex-left': return P.B;
      case 'vertex-a': return P.A;
      /* '안쪽 점' 오답 못 — 무게중심 대신 내심 자리에 둔다. 종전에는 빗변 중점(직각삼각형
         외심)이나 외심과 몇 십 px 안에 붙어 못 영역이 겹쳐 옆 못을 잘못 누르기 쉬웠다. */
      case 'inside': return { x: IC.x, y: IC.y };
      /* '바깥 아래' 못 — 둔각삼각형은 외심(CC)이 이미 삼각형 바깥 아래라 그 점이 정답이다.
         예각삼각형은 외심(CC)이 안쪽이므로, 오답 못은 밑변 아래 바깥에 따로 찍는다.
         (종전에는 예각삼각형에서도 CC를 그대로 돌려줘 정답 'circum' 못과 같은 자리에
          겹쳤다 — 정답 못이 오답 못 밑에 깔려 정답을 누를 수 없었다.) */
      case 'outside':
        if (!inTri(CC, P)) return { x: CC.x, y: CC.y };
        return { x: pad.x + pad.w * 0.5, y: P.B.y + pad.h * 0.13 };
      case 'edge': return mid(P.B, P.C);
      case 'circum': return CC;
      case 'incent': return IC;
      default: return centroid(P);
    }
  }
  function longestSide(P) {
    var pairs = [[P.A, P.B], [P.B, P.C], [P.C, P.A]];
    var best = pairs[0], bd = 0;
    pairs.forEach(function (p) { var d = dist(p[0], p[1]); if (d > bd) { bd = d; best = p; } });
    return best;
  }
  function foot(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var L2 = dx * dx + dy * dy || 1;
    var t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2;
    t = Math.max(0, Math.min(1, t));
    return { x: a.x + dx * t, y: a.y + dy * t };
  }
  function distPointLine(p, a, b) { var f = foot(p, a, b); return dist(p, f); }

  function drawCompassIcon(ctx, x, y, s, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.2) * 0.06);
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(1.6, s * 0.10);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2); ctx.lineTo(-s * 0.42, s * 0.85);
    ctx.moveTo(0, -s * 0.2); ctx.lineTo(s * 0.42, s * 0.85);
    ctx.stroke();
    dot(ctx, 0, -s * 0.2, s * 0.13, '#d8a53c');
    dot(ctx, 0, -s * 0.2, s * 0.06, '#fff6d8');
    ctx.strokeStyle = 'rgba(184,134,11,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.9, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------- ③④⑤ 값 카드(value) */
  A.drawValueVisual = function (ctx, r, st, state) {
    state = state || {};
    var v = st.visual || 'circum-dist';
    var phase = state.phase || 'idle';
    var t = state.t || 0;
    var fb0 = figBox(r);
    var pad = { x: fb0.x + fb0.w * 0.08, y: fb0.y + fb0.h * 0.06, w: fb0.w * 0.84, h: fb0.h * 0.84 };

    if (v === 'ssa-ambig') {
      /* SSA 함정 — 같은 두 변·한 각인데 두 가지 삼각형이 생긴다 */
      var Lb = Math.min(pad.w * 0.52, pad.h * 0.86);
      var th = 0.64;                                         /* 주어진 각 (약 37°) */
      var Ab = { x: pad.x + pad.w * 0.20, y: pad.y + pad.h * 0.82 };
      var Bb = { x: Ab.x + Lb, y: Ab.y };
      var cosT = Math.cos(th), sinT = Math.sin(th);
      var sa = Lb * 0.74;                                    /* 주어진 다른 변의 길이 */
      var disc = Math.sqrt(Math.max(0, sa * sa - Lb * Lb * sinT * sinT));
      var tt1 = Lb * cosT - disc, tt2 = Lb * cosT + disc;
      var X1 = { x: Ab.x + cosT * tt1, y: Ab.y - sinT * tt1 };
      var X2 = { x: Ab.x + cosT * tt2, y: Ab.y - sinT * tt2 };
      /* A에서 주어진 각만큼 뻗은 반직선 */
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(122,92,240,.65)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(Ab.x, Ab.y); ctx.lineTo(Ab.x + cosT * Lb * 1.55, Ab.y - sinT * Lb * 1.55); ctx.stroke();
      ctx.restore();
      /* B를 중심으로 반지름 sa인 원 호 — 두 교점 X1·X2 */
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(47,127,160,.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(Bb.x, Bb.y, sa, Math.PI + 0.30, Math.PI * 1.5 + 0.06, false); ctx.stroke();
      ctx.restore();
      /* 삼각형 2(먼 쪽) — 점선, 삼각형 1(가까운 쪽) — 실선 */
      poly(ctx, [Ab, Bb, X2]);
      ctx.fillStyle = 'rgba(255,238,200,.32)'; ctx.fill();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(224,112,78,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      poly(ctx, [Ab, Bb, X1]);
      ctx.fillStyle = 'rgba(196,244,232,.9)'; ctx.fill();
      ctx.strokeStyle = 'rgba(31,138,114,.95)'; ctx.lineWidth = 1.8; ctx.stroke();
      /* 주어진 변 AB · 같은 길이의 변 B-X1, B-X2 */
      tick(ctx, Ab, Bb, 2, '#8a5a12', 5);
      tick(ctx, Bb, X1, 1, '#1f8a72', 5);
      tick(ctx, Bb, X2, 1, '#c0563a', 5);
      /* 주어진 각 A */
      angleArc(ctx, Ab, { x: Ab.x + Lb * 0.5, y: Ab.y }, X2, Math.min(Lb, pad.h) * 0.34, '#c48d00', 'θ', clamp(r.h * 0.062, 9, 13));
      dot(ctx, Ab.x, Ab.y, Math.max(2.2, r.h * 0.014), '#22314a');
      dot(ctx, Bb.x, Bb.y, Math.max(2.2, r.h * 0.014), '#22314a');
      dot(ctx, X1.x, X1.y, Math.max(2.4, r.h * 0.016), '#1f8a72');
      dot(ctx, X2.x, X2.y, Math.max(2.4, r.h * 0.016), '#e0704e');
      mtx(ctx, '같은 두 변 · 한 각 — 두 가지 삼각형', pad.x + pad.w * 0.5, r.y + r.h * 0.08, clamp(r.h * 0.052, 8, 11.5), '#7d8da6', 800, 'center', pad.w * 0.96, 6.5);
      return;
    }

    if (v === 'quad-angle') {
      var a = st.a || 70;
      var cx = pad.x + pad.w / 2, cy = pad.y + pad.h / 2;
      var wd = pad.w * 0.60, ht = pad.h * 0.62;
      /* ∠A가 예각(a < 90°)이면 윗변을 오른쪽으로 밀어 ∠A가 실제 예각·∠B가 실제
         둔각이 되게 하고, 둔각(a > 90°)이면 왼쪽으로 민다. 예전에는 늘 왼쪽으로
         밀어 ∠A = 70°인데 그림은 ∠A가 둔각·∠B가 예각으로 그려졌다.
         기우는 폭은 ∠A의 뾰족한 정도에 맞추되 도형이 상자 밖으로 나가지 않게 묶는다. */
      var lean = 0;
      if (a !== 90) {
        var acuteA = Math.min(a, 180 - a);
        lean = Math.min(ht / Math.tan(acuteA * Math.PI / 180), wd * 0.34) * (a < 90 ? 1 : -1);
      }
      var Q = [
        { x: cx - wd / 2, y: cy + ht / 2 },              /* A 왼쪽 아래 */
        { x: cx + wd / 2, y: cy + ht / 2 },              /* B 오른쪽 아래 */
        { x: cx + wd / 2 + lean, y: cy - ht / 2 },       /* C */
        { x: cx - wd / 2 + lean, y: cy - ht / 2 }        /* D */
      ];
      poly(ctx, Q);
      var g = ctx.createLinearGradient(Q[3].x, Q[3].y, Q[1].x, Q[1].y);
      g.addColorStop(0, 'rgba(255,243,206,.96)'); g.addColorStop(1, 'rgba(246,224,170,.96)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = BRASS_D; ctx.lineWidth = 2; ctx.stroke();
      /* 대각선 */
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(120,86,30,.35)';
      ctx.beginPath(); ctx.moveTo(Q[0].x, Q[0].y); ctx.lineTo(Q[2].x, Q[2].y); ctx.moveTo(Q[1].x, Q[1].y); ctx.lineTo(Q[3].x, Q[3].y); ctx.stroke(); ctx.restore();
      angleArc(ctx, Q[0], Q[1], Q[3], Math.min(wd, ht) * 0.16, '#c48d00', a + '°', clamp(r.h * 0.075, 9, 14));
      angleArc(ctx, Q[1], Q[0], Q[2], Math.min(wd, ht) * 0.16, phase === 'ok' ? MINT : '#8aa6bd', phase === 'ok' ? (180 - a) + '°' : '?', clamp(r.h * 0.085, 10, 15));
      /* 180° 표시 */
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(47,127,160,.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(Q[1].x, Q[1].y); ctx.lineTo(Q[1].x + wd * 0.30, Q[1].y); ctx.stroke();
      ctx.restore();
      /* 꼭짓점 이름 A · B · C · D — 각 모서리 바깥쪽에 */
      var vfs = clamp(r.h * 0.066, 9, 13.5);
      var vo = clamp(Math.min(wd, ht) * 0.055, 8, 13);
      mtx(ctx, 'A', Q[0].x - vo, Q[0].y + vo, vfs, '#3a6a86', 900, 'center');
      mtx(ctx, 'B', Q[1].x + vo, Q[1].y + vo, vfs, '#3a6a86', 900, 'center');
      mtx(ctx, 'C', Q[2].x + vo, Q[2].y - vo, vfs, '#3a6a86', 900, 'center');
      mtx(ctx, 'D', Q[3].x - vo, Q[3].y - vo, vfs, '#3a6a86', 900, 'center');
      mtx(ctx, '평행사변형', cx, cy - ht * 0.62, clamp(r.h * 0.06, 8, 12), '#a97500', 800, 'center');
      return;
    }

    /* 삼각형 + 원 */
    var P = A.triPts('acute', pad);
    var CC = circumcenter(P), IC = incenter(P);
    var C0 = v === 'incent-dist' ? IC : CC;
    drawTri(ctx, P, {});
    if (v === 'circum-dist') {
      var rad = dist(C0, P.A);
      ctx.save();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(47,159,224,.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(C0.x, C0.y, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      [P.A, P.B, P.C].forEach(function (p, i) {
        ctx.save();
        ctx.strokeStyle = 'rgba(47,127,160,.8)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(C0.x, C0.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
        var lab = i === 0 ? '5' : (phase === 'ok' ? '5' : '?');
        mtx(ctx, lab, (C0.x + p.x) / 2 + 8, (C0.y + p.y) / 2 - 7, clamp(r.h * 0.062, 9, 14), i === 0 ? '#1f7a8c' : (phase === 'ok' ? MINT : '#8aa6bd'), 900, 'center');
      });
      dot(ctx, C0.x, C0.y, Math.max(2.6, r.h * 0.016), '#d8a53c');
      mtx(ctx, 'O', C0.x + r.w * 0.03, C0.y - r.h * 0.03, clamp(r.h * 0.06, 9, 13), '#a97500', 900, 'center');
    } else {
      var sides = [[P.B, P.C], [P.A, P.C], [P.A, P.B]];
      sides.forEach(function (s, i) {
        var f = foot(C0, s[0], s[1]);
        ctx.save();
        ctx.strokeStyle = 'rgba(47,127,160,.8)'; ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(C0.x, C0.y); ctx.lineTo(f.x, f.y); ctx.stroke(); ctx.restore();
        var lab = i === 0 ? '2' : (phase === 'ok' ? '2' : '?');
        mtx(ctx, lab, (C0.x + f.x) / 2 + 8, (C0.y + f.y) / 2 - 6, clamp(r.h * 0.06, 9, 13), i === 0 ? '#1f7a8c' : (phase === 'ok' ? MINT : '#8aa6bd'), 900, 'center');
      });
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(47,159,224,.5)'; ctx.lineWidth = 1.5;
      var rr2 = Math.min(distPointLine(C0, P.B, P.C), distPointLine(C0, P.A, P.C));
      ctx.beginPath(); ctx.arc(C0.x, C0.y, rr2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      dot(ctx, C0.x, C0.y, Math.max(2.6, r.h * 0.016), '#d8a53c');
      mtx(ctx, 'I', C0.x + r.w * 0.025, C0.y - r.h * 0.035, clamp(r.h * 0.06, 9, 13), '#a97500', 900, 'center');
    }
    vertexDots(ctx, P, Math.max(2.2, r.h * 0.014), true);
  };

  /* --------------------------------------------- ⑤ 사각형 진화(stamp) */
  var SHAPES = {
    para: [[-1, -0.50], [0.70, -0.50], [1, 0.50], [-0.70, 0.50]],
    generic: [[-0.95, -0.34], [0.82, -0.52], [1, 0.50], [-0.78, 0.56]],
    trapez: [[-1, -0.50], [1, -0.50], [0.58, 0.50], [-0.80, 0.50]],
    rect: [[-0.86, -0.60], [0.86, -0.60], [0.86, 0.60], [-0.86, 0.60]],
    rhombus: [[0, -0.72], [0.90, 0], [0, 0.72], [-0.90, 0]]
  };
  function shapePts(name, cx, cy, s) {
    var base = SHAPES[name] || SHAPES.para;
    return base.map(function (p) { return { x: cx + p[0] * s, y: cy + p[1] * s * 0.82 }; });
  }
  A.drawStamp = function (ctx, r, st, state) {
    state = state || {};
    var t = state.t || 0, phase = state.phase || 'idle';
    var fromName = st.from === '사각형' ? 'generic' : 'para';
    var toName = st.morph || 'para';
    var k = phase === 'ok' ? ease(clamp(state.morphT || 0, 0, 1)) : 0;
    var a0 = shapePts(fromName, 0, 0, 1), a1 = shapePts(toName, 0, 0, 1);
    var fbx = figBox(r);
    var cx = fbx.x + fbx.w * 0.50, cy = fbx.y + fbx.h * 0.50, s = Math.min(fbx.w * 0.34, fbx.h * 0.50);

    /* 다리 상판 */
    var deckY = cy + s * 0.56;
    ctx.save();
    var dg = ctx.createLinearGradient(0, deckY - 6, 0, deckY + 12);
    dg.addColorStop(0, WOOD_L); dg.addColorStop(0.5, WOOD); dg.addColorStop(1, WOOD_D);
    var deckW = Math.min(r.w * 0.80, s * 2.7), deckX = cx - deckW / 2;
    rr(ctx, deckX, deckY, deckW, Math.max(7, r.h * 0.075), 3);
    ctx.fillStyle = dg; ctx.fill();
    ctx.strokeStyle = 'rgba(120,84,44,.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(120,84,44,.25)'; ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) {
      var lx = deckX + deckW * i / 6;
      ctx.beginPath(); ctx.moveTo(lx, deckY + 2); ctx.lineTo(lx, deckY + Math.max(7, r.h * 0.075) - 2); ctx.stroke();
    }
    ctx.restore();

    /* 도형 (살짝 입체) */
    var pts = a0.map(function (p, i) {
      var q = a1[i];
      return { x: cx + lerp(p.x, q.x, k) * s, y: cy + lerp(p.y, q.y, k) * s * 0.82 };
    });
    var depth = Math.max(4, r.h * 0.05);
    /* 옆면(두께) — 도형을 아래로 depth만큼 민 실루엣. 종전에는 윗변·오른쪽 변만 따로
       밀어, 윗면에 가려진 채 오른쪽 아래 꼭짓점 밖으로 뾰족한 꼬리만 튀어나왔다. */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[2].x, pts[2].y + depth); ctx.lineTo(pts[3].x, pts[3].y + depth); ctx.lineTo(pts[0].x, pts[0].y + depth);
    ctx.closePath();
    ctx.fillStyle = 'rgba(122,84,44,.9)'; ctx.fill();
    /* 윗면 */
    poly(ctx, pts);
    var tg = ctx.createLinearGradient(pts[2].x, pts[2].y, pts[0].x, pts[0].y);
    tg.addColorStop(0, phase === 'ok' ? 'rgba(255,244,205,.99)' : 'rgba(255,249,232,.98)');
    tg.addColorStop(1, phase === 'ok' ? 'rgba(255,224,150,.99)' : 'rgba(246,238,214,.98)');
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = phase === 'ok' ? '#d8a53c' : BRASS_D; ctx.lineWidth = 2.2; ctx.stroke();
    if (phase === 'ok') { ctx.save(); ctx.shadowColor = 'rgba(255,197,61,.8)'; ctx.shadowBlur = 16; ctx.stroke(); ctx.restore(); }

    /* 대각선 · 조건 표시 */
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(120,86,30,.42)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
    ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y); ctx.stroke();
    ctx.restore();
    if (phase === 'ok' || k > 0.6) {
      var kind = toName;
      if (kind === 'rhombus') {
        for (var e = 0; e < 4; e++) tick(ctx, pts[e], pts[(e + 1) % 4], 1, '#1f8a72', 5);
        /* 대각선 수직 표시 */
        var c0 = { x: (pts[0].x + pts[2].x) / 2, y: (pts[0].y + pts[2].y) / 2 };
        rightMark(ctx, c0, pts[0], pts[1], 7, '#1f8a72');
      } else if (kind === 'rect') {
        for (var e2 = 0; e2 < 4; e2++) rightMark(ctx, pts[e2], pts[(e2 + 3) % 4], pts[(e2 + 1) % 4], Math.min(s * 0.16, 9), '#1f8a72');
      }
    }
    ctx.restore();

    /* 도형 이름 */
    var name = st.from || '평행사변형';
    if (phase === 'ok') {
      var card = null;
      (st.cards || []).forEach(function (c) { if (c.ok) card = c; });
      name = card ? String(card.label).split(' — ')[0] : st.morph;
    }
    /* 틀린 답(phase==='bad')에서는 아래 '조건이 맞지 않아요' 안내가 같은 자리에
       오므로 도형 이름을 겹쳐 쓰지 않는다 */
    if (phase !== 'bad') mtx(ctx, name, cx, deckY + Math.max(10, r.h * 0.11), clamp(r.h * 0.062, 9, 13), phase === 'ok' ? '#a97500' : '#3a6a86', 900, 'center', r.w * 0.9, 8);

    /* 도장 */
    var stampY = r.y + r.h * 0.16;
    var press = phase === 'ok' ? ease(clamp((state.animT || 0) * 1.6, 0, 1)) : 0;
    var sy = lerp(stampY, cy - s * 0.55, press);
    ctx.save();
    ctx.translate(cx, sy);
    if (phase === 'bad') ctx.rotate(Math.sin(t * 30) * 0.04);
    var sw = Math.min(r.w * 0.72, 240), sh = Math.max(16, r.h * 0.13);
    rr(ctx, -sw / 2, -sh / 2, sw, sh, 6);
    var sg = ctx.createLinearGradient(0, -sh / 2, 0, sh / 2);
    sg.addColorStop(0, '#f6e0a8'); sg.addColorStop(0.5, '#dcb168'); sg.addColorStop(1, '#b8860b');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 1.6; ctx.stroke();
    mtx(ctx, st.condition, 0, 0, clamp(sh * 0.42, 7, 11.5), '#5a3f08', 900, 'center', sw - 12, 6);
    /* 손잡이 */
    rr(ctx, -sw * 0.10, -sh / 2 - sh * 0.5, sw * 0.20, sh * 0.5, 4);
    ctx.fillStyle = '#c9a45e'; ctx.fill(); ctx.stroke();
    ctx.restore();
    if (press > 0.9 && phase === 'ok') {
      ctx.save();
      ctx.globalAlpha = clamp((state.animT || 0) * 0.6, 0, 0.8);
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 1.8);
      rg.addColorStop(0, 'rgba(255,236,168,.9)'); rg.addColorStop(1, 'rgba(255,236,168,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, s * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    /* 틀린 경우 갈라진 표시 */
    if (phase === 'bad') {
      ctx.save();
      ctx.strokeStyle = 'rgba(226,87,111,.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.4, cy - s * 0.3); ctx.lineTo(cx - s * 0.12, cy + s * 0.1); ctx.lineTo(cx - s * 0.34, cy + s * 0.34);
      ctx.stroke();
      ctx.restore();
      mtx(ctx, '조건이 맞지 않아요', cx, deckY + Math.max(10, r.h * 0.11), clamp(r.h * 0.05, 8, 11), ROSE, 800, 'center');
    }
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
      if (phase !== 'idle' && o.ok) st2 = 'ok';
      drawOptionCard(ctx, card, o, st2, i, state);
      boxes.push({ id: 'opt', i: i, x: card.x, y: card.y, w: card.w, h: card.h });
    }
    return boxes;
  };

  function drawOptionCard(ctx, c, o, state, i, opt) {
    var pad = Math.max(3, c.h * 0.08);
    ctx.save();
    if (state === 'bad') { ctx.translate(Math.sin(Date.now() / 40) * 1.6, 0); }
    rr(ctx, c.x, c.y, c.w, c.h, Math.min(12, c.h * 0.28));
    var g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff9'); g.addColorStop(1, '#e2faf1'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff7f8'); g.addColorStop(1, '#ffe9ee'); }
    else { g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff7e6'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#ffc2cd' : '#ffe0a8');
    ctx.lineWidth = 1.8; ctx.stroke();
    /* 번호 배지 */
    var bs = Math.min(c.h * 0.42, c.w * 0.16, 22);
    var bx = c.x + pad + bs * 0.5, by = c.y + c.h / 2;
    ctx.beginPath(); ctx.arc(bx, by, bs / 2, 0, Math.PI * 2);
    ctx.fillStyle = state === 'ok' ? '#2fbfa0' : (state === 'bad' ? '#e2576f' : '#ffffff');
    ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#ffc2cd' : '#ffd98a');
    ctx.lineWidth = 1.4; ctx.stroke();
    mono(ctx, String(i + 1), bx, by + 0.5, bs * 0.58, state === 'idle' ? '#a97500' : '#fff', 900, 'center');
    /* 라벨 */
    var tx = c.x + pad * 2 + bs;
    var tw = c.w - (tx - c.x) - pad;
    var label = String(o.label);
    var lines = label.split(' — ');
    if (lines.length > 1) {
      mtx(ctx, lines[0], tx + tw / 2, c.y + c.h * 0.36, clamp(c.h * 0.30, 9, 15), state === 'ok' ? '#0f7f6a' : (state === 'bad' ? '#c23a55' : INK), 900, 'center', tw - 4, 7);
      mtx(ctx, lines[1], tx + tw / 2, c.y + c.h * 0.70, clamp(c.h * 0.23, 7.5, 11.5), state === 'ok' ? '#2f8a72' : (state === 'bad' ? '#c86a7c' : SOFT), 700, 'center', tw - 4, 6.5);
    } else {
      mtx(ctx, label, tx + tw / 2, c.y + c.h / 2, clamp(c.h * 0.32, 9.5, 16), state === 'ok' ? '#0f7f6a' : (state === 'bad' ? '#c23a55' : INK), 900, 'center', tw - 4, 7);
    }
    if (state === 'ok') {
      /* 체크 표시는 카드 오른쪽 위 모서리로 — 종전에는 글자와 같은 높이에 있어
         '평행사변형'처럼 긴 라벨의 끝 글자 위에 겹쳐 그려졌다 */
      ctx.save();
      ctx.strokeStyle = 'rgba(47,191,160,.9)'; ctx.lineWidth = 2;
      ctx.beginPath();
      var cxk = c.x + c.w - pad - bs * 0.35, cyk = c.y + Math.min(18, c.h * 0.21);
      ctx.moveTo(cxk - bs * 0.20, cyk); ctx.lineTo(cxk - bs * 0.03, cyk + bs * 0.16); ctx.lineTo(cxk + bs * 0.22, cyk - bs * 0.18);
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------- 도면 워터마크 */
  A.drawBlueprint = function (ctx, r, t) {
    var fb = figBox(r);
    var cx = fb.x + fb.w * 0.5, cy = fb.y + fb.h * 0.52;
    var rad = Math.min(fb.w, fb.h) * 0.46;
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.strokeStyle = '#2f6f9f';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, rad * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.2;
    for (var i = 0; i < 3; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 3 + t * 0.04;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(-Math.PI / 2) * rad, cy + Math.sin(-Math.PI / 2) * rad);
    ctx.lineTo(cx + Math.cos(Math.PI / 6) * rad, cy + Math.sin(Math.PI / 6) * rad);
    ctx.lineTo(cx + Math.cos(Math.PI * 5 / 6) * rad, cy + Math.sin(Math.PI * 5 / 6) * rad);
    ctx.closePath(); ctx.stroke();
    ctx.setLineDash([3, 9]);
    ctx.beginPath(); ctx.moveTo(fb.x + 4, cy); ctx.lineTo(fb.x + fb.w - 4, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, fb.y + 4); ctx.lineTo(cx, fb.y + fb.h - 4); ctx.stroke();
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
      ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t - 40 * p.t * p.t, p.r * k, 0, Math.PI * 2); ctx.fill();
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
      g.addColorStop(0, '#cfefff'); g.addColorStop(1, '#eafbe6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    var ov = ctx.createLinearGradient(0, 0, 0, h);
    ov.addColorStop(0, 'rgba(255,255,255,.06)');
    ov.addColorStop(0.62, 'rgba(255,255,255,0)');
    ov.addColorStop(1, 'rgba(20,50,40,.28)');
    ctx.fillStyle = ov; ctx.fillRect(0, 0, w, h);

    /* 떠다니는 도형 */
    var shapes = [[0.13, 0.18, 30, 0.5], [0.80, 0.14, 26, 1.2], [0.22, 0.72, 22, 2.0], [0.86, 0.62, 34, 0.8]];
    for (var i = 0; i < shapes.length; i++) {
      var sp = shapes[i];
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.translate(w * sp[0], h * sp[1] + Math.sin(t * 0.8 + sp[3]) * 6);
      ctx.rotate(t * 0.25 + sp[3]);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,246,214,.55)';
      if (i % 2) { rr(ctx, -sp[2] / 2, -sp[2] / 2, sp[2], sp[2], 5); ctx.fill(); ctx.stroke(); }
      else {
        ctx.beginPath();
        ctx.moveTo(0, -sp[2] / 2); ctx.lineTo(sp[2] / 2, sp[2] / 2); ctx.lineTo(-sp[2] / 2, sp[2] / 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    /* 컴퍼스가 원을 그리는 중 */
    var cx = w * 0.5, cy = h * 0.50, rad = Math.min(w, h) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.5) * 0.6);
    var prog = (t * 0.35) % 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, rad, -Math.PI / 2, -Math.PI / 2 + Math.min(prog, 1.35) * Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,208,102,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.62, Math.PI / 2, Math.PI / 2 + Math.min(prog, 1.35) * Math.PI * 2); ctx.stroke();
    ctx.restore();

    /* 캐릭터 */
    var bob = Math.sin(t * 1.6) * 4;
    sprite(ctx, A.spr.builder, w * 0.17, h * 0.895 + bob, h * 0.34, 1, false);
    sprite(ctx, A.spr.golem, w * 0.83, h * 0.875 - bob, h * 0.26, 0.98, false);
    /* 하단 캡션 */
    ctx.save();
    var cg = ctx.createLinearGradient(0, h * 0.72, 0, h);
    cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,253,244,.92)');
    ctx.fillStyle = cg; ctx.fillRect(0, h * 0.72, w, h * 0.28);
    mtx(ctx, '성질 하나 맞힐 때마다 다리가 자란다', w * 0.5, h * 0.865, clamp(h * 0.045, 9, 15), '#5a6f8a', 800, 'center', w * 0.86, 8);
    ctx.restore();
  };

  global.Art6 = A;
})(window);
