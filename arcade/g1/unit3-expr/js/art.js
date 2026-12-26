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

  /* --------------------------------------------------------------- 배경
     지금 화면 방향에 맞는 배경을 먼저 받고, 회전·리사이즈·화면 전환으로 반대
     방향이 필요해질 때 그때 받는다(둘을 처음부터 한꺼번에 받지 않게). */
  A.bg = { wide: null, tall: null, okW: false, okT: false };
  function bgWhich(w, h) { return (w / h) < 1.05 ? 'tall' : 'wide'; }
  function loadBg(which) {
    if (A.bg[which]) return A.bg[which];
    var im = img(BASE + (which === 'tall' ? 'bg-tall.jpg' : 'bg-wide.jpg'));
    im.onload = function () { if (which === 'tall') A.bg.okT = true; else A.bg.okW = true; };
    im.onerror = function () { if (which === 'tall') A.bg.failT = true; else A.bg.failW = true; };
    A.bg[which] = im;
    return im;
  }
  loadBg(bgWhich(global.innerWidth || 1, global.innerHeight || 1));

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
    wide: { counter: 0.606, belt: 0.836, oven: [0.072, 0.375], chef: [0.79, 0.663], boss: [0.175, 0.375] },
    /* 모바일 세로 풀화면 — 캔버스 비율이 화면마다 달라도(0.68~1.1)
       캔버스 좌표계(0~1)에 고정한다: 배율·오븐·셰프·벨트·보스가
       어떤 비율에서도 같은 자리에 상대적으로 앉는다 */
    fill: { counter: 0.585, belt: 0.80, oven: [0.075, 0.27], chef: [0.88, 0.56], boss: [0.245, 0.37] }
  };
  A.tallMode = false;
  A.fillMode = false;
  A.map = { s: 1, dx: 0, dy: 0, iw: 1, ih: 1 };

  A.anchor = function () { return A.fillMode ? A.ANCH.fill : (A.tallMode ? A.ANCH.tall : A.ANCH.wide); };
  A.iu = function (u, v) { return { x: A.map.dx + u * A.map.iw * A.map.s, y: A.map.dy + v * A.map.ih * A.map.s }; };
  /* fill 모드의 좌표계 — u·v가 캔버스 비율(0~1) 그대로 */
  A.mapFill = function (w, h) {
    var key = 'fill|' + w + '|' + h;
    if (!mapFillCache.key || mapFillCache.key !== key) mapFillCache = { key: key, map: { s: 1, dx: 0, dy: 0, iw: w, ih: h } };
    return mapFillCache.map;
  };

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

  /* 그라데이션 재사용 — 벨트·공방처럼 크기·팔레트가 고정된 그라데이션을
     매 프레임 새로 만들지 않는다(모바일 GPU 비용 절감). 키에 ctx id를 포함해
     타이틀 캔버스와 본편 캔버스가 섞이지 않게 한다. */
  var gradCache = {}, gradCacheN = 0, gradCtxId = 0;
  function gradKey(ctx, k) { if (!ctx.__gid) ctx.__gid = ++gradCtxId; return ctx.__gid + '|' + k; }
  A.cachedGrad = function (ctx, k, make) {
    var key = gradKey(ctx, k), g = gradCache[key];
    if (!g) { if (gradCacheN > 240) { gradCache = {}; gradCacheN = 0; } g = make(); gradCache[key] = g; gradCacheN++; }
    return g;
  };

  function hexRgba(hex, a) {
    var c = String(hex).replace('#', '');
    var r = parseInt(c.substr(0, 2), 16) || 0, g = parseInt(c.substr(2, 2), 16) || 0, b = parseInt(c.substr(4, 2), 16) || 0;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  /* 칩 글로우 — 예전에는 칩마다 shadowBlur 패스를 한 번 더 그렸다(벨트 칩 4개면
     프레임마다 큰 블러 4번). 색별로 캐시한 방사형 그라데이션 후광으로 대체한다. */
  var glowGradCache = {};
  function glowGrad(ctx, color) {
    var g = glowGradCache[color];
    if (!g) {
      g = ctx.createRadialGradient(0, 0, 0.42, 0, 0, 1);
      g.addColorStop(0, hexRgba(color, 0.85));
      g.addColorStop(0.62, hexRgba(color, 0.42));
      g.addColorStop(1, hexRgba(color, 0));
      glowGradCache[color] = g;
    }
    return g;
  }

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
      var gr = Math.max(w, h) * (0.72 + 0.10 * Math.min(2, o.glow - 1));
      ctx.globalAlpha = (o.alpha === undefined ? 1 : o.alpha) * Math.min(0.8, 0.30 + o.glow * 0.24);
      ctx.translate(o.x, o.y);
      ctx.scale(gr, gr * Math.max(0.72, h / Math.max(w, 1)));
      ctx.fillStyle = glowGrad(ctx, t.glow);
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    /* 아래 그림자 — 어두운 벨트 위에서도 칩이 떠 보이게 조금 진하게 */
    A.roundRect(ctx, x, y + 5, w, h, r);
    ctx.fillStyle = 'rgba(62,40,18,0.30)';
    ctx.fill();
    /* 바깥 흰 림 — 복잡한 배경 일러스트 위에서 칩 윤곽을 분리한다(영역 D) */
    A.roundRect(ctx, x - 1.2, y - 1.2, w + 2.4, h + 2.4, r + 1.2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.stroke();
    /* 몸통 — 같은 자리·크기·톤의 그라데이션은 재사용한다(벨트 칩은 y·h가 고정) */
    /* y(보빙 위치)를 키에서 빼고 0..h 로 만든 그라데이션을 y만큼 옮겨 칠한다 —
       타이틀처럼 칩이 위아래로 흔들리면 y가 매 프레임 달라져 캐시가 매번
       비워지던 것(초당 180개 생성)을 막는다. 경로는 이미 만들었으므로
       칠할 때의 translate는 그라데이션에만 적용된다. */
    var gkey = t.a + '|' + t.b + '|' + h.toFixed(2);
    var g = chipGradCache[gkey];
    if (!g) {
      g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, t.a);
      g.addColorStop(1, t.b);
      if (chipGradN > 96) { chipGradCache = {}; chipGradN = 0; }
      chipGradCache[gkey] = g; chipGradN++;
    }
    A.roundRect(ctx, x, y, w, h, r);
    ctx.save();
    ctx.translate(0, y);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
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
    var pulse = 0.85 + 0.15 * Math.sin((t || 0) * 3.4);
    ctx.globalAlpha = a * pulse;
    var g = A.cachedGrad(ctx, 'ovenGlow|' + r.toFixed(1), function () {
      var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g2.addColorStop(0, 'rgba(255,214,120,0.55)');
      g2.addColorStop(0.45, 'rgba(255,170,70,0.26)');
      g2.addColorStop(1, 'rgba(255,140,40,0)');
      return g2;
    });
    ctx.translate(x, y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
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
    var bg1 = A.cachedGrad(ctx, 'scaleBase|' + W.toFixed(1) + '|' + baseY.toFixed(1), function () {
      var g = ctx.createLinearGradient(0, baseY - W * 0.06, 0, baseY);
      g.addColorStop(0, '#f6c460');
      g.addColorStop(1, '#c8871f');
      return g;
    });
    ctx.fillStyle = bg1;
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,92,14,0.5)';
    ctx.lineWidth = Math.max(1, W * 0.006);
    ctx.stroke();

    /* 기둥 */
    var colW = W * 0.030;
    var cg = A.cachedGrad(ctx, 'scaleCol|' + x.toFixed(1) + '|' + colW.toFixed(2), function () {
      var g = ctx.createLinearGradient(x - colW, 0, x + colW, 0);
      g.addColorStop(0, '#c8871f');
      g.addColorStop(0.38, '#ffd97a');
      g.addColorStop(1, '#b07617');
      return g;
    });
    A.roundRect(ctx, x - colW, py, colW * 2, baseY - py, colW * 0.8);
    ctx.fillStyle = cg;
    ctx.fill();

    /* 회전축 + 빔 */
    var tilt = isFinite(o.tilt) ? o.tilt : 0;
    ctx.save();
    ctx.translate(x, py);
    ctx.rotate(tilt);
    A.roundRect(ctx, -beam, -W * 0.017, beam * 2, W * 0.034, W * 0.017);
    var bgd = A.cachedGrad(ctx, 'scaleBeam|' + W.toFixed(1), function () {
      var g = ctx.createLinearGradient(0, -W * 0.02, 0, W * 0.02);
      g.addColorStop(0, '#ffe08a');
      g.addColorStop(0.55, '#f0b93f');
      g.addColorStop(1, '#b8801a');
      return g;
    });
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
      /* 접시(그릇) — 접시 중심으로 좌표를 옮겨 그라데이션을 크기별로 재사용한다 */
      ctx.save();
      ctx.translate(e.bx, panY);
      A.softShadow(ctx, 0, ph * 0.9, panW * 0.52, ph * 0.5, 0.20);
      ctx.beginPath();
      ctx.ellipse(0, 0, panW * 0.5, ph * 0.5, 0, 0, Math.PI * 2);
      var pg = A.cachedGrad(ctx, 'scalePan|' + panW.toFixed(1) + '|' + ph.toFixed(1), function () {
        var g = ctx.createLinearGradient(0, -ph * 0.5, 0, ph * 0.5);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#fbf4e2');
        g.addColorStop(1, '#e2d3b2');
        return g;
      });
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, W * 0.006);
      ctx.strokeStyle = 'rgba(160,128,66,0.55)';
      ctx.stroke();
      /* 안쪽 그늘 테두리 */
      ctx.beginPath();
      ctx.ellipse(0, -ph * 0.04, panW * 0.40, ph * 0.34, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120,96,44,0.22)';
      ctx.lineWidth = Math.max(1, W * 0.004);
      ctx.stroke();
      /* 접시 위 글자 */
      if (e.label !== undefined) {
        var fs = W * 0.115;
        var m = A.measure(ctx, e.label, fs);
        var fit2 = Math.min(1, (panW * 0.82) / Math.max(1, m.w));
        A.label(ctx, e.label, 0, 0, fs * fit2, '#3a2c12');
      }
      ctx.restore();
    });

    /* 충격 플래시 */
    if (isFinite(o.flash) && o.flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var fg = A.cachedGrad(ctx, 'scaleFlash|' + W.toFixed(1), function () {
        var g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.55);
        g.addColorStop(0, 'rgba(255,240,180,0.5)');
        g.addColorStop(1, 'rgba(255,220,120,0)');
        return g;
      });
      ctx.globalAlpha = o.flash;
      ctx.translate(x, py + W * 0.10);
      ctx.fillStyle = fg;
      ctx.fillRect(-W * 0.6, -W * 0.4, W * 1.2, W * 0.8);
      ctx.restore();
    }
    ctx.restore();
  };

  /* 배경 매핑 — 그리기 전에도 좌표를 계산할 수 있게 순수 함수로 분리 */
  var mapCache = { key: '', map: null };
  var mapFillCache = { key: '', map: null };
  /* fill 모드 배경 — 이미지는 cover로 채우되 높이 방향 초점을 벨트선에
     맞춘다(이미지의 벨트 v를 캔버스 벨트 위치에). 캔버스가 짧은 폰에서도
     작업대·벨트 구간이 화면에 들어온다. */
  A.mapForFillBg = function (w, h) {
    if (!isFinite(w) || w <= 0) w = 360;
    if (!isFinite(h) || h <= 0) h = 640;
    var im = loadBg('tall');
    var ok = A.bg.okT;
    var iw = (ok && im.naturalWidth > 0) ? im.naturalWidth : 1080;
    var ih = (ok && im.naturalHeight > 0) ? im.naturalHeight : 1920;
    var key = 'fillbg|' + w + '|' + h + '|' + iw + '|' + ih;
    if (mapCache.key === key && mapCache.map) return mapCache.map;
    var s = Math.max(w / iw, h / ih);
    var dw = iw * s, dh = ih * s;
    var dx = (w - dw) / 2;
    dx = Math.min(0, Math.max(w - dw, dx));
    var dy = A.ANCH.fill.belt * h - A.ANCH.tall.belt * dh;
    dy = Math.min(0, Math.max(h - dh, dy));
    mapCache = { key: key, map: { s: s, dx: dx, dy: dy, iw: iw, ih: ih } };
    return mapCache.map;
  };
  A.mapFor = function (w, h, useTall) {
    if (!isFinite(w) || w <= 0) w = 360;
    if (!isFinite(h) || h <= 0) h = 640;
    var im = loadBg(useTall ? 'tall' : 'wide');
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

  /* ======================================================================
     영역 D(4회차) — 배경·공방 비주얼 재구축
     예전에는 배경 일러스트를 그대로 깔고 옅은 그라데이션만 얹어, 파스텔
     칩이 그림 속 선반·재료와 섞여 읽히기 어려웠고 벨트·작업대·오븐은
     그림에 묻혀 '어디가 플레이 면인지'가 흐렸다. 이제 배경 위에
       ① 스테이지별 무드 워시(아침→민트 낮→복숭아 오후→라벤더 황혼→
          보라 밤/보스) + 빛줄기 + 먼지 — 스테이지가 바뀌면 1.4초 블렌드
       ② 플레이 면 스크림(크림 베일) — 일러스트 대비를 낮춰 글자를 살린다
       ③ 절차적 공방 표면 — 어두운 고무 벨트(움직이는 슬랫·롤러·금속
          레일·파시아), 나무 작업대/매트(결·널 이음·황동 모서리),
          벽돌 오븐 아치(불꽃·불씨·김·돌 선반)
     을 얹는다. 전부 칩·셰프·저울보다 먼저 그려 플레이 요소를 가리지 않고,
     판정 좌표(beltY·benchY)는 건드리지 않는다 — 그리기만 실제 자리와
     맞춘다. 배경 이미지가 없을 때도 타일 벽·창·바닥 널의 폴백 공방을
     그려 같은 표면이 얹힌다.
     ====================================================================== */
  var MOODS = [
    /* ① 기호 생략 — 아침 크림/골드 */
    { wash: [255, 216, 145], washA: 0.13, accent: [224, 163, 0], belt: [78, 60, 48], beltHi: [104, 84, 66], wood: [222, 172, 108], woodDk: [168, 118, 64], light: [255, 234, 175], dim: 0 },
    /* ② 식의 값 — 민트 낮 */
    { wash: [165, 228, 205], washA: 0.13, accent: [23, 150, 132], belt: [52, 68, 66], beltHi: [76, 96, 92], wood: [206, 166, 112], woodDk: [152, 112, 66], light: [215, 248, 228], dim: 0.02 },
    /* ③ 동류항 — 복숭아 오후 */
    { wash: [255, 192, 168], washA: 0.14, accent: [220, 84, 118], belt: [80, 56, 58], beltHi: [108, 78, 80], wood: [226, 168, 106], woodDk: [172, 112, 62], light: [255, 226, 198], dim: 0.05 },
    /* ④ 등식의 성질 — 라벤더 황혼 */
    { wash: [192, 182, 242], washA: 0.15, accent: [122, 90, 205], belt: [60, 54, 82], beltHi: [86, 78, 112], wood: [202, 158, 110], woodDk: [146, 104, 68], light: [232, 224, 255], dim: 0.10 },
    /* ⑤ 일차방정식·보스 — 보라 밤 */
    { wash: [148, 118, 205], washA: 0.17, accent: [255, 197, 61], belt: [48, 40, 68], beltHi: [72, 60, 98], wood: [188, 146, 104], woodDk: [132, 94, 62], light: [220, 200, 255], dim: 0.20 }
  ];
  var MOOD_NEUTRAL = { wash: [255, 224, 170], washA: 0.11, accent: [224, 163, 0], belt: [74, 58, 48], beltHi: [100, 80, 64], wood: [218, 168, 106], woodDk: [164, 116, 64], light: [255, 238, 190], dim: 0.02 };
  var moodState = { idx: null, from: null, start: 0, cacheKey: '', cachePal: null };

  function lerp(a, b, k) { return a + (b - a) * k; }
  function lerpRgb(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
  }
  function shadeRgb(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }
  function palOf(m) {
    return { wash: m.wash.slice(), washA: m.washA, accent: m.accent.slice(), belt: m.belt.slice(),
      beltHi: m.beltHi.slice(), wood: m.wood.slice(), woodDk: m.woodDk.slice(), light: m.light.slice(), dim: m.dim };
  }
  function blendPal(a, b, k) {
    return { wash: lerpRgb(a.wash, b.wash, k), washA: lerp(a.washA, b.washA, k),
      accent: lerpRgb(a.accent, b.accent, k), belt: lerpRgb(a.belt, b.belt, k),
      beltHi: lerpRgb(a.beltHi, b.beltHi, k), wood: lerpRgb(a.wood, b.wood, k),
      woodDk: lerpRgb(a.woodDk, b.woodDk, k), light: lerpRgb(a.light, b.light, k), dim: lerp(a.dim, b.dim, k) };
  }
  /* 스테이지 무드 — 바뀔 때 이전 팔레트에서 1.4초에 걸쳐 넘어간다.
     RM이면 즉시 전환. 같은 (스테이지, 양자화한 진행도)면 캐시를 쓴다. */
  function moodFor(stage, rm) {
    var idx = (stage === undefined || stage === null || stage < 0) ? -1 : Math.min(MOODS.length - 1, stage | 0);
    var target = idx < 0 ? MOOD_NEUTRAL : MOODS[idx];
    var now = Date.now();
    if (moodState.idx === null) { moodState.idx = idx; moodState.from = palOf(target); moodState.start = now - 9999; }
    if (moodState.idx !== idx) {
      moodState.from = moodState.cachePal ? palOf(moodState.cachePal) : palOf(target);
      moodState.idx = idx; moodState.start = now; moodState.cacheKey = '';
    }
    var k = rm ? 1 : Math.min(1, Math.max(0, (now - moodState.start) / 1400));
    k = k * k * (3 - 2 * k); /* smoothstep */
    var key = idx + '|' + Math.round(k * 20);
    if (moodState.cacheKey === key && moodState.cachePal) return moodState.cachePal;
    var pal = k >= 1 ? palOf(target) : blendPal(moodState.from, target, k);
    moodState.cacheKey = key; moodState.cachePal = pal;
    return pal;
  }
  A.moodFor = moodFor; /* 검수·재사용용 */

  /* 결정적 의사난수 — 프레임마다 Math.random을 쓰면 질감이 떨린다 */
  function hash1(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function clampN(v, a, b) { return v !== v ? a : (v < a ? a : (v > b ? b : v)); }

  /* ---- 작업대: 나무 상판 + 앞면(결·널 이음·황동 모서리·받침) ---- */
  function drawCounter(ctx, w, h, topY, chipH, pal, alpha) {
    var depth = clampN(h * 0.030, 10, 24);          /* 상판 윗면이 보이는 깊이 */
    var thick = clampN(chipH * 0.40, 16, 32);       /* 앞면 두께 */
    if (topY > h - 8) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    /* 아래 그림자 */
    var sh = A.cachedGrad(ctx, 'ctrSh|' + (topY + depth + thick).toFixed(1), function () {
      var g = ctx.createLinearGradient(0, topY + depth + thick, 0, topY + depth + thick + 26);
      g.addColorStop(0, 'rgba(70,45,20,0.28)'); g.addColorStop(1, 'rgba(70,45,20,0)');
      return g;
    });
    ctx.fillStyle = sh;
    ctx.fillRect(0, topY + depth + thick, w, 26);
    /* 상판 윗면 */
    var tg = A.cachedGrad(ctx, 'ctrTop|' + w.toFixed(1) + '|' + topY.toFixed(1) + '|' + depth.toFixed(1) + '|' + pal.wood, function () {
      var g = ctx.createLinearGradient(0, topY, 0, topY + depth);
      g.addColorStop(0, rgba(shadeRgb(pal.wood, 1.10), 1));
      g.addColorStop(1, rgba(pal.wood, 1));
      return g;
    });
    ctx.fillStyle = tg;
    ctx.fillRect(-4, topY, w + 8, depth);
    /* 앞면 */
    var fg = A.cachedGrad(ctx, 'ctrFront|' + topY.toFixed(1) + '|' + depth.toFixed(1) + '|' + thick.toFixed(1) + '|' + pal.wood + '|' + pal.woodDk, function () {
      var g = ctx.createLinearGradient(0, topY + depth, 0, topY + depth + thick);
      g.addColorStop(0, rgba(shadeRgb(pal.wood, 0.92), 1));
      g.addColorStop(1, rgba(pal.woodDk, 1));
      return g;
    });
    ctx.fillStyle = fg;
    ctx.fillRect(-4, topY + depth, w + 8, thick);
    /* 나무 결 — 윗면·앞면에 물결선, 널 이음은 세로선 */
    ctx.save();
    ctx.beginPath(); ctx.rect(-4, topY, w + 8, depth + thick); ctx.clip();
    ctx.lineWidth = 1.3;
    for (var gl = 0; gl < 5; gl++) {
      var gy = topY + (depth + thick) * (0.14 + gl * 0.19);
      ctx.strokeStyle = 'rgba(120,78,36,' + (0.10 + 0.05 * hash1(gl * 3 + 1)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(-4, gy);
      for (var gx = 0; gx <= w; gx += Math.max(40, w / 8)) {
        ctx.lineTo(gx, gy + Math.sin(gx * 0.012 + gl * 2.1) * 2.2);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(105,68,32,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var px = 46; px < w; px += 92) { ctx.moveTo(px, topY + 2); ctx.lineTo(px, topY + depth + thick - 2); }
    ctx.stroke();
    /* 옹이 */
    for (var kn = 0; kn < 4; kn++) {
      var kx = w * (0.14 + kn * 0.24) + hash1(kn * 7) * 30;
      var ky = topY + depth + thick * (0.35 + hash1(kn * 11) * 0.4);
      ctx.beginPath(); ctx.ellipse(kx, ky, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(105,68,32,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(kx, ky, 2, 1.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(105,68,32,0.35)'; ctx.fill();
    }
    ctx.restore();
    /* 앞 모서리 하이라이트 + 스테이지 액센트 띠 */
    ctx.fillStyle = 'rgba(255,246,220,0.65)';
    ctx.fillRect(-4, topY + depth - 1.5, w + 8, 2);
    ctx.fillStyle = rgba(pal.accent, 0.55);
    ctx.fillRect(-4, topY + depth + thick - 3.5, w + 8, 3.5);
    /* 황동 모서리쇠 + 받침 브래킷 */
    ctx.fillStyle = 'rgba(196,141,0,0.85)';
    [10, w - 26].forEach(function (bx) {
      ctx.fillRect(bx, topY + depth + 3, 16, 4);
      ctx.fillRect(bx + (bx < w / 2 ? 0 : 12), topY + depth + 3, 4, thick - 8);
    });
    ctx.fillStyle = 'rgba(90,60,30,0.55)';
    for (var brx = w * 0.18; brx < w; brx += w * 0.32) {
      ctx.beginPath();
      ctx.moveTo(brx, topY + depth + thick);
      ctx.lineTo(brx + 14, topY + depth + thick);
      ctx.lineTo(brx, topY + depth + thick + 13);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* ---- merge 작업 매트: 쟁반 아래 깔리는 나무 보드(스티치·나사) ---- */
  function drawBenchMat(ctx, w, h, benchY, chipH, tall, pal) {
    var mw = w * 0.96, mh = chipH * (tall ? 2.15 : 1.62);
    var mx = (w - mw) / 2, my = clampN(benchY - mh / 2, 4, Math.max(4, h - mh - 4));
    ctx.save();
    A.softShadow(ctx, w / 2, my + mh + 4, mw * 0.48, 12, 0.26);
    A.roundRect(ctx, mx, my, mw, mh, 18);
    var g = A.cachedGrad(ctx, 'benchMat|' + my.toFixed(1) + '|' + mh.toFixed(1) + '|' + pal.wood + '|' + pal.woodDk, function () {
      var g2 = ctx.createLinearGradient(0, my, 0, my + mh);
      g2.addColorStop(0, rgba(shadeRgb(pal.wood, 1.08), 0.96));
      g2.addColorStop(1, rgba(pal.woodDk, 0.96));
      return g2;
    });
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,80,38,0.55)'; ctx.stroke();
    /* 안쪽 스티치 */
    ctx.save();
    A.roundRect(ctx, mx + 8, my + 8, mw - 16, mh - 16, 13);
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(255,240,205,0.55)'; ctx.stroke();
    ctx.restore();
    /* 결 + 널 이음 */
    ctx.save();
    A.roundRect(ctx, mx + 3, my + 3, mw - 6, mh - 6, 15); ctx.clip();
    ctx.lineWidth = 1.3;
    for (var gl = 1; gl < 5; gl++) {
      var gy = my + mh * gl / 5;
      ctx.strokeStyle = 'rgba(120,78,36,0.13)';
      ctx.beginPath(); ctx.moveTo(mx, gy);
      ctx.bezierCurveTo(mx + mw * 0.3, gy - 3, mx + mw * 0.7, gy + 3, mx + mw, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(105,68,32,0.22)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var px = mx + 70; px < mx + mw - 20; px += 92) { ctx.moveTo(px, my + 4); ctx.lineTo(px, my + mh - 4); }
    ctx.stroke();
    ctx.restore();
    /* 모서리 나사 */
    [[mx + 16, my + 16], [mx + mw - 16, my + 16], [mx + 16, my + mh - 16], [mx + mw - 16, my + mh - 16]].forEach(function (p, i) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#c9a24d'; ctx.fill();
      ctx.strokeStyle = 'rgba(120,84,20,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath();
      var a = hash1(i * 5 + 2) * Math.PI;
      ctx.moveTo(p[0] - Math.cos(a) * 3, p[1] - Math.sin(a) * 3);
      ctx.lineTo(p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3);
      ctx.stroke();
    });
    ctx.restore();
  }

  /* ---- 오븐: 벽돌 아치 + 어두운 입구 + 불꽃·불씨·김 + 돌 선반 ---- */
  function archPath(ctx, cx, baseY, ow, oh) {
    var r = ow / 2, topY = baseY - oh;
    ctx.beginPath();
    ctx.moveTo(cx - r, baseY);
    ctx.lineTo(cx - r, topY + r);
    ctx.arc(cx, topY + r, r, Math.PI, 0);
    ctx.lineTo(cx + r, baseY);
    ctx.closePath();
  }
  function drawOven(ctx, w, h, ov, pal, t, hot, rm, boss) {
    var ow = clampN(Math.min(w, h) * 0.30, 76, 154);
    var oh = ow * 0.94;
    var cx = clampN(ov.x, ow * 0.46, Math.max(ow * 0.46, w - ow * 0.46));
    var baseY = clampN(ov.y + oh * 0.42, oh + 6, h - 6);
    var heat = boss ? 0.16 : clampN(hot === undefined ? 0.55 : hot, 0.12, 1.45);
    ctx.save();
    A.softShadow(ctx, cx, baseY + 6, ow * 0.54, 10, 0.28);
    /* 벽돌 몸통 */
    archPath(ctx, cx, baseY, ow, oh);
    var bg = A.cachedGrad(ctx, 'ovenBg|' + ow.toFixed(1) + '|' + baseY.toFixed(1) + '|' + (boss ? 'b' : 'n'), function () {
      var g = ctx.createLinearGradient(0, baseY - oh, 0, baseY);
      g.addColorStop(0, boss ? '#8d7a86' : '#c79a78');
      g.addColorStop(1, boss ? '#6d5a68' : '#a87a58');
      return g;
    });
    ctx.fillStyle = bg; ctx.fill();
    ctx.save();
    archPath(ctx, cx, baseY, ow, oh); ctx.clip();
    /* 벽돌 줄 — 가로줄 + 엇갈린 세로줄 */
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(110,72,44,0.35)';
    var rowH = Math.max(11, oh / 7);
    ctx.beginPath();
    for (var ry = baseY - rowH, row = 0; ry > baseY - oh; ry -= rowH, row++) {
      ctx.moveTo(cx - ow / 2, ry); ctx.lineTo(cx + ow / 2, ry);
      var off = (row % 2) * ow * 0.11;
      for (var bx = cx - ow / 2 + off; bx < cx + ow / 2; bx += ow * 0.22) {
        ctx.moveTo(bx, ry); ctx.lineTo(bx, ry + rowH);
      }
    }
    ctx.stroke();
    /* 벽돌 색 얼룩 */
    for (var sp = 0; sp < 14; sp++) {
      ctx.fillStyle = 'rgba(' + (sp % 2 ? '255,230,200' : '120,76,44') + ',0.10)';
      ctx.fillRect(cx - ow / 2 + hash1(sp * 3) * ow, baseY - oh + hash1(sp * 7) * oh, ow * 0.16, rowH * 0.8);
    }
    ctx.restore();
    archPath(ctx, cx, baseY, ow, oh);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(105,68,40,0.55)'; ctx.stroke();
    /* 입구 — 어두운 안쪽 + 열 그라데이션 */
    var iw = ow * 0.66, ih = oh * 0.72, iBase = baseY - oh * 0.06;
    archPath(ctx, cx, iBase, iw, ih);
    var hq = Math.round(Math.min(1, heat) * 20) / 20;
    var ig = A.cachedGrad(ctx, 'ovenMouth|' + cx.toFixed(1) + '|' + iBase.toFixed(1) + '|' + iw.toFixed(1) + '|' + (boss ? 'b' : 'n') + '|' + hq, function () {
      var g = ctx.createRadialGradient(cx, iBase - ih * 0.18, 2, cx, iBase - ih * 0.30, iw * 0.75);
      g.addColorStop(0, boss ? 'rgba(70,44,84,1)' : 'rgba(255,166,66,' + (0.55 + 0.35 * hq).toFixed(3) + ')');
      g.addColorStop(0.45, boss ? 'rgba(46,30,58,1)' : 'rgba(146,72,30,0.96)');
      g.addColorStop(1, 'rgba(43,26,18,0.98)');
      return g;
    });
    ctx.fillStyle = ig; ctx.fill();
    /* 불꽃 세 혀 — 서빙 직후(hot↑) 크게, RM이면 정지 */
    var flameBase = iBase - 3;
    for (var fi = 0; fi < 3; fi++) {
      var fx = cx + (fi - 1) * iw * 0.20;
      var sway = rm ? 0 : Math.sin(t * 7.3 + fi * 2.1) * iw * 0.035;
      var fh = ih * (0.30 + 0.16 * Math.min(1.2, heat)) * (fi === 1 ? 1.18 : 0.86)
        * (rm ? 1 : 0.92 + 0.10 * Math.sin(t * 9.1 + fi * 1.7));
      var fw = iw * 0.15;
      ctx.beginPath();
      ctx.moveTo(fx - fw, flameBase);
      ctx.bezierCurveTo(fx - fw * 0.9, flameBase - fh * 0.45, fx - fw * 0.25 + sway, flameBase - fh * 0.72, fx + sway, flameBase - fh);
      ctx.bezierCurveTo(fx + fw * 0.25 + sway, flameBase - fh * 0.72, fx + fw * 0.9, flameBase - fh * 0.45, fx + fw, flameBase);
      ctx.closePath();
      ctx.fillStyle = boss ? 'rgba(170,120,220,0.55)' : 'rgba(255,138,42,' + (0.55 + 0.30 * Math.min(1, heat)).toFixed(3) + ')';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.48, flameBase);
      ctx.bezierCurveTo(fx - fw * 0.4, flameBase - fh * 0.30, fx + sway * 0.7, flameBase - fh * 0.52, fx + sway * 0.8, flameBase - fh * 0.62);
      ctx.bezierCurveTo(fx + fw * 0.4, flameBase - fh * 0.30, fx + fw * 0.48, flameBase - fh * 0.12, fx + fw * 0.48, flameBase);
      ctx.closePath();
      ctx.fillStyle = boss ? 'rgba(220,190,255,0.6)' : 'rgba(255,220,120,0.85)';
      ctx.fill();
    }
    /* 장작 */
    ctx.save();
    ctx.translate(cx, flameBase - 2); ctx.rotate(-0.10);
    A.roundRect(ctx, -iw * 0.30, -4, iw * 0.60, 7, 3.5);
    ctx.fillStyle = '#5d3d22'; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(cx, flameBase - 6); ctx.rotate(0.13);
    A.roundRect(ctx, -iw * 0.26, -3.5, iw * 0.52, 6, 3);
    ctx.fillStyle = '#6f4a2a'; ctx.fill();
    ctx.restore();
    /* 철 테두리 + 리벳 */
    archPath(ctx, cx, iBase, iw + 5, ih + 5);
    ctx.lineWidth = 3.2; ctx.strokeStyle = boss ? 'rgba(80,62,96,0.9)' : 'rgba(96,66,44,0.9)'; ctx.stroke();
    for (var rv = 0; rv < 7; rv++) {
      var ra = Math.PI + (rv / 6) * Math.PI;
      var rx2 = cx + Math.cos(ra) * (iw / 2 + 2.5);
      var ry2 = (iBase - ih + iw / 2) + Math.sin(ra) * (iw / 2 + 2.5);
      ctx.beginPath(); ctx.arc(rx2, ry2, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,226,170,0.9)'; ctx.fill();
    }
    /* 불씨 — 입구 안에서 떠오른다 */
    if (!rm) {
      for (var em = 0; em < 8; em++) {
        var ek = (t * (0.16 + hash1(em * 13) * 0.14) + hash1(em * 17)) % 1;
        var ex = cx + (hash1(em * 19) - 0.5) * iw * 0.55 + Math.sin(t * 3 + em) * 3;
        var ey = flameBase - ek * ih * 0.62;
        ctx.globalAlpha = (1 - ek) * 0.75 * Math.min(1, heat + 0.25);
        ctx.fillStyle = boss ? '#c9a7ff' : '#ffd166';
        ctx.beginPath(); ctx.arc(ex, ey, 1.6 + hash1(em * 23) * 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    /* 돌 선반(헤스) */
    ctx.beginPath();
    ctx.moveTo(cx - ow * 0.56, baseY + 8);
    ctx.lineTo(cx + ow * 0.56, baseY + 8);
    ctx.lineTo(cx + ow * 0.48, baseY - 2);
    ctx.lineTo(cx - ow * 0.48, baseY - 2);
    ctx.closePath();
    var hg = A.cachedGrad(ctx, 'ovenLedge|' + baseY.toFixed(1), function () {
      var g = ctx.createLinearGradient(0, baseY - 2, 0, baseY + 8);
      g.addColorStop(0, '#d8c8b2'); g.addColorStop(1, '#b3a086');
      return g;
    });
    ctx.fillStyle = hg; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(120,100,74,0.5)'; ctx.stroke();
    /* 김 — 굴뚝 쪽에서 옅게 (보스전엔 없음) */
    if (!boss) {
      for (var st2 = 0; st2 < 3; st2++) {
        var sk = rm ? 0.35 + st2 * 0.25 : ((t * 0.14 + st2 / 3) % 1);
        var sx2 = cx + ow * 0.18 + Math.sin((rm ? st2 : t * 1.6 + st2 * 2)) * 5;
        var sy2 = baseY - oh - 6 - sk * oh * 0.42;
        ctx.globalAlpha = (1 - sk) * 0.16;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(sx2, sy2, ow * (0.10 + sk * 0.10), ow * (0.055 + sk * 0.05), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /* ---- 벨트: 고무 슬랫(흐름) + 금속 레일 + 파시아 + 양끝 롤러 ---- */
  function drawBeltSurface(ctx, w, h, beltY, chipH, pal, t, kind, rm, lanes, laneGap, fever) {
    var extra = (lanes === 2 && laneGap) ? laneGap * 2 : 0;
    var bandH = chipH * 1.30 + extra;
    var top = beltY - bandH / 2, bot = beltY + bandH / 2;
    var moving = !rm && (kind === 'pick' || kind === 'title');
    var speed = kind === 'title' ? 52 : 118; /* 칩이 왼쪽으로 가므로 슬랫도 왼쪽으로 */
    var off = moving ? (t * speed) % 46 : 0;
    ctx.save();
    /* 아래 그림자 + 몸통 */
    var gbase = w + '|' + top.toFixed(1) + '|' + bot.toFixed(1) + '|' + (pal.belt || '');
    var sh = A.cachedGrad(ctx, 'bsh|' + gbase, function () {
      var g = ctx.createLinearGradient(0, bot + 10, 0, bot + 40);
      g.addColorStop(0, 'rgba(58,38,20,0.30)'); g.addColorStop(1, 'rgba(58,38,20,0)');
      return g;
    });
    ctx.fillStyle = sh; ctx.fillRect(0, bot + 10, w, 30);
    var bg = A.cachedGrad(ctx, 'bbg|' + gbase, function () {
      var g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, rgba(pal.beltHi, 1));
      g.addColorStop(0.42, rgba(pal.belt, 1));
      g.addColorStop(1, rgba(shadeRgb(pal.belt, 0.72), 1));
      return g;
    });
    ctx.fillStyle = bg; ctx.fillRect(-4, top, w + 8, bandH);
    /* 슬랫 — 세계 좌표 인덱스로 음영을 고정해 떨림 없이 흐른다 */
    ctx.save();
    ctx.beginPath(); ctx.rect(0, top + 4, w, bandH - 8); ctx.clip();
    var spacing = 46;
    var i0 = Math.floor((off - spacing) / spacing);
    ctx.beginPath(); /* 셰브런은 한 패스로 모아 긋는다 */
    for (var x = -off - spacing, i = i0; x < w + spacing; x += spacing, i++) {
      var even = ((i % 2) + 2) % 2 === 0;
      A.roundRect(ctx, x + 3, top + 6, spacing - 7, bandH - 12, 7);
      ctx.fillStyle = even ? 'rgba(255,244,220,0.07)' : 'rgba(0,0,0,0.13)';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(x + 5, top + 7, spacing - 11, 2);
      /* 방향 셰브런 ‹ — 흐름 방향을 몸으로 읽는다 */
      var ccx = x + spacing / 2, ccy = beltY;
      ctx.moveTo(ccx + 4, ccy - 6); ctx.lineTo(ccx - 3, ccy); ctx.lineTo(ccx + 4, ccy + 6);
    }
    ctx.strokeStyle = 'rgba(255,240,210,0.13)';
    ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.stroke();
    /* 마모 얼룩 */
    for (var sp = 0; sp < 22; sp++) {
      var sx3 = hash1(sp * 29) * w, sy3 = top + 8 + hash1(sp * 31) * (bandH - 16);
      ctx.fillStyle = 'rgba(255,238,205,' + (0.03 + hash1(sp * 37) * 0.05).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(sx3, sy3, 7 + hash1(sp * 41) * 13, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    /* 입구·출구 터널 그늘 — 칩이 어둠에서 나오고 어둠으로 간다 */
    [[0, 1], [w, -1]].forEach(function (e) {
      var eg = A.cachedGrad(ctx, 'beg|' + w + '|' + e[0], function () {
        var g = ctx.createLinearGradient(e[0], 0, e[0] + e[1] * 42, 0);
        g.addColorStop(0, 'rgba(24,16,12,0.34)'); g.addColorStop(1, 'rgba(24,16,12,0)');
        return g;
      });
      ctx.fillStyle = eg;
      ctx.fillRect(Math.min(e[0], e[0] + e[1] * 42), top, 42, bandH);
    });
    /* 금속 레일(위·아래) + 나사 */
    [top - 3.5, bot - 3.5].forEach(function (ry) {
      var rg = A.cachedGrad(ctx, 'brg|' + ry.toFixed(1), function () {
        var g = ctx.createLinearGradient(0, ry, 0, ry + 7);
        g.addColorStop(0, '#f2e7d2'); g.addColorStop(0.45, '#c9b18a'); g.addColorStop(1, '#96794e');
        return g;
      });
      ctx.fillStyle = rg; ctx.fillRect(-4, ry, w + 8, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-4, ry, w + 8, 1.4);
      ctx.fillStyle = 'rgba(90,66,36,0.75)';
      ctx.beginPath();
      for (var sx4 = 26; sx4 < w; sx4 += 88) { ctx.moveTo(sx4 + 2.1, ry + 3.5); ctx.arc(sx4, ry + 3.5, 2.1, 0, Math.PI * 2); }
      ctx.fill();
    });
    /* 파시아 — 브러시드 메탈 + 액센트 띠 + 흐르는 방향 화살표 */
    var fH = clampN(chipH * 0.30, 12, 21), fY = bot + 3.5;
    if (fY + fH < h + fH) {
      var fkey = 'bfg|' + fY.toFixed(1) + '|' + fH.toFixed(1) + '|' + (pal.belt || '');
      var fg2 = A.cachedGrad(ctx, fkey, function () {
        var g = ctx.createLinearGradient(0, fY, 0, fY + fH);
        g.addColorStop(0, rgba(shadeRgb(pal.belt, 0.86), 1));
        g.addColorStop(1, rgba(shadeRgb(pal.belt, 0.58), 1));
        return g;
      });
      ctx.fillStyle = fg2; ctx.fillRect(-4, fY, w + 8, fH);
      for (var bl = 0; bl < 3; bl++) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(-4, fY + 2 + bl * (fH / 3), w + 8, 1);
      }
      ctx.fillStyle = rgba(pal.accent, fever ? 0.95 : 0.65);
      ctx.fillRect(-4, fY, w + 8, fever ? 4 : 3);
      ctx.strokeStyle = rgba(pal.accent, fever ? 0.85 : 0.42);
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      var aOff = moving ? (t * speed * 0.7) % 64 : 0;
      ctx.beginPath();
      for (var ax = -aOff; ax < w + 64; ax += 64) {
        var ay = fY + fH * 0.62;
        ctx.moveTo(ax + 5, ay - 3.4); ctx.lineTo(ax - 2, ay); ctx.lineTo(ax + 5, ay + 3.4);
      }
      ctx.stroke();
    }
    /* 양끝 롤러 — 슬랫과 같은 속도로 돈다 */
    [15, w - 15].forEach(function (rx3, ri) {
      var rr = Math.min(bandH * 0.36, 30);
      var ang = moving ? -(t * speed) / Math.max(rr, 1) : ri * 0.7;
      ctx.save();
      ctx.translate(rx3, beltY);
      var rg2 = A.cachedGrad(ctx, 'broll|' + rr.toFixed(1), function () {
        var g = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, 2, 0, 0, rr);
        g.addColorStop(0, '#f6ecd8'); g.addColorStop(0.7, '#c9b18a'); g.addColorStop(1, '#8f7248');
        return g;
      });
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.fillStyle = rg2; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(100,74,40,0.65)'; ctx.stroke();
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(100,74,40,0.55)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (var spk = 0; spk < 4; spk++) {
        var sa = spk * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * rr * 0.22, Math.sin(sa) * rr * 0.22);
        ctx.lineTo(Math.cos(sa) * rr * 0.82, Math.sin(sa) * rr * 0.82);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, rr * 0.20, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.accent, 0.9); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---- 폴백 공방(배경 이미지 실패 시): 타일 벽·아치 창·바닥 널 ---- */
  function drawFallbackRoom(ctx, w, h, pal, beltY) {
    var wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, rgba(shadeRgb(pal.light, 0.99), 1));
    wall.addColorStop(0.55, rgba(pal.wash, 0.55));
    wall.addColorStop(1, rgba(shadeRgb(pal.wood, 0.92), 1));
    ctx.fillStyle = wall; ctx.fillRect(0, 0, w, h);
    /* 타일 격자 */
    ctx.strokeStyle = 'rgba(150,115,70,0.10)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var tx = 0; tx <= w; tx += 46) { ctx.moveTo(tx, 0); ctx.lineTo(tx, h * 0.72); }
    for (var ty = 0; ty <= h * 0.72; ty += 46) { ctx.moveTo(0, ty); ctx.lineTo(w, ty); }
    ctx.stroke();
    /* 아치 창(오른쪽) — 무드 빛이 들어온다 */
    var wx = w * 0.66, ww = clampN(w * 0.24, 84, 190), wh = clampN(h * 0.34, 110, 260), wy = h * 0.07;
    ctx.save();
    archPath(ctx, wx + ww / 2, wy + wh, ww, wh);
    var wg = ctx.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, 'rgba(255,255,255,0.95)');
    wg.addColorStop(1, rgba(pal.light, 0.85));
    ctx.fillStyle = wg; ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(150,115,70,0.45)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, wy + wh * 0.45); ctx.lineTo(wx + ww, wy + wh * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, wy + wh * 0.75); ctx.lineTo(wx + ww, wy + wh * 0.75); ctx.stroke();
    ctx.restore();
    archPath(ctx, wx + ww / 2, wy + wh, ww, wh);
    ctx.lineWidth = 5; ctx.strokeStyle = rgba(pal.woodDk, 0.75); ctx.stroke();
    /* 바닥 널 — 벨트 아래, 원근 줄 */
    var floorY = Math.min(h - 4, beltY + h * 0.10);
    var fl = ctx.createLinearGradient(0, floorY, 0, h);
    fl.addColorStop(0, rgba(shadeRgb(pal.wood, 0.94), 1));
    fl.addColorStop(1, rgba(pal.woodDk, 1));
    ctx.fillStyle = fl; ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = 'rgba(105,68,32,0.30)'; ctx.lineWidth = 1.6;
    for (var fi2 = 1; fi2 < 5; fi2++) {
      var fy = floorY + (h - floorY) * (fi2 * fi2) / 25;
      ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(w, fy); ctx.stroke();
    }
    for (var fx2 = -2; fx2 < 9; fx2++) {
      ctx.beginPath();
      ctx.moveTo(w * (0.5 + fx2 * 0.09), floorY);
      ctx.lineTo(w * (0.5 + fx2 * 0.20), h);
      ctx.stroke();
    }
  }

  /* ---- 공방 전체 오버레이: 워시→빛줄기→스크림→작업대→오븐→벨트→먼지→비네트 ---- */
  var vigCache = { key: '', g: null };
  function drawWorkshop(ctx, w, h, tall, opts, pal) {
    var o = opts || {};
    var an = A.anchor();
    var beltPt = A.iu(0.5, an.belt), counterPt = A.iu(0.5, an.counter), ovenPt = A.iu(an.oven[0], an.oven[1]);
    /* 좌표가 아직 매핑 전(첫 프레임)이거나 깨졌으면 앵커로 되돌린다 */
    var beltY = (isFinite(o.beltY) && o.beltY > h * 0.34 && o.beltY < h * 0.98) ? o.beltY : beltPt.y;
    var benchY = (isFinite(o.benchY) && o.benchY > h * 0.18 && o.benchY < h * 0.96) ? o.benchY : counterPt.y;
    var chipH = clampN(isFinite(o.chipH) ? o.chipH : h * 0.08, 30, 86);
    var oven = (o.oven && isFinite(o.oven.x) && isFinite(o.oven.y) && o.oven.y > h * 0.08) ? o.oven : ovenPt;
    var t = isFinite(o.t) ? o.t : 0;
    var kind = o.kind || 'pick';
    ctx.save();
    /* ① 무드 워시 + 황혼/밤 딤 */
    ctx.fillStyle = rgba(pal.wash, pal.washA);
    ctx.fillRect(0, 0, w, h);
    if (pal.dim > 0.01) {
      var dkey = 'wdg|' + w + '|' + h + '|' + pal.dim.toFixed(2);
      var dg = A.cachedGrad(ctx, dkey, function () {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(38,26,64,' + (pal.dim * 0.85).toFixed(3) + ')');
        g.addColorStop(0.6, 'rgba(38,26,64,' + (pal.dim * 0.35).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(38,26,64,0)');
        return g;
      });
      ctx.fillStyle = dg; ctx.fillRect(0, 0, w, h);
    }
    /* 빛줄기 — 창 쪽(오른쪽 위)에서 작업대로 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var lg = A.cachedGrad(ctx, 'wlg|' + w + '|' + h + '|' + (pal.light || '') + '|' + pal.dim.toFixed(2), function () {
      var g = ctx.createLinearGradient(w * 0.85, 0, w * 0.45, h * 0.66);
      g.addColorStop(0, rgba(pal.light, 0.16 - pal.dim * 0.35));
      g.addColorStop(1, rgba(pal.light, 0));
      return g;
    });
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(w * 0.60, -4); ctx.lineTo(w * 1.0, -4);
    ctx.lineTo(w * 0.80, h * 0.68); ctx.lineTo(w * 0.34, h * 0.68);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    /* ② 가독성 스크림 — 위쪽(말풍선·HP)과 플레이 면(저울·쟁반) 뒤 크림 베일 */
    var topScrim = A.cachedGrad(ctx, 'wts|' + h, function () {
      var g = ctx.createLinearGradient(0, 0, 0, h * 0.24);
      g.addColorStop(0, 'rgba(255,252,242,0.26)');
      g.addColorStop(1, 'rgba(255,252,242,0)');
      return g;
    });
    ctx.fillStyle = topScrim; ctx.fillRect(0, 0, w, h * 0.24);
    if (kind === 'merge' || kind === 'scale') {
      var sTop = Math.max(0, benchY - chipH * 2.1), sBot = Math.min(h, beltY - chipH * 0.55);
      if (sBot > sTop + 8) {
        var sg2 = A.cachedGrad(ctx, 'wsg|' + w + '|' + sTop.toFixed(1) + '|' + sBot.toFixed(1), function () {
          var g = ctx.createLinearGradient(0, sTop, 0, sBot);
          g.addColorStop(0, 'rgba(255,250,236,0)');
          g.addColorStop(0.30, 'rgba(255,250,236,0.20)');
          g.addColorStop(0.78, 'rgba(255,250,236,0.20)');
          g.addColorStop(1, 'rgba(255,250,236,0)');
          return g;
        });
        ctx.fillStyle = sg2; ctx.fillRect(0, sTop, w, sBot - sTop);
      }
    }
    /* ③ 표면 — 작업대/매트 → 오븐 → 벨트 */
    if (kind === 'merge') drawBenchMat(ctx, w, h, benchY, chipH, tall, pal);
    else drawCounter(ctx, w, h, kind === 'title' ? benchY + chipH * 0.55 : benchY + h * 0.032, chipH, pal, kind === 'pick' ? 0.92 : 1);
    drawOven(ctx, w, h, oven, pal, t, o.hot, !!o.rm, !!o.boss);
    drawBeltSurface(ctx, w, h, beltY, chipH, pal, t, kind, !!o.rm, o.lanes, o.laneGap, !!o.fever);
    /* 먼지 모트 — 빛줄기 안에서만 은은히 */
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = rgba(pal.light, 1);
    ctx.beginPath();
    for (var dm = 0; dm < 16; dm++) {
      var dx2 = w * (0.36 + hash1(dm * 43) * 0.58) + (o.rm ? 0 : Math.sin(t * 0.35 + dm * 1.9) * 7);
      var dy2 = h * (0.06 + hash1(dm * 47) * 0.52) + (o.rm ? 0 : Math.cos(t * 0.27 + dm * 2.3) * 5);
      var dr2 = 1.1 + hash1(dm * 59) * 1.5;
      ctx.moveTo(dx2 + dr2, dy2); ctx.arc(dx2, dy2, dr2, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    /* 피버 온기 — 가장자리에서 안쪽으로 */
    if (o.fever) {
      var pulse = o.rm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 8);
      var fg3 = A.cachedGrad(ctx, 'wsFever|' + w + '|' + h, function () {
        var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.30, w / 2, h / 2, Math.max(w, h) * 0.72);
        g.addColorStop(0, 'rgba(255,190,70,0)');
        g.addColorStop(1, 'rgba(255,160,50,1)');
        return g;
      });
      ctx.save(); ctx.globalAlpha = 0.08 + 0.07 * pulse; ctx.fillStyle = fg3; ctx.fillRect(0, 0, w, h); ctx.restore();
    }
    /* 비네트 — 모서리를 가라앉혀 시선을 플레이 면으로 */
    var vkey = w + '|' + h + '|' + Math.round(pal.dim * 20);
    if (vigCache.key !== vkey) {
      var vg2 = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.42, w / 2, h * 0.5, Math.max(w, h) * 0.78);
      vg2.addColorStop(0, 'rgba(62,40,20,0)');
      vg2.addColorStop(1, 'rgba(62,40,20,' + (0.13 + pal.dim * 0.55).toFixed(3) + ')');
      vigCache = { key: vkey, g: vg2 };
    }
    ctx.fillStyle = vigCache.g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  A.drawWorkshop = drawWorkshop;


  /* --------------------------------------------------------------- 배경 그리기
     opts = {stage, t, kind, beltY, benchY, chipH, lanes, laneGap, oven,
             hot, fever, boss, rm} — 없으면 중립 무드·앵커 좌표로 그린다.
     일러스트(또는 폴백 공방) 위에 drawWorkshop 오버레이를 얹는다(영역 D). */
  var fbMapCache = { key: '', map: null };
  A.drawBg = function (ctx, w, h, useTall, opts) {
    if (!isFinite(w) || w <= 0 || !isFinite(h) || h <= 0) return;
    var im = loadBg(useTall ? 'tall' : 'wide');
    var ok = useTall ? A.bg.okT : A.bg.okW;
    A.tallMode = useTall;
    var o = opts || {};
    var pal = moodFor(o.stage, !!o.rm);
    if (ok) {
      var m = A.fillMode ? A.mapForFillBg(w, h) : A.mapFor(w, h, useTall);
      ctx.drawImage(im, m.dx, m.dy, m.iw * m.s, m.ih * m.s);
      /* fill 모드에서는 앵커가 캔버스 비율 좌표라 A.map은 정체성으로 둔다 */
      A.map = A.fillMode ? A.mapFill(w, h) : m;
    } else {
      var fbKey = w + '|' + h;
      if (fbMapCache.key !== fbKey) fbMapCache = { key: fbKey, map: { s: 1, dx: 0, dy: 0, iw: w, ih: h } };
      A.map = fbMapCache.map;
      var beltPt = A.iu(0.5, A.anchor().belt);
      var beltY = (isFinite(o.beltY) && o.beltY > h * 0.34 && o.beltY < h * 0.98) ? o.beltY : beltPt.y;
      drawFallbackRoom(ctx, w, h, pal, beltY);
    }
    drawWorkshop(ctx, w, h, useTall, o, pal);
  };

  /* --------------------------------------------------------------- 타이틀 미리보기 */
  A.drawTitle = function (ctx, w, h, t) {
    if (!isFinite(w) || w <= 0 || !isFinite(h) || h <= 0) return;
    if (!isFinite(t)) t = 0;
    var keepMap = A.map, keepTall = A.tallMode, keepFill = A.fillMode;
    A.fillMode = false; /* 타이틀 미리보기는 자기 좌표를 쓴다 */
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.02;
    var c = { x: w * 0.5, y: h * 0.855 };
    var cy = h * 0.70;
    /* 타이틀도 본편과 같은 공방 표면(벨트·작업대·오븐)을 깐다 — 영역 D */
    A.drawBg(ctx, w, h, useTall, {
      stage: -1, t: t, kind: 'title', beltY: c.y, benchY: cy,
      chipH: Math.min(w, h) * 0.123, oven: { x: w * 0.09, y: h * 0.42 }, hot: 0.85
    });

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
    var pg = A.cachedGrad(ctx, 'titlePlate|' + cy.toFixed(1) + '|' + r.toFixed(1), function () {
      var g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#ecdcbd');
      return g;
    });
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
    A.map = keepMap; A.tallMode = keepTall; A.fillMode = keepFill;
  };

  global.Art3 = A;
})(window);
