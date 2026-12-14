/* ==========================================================================
   arcade/g2/unit2-exponent/js/art.js — 「지수 합체 · 다항식 레시피 공방」 아트 레이어
   · 배경: 생성 일러스트(제과 공방 2호점) 2종(와이드 16:9 / 세로 9:16)
   · 캐릭터: 생성 3D 스프라이트(투명 WebP) — 파티시에 봇 · 오븐 골렘
   · 그리기: 항 카드 · 지수 위첨자 글자 · 3단 오븐 · 벨트 · 레이저 광선 · 미리보기
   · 이미지 공간(u,v) → 캔버스 좌표 매핑(A.iu)으로 배경 위 물체를 정확히 앉힌다
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function img(src) { var i = new Image(); i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false };
  A.bg.wide.onload = function () { A.bg.okW = true; };
  A.bg.tall.onload = function () { A.bg.okT = true; };

  /* ------------------------------------------------------------- 스프라이트 */
  function spr(src, ratio) {
    var im = img(src);
    var o = { im: im, w: ratio, h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ok = true; };
    return o;
  }
  A.spr = {
    chef: spr(BASE + 'spr/chef.webp', 0.74),
    boss: spr(BASE + 'spr/boss.webp', 0.84),
    oven: spr(BASE + 'spr/oven.webp', 0.7045)
  };

  /* 이미지 공간 앵커 — 배경 그림에서의 위치(0~1) */
  A.ANCH = {
    tall: { counter: 0.470, belt: 0.700, oven: [0.235, 0.468], chef: [0.840, 0.454], boss: [0.500, 0.395] },
    wide: { counter: 0.600, belt: 0.795, oven: [0.155, 0.600], chef: [0.892, 0.592], boss: [0.525, 0.525] }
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
     'a^5' 처럼 '^' 뒤의 숫자를 위첨자로 그린다. 두부(□) 대신 확실한 숫자 글꼴을 쓴다. */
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
    var w = 0, h = size * 1.18;
    runs.forEach(function (r) {
      var s = r.sup !== undefined ? size * SUP_K : size;
      ctx.font = A.fontStr(s);
      w += ctx.measureText(r.sup !== undefined ? r.sup : r.t).width;
    });
    ctx.restore();
    return { w: w, h: h };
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

  /* ------------------------------------------------------------- 항 카드 */
  var TONE = {
    x: { a: '#eaf5ff', b: '#bfe2fb', line: '#7cc2ea', ink: '#12496e', glow: '#7cc2ea' },
    c: { a: '#fffaf0', b: '#ffe9b8', line: '#f0be55', ink: '#6d4a06', glow: '#f0be55' },
    p: { a: '#f7f2ff', b: '#e2d4ff', line: '#b397f0', ink: '#452a86', glow: '#b397f0' },
    op: { a: '#fff3f6', b: '#ffd6e0', line: '#f2a0b6', ink: '#7c2338', glow: '#f2a0b6' },
    num: { a: '#f2fff9', b: '#c8f2df', line: '#6fd0a4', ink: '#0d5942', glow: '#6fd0a4' },
    n: { a: '#ffffff', b: '#eef5fc', line: '#cfdfef', ink: '#22314a', glow: '#cfdfef' },
    hot: { a: '#fff6e6', b: '#ffd98a', line: '#f5a623', ink: '#7a3c00', glow: '#ffc53d' }
  };
  A.TONE = TONE;

  A.toneOf = function (label, fallback) {
    var s = String(label);
    if (/[()]/.test(s) || /^−?[0-9]*[a-z]/.test(s) && /\^/.test('') ) { /* noop */ }
    if (/[()]/.test(s)) return TONE.p;
    if (/^[−-]?[0-9]+$/.test(s)) return TONE.num;
    if (/[a-z]/i.test(s)) return TONE.x;
    if (/^[÷×+−·]/.test(s)) return TONE.op;
    return TONE[fallback] || TONE.n;
  };

  /* o = {x, y, w, h, label, size, tone, alpha, scale, glow, pressed, sub} */
  A.chip = function (ctx, o) {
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
    A.roundRect(ctx, x, y + 4, w, h, r);
    ctx.fillStyle = 'rgba(120,86,40,0.20)';
    ctx.fill();
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, t.a);
    g.addColorStop(1, t.b);
    A.roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    A.roundRect(ctx, x + 2, y + 2, w - 4, h * 0.46, r * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fill();
    ctx.restore();
    A.roundRect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, r);
    ctx.lineWidth = Math.max(1.6, h * 0.055);
    ctx.strokeStyle = o.pressed ? A.shade(t.line, -0.12) : t.line;
    ctx.stroke();
    if (o.label !== undefined && o.label !== null && o.label !== '') {
      var size = o.size || Math.min(h * 0.52, w * 0.60);
      var m = A.measure(ctx, o.label, size);
      var fit = Math.min(1, (w - 10) / Math.max(1, m.w));
      A.text(ctx, o.label, o.x, o.y + (o.sub ? -h * 0.10 : 0), size * Math.min(1, fit), t.ink);
    }
    if (o.sub) {
      var ss = (o.size || h * 0.4) * 0.52;
      A.text(ctx, o.sub, o.x, o.y + h * 0.26, ss, 'rgba(34,49,74,0.55)', 800);
    }
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 오븐
     o = {x, y(바닥), w, lock, t} — 제과 공방의 3단 벽돌 오븐.
     실수할 때마다 위에서부터 문이 하나씩 잠긴다(lock 0~3). */
  A.ovenProcedural = function (ctx, o) {
    var w = o.w, h = w * 1.12, x = o.x - w / 2, y = o.y - h;
    var lock = o.lock || 0, t = o.t || 0;
    ctx.save();

    A.softShadow(ctx, o.x, o.y + w * 0.02, w * 0.56, w * 0.09, 0.30);

    /* 굴뚝 */
    A.roundRect(ctx, o.x - w * 0.075, y - h * 0.10, w * 0.15, h * 0.16, w * 0.035);
    var cg0 = ctx.createLinearGradient(o.x - w * 0.08, 0, o.x + w * 0.08, 0);
    cg0.addColorStop(0, '#b07a52');
    cg0.addColorStop(0.4, '#d9a877');
    cg0.addColorStop(1, '#9c6a45');
    ctx.fillStyle = cg0;
    ctx.fill();
    /* 연기 */
    ctx.save();
    for (var sm = 0; sm < 3; sm++) {
      var ph = (t * 0.42 + sm * 0.33) % 1;
      ctx.beginPath();
      ctx.arc(o.x + Math.sin(ph * 5 + sm) * w * 0.05, y - h * 0.10 - ph * h * 0.34, w * (0.03 + ph * 0.07), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(235,238,240,' + (0.30 * (1 - ph)) + ')';
      ctx.fill();
    }
    ctx.restore();

    /* 몸통 — 벽돌 */
    A.roundRect(ctx, x, y + h * 0.06, w, h * 0.94, w * 0.20);
    var bg = ctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, '#e0a071');
    bg.addColorStop(0.45, '#cf8a5c');
    bg.addColorStop(1, '#a9613c');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, w * 0.016);
    ctx.strokeStyle = 'rgba(120,64,34,0.55)';
    ctx.stroke();

    /* 벽돌 결 */
    ctx.save();
    A.roundRect(ctx, x + 2, y + h * 0.07, w - 4, h * 0.92, w * 0.19);
    ctx.clip();
    ctx.strokeStyle = 'rgba(110,58,30,0.22)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    var rows = 6;
    for (var r = 1; r < rows; r++) {
      var ry = y + h * 0.06 + (h * 0.94 * r) / rows;
      ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
      for (var c = (r % 2 ? 0.5 : 0); c < 1; c += 1) {
        var cx0 = x + w * c + (r % 2 ? 0 : w * 0.5);
        ctx.beginPath(); ctx.moveTo(cx0, ry); ctx.lineTo(cx0, ry + (h * 0.94) / rows); ctx.stroke();
      }
    }
    ctx.restore();

    /* 돔 상판 — 돌 */
    ctx.beginPath();
    ctx.moveTo(x - w * 0.03, y + h * 0.13);
    ctx.quadraticCurveTo(o.x, y - h * 0.045, x + w * 1.03, y + h * 0.13);
    ctx.closePath();
    var dg = ctx.createLinearGradient(0, y - h * 0.04, 0, y + h * 0.16);
    dg.addColorStop(0, '#f4ecdc');
    dg.addColorStop(1, '#d8c4a6');
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,110,80,0.5)';
    ctx.lineWidth = Math.max(1.4, w * 0.014);
    ctx.stroke();

    /* 3단 문 */
    var dw = w * 0.62, dh = h * 0.155, gap = h * 0.038;
    var y0 = y + h * 0.26;
    for (var i = 0; i < 3; i++) {
      var dy = y0 + i * (dh + gap);
      var locked = (i >= 3 - lock);
      /* 문틀 */
      A.roundRect(ctx, o.x - dw / 2 - w * 0.03, dy - dh * 0.10, dw + w * 0.06, dh * 1.20, dh * 0.42);
      ctx.fillStyle = 'rgba(90,46,24,0.55)';
      ctx.fill();
      /* 문 */
      A.roundRect(ctx, o.x - dw / 2, dy, dw, dh, dh * 0.40);
      var fg = ctx.createLinearGradient(0, dy, 0, dy + dh);
      if (locked) { fg.addColorStop(0, '#8d9aa8'); fg.addColorStop(1, '#6d7a89'); }
      else { fg.addColorStop(0, '#ffcf7b'); fg.addColorStop(0.55, '#ff9a3c'); fg.addColorStop(1, '#d95a1e'); }
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, w * 0.010);
      ctx.strokeStyle = locked ? 'rgba(60,74,90,0.6)' : 'rgba(140,60,16,0.5)';
      ctx.stroke();
      if (!locked) {
        var fl = 0.30 + 0.24 * Math.sin(t * 5 + i * 1.7);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var rg = ctx.createRadialGradient(o.x, dy + dh * 0.62, 0, o.x, dy + dh * 0.62, dw * 0.62);
        rg.addColorStop(0, 'rgba(255,246,200,' + (0.55 * fl + 0.35) + ')');
        rg.addColorStop(1, 'rgba(255,150,40,0)');
        ctx.fillStyle = rg;
        A.roundRect(ctx, o.x - dw / 2, dy, dw, dh, dh * 0.40);
        ctx.fill();
        ctx.restore();
        /* 장작 불티 */
        ctx.save();
        ctx.globalAlpha = 0.55;
        for (var f2 = 0; f2 < 3; f2++) {
          var fx = o.x + (f2 - 1) * dw * 0.22 + Math.sin(t * 6 + f2 * 2 + i) * dw * 0.04;
          var fy = dy + dh * (0.55 + 0.18 * Math.abs(Math.sin(t * 7 + f2 + i)));
          ctx.beginPath();
          ctx.arc(fx, fy, Math.max(1, dw * 0.018), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,250,190,0.9)';
          ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        A.roundRect(ctx, o.x - w * 0.035, dy + dh * 0.34, w * 0.07, dh * 0.44, w * 0.014);
        ctx.fill();
        ctx.strokeStyle = 'rgba(70,86,104,0.95)';
        ctx.lineWidth = Math.max(1.4, w * 0.013);
        ctx.beginPath();
        ctx.arc(o.x, dy + dh * 0.34, w * 0.026, Math.PI, 0);
        ctx.stroke();
        /* 김이 새는 연기 */
        ctx.globalAlpha = 0.5;
        for (var s2 = 0; s2 < 2; s2++) {
          var ph2 = ((t * 0.8 + s2 * 0.5 + i * 0.3) % 1);
          ctx.beginPath();
          ctx.arc(o.x + (s2 ? 1 : -1) * w * 0.11 + Math.sin(ph2 * 6) * w * 0.03,
            dy - ph2 * h * 0.14, w * (0.028 + ph2 * 0.05), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(228,234,240,' + (0.55 * (1 - ph2)) + ')';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    /* 손잡이 · 받침 */
    A.roundRect(ctx, x - w * 0.02, y + h * 0.92, w * 1.04, h * 0.06, h * 0.02);
    var pg0 = ctx.createLinearGradient(0, y + h * 0.92, 0, y + h * 0.98);
    pg0.addColorStop(0, '#c98d55');
    pg0.addColorStop(1, '#9c663c');
    ctx.fillStyle = pg0;
    ctx.fill();
    ctx.restore();
  };

  /* 오븐 도어 위치(스프라이트 높이 대비) — 잠금 표시를 여기에 덮는다 */
  A.OVEN_DOORS = [[0.245, 0.385], [0.430, 0.575], [0.615, 0.760]];

  A.oven = function (ctx, o) {
    if (!A.spr.oven.ok) { A.ovenProcedural(ctx, o); return; }
    var w = o.w, h = w * A.spr.oven.h / A.spr.oven.w;
    var x = o.x - w / 2, y = o.y - h;
    var lock = o.lock || 0, t = o.t || 0;
    ctx.save();
    A.softShadow(ctx, o.x, o.y + w * 0.02, w * 0.52, w * 0.085, 0.30);
    ctx.drawImage(A.spr.oven.im, x, y, w, h);
    /* 잠긴 단 — 회색 문 + 자물쇠 + 김 */
    for (var i = 0; i < lock && i < 3; i++) {
      var d = A.OVEN_DOORS[2 - i];   /* 위에서부터 잠근다 */
      var dy = y + h * d[0], dh = h * (d[1] - d[0]);
      var dw = w * 0.40, dx = o.x - dw / 2;
      ctx.save();
      A.roundRect(ctx, dx, dy, dw, dh, dh * 0.34);
      var g = ctx.createLinearGradient(0, dy, 0, dy + dh);
      g.addColorStop(0, 'rgba(146,158,172,0.96)');
      g.addColorStop(1, 'rgba(104,116,130,0.96)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,84,100,0.7)';
      ctx.lineWidth = Math.max(1.2, w * 0.012);
      ctx.stroke();
      /* 자물쇠 */
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      A.roundRect(ctx, o.x - w * 0.035, dy + dh * 0.36, w * 0.07, dh * 0.40, w * 0.014);
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,86,104,0.95)';
      ctx.lineWidth = Math.max(1.3, w * 0.012);
      ctx.beginPath();
      ctx.arc(o.x, dy + dh * 0.36, w * 0.026, Math.PI, 0);
      ctx.stroke();
      /* 김 */
      ctx.globalAlpha = 0.55;
      for (var s2 = 0; s2 < 2; s2++) {
        var ph = ((t * 0.8 + s2 * 0.5 + i * 0.3) % 1);
        ctx.beginPath();
        ctx.arc(o.x + (s2 ? 1 : -1) * w * 0.13 + Math.sin(ph * 6) * w * 0.03,
          dy - ph * h * 0.06, w * (0.026 + ph * 0.05), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(228,234,240,' + (0.6 * (1 - ph)) + ')';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  A.ovenGlow = function (ctx, x, y, r, a, t) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    var pulse = 0.85 + 0.15 * Math.sin((t || 0) * 3.4);
    g.addColorStop(0, 'rgba(255,214,120,' + (0.5 * a * pulse) + ')');
    g.addColorStop(0.45, 'rgba(255,170,70,' + (0.24 * a) + ')');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 벨트
     o = {x0, x1, y, h, t, speed} */
  A.belt = function (ctx, o) {
    var h = o.h, y = o.y - h / 2;
    ctx.save();
    /* 벨트 판 */
    A.roundRect(ctx, o.x0, y, o.x1 - o.x0, h, h * 0.36);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#f2fbf7');
    g.addColorStop(0.5, '#dff3ec');
    g.addColorStop(1, '#c6e6dc');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(120,175,160,0.55)';
    ctx.stroke();
    /* 흐르는 무늬 */
    ctx.save();
    A.roundRect(ctx, o.x0 + 2, y + 2, o.x1 - o.x0 - 4, h - 4, h * 0.34);
    ctx.clip();
    var step = h * 0.9;
    var off = ((o.t || 0) * (o.speed || 40)) % step;
    ctx.strokeStyle = 'rgba(120,175,160,0.25)';
    ctx.lineWidth = 2;
    for (var x = o.x0 - step + off; x < o.x1 + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x + step * 0.4, y + h - 3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  };

  /* ------------------------------------------------------------- 레이저 빔 */
  A.beam = function (ctx, x0, y0, x1, y1, a, color) {
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color || 'rgba(120,220,255,' + (0.75 * a) + ')';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * a) + ')';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  /* 배경 매핑 — 그리기 전에도 좌표를 계산할 수 있게 순수 함수로 분리 */
  A.mapFor = function (w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    var iw = ok ? im.naturalWidth : 1080;
    var ih = ok ? im.naturalHeight : 1920;
    /* 세로 화면은 조리대가 캔버스 아래쪽(58%)에 오도록 살짝 당겨 쓴다 */
    var zoom = useTall ? 1.30 : 1.0;
    var s = Math.max(w / iw, h / ih) * zoom;
    var dw = iw * s, dh = ih * s;
    var target = useTall ? 0.575 : A.ANCH.wide.counter;
    var vCounter = useTall ? A.ANCH.tall.counter : A.ANCH.wide.counter;
    var dx = (w - dw) / 2;
    var dy = h * target - vCounter * ih * s;
    dy = Math.min(0, Math.max(h - dh, dy));
    dx = Math.min(0, Math.max(w - dw, dx));
    return { s: s, dx: dx, dy: dy, iw: iw, ih: ih };
  };

  /* --------------------------------------------------------------- 배경 그리기 */
  A.drawBg = function (ctx, w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    A.tallMode = useTall;
    if (ok) {
      var m = A.mapFor(w, h, useTall);
      A.map = m;
      var dw = m.iw * m.s, dh = m.ih * m.s;
      ctx.drawImage(im, m.dx, m.dy, dw, dh);
      var vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,0.05)');
      vg.addColorStop(0.66, 'rgba(255,255,255,0)');
      vg.addColorStop(1, 'rgba(60,40,20,0.10)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#fff3d6');
    sky.addColorStop(0.55, '#ffe6c2');
    sky.addColorStop(1, '#f7cfa4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    A.map = { s: 1, dx: 0, dy: 0, iw: w, ih: h };
    var wood = ctx.createLinearGradient(0, h * 0.55, 0, h * 0.78);
    wood.addColorStop(0, '#f6cd93');
    wood.addColorStop(1, '#e0ab68');
    ctx.fillStyle = wood;
    ctx.fillRect(0, h * 0.55, w, h * 0.24);
  };

  /* --------------------------------------------------------------- 타이틀 미리보기 */
  A.drawTitle = function (ctx, w, h, t) {
    var keepMap = A.map, keepTall = A.tallMode;
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.02;
    A.drawBg(ctx, w, h, useTall);

    var cy = h * 0.58;
    /* 조리대 위의 항 카드 두 장이 겹쳐 타오르는 장면 */
    var r = Math.min(w, h) * 0.105;
    var bob = Math.sin(t * 2) * r * 0.05;
    A.chip(ctx, { x: w * 0.40, y: cy, w: r * 2.0, h: r * 1.42, label: 'a^2', size: r * 0.72, glow: 0.6 });
    A.chip(ctx, { x: w * 0.555, y: cy - bob, w: r * 2.0, h: r * 1.42, label: 'a^3', size: r * 0.72, glow: 0.9 });
    /* 합체 불꽃 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var fg = ctx.createRadialGradient(w * 0.478, cy - r * 0.1, 0, w * 0.478, cy - r * 0.1, r * 1.15);
    var pulse = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.6));
    fg.addColorStop(0, 'rgba(255,240,180,' + (0.85 * pulse) + ')');
    fg.addColorStop(0.45, 'rgba(255,190,80,' + (0.35 * pulse) + ')');
    fg.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(w * 0.478, cy - r * 0.1, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    A.chip(ctx, { x: w * 0.478, y: cy - r * 1.05, w: r * 2.3, h: r * 1.5, label: 'a^5', size: r * 0.8, tone: TONE.hot, glow: 1.4 });

    /* 오븐 불빛 */
    A.ovenGlow(ctx, w * 0.10, h * 0.52, Math.min(w, h) * 0.20, 0.85, t);

    /* 셰프 */
    if (A.spr.chef.ok) {
      var ch = (h > w * 1.05 ? h * 0.24 : h * 0.40);
      var cw = ch * A.spr.chef.w / A.spr.chef.h;
      var px2 = w * 0.80, py2 = h * 0.86;
      var bob2 = Math.sin(t * 2.2) * ch * 0.012;
      A.softShadow(ctx, px2, py2, cw * 0.30, ch * 0.04, 0.24);
      ctx.drawImage(A.spr.chef.im, px2 - cw / 2, py2 - ch + bob2, cw, ch);
    }

    /* 반짝이 */
    ctx.save();
    for (var s = 0; s < 6; s++) {
      var ph = t * 1.4 + s * 1.7;
      var ax = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(ph)));
      var ay = h * (0.18 + 0.4 * (0.5 + 0.5 * Math.sin(ph * 0.7 + 1)));
      ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(ph * 2.1));
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(ax, ay, Math.min(w, h) * 0.007, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    A.map = keepMap; A.tallMode = keepTall;
  };

  global.Art2 = A;
})(window);
