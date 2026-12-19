/* ==========================================================================
   arcade/unit6-plane/js/art.js — 평면도형 쉘터 아트 레이어
   · 배경: 생성 일러스트(떠 있는 잔디 섬 + 가운데 빈 터) 2종(와이드/세로)
   · 캐릭터: 생성 3D 스프라이트(투명 WebP) — 건설가 · 슬라임 · 슬라임 킹 · 텐트
   · 게임 로직과 분리. 이미지가 없어도 엔진은 도형 실루엣으로 버틴다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function img(src) { var i = new Image(); i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = {
    wide: img(BASE + 'bg-wide.jpg'),
    tall: img(BASE + 'bg-tall.jpg'),
    okW: false, okT: false
  };
  A.bg.wide.onload = function () { A.bg.okW = true; };
  A.bg.tall.onload = function () { A.bg.okT = true; };

  /* ------------------------------------------------------------- 스프라이트
     {im, w, h, ok} — 로드 전에도 기본 비율로 자리를 잡는다. */
  function spr(src, ratio) {
    var im = img(src);
    var o = { im: im, w: ratio, h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ok = true; };
    im.onerror = function () { o.ok = false; };
    return o;
  }
  A.spr = {
    builder: spr(BASE + 'spr/builder.webp', 0.545),
    slime: spr(BASE + 'spr/slime.webp', 1.06),
    king: spr(BASE + 'spr/king.webp', 1.09),
    tent: spr(BASE + 'spr/tent.webp', 1.06)
  };

  /* --------------------------------------------------------------- 도형 */
  A.polyPath = function (ctx, cx, cy, r, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = (rot || 0) + Math.PI * 2 * i / n - Math.PI / 2;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  /* 눕힌(등축) 정다각형 — y를 sq배로 눌러 바닥처럼 보이게 */
  A.isoPath = function (ctx, cx, cy, r, n, sq, rot) {
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = (rot || 0) + Math.PI * 2 * i / n - Math.PI / 2;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * sq;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  A.polyPoints = function (cx, cy, r, n, sq, rot) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (rot || 0) + Math.PI * 2 * i / n - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * sq });
    }
    return pts;
  };

  A.shade = function (hex, amt) {
    var c = String(hex).replace('#', '');
    var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    function f(v) { return Math.max(0, Math.min(255, Math.round(v + 255 * amt))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  };

  A.roundRect = function (ctx, x, y, w, h, r) {
    var rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };

  A.shadow = function (ctx, x, y, rx, ry, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(38,60,40,' + (a || 0.26) + ')');
    g.addColorStop(0.65, 'rgba(38,60,40,' + ((a || 0.26) * 0.55) + ')');
    g.addColorStop(1, 'rgba(38,60,40,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(rx, ry));
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };

  /* ------------------------------------------------------------- 배경 그리기
     cover 로 채우되, 이미지 가운데의 빈 터가 캔버스 중앙에 오도록 오프셋 */
  A.drawBackground = function (ctx, w, h, useTall, cyTarget) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih);
      var dw = iw * s, dh = ih * s;
      var dx = (w - dw) / 2, dy = (h - dh) / 2;
      /* 빈 터 중심(이미지 세로 0.5 / 0.42)을 cyTarget 에 맞춘다 */
      var uy = useTall ? 0.42 : 0.5;
      dy = cyTarget - uy * dh;
      dy = Math.min(0, Math.max(h - dh, dy));
      ctx.drawImage(im, dx, dy, dw, dh);
      /* 살짝 밝게 + 하단 그늘 */
      var vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,0.10)');
      vg.addColorStop(0.62, 'rgba(255,255,255,0)');
      vg.addColorStop(1, 'rgba(28,60,40,0.16)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    /* 이미지가 없을 때 — 하늘 + 잔디 */
    var sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#8fd2f8');
    sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.56);
    var gr = ctx.createLinearGradient(0, h * 0.5, 0, h);
    gr.addColorStop(0, '#a8dd6b');
    gr.addColorStop(1, '#79c04f');
    ctx.fillStyle = gr;
    ctx.fillRect(0, h * 0.52, w, h * 0.48);
  };

  /* ------------------------------------------------------------- 미리보기
     타이틀 화면의 작은 쉘터 장면 — 배경 일러스트 위에 텐트·방·슬라임을 얹는다 */
  A.drawTitle = function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.05;
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var sc = Math.max(w / iw, h / ih) * 1.28;
      var dw = iw * sc, dh = ih * sc;
      var ux = 0.5, uy = useTall ? 0.42 : 0.5;
      var dx = w / 2 - ux * dw, dy = h * 0.52 - uy * dh;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#cdeeff');
      g.addColorStop(1, '#d8f0be');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    var cx = w * 0.5, cy = h * 0.56, R = Math.min(w, h) * 0.30;
    /* 쉘터 바닥(육각형) — 목재 테두리 + 잔디 */
    var deck = A.polyPoints(cx, cy, R * 0.92, 6, 0.58, 0);
    ctx.beginPath();
    ctx.moveTo(deck[0].x, deck[0].y);
    for (var k = 1; k < deck.length; k++) ctx.lineTo(deck[k].x, deck[k].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(30,50,30,0.18)';
    ctx.save();
    ctx.translate(0, R * 0.06);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#dcbe8c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,60,0.5)';
    ctx.lineWidth = Math.max(2, R * 0.02);
    ctx.stroke();

    var grass = A.polyPoints(cx, cy - R * 0.012, R * 0.82, 6, 0.58, 0);
    ctx.beginPath();
    ctx.moveTo(grass[0].x, grass[0].y);
    for (var k2 = 1; k2 < grass.length; k2++) ctx.lineTo(grass[k2].x, grass[k2].y);
    ctx.closePath();
    var gg = ctx.createLinearGradient(0, cy - R * 0.5, 0, cy + R * 0.5);
    gg.addColorStop(0, '#b6e57a');
    gg.addColorStop(1, '#8ccf58');
    ctx.fillStyle = gg;
    ctx.fill();

    /* 텐트 */
    if (A.spr.tent.ok) {
      var th = R * 0.80, tw = th * A.spr.tent.w / A.spr.tent.h;
      A.shadow(ctx, cx, cy + R * 0.12, tw * 0.34, tw * 0.12, 0.24);
      ctx.drawImage(A.spr.tent.im, cx - tw / 2, cy + R * 0.12 - th, tw, th);
    }

    /* 작은 방 2채 — 다각뿔 지붕 파빌리온 */
    for (var j = 0; j < 2; j++) {
      var ang = j ? -0.95 : -2.18;
      var px = cx + Math.cos(ang) * R * 0.82, py = cy + Math.sin(ang) * R * 0.50;
      var hs = R * 0.26, nn = j ? 5 : 3;
      var col = j ? '#45b3d4' : '#ef8a52';
      var wallH = hs * 0.46;
      A.shadow(ctx, px, py + hs * 0.12, hs * 0.72, hs * 0.24, 0.22);
      var bs = A.polyPoints(px, py, hs * 0.52, nn, 0.55, Math.PI / nn);
      var tp = A.polyPoints(px, py - wallH, hs * 0.50, nn, 0.55, Math.PI / nn);
      var apex = { x: px, y: py - wallH - hs * 0.52 };
      ctx.beginPath();
      ctx.moveTo(bs[0].x, bs[0].y);
      for (var b1 = 0; b1 < bs.length; b1++) ctx.lineTo(bs[b1].x, bs[b1].y);
      ctx.closePath();
      ctx.fillStyle = '#fffaf0';
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,160,110,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      var faces = [];
      for (var f = 0; f < nn; f++) {
        faces.push({ i: f, y: (tp[f].y + tp[(f + 1) % nn].y) / 2, lite: 0.5 + ((tp[f].x + tp[(f + 1) % nn].x) / 2 - px) / (hs * 1.2) });
      }
      faces.sort(function (a, b) { return a.y - b.y; });
      faces.forEach(function (fc) {
        var p1 = tp[fc.i], p2 = tp[(fc.i + 1) % nn];
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(apex.x, apex.y);
        ctx.closePath();
        var amt = -0.16 + (1 - fc.lite) * 0.34;
        ctx.fillStyle = A.shade(col, amt);
        ctx.fill();
        ctx.strokeStyle = A.shade(col, -0.28);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.arc(apex.x, apex.y - hs * 0.04, hs * 0.07, 0, 7);
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      // 문
      ctx.beginPath();
      ctx.moveTo(px - hs * 0.12, py - hs * 0.02);
      ctx.lineTo(px - hs * 0.12, py - wallH * 0.85);
      ctx.quadraticCurveTo(px, py - wallH * 1.15, px + hs * 0.12, py - wallH * 0.85);
      ctx.lineTo(px + hs * 0.12, py - hs * 0.02);
      ctx.closePath();
      ctx.fillStyle = '#c98b4b';
      ctx.fill();
    }

    /* 슬라임 */
    if (A.spr.slime.ok) {
      var sh = R * 0.28, sw = sh * A.spr.slime.w / A.spr.slime.h;
      var sx = cx + R * 0.96, sy = cy + R * 0.40;
      A.shadow(ctx, sx, sy + sh * 0.42, sw * 0.34, sw * 0.12, 0.22);
      ctx.drawImage(A.spr.slime.im, sx - sw / 2, sy + sh * 0.42 - sh, sw, sh);
    }

    /* 건설가 */
    if (A.spr.builder.ok) {
      var bh = R * 0.50, bw = bh * A.spr.builder.w / A.spr.builder.h;
      var bob = Math.sin(t * 2.4) * R * 0.012;
      var bxp = cx - R * 0.74, byp = cy + R * 0.46;
      A.shadow(ctx, bxp, byp + 2, bw * 0.32, bw * 0.11, 0.24);
      ctx.drawImage(A.spr.builder.im, bxp - bw / 2, byp - bh + bob, bw, bh);
    }

    /* 반짝이 */
    ctx.save();
    for (var s = 0; s < 5; s++) {
      var ph = t * 1.6 + s * 1.9;
      var ax = cx + Math.cos(ph) * R * (0.75 + 0.12 * Math.sin(ph * 2));
      var ay = cy + Math.sin(ph * 0.9) * R * 0.34;
      var al = 0.35 + 0.45 * Math.abs(Math.sin(ph * 2.2));
      ctx.globalAlpha = al;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(ax, ay, R * 0.022, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };

  global.Art6 = A;
})(window);
