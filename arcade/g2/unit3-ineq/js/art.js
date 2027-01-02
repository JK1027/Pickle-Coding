/* ==========================================================================
   arcade/g2/unit3-ineq/js/art.js — 「부등호 게이트 러너 · 수직선 착지」 그래픽
   · 크림 하늘 다리 위 두 개의 홀로그램 게이트 (해가 적힌 판)
   · 다리 아래에서 올라오는 부등호 레버 (금색)
   · 다리 끝 수직선 착지대 — ● / ○ 못
   · 보스: 수직선 문지기 · 러너: 클레이 로봇 (assets/spr)
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00', SKY = '#4dabf7';
  var MINT = '#2fbfa0', MINT_D = '#1f8f78', ROSE = '#e2576f', VIOLET = '#8b7cf0';

  var IMG = { wide: null, tall: null, runner: null, boss: null, loaded: 0, total: 4 };
  var _bgLayer = {};

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['runner', 'spr/runner.webp'], ['boss', 'spr/boss.webp']
    ];
    list.forEach(function (it) {
      var im = new Image();
      im.onload = function () { _bgLayer = {}; IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.onerror = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.src = './assets/' + it[1];
      IMG[it[0]] = im;
    });
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rr(ctx, x, y, w, h, r) {
    /* 음수 반지름·음수 폭이 들어와도 arcTo가 역방향 호를 그리지 않게 0 이상으로 자른다 */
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
    ctx.font = (weight || 700) + ' ' + size + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function mtx(ctx, s, x, y, size, color, weight, align, base) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + MONO;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function measure(ctx, s, size, weight, mono) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + (mono ? MONO : SANS);
    return ctx.measureText(s).width;
  }
  function fitSize(ctx, s, maxW, size, weight, min) {
    var z = size;
    while (z > (min || 10) && measure(ctx, s, z, weight) > maxW) z -= 1;
    return z;
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.width || !img.complete) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 16 : blur;
    ctx.shadowOffsetY = offY === undefined ? 6 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

  /* ---------------------------------------------------------------- 캐시
     매 프레임 shadowBlur·그라데이션·배경 이미지 변환을 새로 만들지 않는다.
     · 그림자: 둥근 사각형의 번진 그림자를 한 번만 그려 스프라이트로 두고 재사용
     · 그라데이션: 크기·좌표가 같은 것은 ctx 마다 한 번만 만들어 재사용
     · 배경: 배경 이미지+베일을 화면 크기별 레이어로 한 번만 그려 둔다 */
  var _shSpr = {}, _shN = 0;
  function ctxScale(ctx) {
    try { var t = ctx.getTransform(); return t && t.a ? t.a : 1; } catch (e) { return 1; }
  }
  function shadowSprite(w, h, r, blur, color, offY, sc) {
    var bw = Math.max(1, Math.round(w)), bh = Math.max(1, Math.round(h)), br = Math.round(r * 10) / 10;
    var key = bw + '|' + bh + '|' + br + '|' + blur + '|' + color + '|' + offY + '|' + sc;
    var s = _shSpr[key];
    if (s) return s;
    var m = Math.ceil(blur * 1.6 + 8);
    var padY = Math.max(0, offY);
    var c = document.createElement('canvas');
    c.width = Math.max(4, Math.ceil((bw + m * 2) * sc));
    c.height = Math.max(4, Math.ceil((bh + m * 2 + padY) * sc));
    var x = c.getContext('2d');
    x.setTransform(sc, 0, 0, sc, 0, 0);
    x.shadowColor = color; x.shadowBlur = blur; x.shadowOffsetY = 0;
    x.fillStyle = '#000';
    rr(x, m, m + padY, bw, bh, br); x.fill();
    /* 안쪽은 지워 번진 그림자 테두리만 남긴다 */
    x.shadowColor = 'transparent'; x.shadowBlur = 0;
    x.globalCompositeOperation = 'destination-out';
    rr(x, m, m + padY, bw, bh, br); x.fill();
    x.globalCompositeOperation = 'source-over';
    s = { c: c, m: m, sc: sc };
    if (++_shN > 80) { _shSpr = {}; _shN = 0; }
    _shSpr[key] = s;
    return s;
  }
  /* rr 도형 뒤에 번진 그림자를 깐다 (shadow() 대신 — 캐시된 스프라이트 한 장) */
  function softShadow(ctx, x, y, w, h, r, color, blur, offY) {
    var sc = Math.round(ctxScale(ctx) * 100) / 100 || 1;
    var s = shadowSprite(w, h, r, blur, color, offY, sc);
    ctx.drawImage(s.c, x - s.m, y - s.m, s.c.width / s.sc, s.c.height / s.sc);
  }
  function grad(ctx, key, make) {
    var store = ctx.__arcadeGrad || (ctx.__arcadeGrad = {});
    if (!store[key]) store[key] = make();
    return store[key];
  }

  /* 부등호가 든 식 — 연산자만 금색으로 */
  var OPS = /([<>]=?|[≤≥]|−)/;
  function drawIneq(ctx, s, cx, cy, size, opts) {
    opts = opts || {};
    var col = opts.color || INK;
    var opCol = opts.opColor || GOLD_D;
    s = String(s || '');
    var toks = s.split(/([<>]=?|[≤≥])/g).filter(function (t) { return t !== ''; });
    var total = 0;
    var widths = toks.map(function (t) {
      var w = measure(ctx, t, size, opts.weight || 900);
      total += w;
      return w;
    });
    if (total > (opts.maxW || 1e9)) {
      var k = (opts.maxW || total) / total;
      size = Math.max(9, size * k);
      total = 0;
      widths = toks.map(function (t) { var w = measure(ctx, t, size, opts.weight || 900); total += w; return w; });
    }
    var x = cx - total / 2;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    toks.forEach(function (t, i) {
      var isOp = /^([<>]=?|[≤≥])$/.test(t);
      ctx.font = (opts.weight || 900) + ' ' + size + 'px ' + (opts.mono ? MONO : SANS);
      ctx.fillStyle = isOp ? (opts.opGold === false ? col : opCol) : col;
      ctx.fillText(t, x, cy + (opts.dy || 0));
      x += widths[i];
    });
    ctx.restore();
    return total;
  }

  /* -------------------------------------------------------------- backdrop */
  function backdropLayer(w, h, tall, dpr) {
    var sc = Math.round((dpr || 1) * 100) / 100 || 1;
    var key = Math.round(w) + 'x' + Math.round(h) + (tall ? 't' : 'w') + '@' + sc;
    if (_bgLayer[key]) return _bgLayer[key];
    var img = tall ? IMG.tall : IMG.wide;
    if (!(img && img.width && img.complete)) return null;
    var c = document.createElement('canvas');
    c.width = Math.max(4, Math.round(w * sc)); c.height = Math.max(4, Math.round(h * sc));
    var x = c.getContext('2d');
    x.setTransform(sc, 0, 0, sc, 0, 0);
    cover(x, img, w, h);
    var veil = x.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255,255,255,.30)');
    veil.addColorStop(0.40, 'rgba(255,255,255,.08)');
    veil.addColorStop(1, 'rgba(255,250,235,.26)');
    x.fillStyle = veil; x.fillRect(0, 0, w, h);
    _bgLayer[key] = c;
    return c;
  }

  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    var layer = backdropLayer(w, h, tall, opts.dpr);
    if (layer) {
      ctx.drawImage(layer, 0, 0, w, h);
    } else {
      var g0 = grad(ctx, 'bgfall|' + Math.round(h), function () {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#eaf7ff'); g.addColorStop(1, '#fff8e6');
        return g;
      });
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    if (opts.dim) { ctx.fillStyle = 'rgba(24,42,66,.30)'; ctx.fillRect(0, 0, w, h); }

    var n = tall ? 14 : 20;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      var ph = (t * 0.32 + i * 0.41) % 1;
      py = (py + Math.sin(t * 0.4 + i) * 8 - ph * 12 + h) % h;
      var a = 0.10 + 0.15 * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,236,170,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.4 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------ board */
  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    ctx.save();
    var rad = Math.min(26, b.w * 0.045);
    softShadow(ctx, b.x, b.y, b.w, b.h, rad, 'rgba(31,71,110,.18)', 26, 12);
    var g = grad(ctx, 'board|' + Math.round(b.x) + ',' + Math.round(b.y) + ',' + Math.round(b.w) + ',' + Math.round(b.h), function () {
      var gg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      gg.addColorStop(0, 'rgba(255,255,255,.72)');
      gg.addColorStop(0.55, 'rgba(255,255,255,.52)');
      gg.addColorStop(1, 'rgba(255,252,244,.62)');
      return gg;
    });
    ctx.fillStyle = g;
    rr(ctx, b.x, b.y, b.w, b.h, rad);
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.96)';
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(210,224,238,.75)';
    ctx.lineWidth = 1; ctx.stroke();
    if (opts.dashed !== false) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(34,49,74,.06)';
      rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, Math.min(20, b.w * 0.04));
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* 다리 바닥 — 러너가 서 있는 원근 트랙 */
  function drawTrack(ctx, field, opts) {
    opts = opts || {};
    var cx = field.x + field.w / 2;
    var topW = field.w * 0.30, botW = field.w * 0.86;
    var ty = field.y + field.h * 0.34, by = field.y + field.h;
    ctx.save();
    var g = grad(ctx, 'track|' + Math.round(ty) + ',' + Math.round(by), function () {
      var gg = ctx.createLinearGradient(0, ty, 0, by);
      gg.addColorStop(0, 'rgba(255,255,255,.06)');
      gg.addColorStop(0.45, 'rgba(255,249,235,.30)');
      gg.addColorStop(1, 'rgba(255,244,222,.62)');
      return gg;
    });
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - topW / 2, ty);
    ctx.lineTo(cx + topW / 2, ty);
    ctx.lineTo(cx + botW / 2, by);
    ctx.lineTo(cx - botW / 2, by);
    ctx.closePath();
    ctx.fill();

    /* 골드 난간 */
    ctx.strokeStyle = 'rgba(255,197,61,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - topW / 2, ty); ctx.lineTo(cx - botW / 2, by);
    ctx.moveTo(cx + topW / 2, ty); ctx.lineTo(cx + botW / 2, by);
    ctx.stroke();

    /* 가로 칸 — 진행감 */
    var tt = opts.t || 0;
    for (var i = 0; i < 5; i++) {
      var k = ((i / 5) + (tt * 0.10) % (1 / 5)) % 1;
      var y = lerp(ty, by, k * k);
      var half = lerp(topW, botW, k * k) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.10 + k * 0.30).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(9, Math.min(13, b.w * 0.024));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.1, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.1, fs, '#b6c4d4', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind) {
    var pad = clamp(b.w * 0.035, 9, 20);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 14;
    inner.y += headH; inner.h -= headH;
    /* R7: 낮은 캔버스(보스 strips가 있는 5스테이지 · 568×320 등)에서는 고정 최소값
       (카드 40 · 착지 버튼 46 · 레버 62)이 남은 높이를 넘어 field.h가 음수가 됐다 —
       수직선 둥근 상자의 반지름이 -4.2px이 되어 rr()의 arcTo가 매 프레임 예외를 던지고
       렌더 루프가 멈추었다(568×320 보스 스테이지: 캔버스가 얼고 입력 불가).
       최소값은 남은 높이에 맞춰 줄어든다. */
    var cardMin = Math.min(40, inner.h * (kind === 'land' ? 0.28 : 0.36));
    var cardH = clamp(inner.h * (tall ? 0.165 : 0.20), cardMin, 88);
    var gap = clamp(inner.h * 0.02, 4, 10);
    var card = { x: inner.x, y: inner.y, w: inner.w, h: cardH };
    var rest = { x: inner.x, y: card.y + cardH + gap, w: inner.w, h: inner.h - cardH - gap };

    var out = { inner: inner, card: card, rest: rest };

    if (kind === 'lever') {
      var leverMin = Math.min(62, Math.max(20, rest.h * 0.52));
      var leverH = clamp(rest.h * 0.30, leverMin, 104);
      out.field = { x: rest.x, y: rest.y, w: rest.w, h: Math.max(8, rest.h - leverH - gap) };
      out.lever = { x: rest.x + rest.w * 0.02, y: rest.y + rest.h - leverH, w: rest.w * 0.96, h: leverH };
      var gw = Math.min(out.field.w * 0.70, out.field.h * 1.02);
      out.gates = [{ x: out.field.x + (out.field.w - gw) / 2, y: out.field.y + out.field.h * 0.04, w: gw, h: out.field.h * 0.86 }];
    } else if (kind === 'land') {
      var shortL = rest.h < 110;
      var btnMin = Math.min(46, Math.max(22, rest.h * 0.40));
      var btnH = clamp(rest.h * (shortL ? 0.36 : 0.23), btnMin, 74);
      out.field = { x: rest.x, y: rest.y, w: rest.w, h: Math.max(8, rest.h - btnH - gap) };
      out.dropBtn = { x: rest.x + rest.w * (shortL ? 0.18 : 0.14), y: rest.y + rest.h - btnH, w: rest.w * (shortL ? 0.64 : 0.72), h: btnH };
      /* 낮은 캔버스에서는 수직선 상자가 field를 거의 다 쓴다 — 종전 field의 20%~84%
         높이만 쓰던 상자 밖으로 눈금 숫자가 흘러나와 착지 버튼에 가리었다
         (640×360·667×375·740×420·844×390). */
      out.line = shortL
        ? { x: out.field.x + out.field.w * 0.015, y: out.field.y + out.field.h * 0.04, w: out.field.w * 0.97, h: out.field.h * 0.94 }
        : { x: out.field.x + out.field.w * 0.015, y: out.field.y + out.field.h * 0.20, w: out.field.w * 0.97, h: out.field.h * 0.64 };
      out.gates = [];
    } else {
      var gGap = clamp(rest.w * 0.055, 8, 30);
      var gw2 = Math.min((rest.w - gGap) / 2, rest.h * 1.05);
      var gh = rest.h * 0.72;
      var gy = rest.y + rest.h * 0.05;
      var gx = rest.x + (rest.w - (gw2 * 2 + gGap)) / 2;
      out.field = { x: rest.x, y: gy, w: rest.w, h: gh + rest.h * 0.20 };
      out.gates = [
        { x: gx, y: gy, w: gw2, h: gh, side: 0 },
        { x: gx + gw2 + gGap, y: gy, w: gw2, h: gh, side: 1 }
      ];
    }
    return out;
  }

  /* ---------------------------------------------------------- problem card */
  function drawProblemCard(ctx, r, text, opts) {
    opts = opts || {};
    ctx.save();
    softShadow(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.35), 'rgba(31,71,110,.13)', 14, 5);
    ctx.fillStyle = opts.fill || '#fffdf7';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.35));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = opts.stroke || '#ffe0a8';
    ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();

    /* 왼쪽 골드 탭 */
    ctx.save();
    ctx.fillStyle = 'rgba(255,197,61,.9)';
    rr(ctx, r.x + 6, r.y + r.h * 0.22, 4, r.h * 0.56, 2);
    ctx.fill();
    ctx.restore();

    var size = Math.min(r.h * 0.44, r.w * 0.10, 34);
    var cx = r.x + r.w / 2;
    drawIneq(ctx, text, cx, r.y + r.h * 0.52, size, { maxW: r.w - 26, color: INK, opColor: GOLD_D });

    /* 귀퉁이 라벨 */
    mtx(ctx, opts.tag || 'GATE RUN', r.x + r.w - 12, r.y + 13, Math.max(7, r.h * 0.11), '#c3cfdc', 700, 'right');
  }

  /* ---------------------------------------------------------------- gates */
  function drawGate(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var side = o.side || 0;
    var state = o.state || 'idle';
    var label = o.label || '';
    var hueA = side === 0 ? 'rgba(120,220,255,' : 'rgba(255,214,120,';
    var hueB = side === 0 ? 'rgba(77,171,247,' : 'rgba(255,197,61,';
    var lineCol = side === 0 ? SKY : GOLD_D;
    var cx = r.x + r.w / 2;
    var baseY = r.y + r.h;

    /* --- 표지판 (게이트 위) --- */
    var plateW = Math.min(r.w * 0.98, r.h * 1.05);
    var plateH = clamp(r.h * 0.235, 30, 86);
    var plateY = r.y;
    ctx.save();
    softShadow(ctx, cx - plateW / 2, plateY, plateW, plateH, Math.min(14, plateH * 0.38),
      state === 'bad' ? 'rgba(226,87,111,.35)' : 'rgba(31,71,110,.18)', 14, 5);
    ctx.fillStyle = state === 'ok' ? 'rgba(235,255,244,.98)' : state === 'bad' ? 'rgba(255,240,244,.98)' : 'rgba(255,255,255,.97)';
    rr(ctx, cx - plateW / 2, plateY, plateW, plateH, Math.min(14, plateH * 0.38));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.85)' : state === 'bad' ? 'rgba(226,87,111,.85)' : hueB + '.6)';
    ctx.lineWidth = 2; ctx.stroke();
    /* 위에서 내려오는 매다는 줄 */
    ctx.strokeStyle = 'rgba(160,180,200,.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - plateW * 0.32, r.y);
    ctx.lineTo(cx - plateW * 0.32, r.y - 5);
    ctx.moveTo(cx + plateW * 0.32, r.y);
    ctx.lineTo(cx + plateW * 0.32, r.y - 5);
    ctx.stroke();
    ctx.restore();
    var fs = Math.min(plateH * 0.62, plateW * 0.26, 42);
    drawIneq(ctx, label, cx, plateY + plateH / 2, fs, { maxW: plateW - 14, color: INK, opColor: lineCol });

    /* --- 아치 --- */
    var ay = plateY + plateH + 2;
    var ah = baseY - ay;
    var postW = Math.max(7, r.w * 0.10);
    var span = Math.min(r.w * 0.90, ah * 1.25);
    var leftX = cx - span / 2, rightX = cx + span / 2;
    var postTop = ay + Math.max(8, ah * 0.17);

    ctx.save();
    /* 바닥 발광 */
    var fgk = 'fg|' + side + '|' + Math.round(cx) + '|' + Math.round(baseY) + '|' + Math.round(r.w);
    var fg = grad(ctx, fgk, function () {
      var gg = ctx.createRadialGradient(cx, baseY, 2, cx, baseY, r.w * 0.66);
      gg.addColorStop(0, hueA + '.40)');
      gg.addColorStop(1, hueA + '0)');
      return gg;
    });
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, r.w * 0.5, Math.max(6, ah * 0.075), 0, 0, Math.PI * 2);
    ctx.fill();

    /* 홀로그램 막 */
    var active = state === 'commit' || state === 'hover';
    ctx.globalAlpha = active ? 0.55 : 0.30;
    var vg = grad(ctx, 'vg|' + side + '|' + Math.round(postTop) + '|' + Math.round(baseY), function () {
      var gg = ctx.createLinearGradient(0, postTop, 0, baseY);
      gg.addColorStop(0, hueA + '.55)');
      gg.addColorStop(1, hueA + '.04)');
      return gg;
    });
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(leftX + postW * 0.4, baseY);
    ctx.lineTo(rightX - postW * 0.4, baseY);
    ctx.lineTo(rightX - postW * 0.4, postTop);
    ctx.quadraticCurveTo(cx, ay - ah * 0.06, leftX + postW * 0.4, postTop);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1.3;
    for (var k = 0; k < 3; k++) {
      var yy = lerp(postTop, baseY, ((t * 0.42 + k * 0.33) % 1));
      ctx.beginPath();
      ctx.moveTo(leftX + postW * 0.5, yy);
      ctx.lineTo(rightX - postW * 0.5, yy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* 기둥 */
    ctx.lineCap = 'round';
    var stKey = state === 'ok' ? 'ok' : state === 'bad' ? 'bad' : 'idle';
    var lg = grad(ctx, 'lg|' + stKey + '|' + side + '|' + Math.round(postTop) + '|' + Math.round(baseY), function () {
      var gg = ctx.createLinearGradient(0, postTop, 0, baseY);
      if (state === 'ok') { gg.addColorStop(0, 'rgba(78,203,113,.95)'); gg.addColorStop(1, 'rgba(47,191,160,.35)'); }
      else if (state === 'bad') { gg.addColorStop(0, 'rgba(226,87,111,.95)'); gg.addColorStop(1, 'rgba(226,87,111,.30)'); }
      else { gg.addColorStop(0, hueB + '.92)'); gg.addColorStop(1, hueB + '.28)'); }
      return gg;
    });
    ctx.strokeStyle = lg;
    ctx.lineWidth = postW;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY); ctx.lineTo(leftX, postTop);
    ctx.moveTo(rightX, baseY); ctx.lineTo(rightX, postTop);
    ctx.stroke();

    /* 아치 머리 */
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.95)' : state === 'bad' ? 'rgba(226,87,111,.95)' : hueB + '.88)';
    ctx.lineWidth = postW * 0.95;
    ctx.beginPath();
    ctx.moveTo(leftX, postTop);
    ctx.quadraticCurveTo(cx, ay - ah * 0.06, rightX, postTop);
    ctx.stroke();

    /* 램프 */
    ctx.beginPath();
    ctx.fillStyle = state === 'ok' ? '#4ecb71' : state === 'bad' ? '#e2576f' : (active ? GOLD : 'rgba(203,217,232,.9)');
    ctx.arc(cx, ay - ah * 0.02, Math.max(3, postW * 0.42), 0, Math.PI * 2);
    ctx.fill();

    /* 키 힌트 */
    var hint = o.key || (side === 0 ? '1' : '2');
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.strokeStyle = 'rgba(210,224,238,.95)';
    ctx.lineWidth = 1.4;
    rr(ctx, cx - 13, baseY - 15, 26, 20, 7);
    ctx.fill(); ctx.stroke();
    mtx(ctx, hint, cx, baseY - 1, 11, DIM, 800, 'center');
    ctx.restore();
  }

  /* ---------------------------------------------------------------- lever */
  function drawLever(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var sign = o.sign || '<';
    var state = o.state || 'idle';
    var flipped = !!o.flipped;
    var k = o.k || 0; /* 0..1 손잡이 위치 */
    var accent = o.accent || '';
    ctx.save();
    /* 트랙 */
    ctx.fillStyle = 'rgba(255,248,230,.96)';
    ctx.strokeStyle = 'rgba(255,214,120,.95)';
    ctx.lineWidth = 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.30));
    ctx.fill(); ctx.stroke();

    var cx = r.x + r.w / 2;
    var readY = r.y + r.h * 0.36;
    var fs = Math.min(r.h * 0.30, r.w * 0.12);

    /* 식 판독 — x ⟨ 부등호 ⟩ 값 */
    var opText = o.op || '';
    mtx(ctx, opText, r.x + r.w * 0.045, r.y + 12, Math.max(8, r.h * 0.14), o.neg === false ? '#1f7fb8' : GOLD_D, 800);
    mtx(ctx, o.tag || 'SIGN LEVER', r.x + r.w - 10, r.y + 12, Math.max(8, r.h * 0.14), '#cbb98a', 800, 'right');

    var segX = cx;
    var pre = 'x';
    var rhs = o.rhs || '';
    var preW = measure(ctx, pre + ' ', fs, 900, true);
    var signW = Math.max(fs * 1.15, measure(ctx, sign, fs * 1.1, 900, true) + fs * 0.5);
    var rhsW = measure(ctx, ' ' + rhs, fs, 900, true);
    var total = preW + signW + rhsW;
    var sx = cx - total / 2;

    mtx(ctx, pre, sx, readY, fs, INK, 900, 'left', 'middle');
    /* 부등호 동전 */
    var coin = { x: sx + preW + signW / 2, y: readY, rx: signW * 0.52, ry: fs * 0.62 };
    ctx.save();
    var cg = grad(ctx, 'coin|' + (state === 'flipping' ? 'f' : 'i'), function () {
      var gg = ctx.createLinearGradient(coin.x, coin.y - coin.ry, coin.x, coin.y + coin.ry);
      if (state === 'flipping') { gg.addColorStop(0, '#ffe9a8'); gg.addColorStop(1, '#ffb703'); }
      else { gg.addColorStop(0, '#fff4cf'); gg.addColorStop(1, '#ffe08a'); }
      return gg;
    });
    ctx.fillStyle = cg;
    ctx.strokeStyle = state === 'flipping' ? '#c48d00' : 'rgba(255,197,61,.9)';
    ctx.lineWidth = 2;
    rr(ctx, coin.x - coin.rx, coin.y - coin.ry, coin.rx * 2, coin.ry * 2, coin.ry);
    ctx.fill(); ctx.stroke();
    /* 뒤집히는 순간 눌린 느낌 */
    ctx.save();
    if (state === 'flipping') ctx.scale(1, 1 - Math.abs(Math.sin(t * 22)) * 0.22);
    mtx(ctx, sign, coin.x, coin.y + 1, fs * 1.02, '#8a5a00', 900, 'center', 'middle');
    ctx.restore();
    ctx.restore();

    mtx(ctx, rhs, sx + preW + signW, readY, fs, INK, 900, 'left', 'middle');

    /* 힌트 — 손잡이·트랙이 글자를 가리지 않도록 힌트 줄을 먼저 잡는다 */
    var hintCol = flipped ? MINT_D : GOLD_D;
    var hintTxt = o.hint || (flipped ? '뒤집힘 — 게이트를 통과하세요' : '아래로 스와이프 · Space');
    var hintFs = Math.max(9, Math.min(12.5, r.h * 0.155));
    var hintBase = r.y + r.h * 0.985;

    /* 손잡이 트랙 — 판독 줄(readY ± fs/2)과 힌트 줄 사이의 띠 안에 들어오게 위치·반지를 맞춘다.
       전에는 0.78h 고정이라 힌트 첫 글자 위로 손잡이가 겹쳤다(320×568 '양수 게이트 — …'). */
    var bandTop = readY + fs * 0.5 + Math.max(1.5, fs * 0.10);
    var bandBot = hintBase - hintFs - Math.max(1.5, r.h * 0.03);
    var knobR = Math.max(8, r.h * 0.14);
    var bandMaxR = Math.max(3.5, (bandBot - bandTop) / 2);
    if (knobR > bandMaxR) knobR = bandMaxR;
    var ly = clamp(r.y + r.h * 0.78, bandTop + knobR, bandBot - knobR);
    var lw = r.w * 0.74, lx = cx - lw / 2;
    var trackH = Math.min(8, knobR * 1.1);
    ctx.save();
    ctx.fillStyle = 'rgba(210,224,238,.85)';
    rr(ctx, lx, ly - trackH / 2, lw, trackH, trackH / 2); ctx.fill();
    var kx = lx + lw * clamp(k, 0, 1);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#ffc53d';
    ctx.lineWidth = Math.min(2.5, Math.max(1.6, knobR * 0.4));
    ctx.beginPath(); ctx.arc(kx, ly, knobR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(kx, ly, Math.max(2.2, knobR * 0.42), 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* 힌트 */
    txt(ctx, hintTxt, cx, hintBase, hintFs, hintCol, 800, 'center', 'bottom');
    ctx.restore();
  }

  /* ----------------------------------------------------------- number line */
  function drawNumberLine(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var lo = o.range[0], hi = o.range[1];
    var n = hi - lo;
    var x0 = r.x + 20, x1 = r.x + r.w - 22;
    var step = (x1 - x0) / n;
    function px(v) { return x0 + (v - lo) * step; }

    /* R7: 눈금 숫자 크기·축 높이 — 낮은 캔버스(r.h<92)에서는 축을 위로 올리고 숫자를
       줄여서 눈금 숫자가 상자 아래 착지 버튼에 가리지 않게 한다. 종전에는 축을 0.74h에
       두고 숫자를 축 아래 12+fs에 그려, 740×420(상자 42px)에서도 숫자 줄이 버튼 뒤로
       숨었다. */
    var fs = Math.max(10, Math.min(16, step * 0.46));
    var tight = r.h < 92;
    if (tight) fs = clamp(Math.floor(r.h * 0.26), 8, Math.min(fs, 13));
    var y = tight
      ? clamp(r.y + r.h - (14 + fs), r.y + r.h * 0.30, r.y + r.h * 0.74)
      : r.y + r.h * 0.74;

    ctx.save();
    /* 착지대 배경 */
    var bgG = grad(ctx, 'nlbg|' + Math.round(r.y) + '|' + Math.round(r.h), function () {
      var gg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      gg.addColorStop(0, 'rgba(255,255,255,.90)');
      gg.addColorStop(1, 'rgba(255,249,235,.88)');
      return gg;
    });
    ctx.fillStyle = bgG;
    rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,.95)';
    ctx.lineWidth = 1.6; ctx.stroke();

    /* 색칠된 해 영역 */
    if (o.shade && o.dir) {
      var bx = px(o.shadeBoundary);
      var sx = o.dir === 'right' ? bx : x0 - 6;
      var ex = o.dir === 'right' ? x1 + 6 : bx;
      var shT = Math.max(r.y + 2, y - 15), shB = Math.min(r.y + r.h - 2, y + 15);
      ctx.fillStyle = 'rgba(120,220,255,.32)';
      ctx.fillRect(Math.min(sx, ex), shT, Math.abs(ex - sx), Math.max(0, shB - shT));
    }

    /* 축 */
    ctx.strokeStyle = '#5b6b83';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0 - 10, y); ctx.lineTo(x1 + 12, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1 + 18, y); ctx.lineTo(x1 + 9, y - 5.5); ctx.lineTo(x1 + 9, y + 5.5); ctx.closePath();
    ctx.fillStyle = '#5b6b83'; ctx.fill();

    /* 눈금 — 경계 힌트(금색 눈금·빨간 점선)는 1단계이거나 1회 오답 후에만 보여 준다.
       showBoundary가 false인 2단계 첫 시도에는 모든 눈금을 같은 회색으로 그린다. */
    var showBoundary = o.showBoundary !== false;
    for (var v = lo; v <= hi; v++) {
      var x = px(v);
      var isB = showBoundary && v === o.boundary;
      ctx.strokeStyle = isB ? '#c48d00' : '#8fa1b8';
      ctx.lineWidth = isB ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8);
      ctx.stroke();
      mtx(ctx, String(v).replace('-', '−'), x, y + (tight ? 8 : 12) + fs + (tight ? 2 : 0), fs, isB ? GOLD_D : SOFT, isB ? 900 : 700, 'center');
    }

    /* 목표 경계 표시 (점선) */
    if (showBoundary && o.boundary !== undefined && o.boundary >= lo && o.boundary <= hi) {
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(226,87,111,.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(o.boundary), y - r.h * 0.40); ctx.lineTo(px(o.boundary), y - 4);
      ctx.stroke();
      ctx.restore();
    }

    /* 이동 마커 (러너) */
    if (o.marker !== undefined) {
      var mx = px(o.marker);
      var bob = Math.sin(t * 4) * 2;
      /* 착지 결과는 수직선 위에 ●(포함)·○(제외) 못으로 박아 보여 준다.
         성공하면 러너 대신 못이 그 자리를 잡고, 실패하면 착지한 자리에 빨간 못. */
      var hasNail = (o.state === 'ok' || o.state === 'bad') && o.include !== null && o.include !== undefined;
      if (!(hasNail && o.state === 'ok')) {
        ctx.save();
        var rnH = Math.min(r.h * 0.52, step * 2.2);
        var lbl = String(o.marker).replace('-', '−');
        /* 축 위 공간이 좁은 낮은 캔버스에서는 러너를 그만큼 줄인다 */
        var topRoom = y - r.y;
        if (tight && rnH > topRoom - 4) rnH = Math.max(0, topRoom - 4);
        if (rnH >= 10) {
          drawRunner(ctx, mx, y - 6 + bob, rnH, { t: t, alpha: 1, glow: true });
          if (tight) {
            /* R7: 위쪽 배지 자리가 없어 축 위에 금색 숫자 토큰을 놓고 그 위에 러너를 세운다 */
            var tw = Math.max(18, fs * 2.2), th = fs + 3;
            ctx.fillStyle = '#ffe08a';
            ctx.strokeStyle = 'rgba(196,141,0,.75)';
            ctx.lineWidth = 1.3;
            rr(ctx, mx - tw / 2, y - th / 2, tw, th, Math.min(6, th / 2));
            ctx.fill(); ctx.stroke();
            mtx(ctx, lbl, mx, y + 1, fs, '#5a3a00', 900, 'center', 'middle');
          } else {
            var lw = Math.max(24, fs * 2.4);
            ctx.fillStyle = 'rgba(255,255,255,.97)';
            ctx.strokeStyle = 'rgba(210,224,238,.95)';
            ctx.lineWidth = 1.4;
            var labY = Math.max(r.y + 8, y - rnH - 40);
            rr(ctx, mx - lw / 2, labY, lw, fs + 8, 6);
            ctx.fill(); ctx.stroke();
            mtx(ctx, lbl, mx, labY + (fs + 8) / 2 + 1, fs, INK, 800, 'center', 'middle');
          }
        } else {
          /* 아주 좁은 캔버스: 러너 대신 눈금 위 삼각형 마커만 */
          var tr = Math.max(6, fs * 0.8);
          ctx.beginPath();
          ctx.moveTo(mx, y - 2); ctx.lineTo(mx - tr * 0.8, y - 2 - tr * 1.25); ctx.lineTo(mx + tr * 0.8, y - 2 - tr * 1.25);
          ctx.closePath();
          ctx.fillStyle = '#ffc53d'; ctx.fill();
          ctx.strokeStyle = 'rgba(196,141,0,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
        }
        ctx.restore();
      }
      if (hasNail) drawNail(ctx, mx, y, !!o.include, o.state === 'ok' ? 'ok' : 'bad', t, Math.max(6, Math.min(11, step * 0.22)));
    }

    /* 못 모양 안내 */
    if (o.state === 'ok' || o.state === 'bad') {
      var ok = o.state === 'ok';
      txt(ctx, ok ? '착지 성공' : '다시 착지', r.x + r.w / 2, r.y + r.h * 0.15, Math.max(11, r.h * 0.11), ok ? MINT_D : ROSE, 900, 'center');
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------- runner */
  function drawRunner(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.runner;
    var flip = opts.flip ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (opts.glow) {
      var gh = Math.round(h / 8) * 8;
      var g = grad(ctx, 'rglow|' + gh, function () {
        var gg = ctx.createRadialGradient(0, 0, 2, 0, 0, gh * 0.7);
        gg.addColorStop(0, 'rgba(120,220,255,.28)');
        gg.addColorStop(1, 'rgba(120,220,255,0)');
        return gg;
      });
      ctx.save();
      ctx.translate(x, y - h * 0.45);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, gh * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (im && im.complete && im.width) {
      var ratio = im.height / im.width;
      var w = h / ratio;
      ctx.translate(x, y);
      ctx.scale(flip, 1);
      var bob = Math.sin((opts.t || 0) * 6) * h * 0.02;
      if (opts.tilt) ctx.rotate(opts.tilt * flip);
      ctx.drawImage(im, -w / 2, -h + bob, w, h);
    } else {
      ctx.fillStyle = '#ffe9c2';
      ctx.strokeStyle = '#e3c98a';
      ctx.lineWidth = 3;
      rr(ctx, x - h * 0.24, y - h, h * 0.48, h, h * 0.2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#24c8e8';
      ctx.beginPath(); ctx.arc(x, y - h * 0.66, h * 0.11, 0, Math.PI * 2); ctx.fill();
    }
    /* 그림자 */
    noShadow(ctx);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(34,49,74,.13)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, h * 0.20, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------ boss image */
  function drawBossImg(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.boss;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    } else {
      ctx.fillStyle = '#d8cfff';
      rr(ctx, x - h * 0.3, y - h, h * 0.6, h, h * 0.2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ----------------------------------------------------------- boss strip */
  function drawBossStrip(ctx, r, boss, t) {
    ctx.save();
    softShadow(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.4), 'rgba(31,71,110,.14)', 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.4));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(216,207,255,.95)';
    ctx.lineWidth = 1.4; ctx.stroke();

    var imgH = r.h * 0.94;
    var bob = Math.sin(t * 2.2) * r.h * 0.03;
    drawBossImg(ctx, r.x + imgH * 0.56, r.y + r.h * 0.96 + bob, imgH, { alpha: 1 });
    txt(ctx, '수직선 문지기', r.x + imgH * 1.18, r.y + r.h * 0.44, Math.max(9, r.h * 0.26), INK, 900);
    txt(ctx, '남은 실드', r.x + imgH * 1.18, r.y + r.h * 0.80, Math.max(8, r.h * 0.19), DIM, 800);

    var segW = Math.min(18, (r.w * 0.26) / Math.max(1, boss.max));
    var bx = r.x + r.w - 10 - segW * boss.max;
    for (var i = 0; i < boss.max; i++) {
      ctx.fillStyle = i < boss.hp ? 'rgba(226,87,111,.9)' : 'rgba(210,224,238,.9)';
      rr(ctx, bx + i * segW, r.y + r.h * 0.20, segW * 0.78, r.h * 0.26, 3);
      ctx.fill();
    }
    txt(ctx, '트랙 ' + boss.line + '/' + boss.maxLine, r.x + r.w - 10, r.y + r.h * 0.86, Math.max(8, r.h * 0.20), DIM, 800, 'right');
    ctx.restore();
  }

  /* ---------------------------------------------------------------- button */
  function drawBtn(ctx, r, label, icon, opts) {
    opts = opts || {};
    var press = opts.pressed ? 2 : 0;
    ctx.save();
    softShadow(ctx, r.x, r.y + press, r.w, r.h, Math.min(16, r.h * 0.4), opts.shadow || 'rgba(196,141,0,.22)', 10, opts.pressed ? 1 : 4);
    var g = grad(ctx, 'btn|' + Math.round(r.y) + '|' + Math.round(r.h) + '|' + (opts.kind || 'gold'), function () {
      var gg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      if (opts.kind === 'plain') { gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#f4f8ff'); }
      else { gg.addColorStop(0, '#ffe681'); gg.addColorStop(1, '#ffc53d'); }
      return gg;
    });
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y + press, r.w, r.h, Math.min(16, r.h * 0.4));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = opts.kind === 'plain' ? 'rgba(210,224,238,.95)' : 'rgba(196,141,0,.55)';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();

    var fs = Math.min(r.h * 0.42, r.w * 0.12, 22);
    var label2 = icon ? icon + '  ' + label : label;
    txt(ctx, label2, r.x + r.w / 2, r.y + r.h * 0.58 + press, fs, opts.kind === 'plain' ? INK : '#5a3a00', 900, 'center');
  }

  /* -------------------------------------------------------------- 착지 버튼 */
  function drawDropButton(ctx, r, o) {
    o = o || {};
    var hold = o.hold || 0;
    ctx.save();
    softShadow(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.36), 'rgba(196,141,0,.24)', 12, 5);
    var g = grad(ctx, 'drop|' + Math.round(r.y) + '|' + Math.round(r.h), function () {
      var gg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      gg.addColorStop(0, '#ffe681'); gg.addColorStop(1, '#ffc53d');
      return gg;
    });
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.h * 0.36));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(196,141,0,.55)';
    ctx.lineWidth = 1.6; ctx.stroke();

    /* 길게 누르면 차오르는 게이지 */
    if (hold > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#fff';
      rr(ctx, r.x + 4, r.y + 4, (r.w - 8) * clamp(hold, 0, 1), r.h - 8, Math.min(14, r.h * 0.3));
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    var fs = Math.min(r.h * 0.34, r.w * 0.075, 19);
    txt(ctx, '착지!', r.x + r.w / 2, r.y + r.h * 0.40, fs * 1.15, '#5a3a00', 900, 'center');
    txt(ctx, '짧게 탭 = ○  ·  길게 눌러 ●', r.x + r.w / 2, r.y + r.h * 0.76, fs * 0.66, '#7a5a10', 800, 'center');
  }

  /* ------------------------------------------------------------- 착지 못 */
  function drawNail(ctx, x, y, include, state, t, rad) {
    var r = rad || 7;
    ctx.save();
    var col = state === 'bad' ? ROSE : (state === 'ok' ? MINT_D : INK);
    /* 축선·눈금 위에서도 또렷하게 보이도록 밝은 테두리를 먼저 깐다 */
    ctx.beginPath();
    ctx.arc(x, y, r + 2.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,253,247,.96)';
    ctx.fill();
    ctx.lineWidth = Math.max(2.2, r * 0.34);
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (include) { ctx.fillStyle = col; ctx.fill(); }
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- title */
  function drawTitle(ctx, w, h, t, dpr) {
    ctx.clearRect(0, 0, w, h);
    var tall = h > w * 1.05;
    var layer = backdropLayer(w, h, tall, dpr || 1);
    if (layer) {
      ctx.drawImage(layer, 0, 0, w, h);
    } else {
      var bg0 = grad(ctx, 'titlefall|' + Math.round(h), function () {
        var gg = ctx.createLinearGradient(0, 0, 0, h);
        gg.addColorStop(0, '#eaf7ff'); gg.addColorStop(1, '#fff8e6');
        return gg;
      });
      ctx.fillStyle = bg0; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(0, 0, w, h);

    /* 두 게이트 */
    var gH = h * (tall ? 0.34 : 0.40), gW = w * (tall ? 0.30 : 0.23);
    var gateY = h * (tall ? 0.30 : 0.22);
    var drift = Math.sin(t * 1.2) * 3;
    drawGate(ctx, { x: w * 0.5 - gW - w * 0.035, y: gateY + drift, w: gW, h: gH }, {
      side: 0, label: 'x > 4', t: t, key: '1'
    });
    drawGate(ctx, { x: w * 0.5 + w * 0.035, y: gateY - drift, w: gW, h: gH }, {
      side: 1, label: 'x < 4', t: t, key: '2'
    });

    /* 러너 */
    drawRunner(ctx, w * 0.5, h * (tall ? 0.86 : 0.80), h * 0.20, { t: t, glow: true });

    /* 아래 레버 조각 — 캔버스가 충분히 크지 않으면 생략 */
    if (h >= 320) {
      var lever = { x: w * 0.14, y: h * 0.87, w: w * 0.72, h: Math.max(46, h * 0.11) };
      if (!tall) lever = { x: w * 0.10, y: h * 0.80, w: w * 0.80, h: Math.max(44, h * 0.14) };
      drawLever(ctx, lever, {
        sign: '<', flipped: false, k: 0.12, op: '÷(−2)', rhs: '4', t: t,
        state: 'idle', hint: '스와이프로 부등호를 뒤집어요', tag: 'SIGN LEVER'
      });
    }
  }

  global.Art3 = {
    load: load, rr: rr, txt: txt, mtx: mtx, measure: measure, fitSize: fitSize, cover: cover,
    clamp: clamp, lerp: lerp, shadow: shadow, noShadow: noShadow,
    drawIneq: drawIneq,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader, drawTrack: drawTrack,
    layout: layout, drawProblemCard: drawProblemCard, drawGate: drawGate,
    drawLever: drawLever, drawNumberLine: drawNumberLine, drawRunner: drawRunner,
    drawBossStrip: drawBossStrip, drawBtn: drawBtn, drawDropButton: drawDropButton,
    drawNail: drawNail, drawTitle: drawTitle,
    IMG: IMG
  };
})(window);
