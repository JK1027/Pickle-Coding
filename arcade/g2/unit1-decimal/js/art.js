/* ==========================================================================
   arcade/g2/unit1-decimal/js/art.js — 「소수 검수 컨베이어」 그래픽
   · 구름 위 물류 기지의 검수 라인: 크림 벨트 · 소인수 스캐너 아치 · 유한/순환 칸
   · 순환마디 포탑(점 찍기) · 분수 조립대 · 최종 검수 포탑
   · 모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', SKY = '#4dabf7';
  var MINT = '#2fbfa0', MINT_D = '#1f8f78', ROSE = '#e2576f', VIOLET = '#8b7cf0';

  var IMG = { wide: null, tall: null, scanner: null, boss: null, turret: null, loaded: 0, total: 5 };

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['scanner', 'spr/scanner.webp'], ['boss', 'spr/boss.webp'], ['turret', 'spr/turret.webp']
    ];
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
  /* 캔버스는 조합 문자(U+0307)를 합성하지 못하므로 점을 직접 찍는다 */
  function drawMarked(ctx, s, x, y, size, color, weight, align, base) {
    ctx.save();
    ctx.font = (weight || 700) + ' ' + size + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = base || 'alphabetic';
    var plain = String(s).replace(/\u0307/g, '');
    var total = ctx.measureText(plain).width;
    var cx = align === 'center' ? x - total / 2 : (align === 'right' ? x - total : x);
    var chars = String(s).split('');
    var prev = null;
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === '\u0307') {
        if (prev) {
          ctx.beginPath();
          ctx.fillStyle = color || INK;
          /* 앞선 0.72는 숫자 윗선(캡 높이)과 같은 높이라 점이 글자에 묻혀 '0.8̇'이 '0.8'로
             보였다 — 선택지 2.4(0.8×3)와 8/3(0.8̇×3)이 둘 다 보기에 있어 정답이 가려지는
             결함. 캡 높이 위로 띄워 점이 확실히 보이게 한다 */
          ctx.arc(prev.x + prev.w / 2, y - size * 0.98, Math.max(1.8, size * 0.08), 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }
      var w = ctx.measureText(ch).width;
      ctx.fillText(ch, cx, y);
      prev = { x: cx, w: w };
      cx += w;
    }
    ctx.restore();
  }

  function mtx(ctx, s, x, y, size, color, weight, align, base) {
    ctx.save();
    ctx.font = (weight || 700) + ' ' + size + 'px ' + MONO;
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
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 18 : blur;
    ctx.shadowOffsetY = offY === undefined ? 8 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  /* blur 없는 딱 떨어지는 아래 그림자 — 매 프레임 shadowBlur 를 쓰는 대신 납작한 판을 하나 더 그린다 */
  function plateShadow(ctx, x, y, w, h, r, off, color) {
    ctx.save();
    ctx.fillStyle = color || 'rgba(31,71,110,.10)';
    rr(ctx, x, y + off, w, h, r);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------- 정적 레이어 캐시
     배경 사진·베일, 판(보드), 카드·패널의 blur 그림자는 내용이 그대로면 매 프레임
     다시 그릴 필요가 없다. 오프스크린 캔버스에 한 번 그려 두고 blit만 한다
     (모바일 DPR 2 큰 캔버스에서 shadowBlur·큰 그라데이션이 프레임을 잡아먹던 것). */
  var LAYERS = {};
  function dprOf(ctx) {
    try {
      var m = ctx.getTransform ? ctx.getTransform() : null;
      if (m && m.a) return Math.abs(m.a) || 1;
    } catch (e) {}
    return 1;
  }
  function rk(v) { return Math.round(v * 10) / 10; }
  function cachedLayer(name, key, rx, ry, rw, rh, dpr, drawFn) {
    var e = LAYERS[name];
    var pw = Math.max(1, Math.round(rw * dpr)), ph = Math.max(1, Math.round(rh * dpr));
    if (!e || e.key !== key || e.canvas.width !== pw || e.canvas.height !== ph) {
      var c = document.createElement('canvas');
      c.width = pw; c.height = ph;
      var cx = c.getContext('2d');
      cx.scale(dpr, dpr);
      cx.translate(-rx, -ry);
      drawFn(cx);
      e = LAYERS[name] = { key: key, canvas: c };
    }
    return e;
  }

  /* -------------------------------------------------------------- backdrop */
  function drawBackdropRaw(ctx, w, h, tall, opts) {
    var img = tall ? IMG.tall : IMG.wide;
    if (!cover(ctx, img, w, h)) {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    /* 대비용 베일 */
    var veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255,255,255,.34)');
    veil.addColorStop(0.36, 'rgba(255,255,255,.10)');
    veil.addColorStop(1, 'rgba(255,250,235,.30)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
    if (opts.dim) { ctx.fillStyle = 'rgba(24,42,66,.34)'; ctx.fillRect(0, 0, w, h); }
  }
  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    /* 배경 사진·베일은 크기가 그대로면 한 번만 그린다(이미지 로드 완료 시 키가 바뀌어 다시 만든다) */
    var dpr = dprOf(ctx);
    var key = 'bd|' + Math.round(w) + 'x' + Math.round(h) + '|' + (tall ? 1 : 0) + '|' + (opts.dim ? 1 : 0) + '|' + IMG.loaded;
    var e = cachedLayer('backdrop', key, 0, 0, w, h, dpr, function (cx) { drawBackdropRaw(cx, w, h, tall, opts); });
    ctx.drawImage(e.canvas, 0, 0, w, h);

    /* 떠다니는 먼지 · 빛 입자 */
    var n = tall ? 16 : 22;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      var ph = (t * 0.35 + i * 0.41) % 1;
      py = (py + Math.sin(t * 0.4 + i) * 8 - ph * 12 + h) % h;
      var a = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,236,170,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.4 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------ board */
  function drawBoardRaw(ctx, b, opts) {
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.16)', 26, 12);
    var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    g.addColorStop(0, 'rgba(255,255,255,.93)');
    g.addColorStop(1, 'rgba(248,253,255,.90)');
    ctx.fillStyle = g;
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(26, b.w * 0.045));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(210,224,238,.9)';
    ctx.lineWidth = 1; ctx.stroke();
    /* 안쪽 점선 */
    if (opts.dashed !== false) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(34,49,74,.07)';
      rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, Math.min(20, b.w * 0.04));
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    /* 판은 보스 띠 유무로 높이만 바뀐다 — blur 그림자(26px)까지 캐시에 굽고 매 프레임 blit만 한다 */
    var dpr = dprOf(ctx);
    var pad = 48;
    var rx = Math.floor(b.x - pad), ry = Math.floor(b.y - pad);
    var rw = Math.ceil(b.w + pad * 2), rh = Math.ceil(b.h + pad * 2);
    var key = 'bo|' + rk(b.x) + ',' + rk(b.y) + ',' + rk(b.w) + ',' + rk(b.h) + '|' + (opts.dashed === false ? 0 : 1) + '|' + dpr;
    var e = cachedLayer('board', key, rx, ry, rw, rh, dpr, function (cx) { drawBoardRaw(cx, b, opts); });
    ctx.drawImage(e.canvas, rx, ry, rw, rh);
  }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(9, Math.min(12, b.w * 0.026));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.1, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.1, fs, '#b6c4d4', 700, 'right');
  }

  /* ------------------------------------------------------------ fraction draw */
  function drawFraction(ctx, cx, cy, size, n, d, opts) {
    opts = opts || {};
    var col = opts.color || INK;
    var barW = size * (opts.barW || 1.9);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + size + 'px ' + MONO;
    ctx.fillStyle = col;
    ctx.fillText(String(n), cx, cy - size * 0.62);
    ctx.fillText(String(d), cx, cy + size * 0.66);
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, size * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - barW / 2, cy);
    ctx.lineTo(cx + barW / 2, cy);
    ctx.stroke();
    ctx.restore();
  }

  /* ----------------------------------------------------------- decimal draw */
  /* dec = {lead:'0.', digits:[...], dots:[i,...], trail:'…'} */
  function decWidth(ctx, dec, size) {
    ctx.save();
    ctx.font = '900 ' + size + 'px ' + MONO;
    var w = ctx.measureText(dec.lead).width;
    dec.digits.forEach(function (x) { w += ctx.measureText(x).width * 1.25; });
    if (dec.trail) w += ctx.measureText(dec.trail).width * 0.8;
    ctx.restore();
    return w;
  }

  function drawDecimal(ctx, cx, cy, size, dec, opts) {
    opts = opts || {};
    var col = opts.color || INK;
    var dotCol = opts.dotColor || ROSE;
    ctx.save();
    ctx.font = '900 ' + size + 'px ' + MONO;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var total = decWidth(ctx, dec, size);
    var x = cx - total / 2;
    ctx.fillStyle = col;
    ctx.fillText(dec.lead, x, cy);
    x += ctx.measureText(dec.lead).width;
    dec.digits.forEach(function (ch, i) {
      var dw = ctx.measureText(ch).width;
      ctx.fillStyle = col;
      ctx.fillText(ch, x + dw * 0.06, cy);
      if (dec.dots && dec.dots.indexOf(i) >= 0) {
        var dx = x + dw * 0.56, dy = cy - size * 0.52;
        ctx.save();
        ctx.shadowColor = 'rgba(226,87,111,.55)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.fillStyle = dotCol;
        ctx.arc(dx, dy, Math.max(2.4, size * 0.085), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      x += dw * 1.25;
    });
    if (dec.trail) {
      ctx.fillStyle = opts.trailColor || '#9aabc0';
      ctx.fillText(dec.trail, x, cy);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ belt */
  function drawBelt(ctx, rect, t, opts) {
    opts = opts || {};
    var h = rect.h;
    var r = h * 0.42;
    ctx.save();
    /* 그림자 */
    ctx.fillStyle = 'rgba(34,49,74,.10)';
    rr(ctx, rect.x, rect.y + h * 0.5, rect.w, h * 0.72, r);
    ctx.fill();
    /* 벨트 본체 */
    var g = ctx.createLinearGradient(0, rect.y, 0, rect.y + h);
    g.addColorStop(0, opts.dark ? '#3a4a63' : '#43536e');
    g.addColorStop(1, opts.dark ? '#26334a' : '#2f3d55');
    ctx.fillStyle = g;
    rr(ctx, rect.x, rect.y, rect.w, h, r);
    ctx.fill();
    /* 위쪽 크림 트림 */
    ctx.fillStyle = 'rgba(255,248,230,.92)';
    rr(ctx, rect.x + 4, rect.y + 3, rect.w - 8, Math.max(4, h * 0.14), h * 0.07);
    ctx.fill();
    /* 흐르는 홈 */
    var step = Math.max(18, h * 0.55);
    var off = (t * (opts.speed || 46)) % step;
    ctx.save();
    rr(ctx, rect.x + 8, rect.y + h * 0.2, rect.w - 16, h * 0.56, h * 0.2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.10)';
    ctx.lineWidth = Math.max(3, h * 0.08);
    for (var x = rect.x - step + off; x < rect.x + rect.w + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, rect.y + h * 0.24);
      ctx.lineTo(x - h * 0.3, rect.y + h * 0.76);
      ctx.stroke();
    }
    ctx.restore();
    /* 롤러 */
    var rr2 = Math.max(6, h * 0.26);
    var n = Math.max(2, Math.floor(rect.w / (rr2 * 3.4)));
    var gap = rect.w / n;
    for (var i = 0; i < n; i++) {
      var cx = rect.x + gap * (i + 0.5);
      var cy = rect.y + h + rr2 * 0.32;
      ctx.beginPath();
      ctx.fillStyle = '#fdf6e6';
      ctx.arc(cx, cy, rr2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = '#e2d5bd';
      ctx.arc(cx, cy, rr2 * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 2.4 + i);
      ctx.strokeStyle = 'rgba(160,140,100,.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-rr2 * 0.34, 0); ctx.lineTo(rr2 * 0.34, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- scanner */
  function drawScanner(ctx, x, y, h, opts) {
    opts = opts || {};
    if (!IMG.scanner || !IMG.scanner.width) return;
    var w = h * (IMG.scanner.width / IMG.scanner.height);
    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.flip) { ctx.translate(x + w / 2, 0); ctx.scale(-1, 1); ctx.translate(-(x + w / 2), 0); }
    if (opts.bob !== false) y += Math.sin((opts.t || 0) * 2.2) * h * 0.02;
    ctx.drawImage(IMG.scanner, x, y, w, h);
    ctx.restore();
    return { x: x, y: y, w: w, h: h };
  }

  function drawTurret(ctx, x, y, h, opts) {
    opts = opts || {};
    if (!IMG.turret || !IMG.turret.width) return;
    var w = h * (IMG.turret.width / IMG.turret.height);
    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.bob !== false) y += Math.sin((opts.t || 0) * 1.6) * h * 0.02;
    ctx.drawImage(IMG.turret, x, y, w, h);
    ctx.restore();
    return { x: x, y: y, w: w, h: h };
  }

  function drawBoss(ctx, x, y, h, opts) {
    opts = opts || {};
    if (!IMG.boss || !IMG.boss.width) return;
    var w = h * (IMG.boss.width / IMG.boss.height);
    ctx.save();
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (opts.bob !== false) y += Math.sin((opts.t || 0) * 1.7) * h * 0.025;
    ctx.drawImage(IMG.boss, x, y, w, h);
    ctx.restore();
    return { x: x, y: y, w: w, h: h };
  }

  /* ------------------------------------------------------- 소인수 스캔 칩 */
  function drawScanPanelBg(ctx, rect, state, alpha) {
    var x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    shadow(ctx, 'rgba(31,71,110,.12)', 14, 5);
    ctx.fillStyle = 'rgba(255,255,255,.96)';
    rr(ctx, x, y, w, h, Math.min(16, h * 0.3)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = state === 1 ? '#b8dcff' : '#dfe8f2';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  function drawScanPanel(ctx, rect, info, scan, opts) {
    opts = opts || {};
    var x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    var fs = Math.max(10, Math.min(15, w * 0.045));
    /* 스캔은 정답색(초록/빨강)을 노출하지 않고 중립 파랑 톤으로 소인수만 보여 준다 */
    var state = info ? 1 : 0;
    if (opts.alpha === undefined) {
      var dpr = dprOf(ctx);
      var pad = 24;
      var key = 'sp|' + rk(x) + ',' + rk(y) + ',' + rk(w) + ',' + rk(h) + '|' + state + '|' + dpr;
      var e = cachedLayer('scanpanel', key, x - pad, y - pad, w + pad * 2, h + pad * 2, dpr, function (cx) {
        drawScanPanelBg(cx, rect, state);
      });
      ctx.drawImage(e.canvas, x - pad, y - pad, w + pad * 2, h + pad * 2);
    } else {
      drawScanPanelBg(ctx, rect, state, opts.alpha);
    }

    if (!info) {
      /* 스캔 중 */
      var p = clamp(scan, 0, 1);
      mtx(ctx, 'SCAN', x + w * 0.06, y + h * 0.42, fs * 0.86, '#7d8da6', 700);
      var bx = x + w * 0.22, bw = w * 0.66, by = y + h * 0.56, bh = Math.max(5, h * 0.13);
      ctx.fillStyle = '#e9f1f9';
      rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
      var g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, '#8fe0ff'); g.addColorStop(1, '#4dabf7');
      ctx.fillStyle = g;
      rr(ctx, bx, by, Math.max(bh, bw * p), bh, bh / 2); ctx.fill();
      mtx(ctx, Math.round(p * 100) + '%', x + w * 0.94, y + h * 0.44, fs * 0.82, '#4dabf7', 800, 'right');
      return;
    }
    ctx.save();
    /* 분해 결과 (중립 표시 — 유한/순환 판단은 학생이 직접 한다) */
    var label = info.reduced
      ? info.rn + '/' + info.rd + '  (분모 ' + (info.factors.join('·') || '1') + ')'
      : '분모 ' + info.rd + ' = ' + (info.factors.join('·') || '1');
    mtx(ctx, info.reduced ? '약분' : '소인수', x + w * 0.055, y + h * 0.34, fs * 0.78, '#7d98b5', 800);
    mtx(ctx, label, x + w * 0.055, y + h * 0.68, fitSize(ctx, label, w * 0.74, fs * 0.96, 900, 9), '#1e4e79', 900);
    /* 중립 스캔 완료 램프 */
    var lx = x + w - h * 0.36, ly = y + h * 0.5;
    ctx.beginPath();
    ctx.fillStyle = 'rgba(77,171,247,.16)';
    ctx.arc(lx, ly, h * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#4dabf7';
    ctx.arc(lx, ly, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* -------------------------------------------------------------- index tag */
  function drawCardBg(ctx, w, h, state) {
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.35)' : 'rgba(120,95,30,.22)', 16, 7);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    if (state === 'bad') { g.addColorStop(0, '#fff4f6'); g.addColorStop(1, '#ffe3e9'); }
    else if (state === 'ok') { g.addColorStop(0, '#f6fffb'); g.addColorStop(1, '#dff8ee'); }
    else { g.addColorStop(0, '#fffef8'); g.addColorStop(1, '#fff4d9'); }
    ctx.fillStyle = g;
    rr(ctx, 0, 0, w, h, Math.min(16, w * 0.14)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = state === 'bad' ? '#ffb3c1' : (state === 'ok' ? '#9fe4d2' : '#f2cf86');
    ctx.lineWidth = 2; ctx.stroke();

    /* 상단 띠 */
    ctx.save();
    rr(ctx, 0, 0, w, h, Math.min(16, w * 0.14)); ctx.clip();
    ctx.fillStyle = state === 'bad' ? 'rgba(226,87,111,.12)' : 'rgba(255,197,61,.18)';
    ctx.fillRect(0, 0, w, h * 0.2);
    ctx.restore();
    mtx(ctx, 'FRAC', w * 0.5, h * 0.145, Math.max(7, w * 0.085), '#b08d3c', 800, 'center');
    /* 구겨진 모서리 */
    ctx.beginPath();
    ctx.moveTo(w, h * 0.84);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.86, h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(224,163,0,.10)';
    ctx.fill();
  }
  function drawCard(ctx, rect, n, d, opts) {
    opts = opts || {};
    var w = rect.w, h = rect.h, x = rect.x, y = rect.y;
    var state = opts.state || 'run';
    /* 회전·확대 전에 캔버스 DPR을 읽는다 — 스캔 중 살짝 커지는 scale을 DPR로 오인하지 않게 */
    var dpr = dprOf(ctx);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.scale && opts.scale !== 1) ctx.scale(opts.scale, opts.scale);
    ctx.translate(-w / 2, -h / 2);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    /* 카드 판(그림자·그라데이션·FRAC 띠)은 크기·상태가 같으면 캐시를 blit — 분수 글자만 매번 그린다 */
    var pad = 24;
    var key = 'cd|' + rk(w) + 'x' + rk(h) + '|' + state + '|' + dpr;
    var e = cachedLayer('card', key, -pad, -pad, w + pad * 2, h + pad * 2, dpr, function (cx) {
      /* cachedLayer가 이미 (-rx,-ry)=(pad,pad)만큼 옮겨 두었다 — 여기서 pad를 한 번 더
         옮기면 카드 판만 오른쪽·아래로 24px 밀려 잘리고, 분수 글자(진짜 카드 중심)는
         왼쪽 위로 치우쳐 분자 '1'이 카드 위 테두리에 걸렸다 */
      drawCardBg(cx, w, h, state);
    });
    ctx.drawImage(e.canvas, -pad, -pad, w + pad * 2, h + pad * 2);
    drawFraction(ctx, w / 2, h * 0.58, Math.min(w * 0.40, h * 0.34), n, d, { color: '#22314a' });
    ctx.restore();
  }

  /* ------------------------------------------------------ 공약수 봉인 배지 */
  function drawSealBadge(ctx, cardRect, gcdVal, t) {
    var w = cardRect.w, h = cardRect.h, x = cardRect.x, y = cardRect.y;
    ctx.save();
    /* 카드 모서리 금색 봉인 띠 */
    rr(ctx, x, y, w, h, Math.min(16, w * 0.14));
    ctx.clip();
    ctx.fillStyle = 'rgba(255,197,61,.26)';
    ctx.translate(x + w * 0.85, y + h * 0.15);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-w * 0.7, -5, w * 1.4, 10);
    ctx.restore();

    /* 탭 가능한 ÷g 약분 알약 */
    var bw = Math.max(54, w * 0.88);
    var bh = Math.max(22, Math.min(30, h * 0.28));
    var bx = x + (w - bw) / 2;
    var by = y + h - bh * 0.52;
    var pulse = 0.5 + 0.5 * Math.sin((t || 0) * 5.2);
    ctx.save();
    shadow(ctx, 'rgba(224,163,0,.35)', 10 + pulse * 4, 4);
    var g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, '#ffe88a');
    g.addColorStop(1, '#ffc133');
    ctx.fillStyle = g;
    rr(ctx, bx, by, bw, bh, bh / 2);
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#c48d00';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    var fs = fitSize(ctx, '÷' + gcdVal + ' 약분', bw - 10, Math.min(12.5, bh * 0.52), 900, 8.5);
    txt(ctx, '÷' + gcdVal + ' 약분', bx + bw / 2, by + bh / 2 + 0.5, fs, '#3a2500', 900, 'center', 'middle');
    ctx.restore();
    return { id: 'seal', x: bx - 4, y: by - 4, w: bw + 8, h: bh + 8 };
  }

  /* --------------------------------------------------------- 예고 카드 큐 */
  function drawPreviewCard(ctx, L, nextTask, t) {
    if (!nextTask || nextTask.kind !== 'classify') return;
    if (!L || !L.inner || L.inner.h < 240 || L.inner.w < 300) return;
    var ps = clamp(L.cardS * 0.62, 34, 62);
    var rightLimit = L.belt.x + L.belt.w - 4;
    var px = Math.min(L.entryX + L.cardS * 0.68, rightLimit - ps);
    var py = L.belt.y - ps + L.belt.h * 0.16;
    if (px < L.entryX + L.cardS * 0.22) return;
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawCard(ctx, { x: px, y: py + Math.sin((t || 0) * 2.2) * 1.5, w: ps, h: ps }, nextTask.n, nextTask.d, { state: 'run' });
    ctx.globalAlpha = 0.85;
    mtx(ctx, 'NEXT', px + ps / 2, py - 5, Math.max(7, Math.min(9.5, ps * 0.19)), '#7d98b5', 800, 'center', 'bottom');
    ctx.restore();
  }

  /* --------------------------------------------------------- 스파크 파티클 */
  function drawSparks(ctx, sparks) {
    if (!sparks || !sparks.length) return;
    ctx.save();
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var k = clamp(1 - s.t / s.dur, 0, 1);
      ctx.globalAlpha = k;
      ctx.fillStyle = s.color || '#ffc53d';
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(1.2, s.r * k), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------- 포탑 도트탄 발사 */
  function drawShots(ctx, shots) {
    if (!shots || !shots.length) return;
    ctx.save();
    for (var i = 0; i < shots.length; i++) {
      var sh = shots[i];
      var k = clamp(sh.t / sh.dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 2);
      var cx = lerp(sh.sx, sh.tx, e);
      var cy = lerp(sh.sy, sh.ty, e);
      var tk = Math.max(0, e - 0.24);
      var px = lerp(sh.sx, sh.tx, tk);
      var py = lerp(sh.sy, sh.ty, tk);
      /* 빔 꼬리 */
      ctx.strokeStyle = 'rgba(226,87,111,' + (0.35 + 0.5 * (1 - k)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(3, 7 * (1 - k * 0.4));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      /* 탄두 */
      ctx.fillStyle = '#fff5f7';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ROSE;
      ctx.lineWidth = 2;
      ctx.stroke();
      /* 조준 링 */
      ctx.strokeStyle = 'rgba(226,87,111,' + (0.28 + 0.45 * k).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sh.tx, sh.ty, 14 - k * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------- bins */
  function drawBins(ctx, rects, counts, opts) {
    opts = opts || {};
    var labels = ['유한소수', '순환소수'];
    var subs = ['2와 5뿐', '다른 소인수'];
    var cols = [MINT, '#f0a83a'];
    var colsD = [MINT_D, '#c07a10'];
    var icons = ['✓', '∞'];
    for (var i = 0; i < 2; i++) {
      var br = rects[i];
      var bnc = (opts.bounce && opts.bounce[i]) ? opts.bounce[i] : 0;
      var dy = bnc > 0 ? -Math.sin(bnc * Math.PI) * 7 : 0;
      var r = dy ? { x: br.x, y: br.y + dy, w: br.w, h: br.h } : br;
      var active = opts.hl === i || bnc > 0.15;
      var bad = opts.bad === i;
      var brad = Math.min(20, r.w * 0.1);
      plateShadow(ctx, r.x, r.y, r.w, r.h, brad, active ? 8 : 6, bad ? 'rgba(226,87,111,.20)' : 'rgba(31,71,110,.11)');
      ctx.save();
      var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, bad ? '#fff0f3' : (i === 0 ? '#eefcf6' : '#fff8e8'));
      ctx.fillStyle = g;
      rr(ctx, r.x, r.y, r.w, r.h, brad);
      ctx.fill();
      ctx.strokeStyle = bad ? '#ffb3c1' : (active ? cols[i] : (i === 0 ? '#bfe9cf' : '#ffe0a8'));
      ctx.lineWidth = active ? 3 : 2;
      ctx.stroke();

      /* 입구 슬롯 */
      var mw = r.w * 0.62, mh = Math.max(7, r.h * 0.10);
      var slotAlpha = active ? 0.34 : 0.16;
      ctx.fillStyle = bad ? 'rgba(226,87,111,.16)' : (i === 0 ? 'rgba(47,191,160,' + slotAlpha + ')' : 'rgba(240,168,58,' + (slotAlpha + 0.02) + ')');
      rr(ctx, r.x + (r.w - mw) / 2, r.y + r.h * 0.10, mw, mh, mh / 2);
      ctx.fill();
      ctx.strokeStyle = i === 0 ? 'rgba(47,191,160,.45)' : 'rgba(224,163,0,.45)';
      ctx.lineWidth = 1.4; ctx.stroke();

      /* 아이콘 · 라벨 */
      var isz = Math.min(r.w * 0.16, r.h * 0.3);
      ctx.beginPath();
      ctx.fillStyle = i === 0 ? 'rgba(78,203,113,.14)' : 'rgba(240,168,58,.16)';
      ctx.arc(r.x + r.w * 0.2, r.y + r.h * 0.46, isz * 0.72, 0, Math.PI * 2);
      ctx.fill();
      txt(ctx, icons[i], r.x + r.w * 0.2, r.y + r.h * 0.46, isz * 0.9, colsD[i], 900, 'center', 'middle');
      var lfs = Math.max(10, Math.min(18, r.w * 0.105));
      txt(ctx, labels[i], r.x + r.w * 0.32, r.y + r.h * 0.42, lfs, INK, 900);
      txt(ctx, subs[i], r.x + r.w * 0.32, r.y + r.h * 0.58, Math.max(8, lfs * 0.62), DIM, 700);

      /* 개수 */
      mtx(ctx, String(counts[i] || 0), r.x + r.w * 0.88, r.y + r.h * 0.62, Math.min(r.w * 0.17, r.h * 0.3), colsD[i], 900, 'right');

      /* 키 힌트 */
      mtx(ctx, i === 0 ? '←' : '→', r.x + r.w * 0.88, r.y + r.h * 0.87, Math.max(10, r.h * 0.16), '#b6c4d4', 800, 'right');
      ctx.restore();
    }
  }

  /* ------------------------------------------------------- classify layout */
  function classifyLayout(b, tall) {
    var pad = Math.max(10, b.w * 0.035);
    var inner = { x: b.x + pad, y: b.y + pad + 12, w: b.w - pad * 2, h: b.h - pad * 2 - 12 };
    /* 넓은 화면에서 벨트가 지나치게 길어지지 않게 가운데로 모은다 */
    var maxW = tall ? inner.w : Math.min(inner.w, 880);
    if (maxW < inner.w) {
      inner = { x: inner.x + (inner.w - maxW) / 2, y: inner.y, w: maxW, h: inner.h };
    }
    var tallish = inner.w / inner.h < 0.9;
    /* 낮은 가로 화면(캔버스 높이 250~300)에서만 최소값을 낮춰 패널·카드·벨트·칸이
       겹치지 않게 한다 — inner.h ≥ 260(390×844·1024×600·1280×720)은 종전 84/46/58 그대로 */
    var smallInner = inner.h < 260;
    var binsH = clamp(inner.h * (tallish ? 0.29 : 0.26), smallInner ? 60 : 84, tallish ? 210 : 150);
    var binsY = inner.y + inner.h - binsH;
    var gap = inner.w * 0.05;
    var bw = (inner.w - gap) / 2;
    var bins = [
      { x: inner.x, y: binsY, w: bw, h: binsH },
      { x: inner.x + bw + gap, y: binsY, w: bw, h: binsH }
    ];
    var beltH = clamp(inner.h * 0.15, smallInner ? 30 : 46, 92);
    var beltY = inner.y + inner.h * (tallish ? 0.50 : 0.43);
    var belt = { x: inner.x + inner.w * 0.04, y: beltY, w: inner.w * 0.92, h: beltH };
    var cardS = clamp(Math.min(beltH * 1.5, inner.w * 0.26), smallInner ? 42 : 58, tallish ? 130 : 110);
    var entryX = inner.x + inner.w * 0.84;
    var gateX = inner.x + inner.w * 0.24;
    return {
      inner: inner, bins: bins, belt: belt, cardS: cardS, entryX: entryX, gateX: gateX,
      cardY: beltY - cardS + beltH * 0.18
    };
  }

  /* ------------------------------------------------------------ decimal tray */
  function decimalLayout(b, nDigits) {
    var pad = Math.max(10, b.w * 0.035);
    var inner = { x: b.x + pad, y: b.y + pad + 12, w: b.w - pad * 2, h: b.h - pad * 2 - 12 };
    var size = 38;
    var wide = inner.w > inner.h;
    /* 낮은 가로 화면 — 트레이·확인 버튼·안내 문장이 보드 아래로 넘치지 않게 높이를 맞춘다
       (667×375는 inner.h 176이라 84, 740×420·844×390은 104, inner.h ≥ 260은 종전 132) */
    var trayMin = wide ? (inner.h < 200 ? 84 : (inner.h < 260 ? 104 : 132)) : 132;
    var trayH = clamp(inner.h * (wide ? 0.36 : 0.42), trayMin, 244);
    var trayW = Math.min(inner.w * 0.92, wide ? 640 : inner.w);
    var tray = {
      x: inner.x + (inner.w - trayW) / 2,
      y: inner.y + inner.h * (wide ? 0.13 : 0.10),
      w: trayW, h: trayH
    };
    return { inner: inner, tray: tray, size: size, wide: wide };
  }

  function drawTrayBg(ctx, tray) {
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.14)', 18, 8);
    var g = ctx.createLinearGradient(0, tray.y, 0, tray.y + tray.h);
    g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff6df');
    ctx.fillStyle = g;
    rr(ctx, tray.x, tray.y, tray.w, tray.h, Math.min(22, tray.w * 0.05)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#f2cf86'; ctx.lineWidth = 2; ctx.stroke();
    mtx(ctx, 'CYCLE TURRET · 순환마디 포탑', tray.x + tray.w * 0.05, tray.y + tray.h * 0.17,
      Math.max(8, Math.min(11, tray.w * 0.026)), '#b08d3c', 800);
    ctx.restore();
  }

  function drawDecimalTray(ctx, L, task, state, t) {
    var tray = L.tray;
    var hit = [];
    var dpr = dprOf(ctx);
    var tpad = 30;
    var tkey = 'tr|' + rk(tray.x) + ',' + rk(tray.y) + ',' + rk(tray.w) + ',' + rk(tray.h) + '|' + dpr;
    var te = cachedLayer('tray', tkey, tray.x - tpad, tray.y - tpad, tray.w + tpad * 2, tray.h + tpad * 2, dpr, function (cx) {
      drawTrayBg(cx, tray);
    });
    ctx.drawImage(te.canvas, tray.x - tpad, tray.y - tpad, tray.w + tpad * 2, tray.h + tpad * 2);

    /* 소수 표기 */
    var size = L.size;
    var totalDigits = task.digits.length;
    /* 판 높이 상한을 트레이 높이의 0.64로 — 낮은 가로 트레이(84~104)에서도 판 윗면이
       트레이 제목('CYCLE TURRET · 순환마디 포탑')을 덮지 않게 */
    var plateW = clamp(Math.min(tray.w * 0.185, tray.h * 0.64), 38, 78);
    size = Math.max(24, Math.min(46, plateW * 0.62));
    var plateH = plateW * 1.16;
    var gap = plateW * 0.16;
    ctx.save();
    ctx.font = '900 ' + size + 'px ' + MONO;
    var leadW = ctx.measureText('0.').width + plateW * 0.12;
    ctx.restore();
    var trailW = size * 0.42;
    var allW = leadW + totalDigits * plateW + (totalDigits - 1) * gap + trailW;
    var startX = tray.x + (tray.w - allW) / 2;
    var cy = tray.y + tray.h * 0.56;
    var top = cy - plateH / 2;

    /* 조준 렌즈 */
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#e7b95a';
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(tray.x + tray.w / 2, cy, Math.min(tray.h * 0.42, tray.w * 0.36), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(tray.x + tray.w * 0.12, cy);
    ctx.lineTo(tray.x + tray.w * 0.2, cy);
    ctx.moveTo(tray.x + tray.w * 0.8, cy);
    ctx.lineTo(tray.x + tray.w * 0.88, cy);
    ctx.stroke();
    ctx.restore();

    mtx(ctx, '0.', startX, cy, size, INK, 900, 'left', 'middle');
    var px = startX + leadW;
    var digitPts = [];
    for (var i = 0; i < totalDigits; i++) {
      var marked = !!state.dots[i];
      var r = { x: px, y: top, w: plateW, h: plateH };
      digitPts.push({ x: r.x + r.w / 2, y: r.y - plateW * 0.14 });
      /* 순환점은 판 위(-plateW*0.14)에 찍힌다 — 점 자체를 탭해도 그 자리가 눌리게
         터치 영역을 위로 plateW*0.28 만큼 넓힌다(예전에는 점을 탭하면 반응이 없었다) */
      hit.push({ id: 'digit', i: i, x: r.x, y: r.y - plateW * 0.28, w: r.w, h: r.h + plateW * 0.28 });
      var pr = Math.min(14, plateW * 0.22);
      plateShadow(ctx, r.x, r.y, r.w, r.h, pr, Math.max(3, plateW * 0.07), marked ? 'rgba(226,87,111,.22)' : 'rgba(31,71,110,.10)');
      ctx.save();
      ctx.fillStyle = marked ? '#fff4f7' : '#ffffff';
      rr(ctx, r.x, r.y, r.w, r.h, pr); ctx.fill();
      ctx.strokeStyle = marked ? '#ff9db0' : '#dfe8f2';
      ctx.lineWidth = marked ? 2.4 : 1.6; ctx.stroke();
      ctx.restore();
      mtx(ctx, task.digits[i], r.x + r.w / 2, r.y + r.h * 0.6, plateW * 0.58, INK, 900, 'center', 'middle');
      /* 눈금 번호 */
      mtx(ctx, String(i + 1), r.x + r.w / 2, r.y + r.h + Math.max(8, plateW * 0.19),
        Math.max(8, plateW * 0.2), '#b6c4d4', 700, 'center');
      /* 점 */
      if (marked) {
        var pop = state.pop && state.pop[i] ? clamp(1 - state.pop[i] / 0.35, 0, 1) : 1;
        var rad = Math.max(3, plateW * 0.105) * (1 + 0.5 * (1 - pop));
        ctx.save();
        ctx.shadowColor = 'rgba(226,87,111,.6)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.fillStyle = ROSE;
        ctx.arc(r.x + r.w / 2, r.y - plateW * 0.14, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(226,87,111,.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y - plateW * 0.02);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h * 0.16);
        ctx.stroke();
      }
      px += plateW + gap;
    }
    mtx(ctx, '…', px + trailW * 0.1, cy, size, '#9aabc0', 900, 'left', 'middle');

    /* 확인 버튼 */
    var btnW = Math.min(tray.w * 0.62, 260), btnH = Math.max(40, Math.min(50, tray.h * 0.22));
    var btn = { x: tray.x + (tray.w - btnW) / 2, y: tray.y + tray.h + Math.max(16, tray.h * 0.09), w: btnW, h: btnH };
    hit.push({ id: 'confirm', x: btn.x, y: btn.y, w: btn.w, h: btn.h });
    drawBtn(ctx, btn, '확인', 'check', state.nudge ? 1 : 0);
    return { hit: hit, confirm: btn, digitPts: digitPts };
  }

  function drawBtnBg(ctx, r, label) {
    shadow(ctx, 'rgba(224,163,0,.3)', 14, 6);
    var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#ffc53d');
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.4)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#f2b52c'; ctx.lineWidth = 1.6; ctx.stroke();
    var fs = fitSize(ctx, label, r.w - 14, Math.min(r.h * 0.42, r.w * 0.16), 900, 9);
    txt(ctx, label, r.x + r.w / 2, r.y + r.h / 2, fs, '#3a2500', 900, 'center', 'middle');
  }
  function drawBtn(ctx, r, label, icon, nudge) {
    var dpr = dprOf(ctx);
    var pad = 26;
    var rx = Math.floor(r.x - pad), ry = Math.floor(r.y - pad), rw = Math.ceil(r.w + pad * 2), rh = Math.ceil(r.h + pad * 2);
    var key = 'bt|' + rk(r.x) + ',' + rk(r.y) + ',' + rk(r.w) + ',' + rk(r.h) + '|' + label + '|' + dpr;
    var e = cachedLayer('btn', key, rx, ry, rw, rh, dpr, function (cx) { drawBtnBg(cx, r, label); });
    ctx.save();
    if (nudge) { ctx.translate(Math.sin(nudge * 40) * 3, 0); }
    ctx.drawImage(e.canvas, rx, ry, rw, rh);
    ctx.restore();
  }

  function drawPlainBtn(ctx, r, label, kind, active) {
    ctx.save();
    var rad = Math.min(12, r.h * 0.28);
    var off = Math.max(2, Math.min(4, r.h * 0.09));
    ctx.fillStyle = kind === 'key' ? '#dfe8f2' : '#ffe6b0';
    rr(ctx, r.x, r.y + off, r.w, r.h, rad); ctx.fill();
    ctx.fillStyle = kind === 'key' ? '#ffffff' : (active ? '#fff8e6' : '#ffffff');
    rr(ctx, r.x, r.y, r.w, r.h - off, rad); ctx.fill();
    ctx.strokeStyle = kind === 'key' ? '#dfe8f2' : '#ffe0a8';
    ctx.lineWidth = 1.6; ctx.stroke();
    var fs = Math.min(r.h * 0.44, r.w * 0.4);
    mtx(ctx, label, r.x + r.w / 2, r.y + (r.h - off) / 2 + 1, fs, '#22314a', 900, 'center', 'middle');
    ctx.restore();
  }

  /* ------------------------------------------------------------ fraction bench */
  function fracLayout(b, tall) {
    var pad = Math.max(10, b.w * 0.035);
    var inner = { x: b.x + pad, y: b.y + pad + 12, w: b.w - pad * 2, h: b.h - pad * 2 - 12 };
    var maxW = tall ? inner.w : Math.min(inner.w, 940);
    if (maxW < inner.w) inner = { x: inner.x + (inner.w - maxW) / 2, y: inner.y, w: maxW, h: inner.h };
    var wide = inner.w > inner.h * 1.15;
    var L = { inner: inner, wide: wide, keys: [] };

    if (!wide) {
      /* ── 세로: 소수 → 분수 슬롯 + 분모 카드 → 키패드 → 조립 ──
         풀블리드로 캔버스가 가로로 넓어진 화면(360×640, 보스 띠 포함)에서도
         소수 패널·'분자' 라벨·분수 슬롯·분모 라벨·키패드가 겹치지 않도록
         남은 높이로 슬롯 크기와 세로 위치를 계산한다. */
      var kCols = 6, kGap = 6;
      var keyW = Math.min((inner.w * 0.9 - kGap * (kCols - 1)) / kCols, 62);
      var keyH = Math.min(keyW * 0.86, 44);
      var kx = inner.x + (inner.w - (keyW * kCols + kGap * (kCols - 1))) / 2;
      var ky = inner.y + inner.h * 0.565;
      L.pct = { x: inner.x + inner.w * 0.06, y: inner.y + inner.h * 0.02, w: inner.w * 0.88, h: clamp(inner.h * 0.10, 36, 56) };
      var pctBot = L.pct.y + L.pct.h;
      var slotTop = pctBot + 22;
      var slotRoom = Math.max(90, ky - slotTop - 52);
      var slotW = clamp(Math.min(inner.w * 0.2, slotRoom / 2), 40, 70);
      var cx = inner.x + inner.w * 0.30;
      var cy = (slotTop + ky - 2) / 2;
      L.num = { x: cx - slotW / 2, y: cy - slotW - 8, w: slotW, h: slotW };
      L.den = { x: cx - slotW / 2, y: cy + 8, w: slotW, h: slotW };
      L.barY = cy;
      var cardW = clamp(inner.w * 0.17, 46, 64), cardH = cardW * 0.52, cgap = 8;
      var cardX = inner.x + inner.w * 0.62;
      var cardY = cy - (cardH * 3 + cgap * 2) / 2;
      L.cards = [0, 1, 2].map(function (i) { return { x: cardX, y: cardY + i * (cardH + cgap), w: cardW, h: cardH }; });
      for (var i = 0; i < 10; i++) {
        L.keys.push({ id: String(i), x: kx + (i % kCols) * (keyW + kGap), y: ky + Math.floor(i / kCols) * (keyH + kGap), w: keyW, h: keyH });
      }
      L.keys.push({ id: 'del', x: kx + 5 * (keyW + kGap), y: ky + (keyH + kGap), w: keyW, h: keyH });
      var kyEnd = ky + 2 * (keyH + kGap);
      L.submit = { x: inner.x + inner.w * 0.12, y: kyEnd + 12, w: inner.w * 0.76, h: Math.max(40, Math.min(50, inner.h * 0.09)) };
      L.hintY = L.submit.y + L.submit.h + 22;
    } else {
      /* ── 가로: 왼쪽 소수·분수 조립 · 오른쪽 분모 카드·키패드 ──
         낮은 가로(568×320~915×412: inner.h < 260)에서는 소수 패널 아래로 분수 슬롯·분모
         카드·키패드를 높이에 맞춰 놓는다. 예전에는 슬롯 윗면이 소수 패널을 덮고
         (568×320에서 7px), '분자'·'분모 카드' 라벨이 패널·'= ?' 글자와 겹쳤으며 분모
         카드와 키패드가 6px 겹쳤다. 키패드는 4열×3행으로 넓혀 14×12px였던 키를
         33×28px 이상으로 키운다. inner.h ≥ 260(1024×600·1280×720)은 종전 배치에
         키패드만 4열×3행으로 넓힌다(1024×600 키 23×20 → 40×35). */
      var shortW = inner.h < 260;
      if (shortW) {
        var gapY = inner.h < 160 ? 6 : 8;
        var pctH = clamp(inner.h * 0.15, 24, 44);
        L.pct = { x: inner.x + inner.w * 0.03, y: inner.y + inner.h * 0.015, w: inner.w * 0.34, h: pctH };
        var pctBot = L.pct.y + L.pct.h;
        var numTop = pctBot + 16;                 /* 슬롯 위 '분자' 라벨 자리 */
        var slotMax = clamp(inner.h * 0.26, 34, 56);
        var slotRoom = inner.h - (numTop - inner.y) - 16;   /* 아래 '분모' 라벨 자리 */
        var slotW2 = Math.max(26, Math.min(slotMax, Math.floor((slotRoom - gapY * 2) / 2)));
        var cx2 = inner.x + inner.w * 0.14;
        var cy2 = numTop + slotW2 + gapY;
        L.num = { x: cx2 - slotW2 / 2, y: cy2 - slotW2 - gapY, w: slotW2, h: slotW2 };
        L.den = { x: cx2 - slotW2 / 2, y: cy2 + gapY, w: slotW2, h: slotW2 };
        L.barY = cy2;
        L.numLabel = { x: cx2, y: L.num.y - 10 };
        /* 분모 카드 — 분수 오른쪽. 카드 더미 위 '분모 카드' 라벨이 소수 패널을 넘지 않게 */
        var cw2 = clamp(inner.w * 0.17, 44, 64), ch2 = cw2 * 0.5, gap2 = inner.h < 160 ? 4 : 6;
        var cxCard = cx2 + slotW2 / 2 + 8;
        var cardH2 = ch2 * 3 + gap2 * 2;
        var cyCard = Math.max(cy2, pctBot + 16 + cardH2 / 2);
        var cardTop2 = cyCard - cardH2 / 2;
        L.cards = [0, 1, 2].map(function (i) { return { x: cxCard, y: cardTop2 + i * (ch2 + gap2), w: cw2, h: ch2 }; });
        /* 키패드 4열×3행 — 0~9 행 우선, 마지막 줄에 지우기 */
        var kCols2 = 4, kgap2 = 5;
        var kx2 = Math.max(cxCard + cw2 + 10, inner.x + inner.w * 0.44);
        var keyAreaW = inner.x + inner.w - kx2;
        var keyW2 = Math.min((keyAreaW - kgap2 * (kCols2 - 1)) / kCols2, 66);
        var subH2 = clamp(inner.h * 0.16, 28, 44);
        var keyRoom = inner.h - 4 - 6 - subH2 - kgap2 * 2;
        var keyH2 = Math.max(18, Math.min(keyW2 * 0.86, keyRoom / 3));
        var ky2 = inner.y + 2;
        for (var k = 0; k < 10; k++) {
          L.keys.push({ id: String(k), x: kx2 + (k % kCols2) * (keyW2 + kgap2), y: ky2 + Math.floor(k / kCols2) * (keyH2 + kgap2), w: keyW2, h: keyH2 });
        }
        L.keys.push({ id: 'del', x: kx2 + 2 * (keyW2 + kgap2), y: ky2 + 2 * (keyH2 + kgap2), w: keyW2, h: keyH2 });
        var kyEnd2 = ky2 + 3 * keyH2 + 2 * kgap2;
        L.submit = { x: kx2, y: kyEnd2 + 6, w: Math.min(keyAreaW, 380), h: subH2 };
        L.hintY = inner.y + inner.h + 20;
        L.labelGap = 7;
      } else {
        var pctH2 = clamp(inner.h * 0.16, 52, 74);
        L.pct = { x: inner.x + inner.w * 0.07, y: inner.y + inner.h * 0.08, w: inner.w * 0.36, h: pctH2 };
        var slotW3 = clamp(Math.min(inner.w * 0.085, inner.h * 0.22), 56, 82);
        var cx3 = inner.x + inner.w * 0.22;
        var cy3 = inner.y + inner.h * 0.50;
        L.num = { x: cx3 - slotW3 / 2, y: cy3 - slotW3 - 12, w: slotW3, h: slotW3 };
        L.den = { x: cx3 - slotW3 / 2, y: cy3 + 12, w: slotW3, h: slotW3 };
        L.barY = cy3;
        L.numLabel = { x: cx3, y: L.num.y - 10 };
        /* 분모 카드 — 분수 오른쪽에 세로로 */
        var cw3 = clamp(inner.w * 0.085, 54, 76), ch3 = cw3 * 0.5, gap3 = 12;
        var cxCard3 = inner.x + inner.w * 0.37;
        var cyCard3 = cy3 - (ch3 * 3 + gap3 * 2) / 2;
        L.cards = [0, 1, 2].map(function (i) { return { x: cxCard3, y: cyCard3 + i * (ch3 + gap3), w: cw3, h: ch3 }; });
        /* 키패드 — 6열×2행(23×20px)에서 4열×3행으로 넓혀 손가락으로도 누르기 쉽게 */
        var kCols3 = 4, kgap3 = 8;
        var kx3 = inner.x + inner.w * 0.55;
        var keyAreaW3 = inner.w * 0.42;
        var keyW3 = Math.min((keyAreaW3 - kgap3 * (kCols3 - 1)) / kCols3, 66);
        var keyH3 = Math.min(keyW3 * 0.86, 48);
        var ky3 = inner.y + inner.h * 0.30;
        for (var k3 = 0; k3 < 10; k3++) {
          L.keys.push({ id: String(k3), x: kx3 + (k3 % kCols3) * (keyW3 + kgap3), y: ky3 + Math.floor(k3 / kCols3) * (keyH3 + kgap3), w: keyW3, h: keyH3 });
        }
        L.keys.push({ id: 'del', x: kx3 + 2 * (keyW3 + kgap3), y: ky3 + 2 * (keyH3 + kgap3), w: keyW3, h: keyH3 });
        var kyEnd3 = ky3 + 3 * keyH3 + 2 * kgap3;
        L.submit = { x: kx3, y: kyEnd3 + 16, w: Math.min(keyAreaW3, 380), h: Math.max(44, Math.min(54, inner.h * 0.09)) };
        L.hintY = Math.max(kyEnd3 + 16 + 70, inner.y + inner.h * 0.82);
        L.labelGap = 9;
      }
    }
    return L;
  }

  function drawCreamPanelBg(ctx, r, rad, lw) {
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.13)', 14, 6);
    var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff6df');
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, rad); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#f2cf86'; ctx.lineWidth = lw || 1.8; ctx.stroke();
    ctx.restore();
  }

  function drawFracBench(ctx, L, task, state, t) {
    var hit = [];
    var inner = L.inner;
    /* 소수 표기 패널 */
    var p = L.pct;
    var dpr = dprOf(ctx);
    var ppad = 22;
    var pkey = 'fp|' + rk(p.x) + ',' + rk(p.y) + ',' + rk(p.w) + ',' + rk(p.h) + '|' + dpr;
    var pe = cachedLayer('fracpct', pkey, p.x - ppad, p.y - ppad, p.w + ppad * 2, p.h + ppad * 2, dpr, function (cx) {
      drawCreamPanelBg(cx, p, Math.min(18, p.h * 0.4), 1.8);
    });
    ctx.drawImage(pe.canvas, p.x - ppad, p.y - ppad, p.w + ppad * 2, p.h + ppad * 2);
    var dsize = clamp(p.h * 0.5, 20, 36);
    var cy = p.y + p.h * 0.56;
    /* 합·차 문항(예: 0.5̇ + 0.3̇)은 terms 로 항을 이어 그린다 — 패널이 0.5̇ 하나만 보여 주면
       문제와 다른 값을 묻게 된다. terms 가 없으면 기존처럼 소수 하나를 그린다. */
    var terms = (task.terms && task.terms.length) ? task.terms : [{ digits: task.digits, dots: task.dots }];
    if (terms.length === 1) {
      var dec = { lead: '0.', digits: terms[0].digits, dots: terms[0].dots, trail: (terms[0].dots && terms[0].dots.length) ? '' : '…' };
      drawDecimal(ctx, p.x + p.w * 0.46, cy, dsize, dec, { dotColor: ROSE });
    } else {
      var gapW = dsize * 0.5, plusW = dsize * 0.72;
      var dws = terms.map(function (tm) {
        var dd = { lead: '0.', digits: tm.digits, dots: tm.dots, trail: '' };
        return decWidth(ctx, dd, dsize);
      });
      var total = dws.reduce(function (a, b) { return a + b; }, 0) + (gapW * 2 + plusW) * (terms.length - 1);
      var x0 = p.x + p.w * 0.07;
      if (x0 + total > p.x + p.w * 0.78) x0 = Math.max(p.x + p.w * 0.03, p.x + p.w * 0.78 - total);
      var xx = x0;
      terms.forEach(function (tm, i) {
        if (i > 0) {
          mtx(ctx, '+', xx + gapW + plusW / 2, cy, dsize * 0.8, '#4f6484', 900, 'center', 'middle');
          xx += gapW * 2 + plusW;
        }
        drawDecimal(ctx, xx + dws[i] / 2, cy, dsize, { lead: '0.', digits: tm.digits, dots: tm.dots, trail: '' }, { dotColor: ROSE });
        xx += dws[i];
      });
    }
    mtx(ctx, '= ?', p.x + p.w * 0.87, cy, dsize * 0.62, '#b6c4d4', 800, 'center', 'middle');

    /* 분수 슬롯 */
    drawSlot(ctx, L.num, state.num === '' ? '?' : state.num, state.numFocus, '분자');
    drawSlot(ctx, L.den, state.den ? String(state.den) : '?', false, '분모', true);
    ctx.save();
    ctx.strokeStyle = '#22314a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(L.num.x - 9, L.barY);
    ctx.lineTo(L.num.x + L.num.w + 9, L.barY);
    ctx.stroke();
    ctx.restore();

    /* 분모 카드 9 · 90 · 99 */
    if (L.cards && L.cards.length) {
      var c0 = L.cards[0];
      mtx(ctx, '분모 카드', c0.x + c0.w / 2, c0.y - (L.labelGap || 9), Math.max(8, c0.h * 0.22), '#b6c4d4', 700, 'center');
    }
    for (var i = 0; i < 3; i++) {
      var r = L.cards[i];
      var sel = String(state.den) === ['9', '90', '99'][i];
      hit.push({ id: 'den', v: [9, 90, 99][i], x: r.x, y: r.y, w: r.w, h: r.h });
      var crad = Math.min(12, r.h * 0.3);
      plateShadow(ctx, r.x, r.y, r.w, r.h, crad, Math.max(2, Math.min(5, r.h * 0.12)), sel ? 'rgba(224,163,0,.28)' : 'rgba(31,71,110,.10)');
      ctx.save();
      var gg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      if (sel) { gg.addColorStop(0, '#ffe27a'); gg.addColorStop(1, '#ffc53d'); }
      else { gg.addColorStop(0, '#fffef8'); gg.addColorStop(1, '#fff3d6'); }
      ctx.fillStyle = gg;
      rr(ctx, r.x, r.y, r.w, r.h, crad); ctx.fill();
      ctx.strokeStyle = sel ? '#e0a300' : '#ffe0a8';
      ctx.lineWidth = sel ? 2.4 : 1.6; ctx.stroke();
      ctx.restore();
      mtx(ctx, ['9', '90', '99'][i], r.x + r.w / 2, r.y + r.h / 2 + 1,
        Math.min(r.h * 0.5, r.w * 0.44), sel ? '#5a3c00' : '#a97500', 900, 'center', 'middle');
    }

    /* 숫자 키패드 */
    for (var k = 0; k < L.keys.length; k++) {
      var kr = L.keys[k];
      hit.push({ id: kr.id === 'del' ? 'del' : 'key', v: kr.id, x: kr.x, y: kr.y, w: kr.w, h: kr.h });
      drawPlainBtn(ctx, kr, kr.id === 'del' ? '⌫' : kr.id, 'key', false);
    }

    /* 조립 버튼 */
    hit.push({ id: 'submit', x: L.submit.x, y: L.submit.y, w: L.submit.w, h: L.submit.h });
    drawBtn(ctx, L.submit, '조립 · 확인', 'check', state.nudge ? 1 : 0);

    /* 혼합순환소수 빼기 가이드 (정답 숫자는 숨기고 [전체] − [안 되풀이] 구조만 시각화) */
    var hasNonRepeat = !task.terms && task.dots && task.dots.length > 0 && task.dots[0] > 0;
    if (hasNonRepeat && inner.h >= 240) {
      var allStr = (task.digits || []).join('');
      var nonStr = (task.digits || []).slice(0, task.dots[0]).join('');
      var gText = '분자: [전체 ' + allStr + '] − [안 되풀이 ' + nonStr + '] = ?';
      var gW = Math.min(L.wide ? inner.w * 0.44 : inner.w * 0.9, 320);
      var gH = 26;
      var gx = L.wide ? inner.x + inner.w * 0.04 : inner.x + (inner.w - gW) / 2;
      var gy = L.wide ? Math.min(L.den.y + L.den.h + 26, inner.y + inner.h - gH - 42) : (p.y + p.h + 4);
      if (!L.wide || gy > L.den.y + L.den.h + 18) {
        ctx.save();
        ctx.fillStyle = '#eef7ff';
        rr(ctx, gx, gy, gW, gH, gH / 2); ctx.fill();
        ctx.strokeStyle = '#b8dcff'; ctx.lineWidth = 1.4; ctx.stroke();
        mtx(ctx, gText, gx + gW / 2, gy + gH / 2 + 1, fitSize(ctx, gText, gW - 14, 11, 800, 8.5), '#1e4e79', 800, 'center', 'middle');
        ctx.restore();
      }
    }

    /* 개념 힌트 */
    var hintLines = ['순환마디 1자리 → 9 · 2자리 → 99', '되풀이 안 하는 자리가 앞에 있으면 → 90'];
    var hy = L.hintY || (inner.y + inner.h * 0.9);
    var hintCX = L.wide ? inner.x + inner.w * 0.24 : inner.x + inner.w / 2;
    if (hy < inner.y + inner.h - 16) {
      hintLines.forEach(function (s, i) {
        mtx(ctx, s, hintCX, hy + i * Math.max(15, inner.h * 0.028),
          Math.max(9, Math.min(12.5, inner.w * 0.03)), '#8fa2b8', 700, 'center');
      });
    }
    if (state.hint) {
      mtx(ctx, state.hint, inner.x + inner.w / 2, inner.y + inner.h - 6,
        Math.max(9, Math.min(12, inner.w * 0.03)), '#c23a55', 800, 'center');
    }
    return { hit: hit };
  }

  function drawSlot(ctx, r, text, focus, label, labelBottom) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = focus ? '#ffc53d' : '#cbd9e8';
    ctx.lineWidth = focus ? 2.6 : 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.w * 0.2));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.w * 0.2));
    ctx.fill();
    mtx(ctx, text, r.x + r.w / 2, r.y + r.h / 2 + 1, Math.min(r.h * 0.55, r.w * 0.5), INK, 900, 'center', 'middle');
    if (labelBottom) mtx(ctx, label, r.x + r.w / 2, r.y + r.h + Math.max(10, r.h * 0.3), Math.max(8, r.h * 0.2), '#b6c4d4', 700, 'center');
    else mtx(ctx, label, r.x + r.w / 2, r.y - 8, Math.max(7, r.h * 0.17), '#b6c4d4', 700, 'center', 'bottom');
    ctx.restore();
  }

  /* --------------------------------------------------------------- choices */
  function choiceLayout(b, count, tall) {
    var pad = Math.max(10, b.w * 0.035);
    var inner = { x: b.x + pad, y: b.y + pad + 12, w: b.w - pad * 2, h: b.h - pad * 2 - 12 };
    var maxW = tall ? inner.w : Math.min(inner.w, 900);
    if (maxW < inner.w) inner = { x: inner.x + (inner.w - maxW) / 2, y: inner.y, w: maxW, h: inner.h };
    var topH = inner.h * 0.30;
    var gx = inner.x + inner.w * 0.04, gw = inner.w * 0.92;
    var gy = inner.y + topH;
    var gh = inner.h - topH - inner.h * 0.02;
    var rects = [];
    if (tall || inner.w < inner.h * 1.05) {
      var gap = Math.min(12, gh * 0.05);
      var ch = (gh - gap * (count - 1)) / count;
      for (var i = 0; i < count; i++) {
        rects.push({ x: gx, y: gy + i * (ch + gap), w: gw, h: ch });
      }
    } else {
      var gapx = 12, gapy = Math.min(14, gh * 0.1);
      var cw = (gw - gapx) / 2, chh = (gh - gapy) / 2;
      for (var k = 0; k < count; k++) {
        rects.push({
          x: gx + (k % 2) * (cw + gapx),
          y: gy + Math.floor(k / 2) * (chh + gapy),
          w: cw, h: chh
        });
      }
    }
    return { inner: inner, rects: rects, topH: topH };
  }

  function drawQuestionBg(ctx, r) {
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.13)', 14, 6);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(20, r.h * 0.2)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }
  function drawChoiceQuestion(ctx, L, task, t) {
    var r = { x: L.inner.x + L.inner.w * 0.05, y: L.inner.y + L.inner.h * 0.03, w: L.inner.w * 0.9, h: L.topH * 0.86 };
    var dpr = dprOf(ctx);
    var pad = 22;
    var key = 'cq|' + rk(r.x) + ',' + rk(r.y) + ',' + rk(r.w) + ',' + rk(r.h) + '|' + dpr;
    var e = cachedLayer('question', key, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, dpr, function (cx) { drawQuestionBg(cx, r); });
    ctx.drawImage(e.canvas, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
    var text = task.plain || '';
    var fs = Math.min(r.h * 0.42, r.w * 0.075, 30);
    var lines = wrapLines(ctx, text, r.w - 24, fs, 900, 2);
    var lh = fs * 1.3;
    var startY = r.y + r.h / 2 - (lines.length - 1) * lh / 2;
    lines.forEach(function (ln, i) {
      drawMarked(ctx, ln, r.x + r.w / 2, startY + i * lh + fs * 0.35, fs, INK, 900, 'center');
    });
  }

  function wrapLines(ctx, text, maxW, size, weight, maxLines) {
    var words = String(text || '').split(' ');
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      /* 마지막 줄에서는 남은 말을 버리지 않고 모두 이어 붙인다 —
         종전에는 두 줄 제한에서 '… 있는 분수는?'의 꼬리가 잘려 나갔다. */
      if (lines.length >= maxLines - 1) { cur = test; continue; }
      if (measure(ctx, test, size, weight) <= maxW || !cur) cur = test;
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }

  function drawChoices(ctx, L, task, state) {
    var hit = [];
    for (var i = 0; i < L.rects.length; i++) {
      var r = L.rects[i];
      var ok = state.ok === i, bad = state.bad === i, sel = state.sel === i;
      hit.push({ id: 'choice', i: i, x: r.x, y: r.y, w: r.w, h: r.h });
      var cdr = Math.min(16, r.h * 0.28);
      plateShadow(ctx, r.x, r.y, r.w, r.h, cdr, Math.max(3, Math.min(6, r.h * 0.05)),
        bad ? 'rgba(226,87,111,.20)' : (ok ? 'rgba(47,191,160,.22)' : 'rgba(31,71,110,.10)'));
      ctx.save();
      var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      if (ok) { g.addColorStop(0, '#f4fffb'); g.addColorStop(1, '#ddf8ee'); }
      else if (bad) { g.addColorStop(0, '#fff6f8'); g.addColorStop(1, '#ffe3e9'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fbfdff'); }
      ctx.fillStyle = g;
      rr(ctx, r.x, r.y, r.w, r.h, cdr); ctx.fill();
      ctx.strokeStyle = ok ? '#7fd9c2' : (bad ? '#ffb3c1' : (sel ? '#ffc53d' : '#e3ecf5'));
      ctx.lineWidth = sel || ok || bad ? 2.4 : 1.6; ctx.stroke();
      ctx.restore();
      /* 번호 */
      var badge = Math.min(r.h * 0.58, 34);
      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = ok ? '#4ecb71' : (bad ? '#ff8fa3' : '#f2f7fc');
      ctx.arc(r.x + badge * 0.9, r.y + r.h / 2, badge * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      mtx(ctx, String(i + 1), r.x + badge * 0.9, r.y + r.h / 2 + 1, badge * 0.42, ok || bad ? '#fff' : '#7d8da6', 900, 'center', 'middle');
      /* 보기 내용 — 카드 안에서 가운데 */
      var label = task.choices[i];
      var areaX = r.x + badge * 1.55, availW = r.w - badge * 2.4;
      var ccx = areaX + availW / 2;
      var fs = Math.min(r.h * 0.46, 30);
      if (label.indexOf('/') >= 0) {
        var pr = label.split('/');
        drawFraction(ctx, ccx, r.y + r.h / 2, fs * 0.82, pr[0], pr[1], {});
      } else {
        mtx(ctx, label, ccx, r.y + r.h / 2 + 1, fs, INK, 900, 'center', 'middle');
      }
    }
    return { hit: hit };
  }

  /* ------------------------------------------------------------- line cells */
  function drawLineCells(ctx, x, y, w, h, cells, max) {
    var gap = Math.max(3, w * 0.02);
    var cw = (w - gap * (max - 1)) / max;
    for (var i = 0; i < max; i++) {
      var on = i < cells;
      ctx.save();
      ctx.fillStyle = on ? '#4ecb71' : 'rgba(255,255,255,.55)';
      rr(ctx, x + i * (cw + gap), y, cw, h, Math.min(5, h / 2)); ctx.fill();
      ctx.strokeStyle = on ? 'rgba(31,143,120,.5)' : 'rgba(210,224,238,.9)';
      ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- title */
  function drawTitle(ctx, w, h, t) {
    drawBackdrop(ctx, w, h, h > w * 1.05, t, {});
    var s = Math.min(w, h);
    /* 후광 */
    var g = ctx.createRadialGradient(w * 0.5, h * 0.44, s * 0.05, w * 0.5, h * 0.5, s * 0.62);
    g.addColorStop(0, 'rgba(255,236,170,.55)');
    g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    /* 벨트 */
    var beltY = h * 0.66;
    drawBelt(ctx, { x: w * 0.06, y: beltY, w: w * 0.88, h: Math.max(26, s * 0.07) }, t, { speed: 40 });

    /* 카드 3장 */
    var cs = Math.min(s * 0.19, 96);
    var cards = [
      { n: 3, d: 8, x: w * 0.28, y: beltY - cs * 0.86, rot: -0.08 },
      { n: 5, d: 12, x: w * 0.5, y: beltY - cs * 1.02, rot: 0.02 },
      { n: 7, d: 20, x: w * 0.71, y: beltY - cs * 0.84, rot: 0.09 }
    ];
    cards.forEach(function (c, i) {
      drawCard(ctx, {
        x: c.x - cs / 2, y: c.y + Math.sin(t * 1.6 + i) * 3, w: cs, h: cs * 1.16
      }, c.n, c.d, { rot: c.rot });
    });

    /* 마스코트 */
    if (IMG.scanner && IMG.scanner.width) {
      var mh = Math.min(s * 0.46, 250);
      var mw = mh * (IMG.scanner.width / IMG.scanner.height);
      ctx.save();
      ctx.shadowColor = 'rgba(31,71,110,.18)';
      ctx.shadowBlur = 20; ctx.shadowOffsetY = 12;
      ctx.drawImage(IMG.scanner, w * 0.5 - mw / 2, h * 0.12 + Math.sin(t * 1.9) * 6, mw, mh);
      ctx.restore();
      /* 스캔 빛 */
      ctx.save();
      ctx.globalAlpha = 0.35;
      var bg = ctx.createLinearGradient(0, h * 0.34, 0, beltY);
      bg.addColorStop(0, 'rgba(120,220,255,.6)');
      bg.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - mw * 0.12, h * 0.36);
      ctx.lineTo(w * 0.5 + mw * 0.12, h * 0.36);
      ctx.lineTo(w * 0.5 + mw * 0.3, beltY);
      ctx.lineTo(w * 0.5 - mw * 0.3, beltY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* 램프 배지 — 짧은 그림 높이에서도 아래가 잘리지 않게 안쪽에 붙인다 */
    var bw = Math.min(w * 0.3, 132), bh = Math.max(24, s * 0.062);
    var bx = w * 0.5 - bw / 2, by = Math.min(h * 0.90, h - bh - Math.max(5, h * 0.03));
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.16)', 14, 6);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = '#4ecb71';
    ctx.arc(bx + bh * 0.62, by + bh / 2, bh * 0.2, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, '검수 라인 가동 중', bx + bh * 0.95, by + bh / 2 + 1, Math.max(9, bh * 0.36), '#1f8f78', 900, 'left', 'middle');
    ctx.restore();
  }

  /* --------------------------------------------------------- 보스 상단 띠 */
  function drawBossStripBg(ctx, rect) {
    ctx.save();
    shadow(ctx, 'rgba(90,60,150,.16)', 16, 6);
    var g = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y);
    g.addColorStop(0, 'rgba(248,244,255,.97)');
    g.addColorStop(1, 'rgba(255,242,247,.97)');
    ctx.fillStyle = g;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, Math.min(16, rect.h * 0.35)); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = '#d8cfff'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }
  function drawBossStrip(ctx, rect, boss, t, phaseLabel) {
    var dpr = dprOf(ctx);
    var pad = 26;
    var rx = Math.floor(rect.x - pad), ry = Math.floor(rect.y - pad);
    var rw = Math.ceil(rect.w + pad * 2), rh = Math.ceil(rect.h + pad * 2);
    var key = 'bs|' + rk(rect.x) + ',' + rk(rect.y) + ',' + rk(rect.w) + ',' + rk(rect.h) + '|' + dpr;
    var e = cachedLayer('boss', key, rx, ry, rw, rh, dpr, function (cx) { drawBossStripBg(cx, rect); });
    ctx.drawImage(e.canvas, rx, ry, rw, rh);

    var h = rect.h, w = rect.w;
    var fs = Math.max(10, Math.min(14, h * 0.3));
    var padX = Math.max(10, w * 0.03);
    txt(ctx, '순환마디 포탑', rect.x + padX, rect.y + h * 0.38, fs, '#6b4fc4', 900);
    if (phaseLabel && w > 310) {
      var titleW = measure(ctx, '순환마디 포탑', fs, 900);
      var px0 = rect.x + padX + titleW + 8;
      var pfs = Math.max(8.5, Math.min(10.5, fs * 0.8));
      var pw = measure(ctx, phaseLabel, pfs, 800) + 12;
      if (px0 + pw < rect.x + w * 0.60) {
        ctx.save();
        ctx.fillStyle = '#efeaff';
        rr(ctx, px0, rect.y + h * 0.16, pw, Math.max(16, h * 0.28), 8); ctx.fill();
        ctx.strokeStyle = '#d3c6fb'; ctx.lineWidth = 1; ctx.stroke();
        txt(ctx, phaseLabel, px0 + pw / 2, rect.y + h * 0.30 + 0.5, pfs, '#5b3fc0', 800, 'center', 'middle');
        ctx.restore();
      }
    }

    /* 실드 — 1단계(쉬움)는 2겹, 2단계(도전)는 3겹 */
    var pipN = Math.max(1, boss.max || 3);
    var s = Math.max(6, Math.min(h * 0.17, 10));
    var pipY = rect.y + h * 0.68;
    for (var i = 0; i < pipN; i++) {
      var alive = boss.hp > i;
      ctx.save();
      ctx.fillStyle = alive ? '#8b7cf0' : '#e3ddfb';
      var cx = rect.x + padX + s * 0.6 + i * s * 1.7;
      ctx.beginPath();
      ctx.moveTo(cx, pipY + s * 0.42);
      ctx.lineTo(cx + s * 0.44, pipY - s * 0.34);
      ctx.lineTo(cx + s * 0.88, pipY + s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    mtx(ctx, '실드 ' + boss.hp + '/' + pipN, rect.x + padX + s * 0.6 + pipN * s * 1.7 + s * 0.5, pipY + s * 0.36,
      Math.max(8, Math.min(11, h * 0.22)), '#8b7cf0', 800);

    /* 보스 스프라이트 (넓은 화면만) */
    var spriteW = 0;
    if (w > 620 && IMG.boss && IMG.boss.width) {
      var bh = h * 0.96;
      spriteW = bh * (IMG.boss.width / IMG.boss.height);
      drawBoss(ctx, rect.x + w - spriteW - padX, rect.y + h * 0.02, bh, { hit: boss.hit > 0, t: t, bob: false });
    }

    /* 라인 칸 */
    var cellsW = Math.min(w * 0.32, 130);
    var cellsX = rect.x + w - spriteW - padX - cellsW;
    mtx(ctx, '라인', cellsX - Math.max(6, h * 0.16), rect.y + h * 0.56,
      Math.max(8, Math.min(11, h * 0.22)), '#9aabc0', 800, 'right');
    drawLineCells(ctx, cellsX, rect.y + h * 0.34, cellsW, Math.max(8, h * 0.26), boss.line, boss.maxLine);
  }

  global.Art1 = {
    load: load, rr: rr, txt: txt, mtx: mtx, measure: measure, fitSize: fitSize, cover: cover,
    clamp: clamp, lerp: lerp, shadow: shadow, noShadow: noShadow,
    drawMarked: drawMarked, drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader,
    drawFraction: drawFraction, drawDecimal: drawDecimal, decWidth: decWidth,
    drawBelt: drawBelt, drawScanner: drawScanner, drawBoss: drawBoss, drawTurret: drawTurret,
    drawScanPanel: drawScanPanel, drawCard: drawCard, drawSealBadge: drawSealBadge, drawPreviewCard: drawPreviewCard,
    drawSparks: drawSparks, drawShots: drawShots, drawBins: drawBins, classifyLayout: classifyLayout,
    decimalLayout: decimalLayout, drawDecimalTray: drawDecimalTray,
    fracLayout: fracLayout, drawFracBench: drawFracBench,
    choiceLayout: choiceLayout, drawChoiceQuestion: drawChoiceQuestion, drawChoices: drawChoices,
    drawLineCells: drawLineCells, drawBtn: drawBtn, drawPlainBtn: drawPlainBtn,
    drawTitle: drawTitle, drawBossStrip: drawBossStrip,
    IMG: IMG
  };
})(window);
