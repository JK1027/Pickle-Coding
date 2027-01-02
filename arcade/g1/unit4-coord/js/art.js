/* ==========================================================================
   arcade/unit4-coord/js/art.js — 좌표 레이더 아트 레이어
   · 배경: 생성 3D 일러스트(하늘 공원 관제 데크 + 유리 레이더 테이블) 2종(와이드/세로)
   · 스프라이트: 생성 3D 컷아웃(보급 드론 · 침입 레이더 · 감시 코어)
   · 레이더 격자·축·눈금은 캔버스에 직접 그린다(해상도·반응형에 맞춰 선명하게)
   · 이미지가 없어도 엔진은 도형 실루엣으로 버틴다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  A._boards = {};          /* 구운 베젤 캐시 — 크기별 최근 2장 */
  var BASE = './assets/';

  function img(src) { var i = new Image(); i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false };
  function bgReady() {
    if (A.bg.okW && A.bg.okT && A.onReady) { try { A.onReady(); } catch (e) {} }
  }
  A.bg.wide.onload = function () { A.bg.okW = true; bgReady(); };
  A.bg.tall.onload = function () { A.bg.okT = true; bgReady(); };

  /* ------------------------------------------------------------- 스프라이트 */
  function spr(src, ratio) {
    var im = img(src);
    var o = { im: im, w: ratio, h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ok = true; };
    im.onerror = function () { o.ok = false; };
    return o;
  }
  A.spr = {
    drone: spr(BASE + 'spr/drone.webp', 1.45),
    raider: spr(BASE + 'spr/raider.webp', 1.44),
    core: spr(BASE + 'spr/core.webp', 1.02)
  };

  /* --------------------------------------------------------------- 도형 util */
  A.roundRect = function (ctx, x, y, w, h, r) {
    var rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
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

  A.rgba = function (hex, a) {
    var c = String(hex).replace('#', '');
    return 'rgba(' + parseInt(c.substr(0, 2), 16) + ',' + parseInt(c.substr(2, 2), 16) + ',' +
      parseInt(c.substr(4, 2), 16) + ',' + a + ')';
  };

  /* ------------------------------------------------------------- 배경 그리기
     cover 로 채우고, 테이블 가운데가 캔버스 가운데 오도록 세로 위치를 맞춘다. */
  A.drawBackground = function (ctx, w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih);
      var dw = iw * s, dh = ih * s;
      var dx = (w - dw) / 2;
      var uy = useTall ? 0.49 : 0.52;
      var dy = h * 0.5 - uy * dh;
      dy = Math.min(0, Math.max(h - dh, dy));
      ctx.drawImage(im, dx, dy, dw, dh);
      /* 비네트 그라디언트는 크기가 바뀔 때만 만든다(매 프레임 새로 만들지 않는다) */
      var vk = w + 'x' + h;
      var vg = A._vg;
      if (!vg || A._vgKey !== vk) {
        vg = A._vg = ctx.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, 'rgba(255,255,255,0.06)');
        vg.addColorStop(0.55, 'rgba(255,255,255,0)');
        vg.addColorStop(1, 'rgba(12,52,78,0.16)');
        A._vgKey = vk;
      }
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    var gk = 'f' + w + 'x' + h;
    if (!A._fg || A._fgKey !== gk) {
      var g = A._fg = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#bfe9ff');
      g.addColorStop(1, '#e8fbff');
      A._fgKey = gk;
    }
    ctx.fillStyle = A._fg;
    ctx.fillRect(0, 0, w, h);
  };

  /* ------------------------------------------------------------ 레이더 패널
     G = {px,py,pw,ph, ox,oy,u, xMin,xMax,yMin,yMax}  (engine이 계산) */
  A.wx = function (G, wx) { return G.ox + wx * G.u; };
  A.wy = function (G, wy) { return G.oy - wy * G.u; };

  /* ------------------------------------------------------------------ 베젤 굽기
     베젤·유리·광택·브래킷은 판이 도는 동안 전혀 변하지 않는데, 예전에는 매 프레임
     캔버스 전체 크기로 shadowBlur(18px)·그라디언트 3장·중첩 스트로크를 다시 그렸다.
     1920×945에서 이것 하나가 60fps를 30fps로 떨어뜨렸으므로, 레이아웃이 바뀔 때
     한 번만 오프스크린에 구워 두고 프레임마다 drawImage 1회로 그린다.
     열쇠는 (화면 크기 · dpr · 배경 종류) — 위치는 G.px/G.py 상대라 재사용된다. */
  A.buildPanelBg = function (G, useTall, dpr) {
    dpr = dpr || 1;
    var pw = Math.max(60, Math.round(G.pw)), ph = Math.max(60, Math.round(G.ph));
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    /* 배경 이미지가 늦게 로드되면(ok 0→1) 그 전에 구워 둔 판은 대체 그라디언트로
       굳어 있다 — 캐시 키에 ok를 넣어 이미지가 준비된 뒤 한 번 다시 굽게 한다 */
    var key = pw + 'x' + ph + '@' + dpr + (useTall ? 't' : 'w') + (ok ? '1' : '0');
    /* 레이더 판(격자 화면)과 상황 그래프 화면은 패널 크기가 달라 키가 다르다.
       타임어택처럼 두 화면이 번갈아 나오는 모드에서 매번 다시 긁지 않도록 2장까지
       들고 있는다(서로 다른 크기는 최근 2개만 유지). */
    var hit = A._boards[key];
    if (hit) {
      A._board = hit.cv; A._boardPad = hit.pad; A._boardDpr = hit.dpr; A._boardKey = key;
      return;
    }
    var bez = Math.max(9, Math.min(pw, ph) * 0.019);
    var pad = Math.ceil(bez + 34);            /* 그림자·베젤이 잘리지 않을 여유 */
    var W = pw + pad * 2, H = ph + pad * 2;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(W * dpr));
    cv.height = Math.max(1, Math.ceil(H * dpr));
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var G2 = { px: pad, py: pad, pw: pw, ph: ph };
    var r = Math.min(26, pw * 0.055);

    /* 베젤 그림자 */
    c.save();
    c.shadowColor = 'rgba(8,40,60,0.30)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 9;
    A.roundRect(c, G2.px - bez, G2.py - bez, pw + bez * 2, ph + bez * 2, r + bez);
    var bz = c.createLinearGradient(0, G2.py - bez, 0, G2.py + ph + bez);
    bz.addColorStop(0, '#fffdf6');
    bz.addColorStop(0.55, '#f6fbff');
    bz.addColorStop(1, '#e9f3fc');
    c.fillStyle = bz;
    c.fill();
    c.restore();

    A.roundRect(c, G2.px - bez, G2.py - bez, pw + bez * 2, ph + bez * 2, r + bez);
    c.strokeStyle = 'rgba(206,222,238,0.95)';
    c.lineWidth = 1.6;
    c.stroke();
    A.roundRect(c, G2.px - bez * 0.38, G2.py - bez * 0.38, pw + bez * 0.76, ph + bez * 0.76, r + bez * 0.38);
    c.strokeStyle = 'rgba(255,197,61,0.55)';
    c.lineWidth = 1.2;
    c.stroke();

    /* 화면 — 흐린 배경 + 유리 */
    c.save();
    A.roundRect(c, G2.px, G2.py, pw, ph, r);
    c.clip();
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      /* 흐린 배경은 반해상도에서 굽고 확대한다 — 어차피 블러라 차이가 없고,
         첫 베젤 굽기(70ms대 long task)가 1/4로 줄어든다. */
      var k = 0.5;
      var bw = Math.max(32, Math.round(pw * k)), bh = Math.max(32, Math.round(ph * k));
      var tmp = document.createElement('canvas');
      tmp.width = bw; tmp.height = bh;
      var tc = tmp.getContext('2d');
      try { tc.filter = 'blur(' + Math.max(2, Math.round(Math.min(pw, ph) * 0.012 * k)) + 'px) saturate(1.12) brightness(1.04)'; } catch (e) {}
      var s2 = Math.max(bw / iw, bh / ih) * 1.10;
      tc.drawImage(im, (bw - iw * s2) / 2, (bh - ih * s2) / 2, iw * s2, ih * s2);
      c.drawImage(tmp, G2.px, G2.py, pw, ph);
    } else {
      var g = c.createLinearGradient(0, G2.py, 0, G2.py + ph);
      g.addColorStop(0, '#d8f2ff');
      g.addColorStop(1, '#eafbf1');
      c.fillStyle = g;
      c.fillRect(G2.px, G2.py, pw, ph);
    }
    var glass = c.createLinearGradient(0, G2.py, 0, G2.py + ph);
    glass.addColorStop(0, 'rgba(246,253,255,0.64)');
    glass.addColorStop(0.55, 'rgba(232,249,255,0.60)');
    glass.addColorStop(1, 'rgba(214,241,252,0.70)');
    c.fillStyle = glass;
    c.fillRect(G2.px, G2.py, pw, ph);
    var gloss = c.createLinearGradient(0, G2.py, 0, G2.py + ph * 0.4);
    gloss.addColorStop(0, 'rgba(255,255,255,0.55)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gloss;
    c.fillRect(G2.px, G2.py, pw, ph * 0.4);
    var shade = c.createLinearGradient(0, G2.py + ph * 0.6, 0, G2.py + ph);
    shade.addColorStop(0, 'rgba(20,90,120,0)');
    shade.addColorStop(1, 'rgba(20,90,120,0.10)');
    c.fillStyle = shade;
    c.fillRect(G2.px, G2.py + ph * 0.6, pw, ph * 0.4);
    c.restore();

    /* 화면 테두리 */
    A.roundRect(c, G2.px + 0.8, G2.py + 0.8, pw - 1.6, ph - 1.6, r);
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    c.lineWidth = 2;
    c.stroke();
    A.roundRect(c, G2.px + 2.6, G2.py + 2.6, pw - 5.2, ph - 5.2, r - 2);
    c.strokeStyle = 'rgba(38,150,190,0.32)';
    c.lineWidth = 1.3;
    c.stroke();

    /* 모서리 브래킷 · 나사 */
    var L = Math.min(30, Math.min(pw, ph) * 0.05);
    var b = 11;
    c.save();
    c.strokeStyle = 'rgba(24,140,170,0.62)';
    c.lineWidth = 2.3;
    c.lineCap = 'round';
    [[G2.px + b, G2.py + b, 1, 1], [G2.px + pw - b, G2.py + b, -1, 1],
      [G2.px + b, G2.py + ph - b, 1, -1], [G2.px + pw - b, G2.py + ph - b, -1, -1]].forEach(function (q) {
      c.beginPath();
      c.moveTo(q[0] + L * q[2], q[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(q[0], q[1] + L * q[3]);
      c.stroke();
    });
    c.fillStyle = 'rgba(186,204,222,0.95)';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (sgn) {
      var sx = G2.px + pw / 2 + sgn[0] * (pw / 2 + bez * 0.5);
      var sy = G2.py + ph / 2 + sgn[1] * (ph / 2 + bez * 0.5);
      c.beginPath();
      c.arc(sx, sy, Math.max(1.5, bez * 0.16), 0, Math.PI * 2);
      c.fill();
    });
    c.restore();

    A._boards[key] = { cv: cv, pad: pad, dpr: dpr };
    var keys = Object.keys(A._boards);
    if (keys.length > 2) {
      for (var ki = 0; ki < keys.length - 2; ki++) if (keys[ki] !== key) delete A._boards[keys[ki]];
    }
    A._board = cv;
    A._boardPad = pad;
    A._boardDpr = dpr;
    A._boardKey = key;
  };

  A.drawPanel = function (ctx, G, opts) {
    opts = opts || {};
    /* 구워 둔 베젤 한 장 — 프레임 비용은 drawImage 1회 */
    if (A._board) {
      var pd = A._boardPad;
      ctx.drawImage(A._board, G.px - pd, G.py - pd, A._board.width / A._boardDpr, A._board.height / A._boardDpr);
      return;
    }
    /* 폴백(굽기 전 한두 프레임) — 예전 경로 그대로 */
    var r = Math.min(26, G.pw * 0.055);
    var bez = Math.max(9, Math.min(G.pw, G.ph) * 0.019);

    /* 베젤 그림자 */
    ctx.save();
    ctx.shadowColor = 'rgba(8,40,60,0.30)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 9;
    A.roundRect(ctx, G.px - bez, G.py - bez, G.pw + bez * 2, G.ph + bez * 2, r + bez);
    var bz = ctx.createLinearGradient(0, G.py - bez, 0, G.py + G.ph + bez);
    bz.addColorStop(0, '#fffdf6');
    bz.addColorStop(0.55, '#f6fbff');
    bz.addColorStop(1, '#e9f3fc');
    ctx.fillStyle = bz;
    ctx.fill();
    ctx.restore();

    A.roundRect(ctx, G.px - bez, G.py - bez, G.pw + bez * 2, G.ph + bez * 2, r + bez);
    ctx.strokeStyle = 'rgba(206,222,238,0.95)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    A.roundRect(ctx, G.px - bez * 0.38, G.py - bez * 0.38, G.pw + bez * 0.76, G.ph + bez * 0.76, r + bez * 0.38);
    ctx.strokeStyle = 'rgba(255,197,61,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* 화면 — 흐린 배경 + 유리 */
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, r);
    ctx.clip();

    var glass = ctx.createLinearGradient(0, G.py, 0, G.py + G.ph);
    glass.addColorStop(0, 'rgba(246,253,255,0.64)');
    glass.addColorStop(0.55, 'rgba(232,249,255,0.60)');
    glass.addColorStop(1, 'rgba(214,241,252,0.70)');
    ctx.fillStyle = glass;
    ctx.fillRect(G.px, G.py, G.pw, G.ph);
    /* 위쪽 광택 */
    var gloss = ctx.createLinearGradient(0, G.py, 0, G.py + G.ph * 0.4);
    gloss.addColorStop(0, 'rgba(255,255,255,0.55)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(G.px, G.py, G.pw, G.ph * 0.4);
    /* 아래쪽 그늘 */
    var shade = ctx.createLinearGradient(0, G.py + G.ph * 0.6, 0, G.py + G.ph);
    shade.addColorStop(0, 'rgba(20,90,120,0)');
    shade.addColorStop(1, 'rgba(20,90,120,0.10)');
    ctx.fillStyle = shade;
    ctx.fillRect(G.px, G.py + G.ph * 0.6, G.pw, G.ph * 0.4);
    ctx.restore();

    /* 화면 테두리 */
    A.roundRect(ctx, G.px + 0.8, G.py + 0.8, G.pw - 1.6, G.ph - 1.6, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
    A.roundRect(ctx, G.px + 2.6, G.py + 2.6, G.pw - 5.2, G.ph - 5.2, r - 2);
    ctx.strokeStyle = 'rgba(38,150,190,0.32)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    /* 모서리 브래킷 */
    var L = Math.min(30, Math.min(G.pw, G.ph) * 0.05);
    var b = 11;
    ctx.save();
    ctx.strokeStyle = 'rgba(24,140,170,0.62)';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    var corners = [[G.px + b, G.py + b, 1, 1], [G.px + G.pw - b, G.py + b, -1, 1], [G.px + b, G.py + G.ph - b, 1, -1], [G.px + G.pw - b, G.py + G.ph - b, -1, -1]];
    corners.forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] + L * c[2], c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + L * c[3]);
      ctx.stroke();
    });
    /* 베젤 나사 */
    ctx.fillStyle = 'rgba(186,204,222,0.95)';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (sgn) {
      var sx = G.px + G.pw / 2 + sgn[0] * (G.pw / 2 + bez * 0.5);
      var sy = G.py + G.ph / 2 + sgn[1] * (G.ph / 2 + bez * 0.5);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.5, bez * 0.16), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  /* 스윕 빛줄기 — 레이더가 도는 느낌 */
  A.drawSweep = function (ctx, G, t) {
    var cx = A.wx(G, 0), cy = A.wy(G, 0);
    var R = Math.max(G.pw, G.ph) * 1.05;
    var a0 = (t * 0.62) % (Math.PI * 2);
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(26, G.pw * 0.06));
    ctx.clip();
    var spread = 0.34;
    /* 반지름·중심이 그대로면 그라디언트도 그대로다 — 레이아웃이 바뀔 때만 만든다 */
    var sk = Math.round(cx) + ',' + Math.round(cy) + ',' + Math.round(R);
    if (!A._sweepG || A._sweepKey !== sk) {
      var g = A._sweepG = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, 'rgba(90,215,255,0.16)');
      g.addColorStop(0.65, 'rgba(90,215,255,0.07)');
      g.addColorStop(1, 'rgba(120,235,255,0)');
      A._sweepKey = sk;
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, a0 - spread, a0);
    ctx.closePath();
    ctx.fillStyle = A._sweepG;
    ctx.fill();
    /* 동심원 */
    ctx.strokeStyle = 'rgba(40,150,190,0.11)';
    ctx.lineWidth = 1;
    for (var k = 1; k <= 2; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, G.u * k * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    /* 빛줄기 끝 선 — 너무 진하면 화면을 가로지르는 흰 긁힘처럼 보였다 */
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    ctx.strokeStyle = 'rgba(30,150,190,0.20)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  };

  /* ---------------------------------------------------------------- 격자·축 */
  A.drawGrid = function (ctx, G, opts) {
    opts = opts || {};
    var x, y, i;
    /* 눈금 숫자의 음수도 문항·좌표 표기와 같은 수학 부호(−)로 — ASCII 하이픈(-)과 섞이지 않게 */
    function tickTxt(n) { return n < 0 ? '−' + (-n) : String(n); }
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(26, G.pw * 0.06));
    ctx.clip();

    /* 사분면 옅은 색 (2단원 도우미) */
    if (opts.quads) {
      var qx0 = A.wx(G, 0), qy0 = A.wy(G, 0);
      var colorA = ['rgba(255,197,61,0.16)', 'rgba(110,225,200,0.16)', 'rgba(120,180,250,0.15)', 'rgba(255,143,163,0.13)'];
      var boxes = [
        [qx0, G.py, G.px + G.pw - qx0, qy0 - G.py],
        [G.px, G.py, qx0 - G.px, qy0 - G.py],
        [G.px, qy0, qx0 - G.px, G.py + G.ph - qy0],
        [qx0, qy0, G.px + G.pw - qx0, G.py + G.ph - qy0]
      ];
      for (i = 0; i < 4; i++) {
        ctx.fillStyle = colorA[i];
        ctx.fillRect(boxes[i][0], boxes[i][1], boxes[i][2], boxes[i][3]);
      }
    }

    /* 1칸 눈금선 */
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(24,105,145,0.30)';
    ctx.beginPath();
    for (x = Math.ceil(G.xMin); x <= G.xMax; x++) {
      if (x === 0) continue;
      var px = Math.round(A.wx(G, x)) + 0.5;
      ctx.moveTo(px, G.py + 4);
      ctx.lineTo(px, G.py + G.ph - 4);
    }
    for (y = Math.ceil(G.yMin); y <= G.yMax; y++) {
      if (y === 0) continue;
      var py = Math.round(A.wy(G, y)) + 0.5;
      ctx.moveTo(G.px + 4, py);
      ctx.lineTo(G.px + G.pw - 4, py);
    }
    ctx.stroke();

    /* 축 */
    var ox = A.wx(G, 0), oy = A.wy(G, 0);
    var xa = Math.max(G.px + 6, Math.min(G.px + G.pw - 6, ox));
    var ya = Math.max(G.py + 6, Math.min(G.py + G.ph - 6, oy));
    ctx.save();
    ctx.shadowColor = 'rgba(120,215,240,0.85)';
    ctx.shadowBlur = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(12,84,118,0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(G.px + 8, ya);
    ctx.lineTo(G.px + G.pw - 8, ya);
    ctx.moveTo(xa, G.py + G.ph - 8);
    ctx.lineTo(xa, G.py + 8);
    ctx.stroke();
    ctx.restore();

    /* 축 화살표 */
    function head(ax, ay, dx, dy) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - dx * 10 - dy * 4.8, ay - dy * 10 - dx * 4.8);
      ctx.lineTo(ax - dx * 10 + dy * 4.8, ay - dy * 10 + dx * 4.8);
      ctx.closePath();
      ctx.fillStyle = 'rgba(12,84,118,0.92)';
      ctx.fill();
    }
    head(G.px + G.pw - 8, ya, 1, 0);
    head(xa, G.py + 8, 0, 1);

    /* 눈금 숫자 */
    var fs = Math.max(9, Math.min(15, G.u * 0.235));
    ctx.font = '800 ' + fs.toFixed(1) + 'px ui-monospace,SFMono-Regular,Menlo,monospace';
    ctx.fillStyle = 'rgba(16,80,112,0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    /* 모서리 브래킷 팔 길이(아래 브래킷 그리기와 같은 식) — 상황 그래프처럼
       x축이 바닥 가까이 있을 때 오른쪽 끝 눈금 숫자(8)가 브래킷에 걸쳐
       글자가 동강 나 보이던 것을, 겹치는 자리면 숫자를 건너뛰어 피한다 */
    var brL = Math.min(30, Math.min(G.pw, G.ph) * 0.05);
    for (x = Math.ceil(G.xMin); x <= G.xMax; x++) {
      if (x === 0) continue;
      var nx = A.wx(G, x);
      if (nx < G.px + 12 || nx > G.px + G.pw - 14) continue;
      if (nx + fs * 0.45 > G.px + G.pw - 11 - brL && ya + 5 + fs > G.py + G.ph - 16) continue;
      ctx.fillText(tickTxt(x), nx, ya + 5);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (y = Math.ceil(G.yMin); y <= G.yMax; y++) {
      if (y === 0) continue;
      var ny = A.wy(G, y);
      if (ny < G.py + 14 || ny > G.py + G.ph - 14) continue;
      ctx.fillText(tickTxt(y), xa + 6, ny);
    }
    /* 원점 */
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = '800 ' + (fs - 1).toFixed(1) + 'px ui-monospace,SFMono-Regular,Menlo,monospace';
    ctx.fillStyle = 'rgba(16,80,112,0.55)';
    ctx.fillText('O', xa - 5, ya + 5);

    /* 축 이름 */
    var afs = Math.max(11, Math.min(17, G.u * 0.30));
    ctx.font = '900 ' + afs.toFixed(1) + 'px "Pretendard","Noto Sans KR",sans-serif';
    ctx.fillStyle = '#0e7f86';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    if (opts.graph) {
      ctx.textAlign = 'right';
      ctx.fillText('시간(분)', G.px + G.pw - 16, ya - 11);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '900 ' + (afs - 1).toFixed(1) + 'px "Pretendard","Noto Sans KR",sans-serif';
      ctx.fillStyle = 'rgba(14,127,134,0.92)';
      /* 세로축 이름은 맨 위 눈금(8) 옆이 아니라 눈금 위 빈 자리에 — 좁은 화면에서
         눈금 숫자와 겹치던 문제 */
      ctx.fillText(opts.yLabel || '값', xa + 11, G.py + 5);
    } else {
      ctx.fillText('x', G.px + G.pw - 16, ya - 7);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('y', xa + 7, G.py + 6);
    }

    /* 사분면 이름 */
    if (opts.quads) {
      var qn = ['제1사분면', '제2사분면', '제3사분면', '제4사분면'];
      var pos = [
        [A.wx(G, (0 + G.xMax) / 2), A.wy(G, G.yMax * 0.74)],
        [A.wx(G, (0 + G.xMin) / 2), A.wy(G, G.yMax * 0.74)],
        [A.wx(G, (0 + G.xMin) / 2), A.wy(G, G.yMin * 0.74)],
        [A.wx(G, (0 + G.xMax) / 2), A.wy(G, G.yMin * 0.74)]
      ];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.max(10, Math.min(15, G.u * 0.23)).toFixed(1) + 'px "Pretendard","Noto Sans KR",sans-serif';
      for (i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(14,86,120,0.52)';
        ctx.fillText(qn[i], pos[i][0], pos[i][1]);
      }
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 상황 그래프 */
  A.drawGraph = function (ctx, G, g, opts) {
    opts = opts || {};
    var pts = g.pts;
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(26, G.pw * 0.06));
    ctx.clip();

    /* 그래프 영역 옅은 바탕 */
    ctx.fillStyle = 'rgba(60,190,220,0.09)';
    ctx.fillRect(A.wx(G, 0), A.wy(G, G.yMax), G.u * G.xMax, G.u * G.yMax);

    /* 궤적 (글로우 + 라인) */
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      ctx.moveTo(A.wx(G, pts[0][0]), A.wy(G, pts[0][1]));
      for (var i = 1; i < pts.length; i++) ctx.lineTo(A.wx(G, pts[i][0]), A.wy(G, pts[i][1]));
      if (pass === 0) {
        ctx.strokeStyle = 'rgba(80,200,225,0.30)';
        ctx.lineWidth = 11;
      } else {
        ctx.strokeStyle = '#1477ad';
        ctx.lineWidth = 3.8;
      }
      ctx.stroke();
    }

    /* 꼭짓점 점 */
    for (var j = 0; j < pts.length; j++) {
      ctx.beginPath();
      ctx.arc(A.wx(G, pts[j][0]), A.wy(G, pts[j][1]), 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#1477ad';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    /* 그래프 제목 — 왼쪽 위 세로축 이름과 겹치면 제목 상자를 오른쪽으로 밀어 피한다.
       568×320·640×360·667×375처럼 판이 작아 글자가 판 폭을 거의 채우면
       '수조의 물 높이' 제목 상자가 '물 높이(cm)'를 덮어 축 이름을 읽을 수 없었다 */
    var tfs = Math.max(11, Math.min(15, G.u * 0.22));
    ctx.font = '900 ' + tfs.toFixed(1) + 'px "Pretendard","Noto Sans KR",sans-serif';
    ctx.save();
    var tw = ctx.measureText(g.title || '').width;
    var boxW = tw + 20, boxH = tfs * 1.6;
    var minLeft = G.px + 6;
    if (opts && opts.yLabel) {
      var afs2 = Math.max(11, Math.min(17, G.u * 0.30)) - 1;
      ctx.save();
      ctx.font = '900 ' + afs2.toFixed(1) + 'px "Pretendard","Noto Sans KR",sans-serif';
      minLeft = Math.max(minLeft, G.ox + 11 + ctx.measureText(opts.yLabel).width + 6);
      ctx.restore();
    }
    var boxX = G.px + G.pw / 2 - boxW / 2;
    if (boxX < minLeft) boxX = minLeft;
    if (boxX + boxW > G.px + G.pw - 4) boxX = Math.max(G.px + 4, G.px + G.pw - 4 - boxW);
    A.roundRect(ctx, boxX, G.py + 9, boxW, boxH, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(47,159,224,0.30)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(16,86,120,0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.title || '', boxX + boxW / 2, G.py + 9 + boxH / 2);
    ctx.restore();
    ctx.restore();
  };

  /* ------------------------------------------------------------ 격자 정적 캐시
     격자·축·눈금 숫자·사분면 이름·상황 그래프는 판이 도는 동안 전혀 변하지 않는데
     예전에는 매 프레임 축 shadowBlur·fillText 20여 회·스트로크 수십 회를 반복했다.
     (팅·레이더 스윕만 동적으로 남긴다.) 레이아웃과 화면 종류(격자/사분면/그래프)마다
     한 번 오프스크린에 구워 두고 프레임마다 drawImage 한 번으로 그린다. */
  A._boards2 = {};
  A.drawBoard = function (ctx, G, opts, w, h, dpr) {
    opts = opts || {};
    dpr = dpr || 1;
    var kind = opts.graph ? ('g:' + (opts.gname || opts.yLabel || 'g')) : (opts.quads ? 'q' : 'n');
    var key = Math.round(w) + 'x' + Math.round(h) + '@' + dpr + '|' + kind;
    var cv = A._boards2[key];
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      var c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.drawGrid(c, G, opts.graph ? { graph: true, yLabel: opts.yLabel } : { quads: !!opts.quads });
      if (opts.graph && opts.graphObj) A.drawGraph(c, G, opts.graphObj, { yLabel: opts.yLabel });
      A._boards2[key] = cv;
      var keys = Object.keys(A._boards2);
      if (keys.length > 3) delete A._boards2[keys[0]];
    }
    ctx.drawImage(cv, 0, 0, w, h);
  };

  /* --------------------------------------------------------------- 드론 그리기 */
  A.drawDrone = function (ctx, key, x, y, size, opts) {
    opts = opts || {};
    var s = A.spr[key];
    var im = s.im;
    var w = size, h = size * (s.h / s.w || 1);
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.shadow !== false) {
      ctx.beginPath();
      ctx.ellipse(0, h * 0.44, w * 0.30, h * 0.13, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20,60,80,0.18)';
      ctx.fill();
    }
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    if (s.ok) {
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
    } else {
      /* 폴백 실루엣 */
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.34, h * 0.30, 0, 0, Math.PI * 2);
      ctx.fillStyle = key === 'raider' ? '#e2576f' : (key === 'core' ? '#25607d' : '#6fd8b0');
      ctx.fill();
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 타이틀 미리보기
     작은 레이더 유리에 격자·축·드론·스윕을 그린 장면 */
  A.drawTitle = function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.05;
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var sc = Math.max(w / iw, h / ih) * 1.16;
      var dw = iw * sc, dh = ih * sc;
      var dx = w / 2 - 0.5 * dw;
      var uy = useTall ? 0.49 : 0.52;
      var dy = h * 0.5 - uy * dh;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(0, 0, w, h, 26) : ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    } else {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#bfe9ff');
      g0.addColorStop(1, '#e4f9ff');
      ctx.fillStyle = g0;
      ctx.fillRect(0, 0, w, h);
    }

    /* 작은 레이더 패널 */
    var pw = Math.min(w * 0.72, h * 0.86), ph = pw * (useTall ? 1.15 : 0.78);
    var px = (w - pw) / 2, py = h * 0.5 - ph / 2;
    var u = Math.min(pw / 9, ph / 8);
    var G = { px: px, py: py, pw: pw, ph: ph, ox: px + pw / 2, oy: py + ph / 2, u: u, xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
    ctx.save();
    A.roundRect(ctx, px, py, pw, ph, 20);
    ctx.clip();
    var pg2 = ctx.createLinearGradient(px, py, px, py + ph);
    pg2.addColorStop(0, 'rgba(240,252,255,0.80)');
    pg2.addColorStop(1, 'rgba(210,242,252,0.82)');
    ctx.fillStyle = pg2;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(26,110,150,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = -4; i <= 4; i++) {
      ctx.moveTo(G.ox + i * u, py); ctx.lineTo(G.ox + i * u, py + ph);
      ctx.moveTo(px, G.oy + i * u); ctx.lineTo(px + pw, G.oy + i * u);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(12,84,118,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px + 4, G.oy); ctx.lineTo(px + pw - 4, G.oy);
    ctx.moveTo(G.ox, py + ph - 4); ctx.lineTo(G.ox, py + 4);
    ctx.stroke();
    ctx.restore();

    /* 스윕 */
    var R = Math.max(pw, ph);
    var a0 = (t * 0.9) % (Math.PI * 2);
    var gg = ctx.createRadialGradient(G.ox, G.oy, 0, G.ox, G.oy, R * 0.9);
    gg.addColorStop(0, 'rgba(110,230,255,0.22)');
    gg.addColorStop(1, 'rgba(110,230,255,0)');
    ctx.save();
    A.roundRect(ctx, px, py, pw, ph, 20);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(G.ox, G.oy);
    ctx.arc(G.ox, G.oy, R, a0 - 0.5, a0);
    ctx.closePath();
    ctx.fillStyle = gg;
    ctx.fill();
    ctx.restore();

    /* 드론들 */
    var bob = Math.sin(t * 1.8) * u * 0.10;
    A.drawDrone(ctx, 'raider', A.wx(G, -1.6), A.wy(G, 2.1) + bob, u * 1.25, { shadow: false });
    A.drawDrone(ctx, 'drone', A.wx(G, 2.1), A.wy(G, -1.5) - bob, u * 1.35, { shadow: false });
    A.drawDrone(ctx, 'drone', A.wx(G, -2.4), A.wy(G, -2.2), u * 0.95, { shadow: false });

    /* 조준 링 */
    var lx = A.wx(G, 1.2), ly = A.wy(G, 1.6);
    ctx.beginPath();
    ctx.arc(lx, ly, u * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(226,87,111,0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - u * 0.62, ly); ctx.lineTo(lx - u * 0.20, ly);
    ctx.moveTo(lx + u * 0.20, ly); ctx.lineTo(lx + u * 0.62, ly);
    ctx.moveTo(lx, ly - u * 0.62); ctx.lineTo(lx, ly - u * 0.20);
    ctx.moveTo(lx, ly + u * 0.20); ctx.lineTo(lx, ly + u * 0.62);
    ctx.strokeStyle = 'rgba(226,87,111,0.7)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    /* 반짝이 */
    for (var s = 0; s < 5; s++) {
      var ph2 = t * 1.7 + s * 1.8;
      var ax = G.ox + Math.cos(ph2) * u * (2.2 + 0.5 * Math.sin(ph2 * 2));
      var ay = G.oy + Math.sin(ph2 * 0.9) * u * 1.8;
      ctx.globalAlpha = 0.30 + 0.45 * Math.abs(Math.sin(ph2 * 2.1));
      ctx.fillStyle = '#fff8c8';
      ctx.beginPath();
      ctx.arc(ax, ay, u * 0.07, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  global.Art4 = A;
})(window);
