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

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['runner', 'spr/runner.webp'], ['boss', 'spr/boss.webp']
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
  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    var img = tall ? IMG.tall : IMG.wide;
    if (!cover(ctx, img, w, h)) {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    var veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255,255,255,.30)');
    veil.addColorStop(0.40, 'rgba(255,255,255,.08)');
    veil.addColorStop(1, 'rgba(255,250,235,.26)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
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
    shadow(ctx, 'rgba(31,71,110,.18)', 26, 12);
    var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    g.addColorStop(0, 'rgba(255,255,255,.72)');
    g.addColorStop(0.55, 'rgba(255,255,255,.52)');
    g.addColorStop(1, 'rgba(255,252,244,.62)');
    ctx.fillStyle = g;
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(26, b.w * 0.045));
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
    var g = ctx.createLinearGradient(0, ty, 0, by);
    g.addColorStop(0, 'rgba(255,255,255,.06)');
    g.addColorStop(0.45, 'rgba(255,249,235,.30)');
    g.addColorStop(1, 'rgba(255,244,222,.62)');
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
    var fs = Math.max(9, Math.min(12, b.w * 0.026));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.1, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.1, fs, '#b6c4d4', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind) {
    var pad = clamp(b.w * 0.035, 9, 20);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 14;
    inner.y += headH; inner.h -= headH;
    var cardH = clamp(inner.h * (tall ? 0.165 : 0.20), 40, 88);
    var gap = clamp(inner.h * 0.02, 4, 10);
    var card = { x: inner.x, y: inner.y, w: inner.w, h: cardH };
    var rest = { x: inner.x, y: card.y + cardH + gap, w: inner.w, h: inner.h - cardH - gap };

    var out = { inner: inner, card: card, rest: rest };

    if (kind === 'lever') {
      var leverH = clamp(rest.h * 0.30, 62, 104);
      out.field = { x: rest.x, y: rest.y, w: rest.w, h: rest.h - leverH - gap };
      out.lever = { x: rest.x + rest.w * 0.02, y: rest.y + rest.h - leverH, w: rest.w * 0.96, h: leverH };
      var gw = Math.min(out.field.w * 0.70, out.field.h * 1.02);
      out.gates = [{ x: out.field.x + (out.field.w - gw) / 2, y: out.field.y + out.field.h * 0.04, w: gw, h: out.field.h * 0.86 }];
    } else if (kind === 'land') {
      var btnH = clamp(rest.h * 0.24, 48, 78);
      out.field = { x: rest.x, y: rest.y, w: rest.w, h: rest.h - btnH - gap };
      out.dropBtn = { x: rest.x + rest.w * 0.16, y: rest.y + rest.h - btnH, w: rest.w * 0.68, h: btnH };
      out.line = { x: out.field.x + out.field.w * 0.06, y: out.field.y + out.field.h * 0.40, w: out.field.w * 0.88, h: out.field.h * 0.44 };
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
    shadow(ctx, 'rgba(31,71,110,.13)', 14, 5);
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
    mtx(ctx, opts.tag || 'GATE RUN', r.x + 14, r.y + r.h - 6, Math.max(7, r.h * 0.105), '#c3cfdc', 700);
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
    var archR = Math.min(r.w * 0.46, r.h * 0.5);
    var baseY = r.y + r.h;
    var cx = r.x + r.w / 2;
    var archTop = r.y + r.h * 0.03;

    ctx.save();
    /* 바닥 발광 */
    var fg = ctx.createRadialGradient(cx, baseY, 2, cx, baseY, r.w * 0.7);
    fg.addColorStop(0, hueA + '.42)');
    fg.addColorStop(1, hueA + '0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, r.w * 0.55, r.h * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();

    /* 아치 기둥 */
    var postW = Math.max(7, r.w * 0.085);
    var postH = r.h * 0.74;
    var span = r.w * 0.78;
    var leftX = cx - span / 2, rightX = cx + span / 2;
    var topY = baseY - postH;
    ctx.lineCap = 'round';
    var lg = ctx.createLinearGradient(0, topY, 0, baseY);
    if (state === 'ok') {
      lg.addColorStop(0, 'rgba(78,203,113,.95)'); lg.addColorStop(1, 'rgba(47,191,160,.35)');
    } else if (state === 'bad') {
      lg.addColorStop(0, 'rgba(226,87,111,.95)'); lg.addColorStop(1, 'rgba(226,87,111,.30)');
    } else {
      lg.addColorStop(0, hueB + '.92)'); lg.addColorStop(1, hueB + '.26)');
    }
    ctx.strokeStyle = lg;
    ctx.lineWidth = postW;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY); ctx.lineTo(leftX, topY + r.h * 0.10);
    ctx.moveTo(rightX, baseY); ctx.lineTo(rightX, topY + r.h * 0.10);
    ctx.stroke();

    /* 아치 머리 */
    ctx.beginPath();
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.95)' : state === 'bad' ? 'rgba(226,87,111,.95)' : hueB + '.85)';
    ctx.lineWidth = postW * 0.92;
    ctx.moveTo(leftX, topY + r.h * 0.10);
    ctx.quadraticCurveTo(cx, topY - r.h * 0.10, rightX, topY + r.h * 0.10);
    ctx.stroke();

    /* 홀로그램 막 (스캔선) */
    ctx.save();
    ctx.globalAlpha = state === 'hover' || state === 'commit' ? 0.55 : 0.24;
    var vg = ctx.createLinearGradient(0, topY, 0, baseY);
    vg.addColorStop(0, hueA + '.55)');
    vg.addColorStop(1, hueA + '.02)');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.moveTo(leftX + postW * 0.5, baseY);
    ctx.lineTo(rightX - postW * 0.5, baseY);
    ctx.lineTo(rightX - postW * 0.5, topY + r.h * 0.14);
    ctx.quadraticCurveTo(cx, topY + r.h * 0.0, leftX + postW * 0.5, topY + r.h * 0.14);
    ctx.closePath();
    ctx.fill();
    /* 흐르는 선 */
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 1.4;
    for (var k = 0; k < 3; k++) {
      var yy = lerp(topY + r.h * 0.16, baseY, ((t * 0.35 + k * 0.33) % 1));
      ctx.beginPath();
      ctx.moveTo(leftX + postW * 0.7, yy);
      ctx.lineTo(rightX - postW * 0.7, yy);
      ctx.stroke();
    }
    ctx.restore();

    /* 해 판 — 게이트에 적힌 해 */
    var plateW = Math.min(r.w * 0.96, r.h * 0.96), plateH = Math.max(32, r.h * 0.26);
    var plateY = r.y + r.h * 0.42 - plateH / 2;
    ctx.save();
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.35)' : 'rgba(31,71,110,.18)', 14, 5);
    ctx.fillStyle = state === 'ok' ? 'rgba(235,255,244,.97)' : state === 'bad' ? 'rgba(255,240,244,.97)' : 'rgba(255,255,255,.96)';
    rr(ctx, cx - plateW / 2, plateY, plateW, plateH, Math.min(14, plateH * 0.4));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.85)' : state === 'bad' ? 'rgba(226,87,111,.85)' : hueB + '.55)';
    ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
    var fs = Math.min(plateH * 0.62, plateW * 0.20);
    drawIneq(ctx, label, cx, plateY + plateH / 2, fs, { maxW: plateW - 12, color: INK, opColor: lineCol });

    /* 아래쪽 키 힌트 */
    var hint = o.key || (side === 0 ? '1' : '2');
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.strokeStyle = 'rgba(210,224,238,.95)';
    ctx.lineWidth = 1.4;
    rr(ctx, cx - 13, baseY - r.h * 0.005 - 2, 26, 20, 7);
    ctx.fill(); ctx.stroke();
    mtx(ctx, hint, cx, baseY + 11, 11, DIM, 800, 'center');
    ctx.restore();

    /* 진행 중 화살표 */
    if (o.progress !== undefined && o.progress > 0 && state === 'commit') {
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = hueB + '.8)';
      for (var a = 0; a < 3; a++) {
        var ay = lerp(baseY - r.h * 0.02, topY + r.h * 0.2, ((t * 1.6 + a * 0.3) % 1));
        ctx.beginPath();
        ctx.moveTo(cx - 7, ay); ctx.lineTo(cx, ay - 7); ctx.lineTo(cx + 7, ay);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- lever */
  function drawLever(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var sign = o.sign || '<';
    var state = o.state || 'idle';
    var flipped = !!o.flipped;
    var k = o.k || 0; /* 0..1 손잡이 위치 */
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
    mtx(ctx, opText, r.x + r.w * 0.045, r.y + 12, Math.max(8, r.h * 0.14), GOLD_D, 800);
    mtx(ctx, o.tag || 'SIGN LEVER', r.x + r.w - 10, r.y + 12, Math.max(8, r.h * 0.14), '#cbb98a', 800, 'right');

    var segX = cx;
    var pre = 'x';
    var rhs = o.rhs || '';
    var preW = measure(ctx, pre + ' ', fs, 900, true);
    var signW = Math.max(fs * 0.9, measure(ctx, sign, fs * 1.1, 900, true));
    var rhsW = measure(ctx, ' ' + rhs, fs, 900, true);
    var total = preW + signW + rhsW;
    var sx = cx - total / 2;

    mtx(ctx, pre, sx, readY, fs, INK, 900, 'left', 'middle');
    /* 부등호 동전 */
    var coin = { x: sx + preW + signW / 2, y: readY, rx: signW * 0.62, ry: fs * 0.66 };
    ctx.save();
    var cg = ctx.createLinearGradient(coin.x, coin.y - coin.ry, coin.x, coin.y + coin.ry);
    if (state === 'flipping') { cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(1, '#ffb703'); }
    else { cg.addColorStop(0, '#fff4cf'); cg.addColorStop(1, '#ffe08a'); }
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

    /* 손잡이 트랙 */
    var ly = r.y + r.h * 0.78;
    var lw = r.w * 0.74, lx = cx - lw / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(210,224,238,.85)';
    rr(ctx, lx, ly - 4, lw, 8, 4); ctx.fill();
    var kx = lx + lw * clamp(k, 0, 1);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#ffc53d';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(kx, ly, Math.max(8, r.h * 0.14), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(kx, ly, Math.max(4, r.h * 0.07), 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* 힌트 */
    var hintCol = flipped ? MINT_D : GOLD_D;
    var hintTxt = o.hint || (flipped ? '뒤집힘 — 게이트를 통과하세요' : '아래로 스와이프 · Space');
    txt(ctx, hintTxt, cx, r.y + r.h * 0.985, Math.max(9, Math.min(12.5, r.h * 0.155)), hintCol, 800, 'center', 'bottom');
    ctx.restore();
  }

  /* ----------------------------------------------------------- number line */
  function drawNumberLine(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var lo = o.range[0], hi = o.range[1];
    var n = hi - lo;
    var y = r.y + r.h * 0.52;
    var x0 = r.x + 10, x1 = r.x + r.w - 10;
    var step = (x1 - x0) / n;
    function px(v) { return x0 + (v - lo) * step; }

    ctx.save();
    /* 착지대 배경 */
    ctx.fillStyle = 'rgba(255,253,246,.92)';
    rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,168,.95)';
    ctx.lineWidth = 1.6; ctx.stroke();

    /* 색칠된 해 영역 */
    if (o.shade && o.dir) {
      var bx = px(o.shadeBoundary);
      var sx = o.dir === 'right' ? bx : x0;
      var ex = o.dir === 'right' ? x1 : bx;
      ctx.fillStyle = 'rgba(120,220,255,.30)';
      ctx.fillRect(Math.min(sx, ex), y - 13, Math.abs(ex - sx), 26);
    }

    /* 축 */
    ctx.strokeStyle = '#5b6b83';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0 - 6, y); ctx.lineTo(x1 + 6, y);
    ctx.stroke();
    /* 양끝 화살표 */
    ctx.beginPath();
    ctx.moveTo(x1 + 12, y); ctx.lineTo(x1 + 4, y - 5); ctx.lineTo(x1 + 4, y + 5); ctx.closePath();
    ctx.fillStyle = '#5b6b83'; ctx.fill();

    /* 눈금 */
    for (var v = lo; v <= hi; v++) {
      var x = px(v);
      ctx.strokeStyle = '#8fa1b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
      ctx.stroke();
      mtx(ctx, String(v).replace('-', '−'), x, y + 22, Math.max(9, Math.min(14, step * 0.32)), v === o.boundary ? GOLD_D : SOFT, v === o.boundary ? 900 : 700, 'center');
    }

    /* 목표 경계 표시 (점선) */
    if (o.boundary !== undefined && o.boundary >= lo && o.boundary <= hi) {
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(226,87,111,.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(o.boundary), y - 30); ctx.lineTo(px(o.boundary), y + 10);
      ctx.stroke();
      ctx.restore();
    }

    /* 이동 마커 (러너) */
    if (o.marker !== undefined) {
      var mx = px(o.marker);
      var bob = Math.sin(t * 4) * 2;
      ctx.save();
      var g = ctx.createLinearGradient(mx, y - 46, mx, y);
      g.addColorStop(0, 'rgba(77,171,247,.10)'); g.addColorStop(1, 'rgba(77,171,247,.36)');
      ctx.fillStyle = g;
      rr(ctx, mx - 3, y - 44 + bob, 6, 40, 3); ctx.fill();

      var rnH = Math.min(r.h * 0.52, step * 2.1);
      if (o.runner !== false) drawRunner(ctx, mx, y + bob, rnH, { t: t, alpha: 1, glow: true });
      else {
        ctx.fillStyle = '#4dabf7';
        ctx.beginPath(); ctx.arc(mx, y - rnH * 0.2, rnH * 0.16, 0, Math.PI * 2); ctx.fill();
      }
      /* 현재 값 라벨 */
      var lbl = String(o.marker).replace('-', '−');
      var lw = Math.max(22, r.h * 0.16 * 2.2);
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.4;
      rr(ctx, mx - lw / 2, y - rnH - 34, lw, 18, 6);
      ctx.fill(); ctx.stroke();
      mtx(ctx, lbl, mx, y - rnH - 21, Math.max(10, r.h * 0.11), INK, 800, 'center');
      ctx.restore();
    }

    /* 못 모양 안내 */
    if (o.state === 'ok' || o.state === 'bad') {
      var ok = o.state === 'ok';
      ctx.save();
      ctx.globalAlpha = 0.9;
      txt(ctx, ok ? '착지 성공' : '다시', r.x + r.w / 2, r.y + r.h * 0.13, Math.max(10, r.h * 0.13), ok ? MINT_D : ROSE, 900, 'center');
      ctx.restore();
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
      var g = ctx.createRadialGradient(x, y - h * 0.45, 2, x, y - h * 0.45, h * 0.7);
      g.addColorStop(0, 'rgba(120,220,255,.28)');
      g.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - h * 0.45, h * 0.7, 0, Math.PI * 2); ctx.fill();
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
    shadow(ctx, 'rgba(31,71,110,.14)', 12, 4);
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
    shadow(ctx, opts.shadow || 'rgba(196,141,0,.22)', 10, opts.pressed ? 1 : 4);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (opts.kind === 'plain') { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f4f8ff'); }
    else { g.addColorStop(0, '#ffe681'); g.addColorStop(1, '#ffc53d'); }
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
    shadow(ctx, 'rgba(196,141,0,.24)', 12, 5);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    g.addColorStop(0, '#ffe681'); g.addColorStop(1, '#ffc53d');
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
  function drawNail(ctx, x, y, include, state, t) {
    ctx.save();
    var col = state === 'bad' ? ROSE : (state === 'ok' ? MINT_D : INK);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    if (include) { ctx.fillStyle = col; ctx.fill(); }
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- title */
  function drawTitle(ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#eaf7ff'); bg.addColorStop(1, '#fff8e6');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    /* 다리 원근 */
    ctx.save();
    var hz = h * 0.30;
    var vpx = w * 0.5;
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.moveTo(vpx - 8, hz); ctx.lineTo(vpx + 8, hz);
    ctx.lineTo(w * 0.96, h); ctx.lineTo(w * 0.04, h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vpx - 8, hz); ctx.lineTo(w * 0.04, h);
    ctx.moveTo(vpx + 8, hz); ctx.lineTo(w * 0.96, h);
    ctx.stroke();
    for (var i = 1; i <= 4; i++) {
      var k = i / 5;
      var yy = lerp(hz, h, k * k);
      var hw = (w * 0.46) * k * k;
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(vpx - hw, yy); ctx.lineTo(vpx + hw, yy); ctx.stroke();
    }
    ctx.restore();

    /* 두 게이트 */
    var gH = h * 0.30, gW = w * 0.26;
    var gateY = h * 0.40;
    var drift = Math.sin(t * 1.2) * 3;
    drawGate(ctx, { x: w * 0.20 - gW / 2, y: gateY + drift, w: gW, h: gH }, {
      side: 0, label: 'x > 4', t: t, key: '1'
    });
    drawGate(ctx, { x: w * 0.80 - gW / 2, y: gateY - drift, w: gW, h: gH }, {
      side: 1, label: 'x < 4', t: t, key: '2'
    });

    /* 러너 */
    drawRunner(ctx, w * 0.5, h * 0.94, h * 0.26, { t: t, glow: true });

    /* 레버 조각 */
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.font = '900 ' + Math.round(h * 0.10) + 'px ' + MONO;
    ctx.fillStyle = 'rgba(34,49,74,.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('<  →  >', w * 0.5, h * 0.13);
    ctx.restore();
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
