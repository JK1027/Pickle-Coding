/* ==========================================================================
   arcade/g3/unit4-quadfunc/js/art.js — 「포물선 레이저 조준 · 이동 콘솔」 그래픽
   · 구름 위 하늘 공원 곡예 사격장의 유리 레이더 판 · 표적 · 포물선 레이저
   · a(폭) · p(좌우) · q(위아래) 삼중 손잡이 콘솔 · 실시간 식 표시
   · 이동 콘솔(포물선 끌기) · 표준형 변환 레버 · 비교 포물선(오답 뒤)
   · 후보 카드(미니 포물선 그래프) · 하늘 표적 지기(보스)
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';

  var IMG = { wide: null, tall: null, loaded: 0, total: 2 };

  /* ==========================================================================
     정적 레이어 캐시 — 배경·판·유리 레이더·카드처럼 움직이지 않는 그림은 크기·dpr별로
     한 번만 그려 두고 매 프레임 drawImage 한 번으로 그린다. shadowBlur·그라데이션 생성이
     프레임마다 쌓이지 않게(초당 수백 회) 하는 것이 목적이다.
     ========================================================================== */
  var _dpr = 1;
  function setDpr(d) { if (d > 0) _dpr = d; }
  var CACHE = {}, CACHE_N = 0;
  function cacheGet(key, wCss, hCss, paint) {
    var d = _dpr || 1;
    var k = d + '|' + key;
    var c = CACHE[k];
    if (c) return c;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(wCss * d));
    cv.height = Math.max(1, Math.ceil(hCss * d));
    var x = cv.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    paint(x, wCss, hCss);
    if (CACHE_N > 60) { CACHE = {}; CACHE_N = 0; }
    CACHE[k] = cv; CACHE_N++;
    return cv;
  }
  /* 캔버스 문맥마다 한 번 만든 그라데이션 재사용 */
  function gcache(ctx, key, make) {
    var m = ctx.__gc || (ctx.__gc = {});
    if (!m[key]) m[key] = make();
    return m[key];
  }
  /* 원형 빛무리 스프라이트 — 원형 그라데이션을 매 프레임 만들지 않고 한 번만 만든다 */
  var GLOW = {};
  function glowSprite(rgb) {
    if (GLOW[rgb]) return GLOW[rgb];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d');
    var g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(' + rgb + ',1)');
    g.addColorStop(0.5, 'rgba(' + rgb + ',0.45)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    GLOW[rgb] = cv;
    return cv;
  }
  function drawGlow(ctx, rgb, cx, cy, rad, alpha) {
    if (rad <= 0) return;
    var sp = glowSprite(rgb);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(sp, cx - rad, cy - rad, rad * 2, rad * 2);
    ctx.restore();
  }
  /* 손잡이 손잡이(노브) 스프라이트 — 그림자·방사형 그라데이션을 한 번만 그려 둔다 */
  var HANDLE = {};
  function handleSprite(key, lock, hr) {
    var d = Math.max(1, Math.min(2, _dpr || 1));
    var id = d + '|' + key + '|' + (lock ? 1 : 0) + '|' + hr.toFixed(1);
    if (HANDLE[id]) return HANDLE[id];
    var col = KNOB_COL[key] || KNOB_COL.a;
    var pad = Math.ceil(hr * 0.95);
    var half = hr + pad;
    var cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(half * 2 * d);
    var x = cv.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    /* 부드러운 그림자 */
    var sh = x.createRadialGradient(half, half + hr * 0.28, hr * 0.55, half, half + hr * 0.28, hr * 1.32);
    sh.addColorStop(0, 'rgba(31,71,110,.26)'); sh.addColorStop(1, 'rgba(31,71,110,0)');
    x.fillStyle = sh; x.beginPath(); x.arc(half, half + hr * 0.26, hr * 1.32, 0, Math.PI * 2); x.fill();
    var hg = x.createRadialGradient(half - hr * 0.3, half - hr * 0.4, 1, half, half, hr);
    if (lock) { hg.addColorStop(0, '#e8eef5'); hg.addColorStop(1, '#aebccd'); }
    else { hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, col.accent); }
    x.fillStyle = hg;
    x.strokeStyle = lock ? 'rgba(150,170,190,.9)' : col.dark;
    x.lineWidth = 1.5;
    x.beginPath(); x.arc(half, half, hr, 0, Math.PI * 2); x.fill(); x.stroke();
    HANDLE[id] = { cv: cv, half: half };
    return HANDLE[id];
  }

  function load(cb) {
    var list = [['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg']];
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
    var key = (mono ? 'm' : 's') + (weight || 700) + '|' + size + '|' + s;
    var w = MM[key];
    if (w === undefined) {
      ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + (mono ? MONO : SANS);
      w = MM[key] = ctx.measureText(s).width;
      if (MM_N++ > 600) { MM = {}; MM_N = 0; }
    }
    return w;
  }
  var MM = {}, MM_N = 0;
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 14 : blur;
    ctx.shadowOffsetY = offY === undefined ? 5 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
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
    var key = 'fit|' + (weight || 700) + '|' + size + '|' + Math.round(maxW) + '|' + s;
    var z = FIT[key];
    if (z !== undefined) return z;
    z = size;
    while (z > 8 && measure(ctx, s, z, weight) > maxW) z -= 0.5;
    FIT[key] = z;
    if (FIT_N++ > 400) { FIT = {}; FIT_N = 0; }
    return z;
  }
  var FIT = {}, FIT_N = 0;

  /* -------------------------------------------------------------- backdrop */
  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    var img = tall ? IMG.tall : IMG.wide;
    /* 배경 사진 + 베일은 정적 — 크기·dpr·이미지 로드 상태가 같으면 캐시를 그대로 그린다 */
    var layer = cacheGet('bd|' + Math.ceil(w) + 'x' + Math.ceil(h) + '|' + (tall ? 1 : 0) + '|' + (IMG.loaded | 0), w, h, function (x) {
      if (!cover(x, img, w, h)) {
        var g0 = x.createLinearGradient(0, 0, 0, h);
        g0.addColorStop(0, '#dcf3ff'); g0.addColorStop(1, '#fff8e6');
        x.fillStyle = g0; x.fillRect(0, 0, w, h);
      }
      var veil = x.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, 'rgba(255,255,255,.44)');
      veil.addColorStop(0.42, 'rgba(255,255,255,.20)');
      veil.addColorStop(1, 'rgba(255,250,235,.34)');
      x.fillStyle = veil; x.fillRect(0, 0, w, h);
    });
    ctx.drawImage(layer, 0, 0, w, h);
    if (opts.dim) { ctx.fillStyle = 'rgba(24,42,66,.28)'; ctx.fillRect(0, 0, w, h); }

    /* 금빛 부유 입자 */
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

  /* ------------------------------------------------------------------ board */
  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    var pad = 36;
    var layer = cacheGet('brd|' + [b.x, b.y, b.w, b.h].map(Math.round).join(',') + '|' + Math.round(b.w * 0.042), b.w + pad * 2, b.h + pad * 2, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.16)', 22, 10);
      var g = x.createLinearGradient(pad, pad, pad, pad + b.h);
      g.addColorStop(0, 'rgba(255,255,255,.92)');
      g.addColorStop(0.55, 'rgba(255,255,255,.82)');
      g.addColorStop(1, 'rgba(255,252,244,.86)');
      x.fillStyle = g;
      rr(x, pad, pad, b.w, b.h, Math.min(24, b.w * 0.042));
      x.fill();
      noShadow(x);
      x.strokeStyle = 'rgba(255,255,255,.95)';
      x.lineWidth = 2.4; x.stroke();
      x.strokeStyle = 'rgba(210,224,238,.7)';
      x.lineWidth = 1; x.stroke();
      x.restore();
    });
    ctx.drawImage(layer, b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2);
  }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(8, Math.min(11.5, b.w * 0.022));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.0, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.0, fs, '#b6c4d4', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind, opt) {
    opt = opt || {};
    /* 낮은 가로(740×420·844×390·667×375·568×320) 보드는 높이가 300px 미만이다 —
       이때는 여백·머리말·피드백 줄·문제 카드의 최소 높이를 줄여 레이더와 손잡이
       콘솔이 한 화면에 들어가게 한다. 전에는 최소 높이 합(레이더 120 + 콘솔 96)이
       남은 자리(110~137px)를 넘어 콘솔 아래가 캔버스 밖으로 잘렸다 */
    var short = b.h < 300;
    var pad = clamp(b.w * 0.030, short ? 5 : 7, short ? 10 : 16);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    /* 머리말('SKY ARCHERY · RADAR') 글자 높이만큼은 비워 둔다 — 짧은 보드에서 9px로 줄이면
       문제 카드(윗면이 inner.y)가 머리말 아래쪽을 덮어 반쯤 가렸다 */
    var hfs = Math.max(8, Math.min(11.5, b.w * 0.022));
    var headH = short ? Math.max(9, Math.ceil(hfs * 2.0 + 1.5 - pad)) : 11;
    inner.y += headH; inner.h -= headH;

    var feedH = clamp(b.h * 0.058, short ? 16 : 24, short ? 26 : 38);
    inner.h -= feedH;

    var gap = clamp(inner.h * 0.018, short ? 2.5 : 4, 9);
    var pickish = (kind === 'pick' || kind === 'multi');
    var pH = clamp(inner.h * (pickish ? 0.14 : 0.115), short ? (pickish ? 32 : 28) : (pickish ? 42 : 34), pickish ? 62 : 58);
    var problem = { x: inner.x, y: inner.y, w: inner.w, h: pH };
    var rest = { x: inner.x, y: inner.y + pH + gap, w: inner.w, h: inner.h - pH - gap };

    var out = { inner: inner, problem: problem, rest: rest, kind: kind, gap: gap };

    if (kind === 'aim') {
      out.plates = null; out.hint = null;
      if (rest.w > 540 && rest.w / rest.h > 1.12) {
        /* PC 와이드 — 레이더 옆에 손잡이 콘솔을 세운다 */
        var conW = clamp(rest.w * 0.32, 236, 336);
        out.radar = { x: rest.x, y: rest.y, w: rest.w - conW - gap, h: rest.h };
        out.console = { x: rest.x + rest.w - conW, y: rest.y, w: conW, h: rest.h };
        out.sideConsole = true;
        return out;
      }
      if (short && rest.w >= 250) {
        /* 낮은 가로 — 위아래로 쌓으면 레이더·콘솔 최소 높이를 합쳐도 남은 높이를 넘는다.
           PC 와이드처럼 레이더 옆에 손잡이 콘솔을 세로로 세워 둘 다 온전히 보이게 한다 */
        var scw = clamp(rest.w * 0.42, 120, 236);
        out.radar = { x: rest.x, y: rest.y, w: rest.w - scw - gap, h: rest.h };
        out.console = { x: rest.x + rest.w - scw, y: rest.y, w: scw, h: rest.h };
        out.sideConsole = true;
        return out;
      }
      var conH = clamp(Math.min(rest.h * 0.40, Math.max(112, rest.w * 0.60)), short ? 60 : 96, 188);
      var radarH = Math.max(short ? 70 : 120, rest.h - conH - gap);
      out.radar = { x: rest.x, y: rest.y, w: rest.w, h: radarH };
      out.console = { x: rest.x, y: rest.y + radarH + gap, w: rest.w, h: conH };
      out.sideConsole = false;
      return out;
    }

    if (kind === 'tap') {
      var hintH = 14;
      var rh2 = Math.max(short ? 70 : 120, rest.h - hintH - 2);
      var rw2 = Math.min(rest.w, rh2 * 1.32);
      var rx2 = rest.x + (rest.w - rw2) / 2;
      out.radar = { x: rx2, y: rest.y, w: rw2, h: rh2 };
      out.hint = { x: rx2, y: rest.y + rest.h - hintH, w: rw2, h: hintH };
      out.console = null; out.plates = null;
      return out;
    }

    /* pick / multi — 카드 수에 맞춰 세로 또는 2열 */
    out.radar = null; out.console = null;
    var n = Math.max(2, opt.n || 2);
    var cols = (kind === 'multi') ? 2 : ((rest.w > 560 && n > 2) ? 2 : 1);
    var rows = Math.ceil(n / cols);
    var g2 = Math.max(5, gap);
    var cw = (rest.w - g2 * (cols - 1)) / cols;
    var chh = Math.min((rest.h - g2 * (rows - 1)) / rows, clamp(rest.h * (rows <= 1 ? 0.62 : 0.46), 74, 210));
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
    var pad = 18;
    var layer = cacheGet('pc|' + [r.x, r.y, r.w, r.h].map(Math.round).join(',') + '|' + label + '|' + (opts.tag || '') + '|' + (opts.fill || ''),
      r.w + pad * 2, r.h + pad * 2, function (x) {
        var lr = { x: pad, y: pad, w: r.w, h: r.h };
        x.save();
        shadow(x, 'rgba(31,71,110,.12)', 12, 4);
        x.fillStyle = opts.fill || 'rgba(255,253,247,.96)';
        rr(x, lr.x, lr.y, lr.w, lr.h, Math.min(15, lr.h * 0.30));
        x.fill();
        noShadow(x);
        x.strokeStyle = opts.stroke || '#ffe0a8';
        x.lineWidth = 1.6; x.stroke();
        x.restore();
        x.save();
        x.fillStyle = 'rgba(255,197,61,.9)';
        rr(x, lr.x + 5, lr.y + lr.h * 0.20, 3.5, lr.h * 0.60, 2);
        x.fill();
        x.restore();
        mtx(x, opts.tag || 'PARABOLA RADAR', lr.x + lr.w - 8, lr.y + Math.max(9, lr.h * 0.17), Math.max(7, Math.min(9, lr.h * 0.11)), '#c9d4e0', 700, 'right');
        var fs = Math.min(lr.h * 0.36, lr.w * 0.072, 16.5);
        while (fs > 9 && measure(x, label, fs, 900) > lr.w - 26) fs -= 0.5;
        txt(x, label, lr.x + lr.w / 2, lr.y + lr.h * 0.62, fs, INK, 900, 'center');
      });
    ctx.drawImage(layer, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
  }

  /* ================================================================ RADAR */
  function radarGeom(r, o) {
    var padL = Math.max(18, r.w * 0.048), padR = 8, padT = 6, padB = Math.max(13, r.h * 0.055);
    var gw = Math.max(40, r.w - padL - padR), gh = Math.max(40, r.h - padT - padB);
    var gx = (o.gx || [-3, 3]).slice(), gy = (o.gy || [-3, 5]).slice();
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
    return {
      px: px, py: py, cell: cell, gx: gx, gy: gy,
      plot: { x: ox, y: oy, w: spanX * cell, h: spanY * cell }
    };
  }
  function clipPlot(ctx, g, extra) {
    var e = extra || 1;
    ctx.beginPath();
    ctx.rect(g.plot.x - e, g.plot.y - e, g.plot.w + e * 2, g.plot.h + e * 2);
    ctx.clip();
  }

  /* 포물선 경로 — y = a(x − p)² + q (a = 0이면 수평선) */
  function traceParab(ctx, g, cv) {
    var a = cv.a, p = cv.p, q = cv.q;
    ctx.beginPath();
    if (Math.abs(a) < 1e-9) {
      ctx.moveTo(g.plot.x, g.py(q));
      ctx.lineTo(g.plot.x + g.plot.w, g.py(q));
      return;
    }
    var first = true, span = g.plot.w;
    for (var dpx = 0; dpx <= span + 2; dpx += 2.5) {
      var x = g.gx[0] + dpx / g.cell;
      var y = a * (x - p) * (x - p) + q;
      var py = g.py(y);
      if (py < g.plot.y - g.plot.h * 2.5 || py > g.plot.y + g.plot.h * 3.5) { first = true; continue; }
      if (first) { ctx.moveTo(g.plot.x + dpx, py); first = false; }
      else ctx.lineTo(g.plot.x + dpx, py);
    }
  }

  function drawCurve(ctx, g, cv, style) {
    /* style: 'live' | 'compare' | 'ghost' */
    ctx.save();
    clipPlot(ctx, g, 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (style === 'ghost') {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(120,140,165,.72)';
      ctx.lineWidth = 2;
      traceParab(ctx, g, cv); ctx.stroke();
    } else if (style === 'compare') {
      ctx.setLineDash([8, 5]);
      ctx.strokeStyle = 'rgba(31,159,111,.30)';
      ctx.lineWidth = 9;
      traceParab(ctx, g, cv); ctx.stroke();
      ctx.strokeStyle = 'rgba(31,159,111,.95)';
      ctx.lineWidth = 2.6;
      traceParab(ctx, g, cv); ctx.stroke();
    } else {
      var flat = Math.abs(cv.a) < 1e-9;
      ctx.setLineDash([]);
      ctx.strokeStyle = flat ? 'rgba(226,87,111,.20)' : 'rgba(255,120,60,.18)';
      ctx.lineWidth = 11;
      traceParab(ctx, g, cv); ctx.stroke();
      ctx.strokeStyle = flat ? 'rgba(226,87,111,.75)' : 'rgba(255,160,40,.62)';
      ctx.lineWidth = 4.4;
      traceParab(ctx, g, cv); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.96)';
      ctx.lineWidth = 1.7;
      traceParab(ctx, g, cv); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawRadar(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var g = radarGeom(r, o);

    /* 유리 레이더 판 + 모눈 + 축 + 눈금 숫자 — 정적이라 크기·범위별로 한 번만 그려 둔다 */
    var PAD = 24;
    var radR = Math.min(20, r.w * 0.05);
    var base = cacheGet('rdr|' + [r.x, r.y, r.w, r.h].map(Math.round).join(',') + '|' + g.gx.join(',') + '|' + g.gy.join(','),
      r.w + PAD * 2, r.h + PAD * 2, function (x) {
        var lr = { x: PAD, y: PAD, w: r.w, h: r.h };
        var lg = radarGeom(lr, o);
        /* 유리 레이더 판 */
        x.save();
        shadow(x, 'rgba(31,71,110,.16)', 16, 6);
        var gd = x.createLinearGradient(lr.x, lr.y, lr.x, lr.y + lr.h);
        gd.addColorStop(0, 'rgba(250,254,255,.99)');
        gd.addColorStop(0.55, 'rgba(240,251,255,.97)');
        gd.addColorStop(1, 'rgba(255,252,244,.99)');
        x.fillStyle = gd;
        rr(x, lr.x, lr.y, lr.w, lr.h, Math.min(20, lr.w * 0.05));
        x.fill();
        noShadow(x);
        /* 유리 반사 */
        x.save();
        rr(x, lr.x, lr.y, lr.w, lr.h, Math.min(20, lr.w * 0.05));
        x.clip();
        var sh = x.createLinearGradient(lr.x, lr.y, lr.x + lr.w * 0.5, lr.y + lr.h * 0.6);
        sh.addColorStop(0, 'rgba(255,255,255,.55)');
        sh.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = sh;
        x.beginPath();
        x.moveTo(lr.x, lr.y);
        x.lineTo(lr.x + lr.w * 0.55, lr.y);
        x.lineTo(lr.x + lr.w * 0.18, lr.y + lr.h);
        x.lineTo(lr.x, lr.y + lr.h);
        x.closePath();
        x.fill();
        x.restore();
        x.restore();

        /* 모눈 */
        x.save();
        clipPlot(x, lg, 0);
        x.strokeStyle = 'rgba(48,120,170,.15)';
        x.lineWidth = 1;
        for (var ix = Math.ceil(lg.gx[0]); ix <= Math.floor(lg.gx[1]); ix++) {
          x.beginPath(); x.moveTo(lg.px(ix), lg.plot.y); x.lineTo(lg.px(ix), lg.plot.y + lg.plot.h); x.stroke();
        }
        for (var iy = Math.ceil(lg.gy[0]); iy <= Math.floor(lg.gy[1]); iy++) {
          x.beginPath(); x.moveTo(lg.plot.x, lg.py(iy)); x.lineTo(lg.plot.x + lg.plot.w, lg.py(iy)); x.stroke();
        }
        x.restore();

        /* 축 */
        var hasX = lg.gy[0] <= 0 && lg.gy[1] >= 0;
        var hasY = lg.gx[0] <= 0 && lg.gx[1] >= 0;
        x.save();
        clipPlot(x, lg, 2);
        x.strokeStyle = 'rgba(70,105,140,.72)';
        x.lineWidth = 1.7;
        if (hasX) { x.beginPath(); x.moveTo(lg.plot.x, lg.py(0)); x.lineTo(lg.plot.x + lg.plot.w, lg.py(0)); x.stroke(); }
        if (hasY) { x.beginPath(); x.moveTo(lg.px(0), lg.plot.y); x.lineTo(lg.px(0), lg.plot.y + lg.plot.h); x.stroke(); }
        x.restore();

        /* 눈금 숫자 */
        var fs0 = Math.max(6.5, Math.min(10.5, lg.cell * 0.42));
        var denseX = (lg.gx[1] - lg.gx[0]) > 9;
        var denseY = (lg.gy[1] - lg.gy[0]) > 12;
        for (var vx = Math.ceil(lg.gx[0]); vx <= Math.floor(lg.gx[1]); vx++) {
          if (vx === 0) continue;
          if (denseX && vx % 2 !== 0) continue;
          var tx = lg.px(vx);
          if (tx < lg.plot.x + fs0 * 0.8 || tx > lg.plot.x + lg.plot.w - fs0 * 0.8) continue;
          mtx(x, String(vx).replace('-', '−'), tx, (hasX ? lg.py(0) : lg.plot.y + lg.plot.h) + fs0 + 2, fs0, 'rgba(90,115,145,.85)', 700, 'center');
        }
        for (var vy = Math.ceil(lg.gy[0]); vy <= Math.floor(lg.gy[1]); vy++) {
          if (vy === 0) continue;
          if (denseY && vy % 2 !== 0) continue;
          var ty = lg.py(vy);
          if (ty < lg.plot.y + fs0 * 0.7 || ty > lg.plot.y + lg.plot.h - fs0 * 0.2) continue;
          mtx(x, String(vy).replace('-', '−'), (hasY ? lg.px(0) : lg.plot.x) - 4, ty + 1, fs0, 'rgba(90,115,145,.85)', 700, 'right', 'middle');
        }
        if (hasX && hasY) mtx(x, 'O', lg.px(0) - 4, lg.py(0) + fs0 + 2, fs0, 'rgba(90,115,145,.9)', 800, 'right');
        mtx(x, 'x', lg.plot.x + lg.plot.w - 2, (hasX ? lg.py(0) : lg.plot.y + lg.plot.h) - 4, fs0 + 1, 'rgba(70,105,140,.9)', 900, 'right');
        mtx(x, 'y', (hasY ? lg.px(0) : lg.plot.x) + 4, lg.plot.y + fs0, fs0 + 1, 'rgba(70,105,140,.9)', 900, 'left');
      });
    ctx.drawImage(base, r.x - PAD, r.y - PAD, r.w + PAD * 2, r.h + PAD * 2);

    /* 테두리 — 맞힘 상태(o.glow)에 따라 빛나므로 매 프레임 */
    ctx.save();
    ctx.strokeStyle = o.glow ? 'rgba(255,197,61,.95)' : 'rgba(255,214,120,.8)';
    ctx.lineWidth = o.glow ? 2.6 : 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, radR);
    ctx.stroke();
    ctx.restore();

    var fs = Math.max(6.5, Math.min(10.5, g.cell * 0.42));

    /* 참조(고스트) 포물선 */
    if (o.ghost) drawCurve(ctx, g, o.ghost, 'ghost');

    /* 오답 뒤 정답 포물선 — 플레이어 포물선과 나란히 남는다 */
    if (o.compare) {
      drawCurve(ctx, g, o.compare, 'compare');
      var cvx = g.px(o.compare.p), cvy = g.py(o.compare.q);
      if (cvx > g.plot.x - 4 && cvx < g.plot.x + g.plot.w + 4 && cvy > g.plot.y - 4 && cvy < g.plot.y + g.plot.h + 4) {
        var cLab = '정답 포물선';
        var cw = measure(ctx, cLab, Math.max(8, g.cell * 0.30), 800) + 12;
        var clx = clamp(cvx + 8, r.x + 4, r.x + r.w - cw - 4);
        var cly = clamp(cvy - 22, r.y + 4, r.y + r.h - 20);
        ctx.save();
        ctx.fillStyle = 'rgba(236,255,247,.97)';
        ctx.strokeStyle = 'rgba(31,159,111,.8)';
        ctx.lineWidth = 1.3;
        rr(ctx, clx, cly, cw, 15, 5); ctx.fill(); ctx.stroke();
        txt(ctx, cLab, clx + cw / 2, cly + 8, Math.max(8, g.cell * 0.30), '#187a56', 800, 'center', 'middle');
        ctx.restore();
      }
    }

    /* 축(x = p) 점선 */
    if (o.axis && o.parab) {
      var ax = g.px(o.parab.p);
      if (ax > g.plot.x && ax < g.plot.x + g.plot.w) {
        ctx.save();
        clipPlot(ctx, g, 1);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(120,90,200,.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ax, g.plot.y); ctx.lineTo(ax, g.plot.y + g.plot.h); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        mtx(ctx, 'x = ' + String(o.parab.p).replace('-', '−'), ax, clamp(g.plot.y + g.plot.h - 3, r.y + 10, r.y + r.h - 4), fs + 0.5, 'rgba(110,80,190,.95)', 800, 'center');
      }
    }

    /* 플레이어 포물선 */
    if (o.parab) {
      drawCurve(ctx, g, o.parab, 'live');
      var a0 = Math.abs(o.parab.a) < 1e-9;
      if (a0) {
        var warn = 'a = 0 → 이차함수가 아니에요!';
        var ww = measure(ctx, warn, Math.max(9, Math.min(12, g.cell * 0.42)), 900) + 14;
        ctx.save();
        ctx.fillStyle = 'rgba(255,240,244,.97)';
        ctx.strokeStyle = 'rgba(226,87,111,.8)';
        ctx.lineWidth = 1.3;
        rr(ctx, r.x + 8, r.y + 8, ww, 19, 6); ctx.fill(); ctx.stroke();
        txt(ctx, warn, r.x + 8 + ww / 2, r.y + 18, Math.max(9, Math.min(12, g.cell * 0.42)), '#a3344a', 900, 'center', 'middle');
        ctx.restore();
      } else {
        /* 꼭짓점 금빛 점 */
        var vx2 = g.px(o.parab.p), vy2 = g.py(o.parab.q);
        if (vx2 > g.plot.x - 3 && vx2 < g.plot.x + g.plot.w + 3 && vy2 > g.plot.y - 3 && vy2 < g.plot.y + g.plot.h + 3) {
          var nearTarget = false;
          (o.targets || []).forEach(function (tp) {
            if (Math.abs(tp.x - o.parab.p) < 0.45 && Math.abs(tp.y - o.parab.q) < 0.45) nearTarget = true;
          });
          ctx.save();
          if (!nearTarget && !o.noVertexLabel) {
            var vl = '(' + String(Math.round(o.parab.p)).replace('-', '−') + ', ' + String(Math.round(o.parab.q)).replace('-', '−') + ')';
            var vw = measure(ctx, vl, Math.max(8, g.cell * 0.28), 800, true) + 10;
            var vlx = clamp(vx2 - vw / 2, r.x + 3, r.x + r.w - vw - 3);
            var vly = clamp(vy2 + 7, r.y + 2, r.y + r.h - 18);
            ctx.fillStyle = 'rgba(255,250,232,.97)';
            ctx.strokeStyle = 'rgba(224,163,0,.8)';
            ctx.lineWidth = 1.2;
            rr(ctx, vlx, vly, vw, 14, 5); ctx.fill(); ctx.stroke();
            mtx(ctx, vl, vlx + vw / 2, vly + 7.5, Math.max(8, g.cell * 0.28), '#8a6100', 900, 'center', 'middle');
          }
          drawGlow(ctx, '255,197,61', vx2, vy2, Math.max(11, Math.min(18, g.cell * 0.42)), 0.6);
          ctx.fillStyle = '#ffc53d';
          ctx.strokeStyle = '#8a6100';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(vx2, vy2, Math.max(4, Math.min(7, g.cell * 0.18)), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
    }

    /* 후보 점 (tapdot) */
    if (o.dots) {
      o.dots.forEach(function (d, i) {
        var cx = g.px(d.x), cy = g.py(d.y);
        var sel = o.dotSel === i;
        var on = o.dotState && o.dotState[i];
        ctx.save();
        if (on === true) {
          drawGlow(ctx, '255,197,61', cx, cy, g.cell * 0.9, 0.85);
        }
        ctx.fillStyle = on === false ? '#e2576f' : '#2f6fd8';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (sel) {
          ctx.strokeStyle = 'rgba(30,111,208,.95)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, 11.5, 0, Math.PI * 2); ctx.stroke();
        }
        mtx(ctx, i === 0 ? 'A' : 'B', cx, cy - 13, Math.max(8, g.cell * 0.3), '#3d5d86', 900, 'center');
        mtx(ctx, '(' + String(d.x).replace('-', '−') + ', ' + String(d.y).replace('-', '−') + ')', cx, cy + 21, Math.max(7.5, g.cell * 0.26), '#3d5d86', 800, 'center');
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
          var rad = g.cell * (0.9 + (1 - hitK) * 0.7);
          drawGlow(ctx, '255,197,61', cx, cy, rad, 0.55 + 0.35 * (hot ? 1 : 0));
        }
        var pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        var tr = clamp(g.cell * 0.26, 6.5, 15);
        ctx.strokeStyle = hot ? 'rgba(224,163,0,.98)' : 'rgba(226,87,111,.9)';
        ctx.lineWidth = hot ? 2.8 : 2.2;
        ctx.beginPath(); ctx.arc(cx, cy, tr + (hot ? pulse * 1.8 : 0), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = hot ? 'rgba(224,163,0,.55)' : 'rgba(226,87,111,.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, tr * 0.55, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = hot ? 'rgba(255,197,61,.95)' : 'rgba(255,255,255,.95)';
        ctx.strokeStyle = hot ? '#b38600' : 'rgba(226,87,111,.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.4, g.cell * 0.09), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        /* 작은 제목 미리보기(rw < 200)에서는 좌표 이름표가 너무 좁아 두 표적 이름표가
           겹쳐 붙는다 — 이름표만 숨기고 표적 고리는 그대로 그린다 */
        if (!o.noTargetLabels) {
          var lab = (tp.label !== undefined) ? tp.label : ('(' + String(tp.x).replace('-', '−') + ', ' + String(tp.y).replace('-', '−') + ')');
          var lw = measure(ctx, lab, Math.max(8, g.cell * 0.28), 800, true) + 10;
          var lx = clamp(cx - lw / 2, r.x + 3, r.x + r.w - lw - 3);
          var ly = clamp(cy - Math.max(15, g.cell * 0.48), r.y + 2, r.y + r.h - 16);
          ctx.fillStyle = hot ? 'rgba(255,250,232,.98)' : 'rgba(255,255,255,.95)';
          ctx.strokeStyle = hot ? 'rgba(224,163,0,.85)' : 'rgba(255,190,205,.95)';
          ctx.lineWidth = 1.2;
          rr(ctx, lx, ly, lw, 14, 5);
          ctx.fill(); ctx.stroke();
          mtx(ctx, lab, lx + lw / 2, ly + 7.5, Math.max(8, g.cell * 0.28), hot ? '#8a6100' : '#a3344a', 900, 'center', 'middle');
        }
        ctx.restore();
      });
    }

    /* 발사 실패 빔 — 옆으로 흘러 나간다 */
    if (o.beam && o.beam.t < 0.55) {
      var k = o.beam.t / 0.55;
      var by = g.py(o.beam.atY === undefined ? 0 : o.beam.atY);
      var bx0 = g.px(o.beam.atX === undefined ? (o.parab ? o.parab.p : 0) : o.beam.atX);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = 'rgba(255,80,80,.85)';
      ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.moveTo(bx0 + g.plot.w * 0.04, by);
      ctx.lineTo(bx0 + g.plot.w * (0.04 + 0.9 * k), by + (o.beam.dir || 1) * g.plot.h * 0.42 * k);
      ctx.stroke();
      ctx.restore();
    }

    /* 끌기 안내 — 이동 콘솔 */
    if (o.dragHint) {
      var dh = '포물선을 잡아 끌어 통째로 옮기세요';
      var dfs = Math.max(8.5, Math.min(11, r.w * 0.028));
      var dw = measure(ctx, dh, dfs, 800) + 14;
      ctx.save();
      ctx.fillStyle = 'rgba(255,252,240,.95)';
      ctx.strokeStyle = 'rgba(255,214,120,.9)';
      ctx.lineWidth = 1.2;
      rr(ctx, r.x + r.w / 2 - dw / 2, r.y + r.h - dfs - 12, dw, dfs + 8, 8);
      ctx.fill(); ctx.stroke();
      txt(ctx, dh, r.x + r.w / 2, r.y + r.h - 8, dfs, '#8a6100', 800, 'center');
      ctx.restore();
    }

    if (!o.hits) o.hits = [];
    o.hits.push({ id: 'radar', x: r.x, y: r.y, w: r.w, h: r.h });
    g.rect = r;
    return g;
  }

  /* ================================================================ KNOBS */
  function eqString(a, p, q) {
    if (Math.abs(a) < 1e-9) {
      var Q0 = Math.round(q);
      return 'y = ' + (Q0 < 0 ? '−' + Math.abs(Q0) : String(Q0));
    }
    var s = 'y = ';
    var coef;
    if (a === 1) coef = '';
    else if (a === -1) coef = '−';
    else coef = fmtVal(a, 'a');
    if (Math.round(p) === 0) {
      s += (coef === '' ? 'x²' : coef + 'x²');
    } else {
      s += coef + (p > 0 ? '(x − ' + Math.round(p) + ')' : '(x + ' + Math.abs(Math.round(p)) + ')') + '²';
    }
    var Q = Math.round(q);
    if (Q !== 0) s += (Q > 0 ? ' + ' : ' − ') + Math.abs(Q);
    return s;
  }
  function fmtVal(v, key) {
    if (key === 'a') {
      if (Math.abs(v - 0.5) < 1e-9) return '½';
      if (Math.abs(v + 0.5) < 1e-9) return '−½';
      if (Math.abs(v - Math.round(v)) < 1e-9) return (v < 0 ? '−' : '') + Math.abs(Math.round(v));
      return String(v).replace('-', '−');
    }
    v = Math.round(v);
    return (v < 0 ? '−' : '') + Math.abs(v);
  }

  var KNOB_COL = {
    a: { accent: '#ffc53d', dark: '#8a6100', light: '#fff6d8' },
    p: { accent: '#4dabf7', dark: '#1c63b8', light: '#e7f4ff' },
    q: { accent: '#2fbfa0', dark: '#1f8a72', light: '#e3fbf4' }
  };

  function drawLever(ctx, r, o) {
    var lv = o.lever;
    var pad = 18;
    var plate = cacheGet('lev|' + [r.x, r.y, r.w, r.h].map(Math.round).join(','), r.w + pad * 2, r.h + pad * 2, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.12)', 12, 4);
      x.fillStyle = 'rgba(255,253,244,.98)';
      x.strokeStyle = 'rgba(255,214,120,.95)';
      x.lineWidth = 1.8;
      rr(x, pad, pad, r.w, r.h, Math.min(14, r.w * 0.04));
      x.fill(); noShadow(x); x.stroke();
      x.restore();
    });
    ctx.drawImage(plate, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);

    var k = clamp(lv.k || 0, 0, 1);
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    var labFs = Math.max(8, Math.min(10.5, r.w * 0.030));
    txt(ctx, '표준형 변환 레버', r.x + 10, r.y + labFs + 6, labFs, '#c48d00', 800);
    mtx(ctx, 'TAP · T', r.x + r.w - 10, r.y + labFs + 6, labFs - 1, '#c9d4e0', 800, 'right');

    var gfs = Math.max(11, Math.min(19, r.w * 0.062, r.h * 0.30));
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x + 4, r.y + labFs + 10, r.w - 8, r.h - labFs - 14);
    ctx.clip();
    /* 일반형 → 표준형 접힘 애니메이션 */
    var slide = (r.h - labFs - 14) * 0.34;
    ctx.globalAlpha = Math.max(0, 1 - k * 1.15);
    ctx.save();
    ctx.translate(cx, cy + 4 - k * slide);
    ctx.scale(1 - k * 0.35, 1);
    mtx(ctx, lv.general, 0, 0, gfs, INK, 900, 'center', 'middle');
    ctx.restore();
    if (k > 0.02) {
      ctx.globalAlpha = Math.min(1, k * 1.15);
      ctx.save();
      ctx.translate(cx, cy + 4 + (1 - k) * slide);
      var sc = 0.78 + 0.22 * k;
      ctx.scale(sc, sc);
      mtx(ctx, lv.std, 0, 0, gfs, '#187a56', 900, 'center', 'middle');
      ctx.restore();
    }
    ctx.restore();

    if (k <= 0.001) {
      /* 당기세요 화살표 */
      var hint = '▼ 탭해서 레버를 당기세요 ▼';
      txt(ctx, hint, cx, r.y + r.h - 6, Math.max(8.5, Math.min(10.5, r.w * 0.028)), '#a97500', 800, 'center');
      var pxs = 0.5 + 0.5 * Math.sin((o.t || 0) * 5);
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.35 * pxs;
      ctx.strokeStyle = 'rgba(255,197,61,.9)';
      ctx.lineWidth = 3;
      rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, Math.min(12, r.w * 0.035));
      ctx.stroke();
      ctx.restore();
    }

    if (o.hits) o.hits.push({ id: 'lever', x: r.x, y: r.y, w: r.w, h: r.h });
  }

  function drawKnobs(ctx, r, o) {
    o = o || {};
    if (o.lever && !o.lever.on) { drawLever(ctx, r, o); return; }
    var t = o.t || 0;
    ctx.save();

    /* 식 표시 */
    var hasFold = !!(o.folded);
    var eqH = hasFold ? clamp(r.h * 0.44, 36, 54) : clamp(r.h * 0.34, 22, 36);
    var epad = 16;
    var eqBox = cacheGet('eqbox|' + [r.x, r.y, r.w, eqH].map(Math.round).join(',') + '|' + (o.hitAll ? 1 : 0), r.w + epad * 2, eqH + epad * 2, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.12)', 10, 3);
      x.fillStyle = 'rgba(255,253,244,.97)';
      x.strokeStyle = o.hitAll ? 'rgba(78,203,113,.95)' : 'rgba(255,214,120,.95)';
      x.lineWidth = o.hitAll ? 2.2 : 1.6;
      rr(x, epad, epad, r.w, eqH, Math.min(11, eqH * 0.36));
      x.fill(); noShadow(x); x.stroke();
      x.restore();
    });
    ctx.drawImage(eqBox, r.x - epad, r.y - epad, r.w + epad * 2, eqH + epad * 2);
    mtx(ctx, 'LIVE', r.x + 7, r.y + (hasFold ? eqH * 0.30 : eqH / 2) + 0.5, Math.max(7, Math.min(9, eqH * 0.28)), '#c3cfdc', 800, 'left', 'middle');
    var eq = o.eq || eqString(o.a, o.p, o.q);
    var efs = Math.min((hasFold ? eqH * 0.46 : eqH * 0.62), 21);
    efs = fit(ctx, eq, r.w - 48, efs, 900);
    mtx(ctx, eq, r.x + r.w / 2 + 8, r.y + (hasFold ? eqH * 0.38 : eqH / 2) + 1, efs, o.hitAll ? '#1f8a72' : INK, 900, 'center', 'middle');
    if (hasFold) {
      var fds = Math.max(8, Math.min(10.5, eqH * 0.25));
      var fstr = '접힘 ✓ ' + o.folded;
      fds = fit(ctx, fstr, r.w - 14, fds, 800);
      mtx(ctx, fstr, r.x + r.w / 2, r.y + eqH * 0.80, fds, '#187a56', 800, 'center', 'middle');
    }

    /* 손잡이 세 개 */
    var gapTop = Math.max(3, r.h * 0.025);
    var ty0 = r.y + eqH + gapTop;
    var trackH = r.h - eqH - gapTop - 15;
    var gap = Math.max(4, r.w * 0.014);
    var kw = Math.min(r.w - 4, r.w);
    var kx = r.x + (r.w - kw) / 2;
    var colW = (kw - gap * 2) / 3;
    var knobs = [
      { key: 'a', label: '폭 a', val: o.a, lock: o.aLock, range: o.aRange || [-3, 3], step: 0.5, col: 0 },
      { key: 'p', label: '좌우 p', val: o.p, lock: o.pLock, range: o.pRange || [-4, 4], step: 1, col: 1 },
      { key: 'q', label: '위아래 q', val: o.q, lock: o.qLock, range: o.qRange || [-4, 4], step: 1, col: 2 }
    ];
    knobs.forEach(function (k) {
      var x = kx + k.col * (colW + gap);
      var cx = x + colW / 2;
      var col = KNOB_COL[k.key];
      var labH = clamp(trackH * 0.17, 12, 15);
      var top = ty0 + labH, bot = ty0 + trackH;
      var usable = Math.max(16, bot - top - 11);
      var midY = top + 5;
      var vmin = k.range[0], vmax = k.range[1];
      var valK = clamp((k.val - vmin) / (vmax - vmin), 0, 1);

      txt(ctx, k.label, cx, ty0 + labH - 1, Math.max(7.5, Math.min(10, colW * 0.17)), k.lock ? DIM : SOFT, 800, 'center');

      var trackW = Math.max(7, Math.min(11, colW * 0.17));
      var tx = cx - trackW / 2;
      var nT = Math.round((vmax - vmin) / k.step);
      /* 손잡이 홈·눈금은 정적 — 크기별로 한 번만 그린다 */
      var tp = 9;
      var trk = cacheGet('ktrk|' + Math.round(colW * 10) + '|' + Math.round(usable) + '|' + vmin + '|' + nT + '|' + (k.lock ? 1 : 0),
        trackW + tp * 2, usable + tp * 2, function (x) {
          x.save();
          x.fillStyle = k.lock ? 'rgba(206,220,234,.85)' : 'rgba(220,234,247,.98)';
          rr(x, tp, tp, trackW, usable, trackW / 2);
          x.fill();
          x.strokeStyle = 'rgba(168,190,214,.95)';
          x.lineWidth = 1.2;
          x.stroke();
          for (var i = 0; i <= nT; i++) {
            var vv = vmin + i * k.step;
            var yy = tp + usable - (i / nT) * usable;
            var isZero = Math.abs(vv) < 1e-9;
            x.strokeStyle = isZero ? 'rgba(120,140,165,.85)' : 'rgba(190,208,226,.95)';
            x.lineWidth = isZero ? 1.6 : 1;
            x.beginPath();
            x.moveTo(tp - (isZero ? 4 : 2), yy);
            x.lineTo(tp + trackW + (isZero ? 4 : 2), yy);
            x.stroke();
          }
          x.restore();
        });
      ctx.save();
      ctx.drawImage(trk, tx - tp, midY - tp, trackW + tp * 2, usable + tp * 2);
      var hy = midY + usable - valK * usable;
      var fg = gcache(ctx, 'fg|' + k.key + '|' + Math.round(cx) + '|' + Math.round(midY) + '|' + Math.round(usable), function () {
        var gg = ctx.createLinearGradient(cx, midY + usable, cx, midY);
        gg.addColorStop(0, col.accent + '66');
        gg.addColorStop(1, col.accent);
        return gg;
      });
      ctx.fillStyle = k.lock ? 'rgba(160,180,200,.45)' : fg;
      rr(ctx, tx + 0.5, hy, trackW - 1, midY + usable - hy, (trackW - 1) / 2);
      ctx.fill();
      ctx.restore();

      var hr = Math.max(7.5, Math.min(11.5, colW * 0.17));
      var hs = handleSprite(k.key, k.lock, hr);
      ctx.drawImage(hs.cv, cx - hs.half, hy - hs.half, hs.half * 2, hs.half * 2);
      if (o.dragging === k.key) {
        ctx.save();
        ctx.strokeStyle = col.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, hy, hr + 4 + Math.sin(t * 8) * 1.2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      var vs = fmtVal(k.val, k.key);
      var vibW = Math.max(26, colW * 0.58);
      ctx.save();
      ctx.fillStyle = k.lock ? 'rgba(240,245,250,.98)' : 'rgba(255,252,240,.98)';
      ctx.strokeStyle = k.lock ? 'rgba(190,205,222,.95)' : col.accent;
      ctx.lineWidth = 1.2;
      rr(ctx, cx - vibW / 2, bot - 1, vibW, 13, 5);
      ctx.fill(); ctx.stroke();
      mtx(ctx, (k.lock ? '🔒' : '') + vs, cx, bot + 5.5, Math.max(8, Math.min(10.5, vibW * 0.34)), k.lock ? DIM : col.dark, 900, 'center', 'middle');
      ctx.restore();

      if (o.hits) o.hits.push({
        id: 'knob' + k.key.toUpperCase(),
        key: k.key,
        x: x, y: top - 2, w: colW, h: usable + 8,
        range: k.range, top: midY, bot: midY + usable, lock: k.lock, step: k.step
      });
    });

    ctx.restore();
  }

  /* --------------------------------------------------------------- plates */
  function plateKey(r, label, o, state) {
    var pl = '';
    if (o.plot) pl = 'p' + o.plot.kind + (o.plot.a || 0) + '_' + (o.plot.p || 0) + '_' + (o.plot.q || 0) + '_' + (o.plot.b || 0);
    else if (o.line) pl = 'l' + o.line.a + '_' + o.line.b;
    return 'plate|' + [r.x, r.y, r.w, r.h].map(Math.round).join(',') + '|' + label + '|' + state + '|' + (o.sel ? 1 : 0) + '|' + (o.key || '') + '|' + pl;
  }
  function drawPlate(ctx, r, label, o) {
    o = o || {};
    var state = o.state || 'idle';
    var PAD = 22;
    /* 카드 한 장은 문항·상태가 바뀌기 전까지 정적 — 그림자·그라데이션·미니 그래프를 한 번만 그린다 */
    var layer = cacheGet(plateKey(r, label, o, state), r.w + PAD * 2, r.h + PAD * 2, function (x) {
      paintPlate(x, { x: PAD, y: PAD, w: r.w, h: r.h }, label, o, state);
    });
    ctx.drawImage(layer, r.x - PAD, r.y - PAD, r.w + PAD * 2, r.h + PAD * 2);
    if (o.hits) o.hits.push({ id: 'plate', i: o.i || 0, x: r.x, y: r.y, w: r.w, h: r.h });
  }
  function paintPlate(ctx, r, label, o, state) {
    ctx.save();
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.26)' : 'rgba(31,71,110,.15)', 12, 5);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff8'); g.addColorStop(1, '#dcfaee'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff6f8'); g.addColorStop(1, '#ffe7ed'); }
    else if (o.sel) { g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#fff4d6'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff9ea'); }
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.20));
    ctx.fill(); noShadow(ctx);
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
      var box = { x: r.x + 10, y: r.y + r.h * 0.14, w: boxW - 12, h: r.h * 0.72 };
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
    var fs = Math.min(r.h * 0.30, r.w * ((o.line || o.plot) ? 0.095 : 0.085), 21);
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
    ctx.restore();
  }

  /* 미니 그래프 — 포물선 · 직선 */
  function drawMiniPlot(ctx, r, spec, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(246,252,255,.98)';
    ctx.strokeStyle = 'rgba(196,214,232,.95)';
    ctx.lineWidth = 1.2;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill(); ctx.stroke();
    var ox = r.x + r.w / 2, oy = r.y + r.h / 2;
    var unit = Math.min(r.w, r.h) / 9;
    function px(x) { return ox + x * unit; }
    function py(y) { return oy - y * unit * 0.5; }
    ctx.strokeStyle = 'rgba(150,172,196,.85)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(r.x + 3, oy); ctx.lineTo(r.x + r.w - 3, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, r.y + 3); ctx.lineTo(ox, r.y + r.h - 3); ctx.stroke();
    ctx.save();
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7);
    ctx.clip();
    ctx.strokeStyle = state === 'bad' ? 'rgba(226,87,111,.9)' : 'rgba(224,140,0,.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (spec.kind === 'parab') {
      var a = spec.a || 1, p = spec.p || 0, q = spec.q || 0;
      var first = true;
      for (var dx = -4; dx <= 4.001; dx += 0.12) {
        var x = dx;
        var y = a * (x - p) * (x - p) + q;
        if (py(y) < r.y - r.h * 2 || py(y) > r.y + r.h * 2) { first = true; continue; }
        if (first) { ctx.moveTo(px(x), py(y)); first = false; } else ctx.lineTo(px(x), py(y));
      }
    } else {
      var la = spec.a || 0, lb = spec.b || 0;
      var k = 0.8;
      ctx.moveTo(px(-4), py((la * (-4) + lb) * k));
      ctx.lineTo(px(4), py((la * 4 + lb) * k));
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

  /* --------------------------------------------------------------- 보스 띠 */
  function drawBossMark(ctx, cx, cy, r, t) {
    ctx.save();
    var pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.strokeStyle = 'rgba(226,87,111,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r + 2 + pulse * 1.5, 0, Math.PI * 2); ctx.stroke();
    var cols = ['#e2576f', '#fff3d6', '#4dabf7', '#fff3d6', '#ffc53d'];
    var rs = [1, 0.78, 0.56, 0.34, 0.14];
    for (var i = 0; i < rs.length; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.arc(cx, cy, r * rs[i], 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawBossStrip(ctx, r, boss, t) {
    var pad = 18;
    var plate = cacheGet('boss|' + [r.x, r.y, r.w, r.h].map(Math.round).join(','), r.w + pad * 2, r.h + pad * 2, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.14)', 12, 4);
      x.fillStyle = 'rgba(255,255,255,.95)';
      rr(x, pad, pad, r.w, r.h, Math.min(13, r.h * 0.4));
      x.fill(); noShadow(x);
      x.strokeStyle = 'rgba(255,214,120,.95)';
      x.lineWidth = 1.4; x.stroke();
      x.restore();
    });
    ctx.drawImage(plate, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
    ctx.save();

    var imgH = r.h * 0.86;
    var bob = Math.sin(t * 2.0) * r.h * 0.03;
    drawBossMark(ctx, r.x + imgH * 0.62, r.y + r.h * 0.50 + bob, imgH * 0.42, t);
    txt(ctx, '하늘 표적 지기', r.x + imgH * 1.10, r.y + r.h * 0.44, Math.max(9, r.h * 0.25), INK, 900);
    txt(ctx, '지금 조준 ' + boss.hp + ' / ' + boss.max, r.x + imgH * 1.10, r.y + r.h * 0.80, Math.max(8, r.h * 0.19), DIM, 800);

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
    var bg = cacheGet('tbg|' + Math.ceil(w) + 'x' + Math.ceil(h) + '|' + (tall ? 1 : 0) + '|' + (IMG.loaded | 0), w, h, function (x) {
      if (!cover(x, tall ? IMG.tall : IMG.wide, w, h)) {
        var bg0 = x.createLinearGradient(0, 0, 0, h);
        bg0.addColorStop(0, '#eaf7ff'); bg0.addColorStop(1, '#fff8e6');
        x.fillStyle = bg0; x.fillRect(0, 0, w, h);
      }
      x.fillStyle = 'rgba(255,255,255,.20)';
      x.fillRect(0, 0, w, h);
    });
    ctx.drawImage(bg, 0, 0, w, h);

    var pad = w * 0.065;
    var rw = w - pad * 2;
    /* 568×320 제목 미리보기(233×233)처럼 손잡이 콘솔이 84px밖에 안 남는 상자에서는
       레이더만 크게 그린다(모바일 390×844의 142px 상자와 같은 기준) — 그 위에서는
       손잡이 이름표·손잡이가 서로 겹쳐 잘려 보였다 */
    var small = h < 250;
    var conH = small ? 0 : Math.min(h * 0.36, 138);
    var rh = small ? (h - 8) : Math.min(h * 0.52, rw * 1.02, h - conH - 16);
    var rr0 = { x: pad, y: small ? 4 : h * (tall ? 0.07 : 0.055), w: rw, h: rh };

    /* 천천히 흔들리는 포물선 — a·p·q가 살아 움직인다 */
    var seqA = [1, 2, 0.5, -1];
    var idx = Math.floor(t / 2.6) % seqA.length;
    var a = seqA[idx];
    var p = Math.round(Math.cos(t * 0.6) * 2);
    var q = Math.round(Math.sin(t * 0.5) * 1.4) + 2;
    var targets = [];
    [p - 1, p + 1].forEach(function (x) {
      var y = a * (x - p) * (x - p) + q;
      if (y >= -3 && y <= 8) targets.push({ x: x, y: y, on: false });
    });
    var g = drawRadar(ctx, rr0, {
      gx: [-5, 5], gy: [-3, 8], t: t,
      parab: { a: a, p: p, q: q }, targets: targets,
      ghost: { a: -0.5, p: 0, q: 2 },
      axis: true, noVertexLabel: true,
      noTargetLabels: rw < 200
    });
    if (small) return;
    var conR = { x: pad, y: rr0.y + rh + Math.max(5, h * 0.015), w: rw, h: conH };
    if (conR.y + 20 < h) {
      if (conR.y + conH > h - 2) conR.h = Math.max(48, h - 2 - conR.y);
      drawKnobs(ctx, conR, {
        a: a, p: p, q: q, t: t,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        hits: []
      });
    }
  }

  global.Art4 = {
    load: load, rr: rr, txt: txt, mtx: mtx, measure: measure, clamp: clamp, lerp: lerp,
    shadow: shadow, noShadow: noShadow, wrap: wrap, fit: fit, setDpr: setDpr,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader, layout: layout,
    drawProblemCard: drawProblemCard, drawRadar: drawRadar, drawKnobs: drawKnobs,
    drawPlate: drawPlate, drawMiniPlot: drawMiniPlot, drawSparks: drawSparks, drawBossStrip: drawBossStrip,
    drawTitle: drawTitle, eqString: eqString, fmtVal: fmtVal,
    IMG: IMG
  };
})(window);
