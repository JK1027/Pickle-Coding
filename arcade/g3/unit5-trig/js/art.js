/* ==========================================================================
   arcade/g3/unit5-trig/js/art.js — 「삼각비 사격 · 측량 드론」 그래픽
   · 구름 위 사선 사격장 · 직각 삼각대 · 비 레버 · 각도 눈금 대포 · 표적 · 측량 드론
   · 수식 렌더러: √ 근호 · a/b 분수(분자·분모) · ° · 한글 라벨까지 한 줄에서 처리
   ========================================================================== */
(function (global) {
  'use strict';

  var IMG = { wide: null, tall: null, loaded: 0, total: 2 };
  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00';
  var GREEN = '#2fbf6a', AMBER = '#f0a500', RED = '#e2576f';
  var SKY = '#4dabf7', TEAL = '#2fbfa0', VIOLET = '#8b7cf0';
  var SIDE = { hyp: '#5aa9e6', h: '#ff9f43', b: '#4ecb71' };

  function load(cb) {
    if (IMG.loaded >= IMG.total) { if (cb) cb(); return; }
    [['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg']].forEach(function (it) {
      var im = new Image();
      im.onload = function () { IMG[it[0]] = im; IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.onerror = function () { IMG.loaded++; if (IMG.loaded >= IMG.total && cb) cb(); };
      im.src = './assets/' + it[1];
    });
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function font(size, weight) {
    return (weight || 900) + ' ' + size + 'px "Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  }
  function txt(ctx, s, x, y, size, color, weight, align, base) {
    ctx.save();
    ctx.font = font(size, weight);
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function mtx(ctx, s, x, y, size, color, weight, align) { txt(ctx, s, x, y, size, color, weight, align || 'left', 'middle'); }
  function measure(ctx, s, size, weight) {
    ctx.save(); ctx.font = font(size, weight); var w = ctx.measureText(s).width; ctx.restore();
    return w;
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.complete || !img.width) return false;
    var s = Math.max(w / img.width, h / img.height);
    var iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    return true;
  }
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 14 : blur;
    ctx.shadowOffsetY = offY === undefined ? 5 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

  /* ==========================================================================
     정적 레이어 비트맵 캐시 — shadowBlur·그라데이션이 든 그림은 한 번만 그려 오프스크린
     캔버스에 담아 두고, 매 프레임에는 drawImage 로 붙여 넣는다(소프트웨어 래스터 비용 절감).
     · 좌표는 지금 ctx의 사용자 좌표계 기준. 회전·이동(대포 반동, 표적 흔들림 등)은 ctx 변환을 그대로 탄다.
     · ctx 배율(dpr·드론 scale)이 바뀌면 키가 달라져 그 배율로 다시 그린다.
     ========================================================================== */
  var CACHE = {}, CACHE_KEYS = [], CACHE_MAX = 64;
  function blit(ctx, key, x, y, w, h, drawFn) {
    var d = 1;
    try { var m = ctx.getTransform(); d = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; } catch (e) { d = 1; }
    d = Math.round(d * 100) / 100; if (d < 0.5) d = 0.5;
    var rx = Math.floor(x) - 2, ry = Math.floor(y) - 2, rw = Math.ceil(w) + 4, rh = Math.ceil(h) + 4;
    if (rw < 1 || rh < 1 || rw * d * rh * d > 24e6) { drawFn(ctx); return; }
    var k = key + '|' + d + '|' + rx + ',' + ry + ',' + rw + 'x' + rh;
    var c = CACHE[k];
    if (!c) {
      c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(rw * d)); c.height = Math.max(1, Math.round(rh * d));
      var g = c.getContext('2d');
      g.setTransform(d, 0, 0, d, -rx * d, -ry * d);
      drawFn(g);
      CACHE[k] = c; CACHE_KEYS.push(k);
      while (CACHE_KEYS.length > CACHE_MAX) { var old = CACHE_KEYS.shift(); delete CACHE[old]; }
    }
    ctx.drawImage(c, rx, ry, rw, rh);
  }
  function cacheStats() { return { n: CACHE_KEYS.length }; }

  /* ==========================================================================
     수식 렌더러 — 문자열 하나를 토큰으로 나눠 가운데 정렬로 그린다.
     지원: ² 위첨자, √radicand(근호 + 윗줄), ±, / 분수(분자·분모 겹쳐 그리기)
     ========================================================================== */
  var SUP = { '²': '2', '³': '3', '⁴': '4' };

  function splitFrac(s) {
    var depth = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === '/' && depth === 0) return [s.slice(0, i), s.slice(i + 1)];
    }
    return null;
  }

  function tokens(s) {
    var out = [], buf = '';
    function push() { if (buf) { out.push({ t: buf, k: 'p' }); buf = ''; } }
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (SUP[c]) { push(); out.push({ t: SUP[c], k: 'sup' }); continue; }
      if (c === '√') {
        push();
        var rad = '', j = i + 1;
        while (j < s.length && /[0-9a-zA-Z]/.test(s[j])) { rad += s[j]; j++; }
        if (!rad) rad = ' ';
        out.push({ t: rad, k: 'sqrt' });
        i = j - 1;
        continue;
      }
      buf += c;
    }
    push();
    return out;
  }

  function tokenWidth(ctx, tok, size, weight) {
    if (tok.k === 'sup') return measure(ctx, tok.t, size * 0.60, weight) + size * 0.02;
    if (tok.k === 'sqrt') return measure(ctx, '√', size * 1.02, weight) + measure(ctx, tok.t, size * 0.86, weight) + size * 0.08;
    return measure(ctx, tok.t, size, weight);
  }

  function drawTokens(ctx, toks, x, cy, size, color, weight) {
    var cx = x;
    toks.forEach(function (tok) {
      if (tok.k === 'sup') {
        ctx.save();
        ctx.font = font(size * 0.60, weight);
        ctx.fillStyle = color;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(tok.t, cx, cy - size * 0.30);
        ctx.restore();
        cx += tokenWidth(ctx, tok, size, weight);
        return;
      }
      if (tok.k === 'sqrt') {
        ctx.save();
        ctx.font = font(size * 1.02, weight);
        ctx.fillStyle = color;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('√', cx, cy + size * 0.34);
        var rw = measure(ctx, tok.t, size * 0.86, weight);
        var sw = measure(ctx, '√', size * 1.02, weight);
        ctx.font = font(size * 0.86, weight);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(tok.t, cx + sw * 0.96, cy + size * 0.34);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, size * 0.055);
        ctx.beginPath();
        ctx.moveTo(cx + sw * 0.92, cy - size * 0.30);
        ctx.lineTo(cx + sw * 0.95 + rw + size * 0.03, cy - size * 0.30);
        ctx.stroke();
        ctx.restore();
        cx += tokenWidth(ctx, tok, size, weight);
        return;
      }
      ctx.save();
      ctx.font = font(size, weight);
      ctx.fillStyle = color;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(tok.t, cx, cy + size * 0.34);
      ctx.restore();
      cx += tokenWidth(ctx, tok, size, weight);
    });
    return cx - x;
  }

  /* 식 안의 분수 — "sin 45° = √2/2"처럼 식 중간에 있는 3/5 꼴 토큰을 찾는다 */
  function splitExprFrac(s) {
    var idx = s.indexOf('/');
    if (idx < 0) return null;
    var a = idx, b = idx;
    while (a > 0 && !/\s/.test(s[a - 1])) a--;
    while (b < s.length && !/\s/.test(s[b])) b++;
    var tok = s.slice(a, b);
    if (tok.split('/').length !== 2) return null;
    if (!tok.split('/')[0] || !tok.split('/')[1]) return null;
    return { head: s.slice(0, a).replace(/\s+$/, ''), frac: tok, tail: s.slice(b).replace(/^\s+/, '') };
  }

  function mathWidth(ctx, s, size, weight) {
    var ex = splitExprFrac(s);
    if (ex) {
      var sp = size * 0.24;
      var fp = ex.frac.split('/');
      var fw = Math.max(mathWidth(ctx, fp[0], size * 0.92, weight), mathWidth(ctx, fp[1], size * 0.92, weight)) + size * 0.16;
      var w = fw;
      if (ex.head) w += mathWidth(ctx, ex.head, size, weight) + sp;
      if (ex.tail) w += sp + mathWidth(ctx, ex.tail, size, weight);
      return w;
    }
    var toks = tokens(s), tw = 0;
    toks.forEach(function (t) { tw += tokenWidth(ctx, t, size, weight); });
    return tw;
  }

  function drawPlainLeft(ctx, s, x, cy, size, color, weight) {
    var toks = tokens(s), w = 0;
    toks.forEach(function (t) { w += tokenWidth(ctx, t, size, weight); });
    drawTokens(ctx, toks, x, cy, size, color, weight);
    return w;
  }

  /* 가운데 정렬 수식 — cy는 세로 중심 */
  function drawMath(ctx, s, cx, cy, size, o) {
    o = o || {};
    var color = o.color || INK, weight = o.weight || 900;
    var maxW = o.maxW || 0;
    if (maxW > 0) {
      var guard = 0;
      while (size > 8 && mathWidth(ctx, s, size, weight) > maxW && guard++ < 40) size *= 0.94;
    }
    var ex = splitExprFrac(s);
    if (ex) {
      var sp = size * 0.24;
      var fp = ex.frac.split('/');
      var numW = mathWidth(ctx, fp[0], size * 0.92, weight);
      var denW = mathWidth(ctx, fp[1], size * 0.92, weight);
      var fracW = Math.max(numW, denW) + size * 0.16;
      var headW = ex.head ? mathWidth(ctx, ex.head, size, weight) : 0;
      var tailW = ex.tail ? mathWidth(ctx, ex.tail, size, weight) : 0;
      var total = fracW + (ex.head ? headW + sp : 0) + (ex.tail ? sp + tailW : 0);
      var x = cx - total / 2;
      if (ex.head) { drawPlainLeft(ctx, ex.head, x, cy, size, color, weight); x += headW + sp; }
      var fcx = x + fracW / 2;
      drawMath(ctx, fp[0], fcx, cy - size * 0.52, size * 0.92, { color: color, weight: weight });
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, size * 0.075);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.02, cy + size * 0.02);
      ctx.lineTo(x + fracW - size * 0.02, cy + size * 0.02);
      ctx.stroke();
      ctx.restore();
      drawMath(ctx, fp[1], fcx, cy + size * 0.54, size * 0.92, { color: color, weight: weight });
      x += fracW;
      if (ex.tail) { x += sp; drawPlainLeft(ctx, ex.tail, x, cy, size, color, weight); }
      return total;
    }
    var toks = tokens(s), w = 0;
    toks.forEach(function (t) { w += tokenWidth(ctx, t, size, weight); });
    drawTokens(ctx, toks, cx - w / 2, cy, size, color, weight);
    return w;
  }

  function fitText(ctx, s, x, y, maxW, size, color, weight, align) {
    var sz = size, g = 0;
    while (sz > 7.5 && measure(ctx, s, sz, weight) > maxW && g++ < 40) sz *= 0.94;
    txt(ctx, s, x, y, sz, color, weight, align || 'left');
    return sz;
  }

  /* ==========================================================================
     레이아웃 — 스텝 종류마다 조작부의 사각형을 계산한다
     ========================================================================== */
  function layout(b, tall, kind, step) {
    var pad = clamp(b.w * 0.032, 8, 18);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 15;
    inner.y += headH; inner.h -= headH;
    var L = { head: { x: b.x + pad, y: b.y + pad }, inner: inner, kind: kind, tall: tall, board: b };
    /* 가로로 짧은 화면(740×420·844×390 등 — 캔버스 높이 200~250px)은 조작부를 압축한다 */
    var short = !tall && inner.h < 270;
    var w = inner.w, h = Math.max(short ? 110 : 160, inner.h - (short ? 16 : 46));   /* 아래는 피드백 카드 자리 */

    if (kind === 'ratio') {
      if (short) { compactRatio(L, inner, w, h, step); return L; }
      var plaqueH = clamp(h * 0.08, 30, 44);
      /* 표적 — 오른쪽 위 하늘 */
      var tr = tall ? clamp(w * 0.085, 24, 34) : clamp(h * 0.10, 28, 42);
      L.target = tall
        ? { cx: inner.x + w - tr - 4, cy: inner.y + tr + 4, r: tr }
        : { cx: inner.x + w - tr - 6, cy: inner.y + tr + 6, r: tr };
      L.plaque = tall
        ? { x: inner.x, y: inner.y + 4, w: Math.max(120, w - tr * 2 - 22), h: plaqueH }
        : { x: inner.x, y: inner.y + 4, w: w * 0.44, h: plaqueH };
      var cardsH = clamp(h * 0.10, 46, 62);
      L.cards = { x: inner.x, y: inner.y + h - cardsH, w: w, h: cardsH };
      var midTop = inner.y + Math.max(plaqueH, tr * 2 + 8) + 12;
      var bottomPad = 42;
      var midBot = inner.y + h - cardsH - bottomPad;
      var midH = Math.max(120, midBot - midTop);

      var hh = Math.max(1, step.h), bb = Math.max(1, step.b);
      var areaW = tall ? w * 0.56 : w * 0.40;
      var s = Math.min(areaW / bb, (midH - 4) / hh);
      var xA = inner.x + w * (tall ? 0.06 : 0.04);
      var triH = hh * s;
      var by = midTop + (midH + triH) / 2;
      var A = { x: xA, y: by };
      var B = { x: xA + bb * s, y: by };
      var C = { x: xA + bb * s, y: by - hh * s };
      L.tri = { A: A, B: B, C: C, s: s };

      if (tall) {
        L.lever = { x: inner.x + w * 0.71, y: midTop + 4, w: w * 0.27, h: clamp(midH * 0.40, 122, 180) };
        L.formula = { x: inner.x + w * 0.69, y: L.lever.y + L.lever.h + 8, w: w * 0.30, h: clamp(midH * 0.15, 40, 54) };
      } else {
        L.lever = { x: inner.x + w * 0.68, y: midTop + 4, w: clamp(w * 0.12, 88, 120), h: clamp(midH * 0.50, 130, 200) };
        L.formula = { x: inner.x + w * 0.665, y: L.lever.y + L.lever.h + 10, w: w * 0.13, h: clamp(midH * 0.16, 42, 58) };
      }
      return L;
    }

    if (kind === 'aim') {
      if (short) { compactAim(L, inner, w, h, step); return L; }
      var Ox = inner.x + w * 0.17;
      var Oy = inner.y + h * (tall ? 0.85 : 0.88);
      var leftCol = tall ? inner.x + w * 0.75 : inner.x + w * 0.83;
      var colW = tall ? w * 0.23 : clamp(w * 0.135, 88, 122);
      var noOverlap = leftCol - 10 - Ox;
      var R = tall ? Math.min(noOverlap, h * 0.60) : Math.min(noOverlap, h * 0.74);
      L.O = { x: Ox, y: Oy };
      L.R = R;
      L.groundY = Oy;

      L.readout = { x: inner.x + 1, y: inner.y + 1, w: tall ? w * 0.60 : w * 0.34, h: clamp(h * 0.092, 32, 48) };
      var bh = tall ? 32 : 34;
      var lockY = tall ? inner.y + h * 0.50 : inner.y + h * 0.56;
      if (step.lock) {
        L.lever = { x: leftCol, y: lockY, w: colW, h: clamp(h * 0.085, 34, 46), locked: true };
        L.target = tall
          ? { cx: inner.x + w * 0.77, cy: inner.y + h * 0.20, r: clamp(R * 0.20, 26, 42) }
          : { cx: inner.x + w * 0.72, cy: inner.y + h * 0.22, r: clamp(R * 0.14, 32, 50) };
      } else {
        L.lever = tall
          ? { x: leftCol, y: inner.y + h * 0.42, w: colW, h: clamp(h * 0.27, 116, 170) }
          : { x: leftCol, y: inner.y + h * 0.34, w: colW, h: clamp(h * 0.38, 120, 190) };
        var trc = tall ? clamp(R * 0.16, 22, 36) : clamp(R * 0.12, 26, 42);
        L.target = { cx: 0, cy: 0, r: trc, onArc: true };
      }
      L.btnMinus = { x: L.lever.x, y: L.lever.y + L.lever.h + 8, w: colW, h: bh };
      L.btnPlus = { x: L.lever.x, y: L.btnMinus.y + bh + 6, w: colW, h: bh };
      return L;
    }

    if (kind === 'drone') {
      var fh = clamp(h * 0.085, 32, 46);
      L.formula = { x: inner.x, y: inner.y + 1, w: w, h: fh };
      var top = inner.y + fh + 10;
      var groundY = inner.y + h * 0.80;
      L.groundY = groundY;
      L.sceneTop = top;
      var sceneW = w * (tall ? 0.68 : 0.66);
      L.scene = { x: inner.x, y: top, w: sceneW, h: groundY - top };
      var padX = sceneW * 0.08, bldW = sceneW * 0.20;
      var ox = inner.x + padX;
      var usable = sceneW - padX - bldW - 4;
      var vAllow = groundY - top - 8;
      var ang = step.angle * Math.PI / 180;
      var pxPerM;
      if (step.scene === 'ladder') pxPerM = Math.min(vAllow / step.maxN, usable / (step.hyp * Math.cos(ang)));
      else pxPerM = Math.min(vAllow / step.maxN, usable / step.dist);
      pxPerM = Math.max(4, pxPerM);
      var xW = ox + (step.scene === 'ladder' ? step.hyp * Math.cos(ang) : step.dist) * pxPerM;
      var ansH = step.ansN * (step.ansSqrt ? Math.sqrt(3) : 1);
      L.pxPerM = pxPerM;
      L.origin = { x: ox, y: groundY };
      L.wall = { x: xW, y: groundY - ansH * pxPerM, w: bldW, h: ansH * pxPerM };
      L.rail = { x: inner.x + sceneW + 4, y: top + 14, w: w - sceneW - 4, h: groundY - top - 14 };
      L.sqrtBtn = { x: inner.x + sceneW + 4, y: groundY + 10, w: w - sceneW - 4, h: clamp(h * 0.075, 34, 42) };
      return L;
    }

    /* pick */
    if (short) {
      var OpS = { x: inner.x + w * 0.15, y: inner.y + h * 0.82 };
      var RpS = Math.max(22, Math.min(w * 0.20, h * 0.26, inner.y + inner.h - OpS.y - 2));
      L.O = OpS; L.R = RpS; L.groundY = OpS.y;
      var pwS = w * 0.34;
      var phS = clamp(h * 0.15, 24, 34);
      var gapS = (h * 0.74 - phS) / 2;
      L.plates = [
        { x: inner.x + w * 0.32, y: inner.y + 2, w: pwS, h: phS },
        { x: inner.x + w * 0.60, y: inner.y + 2 + phS + gapS, w: pwS, h: phS },
        { x: inner.x + w * 0.32, y: inner.y + 2 + (phS + gapS) * 2, w: pwS, h: phS }
      ];
      return L;
    }
    var Op = { x: inner.x + w * 0.16, y: inner.y + h * 0.86 };
    var Rp = tall ? Math.min(w * 0.40, h * 0.30) : Math.min(w * 0.26, h * 0.44);
    L.O = Op; L.R = Rp; L.groundY = Op.y;
    var pw = tall ? w * 0.88 : w * 0.34;
    var ph = clamp(h * 0.085, 36, 52);
    var plates = [];
    if (tall) {
      plates = [
        { x: inner.x + w * 0.04, y: inner.y + h * 0.10, w: pw, h: ph },
        { x: inner.x + w * 0.08, y: inner.y + h * 0.27, w: pw, h: ph },
        { x: inner.x + w * 0.04, y: inner.y + h * 0.44, w: pw, h: ph }
      ];
    } else {
      plates = [
        { x: inner.x + w * 0.34, y: inner.y + h * 0.08, w: pw, h: ph },
        { x: inner.x + w * 0.60, y: inner.y + h * 0.26, w: pw, h: ph },
        { x: inner.x + w * 0.34, y: inner.y + h * 0.44, w: pw, h: ph }
      ];
    }
    L.plates = plates;
    return L;
  }

  /* 짧은 가로 캔버스(inner.h < 270)에서도 카드·레버·수식 띠가 잘리지 않게 압축 배치한다 */
  function compactRatio(L, inner, w, h, step) {
    var plaqueH = clamp(h * 0.11, 18, 28);
    var tr = clamp(h * 0.11, 14, 24);
    L.target = { cx: inner.x + w - tr - 4, cy: inner.y + tr + 4, r: tr };
    L.plaque = { x: inner.x, y: inner.y + 2, w: Math.max(90, w * 0.44), h: plaqueH };
    var cardsH = clamp(h * 0.18, 26, 38);
    L.cards = { x: inner.x, y: inner.y + h - cardsH, w: w, h: cardsH };
    var midTop = inner.y + Math.max(plaqueH, tr * 2 + 2) + 4;
    var midBot = inner.y + h - cardsH - 32;   /* 밑변 변 이름표(아래로 ~30px)까지 카드 위에 들어오게 */
    var midH = Math.max(30, midBot - midTop);
    var hh = Math.max(1, step.h), bb = Math.max(1, step.b);
    var areaW = w * 0.46;
    var s = Math.max(6, Math.min(areaW / bb, (midH - 2) / hh));
    var xA = inner.x + w * 0.03;
    var triH = hh * s;
    var by = midTop + (midH + triH) / 2;
    var A = { x: xA, y: by };
    var B = { x: xA + bb * s, y: by };
    var C = { x: xA + bb * s, y: by - hh * s };
    L.tri = { A: A, B: B, C: C, s: s };
    var leverW = clamp(w * 0.13, 52, 84);
    var lh = Math.max(48, midH);
    L.lever = { x: inner.x + w - leverW, y: midTop, w: leverW, h: lh };
    /* 수식 띠는 레버 왼쪽 빈 자리에 — 레버를 밑으로 붙이지 않아 세 줄 sin·cos·tan 글자가 커진다 */
    var fx = inner.x + w * 0.60, fw = L.lever.x - fx - 4;
    if (fw > 60) L.formula = { x: fx, y: midTop + 2, w: fw, h: clamp(midH * 0.56, 34, 48) };
    else L.formula = { x: fx, y: midTop + lh + 2, w: w * 0.40, h: 22 };
    return L;
  }
  function compactAim(L, inner, w, h, step) {
    var readoutH = clamp(h * 0.11, 18, 28);
    L.readout = { x: inner.x + 1, y: inner.y + 1, w: w * 0.40, h: readoutH };
    var colW = clamp(w * 0.16, 62, 110);
    var colX = inner.x + w - colW;
    var Ox = inner.x + w * 0.17;
    var Oy = inner.y + h * 0.90;
    var noOverlap = colX - 6 - Ox;
    var R = Math.max(40, Math.min(noOverlap, h * 0.90 - readoutH - 4));
    L.O = { x: Ox, y: Oy }; L.R = R; L.groundY = Oy;
    var bh = clamp(h * 0.11, 16, 24);
    if (step.lock) {
      var lockH = clamp(h * 0.11, 20, 30);
      L.lever = { x: colX, y: inner.y + h * 0.42, w: colW, h: lockH, locked: true };
      L.target = { cx: inner.x + w * 0.70, cy: inner.y + h * 0.20, r: clamp(R * 0.22, 22, 34) };
      L.btnMinus = { x: colX, y: L.lever.y + lockH + 4, w: colW, h: bh };
      L.btnPlus = { x: colX, y: L.btnMinus.y + bh + 3, w: colW, h: bh };
    } else {
      var ly = Math.max(inner.y + readoutH + 4, inner.y + h * 0.34);
      var lh = Math.min(Math.max(45, h * 0.34), 72);
      L.lever = { x: colX, y: ly, w: colW, h: lh };
      L.target = { cx: 0, cy: 0, r: clamp(R * 0.14, 18, 28), onArc: true };
      L.btnMinus = { x: colX, y: ly + lh + 3, w: colW, h: bh };
      L.btnPlus = { x: colX, y: L.btnMinus.y + bh + 3, w: colW, h: bh };
    }
    return L;
  }

  function cardRects(cardsRect, n) {
    var gap = clamp(cardsRect.w * 0.025, 6, 12);
    var cw = (cardsRect.w - gap * (n - 1)) / n;
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push({ x: cardsRect.x + i * (cw + gap), y: cardsRect.y, w: cw, h: cardsRect.h });
    }
    return out;
  }

  /* ==========================================================================
     배경 · 보드
     ========================================================================== */
  function drawBackdrop(ctx, w, h, tall, t) {
    var img = tall ? IMG.tall : IMG.wide;
    var ok = !!(img && img.complete && img.width);
    if (ok) {
      blit(ctx, 'bg:' + img.src, 0, 0, w, h, function (g) {
        cover(g, img, w, h);
        var veil = g.createLinearGradient(0, 0, 0, h);
        veil.addColorStop(0, 'rgba(255,255,255,.30)');
        veil.addColorStop(0.45, 'rgba(255,255,255,.14)');
        veil.addColorStop(1, 'rgba(255,250,235,.30)');
        g.fillStyle = veil; g.fillRect(0, 0, w, h);
      });
    } else {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#bfe8ff'); g0.addColorStop(0.6, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }

    var n = tall ? 12 : 18;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      py = (py + Math.sin(t * 0.4 + i) * 8 + h) % h;
      var a = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,240,190,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.4 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBoard(ctx, b) {
    blit(ctx, 'board:' + b.w + 'x' + b.h, b.x - 34, b.y - 24, b.w + 68, b.h + 70, function (g) {
      g.save();
      shadow(g, 'rgba(31,71,110,.20)', 26, 12);
      var gr = g.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      gr.addColorStop(0, 'rgba(255,255,255,.80)');
      gr.addColorStop(0.5, 'rgba(255,255,255,.62)');
      gr.addColorStop(1, 'rgba(255,252,244,.70)');
      g.fillStyle = gr;
      rr(g, b.x, b.y, b.w, b.h, Math.min(26, b.w * 0.045));
      g.fill();
      noShadow(g);
      g.strokeStyle = 'rgba(255,255,255,.96)';
      g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = 'rgba(210,224,238,.75)';
      g.lineWidth = 1; g.stroke();
      g.restore();
    });
  }

  function deckHeader(ctx, b, text, right) {
    var fs = clamp(b.w * 0.020, 8.5, 12);
    var hh = Math.ceil(fs * 3.3) + 8;
    blit(ctx, 'hdr:' + text + '|' + (right || ''), b.x - 2, b.y - 2, b.w + 4, hh, function (g) {
      mtx(g, text, b.x + b.w * 0.035, b.y + fs * 2.0, fs, '#9aabc0', 800);
      if (right) mtx(g, right, b.x + b.w * 0.965, b.y + fs * 2.0, fs, '#b6c4d4', 800, 'right');
    });
  }

  function plaque(ctx, r, o) {
    o = o || {};
    var key = 'plaque:' + (o.soft || '') + ':' + (o.bgTop || '') + ':' + (o.bgBot || '') + ':' + (o.border || '') + ':' + (o.lw || '');
    blit(ctx, key, r.x - 16, r.y - 16, r.w + 32, r.h + 32, function (g) {
      g.save();
      if (o.soft) g.globalAlpha = o.soft;
      shadow(g, 'rgba(31,71,110,.12)', 10, 3);
      var gr = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      gr.addColorStop(0, o.bgTop || '#fffdf6');
      gr.addColorStop(1, o.bgBot || '#fff4d9');
      g.fillStyle = gr;
      rr(g, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.34));
      g.fill();
      noShadow(g);
      g.strokeStyle = o.border || 'rgba(255,213,128,.95)';
      g.lineWidth = o.lw || 2;
      rr(g, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.34));
      g.stroke();
      g.restore();
    });
  }

  /* ==========================================================================
     비 카드 · 비 레버 · 공식 띠
     ========================================================================== */
  function drawCard(ctx, r, o) {
    o = o || {};
    var selected = !!o.selected, ok = !!o.okShow, bad = !!o.badShow, dim = !!o.dim;
    var key = 'card:' + o.v + ':' + (selected ? 1 : 0) + (ok ? 'o' : '') + (bad ? 'b' : '') + (dim ? 'd' : '') + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    blit(ctx, key, r.x - 20, r.y - 18, r.w + 40, r.h + 40, function (g) {
      g.save();
      if (dim) g.globalAlpha = 0.38;
      if (selected) { g.translate(r.x + r.w / 2, r.y + r.h / 2 + 2); g.scale(1.03, 1.03); g.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); }
      shadow(g, selected ? 'rgba(224,163,0,.32)' : 'rgba(31,71,110,.14)', selected ? 16 : 10, 4);
      var gr = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      if (ok) { gr.addColorStop(0, '#f4fff9'); gr.addColorStop(1, '#dff8ea'); }
      else if (bad) { gr.addColorStop(0, '#fff6f8'); gr.addColorStop(1, '#ffe3e9'); }
      else if (selected) { gr.addColorStop(0, '#ffe98f'); gr.addColorStop(1, '#ffc53d'); }
      else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f3f9ff'); }
      g.fillStyle = gr;
      rr(g, r.x, r.y, r.w, r.h, Math.min(15, r.h * 0.30));
      g.fill();
      noShadow(g);
      g.strokeStyle = ok ? 'rgba(47,191,106,.85)' : (bad ? 'rgba(226,87,111,.85)' : (selected ? '#d99a00' : 'rgba(190,212,236,.95)'));
      g.lineWidth = selected ? 3 : 2;
      rr(g, r.x, r.y, r.w, r.h, Math.min(15, r.h * 0.30));
      g.stroke();
      g.beginPath();
      g.fillStyle = selected ? '#fff3c2' : 'rgba(255,197,61,.30)';
      g.arc(r.x + r.w / 2, r.y + 7, 2.4, 0, Math.PI * 2);
      g.fill();
      var size = Math.min(r.h * 0.44, r.w * 0.34, 27);
      drawMath(g, o.v, r.x + r.w / 2, r.y + r.h * 0.56, size, { maxW: r.w - 12, color: selected ? '#3a2500' : INK });
      g.restore();
    });
  }

  /* 세로 비 레버 — r 안에 3개의 정지점(sin·cos·tan)이 세로로 놓인다 */
  function drawLever(ctx, r, o) {
    o = o || {};
    var labels = o.labels || ['sin', 'cos', 'tan'];
    var pos = o.pos === undefined ? 0 : o.pos;
    var locked = !!o.locked;
    var active = Math.round(pos);
    var key = 'lever:' + labels.join(',') + ':' + (locked ? 'L' + (o.label || '') : 'A' + active) + ':' + (o.alpha === undefined ? '1' : o.alpha) + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    blit(ctx, key, r.x - 16, r.y - 16, r.w + 32, r.h + 32, function (c) {
      c.save();
      if (o.alpha !== undefined) c.globalAlpha = o.alpha;
      shadow(c, 'rgba(31,71,110,.14)', 12, 4);
      c.fillStyle = locked ? '#f2f5fa' : '#ffffff';
      rr(c, r.x, r.y, r.w, r.h, Math.min(16, r.w * 0.22));
      c.fill();
      noShadow(c);
      c.strokeStyle = locked ? 'rgba(186,198,214,.95)' : 'rgba(190,212,236,.95)';
      c.lineWidth = 2;
      rr(c, r.x, r.y, r.w, r.h, Math.min(16, r.w * 0.22));
      c.stroke();

      if (locked) {
        /* 잠금 배지 — 한 줄 */
        var ls = Math.min(r.h * 0.46, r.w * 0.20, 20);
        drawMath(c, o.label || 'sin', r.x + r.w * 0.42, r.y + r.h / 2, ls, { color: INK });
        txt(c, '🔒', r.x + r.w * 0.86, r.y + r.h / 2, Math.min(r.h * 0.42, 15), '#8a6a00', 800, 'center');
        c.restore();
        return;
      }

      var rows = 3;
      var rowH = r.h / rows;
      for (var i = 0; i < rows; i++) {
        var y = r.y + i * rowH;
        var on = active === i;
        var rr2 = { x: r.x + 4, y: y + 3, w: r.w - 8, h: rowH - 6 };
        if (on) {
          var gr = c.createLinearGradient(0, rr2.y, 0, rr2.y + rr2.h);
          gr.addColorStop(0, '#ffe98f'); gr.addColorStop(1, '#ffc53d');
          c.fillStyle = gr;
          rr(c, rr2.x, rr2.y, rr2.w, rr2.h, Math.min(12, rr2.h * 0.32));
          c.fill();
          c.strokeStyle = '#e0a300'; c.lineWidth = 2;
          rr(c, rr2.x, rr2.y, rr2.w, rr2.h, Math.min(12, rr2.h * 0.32));
          c.stroke();
        }
        var fs = Math.min(rowH * 0.40, rr2.w * 0.30, 21);
        txt(c, labels[i], r.x + r.w * 0.44, y + rowH / 2, fs, on ? '#3a2500' : SOFT, on ? 900 : 800, 'center');
        /* 레버 손잡이 점 */
        c.beginPath();
        c.fillStyle = on ? '#ffffff' : '#dbe7f3';
        c.arc(r.x + r.w * 0.80, y + rowH / 2, Math.max(3.5, Math.min(rowH * 0.12, 6)), 0, Math.PI * 2);
        c.fill();
        if (on) {
          c.strokeStyle = '#c48d00'; c.lineWidth = 2; c.stroke();
        }
      }
      c.restore();
    });
  }

  /* 레버가 고른 두 변의 이름 분수 — 예: 높이/빗변 */
  function drawFormula(ctx, r, o) {
    o = o || {};
    var key = 'formula:' + (o.caption || '') + ':' + (o.frac || '') + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    blit(ctx, key, r.x - 14, r.y - 14, r.w + 28, r.h + 28, function (c) {
      c.save();
      shadow(c, 'rgba(31,71,110,.10)', 8, 3);
      c.fillStyle = '#ffffff';
      rr(c, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.28));
      c.fill();
      noShadow(c);
      c.strokeStyle = 'rgba(190,212,236,.95)';
      c.lineWidth = 1.6;
      rr(c, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.28));
      c.stroke();
      var cap = Math.min(r.h * 0.18, 10.5);
      txt(c, o.caption || '비', r.x + r.w / 2, r.y + cap + 2, cap, GOLD_D, 800, 'center');
      var fsz = Math.min(r.h * 0.27, r.w * 0.19, 16);
      drawMath(c, o.frac || '', r.x + r.w / 2, r.y + r.h * 0.63, fsz, { maxW: r.w - 10, color: INK });
      c.restore();
    });
  }

  /* ==========================================================================
     직각 삼각대 (ratio 스텝)
     ========================================================================== */
  function drawTriangle(ctx, T, o) {
    o = o || {};
    var A = T.A, B = T.B, C = T.C;
    var hl = o.highlight || {};
    var hlk = (hl.h ? 1 : 0) + '' + (hl.hyp ? 1 : 0) + (hl.b ? 1 : 0);
    var key = 'tri:' + Math.round(T.s) + ':' + Math.round(A.x) + ',' + Math.round(B.x) + ',' + Math.round(A.y) + ':' + hlk + ':' + (o.hide || '') + ':' + o.h + ',' + o.b + ',' + o.hyp;
    var pad = 104;
    var minx = Math.min(A.x, B.x, C.x) - pad, maxx = Math.max(A.x, B.x, C.x) + pad;
    var miny = Math.min(A.y, B.y, C.y) - pad, maxy = Math.max(A.y, B.y, C.y) + pad;
    blit(ctx, key, minx, miny, maxx - minx, maxy - miny, function (g) {
    o = o || {};
    var A = T.A, B = T.B, C = T.C;
    var hl = o.highlight || {};
    var t = o.t || 0;

    /* 삼각형 면 */
    g.save();
    var tg = g.createLinearGradient(A.x, A.y, C.x, C.y);
    tg.addColorStop(0, 'rgba(255,255,255,.72)');
    tg.addColorStop(1, 'rgba(224,243,255,.72)');
    g.fillStyle = tg;
    g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(C.x, C.y); g.closePath();
    g.fill();
    g.restore();

    var lw = Math.max(4.5, Math.min(9, T.s * 0.16));
    function side(p, q, key, label) {
      var on = !!hl[key];
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = on ? GOLD : 'rgba(156,186,220,.95)';
      g.lineWidth = on ? lw + 2.5 : lw;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      if (on) {
        /* 금빛 발광 — shadowBlur 대신 겹친 반투명 획 */
        g.strokeStyle = 'rgba(255,207,90,.26)'; g.lineWidth = lw + 11; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
        g.strokeStyle = 'rgba(255,197,61,.38)'; g.lineWidth = lw + 6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
        g.strokeStyle = GOLD; g.lineWidth = lw + 2.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      }
      g.restore();
      drawSidePill(g, p, q, key, label, on, T, o);
    }

    side(A, C, 'hyp', { name: '빗변', val: o.hide === 'hyp' ? '?' : o.hyp, hidden: o.hide === 'hyp' });
    side(B, C, 'h', { name: '높이', val: o.hide === 'h' ? '?' : o.h, hidden: o.hide === 'h' });
    side(A, B, 'b', { name: '밑변', val: o.hide === 'b' ? '?' : o.b, hidden: o.hide === 'b' });

    /* 직각 표시 */
    var ra = clamp(T.s * 0.42, 10, 18);
    g.save();
    g.strokeStyle = 'rgba(79,100,132,.75)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(B.x - ra, B.y); g.lineTo(B.x - ra, B.y - ra); g.lineTo(B.x, B.y - ra);
    g.stroke();
    g.restore();

    /* 각 A 호 */
    var ang = Math.atan2(A.y - C.y, C.x - A.x);
    var ar = clamp(T.s * 0.62, 18, 34);
    g.save();
    g.strokeStyle = 'rgba(255,159,67,.95)';
    g.lineWidth = 2.4;
    g.beginPath(); g.arc(A.x, A.y, ar, -ang, 0); g.stroke();
    g.fillStyle = 'rgba(255,244,224,.92)';
    g.beginPath(); g.arc(A.x, A.y, ar, -ang, 0); g.lineTo(A.x, A.y); g.closePath(); g.fill();
    var bis = ang / 2;
    var lx = A.x + Math.cos(bis) * (ar + 13), ly = A.y - Math.sin(bis) * (ar + 13);
    g.beginPath(); g.fillStyle = '#fff'; g.arc(lx, ly, 10, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,159,67,.9)'; g.lineWidth = 1.5; g.stroke();
    txt(g, 'A', lx, ly + 0.5, 12, '#b35b00', 900, 'center');
    g.restore();
      });
  }

  function drawSidePill(ctx, p, q, key, label, on, T, o) {
    var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    var dx = q.x - p.x, dy = q.y - p.y, dl = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / dl, ny = dx / dl;
    /* 바깥쪽(도형 바깥)으로 밀어 낸다: 도형 중심 쪽 반대. 높이 변은 오른쪽 비 레버·공식 띠를 피해 안쪽으로 */
    var cenX = (T.A.x + T.B.x + T.C.x) / 3, cenY = (T.A.y + T.B.y + T.C.y) / 3;
    if ((mx - cenX) * nx + (my - cenY) * ny < 0) { nx = -nx; ny = -ny; }
    if (key === 'h') { nx = -Math.abs(nx) || -1; ny = 0; }
    var off = clamp(T.s * 0.5, 16, 26);
    if (key === 'b') off = clamp(T.s * 0.42, 14, 24);
    if (key === 'h') off = clamp(T.s * 0.56, 18, 30);
    var px = mx + nx * off, py = my + ny * off;
    var w = clamp(T.s * 1.45, 52, 74), h = clamp(T.s * 0.92, 32, 44);
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.14)', 8, 3);
    ctx.fillStyle = on ? '#fff4d2' : '#ffffff';
    rr(ctx, px - w / 2, py - h / 2, w, h, 11);
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = on ? GOLD : 'rgba(190,212,236,.95)';
    ctx.lineWidth = on ? 2.4 : 1.6;
    rr(ctx, px - w / 2, py - h / 2, w, h, 11);
    ctx.stroke();
    txt(ctx, label.name, px, py - h * 0.26, Math.min(h * 0.26, 9.5), on ? '#a97500' : DIM, 800, 'center');
    if (label.hidden) {
      txt(ctx, '?', px, py + h * 0.14, Math.min(h * 0.46, 18), '#c48d00', 900, 'center');
    } else {
      drawMath(ctx, String(label.val), px, py + h * 0.14, Math.min(h * 0.44, 18), { maxW: w - 8, color: INK });
    }
    ctx.restore();
  }

  /* ==========================================================================
     표적 · 각도 눈금 · 대포
     ========================================================================== */
  function drawTarget(ctx, cx, cy, r, o) {
    o = o || {};
    var hit = o.hit || 0;
    var shake = o.shake || 0;
    var t = o.t || 0;
    ctx.save();
    if (shake > 0) ctx.translate(Math.sin(t * 60) * shake * 8, 0);
    var bob = Math.sin(t * 1.6 + (o.seed || 0)) * 2.2;
    cy += bob;
    ctx.translate(cx, cy);

    /* 명중 파문 */
    if (hit > 0) {
      var k = clamp(hit, 0, 1);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * (1 + k * 0.8), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    /* 과녁 판(그림자 포함)은 한 번 그려 캐시 — 매 프레임 붙여 넣기만 */
    blit(ctx, 'target:' + Math.round(r) + (o.calm ? 'c' : ''), -r - 18, -r - 18, 2 * r + 36, 2 * r + 36, function (g) {
      g.save();
      shadow(g, 'rgba(31,71,110,.22)', 14, 6);
      g.beginPath(); g.fillStyle = '#ffd166'; g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      noShadow(g);
      g.beginPath(); g.fillStyle = '#ffffff'; g.arc(0, 0, r * 0.84, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.fillStyle = o.calm ? '#9fd8ff' : '#ff9f9f'; g.arc(0, 0, r * 0.70, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.fillStyle = '#fffdf6'; g.arc(0, 0, r * 0.55, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.restore();
    });

    /* 표적 위 화살 끝 */
    ctx.save();
    ctx.rotate(-0.78);
    ctx.strokeStyle = '#c48d00'; ctx.lineWidth = Math.max(2.5, r * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 1.12, 0); ctx.lineTo(-r * 0.18, 0); ctx.stroke();
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.moveTo(-r * 1.22, 0); ctx.lineTo(-r * 1.04, -r * 0.16); ctx.lineTo(-r * 1.02, 0.05 * r); ctx.closePath(); ctx.fill();
    ctx.restore();

    if (o.text !== undefined && o.text !== '') {
      drawMath(ctx, String(o.text), 0, 0, Math.min(r * 0.56, 26), { maxW: r * 1.30, color: INK });
    }
    ctx.restore();
    if (o.sub) {
      var sw = measure(ctx, o.sub, Math.min(r * 0.24, 10.5), 800) + 12;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      rr(ctx, cx - sw / 2, cy + r + 4, sw, Math.min(r * 0.24, 10.5) + 8, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,213,128,.95)'; ctx.lineWidth = 1.2;
      rr(ctx, cx - sw / 2, cy + r + 4, sw, Math.min(r * 0.24, 10.5) + 8, 8); ctx.stroke();
      txt(ctx, o.sub, cx, cy + r + 8 + Math.min(r * 0.24, 10.5) / 2, Math.min(r * 0.24, 10.5), '#8a6100', 800, 'center');
      ctx.restore();
    }
  }

  /* 각도 눈금 — O를 중심으로 0°(오른쪽) ~ 90°(위) */
  function drawDial(ctx, O, R, angleDeg, o) {
    o = o || {};
    var tone = [30, 45, 60].map(function (a) { return Math.abs(angleDeg - a) < 0.5 ? '1' : '0'; }).join('');
    var key = 'dial:' + Math.round(O.x) + ',' + Math.round(O.y) + ':' + Math.round(R) + ':' + tone;
    var bx = O.x - R - 32, by = O.y - R - 42, bw = 2 * R + 64, bh = R + 72;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    o = o || {};
    var t = o.t || 0;
    g.save();
    /* 받침 그라운드 */
    g.strokeStyle = 'rgba(196,141,0,.35)';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(O.x - 16, O.y + 2); g.lineTo(O.x + R * 1.08, O.y + 2); g.stroke();

    /* 눈금 판 */
    g.beginPath();
    g.arc(O.x, O.y, R, -Math.PI / 2, 0, false);
    g.closePath();
    var gr = g.createRadialGradient(O.x, O.y, R * 0.1, O.x, O.y, R);
    gr.addColorStop(0, 'rgba(255,255,255,.72)');
    gr.addColorStop(1, 'rgba(226,243,255,.55)');
    g.fillStyle = gr;
    g.fill();

    g.beginPath();
    g.arc(O.x, O.y, R, 0, -Math.PI / 2, true);
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(8, R * 0.035); g.stroke();
    g.strokeStyle = 'rgba(255,197,61,.95)'; g.lineWidth = Math.max(4, R * 0.018); g.stroke();

    /* 5° 눈금 */
    for (var a = 0; a <= 90; a += 5) {
      var rad = a * Math.PI / 180;
      var sp = a % 30 === 0 || a === 45;
      var len = sp ? Math.max(9, R * 0.055) : Math.max(5, R * 0.03);
      var r1 = R - len;
      g.strokeStyle = sp ? 'rgba(196,141,0,.95)' : 'rgba(125,141,166,.6)';
      g.lineWidth = sp ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(O.x + Math.cos(rad) * r1, O.y - Math.sin(rad) * r1);
      g.lineTo(O.x + Math.cos(rad) * R, O.y - Math.sin(rad) * R);
      g.stroke();
    }
    /* 특수각 라벨 */
    [[30, '30°'], [45, '45°'], [60, '60°']].forEach(function (it) {
      var rad = it[0] * Math.PI / 180;
      var rr0 = R * 0.70;
      var on = Math.abs(angleDeg - it[0]) < 0.5;
      g.save();
      if (on) {
        g.beginPath(); g.fillStyle = 'rgba(255,197,61,.30)';
        g.arc(O.x + Math.cos(rad) * rr0, O.y - Math.sin(rad) * rr0, Math.max(12, R * 0.075), 0, Math.PI * 2); g.fill();
      }
      txt(g, it[1], O.x + Math.cos(rad) * rr0, O.y - Math.sin(rad) * rr0, clamp(R * 0.07, 9.5, 13), on ? '#8a6100' : 'rgba(79,100,132,.85)', on ? 900 : 800, 'center');
      g.restore();
    });
    txt(g, '0°', O.x + R * 0.97, O.y + 13, clamp(R * 0.06, 8.5, 11), DIM, 800, 'center');
    txt(g, '90°', O.x - 12, O.y - R - 6, clamp(R * 0.06, 8.5, 11), DIM, 800, 'center');
    g.restore();
      });
  }

  /* 대포 — O를 꼭짓점으로 각도만큼 기울인 포신 */
  function drawCannon(ctx, O, angleDeg, o) {
    o = o || {};
    var rec = o.recoil || 0;
    ctx.save();
    ctx.translate(O.x, O.y);
    ctx.rotate(-angleDeg * Math.PI / 180);
    var len = o.len || 40;
    /* 포신 — shadowBlur 대신 아래에 반투명 실루엣 한 겹 */
    ctx.fillStyle = 'rgba(31,71,110,.16)';
    rr(ctx, -4 - rec, -3, len, 13, 7); ctx.fill();
    var g = ctx.createLinearGradient(0, -7, 0, 7);
    g.addColorStop(0, '#5f7391'); g.addColorStop(0.5, '#3b4d68'); g.addColorStop(1, '#26364e');
    ctx.fillStyle = g;
    rr(ctx, -6 - rec, -6.5, len, 13, 7); ctx.fill();
    /* 포신 위 금빛 띠 */
    ctx.fillStyle = 'rgba(255,197,61,.95)';
    rr(ctx, len * 0.45 - rec, -6.5, len * 0.18, 13, 5); ctx.fill();
    /* 포구 */
    ctx.fillStyle = '#1f2c42';
    rr(ctx, len - 12 - rec, -8, 9, 16, 4); ctx.fill();
    ctx.restore();

    /* 바퀴·받침 */
    ctx.save();
    ctx.fillStyle = '#ffce5c';
    ctx.beginPath(); ctx.arc(O.x, O.y, Math.max(8, len * 0.22), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c48d00'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.fillStyle = '#fff7e0';
    ctx.arc(O.x, O.y, Math.max(3, len * 0.08), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* 각도에 맞춘 직각삼각형 (빗변을 사선으로) */
  function drawAimTriangle(ctx, O, Lpix, angleDeg, o) {
    o = o || {};
    if (angleDeg >= 89.5) {
      /* 90° — 밑변이 0으로 접히는 자리 */
      ctx.save();
      ctx.strokeStyle = 'rgba(156,186,220,.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(O.x, O.y - Lpix); ctx.stroke();
      ctx.restore();
      return null;
    }
    var rad = angleDeg * Math.PI / 180;
    var E = { x: O.x + Math.cos(rad) * Lpix, y: O.y - Math.sin(rad) * Lpix };
    var B = { x: E.x, y: O.y };
    var hl = o.highlight || {};
    var lw = 4.5;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(B.x, B.y); ctx.lineTo(E.x, E.y); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
    ctx.restore();
    function edge(p, q, key) {
      var on = !!hl[key];
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = on ? GOLD : (SIDE[key] || '#9cbaDC');
      ctx.globalAlpha = on ? 1 : 0.75;
      ctx.lineWidth = on ? 5.5 : 3.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      if (on) {
        /* 금빛 발광 — shadowBlur 대신 겹친 반투명 획 */
        ctx.strokeStyle = 'rgba(255,207,90,.26)'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,197,61,.40)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      ctx.restore();
    }
    edge(O, E, 'hyp'); edge(B, E, 'h'); edge(O, B, 'b');

    /* 직각 표시 */
    var ra = 9;
    ctx.save(); ctx.strokeStyle = 'rgba(79,100,132,.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(B.x - ra, B.y); ctx.lineTo(B.x - ra, B.y - ra); ctx.lineTo(B.x, B.y - ra); ctx.stroke();
    ctx.restore();

    /* 변 이름표 (수치는 특수각일 때만) */
    if (o.sides) {
      var size = o.labelSize || 12;
      var midHyp = { x: (O.x + E.x) / 2, y: (O.y + E.y) / 2 };
      var nx = Math.sin(rad), ny = Math.cos(rad);
      /* 빗변 라벨은 삼각형 바깥(위쪽)으로 */
      pillMath(ctx, '빗변', o.sides.hyp, midHyp.x - nx * 22, midHyp.y - ny * 22, size, !!hl.hyp);
      var midH = { x: B.x + 24, y: (B.y + E.y) / 2 };
      pillMath(ctx, '높이', o.sides.h, midH.x, midH.y, size, !!hl.h);
      var midB = { x: (O.x + B.x) / 2, y: O.y + 17 };
      pillMath(ctx, '밑변', o.sides.b, midB.x, midB.y, size, !!hl.b);
    }
    return { B: B, E: E };
  }

  function pillMath(ctx, name, val, x, y, size, on) {
    var label = name + ' ' + (val === undefined ? '' : val);
    var w = measure(ctx, label, size, 800) + 14;
    var h = size + 10;
    ctx.save();
    ctx.fillStyle = on ? '#fff4d2' : 'rgba(255,255,255,.92)';
    rr(ctx, x - w / 2, y - h / 2, w, h, 8); ctx.fill();
    ctx.strokeStyle = on ? GOLD : 'rgba(190,212,236,.95)';
    ctx.lineWidth = on ? 2 : 1.3;
    rr(ctx, x - w / 2, y - h / 2, w, h, 8); ctx.stroke();
    ctx.font = font(size, 800); ctx.fillStyle = '#22314a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }

  /* ==========================================================================
     측량 드론 장면
     ========================================================================== */
  function drawDrone(ctx, x, y, o) {
    o = o || {};
    var s = o.scale || 1;
    var t = o.t || 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (o.wobble) ctx.rotate(Math.sin(t * 40) * 0.12 * o.wobble);
    /* 그림자 */
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#22314a';
    ctx.beginPath(); ctx.ellipse(0, 26, 16, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    /* 프로펠러 */
    [['-20', '-12'], ['20', '-12']].forEach(function (p, i) {
      var px = parseInt(p[0], 10), py = parseInt(p[1], 10);
      ctx.strokeStyle = '#8aa0bb'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px * 0.45, py * 0.4); ctx.lineTo(px, py); ctx.stroke();
      ctx.save();
      ctx.translate(px, py);
      var sp = 0.5 + 0.5 * Math.abs(Math.sin(t * 20 + i));
      ctx.globalAlpha = 0.45 + 0.4 * sp;
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.fillStyle = '#5f7391'; ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = '#ffc53d'; ctx.arc(px, py, 1.5, 0, Math.PI * 2); ctx.fill();
    });
    /* 몸통 — shadowBlur 대신 아래에 반투명 실루엣 한 겹 */
    if (o.glow) { ctx.fillStyle = 'rgba(255,197,61,.22)'; rr(ctx, -22, -15, 44, 30, 14); ctx.fill(); }
    ctx.fillStyle = o.glow ? 'rgba(255,197,61,.38)' : 'rgba(31,71,110,.16)';
    rr(ctx, -15, -8, 34, 22, 11); ctx.fill();
    var g = ctx.createLinearGradient(0, -12, 0, 12);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbeafe');
    ctx.fillStyle = g;
    rr(ctx, -17, -11, 34, 22, 11); ctx.fill();
    ctx.strokeStyle = o.glow ? GOLD : '#a9c2dd'; ctx.lineWidth = 2;
    rr(ctx, -17, -11, 34, 22, 11); ctx.stroke();
    ctx.fillStyle = '#ffc53d';
    rr(ctx, -17, -2, 34, 4, 2); ctx.fill();
    /* 카메라 눈 */
    ctx.beginPath(); ctx.fillStyle = '#22314a'; ctx.arc(0, 3, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#7fd3ff'; ctx.arc(-1.4, 1.8, 1.6, 0, Math.PI * 2); ctx.fill();
    /* 램프 */
    ctx.beginPath(); ctx.fillStyle = (Math.sin(t * 5) > 0) ? '#ff8fa3' : '#ffd6dd'; ctx.arc(12, 3, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawGround(ctx, x0, x1, y) {
    var key = 'ground:' + Math.round(x0) + ',' + Math.round(x1) + ',' + Math.round(y);
    var bx = x0 - 6, by = y - 8, bw = (x1 - x0) + 12, bh = 24;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    g.save();
    g.strokeStyle = 'rgba(196,141,0,.45)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x0, y - 2.5); g.lineTo(x1, y - 2.5); g.stroke();
    for (var x = x0 + 10; x < x1; x += 22) {
      g.strokeStyle = 'rgba(196,141,0,.22)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x - 5, y + 8); g.stroke();
    }
    g.restore();
      });
  }

  function drawAngleArc(ctx, ox, oy, deg, r, label) {
    var rad = deg * Math.PI / 180;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,159,67,.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ox, oy, r, -rad, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,244,224,.90)';
    ctx.beginPath(); ctx.arc(ox, oy, r, -rad, 0); ctx.lineTo(ox, oy); ctx.closePath(); ctx.fill();
    var bis = rad / 2;
    var lx = ox + Math.cos(bis) * (r + 16), ly = oy - Math.sin(bis) * (r + 16);
    ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(lx, ly, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,159,67,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    txt(ctx, label, lx, ly + 0.5, 11.5, '#b35b00', 900, 'center');
    ctx.restore();
  }

  function drawLadderScene(ctx, L, o) {
    var key = 'ladder:' + [L.scene.x, L.sceneTop, L.scene.w, L.groundY, L.wall.x, L.wall.y, L.wall.w, L.wall.h, L.origin.x, L.origin.y, o.hyp, o.angle].map(Math.round).join(',') + ':' + (o.done ? 1 : 0) + ':' + (o.answerLabel || '') + ':' + (o.hypLabel || '');
    var bx = L.scene.x - 24, by = L.sceneTop - 54, bw = L.scene.w + 48, bh = L.groundY - L.sceneTop + 84;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    var w = L.wall;
    drawGround(g, L.scene.x, L.scene.x + L.scene.w, L.groundY);
    /* 벽 */
    g.save();
    shadow(g, 'rgba(31,71,110,.18)', 12, 5);
    var gr = g.createLinearGradient(w.x, w.y, w.x + w.w, w.y);
    gr.addColorStop(0, '#fff7e6'); gr.addColorStop(1, '#e9f3ff');
    g.fillStyle = gr;
    rr(g, w.x, w.y, w.w, w.h, 6); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(196,141,0,.55)'; g.lineWidth = 2;
    rr(g, w.x, w.y, w.w, w.h, 6); g.stroke();
    /* 벽돌 줄눈 */
    g.strokeStyle = 'rgba(160,186,214,.55)'; g.lineWidth = 1;
    for (var yy = w.y + 14; yy < w.y + w.h - 2; yy += 14) {
      g.beginPath(); g.moveTo(w.x + 2, yy); g.lineTo(w.x + w.w - 2, yy); g.stroke();
    }
    /* 꼭대기 금빛 캡 */
    g.fillStyle = '#ffc53d';
    rr(g, w.x - 3, w.y - 6, w.w + 6, 8, 4); g.fill();
    g.restore();

    /* 사다리 */
    var ox = L.origin.x, oy = L.origin.y;
    var tx = w.x, ty = w.y;
    g.save();
    var dx = tx - ox, dy = ty - oy, dl = Math.sqrt(dx * dx + dy * dy);
    var nx = -dy / dl, ny = dx / dl;
    var half = 5;
    g.strokeStyle = '#b8793a'; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ox + nx * half, oy + ny * half); g.lineTo(tx + nx * half, ty + ny * half); g.stroke();
    g.beginPath(); g.moveTo(ox - nx * half, oy - ny * half); g.lineTo(tx - nx * half, ty - ny * half); g.stroke();
    var rungs = 8;
    g.strokeStyle = '#d79a55'; g.lineWidth = 2.4;
    for (var i = 1; i < rungs; i++) {
      var k = i / rungs;
      var cx = ox + dx * k, cy = oy + dy * k;
      g.beginPath(); g.moveTo(cx + nx * half, cy + ny * half); g.lineTo(cx - nx * half, cy - ny * half); g.stroke();
    }
    g.restore();

    /* 사다리 길이 라벨 */
    var mx = (ox + tx) / 2 - nx * 16 - 2, my = (oy + ty) / 2 - ny * 16 - 4;
    var lab = o.hypLabel || (o.hyp + ' m');
    var lw = measure(g, lab, 11.5, 800) + 14;
    g.save();
    g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, mx - lw / 2, my - 11, lw, 22, 9); g.fill();
    g.strokeStyle = 'rgba(190,212,236,.95)'; g.lineWidth = 1.4; rr(g, mx - lw / 2, my - 11, lw, 22, 9); g.stroke();
    txt(g, lab, mx, my + 0.5, 11.5, INK, 800, 'center');
    g.restore();

    /* 각도 호 */
    drawAngleArc(g, ox, oy, o.angle, Math.min(o.angle <= 30 ? 42 : 30, 40), o.angle + '°');

    /* 완성 표시 — 드론이 맞으면 벽 꼭대기 수치 */
    if (o.done) {
      var lab2 = o.answerLabel || '';
      var tw = measure(g, lab2, 13, 900) + 16;
      g.save();
      g.fillStyle = '#fff8e1'; rr(g, w.x - tw / 2 + w.w / 2, w.y - 32, tw, 22, 10); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = 1.8; rr(g, w.x - tw / 2 + w.w / 2, w.y - 32, tw, 22, 10); g.stroke();
      txt(g, lab2, w.x + w.w / 2, w.y - 20.5, 13, '#8a6100', 900, 'center');
      g.restore();
    }
      });
  }

  function drawBuildingScene(ctx, L, o) {
    var key = 'bld:' + [L.scene.x, L.sceneTop, L.scene.w, L.groundY, L.wall.x, L.wall.y, L.wall.w, L.wall.h, L.origin.x, L.origin.y, o.dist, o.angle].map(Math.round).join(',') + ':' + (o.done ? 1 : 0) + ':' + (o.answerLabel || '') + ':' + (o.distLabel || '');
    var bx = L.scene.x - 24, by = L.sceneTop - 54, bw = L.scene.w + 48, bh = L.groundY - L.sceneTop + 84;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    var w = L.wall;
    drawGround(g, L.scene.x, L.scene.x + L.scene.w, L.groundY);
    g.save();
    shadow(g, 'rgba(31,71,110,.18)', 12, 5);
    var gr = g.createLinearGradient(w.x, w.y, w.x + w.w, w.y);
    gr.addColorStop(0, '#fff7e6'); gr.addColorStop(1, '#e6f1ff');
    g.fillStyle = gr;
    rr(g, w.x, w.y, w.w, w.h, 6); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(196,141,0,.55)'; g.lineWidth = 2;
    rr(g, w.x, w.y, w.w, w.h, 6); g.stroke();
    /* 창문 */
    var cols = Math.max(2, Math.floor(w.w / 18));
    var rows = Math.max(2, Math.floor(w.h / 24));
    var gw = w.w / cols, gh = w.h / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var wx = w.x + c * gw + gw * 0.22, wy = w.y + r * gh + gh * 0.24;
        g.fillStyle = (r + c) % 3 === 0 ? 'rgba(255,197,61,.45)' : 'rgba(125,211,252,.55)';
        rr(g, wx, wy, gw * 0.56, gh * 0.5, 2.5); g.fill();
      }
    }
    /* 지붕 캡 */
    g.fillStyle = '#ffc53d';
    rr(g, w.x - 3, w.y - 6, w.w + 6, 8, 4); g.fill();
    g.restore();

    /* 관측자 — 삼각대 망원경 */
    var ox = L.origin.x, oy = L.origin.y;
    g.save();
    g.strokeStyle = '#5f7391'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ox - 6, oy); g.lineTo(ox, oy - 20); g.lineTo(ox + 6, oy); g.stroke();
    g.translate(ox, oy - 22);
    g.rotate(-Math.PI * o.angle / 180);
    g.fillStyle = '#3b4d68';
    rr(g, -6, -4, 24, 8, 4); g.fill();
    g.fillStyle = GOLD;
    rr(g, 12, -4, 6, 8, 3); g.fill();
    g.restore();

    /* 시선 (점선) */
    g.save();
    g.strokeStyle = 'rgba(255,159,67,.85)'; g.lineWidth = 2; g.setLineDash([5, 5]);
    g.beginPath(); g.moveTo(ox, oy - 22); g.lineTo(w.x, w.y); g.stroke();
    g.setLineDash([]);
    g.restore();

    /* 거리 라벨 */
    var mid = (ox + w.x) / 2;
    var lab = o.distLabel || (o.dist + ' m');
    var lw = measure(g, lab, 11.5, 800) + 14;
    g.save();
    g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, mid - lw / 2, oy + 8, lw, 22, 9); g.fill();
    g.strokeStyle = 'rgba(190,212,236,.95)'; g.lineWidth = 1.4; rr(g, mid - lw / 2, oy + 8, lw, 22, 9); g.stroke();
    txt(g, lab, mid, oy + 19.5, 11.5, INK, 800, 'center');
    g.restore();

    drawAngleArc(g, ox, oy, o.angle, 38, o.angle + '°');

    if (o.done) {
      var lab2 = o.answerLabel || '';
      var tw = measure(g, lab2, 13, 900) + 16;
      g.save();
      g.fillStyle = '#fff8e1'; rr(g, w.x + w.w / 2 - tw / 2, w.y - 32, tw, 22, 10); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = 1.8; rr(g, w.x + w.w / 2 - tw / 2, w.y - 32, tw, 22, 10); g.stroke();
      txt(g, lab2, w.x + w.w / 2, w.y - 20.5, 13, '#8a6100', 900, 'center');
      g.restore();
    }
      });
  }

  function drawRail(ctx, rail, o) {
    o = o || {};
    var key = 'rail:' + [rail.x, rail.y, rail.w, rail.h].map(Math.round).join(',') + ':' + Math.round(o.pxPerM * 100) + ':' + (o.maxN || 0) + ':' + (o.stepM || 1);
    var bx = rail.x - 8, by = rail.y - 24, bw = rail.w + 26, bh = rail.h + 34;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    o = o || {};
    var cx = rail.x + rail.w / 2;
    g.save();
    /* 트랙 */
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = Math.max(8, rail.w * 0.22); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, rail.y + 6); g.lineTo(cx, rail.y + rail.h); g.stroke();
    g.strokeStyle = 'rgba(125,141,166,.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx, rail.y + 6); g.lineTo(cx, rail.y + rail.h); g.stroke();
    /* 눈금 */
    var stepM = o.stepM || 1;
    for (var m = 0; m <= o.maxN; m += stepM) {
      var y = rail.y + rail.h - m * o.pxPerM;
      if (y < rail.y + 2) break;
      var big = m % 5 === 0;
      g.strokeStyle = big ? 'rgba(79,100,132,.75)' : 'rgba(125,141,166,.45)';
      g.lineWidth = big ? 1.8 : 1.1;
      g.beginPath(); g.moveTo(cx - rail.w * 0.22, y); g.lineTo(cx + rail.w * 0.20, y); g.stroke();
      if (big && m % 10 === 0 || m === o.maxN) {
        txt(g, String(m), cx + rail.w * 0.26, y, clamp(rail.w * 0.14, 8.5, 11), SOFT, 800, 'left');
      }
    }
    g.restore();
      });
  }

  function drawSqrtBtn(ctx, r, o) {
    o = o || {};
    var key = 'sqrt:' + (o.on ? 1 : 0) + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    var bx = r.x - 16, by = r.y - 16, bw = r.w + 32, bh = r.h + 34;
    blit(ctx, key, bx, by, bw, bh, function (g) {
    o = o || {};
    var on = !!o.on;
    g.save();
    shadow(g, on ? 'rgba(224,163,0,.30)' : 'rgba(31,71,110,.12)', 10, 3);
    var gr = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (on) { gr.addColorStop(0, '#ffe98f'); gr.addColorStop(1, '#ffc53d'); }
    else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f3f9ff'); }
    g.fillStyle = gr;
    rr(g, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.34)); g.fill();
    noShadow(g);
    g.strokeStyle = on ? '#d99a00' : 'rgba(190,212,236,.95)'; g.lineWidth = on ? 2.4 : 1.8;
    rr(g, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.34)); g.stroke();
    txt(g, '× √3', r.x + r.w / 2, r.y + r.h / 2 + 0.5, Math.min(r.h * 0.42, 15), on ? '#3a2500' : SOFT, 900, 'center');
    g.restore();
      });
  }

  /* ==========================================================================
     표적 판정 판 (pick)
     ========================================================================== */
  function drawPlate(ctx, r, o) {
    o = o || {};
    var t = o.t || 0, shake = o.shake || 0;
    var key = 'plate:' + (o.state || 'idle') + ':' + o.v + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    var bx = r.x - 22, by = r.y - 20, bw = r.w + 44, bh = r.h + 34;
    ctx.save();
    if (shake > 0) ctx.translate(Math.sin(t * 60) * shake * 7, 0);   /* 흔들림은 캐시 밖 ctx 변환으로 */
    blit(ctx, key, bx, by, bw, bh, function (g) {
    o = o || {};
    var state = o.state || 'idle';   /* idle | ok | bad | done */
    g.save();
    shadow(g, 'rgba(31,71,110,.16)', 12, 4);
    var gr = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (state === 'ok') { gr.addColorStop(0, '#f4fff9'); gr.addColorStop(1, '#dff8ea'); }
    else if (state === 'bad') { gr.addColorStop(0, '#fff6f8'); gr.addColorStop(1, '#ffe3e9'); }
    else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f1f8ff'); }
    g.fillStyle = gr;
    rr(g, r.x + r.h * 0.34, r.y, r.w - r.h * 0.34, r.h, Math.min(16, r.h * 0.36)); g.fill();
    noShadow(g);
    g.strokeStyle = state === 'ok' ? 'rgba(47,191,106,.9)' : (state === 'bad' ? 'rgba(226,87,111,.9)' : 'rgba(190,212,236,.95)');
    g.lineWidth = state === 'idle' ? 2 : 3;
    rr(g, r.x + r.h * 0.34, r.y, r.w - r.h * 0.34, r.h, Math.min(16, r.h * 0.36)); g.stroke();

    /* 왼쪽 원형 표적 */
    var cx = r.x + r.h * 0.42, cy = r.y + r.h / 2, rad = r.h * 0.42;
    g.beginPath(); g.fillStyle = '#ffd166'; g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.fillStyle = '#fff'; g.arc(cx, cy, rad * 0.68, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.fillStyle = state === 'ok' ? GREEN : (state === 'bad' ? RED : '#ff9f9f'); g.arc(cx, cy, rad * 0.38, 0, Math.PI * 2); g.fill();

    drawMath(g, o.v, r.x + r.h * 0.34 + (r.w - r.h * 0.34) / 2, r.y + r.h * 0.5, Math.min(r.h * 0.42, 20), {
      maxW: r.w - r.h * 0.34 - 16, color: INK
    });
    g.restore();
      });
    ctx.restore();
  }

  function drawBossStrip(ctx, r, o) {
    o = o || {};
    var nm = o.name || '측량 보스';
    var mx = o.max || 3, hp0 = o.hp === undefined ? mx : o.hp;
    var key = 'boss:' + nm + ':' + mx + ':' + hp0 + ':' + Math.round(r.w) + 'x' + Math.round(r.h);
    blit(ctx, key, r.x - 16, r.y - 16, r.w + 32, r.h + 36, function (g) {
    o = o || {};
    g.save();
    shadow(g, 'rgba(226,87,111,.16)', 10, 3);
    g.fillStyle = 'rgba(255,255,255,.94)';
    rr(g, r.x, r.y, r.w, r.h, 12); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(255,208,217,.95)'; g.lineWidth = 1.6;
    rr(g, r.x, r.y, r.w, r.h, 12); g.stroke();
    txt(g, '◆', r.x + 12, r.y + r.h / 2, clamp(r.h * 0.42, 11, 15), RED, 900, 'left');
    txt(g, o.name || '측량 보스', r.x + 28, r.y + r.h / 2, clamp(r.h * 0.40, 11, 14), '#a3344a', 900, 'left');
    var n = o.max || 3, hp = o.hp === undefined ? n : o.hp;
    var dx = r.x + r.w - 12;
    for (var i = n - 1; i >= 0; i--) {
      var on = i < hp;
      g.save();
      g.translate(dx - (n - 1 - i) * (clamp(r.h * 0.36, 12, 16) + 3), r.y + r.h / 2);
      g.rotate(Math.PI / 4);
      g.fillStyle = on ? RED : '#e6edf5';
      rr(g, -4.5, -4.5, 9, 9, 2); g.fill();
      g.restore();
    }
    g.restore();
      });
    if (o.hit > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(226,87,111,' + (o.hit * 0.25).toFixed(3) + ')';
      rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.restore();
    }
  }

  /* ==========================================================================
     타이틀 미리보기
     ========================================================================== */
  function drawTitle(ctx, w, h, t) {
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    /* 하늘 배경 */
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9edcff'); g.addColorStop(0.55, '#dff3ff'); g.addColorStop(1, '#fff6e0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    /* 구름 */
    for (var i = 0; i < 4; i++) {
      var cx = ((i * 0.27 + (t * 0.012 + i * 0.13)) % 1.2 - 0.1) * w;
      var cy = h * (0.16 + 0.14 * (i % 2)) + Math.sin(t + i) * 4;
      cloud(ctx, cx, cy, w * 0.10 + i * 2);
    }
    /* 사선 레이 */
    var O = { x: w * 0.16, y: h * 0.86 };
    var R = Math.min(w * 0.7, h * 0.72);
    var ang = 38 + Math.sin(t * 0.7) * 16;
    /* 각도 눈금 */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(O.x, O.y, R * 0.92, 0, -Math.PI / 2, true); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,197,61,.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(O.x, O.y, R * 0.92, 0, -Math.PI / 2, true); ctx.stroke();
    ctx.restore();

    /* 삼각형 */
    var rad = ang * Math.PI / 180;
    var Lp = R * 0.62;
    var E = { x: O.x + Math.cos(rad) * Lp, y: O.y - Math.sin(rad) * Lp };
    var B = { x: E.x, y: O.y };
    ctx.save();
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(B.x, B.y); ctx.lineTo(E.x, E.y); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fill();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(E.x, E.y); ctx.stroke();
    ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(B.x, E.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    ctx.strokeStyle = '#4ecb71'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    ctx.restore();

    /* 사선과 표적 */
    var tx = O.x + Math.cos(rad) * R * 0.92, ty = O.y - Math.sin(rad) * R * 0.92;
    var r = Math.max(18, w * 0.075);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.restore();
    /* 표적 */
    ctx.save(); ctx.translate(tx, ty);
    shadow(ctx, 'rgba(31,71,110,.22)', 12, 5);
    ctx.beginPath(); ctx.fillStyle = '#ffd166'; ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    noShadow(ctx);
    ctx.beginPath(); ctx.fillStyle = '#ffffff'; ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#ff9f9f'; ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#fffdf6'; ctx.arc(0, 0, r * 0.50, 0, Math.PI * 2); ctx.fill();
    drawMath(ctx, '1/2', 0, 0, r * 0.55, { color: '#22314a' });
    ctx.restore();

    /* 대포 */
    drawCannon(ctx, O, ang, { len: Math.max(26, w * 0.1) });
    /* 드론 */
    drawDrone(ctx, w * 0.82, h * 0.24 + Math.sin(t * 1.4) * 6, { t: t, scale: Math.max(0.7, w / 300), glow: true });

    /* 레버 조그 — 좁은 미리보기 캔버스에서도 오른쪽으로 잘리지 않게 폭을 캔버스 안에 맞춘다 */
    ctx.save();
    var lw = Math.max(34, Math.min(56, w * 0.20));
    var lr = { x: w - lw - Math.max(6, w * 0.05), y: h * 0.52, w: lw, h: Math.max(66, Math.min(h * 0.24, 96)) };
    drawLever(ctx, lr, { labels: ['sin', 'cos', 'tan'], pos: 1 + Math.sin(t * 0.7) * 1, alpha: 0.95 });
    ctx.restore();
    ctx.restore();
  }

  function cloud(ctx, cx, cy, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.55, cy + r * 0.12, r * 0.42, 0, Math.PI * 2);
    ctx.arc(cx - r * 0.55, cy + r * 0.16, r * 0.38, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.1, cy + r * 0.24, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  global.ArtT = {
    INK: INK, SOFT: SOFT, DIM: DIM, GOLD: GOLD, GOLD_D: GOLD_D,
    GREEN: GREEN, AMBER: AMBER, RED: RED, SKY: SKY, TEAL: TEAL, VIOLET: VIOLET, SIDE: SIDE,
    load: load, layout: layout, cardRects: cardRects,
    clamp: clamp, lerp: lerp, rr: rr, txt: txt, mtx: mtx, measure: measure,
    mathWidth: mathWidth, drawMath: drawMath, fitText: fitText,
    shadow: shadow, noShadow: noShadow,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader, plaque: plaque,
    drawCard: drawCard, drawLever: drawLever, drawFormula: drawFormula,
    drawTriangle: drawTriangle, drawTarget: drawTarget, drawDial: drawDial,
    drawCannon: drawCannon, drawAimTriangle: drawAimTriangle, pillMath: pillMath,
    drawDrone: drawDrone, drawGround: drawGround, drawAngleArc: drawAngleArc,
    drawLadderScene: drawLadderScene, drawBuildingScene: drawBuildingScene,
    drawRail: drawRail, drawSqrtBtn: drawSqrtBtn, drawPlate: drawPlate,
    drawBossStrip: drawBossStrip, drawTitle: drawTitle, cacheStats: cacheStats
  };
})(window);
