/* ==========================================================================
   arcade/g3/unit1-real/js/art.js — 캔버스 그림 (배경·벨트·카드·광차·드릴·밸브)
   · √ 기호는 직접 그려 360px에서도 잘리지 않게 한다 (grade3-plan 3.1 구현 메모)
   · 분수는 위아래로 쌓아 그리고, 위첨자 ² 는 작게 올린다
   ========================================================================== */
(function (global) {
  'use strict';

  var C = {
    ink: '#22314a', soft: '#4f6484', dim: '#7d8da6',
    cream: '#fff6e2', cream2: '#ffe9c4', cream3: '#ffe0ad',
    wood: '#c2823f', woodD: '#8d5423', woodL: '#e0aa6a',
    metal: '#93a2b6', metalD: '#5a6779', metalL: '#ccd8e6',
    amber: '#ffc53d', amberD: '#e09a00', amberL: '#ffe9a8',
    mint: '#37c08a', mintL: '#a9f0d3',
    rose: '#ef6f86', roseL: '#ffc9d3',
    sky: '#4dabf7', skyL: '#cbe8ff',
    violet: '#8f7cf0', violetL: '#d8d2ff',
    white: '#ffffff', glass: '#eaf6ff'
  };

  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function withShadow(ctx, on, fn, blur, oy, col) {
    ctx.save();
    if (on) {
      ctx.shadowColor = col || 'rgba(60,40,20,.28)';
      ctx.shadowBlur = blur || 14;
      ctx.shadowOffsetY = oy === undefined ? 6 : oy;
    }
    fn();
    ctx.restore();
  }

  /* ======================================================= 수학 표기 렌더러 */
  function splitFrac(str) {
    var depth = 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === '/' && depth === 0) return [str.slice(0, i), str.slice(i + 1)];
    }
    return null;
  }

  function parse(str) {
    var items = [], i = 0;
    var supMap = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
    while (i < str.length) {
      var ch = str[i];
      if (ch === '√') {
        i++;
        var inner;
        if (str[i] === '(') {
          var depth = 0, j = i;
          for (; j < str.length; j++) {
            if (str[j] === '(') depth++;
            else if (str[j] === ')') { depth--; if (depth === 0) break; }
          }
          inner = str.slice(i + 1, j);
          i = j + 1;
        } else {
          var k = i;
          if (str[k] === '√') { /* √√ 드물다 */ }
          while (k < str.length && /[0-9A-Za-z.]/.test(str[k])) k++;
          inner = str.slice(i, k);
          i = k;
        }
        items.push({ t: 'rad', items: parse(inner) });
      } else if (supMap[ch]) {
        items.push({ t: 'sup', s: ch });
        i++;
      } else {
        var s = '';
        while (i < str.length && str[i] !== '√' && !supMap[str[i]]) { s += str[i]; i++; }
        items.push({ t: 'txt', s: s });
      }
    }
    return items;
  }

  function fontOf(size, weight) {
    return (weight || 800) + ' ' + size + 'px "Pretendard","Noto Sans KR",-apple-system,"Segoe UI",system-ui,sans-serif';
  }

  function itemWidth(ctx, it, size) {
    if (it.t === 'txt') { ctx.font = fontOf(size); return ctx.measureText(it.s).width; }
    if (it.t === 'sup') { ctx.font = fontOf(size * 0.62); return ctx.measureText(it.s).width; }
    if (it.t === 'rad') {
      var w = 0;
      it.items.forEach(function (c) { w += itemWidth(ctx, c, size); });
      return size * 0.34 + w + size * 0.05;
    }
    return 0;
  }

  function widthOf(ctx, items, size) {
    var w = 0;
    items.forEach(function (it) { w += itemWidth(ctx, it, size); });
    return w;
  }

  function drawItems(ctx, items, x, baseline, size, color) {
    var cx = x;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    items.forEach(function (it) {
      if (it.t === 'txt') {
        ctx.font = fontOf(size);
        ctx.fillStyle = color;
        ctx.fillText(it.s, cx, baseline);
        cx += ctx.measureText(it.s).width;
      } else if (it.t === 'sup') {
        var ss = size * 0.62;
        ctx.font = fontOf(ss);
        ctx.fillStyle = color;
        ctx.fillText(it.s, cx, baseline - size * 0.44);
        cx += ctx.measureText(it.s).width;
      } else if (it.t === 'rad') {
        var innerW = widthOf(ctx, it.items, size);
        var hookW = size * 0.30;
        var top = baseline - size * 0.82;
        var lw = Math.max(1.4, size * 0.065);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + size * 0.02, baseline - size * 0.20);
        ctx.lineTo(cx + hookW * 0.42, baseline - size * 0.10);
        ctx.lineTo(cx + hookW * 0.78, baseline + size * 0.02);
        ctx.lineTo(cx + hookW, top);
        ctx.lineTo(cx + hookW + innerW + size * 0.05, top);
        ctx.stroke();
        ctx.restore();
        drawItems(ctx, it.items, cx + hookW, baseline, size, color);
        cx += hookW + innerW + size * 0.05;
      }
    });
  }

  /* 공개: 수학 문자열을 (x,y) 중심에 그린다. align: 'center' | 'left' */
  function math(ctx, str, x, y, size, color, weight, align) {
    str = String(str === undefined || str === null ? '' : str);
    var f = splitFrac(str);
    ctx.save();
    if (f) {
      var num = parse(f[0]), den = parse(f[1]);
      var nw = widthOf(ctx, num, size), dw = widthOf(ctx, den, size);
      var bw = Math.max(nw, dw) + size * 0.18;
      var barY = y + size * 0.06;
      var left = (align === 'left') ? x : x - bw / 2;
      drawItems(ctx, num, left + (bw - nw) / 2, barY - size * 0.20, size, color);
      drawItems(ctx, den, left + (bw - dw) / 2, barY + size * 0.72, size, color);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.6, size * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(left, barY);
      ctx.lineTo(left + bw, barY);
      ctx.stroke();
      ctx.restore();
      return bw;
    }
    var items = parse(str);
    var w = widthOf(ctx, items, size);
    drawItems(ctx, items, (align === 'left') ? x : x - w / 2, y + size * 0.36, size, color);
    ctx.restore();
    return w;
  }

  function mathWidth(ctx, str, size) {
    var f = splitFrac(String(str));
    if (f) {
      var nw = widthOf(ctx, parse(f[0]), size), dw = widthOf(ctx, parse(f[1]), size);
      return Math.max(nw, dw) + size * 0.18;
    }
    return widthOf(ctx, parse(String(str)), size);
  }

  /* 카드 안에 들어가도록 크기를 줄인다 */
  function fitMath(ctx, str, maxW, maxH) {
    var size = Math.min(maxH * 1.05, maxW * 0.62);
    for (var i = 0; i < 24; i++) {
      var w = mathWidth(ctx, str, size);
      var h = String(str).indexOf('/') >= 0 ? size * 2.1 : size * 1.15;
      if (w <= maxW && h <= maxH) break;
      size *= 0.92;
    }
    return size;
  }

  /* ================================================================ 배경 */
  function rockLump(ctx, x, y, w, h, c1, c2) {
    var g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function lantern(ctx, x, y, s, glow) {
    ctx.save();
    var g = ctx.createRadialGradient(x, y + s * 1.1, s * 0.1, x, y + s * 1.1, s * 2.6);
    g.addColorStop(0, 'rgba(255,214,120,' + (0.42 * glow) + ')');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + s * 1.1, s * 2.6, 0, Math.PI * 2); ctx.fill();
    /* 매단 줄 */
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath(); ctx.moveTo(x, y - s * 1.5); ctx.lineTo(x, y); ctx.stroke();
    /* 몸통 */
    ctx.fillStyle = '#7d4c22';
    rr(ctx, x - s * 0.62, y, s * 1.24, s * 1.5, s * 0.24); ctx.fill();
    ctx.fillStyle = 'rgba(255,231,150,.95)';
    rr(ctx, x - s * 0.44, y + s * 0.16, s * 0.88, s * 1.05, s * 0.18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    rr(ctx, x - s * 0.26, y + s * 0.3, s * 0.3, s * 0.62, s * 0.1); ctx.fill();
    /* 위 뚜껑 */
    ctx.fillStyle = '#5d3617';
    rr(ctx, x - s * 0.5, y - s * 0.28, s * 1.0, s * 0.36, s * 0.12); ctx.fill();
    ctx.restore();
  }

  function crystal(ctx, x, y, s, col) {
    ctx.save();
    ctx.translate(x, y);
    var g = ctx.createLinearGradient(-s * 0.5, -s, s * 0.5, s * 0.4);
    g.addColorStop(0, col || '#ffe9a8'); g.addColorStop(0.55, '#ffcf5c'); g.addColorStop(1, '#e09a00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.52, -s * 0.18);
    ctx.lineTo(s * 0.34, s * 0.7);
    ctx.lineTo(-s * 0.34, s * 0.7);
    ctx.lineTo(-s * 0.52, -s * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, s * 0.55); ctx.stroke();
    ctx.restore();
  }

  function beam(ctx, x, y, w, h) {
    var g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#9c6128'); g.addColorStop(0.35, '#d09a5c'); g.addColorStop(0.62, '#b97a3c'); g.addColorStop(1, '#8d5423');
    ctx.fillStyle = g;
    rr(ctx, x, y, w, h, Math.min(w, h) * 0.28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,52,18,.28)'; ctx.lineWidth = 1;
    for (var i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w * i / 3, y + 3);
      ctx.lineTo(x + w * i / 3, y + h - 3);
      ctx.stroke();
    }
    /* 볼트 */
    ctx.fillStyle = '#6d4a29';
    var rr2 = Math.max(1.5, Math.min(w, h) * 0.12);
    ctx.beginPath(); ctx.arc(x + w * 0.16, y + h * 0.5, rr2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.84, y + h * 0.5, rr2, 0, Math.PI * 2); ctx.fill();
  }

  /* 배경을 오프스크린 캔버스에 한 번 그린다 */
  function paintBackground(w, h) {
    var cv = document.createElement('canvas');
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);

    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe9bd');
    g.addColorStop(0.42, '#ffe2ae');
    g.addColorStop(0.72, '#f9d49b');
    g.addColorStop(1, '#eec489');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    /* 위쪽 하늘 구멍 */
    var sky = ctx.createRadialGradient(w * 0.5, -h * 0.02, 0, w * 0.5, h * 0.06, w * 0.44);
    sky.addColorStop(0, '#bfe6ff'); sky.addColorStop(0.6, '#d9f0ff'); sky.addColorStop(1, 'rgba(217,240,255,0)');
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.01, w * 0.44, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    /* 구름 덩어리 테두리 */
    var lumps = [
      [-0.03, 0.10, 0.20, 0.10], [1.03, 0.08, 0.22, 0.11],
      [-0.02, 0.34, 0.15, 0.12], [1.02, 0.36, 0.16, 0.13],
      [0.06, 0.60, 0.13, 0.10], [0.94, 0.62, 0.14, 0.11],
      [0.12, 0.90, 0.20, 0.10], [0.88, 0.92, 0.20, 0.10],
      [0.5, 0.02, 0.30, 0.06]
    ];
    lumps.forEach(function (L, i) {
      rockLump(ctx, w * L[0], h * L[1], w * L[2], h * L[3],
        i % 2 ? 'rgba(255,250,236,.95)' : 'rgba(255,244,220,.92)',
        'rgba(240,213,170,.75)');
    });

    /* 나무 기둥 */
    beam(ctx, w * 0.055, h * 0.12, w * 0.045, h * 0.78);
    beam(ctx, w * 0.90, h * 0.14, w * 0.045, h * 0.76);
    beam(ctx, w * 0.05, h * 0.10, w * 0.40, h * 0.035);
    beam(ctx, w * 0.55, h * 0.10, w * 0.40, h * 0.035);

    /* 매달린 램프 */
    lantern(ctx, w * 0.075, h * 0.215, Math.min(w, h) * 0.030, 1);
    lantern(ctx, w * 0.925, h * 0.30, Math.min(w, h) * 0.028, 0.9);
    lantern(ctx, w * 0.5, h * 0.075, Math.min(w, h) * 0.022, 0.7);

    /* 바닥 자갈 */
    for (var i = 0; i < 9; i++) {
      var px = w * (0.06 + 0.11 * i), py = h * (0.965 - (i % 3) * 0.012);
      rockLump(ctx, px, py, w * 0.045, h * 0.022, '#f3d7ac', '#e2bb87');
    }
    /* 수정 */
    crystal(ctx, w * 0.055, h * 0.83, Math.min(w, h) * 0.05);
    crystal(ctx, w * 0.955, h * 0.86, Math.min(w, h) * 0.045);
    crystal(ctx, w * 0.12, h * 0.88, Math.min(w, h) * 0.032);

    /* 먼지 입자 */
    for (var p = 0; p < 26; p++) {
      var dx = (p * 137.5) % w, dy = (p * 91.7) % h;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.10 + (p % 5) * 0.03) + ')';
      ctx.beginPath(); ctx.arc(dx, dy, 1 + (p % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
    }

    /* 가장자리 비네트 */
    var vg = ctx.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.28, w / 2, h * 0.5, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(120,70,20,0)');
    vg.addColorStop(1, 'rgba(120,70,20,.20)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    return cv;
  }

  /* ================================================================ 벨트 */
  function belt(ctx, x, y, w, h, t, speed) {
    ctx.save();
    /* 그림자 */
    ctx.fillStyle = 'rgba(120,80,30,.18)';
    rr(ctx, x + 3, y + h * 0.5, w, h * 0.9, h * 0.4); ctx.fill();
    /* 벨트 몸통 */
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#5d4a3a'); g.addColorStop(0.45, '#3f3128'); g.addColorStop(1, '#2c211a');
    ctx.fillStyle = g;
    rr(ctx, x, y, w, h, h * 0.34); ctx.fill();
    /* 움직이는 홈 */
    ctx.save();
    rr(ctx, x, y, w, h, h * 0.34); ctx.clip();
    var off = ((t * (speed || 40)) % 36);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    for (var i = -1; i < w / 36 + 2; i++) {
      ctx.fillRect(x + i * 36 + off, y + 2, 8, h - 4);
    }
    ctx.restore();
    /* 상단 하이라이트 */
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    rr(ctx, x + 4, y + 2, w - 8, h * 0.16, h * 0.08); ctx.fill();
    /* 롤러 */
    var n = Math.max(3, Math.round(w / 110));
    for (var k = 0; k <= n; k++) {
      var rx = x + (w * k) / n;
      ctx.fillStyle = '#7f8ea3';
      ctx.beginPath(); ctx.arc(rx, y + h / 2, h * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8c6d6';
      ctx.beginPath(); ctx.arc(rx, y + h / 2, h * 0.40, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a6779';
      ctx.beginPath(); ctx.arc(rx, y + h / 2, h * 0.16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* ================================================================ 카드 */
  function card(ctx, x, y, w, h, text, opt) {
    opt = opt || {};
    ctx.save();
    ctx.translate(x, y);
    if (opt.rot) ctx.rotate(opt.rot);
    var s = opt.scale === undefined ? 1 : opt.scale;
    ctx.scale(s, s);
    w = w / s; h = h / s;
    var L = -w / 2, T = -h / 2;

    if (opt.glow) {
      ctx.save();
      ctx.shadowColor = opt.glowColor || 'rgba(255,197,61,.85)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      rr(ctx, L, T, w, h, Math.min(18, w * 0.16)); ctx.fill();
      ctx.restore();
    }

    /* 그림자 + 테두리 */
    withShadow(ctx, true, function () {
      var bg = ctx.createLinearGradient(L, T, L, T + h);
      bg.addColorStop(0, '#fffdf6');
      bg.addColorStop(0.55, '#fff7e6');
      bg.addColorStop(1, '#ffeecd');
      ctx.fillStyle = bg;
      rr(ctx, L, T, w, h, Math.min(18, w * 0.16)); ctx.fill();
    }, 16, 8);

    /* 테두리 */
    ctx.lineWidth = Math.max(2, w * 0.028);
    ctx.strokeStyle = opt.stroke || '#e6b96a';
    rr(ctx, L, T, w, h, Math.min(18, w * 0.16)); ctx.stroke();

    /* 나무 모서리 장식 */
    ctx.fillStyle = 'rgba(196,140,70,.55)';
    var cw = Math.min(10, w * 0.07);
    [[L + 3, T + 3], [L + w - cw - 3, T + 3], [L + 3, T + h - cw - 3], [L + w - cw - 3, T + h - cw - 3]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0] + cw / 2, p[1] + cw / 2, cw * 0.34, 0, Math.PI * 2); ctx.fill();
    });

    /* 상단 라벨 */
    if (opt.tag) {
      ctx.fillStyle = 'rgba(34,49,74,.10)';
      rr(ctx, L + w * 0.12, T + h * 0.06, w * 0.76, h * 0.16, 6); ctx.fill();
      ctx.fillStyle = C.soft;
      ctx.font = '800 ' + Math.max(9, Math.min(13, w * 0.075)) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opt.tag, 0, T + h * 0.14);
      ctx.textAlign = 'left';
    }

    var maxW = w * 0.78, maxH = h * (opt.tag ? 0.46 : 0.56);
    var size = fitMath(ctx, text, maxW, maxH);
    math(ctx, text, 0, T + h * (opt.tag ? 0.60 : 0.5), size, opt.color || C.ink, 900, 'center');

    if (opt.sub) {
      ctx.fillStyle = C.dim;
      ctx.font = '700 ' + Math.max(8, Math.min(12, w * 0.07)) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opt.sub, 0, T + h * 0.86);
      ctx.textAlign = 'left';
    }
    if (opt.stamp === 'ok') {
      var sr = Math.min(w * 0.105, h * 0.16);
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(w * 0.33, h * 0.33, sr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.mint; ctx.lineWidth = Math.max(2.6, sr * 0.28);
      ctx.beginPath(); ctx.arc(w * 0.33, h * 0.33, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.33 - sr * 0.45, h * 0.33); ctx.lineTo(w * 0.33 - sr * 0.1, h * 0.33 + sr * 0.38);
      ctx.lineTo(w * 0.33 + sr * 0.5, h * 0.33 - sr * 0.4);
      ctx.stroke();
      ctx.restore();
    }
    if (opt.stamp === 'bad') {
      var br = Math.min(w * 0.10, h * 0.15);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath(); ctx.arc(w * 0.33, h * 0.33, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.rose; ctx.lineWidth = Math.max(2.4, br * 0.28);
      ctx.beginPath(); ctx.arc(w * 0.33, h * 0.33, br, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.33 - br * 0.4, h * 0.33 - br * 0.4); ctx.lineTo(w * 0.33 + br * 0.4, h * 0.33 + br * 0.4);
      ctx.moveTo(w * 0.33 + br * 0.4, h * 0.33 - br * 0.4); ctx.lineTo(w * 0.33 - br * 0.4, h * 0.33 + br * 0.4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ================================================================ 광차 */
  function cart(ctx, x, y, s, label, opt) {
    opt = opt || {};
    ctx.save();
    ctx.translate(x, y);
    if (opt.rot) ctx.rotate(opt.rot);
    var w = s * 1.95, h = s * 1.15;

    /* 차대 */
    ctx.fillStyle = '#6d4a29';
    rr(ctx, -w * 0.42, h * 0.28, w * 0.84, s * 0.16, s * 0.06); ctx.fill();

    /* 바퀴 (뒤쪽) */
    var wy = h * 0.44;
    [-w * 0.30, w * 0.30].forEach(function (wx) {
      ctx.fillStyle = '#3f4c5e';
      ctx.beginPath(); ctx.arc(wx, wy, s * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fb0c4';
      ctx.beginPath(); ctx.arc(wx, wy, s * 0.23, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a6779'; ctx.lineWidth = Math.max(1, s * 0.055);
      ctx.beginPath(); ctx.moveTo(wx - s * 0.18, wy); ctx.lineTo(wx + s * 0.18, wy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx, wy - s * 0.18); ctx.lineTo(wx, wy + s * 0.18); ctx.stroke();
    });

    /* 몸통 */
    withShadow(ctx, true, function () {
      var g = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.35);
      g.addColorStop(0, '#e8b477'); g.addColorStop(0.4, '#c2823f'); g.addColorStop(1, '#8d5423');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h * 0.52);
      ctx.lineTo(w / 2, -h * 0.52);
      ctx.lineTo(w * 0.41, h * 0.30);
      ctx.lineTo(-w * 0.41, h * 0.30);
      ctx.closePath();
      ctx.fill();
    }, 10, 5);

    /* 위 테두리 */
    ctx.fillStyle = '#a86b32';
    rr(ctx, -w * 0.52, -h * 0.60, w * 1.04, h * 0.16, s * 0.07); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    rr(ctx, -w * 0.50, -h * 0.585, w * 1.0, h * 0.05, s * 0.03); ctx.fill();
    /* 나무 결 */
    ctx.strokeStyle = 'rgba(90,52,18,.25)'; ctx.lineWidth = 1;
    [-0.18, 0.02, 0.2].forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.40, h * f); ctx.lineTo(w * 0.39, h * f - h * 0.03);
      ctx.stroke();
    });
    /* 금속 리벳 */
    ctx.fillStyle = '#7f8ea3';
    [-0.44, 0, 0.44].forEach(function (f) {
      ctx.beginPath(); ctx.arc(w * f, -h * 0.52, s * 0.055, 0, Math.PI * 2); ctx.fill();
    });

    /* 실린 수정 */
    if (opt.load) {
      crystal(ctx, -w * 0.20, -h * 0.68, s * 0.34);
      crystal(ctx, w * 0.18, -h * 0.72, s * 0.30);
      crystal(ctx, 0, -h * 0.80, s * 0.26);
    }

    /* 값 라벨 */
    if (label) {
      var bw = w * 0.80, bh = h * 0.40;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.97)';
      ctx.shadowColor = 'rgba(80,50,10,.22)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 2;
      rr(ctx, -bw / 2, -bh / 2, bw, bh, s * 0.13); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(224,163,0,.5)'; ctx.lineWidth = 1.6;
      rr(ctx, -bw / 2, -bh / 2, bw, bh, s * 0.13); ctx.stroke();
      var size = s * 0.78;
      var wl = mathWidth(ctx, label, size);
      if (wl > bw * 0.86) size *= (bw * 0.86) / wl;
      math(ctx, label, 0, 0, size, opt.color || '#22314a', 900, 'center');
    }
    ctx.restore();
  }

  /* ================================================================ 드릴 */
  function drill(ctx, x, bodyY, tipY, s, spin, active) {
    var bodyW = s * 1.4, bodyH = s * 1.1;
    ctx.save();
    /* 매단 사슬 */
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(1.4, s * 0.1);
    ctx.lineCap = 'round';
    [-bodyW * 0.36, bodyW * 0.36].forEach(function (dx) {
      ctx.beginPath();
      ctx.moveTo(x + dx, 0);
      ctx.lineTo(x + dx * 0.62, bodyY);
      ctx.stroke();
    });
    /* 모터 몸통 */
    var g = ctx.createLinearGradient(x - bodyW / 2, 0, x + bodyW / 2, 0);
    g.addColorStop(0, '#6f7d90'); g.addColorStop(0.35, '#dbe6f2'); g.addColorStop(0.7, '#95a5b8'); g.addColorStop(1, '#5a6779');
    ctx.fillStyle = g;
    rr(ctx, x - bodyW / 2, bodyY, bodyW, bodyH, s * 0.28); ctx.fill();
    ctx.strokeStyle = 'rgba(70,82,100,.45)'; ctx.lineWidth = 1.4;
    rr(ctx, x - bodyW / 2, bodyY, bodyW, bodyH, s * 0.28); ctx.stroke();
    /* 금빛 띠 + 표시등 */
    var ag = ctx.createLinearGradient(0, bodyY + bodyH * 0.3, 0, bodyY + bodyH * 0.7);
    ag.addColorStop(0, '#ffe27a'); ag.addColorStop(1, '#e09a00');
    ctx.fillStyle = ag;
    rr(ctx, x - bodyW * 0.2, bodyY + bodyH * 0.3, bodyW * 0.4, bodyH * 0.4, s * 0.1); ctx.fill();
    ctx.fillStyle = active ? '#ff5a5a' : '#7fd9a8';
    ctx.beginPath(); ctx.arc(x + bodyW * 0.34, bodyY + bodyH * 0.5, s * 0.09, 0, Math.PI * 2); ctx.fill();
    /* 축 */
    var shaftTop = bodyY + bodyH;
    var bitH = s * 0.95;
    var shaftBottom = Math.max(shaftTop + 2, tipY - bitH);
    ctx.fillStyle = '#8da0b7';
    rr(ctx, x - s * 0.12, shaftTop, s * 0.24, shaftBottom - shaftTop, s * 0.06); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    rr(ctx, x - s * 0.09, shaftTop, s * 0.06, shaftBottom - shaftTop, s * 0.03); ctx.fill();
    /* 비트(원뿔) */
    ctx.save();
    ctx.translate(x, tipY - bitH);
    var bg = ctx.createLinearGradient(-s * 0.4, 0, s * 0.4, bitH);
    bg.addColorStop(0, '#eef4fb'); bg.addColorStop(0.55, '#9fb0c4'); bg.addColorStop(1, '#5d6a7c');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, 0);
    ctx.lineTo(-s * 0.09, bitH);
    ctx.lineTo(s * 0.09, bitH);
    ctx.lineTo(s * 0.42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,72,90,.5)'; ctx.lineWidth = Math.max(1, s * 0.045);
    var ph = (spin || 0);
    for (var i = 1; i <= 3; i++) {
      var yy = bitH * i / 4;
      var w = s * (0.42 - 0.085 * i);
      var wig = Math.sin(ph + i) * s * 0.05;
      ctx.beginPath();
      ctx.moveTo(-w, yy);
      ctx.lineTo(w, yy - s * 0.06 + wig);
      ctx.stroke();
    }
    ctx.restore();
    /* 작동 불빛 */
    if (active) {
      var lg = ctx.createRadialGradient(x, tipY, 0, x, tipY, s * 1.7);
      lg.addColorStop(0, 'rgba(255,228,140,.95)');
      lg.addColorStop(1, 'rgba(255,228,140,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(x, tipY, s * 1.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return tipY;
  }

  /* ============================================================== 유리화 밸브 */
  function valve(ctx, x, y, s, turn, leaking) {
    ctx.save();
    /* 파이프 */
    var pg = ctx.createLinearGradient(x - s * 0.5, 0, x + s * 0.5, 0);
    pg.addColorStop(0, '#8fa1b6'); pg.addColorStop(0.35, '#e2ecf7'); pg.addColorStop(0.7, '#a9b9cb'); pg.addColorStop(1, '#6c7a8d');
    ctx.fillStyle = pg;
    rr(ctx, x - s * 0.52, y - s * 1.5, s * 1.04, s * 3.0, s * 0.18); ctx.fill();
    /* 플랜지 */
    ctx.fillStyle = '#71808f';
    rr(ctx, x - s * 0.66, y - s * 1.56, s * 1.32, s * 0.24, s * 0.08); ctx.fill();
    rr(ctx, x - s * 0.66, y + s * 1.34, s * 1.32, s * 0.24, s * 0.08); ctx.fill();

    /* 물 새는 구멍 */
    if (leaking) {
      ctx.fillStyle = 'rgba(120,200,255,.85)';
      for (var i = 0; i < 3; i++) {
        var wy = y + s * (0.2 + i * 0.35);
        ctx.beginPath(); ctx.ellipse(x + s * 0.55, wy, s * 0.1, s * 0.16, 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* 손잡이 */
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn || 0);
    ctx.strokeStyle = '#c0432f'; ctx.lineWidth = Math.max(2, s * 0.18);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#e27a5f'; ctx.lineWidth = Math.max(1.6, s * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#c0432f'; ctx.lineWidth = Math.max(1.6, s * 0.12);
    for (var k = 0; k < 4; k++) {
      var a = k * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * s * 0.86, Math.sin(a) * s * 0.86); ctx.stroke();
    }
    ctx.fillStyle = '#8d3b2a';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  /* ============================================================== 수정 파편 */
  function shard(ctx, x, y, r, label, opt) {
    opt = opt || {};
    ctx.save();
    ctx.translate(x, y);
    if (opt.rot) ctx.rotate(opt.rot);
    var k = r / 26;
    ctx.save();
    ctx.shadowColor = 'rgba(150,90,10,.35)'; ctx.shadowBlur = 12 * k; ctx.shadowOffsetY = 5 * k;
    var g = ctx.createLinearGradient(-r, -r, r, r);
    if (opt.bad) { g.addColorStop(0, '#ffd6dd'); g.addColorStop(0.5, '#f39aaa'); g.addColorStop(1, '#c9576f'); }
    else { g.addColorStop(0, '#fff6d0'); g.addColorStop(0.45, '#ffd35e'); g.addColorStop(1, '#e09a00'); }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.lineTo(r * 0.78, -r * 0.42);
    ctx.lineTo(r * 0.62, r * 0.55);
    ctx.lineTo(0, r * 0.92);
    ctx.lineTo(-r * 0.62, r * 0.55);
    ctx.lineTo(-r * 0.78, -r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    /* 면 */
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, 1.2 * k);
    ctx.beginPath(); ctx.moveTo(0, -r * 0.92); ctx.lineTo(0, r * 0.82); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,100,0,.25)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.5); ctx.lineTo(0, r * 0.1); ctx.lineTo(r * 0.62, r * 0.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1, k * 0.9);
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.35); ctx.lineTo(-r * 0.18, -r * 0.62);
    ctx.stroke();
    if (label !== undefined && label !== null) {
      var size = r * 0.74;
      var wl = mathWidth(ctx, String(label), size);
      if (wl > r * 1.02) size *= (r * 1.02) / wl;
      math(ctx, String(label), 0, 0, size, opt.bad ? '#6d2233' : '#5a3a00', 900, 'center');
    }
    ctx.restore();
  }

  /* ============================================================== 유리 캡슐 */
  function capsule(ctx, x, y, r, label, opt) {
    opt = opt || {};
    ctx.save();
    ctx.translate(x, y);
    /* 유리 */
    var g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.45, opt.bad ? 'rgba(255,214,221,.85)' : 'rgba(206,240,255,.82)');
    g.addColorStop(1, opt.bad ? 'rgba(240,150,170,.55)' : 'rgba(120,196,240,.42)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = opt.ok ? 'rgba(55,192,138,.9)' : 'rgba(255,255,255,.9)';
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    /* 하이라이트 */
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.22, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();
    /* 값 */
    var size = r * 1.05;
    var wl = mathWidth(ctx, String(label), size);
    if (wl > r * 1.55) size *= (r * 1.55) / wl;
    math(ctx, String(label), 0, 0, size, opt.color || C.ink, 900, 'center');
    ctx.restore();
  }

  /* ============================================================== 조준선 */
  function crosshair(ctx, x, y, r, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.6);
    ctx.strokeStyle = 'rgba(239,111,134,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(239,111,134,.55)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(239,111,134,.95)';
    ctx.beginPath();
    ctx.moveTo(-r * 1.35, 0); ctx.lineTo(-r * 0.5, 0);
    ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.35, 0);
    ctx.moveTo(0, -r * 1.35); ctx.lineTo(0, -r * 0.5);
    ctx.moveTo(0, r * 0.5); ctx.lineTo(0, r * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  function spark(ctx, x, y, r, col, a) {
    ctx.save();
    ctx.globalAlpha = a === undefined ? 1 : a;
    ctx.fillStyle = col || '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function glowRing(ctx, x, y, r, col, a) {
    ctx.save();
    ctx.globalAlpha = a === undefined ? 1 : a;
    ctx.strokeStyle = col || 'rgba(255,197,61,.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function sign(ctx, x, y, w, h, text, opt) {
    opt = opt || {};
    ctx.save();
    ctx.strokeStyle = '#7a4d24'; ctx.lineWidth = Math.max(1.4, h * 0.07);
    [-w * 0.34, w * 0.34].forEach(function (dx) {
      ctx.beginPath(); ctx.moveTo(x + dx, y - h * 0.62); ctx.lineTo(x + dx * 0.7, y); ctx.stroke();
    });
    ctx.save();
    ctx.shadowColor = 'rgba(90,55,15,.28)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    var g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, '#f4dcb4'); g.addColorStop(1, '#dcb67f');
    ctx.fillStyle = g;
    rr(ctx, x - w / 2, y - h / 2, w, h, h * 0.28); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#b98a4e'; ctx.lineWidth = Math.max(1.4, h * 0.06);
    rr(ctx, x - w / 2, y - h / 2, w, h, h * 0.28); ctx.stroke();
    ctx.fillStyle = '#7a4d24';
    ctx.font = '900 ' + (h * 0.42) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + h * 0.03);
    ctx.restore();
  }

  function rail(ctx, x0, x1, y, u) {
    ctx.save();
    /* 침목 */
    ctx.fillStyle = 'rgba(140,90,40,.55)';
    for (var x = x0; x < x1; x += 22 * u) {
      rr(ctx, x, y + 3 * u, 10 * u, 9 * u, 2 * u); ctx.fill();
    }
    /* 레일 */
    ctx.strokeStyle = '#8d99a8'; ctx.lineWidth = Math.max(2, 3 * u);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath(); ctx.moveTo(x0, y - 1.5 * u); ctx.lineTo(x1, y - 1.5 * u); ctx.stroke();
    ctx.restore();
  }

  /* ============================================================ 수직선 */
  function numberLine(ctx, x0, x1, y, lo, hi, opt) {
    opt = opt || {};
    ctx.save();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    /* 화살표 */
    ctx.beginPath();
    ctx.moveTo(x1 - 8, y - 5); ctx.lineTo(x1, y); ctx.lineTo(x1 - 8, y + 5);
    ctx.stroke();
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var v = lo + (hi - lo) * i / steps;
      var px = x0 + (x1 - x0) * i / steps;
      var major = Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 && Math.abs(Math.round(v * 10) % 2) === 0;
      ctx.strokeStyle = 'rgba(34,49,74,.45)';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(px, y - (major ? 7 : 4)); ctx.lineTo(px, y + (major ? 7 : 4));
      ctx.stroke();
      if (major) {
        ctx.fillStyle = C.soft;
        ctx.font = '700 ' + (opt.fs || 11) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(String(Math.round(v * 10) / 10), px, y + 10);
      }
    }
    ctx.restore();
  }

  /* ======================================================= 타이틀 미리보기 */
  function titleScene(ctx, w, h, t, img) {
    var s = Math.min(w, h);
    ctx.clearRect(0, 0, w, h);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe9bd'); g.addColorStop(0.55, '#ffe0aa'); g.addColorStop(1, '#f3cd93');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (img && img.complete && img.naturalWidth) {
      var ir = img.naturalWidth / img.naturalHeight, cr = w / h;
      var dw = ir > cr ? h * ir : w, dh = ir > cr ? h : w / ir;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
      var vg0 = ctx.createLinearGradient(0, 0, 0, h);
      vg0.addColorStop(0, 'rgba(255,255,255,.28)');
      vg0.addColorStop(0.45, 'rgba(255,248,232,.10)');
      vg0.addColorStop(1, 'rgba(255,240,214,.42)');
      ctx.fillStyle = vg0; ctx.fillRect(0, 0, w, h);
    }

    /* 뒤쪽 암벽 */
    rockLump(ctx, w * 0.02, h * 0.18, w * 0.22, h * 0.16, 'rgba(255,250,238,.9)', 'rgba(238,210,168,.7)');
    rockLump(ctx, w * 0.98, h * 0.22, w * 0.24, h * 0.18, 'rgba(255,250,238,.9)', 'rgba(238,210,168,.7)');
    lantern(ctx, w * 0.12, h * 0.14, s * 0.030, 1);
    lantern(ctx, w * 0.88, h * 0.16, s * 0.028, 0.9);

    /* 가운데 카드 뒤 밝은 원 */
    var cw = s * 0.30, chh = s * 0.26;
    var cx = w * 0.42 + Math.sin(t * 0.8) * w * 0.012;
    var cy = h * 0.47;
    var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cw * 1.15);
    halo.addColorStop(0, 'rgba(255,255,255,.92)');
    halo.addColorStop(0.62, 'rgba(255,252,240,.55)');
    halo.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, cw * 1.15, 0, Math.PI * 2); ctx.fill();

    /* 드릴 */
    drill(ctx, cx, h * 0.09, cy - chh / 2 - s * 0.02, s * 0.085, t * 6, true);

    /* 흐르는 카드 */
    card(ctx, cx, cy, cw, chh, '√72', { tag: '√ 드릴로 채굴', glow: true });

    /* 광차 */
    cart(ctx, w * 0.76, h * 0.80, s * 0.082, '6√2');

    /* 조각 */
    for (var i = 0; i < 9; i++) {
      var a = t * 1.4 + i * 0.7;
      spark(ctx, cx + Math.cos(a) * cw * 0.62, cy - chh * 0.5 + Math.sin(a * 1.3) * chh * 0.5,
        1.6 + (i % 3), 'rgba(255,235,150,.95)', 0.35 + 0.45 * Math.sin(a));
    }
  }

  global.ArtG3 = {
    C: C, rr: rr, math: math, mathWidth: mathWidth, fitMath: fitMath,
    paintBackground: paintBackground, belt: belt, card: card, cart: cart,
    drill: drill, valve: valve, shard: shard, capsule: capsule,
    crosshair: crosshair, spark: spark, glowRing: glowRing,
    numberLine: numberLine, titleScene: titleScene, crystal: crystal, lantern: lantern, sign: sign, rail: rail
  };
})(window);
