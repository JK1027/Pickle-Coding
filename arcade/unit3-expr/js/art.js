/* ==========================================================================
   arcade/unit3-expr/js/art.js — 「수식 레시피」 아트 레이어
   · 배경: 생성 일러스트(파스텔 제과 공방 + 컨베이어 벨트) 2종(와이드/세로)
   · 캐릭터: 생성 3D 스프라이트(투명 WebP) — 셰프봇 · 믹서 골렘
   · 그리기: 항 칩 · 양팔저울 · 오븐 불빛 · 미리보기
   · 이미지 공간(u,v) → 캔버스 좌표 매핑(A.iu)으로 배경 위 물체를 정확히 앉힌다
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function img(src) { var i = new Image(); i.decoding = 'async'; i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false };
  A.bg.wide.onload = function () { A.bg.okW = true; };
  A.bg.tall.onload = function () { A.bg.okT = true; };
  A.bg.wide.onerror = function () { A.bg.failW = true; };
  A.bg.tall.onerror = function () { A.bg.failT = true; };

  /* ------------------------------------------------------------- 스프라이트 */
  function spr(src, ratio) {
    var im = img(src);
    var o = { im: im, w: ratio, h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth || ratio; o.h = im.naturalHeight || 1; o.ok = true; };
    im.onerror = function () { o.failed = true; };
    return o;
  }
  A.spr = { chef: spr(BASE + 'spr/chef.webp', 0.78), boss: spr(BASE + 'spr/boss.webp', 1.11) };

  /* 이미지 공간 앵커 — 배경 그림에서의 위치(0~1) */
  A.ANCH = {
    tall: { counter: 0.585, belt: 0.772, oven: [0.075, 0.285], chef: [0.90, 0.565], boss: [0.245, 0.335] },
    wide: { counter: 0.606, belt: 0.836, oven: [0.072, 0.375], chef: [0.79, 0.663], boss: [0.175, 0.375] }
  };
  A.tallMode = false;
  A.map = { s: 1, dx: 0, dy: 0, iw: 1, ih: 1 };

  A.anchor = function () { return A.tallMode ? A.ANCH.tall : A.ANCH.wide; };
  A.iu = function (u, v) { return { x: A.map.dx + u * A.map.iw * A.map.s, y: A.map.dy + v * A.map.ih * A.map.s }; };

  /* ------------------------------------------------------------ 기본 도형 */
  A.roundRect = function (ctx, x, y, w, h, r) {
    if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) return;
    var rr = Math.max(0, Math.min(isFinite(r) ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };

  A.shade = function (hex, amt) {
    var c = String(hex).replace('#', '');
    var r = parseInt(c.substr(0, 2), 16) || 0, g = parseInt(c.substr(2, 2), 16) || 0, b = parseInt(c.substr(4, 2), 16) || 0;
    if (!isFinite(amt)) amt = 0;
    function f(v) { return Math.max(0, Math.min(255, Math.round(v + 255 * amt))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  };

  /* 그림자 그라데이션은 (반경·농도)가 같으면 재사용한다 — 칩마다 매 프레임 만들던 것 */
  var shadowGradCache = {}, shadowGradN = 0;
  A.softShadow = function (ctx, x, y, rx, ry, a) {
    if (!isFinite(x) || !isFinite(y) || !isFinite(rx) || !isFinite(ry) || rx <= 0 || ry <= 0) return;
    var aa = (isFinite(a) && a) ? a : 0.26;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(rx, 0.001));
    var gkey = rx.toFixed(2) + '|' + aa;
    var g = shadowGradCache[gkey];
    if (!g) {
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, 0.001));
      g.addColorStop(0, 'rgba(90,62,26,' + aa + ')');
      g.addColorStop(0.6, 'rgba(90,62,26,' + (aa * 0.5) + ')');
      g.addColorStop(1, 'rgba(90,62,26,0)');
      if (shadowGradN > 128) { shadowGradCache = {}; shadowGradN = 0; }
      shadowGradCache[gkey] = g; shadowGradN++;
    }
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(rx, 0.001), 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };

  /* --------------------------------------------------------------- 글자 */
  A.FONT = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';

  function fracOf(label) {
    var s = String(label);
    if (s.indexOf(' ') >= 0) return null;
    var i = s.indexOf('/');
    if (i <= 0 || i >= s.length - 1) return null;
    var n = s.slice(0, i), d = s.slice(i + 1);
    if (n.length > 5 || d.length > 5) return null;
    return [n, d];
  }
  A.fracOf = fracOf;

  A.fontStr = function (size, weight) { return (weight || 800) + ' ' + Math.round(isFinite(size) && size > 0 ? size : 12) + 'px ' + A.FONT; };

  /* 라벨 크기 — {w, h, f:[위,아래]|null}
     칩마다 매 프레임 measureText를 부르던 것을 캐시한다(라벨·크기는 라운드 내내 고정).
     반환 객체는 호출 쪽에서 바꾸지 않는다. */
  var measureCache = {}, measureCacheN = 0;
  /* 웹폰트가 늦게 도착하면 대체 폰트로 잰 폭이 굳지 않게 캐시를 비운다 */
  try {
    if (global.document && document.fonts) {
      if (document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(function () { measureCache = {}; measureCacheN = 0; });
      }
      if (document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', function () { measureCache = {}; measureCacheN = 0; });
      }
    }
  } catch (e) {}
  A.measure = function (ctx, label, size, weight) {
    if (!isFinite(size) || size <= 0) size = 12;
    var key = String(label) + '|' + size.toFixed(2) + '|' + (weight || 800);
    var hit = measureCache[key];
    if (hit) return hit;
    ctx.save();
    ctx.font = A.fontStr(size, weight);
    var f = fracOf(label);
    var w, h;
    if (f) {
      var w1 = ctx.measureText(f[0]).width, w2 = ctx.measureText(f[1]).width;
      w = Math.max(w1, w2) + size * 0.16;
      h = size * 1.78;
    } else {
      w = ctx.measureText(String(label)).width;
      h = size * 1.18;
    }
    ctx.restore();
    /* 예전에는 캐시를 조회만 하고 저장하지 않아 칩마다 매 프레임 measureText를 불렀다 */
    var out = { w: isFinite(w) ? w : 0, h: h, f: f };
    if (measureCacheN > 512) { measureCache = {}; measureCacheN = 0; }
    measureCache[key] = out; measureCacheN++;
    return out;
  };

  /* 라벨 그리기 — 가운데 정렬 */
  A.label = function (ctx, label, cx, cy, size, color, weight) {
    var f = fracOf(label);
    ctx.save();
    ctx.font = A.fontStr(size, weight || 900);
    ctx.textAlign = 'center';
    ctx.fillStyle = color || '#22314a';
    if (f) {
      var bw = A.measure(ctx, label, size, weight || 900).w; /* 위·아래 중 넓은 쪽 + 여백 — measure와 같은 식 */
      var ns = size * 0.82, ds = size * 0.82;
      ctx.font = A.fontStr(ns, weight || 900);
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(f[0], cx, cy - size * 0.10);
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, cy + size * 0.02);
      ctx.lineTo(cx + bw / 2, cy + size * 0.02);
      ctx.lineWidth = Math.max(2, size * 0.075);
      ctx.strokeStyle = color || '#22314a';
      ctx.stroke();
      ctx.font = A.fontStr(ds, weight || 900);
      ctx.fillText(f[1], cx, cy + size * 0.86);
    } else {
      ctx.textBaseline = 'middle';
      ctx.fillText(String(label), cx, cy + size * 0.02);
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 항 칩 */
  var TONE = {
    x: { a: '#eaf5ff', b: '#bfe2fb', line: '#7cc2ea', ink: '#12496e', glow: '#7cc2ea' },
    c: { a: '#fffaf0', b: '#ffe9b8', line: '#f0be55', ink: '#6d4a06', glow: '#f0be55' },
    p: { a: '#f7f2ff', b: '#e2d4ff', line: '#b397f0', ink: '#452a86', glow: '#b397f0' },
    op: { a: '#fff3f6', b: '#ffd6e0', line: '#f2a0b6', ink: '#7c2338', glow: '#f2a0b6' },
    num: { a: '#f2fff9', b: '#c8f2df', line: '#6fd0a4', ink: '#0d5942', glow: '#6fd0a4' },
    n: { a: '#ffffff', b: '#eef5fc', line: '#cfdfef', ink: '#22314a', glow: '#cfdfef' }
  };

  var toneCache = {}, toneCacheN = 0;
  A.toneOf = function (label, fallback) {
    var s = String(label);
    var key = s + '|' + (fallback || '');
    var hit = toneCache[key];
    if (hit) return hit;
    var t;
    if (/²/.test(s)) t = TONE.p;
    else if (/[()]/.test(s)) t = TONE.p;
    else if (/[a-z]/i.test(s)) t = TONE.x;
    else if (/^−?\d+$/.test(s)) t = TONE.num;
    else if (/^[÷×+−\-]/.test(s)) t = TONE.op;
    else t = TONE[fallback] || TONE.n;
    if (toneCacheN > 256) { toneCache = {}; toneCacheN = 0; }
    toneCache[key] = t; toneCacheN++;
    return t;
  };

  /* o = {x, y, w, h, label, size, tone, alpha, scale, glow, pressed, fracSize} */
  var chipGradCache = {}, chipGradN = 0;
  A.chip = function (ctx, o) {
    if (!o || !isFinite(o.x) || !isFinite(o.y) || !isFinite(o.w) || !isFinite(o.h) || o.w <= 0 || o.h <= 0) return;
    var t = o.tone || (typeof o.label === 'string' ? A.toneOf(o.label) : TONE.n);
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    var r = Math.min(h * 0.42, w * 0.34, 26);
    ctx.save();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    if (o.scale && o.scale !== 1) {
      ctx.translate(o.x, o.y);
      ctx.scale(o.scale, o.scale);
      ctx.translate(-o.x, -o.y);
    }
    if (o.glow) {
      ctx.save();
      ctx.shadowColor = t.glow;
      ctx.shadowBlur = 18 + 10 * (o.glow - 1);
      ctx.globalAlpha = (o.alpha === undefined ? 1 : o.alpha) * Math.min(0.85, 0.3 + o.glow * 0.25);
      A.roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = t.b;
      ctx.fill();
      ctx.restore();
    }
    /* 아래 그림자 */
    A.roundRect(ctx, x, y + 4, w, h, r);
    ctx.fillStyle = 'rgba(120,86,40,0.20)';
    ctx.fill();
    /* 몸통 — 같은 자리·크기·톤의 그라데이션은 재사용한다(벨트 칩은 y·h가 고정) */
    var gkey = t.a + '|' + t.b + '|' + y.toFixed(2) + '|' + h.toFixed(2);
    var g = chipGradCache[gkey];
    if (!g) {
      g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, t.a);
      g.addColorStop(1, t.b);
      if (chipGradN > 96) { chipGradCache = {}; chipGradN = 0; }
      chipGradCache[gkey] = g; chipGradN++;
    }
    A.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = g;
    ctx.fill();
    /* 위쪽 하이라이트 */
    ctx.save();
    A.roundRect(ctx, x + 2, y + 2, w - 4, h * 0.46, r * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fill();
    ctx.restore();
    /* 테두리 */
    A.roundRect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, r);
    ctx.lineWidth = Math.max(1.6, h * 0.055);
    ctx.strokeStyle = o.pressed ? A.shade(t.line, -0.12) : t.line;
    ctx.stroke();
    /* 글자 */
    if (o.label !== undefined && o.label !== null && o.label !== '') {
      var size = o.size || Math.min(h * 0.52, w * 0.60);
      var m = A.measure(ctx, o.label, size);
      var fit = Math.min(1, (w - 12) / Math.max(1, m.w));
      A.label(ctx, o.label, o.x, o.y - (m.f ? size * 0.06 : 0), size * Math.min(1, fit), t.ink);
    }
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 오븐 */
  A.ovenGlow = function (ctx, x, y, r, a, t) {
    if (!isFinite(x) || !isFinite(y) || !isFinite(r) || r <= 0 || !isFinite(a) || a <= 0.01) return;
    if (!isFinite(t)) t = 0;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    var pulse = 0.85 + 0.15 * Math.sin((t || 0) * 3.4);
    g.addColorStop(0, 'rgba(255,214,120,' + (0.55 * a * pulse) + ')');
    g.addColorStop(0.45, 'rgba(255,170,70,' + (0.26 * a) + ')');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /* ------------------------------------------------------------- 양팔저울 */
  /* o = {x, y, w, tilt, left, right, flash, t} — y 는 기둥 꼭대기(회전축) */
  A.scale = function (ctx, o) {
    if (!o || !isFinite(o.x) || !isFinite(o.y) || !isFinite(o.w) || o.w <= 0) return;
    var x = o.x, py = o.y, W = o.w;
    var beam = W * 0.46;
    ctx.save();

    /* 그림자 */
    A.softShadow(ctx, x, py + W * 0.30, W * 0.30, W * 0.055, 0.30);

    /* 받침대 */
    var baseY = py + W * 0.30;
    ctx.beginPath();
    ctx.moveTo(x - W * 0.135, baseY);
    ctx.quadraticCurveTo(x - W * 0.10, baseY - W * 0.045, x - W * 0.052, baseY - W * 0.055);
    ctx.lineTo(x + W * 0.052, baseY - W * 0.055);
    ctx.quadraticCurveTo(x + W * 0.10, baseY - W * 0.045, x + W * 0.135, baseY);
    ctx.closePath();
    var bg1 = ctx.createLinearGradient(0, baseY - W * 0.06, 0, baseY);
    bg1.addColorStop(0, '#f6c460');
    bg1.addColorStop(1, '#c8871f');
    ctx.fillStyle = bg1;
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,92,14,0.5)';
    ctx.lineWidth = Math.max(1, W * 0.006);
    ctx.stroke();

    /* 기둥 */
    var colW = W * 0.030;
    var cg = ctx.createLinearGradient(x - colW, 0, x + colW, 0);
    cg.addColorStop(0, '#c8871f');
    cg.addColorStop(0.38, '#ffd97a');
    cg.addColorStop(1, '#b07617');
    A.roundRect(ctx, x - colW, py, colW * 2, baseY - py, colW * 0.8);
    ctx.fillStyle = cg;
    ctx.fill();

    /* 회전축 + 빔 */
    var tilt = isFinite(o.tilt) ? o.tilt : 0;
    ctx.save();
    ctx.translate(x, py);
    ctx.rotate(tilt);
    A.roundRect(ctx, -beam, -W * 0.017, beam * 2, W * 0.034, W * 0.017);
    var bgd = ctx.createLinearGradient(0, -W * 0.02, 0, W * 0.02);
    bgd.addColorStop(0, '#ffe08a');
    bgd.addColorStop(0.55, '#f0b93f');
    bgd.addColorStop(1, '#b8801a');
    ctx.fillStyle = bgd;
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,92,14,0.45)';
    ctx.lineWidth = Math.max(1, W * 0.005);
    ctx.stroke();
    /* 양 끝 고리 */
    [-beam, beam].forEach(function (bx) {
      ctx.beginPath();
      ctx.arc(bx, 0, W * 0.020, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd97a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,92,14,0.5)';
      ctx.lineWidth = Math.max(1, W * 0.005);
      ctx.stroke();
    });
    ctx.restore();

    /* 접시 두 개 */
    var panW = W * 0.30, panH = W * 0.060, chainLen = W * 0.115;
    var ends = [
      { bx: x - beam * Math.cos(tilt), by: py - beam * Math.sin(tilt), label: o.left, side: -1 },
      { bx: x + beam * Math.cos(tilt), by: py + beam * Math.sin(tilt), label: o.right, side: 1 }
    ];
    ends.forEach(function (e) {
      var panY = e.by + chainLen;
      var ph = panH * 1.9;
      /* 사슬 */
      ctx.strokeStyle = 'rgba(150,103,26,0.45)';
      ctx.lineWidth = Math.max(1, W * 0.005);
      [-0.80, 0.80].forEach(function (k) {
        ctx.beginPath();
        ctx.moveTo(e.bx, e.by);
        ctx.lineTo(e.bx + panW * 0.5 * k, panY - ph * 0.2);
        ctx.stroke();
      });
      /* 접시(그릇) */
      ctx.save();
      A.softShadow(ctx, e.bx, panY + ph * 0.9, panW * 0.52, ph * 0.5, 0.20);
      ctx.beginPath();
      ctx.ellipse(e.bx, panY, panW * 0.5, ph * 0.5, 0, 0, Math.PI * 2);
      var pg = ctx.createLinearGradient(0, panY - ph * 0.5, 0, panY + ph * 0.5);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.55, '#fbf4e2');
      pg.addColorStop(1, '#e2d3b2');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, W * 0.006);
      ctx.strokeStyle = 'rgba(160,128,66,0.55)';
      ctx.stroke();
      /* 안쪽 그늘 테두리 */
      ctx.beginPath();
      ctx.ellipse(e.bx, panY - ph * 0.04, panW * 0.40, ph * 0.34, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120,96,44,0.22)';
      ctx.lineWidth = Math.max(1, W * 0.004);
      ctx.stroke();
      /* 접시 위 글자 */
      if (e.label !== undefined) {
        var fs = W * 0.115;
        var m = A.measure(ctx, e.label, fs);
        var fit2 = Math.min(1, (panW * 0.82) / Math.max(1, m.w));
        A.label(ctx, e.label, e.bx, panY, fs * fit2, '#3a2c12');
      }
      ctx.restore();
    });

    /* 충격 플래시 */
    if (isFinite(o.flash) && o.flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var fg = ctx.createRadialGradient(x, py + W * 0.10, 0, x, py + W * 0.10, W * 0.55);
      fg.addColorStop(0, 'rgba(255,240,180,' + (0.5 * o.flash) + ')');
      fg.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(x - W * 0.6, py - W * 0.3, W * 1.2, W * 0.8);
      ctx.restore();
    }
    ctx.restore();
  };

  /* 배경 매핑 — 그리기 전에도 좌표를 계산할 수 있게 순수 함수로 분리 */
  var mapCache = { key: '', map: null };
  A.mapFor = function (w, h, useTall) {
    if (!isFinite(w) || w <= 0) w = 360;
    if (!isFinite(h) || h <= 0) h = 640;
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    var iw = (ok && im.naturalWidth > 0) ? im.naturalWidth : 1680;
    var ih = (ok && im.naturalHeight > 0) ? im.naturalHeight : 945;
    /* 매 프레임 같은 매핑 객체를 새로 만들지 않는다 — 이미지가 늦게 로드되면 키가 바뀐다 */
    var key = w + '|' + h + '|' + (useTall ? 1 : 0) + '|' + iw + '|' + ih;
    if (mapCache.key === key && mapCache.map) return mapCache.map;
    var s = Math.max(w / iw, h / ih);
    var dw = iw * s, dh = ih * s;
    var dx = (w - dw) / 2;
    var focus = useTall ? 0.47 : 0.5;
    var dy = h * focus - dh * 0.5;
    dy = Math.min(0, Math.max(h - dh, dy));
    dx = Math.min(0, Math.max(w - dw, dx));
    mapCache = { key: key, map: { s: s, dx: dx, dy: dy, iw: iw, ih: ih } };
    return mapCache.map;
  };

  /* --------------------------------------------------------------- 배경 그리기 */
  var bgGradCache = { h: -1, vg: null, sky: null, wood: null };
  var fbMapCache = { key: '', map: null };
  A.drawBg = function (ctx, w, h, useTall, opts) {
    if (!isFinite(w) || w <= 0 || !isFinite(h) || h <= 0) return;
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    A.tallMode = useTall;
    if (bgGradCache.h !== h) {
      var vg0 = ctx.createLinearGradient(0, 0, 0, h);
      vg0.addColorStop(0, 'rgba(255,255,255,0.06)');
      vg0.addColorStop(0.7, 'rgba(255,255,255,0)');
      vg0.addColorStop(1, 'rgba(60,40,20,0.10)');
      var sky0 = ctx.createLinearGradient(0, 0, 0, h);
      sky0.addColorStop(0, '#fff3d6');
      sky0.addColorStop(0.55, '#ffe6c2');
      sky0.addColorStop(1, '#f7cfa4');
      var wood0 = ctx.createLinearGradient(0, h * 0.55, 0, h * 0.78);
      wood0.addColorStop(0, '#f6cd93');
      wood0.addColorStop(1, '#e0ab68');
      bgGradCache = { h: h, vg: vg0, sky: sky0, wood: wood0 };
    }
    if (ok) {
      var m = A.mapFor(w, h, useTall);
      A.map = m;
      var dw = m.iw * m.s, dh = m.ih * m.s;
      ctx.drawImage(im, m.dx, m.dy, dw, dh);
      ctx.fillStyle = bgGradCache.vg;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ctx.fillStyle = bgGradCache.sky;
    ctx.fillRect(0, 0, w, h);
    var fbKey = w + '|' + h;
    if (fbMapCache.key !== fbKey) fbMapCache = { key: fbKey, map: { s: 1, dx: 0, dy: 0, iw: w, ih: h } };
    A.map = fbMapCache.map;
    ctx.fillStyle = bgGradCache.wood;
    ctx.fillRect(0, h * 0.55, w, h * 0.24);
  };

  /* --------------------------------------------------------------- 타이틀 미리보기 */
  A.drawTitle = function (ctx, w, h, t) {
    if (!isFinite(w) || w <= 0 || !isFinite(h) || h <= 0) return;
    if (!isFinite(t)) t = 0;
    var keepMap = A.map, keepTall = A.tallMode;
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.02;
    A.drawBg(ctx, w, h, useTall);

    var c = { x: w * 0.5, y: h * 0.855 };
    var cy = h * 0.70;

    /* 벨트 위를 흐르는 항 칩 */
    var labels = ['3a', 'x', '−a', '8', '2x'];
    var r = Math.min(w, h) * 0.082;
    for (var i = 0; i < labels.length; i++) {
      var bx = ((i * 0.26 + t * 0.07) % 1.16 - 0.08) * w;
      var bob = Math.sin(t * 2 + i) * r * 0.06;
      A.softShadow(ctx, bx, c.y + r * 0.86, r * 0.82, r * 0.22, 0.22);
      A.chip(ctx, {
        x: bx, y: c.y + bob, w: r * 2.15, h: r * 1.5,
        label: labels[i], size: r * 0.82,
        glow: i === 2 ? 1.25 : 0
      });
    }

    /* 접시 */
    ctx.save();
    A.softShadow(ctx, w * 0.46, cy + r * 0.5, w * 0.24, r * 0.34, 0.16);
    ctx.beginPath();
    ctx.ellipse(w * 0.46, cy, w * 0.23, r * 0.56, 0, 0, Math.PI * 2);
    var pg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(1, '#ecdcbd');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,60,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    /* 접시 위의 항 두 개 */
    A.chip(ctx, { x: w * 0.39, y: cy - r * 0.18, w: r * 1.5, h: r * 1.0, label: 'x', size: r * 0.58 });
    A.chip(ctx, { x: w * 0.53, y: cy - r * 0.18, w: r * 1.5, h: r * 1.0, label: '8', size: r * 0.58 });
    ctx.restore();

    /* 셰프 */
    if (A.spr.chef.ok) {
      var ch = (h > w * 1.05 ? h * 0.30 : h * 0.46);
      var cw = ch * A.spr.chef.w / A.spr.chef.h;
      var px2 = w * 0.76, py2 = h * 0.845;
      var bob2 = Math.sin(t * 2.2) * ch * 0.012;
      A.softShadow(ctx, px2, py2, cw * 0.30, ch * 0.04, 0.24);
      ctx.drawImage(A.spr.chef.im, px2 - cw / 2, py2 - ch + bob2, cw, ch);
    }

    /* 오븐 불빛 */
    A.ovenGlow(ctx, w * 0.09, h * 0.42, Math.min(w, h) * 0.22, 0.9, t);

    /* 반짝이 */
    ctx.save();
    for (var s = 0; s < 6; s++) {
      var ph = t * 1.4 + s * 1.7;
      var ax = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(ph)));
      var ay = h * (0.2 + 0.42 * (0.5 + 0.5 * Math.sin(ph * 0.7 + 1)));
      ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(ph * 2.1));
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(ax, ay, Math.min(w, h) * 0.007, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    A.map = keepMap; A.tallMode = keepTall;
  };

  global.Art3 = A;
})(window);
