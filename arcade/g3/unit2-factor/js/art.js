/* ==========================================================================
   arcade/g3/unit2-factor/js/art.js — 「전개 크러셔 · 인수분해 머지」 아트 레이어
   · 배경: 생성 일러스트(수정 광산 성형 공방) 2종 (와이드 · 세로)
   · 그리기: 식 카드(석재 몰드) · 조각 카드 · 결과 접시 · 빔 · 크레인 · 성문 타워 · 성문
   · 이미지 공간(u,v) → 캔버스 좌표 매핑(A.iu)으로 배경 위 물체를 정확히 앉힌다
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function img(src) { var i = new Image(); i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false, tried: 0 };
  A.bg.wide.onload = function () { A.bg.okW = true; A.bgCache = null; };
  A.bg.tall.onload = function () { A.bg.okT = true; A.bgCache = null; };
  A.bgCache = null;

  /* 이미지 공간 앵커 — 배경 그림에서의 작업대 높이(0~1) */
  A.ANCH = {
    tall: { counter: 0.655 },
    wide: { counter: 0.625 }
  };
  A.tallMode = false;
  A.map = { s: 1, dx: 0, dy: 0, iw: 1, ih: 1 };
  A.anchor = function () { return A.tallMode ? A.ANCH.tall : A.ANCH.wide; };
  A.iu = function (u, v) { return { x: A.map.dx + u * A.map.iw * A.map.s, y: A.map.dy + v * A.map.ih * A.map.s }; };

  /* ------------------------------------------------------------ 기본 도형 */
  A.roundRect = function (ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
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
    var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    function f(v) { return Math.max(0, Math.min(255, Math.round(v + 255 * amt))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  };

  A.softShadow = function (ctx, x, y, rx, ry, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(rx, 0.001));
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, 0.001));
    g.addColorStop(0, 'rgba(90,62,26,' + (a || 0.26) + ')');
    g.addColorStop(0.6, 'rgba(90,62,26,' + ((a || 0.26) * 0.5) + ')');
    g.addColorStop(1, 'rgba(90,62,26,0)');
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(rx, 0.001), 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };

  /* --------------------------------------------------------------- 글자
     'x^2' 처럼 '^' 뒤의 숫자를 위첨자로 그린다. */
  A.FONT = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
  A.fontStr = function (size, weight) { return (weight || 800) + ' ' + Math.round(size) + 'px ' + A.FONT; };

  function parse(s) {
    s = String(s === undefined || s === null ? '' : s);
    var runs = [], i = 0, buf = '';
    while (i < s.length) {
      var ch = s.charAt(i);
      if (ch === '^') {
        if (buf) { runs.push({ t: buf }); buf = ''; }
        i++;
        var sup = '';
        while (i < s.length && /[0-9]/.test(s.charAt(i))) { sup += s.charAt(i); i++; }
        runs.push({ sup: sup });
      } else { buf += ch; i++; }
    }
    if (buf) runs.push({ t: buf });
    return runs;
  }
  A.parse = parse;

  var SUP_K = 0.62, SUP_UP = 0.34;

  A.measure = function (ctx, label, size) {
    var runs = parse(label);
    ctx.save();
    var w = 0;
    runs.forEach(function (r) {
      var s = r.sup !== undefined ? size * SUP_K : size;
      ctx.font = A.fontStr(s);
      w += ctx.measureText(r.sup !== undefined ? r.sup : r.t).width;
    });
    ctx.restore();
    return { w: w, h: size * 1.18 };
  };

  A.text = function (ctx, label, cx, cy, size, color, weight) {
    var runs = parse(label);
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = color || '#22314a';
    var total = 0, widths = [];
    runs.forEach(function (r) {
      var s = r.sup !== undefined ? size * SUP_K : size;
      ctx.font = A.fontStr(s, weight || 900);
      var w = ctx.measureText(r.sup !== undefined ? r.sup : r.t).width;
      widths.push(w); total += w;
    });
    var x = cx - total / 2;
    runs.forEach(function (r, i) {
      var isSup = r.sup !== undefined;
      var s = isSup ? size * SUP_K : size;
      ctx.font = A.fontStr(s, weight || 900);
      ctx.fillText(isSup ? r.sup : r.t, x, cy + (isSup ? -size * SUP_UP : 0));
      x += widths[i];
    });
    ctx.restore();
  };

  /* ------------------------------------------------------------- 조각 색 */
  var TONE = {
    x2: { a: '#fff8e2', b: '#ffd98a', line: '#e0a300', ink: '#6d4a06', glow: '#ffc53d' },
    x: { a: '#eef7ff', b: '#c3e3fb', line: '#58aee8', ink: '#12496e', glow: '#7cc2ea' },
    c: { a: '#f2fff9', b: '#c8f2df', line: '#4ecb71', ink: '#0d5942', glow: '#6fd0a4' },
    r6: { a: '#f7f2ff', b: '#e2d4ff', line: '#b397f0', ink: '#452a86', glow: '#b397f0' },
    br: { a: '#eafbf8', b: '#c2efe8', line: '#33d1bb', ink: '#0b4b45', glow: '#5fe0cf' },
    slag: { a: '#f4f6f9', b: '#dfe5ed', line: '#9aa8b8', ink: '#5a6878', glow: '#c3ccd8' },
    card: { a: '#fffdf6', b: '#fff2cf', line: '#e6b74a', ink: '#3a2a05', glow: '#ffc53d' },
    hot: { a: '#fff6e6', b: '#ffd98a', line: '#f5a623', ink: '#7a3c00', glow: '#ffc53d' },
    n: { a: '#ffffff', b: '#eef5fc', line: '#cfdfef', ink: '#22314a', glow: '#cfdfef' }
  };
  A.TONE = TONE;

  /* o = {x,y,w,h,label,size,tone,alpha,scale,glow,pressed,shake,badge} */
  A.chip = function (ctx, o) {
    var t = o.tone || TONE.n;
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    var r = Math.min(h * 0.42, w * 0.30, 24);
    ctx.save();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    if (o.shake > 0) ctx.translate(Math.sin(o.shake * 42) * o.shake * 7, 0);
    if (o.scale && o.scale !== 1) {
      ctx.translate(o.x, o.y);
      ctx.scale(o.scale, o.scale);
      ctx.translate(-o.x, -o.y);
    }
    if (o.glow) {
      /* shadowBlur 대신 겹친 반투명 테를 3장 — 같은 발광을 blur 부하 없이 */
      ctx.save();
      var ga = (o.alpha === undefined ? 1 : o.alpha) * Math.min(0.85, 0.30 + o.glow * 0.30);
      var gpad = Math.max(2.5, Math.min(w, h) * 0.075);
      for (var gk = 3; gk >= 1; gk--) {
        var gex = gpad * gk * (0.7 + 0.3 * o.glow);
        A.roundRect(ctx, x - gex, y - gex, w + gex * 2, h + gex * 2, r + gex);
        ctx.globalAlpha = ga * (0.42 / gk);
        ctx.fillStyle = t.glow;
        ctx.fill();
      }
      ctx.restore();
    }
    /* 받침 그림자 */
    A.roundRect(ctx, x, y + Math.max(2, h * (o.lift ? 0.14 : 0.07)), w, h, r);
    ctx.fillStyle = 'rgba(120,86,40,0.22)';
    ctx.fill();
    /* 몸통 */
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, t.a);
    g.addColorStop(1, t.b);
    A.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = g;
    ctx.fill();
    /* 윗면 하이라이트 */
    ctx.save();
    A.roundRect(ctx, x + 2, y + 2, w - 4, h * 0.44, r * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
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
      A.text(ctx, o.label, o.x, o.y + (o.sub ? -h * 0.08 : 0), size * fit, t.ink);
    }
    if (o.sub) {
      A.text(ctx, o.sub, o.x, o.y + h * 0.28, (o.size || h * 0.4) * 0.5, 'rgba(34,49,74,0.55)', 800);
    }
    /* 각인 표시(부스러기 조각) */
    if (o.badge) {
      ctx.save();
      ctx.fillStyle = 'rgba(90,104,120,0.92)';
      ctx.beginPath();
      ctx.arc(x + w - h * 0.14, y + h * 0.14, h * 0.20, 0, Math.PI * 2);
      ctx.fill();
      A.text(ctx, o.badge, x + w - h * 0.14, y + h * 0.14, h * 0.24, '#fff', 900);
      ctx.restore();
    }
    ctx.restore();
  };

  /* --------------------------------------------------------------- 식 카드
     석재 몰드에 끼워진 식 — 빔의 표적이다. */
  A.card = function (ctx, o) {
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    ctx.save();
    if (o.shake > 0) ctx.translate(Math.sin(o.shake * 40) * o.shake * 8, 0);
    if (o.crack > 0) ctx.globalAlpha = 1;
    /* 몰드(돌 테) */
    A.roundRect(ctx, x - h * 0.14, y - h * 0.14, w + h * 0.28, h + h * 0.28, h * 0.34);
    var mg = ctx.createLinearGradient(0, y - h * 0.1, 0, y + h * 1.1);
    mg.addColorStop(0, '#efe4cf');
    mg.addColorStop(0.5, '#dcc9a8');
    mg.addColorStop(1, '#bda37c');
    ctx.fillStyle = mg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, h * 0.03);
    ctx.strokeStyle = 'rgba(150,120,80,0.55)';
    ctx.stroke();
    /* 안쪽 카드 */
    A.roundRect(ctx, x, y, w, h, h * 0.24);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#fffdf6');
    g.addColorStop(1, '#fff2cf');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, h * 0.045);
    ctx.strokeStyle = o.glow ? '#e0a300' : '#e6cf9c';
    ctx.stroke();
    if (o.glow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var cga = Math.min(0.62, o.glow * 0.5);
      var cpad = Math.max(4, h * 0.085);
      for (var ck = 3; ck >= 1; ck--) {
        var cex = cpad * ck * (0.65 + 0.35 * o.glow);
        A.roundRect(ctx, x - cex, y - cex, w + cex * 2, h + cex * 2, h * 0.24 + cex);
        ctx.globalAlpha = cga * (0.36 / ck);
        ctx.fillStyle = '#ffe18a';
        ctx.fill();
      }
      A.roundRect(ctx, x, y, w, h, h * 0.24);
      ctx.globalAlpha = cga * 0.3;
      ctx.fillStyle = '#ffe496';
      ctx.fill();
      ctx.restore();
    }
    var labelBox = null;
    if (o.label) {
      var size = o.size || h * 0.46;
      var m = A.measure(ctx, o.label, size);
      var fit = Math.min(1, (w - 16) / Math.max(1, m.w));
      A.text(ctx, o.label, o.x, o.y, size * fit, '#3a2a05');
      /* [R7] 글자 상자(여백 포함) — 균열 선이 (x + 1)(x + 2)의 ')( ' 같은 글자와 겹치지 않게 이 상자 안 구간은 긋지 않는다 */
      var fs = size * fit, lpad = Math.max(2, fs * 0.16);
      labelBox = {
        x0: o.x - m.w * fit / 2 - lpad, x1: o.x + m.w * fit / 2 + lpad,
        y0: o.y - fs * 0.68 - lpad, y1: o.y + fs * 0.60 + lpad
      };
    }
    /* 금 간 표시 — 위·아래 가장자리에서 글자 상자 앞까지 갔다가 아래에서 다시 이어진다 */
    if (o.crack > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, o.crack);
      ctx.strokeStyle = 'rgba(120,86,40,0.55)';
      ctx.lineWidth = Math.max(1.2, h * 0.02);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      var cpts = [
        [o.x - w * 0.14, y + h * 0.03],
        [o.x + w * 0.02, o.y + h * 0.02],
        [o.x - w * 0.03, y + h * 0.62],
        [o.x + w * 0.14, y + h * 0.97]
      ];
      var bx = labelBox || { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      ctx.beginPath();
      var openPen = false;
      for (var ci = 0; ci < cpts.length - 1; ci++) {
        var ax = cpts[ci][0], ay = cpts[ci][1], ex2 = cpts[ci + 1][0], ey2 = cpts[ci + 1][1];
        var cdx = ex2 - ax, cdy = ey2 - ay, ct0 = 0, ct1 = 1, hit = true;
        var cp = [-cdx, cdx, -cdy, cdy], cq = [ax - bx.x0, bx.x1 - ax, ay - bx.y0, bx.y1 - ay];
        for (var ck = 0; ck < 4; ck++) {
          if (cp[ck] === 0) { if (cq[ck] < 0) { hit = false; break; } }
          else {
            var cr = cq[ck] / cp[ck];
            if (cp[ck] < 0) { if (cr > ct1) { hit = false; break; } if (cr > ct0) ct0 = cr; }
            else { if (cr < ct0) { hit = false; break; } if (cr < ct1) ct1 = cr; }
          }
        }
        var spans = [];
        if (!hit || ct0 >= ct1) spans.push([0, 1]);
        else {
          if (ct0 > 1e-4) spans.push([0, ct0]);
          if (ct1 < 1 - 1e-4) spans.push([ct1, 1]);
        }
        for (var cs = 0; cs < spans.length; cs++) {
          var ta = spans[cs][0], tb = spans[cs][1];
          var px0 = ax + cdx * ta, py0 = ay + cdy * ta, px1 = ax + cdx * tb, py1 = ay + cdy * tb;
          if (!openPen || ta > 1e-4) ctx.moveTo(px0, py0);
          ctx.lineTo(px1, py1);
          openPen = tb >= 1 - 1e-4;
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 격자 칸 */
  A.gridCells = function (ctx, cells, t) {
    ctx.save();
    cells.forEach(function (c, i) {
      ctx.save();
      A.roundRect(ctx, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, c.h * 0.26);
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.fill();
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(120,100,70,0.26)';
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  };

  /* --------------------------------------------------------------- 결과 접시
     조각이 모여 완성된 식이 새겨지는 돌 접시. */
  A.tray = function (ctx, o) {
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    ctx.save();
    /* 접시 그림자 */
    A.softShadow(ctx, o.x, y + h * 0.92, w * 0.48, h * 0.16, 0.30);
    A.roundRect(ctx, x, y, w, h, Math.min(h * 0.34, 22));
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, o.active ? '#fffdf3' : '#fbf7ee');
    g.addColorStop(1, o.active ? '#ffefc6' : '#f0e7d6');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, h * 0.05);
    ctx.strokeStyle = o.active ? '#e0a300' : 'rgba(160,140,110,0.55)';
    ctx.stroke();
    /* 안쪽 홈 */
    A.roundRect(ctx, x + h * 0.12, y + h * 0.14, w - h * 0.24, h - h * 0.28, Math.min(h * 0.24, 14));
    ctx.strokeStyle = 'rgba(160,140,110,0.34)';
    ctx.lineWidth = Math.max(1, h * 0.03);
    ctx.stroke();
    if (o.label) {
      var size = o.size || h * 0.52;
      var m = A.measure(ctx, o.label, size);
      var fit = Math.min(1, (w - h * 0.6) / Math.max(1, m.w));
      A.text(ctx, o.label, o.x, o.y, size * fit, o.color || '#3a2a05');
    }
    ctx.restore();
  };

  /* ----------------------------------------------------------------- 빔 */
  A.beam = function (ctx, x0, y0, x1, y1, a, width, color) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color || 'rgba(255,206,110,' + (0.55 * a) + ')';
    ctx.lineWidth = width || 9;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * a) + ')';
    ctx.lineWidth = (width || 9) * 0.34;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  };

  /* --------------------------------------------------------- 크러셔 노즐
     수정 광산의 성형 크러셔 — 카드에 빔을 쏘는 기계. dir: 1=오른쪽아래, -1=왼쪽아래 */
  A.crusher = function (ctx, o) {
    var s = o.s, x = o.x, y = o.y, t = o.t || 0;
    var dir = o.dir || 1;
    ctx.save();
    ctx.translate(x, y);
    var glow = o.charge || 0;
    /* 받침 */
    A.roundRect(ctx, -s * 0.62, s * 0.10, s * 1.24, s * 0.46, s * 0.16);
    var bg = ctx.createLinearGradient(0, 0, 0, s * 0.6);
    bg.addColorStop(0, '#e6d6b6');
    bg.addColorStop(1, '#b99d73');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,112,74,0.6)';
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.stroke();
    /* 몸통(수정) */
    ctx.save();
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, 0);
    ctx.lineTo(s * 0.10, -s * 0.52);
    ctx.lineTo(s * 0.66, -s * 0.30);
    ctx.lineTo(s * 0.66, s * 0.10);
    ctx.lineTo(-s * 0.16, s * 0.16);
    ctx.closePath();
    var cg = ctx.createLinearGradient(-s * 0.3, -s * 0.5, s * 0.6, s * 0.15);
    cg.addColorStop(0, '#ffe9a8');
    cg.addColorStop(0.5, '#ffcf62');
    cg.addColorStop(1, '#e0a300');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,105,10,0.55)';
    ctx.lineWidth = Math.max(1.2, s * 0.032);
    ctx.stroke();
    /* 노즐 */
    A.roundRect(ctx, s * 0.58, -s * 0.26, s * 0.30, s * 0.30, s * 0.10);
    ctx.fillStyle = '#8b6a3c';
    ctx.fill();
    ctx.restore();
    /* 충전 빛 */
    if (glow > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(dir * s * 0.7, -s * 0.1, 0, dir * s * 0.7, -s * 0.1, s * 0.8);
      rg.addColorStop(0, 'rgba(255,246,200,' + (0.75 * glow) + ')');
      rg.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(dir * s * 0.7, -s * 0.1, s * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------ 부스러기 통 */
  A.slagChute = function (ctx, o) {
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    ctx.save();
    A.roundRect(ctx, x, y, w, h, Math.min(h * 0.26, 14));
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#98a6b6');
    g.addColorStop(1, '#6f7d8d');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, h * 0.05);
    ctx.strokeStyle = 'rgba(70,84,100,0.6)';
    ctx.stroke();
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + w * (0.3 + i * 0.2), y + h * 0.34, h * 0.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(40,52,64,0.45)';
      ctx.fill();
    }
    A.text(ctx, o.label || '부스러기', o.x, y + h * 0.70, h * 0.26, 'rgba(255,255,255,0.92)', 800);
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 타워
     성문을 지키는 타워 — 정답마다 한 층씩 선다. 실수하면 무너진다. */
  A.tower = function (ctx, o) {
    var w = o.w, floors = o.floors || 0, max = o.max || 5;
    var fh = Math.min(o.floorH || 26, o.h ? o.h / max : (o.floorH || 26));
    var baseY = o.baseY;
    ctx.save();
    A.softShadow(ctx, o.x, baseY + fh * 0.10, w * 0.62, fh * 0.22, 0.28);
    /* 바닥 성문 받침 */
    A.roundRect(ctx, o.x - w * 0.62, baseY - fh * 0.16, w * 1.24, fh * 0.34, fh * 0.12);
    var pg = ctx.createLinearGradient(0, baseY - fh * 0.2, 0, baseY + fh * 0.2);
    pg.addColorStop(0, '#e8dcc4');
    pg.addColorStop(1, '#c1a982');
    ctx.fillStyle = pg;
    ctx.fill();
    for (var i = 0; i < max; i++) {
      var y = baseY - fh * 0.16 - (i + 1) * fh;
      var on = i < floors;
      var wob = (o.wobble || 0) * Math.sin((o.t || 0) * 18 + i);
      A.roundRect(ctx, o.x - w / 2 + (on ? 0 : 0), y + fh * 0.06 + wob, w, fh * 0.88, fh * 0.16);
      var g = ctx.createLinearGradient(0, y, 0, y + fh);
      if (on) {
        g.addColorStop(0, '#fff6dc');
        g.addColorStop(0.5, '#ffd475');
        g.addColorStop(1, '#e0a300');
      } else {
        g.addColorStop(0, 'rgba(238,232,220,0.62)');
        g.addColorStop(1, 'rgba(206,196,180,0.5)');
      }
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = Math.max(1, fh * 0.06);
      ctx.strokeStyle = on ? 'rgba(150,105,10,0.6)' : 'rgba(160,150,135,0.4)';
      ctx.stroke();
      if (on) {
        /* 새겨진 식 표시 */
        A.roundRect(ctx, o.x - w * 0.34, y + fh * 0.30, w * 0.68, fh * 0.34, fh * 0.12);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();
      }
    }
    /* 꼭대기 깃발 */
    if (floors >= max) {
      var topY = baseY - fh * 0.16 - max * fh;
      ctx.beginPath();
      ctx.moveTo(o.x, topY);
      ctx.lineTo(o.x, topY - fh * 0.9);
      ctx.strokeStyle = '#8b6a3c';
      ctx.lineWidth = Math.max(1.4, fh * 0.09);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o.x, topY - fh * 0.9);
      ctx.lineTo(o.x + w * 0.46, topY - fh * 0.72);
      ctx.lineTo(o.x, topY - fh * 0.5);
      ctx.closePath();
      ctx.fillStyle = '#ffc53d';
      ctx.fill();
    }
    ctx.restore();
  };

  /* ----------------------------------------------------------------- 성문 */
  A.gate = function (ctx, o) {
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h;
    ctx.save();
    A.roundRect(ctx, x, y, w, h, Math.min(w * 0.16, 20));
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#e7d9bd');
    g.addColorStop(1, '#c3a981');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(140,112,74,0.55)';
    ctx.stroke();
    var swing = (o.open || 0) * w * 0.42;
    /* 문 두 짝 */
    [-1, 1].forEach(function (d) {
      ctx.save();
      A.roundRect(ctx, o.x + (d < 0 ? -w * 0.42 - swing * 0.0 : 0) + d * (w * 0.02 + swing), y + h * 0.06, w * 0.42, h * 0.9, Math.min(w * 0.1, 12));
      var dg = ctx.createLinearGradient(0, y, 0, y + h);
      dg.addColorStop(0, '#a9784a');
      dg.addColorStop(1, '#7d5530');
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,46,24,0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    });
    if (o.open > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(o.x, y + h * 0.5, 0, o.x, y + h * 0.5, w * 0.7);
      rg.addColorStop(0, 'rgba(255,240,180,' + (0.55 * o.open) + ')');
      rg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - w * 0.3, y - h * 0.2, w * 1.6, h * 1.4);
      ctx.restore();
    }
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 크레인 */
  A.crane = function (ctx, o) {
    var s = o.s, x = o.x, yTop = o.yTop;
    ctx.save();
    /* 기둥 */
    A.roundRect(ctx, x - s * 0.09, yTop, s * 0.18, o.hookY - yTop + s * 0.4, s * 0.06);
    var pg = ctx.createLinearGradient(x - s * 0.1, 0, x + s * 0.1, 0);
    pg.addColorStop(0, '#b99a68');
    pg.addColorStop(0.45, '#e9d3a6');
    pg.addColorStop(1, '#9c7c4c');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.strokeStyle = 'rgba(110,82,44,0.7)';
    ctx.stroke();
    /* 팔 */
    A.roundRect(ctx, x - s * 0.09, yTop, s * 0.72, s * 0.16, s * 0.05);
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,82,44,0.7)';
    ctx.stroke();
    /* 도르래 줄 */
    var hx = x + s * 0.58;
    ctx.beginPath();
    ctx.moveTo(hx, yTop + s * 0.14);
    ctx.lineTo(hx, o.hookY);
    ctx.strokeStyle = 'rgba(90,80,64,0.75)';
    ctx.lineWidth = Math.max(1.2, s * 0.03);
    ctx.stroke();
    /* 고리 */
    A.roundRect(ctx, hx - s * 0.12, o.hookY - s * 0.02, s * 0.24, s * 0.16, s * 0.05);
    ctx.fillStyle = '#8b6a3c';
    ctx.fill();
    ctx.restore();
  };

  /* --------------------------------------------------------------- 괄호 홈 */
  A.slotFrame = function (ctx, o) {
    var w = o.w, h = o.h, x = o.x - w / 2, y = o.y - h / 2;
    ctx.save();
    if (o.shake > 0) ctx.translate(Math.sin(o.shake * 44) * o.shake * 6, 0);
    A.roundRect(ctx, x, y, w, h, Math.min(h * 0.3, 18));
    ctx.fillStyle = o.filled ? 'rgba(255,255,255,0.92)' : 'rgba(255,253,244,0.72)';
    ctx.fill();
    ctx.setLineDash(o.filled ? [] : [6, 6]);
    ctx.lineWidth = Math.max(1.8, h * 0.065);
    ctx.strokeStyle = o.ok ? '#2fbfa0' : (o.filled ? 'rgba(120,100,70,0.6)' : 'rgba(150,120,70,0.66)');
    ctx.stroke();
    ctx.setLineDash([]);
    if (o.label) {
      A.text(ctx, o.label, o.x, o.y, (o.size || h * 0.52), '#0b4b45');
    } else {
      A.text(ctx, '괄호', o.x, o.y, h * 0.34, 'rgba(140,105,40,0.78)', 800);
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 배경 매핑 */
  A.mapFor = function (w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    var iw = ok ? im.naturalWidth : 1080;
    var ih = ok ? im.naturalHeight : 1920;
    var zoom = useTall ? 1.14 : 1.0;
    var s = Math.max(w / iw, h / ih) * zoom;
    var dw = iw * s, dh = ih * s;
    var target = useTall ? 0.735 : 0.70;   /* 작업대 윗면이 캔버스의 이 높이에 */
    var vCounter = useTall ? A.ANCH.tall.counter : A.ANCH.wide.counter;
    var dx = (w - dw) / 2;
    var dy = h * target - vCounter * ih * s;
    dy = Math.min(0, Math.max(h - dh, dy));
    dx = Math.min(0, Math.max(w - dw, dx));
    return { s: s, dx: dx, dy: dy, iw: iw, ih: ih };
  };

  A.drawBg = function (ctx, w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    A.tallMode = useTall;
    if (ok) {
      var m = A.mapFor(w, h, useTall);
      A.map = m;
      /* 배경 + 아래쪽 비네트를 한 번만 그려 오프스크린에 캐시 — 매 프레임 큰 그림 확대·그라데이션 재생성 제거 */
      var sc = 1;
      try { sc = ctx.getTransform().a || 1; } catch (e) { }
      var key = Math.round(w) + 'x' + Math.round(h) + '@' + Math.round(sc * 100) + (useTall ? 't' : 'w');
      if (!A.bgCache || A.bgCache.key !== key) {
        var oc = document.createElement('canvas');
        oc.width = Math.max(1, Math.round(w * sc)); oc.height = Math.max(1, Math.round(h * sc));
        var og = oc.getContext('2d');
        og.setTransform(sc, 0, 0, sc, 0, 0);
        og.drawImage(im, m.dx, m.dy, m.iw * m.s, m.ih * m.s);
        var vg = og.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, 'rgba(255,250,238,0.10)');
        vg.addColorStop(0.55, 'rgba(255,255,255,0)');
        vg.addColorStop(1, 'rgba(70,50,24,0.14)');
        og.fillStyle = vg;
        og.fillRect(0, 0, w, h);
        A.bgCache = { key: key, cv: oc };
      }
      ctx.drawImage(A.bgCache.cv, 0, 0, w, h);
      return;
    }
    /* 그림을 못 불러오면 — 크림 수정 광산 느낌의 그라디언트 */
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#fff4dc');
    sky.addColorStop(0.5, '#fbe7c4');
    sky.addColorStop(1, '#efd6ac');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,214,120,0.30)';
    for (var i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * (0.08 + i * 0.16), h * 0.34);
      ctx.lineTo(w * (0.13 + i * 0.16), h * 0.12);
      ctx.lineTo(w * (0.18 + i * 0.16), h * 0.34);
      ctx.closePath();
      ctx.fill();
    }
    var bench = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.78);
    bench.addColorStop(0, '#f7e7c8');
    bench.addColorStop(1, '#dcc39c');
    ctx.fillStyle = bench;
    ctx.fillRect(0, h * 0.62, w, h * 0.24);
    A.map = { s: 1, dx: 0, dy: 0, iw: w, ih: h };
  };

  /* -------------------------------------------------------- 타이틀 미리보기 */
  A.drawTitle = function (ctx, w, h, t) {
    var keepMap = A.map, keepTall = A.tallMode;
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.02;
    A.drawBg(ctx, w, h, useTall);
    var cy = h * 0.52;
    var r = Math.min(w, h) * 0.10;
    var pulse = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.2));

    /* 성문 타워 */
    A.tower(ctx, { x: w * 0.80, baseY: cy + r * 1.7, w: r * 0.86, floors: 3, max: 5, floorH: r * 0.44, t: t });

    /* 식 카드 */
    A.card(ctx, { x: w * 0.42, y: cy - r * 1.5, w: r * 2.4, h: r * 1.0, label: '(x + 2)(x + 3)', size: r * 0.48, glow: pulse });

    /* 조각 네 개가 격자에 흩어진 장면 */
    var cells = [
      { x: w * 0.30, y: cy - r * 0.18, w: r * 1.34, h: r * 0.66, label: 'x^2', tone: TONE.x2 },
      { x: w * 0.55, y: cy - r * 0.18, w: r * 1.34, h: r * 0.66, label: '3x', tone: TONE.x },
      { x: w * 0.30, y: cy + r * 0.58, w: r * 1.34, h: r * 0.66, label: '2x', tone: TONE.x },
      { x: w * 0.55, y: cy + r * 0.58, w: r * 1.34, h: r * 0.66, label: '6', tone: TONE.c }
    ];
    var merge = (t * 0.42) % 1;
    cells.forEach(function (c, i) {
      var lift = (i === 1 || i === 2) ? Math.min(1, merge * 2.2) : 0;
      A.chip(ctx, {
        x: c.x + (i === 1 ? (w * 0.25 - c.x) * lift * 0.28 : 0),
        y: c.y - lift * r * 0.12, w: c.w, h: c.h, label: c.label,
        size: r * 0.36, tone: c.tone, glow: i === 1 || i === 2 ? 0.5 + 0.5 * pulse : 0
      });
    });
    /* 가운데 항 뭉침 */
    if (merge > 0.6) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gg = ctx.createRadialGradient(w * 0.55, cy - r * 0.18, 0, w * 0.55, cy - r * 0.18, r * 0.8);
      gg.addColorStop(0, 'rgba(255,240,180,' + (0.5 * (merge - 0.6) / 0.4) + ')');
      gg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(w * 0.55, cy - r * 0.18, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* 빔 */
    A.beam(ctx, w * 0.08, h * 0.14, w * 0.30, cy - r * 1.5, 0.35 + 0.35 * pulse, r * 0.3);
    A.crusher(ctx, { x: w * 0.10, y: h * 0.13, s: r * 0.9, dir: 1, t: t, charge: pulse });

    /* 결과 접시 */
    A.tray(ctx, { x: w * 0.45, y: cy + r * 1.36, w: r * 3.0, h: r * 0.62, label: 'x^2 + 5x + 6', size: r * 0.42, active: true });
    A.map = keepMap; A.tallMode = keepTall;
  };

  global.Art3U2 = A;
})(window);
