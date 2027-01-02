/* ==========================================================================
   arcade/unit5-figure/js/art.js — 「레이저 작도 · 크리스탈 기하 공방」 아트 레이어
   · 배경: 생성 3D 일러스트(수정 기하 온실 + 크리스탈 작도 공방) 2종(와이드/세로)
   · 스프라이트: 생성 3D 컷아웃(크리스탈 센서 · 기하 골렘)
   · 작도대(패널)·도형·각도 호·크리스탈·빔은 캔버스에 직접 그린다(반응형 선명도)
   · 이미지가 없어도 엔진은 도형 실루엣으로 버틴다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';
  var SANS = '"Pretendard","Noto Sans KR",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';

  function img(src) { var i = new Image(); i.src = src; return i; }

  /* --------------------------------------------------------------- 배경 */
  A.bg = { wide: img(BASE + 'bg-wide.jpg'), tall: img(BASE + 'bg-tall.jpg'), okW: false, okT: false };
  /* 배경 이미지는 와이드·세로가 따로 늦게 도착한다 — 둘 다 기다리지 않고 지금
     방향 이미지가 올 때마다 정적 배경을 다시 구워, 먼저 온 쪽 화면이 대체
     그라디언트로 굳어 있지 않게 한다 */
  function bgReady() {
    if (A.onReady) { try { A.onReady(); } catch (e) {} }
  }
  A.bg.wide.onload = function () { A.bg.okW = true; bgReady(); };
  A.bg.tall.onload = function () { A.bg.okT = true; bgReady(); };

  /* ------------------------------------------------------------- 스프라이트 */
  function spr(src) {
    var im = img(src);
    var o = { im: im, w: 1, h: 1, ok: false };
    im.onload = function () { o.w = im.naturalWidth; o.h = im.naturalHeight; o.ok = true; if (A.onSprite) { try { A.onSprite(); } catch (e) {} } };
    im.onerror = function () { o.ok = false; };
    return o;
  }
  A.spr = {
    crystal: spr(BASE + 'spr/crystal.webp'),
    crystal2: spr(BASE + 'spr/crystal-rose.webp'),
    golem: spr(BASE + 'spr/golem.webp')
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

  A.rgba = function (hex, a) {
    var c = String(hex).replace('#', '');
    return 'rgba(' + parseInt(c.substr(0, 2), 16) + ',' + parseInt(c.substr(2, 2), 16) + ',' +
      parseInt(c.substr(4, 2), 16) + ',' + a + ')';
  };

  A.rad = function (deg) { return deg * Math.PI / 180; };

  /* ------------------------------------------------------------- 좌표 변환
     G = { px,py,pw,ph, R, cx,cy }  cx,cy = 발광기(원점) 위치 */
  A.wx = function (G, ux) { return G.cx + ux * G.R; };
  A.wy = function (G, uy) { return G.cy - uy * G.R; };
  A.ux = function (G, px) { return (px - G.cx) / G.R; };
  A.uy = function (G, py) { return (G.cy - py) / G.R; };

  /* ------------------------------------------------------------- 배경 그리기 */
  A.drawBackground = function (ctx, w, h, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih);
      var dw = iw * s, dh = ih * s;
      var dx = (w - dw) / 2;
      var uy = useTall ? 0.52 : 0.5;
      var dy = h * 0.5 - uy * dh;
      dy = Math.min(0, Math.max(h - dh, dy));
      ctx.drawImage(im, dx, dy, dw, dh);
      var vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(255,255,255,0.04)');
      vg.addColorStop(0.6, 'rgba(255,255,255,0)');
      vg.addColorStop(1, 'rgba(14,60,72,0.14)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#cdfff4');
    g.addColorStop(1, '#e9fbff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };

  /* 패널 뒤 흐림 배경 — 레이아웃이 바뀔 때 한 번만 만든다 */
  A.buildPanelBg = function (G, useTall) {
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    var pad = 46;
    var w = Math.max(60, Math.round(G.pw + pad * 2)), h = Math.max(60, Math.round(G.ph + pad * 2));
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var c = cv.getContext('2d');
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih) * 1.1;
      var dw = iw * s, dh = ih * s;
      c.save();
      try { c.filter = 'blur(' + Math.max(3, Math.round(Math.min(w, h) * 0.014)) + 'px) saturate(1.15) brightness(1.06)'; } catch (e) {}
      c.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
      c.restore();
    } else {
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#d9fbf3');
      g.addColorStop(1, '#eefcff');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    A._bgCanvas = cv;
    A._bgOff = { x: G.px - pad, y: G.py - pad, pad: pad };
  };

  /* 정적 배경(배경 일러스트 + 작도대 패널)을 기기 해상도로 한 번만 그려 둔다.
     매 프레임 panel 의 shadowBlur·큰 그라데이션·각도기 눈금을 다시 래스터화하면
     고해상도 기기(dpr 2)에서 프레임이 10fps 근처로 떨어진다 → 한 장만 blit. */
  A.buildStatic = function (G, view) {
    var w = Math.max(1, Math.round(view.w)), h = Math.max(1, Math.round(view.h));
    var dpr = view.dpr || 1;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (A.buildPanelBg) A.buildPanelBg(G, view.tall);
    A.drawBackground(c, w, h, view.tall);
    A.drawPanel(c, G, {});
    A._static = cv;
    A._staticView = { w: w, h: h, dpr: dpr };
  };
  A.drawStatic = function (ctx, w, h) {
    if (!A._static || !A._staticView || A._staticView.w !== w || A._staticView.h !== h) return false;
    ctx.drawImage(A._static, 0, 0, w, h);
    return true;
  };

  /* ------------------------------------------------------------ 작도대 패널
     청록 유리 작업대 + 놋쇠 테두리 + 각도기 눈금 */
  A.drawPanel = function (ctx, G, opts) {
    opts = opts || {};
    var r = Math.min(G.pw, G.ph) * 0.09;
    var bez = Math.max(7, Math.min(G.pw, G.ph) * 0.016);

    /* 테두리 그림자 */
    ctx.save();
    ctx.shadowColor = 'rgba(8,50,58,0.32)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    A.roundRect(ctx, G.px - bez, G.py - bez, G.pw + bez * 2, G.ph + bez * 2, r + bez);
    var bz = ctx.createLinearGradient(0, G.py - bez, 0, G.py + G.ph + bez);
    bz.addColorStop(0, '#fffdf2');
    bz.addColorStop(0.5, '#f4fffc');
    bz.addColorStop(1, '#dff3ee');
    ctx.fillStyle = bz;
    ctx.fill();
    ctx.restore();

    A.roundRect(ctx, G.px - bez, G.py - bez, G.pw + bez * 2, G.ph + bez * 2, r + bez);
    ctx.strokeStyle = 'rgba(186,214,208,0.95)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    A.roundRect(ctx, G.px - bez * 0.4, G.py - bez * 0.4, G.pw + bez * 0.8, G.ph + bez * 0.8, r + bez * 0.4);
    ctx.strokeStyle = 'rgba(255,197,61,0.62)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* 화면 — 흐린 배경 + 유리 */
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, r);
    ctx.clip();
    if (A._bgCanvas && A._bgOff) {
      ctx.drawImage(A._bgCanvas, A._bgOff.x, A._bgOff.y, A._bgCanvas.width, A._bgCanvas.height);
    }
    var glass = ctx.createLinearGradient(0, G.py, 0, G.py + G.ph);
    glass.addColorStop(0, 'rgba(238,255,251,0.72)');
    glass.addColorStop(0.5, 'rgba(226,251,247,0.66)');
    glass.addColorStop(1, 'rgba(212,244,242,0.74)');
    ctx.fillStyle = glass;
    ctx.fillRect(G.px, G.py, G.pw, G.ph);
    var gloss = ctx.createLinearGradient(0, G.py, 0, G.py + G.ph * 0.36);
    gloss.addColorStop(0, 'rgba(255,255,255,0.62)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(G.px, G.py, G.pw, G.ph * 0.36);
    var shade = ctx.createLinearGradient(0, G.py + G.ph * 0.62, 0, G.py + G.ph);
    shade.addColorStop(0, 'rgba(16,92,88,0)');
    shade.addColorStop(1, 'rgba(16,92,88,0.12)');
    ctx.fillStyle = shade;
    ctx.fillRect(G.px, G.py + G.ph * 0.62, G.pw, G.ph * 0.38);
    ctx.restore();

    /* 눈금 링(각도기) — 원점 둘레 10° 간격 */
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, r);
    ctx.clip();
    var rr = G.R;
    ctx.strokeStyle = 'rgba(24,132,124,0.16)';
    ctx.lineWidth = 1;
    for (var d = 0; d < 360; d += 10) {
      var big = d % 30 === 0;
      var a = A.rad(d);
      var r0 = rr * (big ? 0.90 : 0.935), r1 = rr * 0.965;
      ctx.beginPath();
      ctx.moveTo(G.cx + Math.cos(a) * r0, G.cy - Math.sin(a) * r0);
      ctx.lineTo(G.cx + Math.cos(a) * r1, G.cy - Math.sin(a) * r1);
      ctx.lineWidth = big ? 1.4 : 0.9;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(G.cx, G.cy, rr * 0.965, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(24,132,124,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    /* 작업 원판 — 가운데가 밝고 바깥으로 갈수록 살짝 가라앉는 유리 */
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, r);
    ctx.clip();
    var vg = ctx.createRadialGradient(G.cx, G.cy, G.R * 0.15, G.cx, G.cy, Math.max(G.pw, G.ph) * 0.78);
    vg.addColorStop(0, 'rgba(255,255,255,0.30)');
    vg.addColorStop(0.62, 'rgba(255,255,255,0.04)');
    vg.addColorStop(1, 'rgba(10,74,74,0.14)');
    ctx.fillStyle = vg;
    ctx.fillRect(G.px, G.py, G.pw, G.ph);
    /* 작업 원 테두리 */
    ctx.beginPath();
    ctx.arc(G.cx, G.cy, G.R * 1.03, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(24,140,132,0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    /* 대각 광택 */
    var gl = ctx.createLinearGradient(G.px, G.py, G.px + G.pw * 0.7, G.py + G.ph);
    gl.addColorStop(0, 'rgba(255,255,255,0.18)');
    gl.addColorStop(0.35, 'rgba(255,255,255,0)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(G.px, G.py, G.pw, G.ph);
    ctx.restore();

    /* 화면 테두리 */
    A.roundRect(ctx, G.px + 0.8, G.py + 0.8, G.pw - 1.6, G.ph - 1.6, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
    A.roundRect(ctx, G.px + 2.8, G.py + 2.8, G.pw - 5.6, G.ph - 5.6, r - 2);
    ctx.strokeStyle = 'rgba(32,150,142,0.34)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    /* 모서리 브래킷 + 놋쇠 나사 */
    var L = Math.min(28, Math.min(G.pw, G.ph) * 0.05);
    var b = 10;
    ctx.save();
    ctx.strokeStyle = 'rgba(212,160,40,0.68)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    [[G.px + b, G.py + b, 1, 1], [G.px + G.pw - b, G.py + b, -1, 1], [G.px + b, G.py + G.ph - b, 1, -1], [G.px + G.pw - b, G.py + G.ph - b, -1, -1]]
      .forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0] + L * c[2], c[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(c[0], c[1] + L * c[3]);
        ctx.stroke();
      });
    ctx.fillStyle = 'rgba(198,186,168,0.95)';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      var sx = G.px + G.pw / 2 + s[0] * (G.pw / 2 + bez * 0.5);
      var sy = G.py + G.ph / 2 + s[1] * (G.ph / 2 + bez * 0.5);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.4, bez * 0.15), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  /* -------------------------------------------------------------- 공통 그리기 */
  function line(ctx, G, ux1, uy1, ux2, uy2, style) {
    ctx.beginPath();
    ctx.moveTo(A.wx(G, ux1), A.wy(G, uy1));
    ctx.lineTo(A.wx(G, ux2), A.wy(G, uy2));
    ctx.strokeStyle = (style && style.color) || 'rgba(14,94,102,0.85)';
    ctx.lineWidth = (style && style.lw) || 2.2;
    if (style && style.dash) ctx.setLineDash(style.dash);
    ctx.stroke();
    if (style && style.dash) ctx.setLineDash([]);
  }

  function dot(ctx, G, ux, uy, col, rad) {
    ctx.beginPath();
    ctx.arc(A.wx(G, ux), A.wy(G, uy), rad || Math.max(2.6, G.R * 0.014), 0, Math.PI * 2);
    ctx.fillStyle = col || '#0d5f66';
    ctx.fill();
  }

  function label(ctx, G, ux, uy, text, col, size, weight) {
    var fs = size || Math.max(11, Math.min(17, G.R * 0.075));
    ctx.font = (weight || '900') + ' ' + fs.toFixed(1) + 'px ' + SANS;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var px = A.wx(G, ux), py = A.wy(G, uy);
    ctx.lineWidth = Math.max(2.6, fs * 0.28);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeText(text, px, py);
    ctx.fillStyle = col || '#0d5f66';
    ctx.fillText(text, px, py);
  }

  /* 각도 호 + 라벨 */
  function arcMark(ctx, G, a0, a1, radius, text, col, fillAlpha) {
    var r = G.R * radius;
    var s = A.rad(a1), e = A.rad(a0);
    ctx.beginPath();
    ctx.arc(G.cx, G.cy, r, -s, -e, false);
    if (fillAlpha) {
      ctx.save();
      ctx.lineTo(G.cx, G.cy);
      ctx.closePath();
      ctx.fillStyle = A.rgba(col || '#f2a63b', fillAlpha);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(G.cx, G.cy, r, -s, -e, false);
    }
    ctx.strokeStyle = col || '#e0950f';
    ctx.lineWidth = Math.max(2, G.R * 0.012);
    ctx.stroke();
    if (text) {
      var mid = A.rad((a0 + a1) / 2);
      var lx = Math.cos(mid) * r * 1.16, ly = Math.sin(mid) * r * 1.16;
      var fs = Math.max(11.5, Math.min(19, G.R * 0.085));
      ctx.font = '900 ' + fs.toFixed(1) + 'px ' + SANS;
      var pxx = G.cx + lx, pyy = G.cy - ly;
      var tw = ctx.measureText(text).width;
      ctx.save();
      A.roundRect(ctx, pxx - tw / 2 - fs * 0.42, pyy - fs * 0.78, tw + fs * 0.84, fs * 1.56, fs * 0.6);
      ctx.fillStyle = 'rgba(255,252,240,0.96)';
      ctx.fill();
      ctx.strokeStyle = A.rgba(col || '#e0950f', 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = col || '#a86a00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, pxx, pyy + 0.5);
      ctx.restore();
    }
  }

  function arrowsOn(ctx, G, ux1, uy1, ux2, uy2, both) {
    var x1 = A.wx(G, ux1), y1 = A.wy(G, uy1), x2 = A.wx(G, ux2), y2 = A.wy(G, uy2);
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var L = Math.max(9, G.R * 0.06);
    function head(x, y, a) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - L * Math.cos(a - 0.42), y - L * Math.sin(a - 0.42));
      ctx.lineTo(x - L * Math.cos(a + 0.42), y - L * Math.sin(a + 0.42));
      ctx.closePath();
      ctx.fillStyle = '#0d5f66';
      ctx.fill();
    }
    head(x2, y2, ang);
    if (both) head(x1, y1, ang + Math.PI);
  }

  /* ------------------------------------------------------------- 장면 그리기
     장면 좌표는 발광기(원점) 기준. scene.t 로 분기. */
  A.drawScene = function (ctx, G, scene, S, demo) {
    if (!scene) return;
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(G.pw, G.ph) * 0.09);
    ctx.clip();
    switch (scene.t) {
      case 'points': drawPoints(ctx, G, scene); break;
      case 'beam': drawBeamType(ctx, G, scene, S); break;
      case 'cross': drawCross(ctx, G, scene); break;
      case 'angle': drawAngleScene(ctx, G, scene); break;
      case 'lines': drawLinesScene(ctx, G, scene); break;
      case 'parallel': drawParallel(ctx, G, scene); break;
      case 'triangle': drawTriangleScene(ctx, G, scene, demo); break;
      case 'congruence': drawCongruence(ctx, G, scene, demo); break;
      case 'tools': drawTools(ctx, G, scene); break;
      default: break;
    }
    ctx.restore();
  };

  /* ① 점 A, B — 점선으로 방향 안내 */
  function drawPoints(ctx, G, sc) {
    var a = A.rad(sc.ang);
    var bx = Math.cos(a) * sc.len, by = Math.sin(a) * sc.len;
    if (!sc.quiet) {
      var ext = 1.35;
      line(ctx, G, -Math.cos(a) * ext, -Math.sin(a) * ext, Math.cos(a) * ext, Math.sin(a) * ext,
        { color: 'rgba(20,120,126,0.30)', lw: 1.6, dash: [5, 5] });
      line(ctx, G, 0, 0, bx, by, { color: 'rgba(13,95,102,0.9)', lw: 3 });
    }
    if (sc.mid) {
      /* 선분 AB 와 한가운데 점 M — 중점 개념 확인(1단계)용 */
      line(ctx, G, 0, 0, bx, by, { color: 'rgba(13,95,102,0.9)', lw: 3 });
      dot(ctx, G, bx / 2, by / 2, '#e0950f', Math.max(3.4, G.R * 0.019));
      label(ctx, G, bx / 2 - Math.sin(a) * 0.115, by / 2 + Math.cos(a) * 0.115, 'M', '#a97500');
    }
    dot(ctx, G, 0, 0, '#0d5f66');
    dot(ctx, G, bx, by, '#0d5f66');
    /* B 이름표는 B의 진행 방향 바깥이 아니라 선의 옆(수직 방향)에 붙인다 —
       반직선 BA 문항처럼 B 쪽 방향에 함정 크리스탈(r 0.62)이 떠 있으면
       크리스탈이 B 글자 위를 덮었다. M(중점) 이름표와 같은 방식. */
    label(ctx, G, bx - Math.sin(a) * 0.13, by + Math.cos(a) * 0.13, sc.nameB || 'B', '#0d5f66');
    label(ctx, G, -0.085, -0.145, sc.nameA || 'A', '#0d5f66');
  }

  /* 직선/반직선/선분 이름 장면 — ㉠ 빔의 생김새 */
  function drawBeamType(ctx, G, sc, S) {
    var a = A.rad(sc.ang);
    var dx = Math.cos(a), dy = Math.sin(a);
    var t = (S && S.t) || 0;
    var pulse = 0.55 + 0.45 * Math.sin(t * 4);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (sc.type === 'line') {
      ctx.moveTo(A.wx(G, -dx * 1.3), A.wy(G, -dy * 1.3));
      ctx.lineTo(A.wx(G, dx * 1.3), A.wy(G, dy * 1.3));
    } else if (sc.type === 'rayAB') {
      /* 반직선 AB — A(왼쪽 점)에서 시작해 B를 지나 오른쪽 끝까지 */
      ctx.moveTo(A.wx(G, -0.3 * dx), A.wy(G, -0.3 * dy));
      ctx.lineTo(A.wx(G, dx * 1.3), A.wy(G, dy * 1.3));
    } else if (sc.type === 'rayBA') {
      /* 반직선 BA — B(오른쪽 점)에서 시작해 A를 지나 왼쪽 끝까지 */
      ctx.moveTo(A.wx(G, 0.3 * dx), A.wy(G, 0.3 * dy));
      ctx.lineTo(A.wx(G, -dx * 1.3), A.wy(G, -dy * 1.3));
    } else {
      ctx.moveTo(A.wx(G, -0.3 * dx), A.wy(G, -0.3 * dy));
      ctx.lineTo(A.wx(G, 0.3 * dx), A.wy(G, 0.3 * dy));
    }
    /* shadowBlur 대신 넓은 번짐 → 본선 → 하얀 심을 겹쳐 그린다
       (고해상도에서 shadowBlur 16이 매 프레임 50ms를 먹어 24fps로 떨어지던 부하 제거) */
    var blw = Math.max(4, G.R * 0.026);
    ctx.strokeStyle = 'rgba(64,220,206,0.20)';
    ctx.lineWidth = blw * 3.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,245,225,0.55)';
    ctx.lineWidth = blw * 1.9;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,248,230,0.92)';
    ctx.lineWidth = blw;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * pulse) + ')';
    ctx.lineWidth = Math.max(1.5, G.R * 0.010);
    ctx.stroke();
    ctx.restore();

    /* 양 끝 표시 */
    if (sc.type === 'line') {
      arrowsOn(ctx, G, -dx * 1.3, -dy * 1.3, dx * 1.3, dy * 1.3, true);
      dot(ctx, G, -0.3 * dx, -0.3 * dy, '#0d5f66', Math.max(2.4, G.R * 0.013));
      dot(ctx, G, 0.3 * dx, 0.3 * dy, '#0d5f66', Math.max(2.4, G.R * 0.013));
    } else if (sc.type === 'rayAB') {
      /* 시작점 A 를 크게, 지나는 점 B 를 함께 찍는다 */
      arrowsOn(ctx, G, -0.3 * dx, -0.3 * dy, dx * 1.3, dy * 1.3, false);
      dot(ctx, G, -0.3 * dx, -0.3 * dy, '#0d5f66', Math.max(3, G.R * 0.016));
      dot(ctx, G, 0.3 * dx, 0.3 * dy, '#0d5f66', Math.max(2.4, G.R * 0.013));
    } else if (sc.type === 'rayBA') {
      arrowsOn(ctx, G, 0.3 * dx, 0.3 * dy, -dx * 1.3, -dy * 1.3, false);
      dot(ctx, G, 0.3 * dx, 0.3 * dy, '#0d5f66', Math.max(3, G.R * 0.016));
      dot(ctx, G, -0.3 * dx, -0.3 * dy, '#0d5f66', Math.max(2.4, G.R * 0.013));
    } else {
      dot(ctx, G, -0.3 * dx, -0.3 * dy, '#0d5f66');
      dot(ctx, G, 0.3 * dx, 0.3 * dy, '#0d5f66');
    }
    label(ctx, G, -0.3 * dx - 0.09 * dy, -0.3 * dy + 0.09 * dx, 'A', '#0d5f66');
    label(ctx, G, 0.3 * dx - 0.09 * dy, 0.3 * dy + 0.09 * dx, 'B', '#0d5f66');
    /* ㉠ 표시 — 선분(seg)은 빔이 0.6R에서 끝나므로 1.02R 지점에 두면 그림과 동떨어진
       빈 곳에 혼자 떠 있었다. 선분은 한가운데 옆에 붙이고, 직선·반직선은 빛 끝에 둔다. */
    if (sc.type === 'seg') label(ctx, G, dy * 0.17, -dx * 0.17, '㉠', '#12a08f');
    else label(ctx, G, dx * 1.02 - 0.1 * dy, dy * 1.02 + 0.1 * dx, '㉠', '#12a08f');
  }

  /* ② 교차하는 두 직선 + 빛나는 각 */
  function drawCross(ctx, G, sc) {
    var phi = sc.phi;
    var ext = 1.35;
    [0, phi].forEach(function (deg) {
      var a = A.rad(deg);
      line(ctx, G, -Math.cos(a) * ext, -Math.sin(a) * ext, Math.cos(a) * ext, Math.sin(a) * ext,
        { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
    });
    arcMark(ctx, G, sc.given[0], sc.given[1], 0.30, sc.label, '#e0950f', 0.20);
    if (sc.adj) {
      /* 직선 위에서 빛나는 각과 이웃한 각 — 점선 호와 '?' 로 자리를 보여 준다 */
      var a1 = sc.given[1], a2 = 180;
      ctx.save();
      ctx.beginPath();
      ctx.arc(G.cx, G.cy, G.R * 0.30, -A.rad(a2), -A.rad(a1), false);
      ctx.lineTo(G.cx, G.cy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(77,171,247,0.16)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(G.cx, G.cy, G.R * 0.30, -A.rad(a2), -A.rad(a1), false);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#3a8fd8';
      ctx.lineWidth = Math.max(2, G.R * 0.012);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      var am = A.rad((a1 + a2) / 2);
      var qx = G.cx + Math.cos(am) * G.R * 0.30 * 1.16, qy = G.cy - Math.sin(am) * G.R * 0.30 * 1.16;
      var qfs = Math.max(11.5, Math.min(19, G.R * 0.085));
      ctx.font = '900 ' + qfs.toFixed(1) + 'px ' + SANS;
      var qtw = ctx.measureText('?').width;
      ctx.save();
      A.roundRect(ctx, qx - qtw / 2 - qfs * 0.42, qy - qfs * 0.78, qtw + qfs * 0.84, qfs * 1.56, qfs * 0.6);
      ctx.fillStyle = 'rgba(255,252,240,0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(58,143,216,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#1f6fb8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', qx, qy + 0.5);
      ctx.restore();
    }
    dot(ctx, G, 0, 0, '#0d5f66');
    if (sc.caption) label(ctx, G, 0, -0.92, sc.caption, 'rgba(13,95,102,0.75)');
  }

  /* ② 한 각 */
  function drawAngleScene(ctx, G, sc) {
    var a0 = sc.a0 === undefined ? 0 : sc.a0, a1 = a0 + sc.a;
    [a0, a1].forEach(function (deg) {
      var a = A.rad(deg);
      line(ctx, G, 0, 0, Math.cos(a) * 1.1, Math.sin(a) * 1.1, { color: 'rgba(14,94,102,0.85)', lw: 2.8 });
    });
    arcMark(ctx, G, a0, a1, 0.34, sc.label, '#e0950f', 0.22);
    dot(ctx, G, 0, 0, '#0d5f66');
    label(ctx, G, 0.14, -0.12, 'O', '#0d5f66');
  }

  /* ② 두 직선의 관계 */
  function drawLinesScene(ctx, G, sc) {
    [sc.a1, sc.a2].forEach(function (deg) {
      var a = A.rad(deg);
      line(ctx, G, -Math.cos(a) * 1.25, -Math.sin(a) * 1.25, Math.cos(a) * 1.25, Math.sin(a) * 1.25,
        { color: 'rgba(14,94,102,0.85)', lw: 2.8 });
    });
    /* 직각 표시 */
    var s = Math.max(12, G.R * 0.075);
    ctx.save();
    ctx.strokeStyle = '#e0950f';
    ctx.lineWidth = 2;
    var a1 = A.rad(sc.a1), a2 = A.rad(sc.a2);
    var p1 = { x: Math.cos(a1) * s, y: -Math.sin(a1) * s };
    var p2 = { x: Math.cos(a2) * s, y: -Math.sin(a2) * s };
    ctx.beginPath();
    ctx.moveTo(G.cx + p1.x, G.cy + p1.y);
    ctx.lineTo(G.cx + p1.x + p2.x, G.cy + p1.y + p2.y);
    ctx.lineTo(G.cx + p2.x, G.cy + p2.y);
    ctx.stroke();
    ctx.restore();
    dot(ctx, G, 0, 0, '#0d5f66');
  }

  /* ③ 평행선 m, n + 횡단선 */
  function drawParallel(ctx, G, sc) {
    var phi = sc.phi;
    var ym = sc.y.m, yn = sc.y.n;
    /* 횡단선 — A를 지나 B로 내려오는 한 직선 */
    var a = A.rad(phi);
    var tTop = (ym - yn) / Math.sin(a);
    var ax = Math.cos(a) * tTop, ay = ym;
    line(ctx, G, ax + Math.cos(a) * 1.25, ay + Math.sin(a) * 1.25, -Math.cos(a) * 1.05, -Math.sin(a) * 1.05,
      { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
    /* 평행한 두 직선 (평행하지 않으면 살짝 벌어진다) */
    if (sc.notParallel) {
      /* B(횡단선과 n의 교점)를 중심으로 살짝 기울인다 — 점 B가 직선 위에 정확히 놓이도록 */
      line(ctx, G, -1.28, ym, 1.28, ym, { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
      var tilt = 0.10;      /* 평행하지 않음이 눈에 보이도록 약 4.5° 기울인다 */
      line(ctx, G, -1.28, yn + tilt, 1.28, yn - tilt, { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
    } else {
      line(ctx, G, -1.28, ym, 1.28, ym, { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
      line(ctx, G, -1.28, yn, 1.28, yn, { color: 'rgba(14,94,102,0.82)', lw: 2.6 });
    }
    /* 평행 표시 */
    if (!sc.notParallel) {
      /* 평행 표시 — 선을 가로지르는 짧은 빗금 두 개 (∥) */
      ctx.save();
      ctx.strokeStyle = 'rgba(18,150,142,0.90)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      [ym, yn].forEach(function (y) {
        [0.62, 0.71].forEach(function (x) {
          var px = A.wx(G, x), py = A.wy(G, y);
          var h = Math.max(7, G.R * 0.034);
          ctx.beginPath();
          ctx.moveTo(px + h * 0.5, py - h);
          ctx.lineTo(px - h * 0.5, py + h);
          ctx.stroke();
        });
      });
      ctx.restore();
    }
    /* 직선 이름 */
    label(ctx, G, -1.03, ym + 0.085, 'm', '#0d5f66');
    label(ctx, G, -1.03, yn - (sc.notParallel ? 0.065 : 0.095), 'n', '#0d5f66');
    /* A(위 교차점)의 빛나는 각 — +x 방향과 횡단선 아래쪽 사이 */
    ctx.save();
    var rA = G.R * 0.34;
    var axp = A.wx(G, ax), ayp = A.wy(G, ay);
    ctx.beginPath();
    ctx.moveTo(axp, ayp);
    ctx.arc(axp, ayp, rA, 0, A.rad(sc.given), false);
    ctx.closePath();
    ctx.fillStyle = 'rgba(242,166,59,0.20)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(axp, ayp, rA, 0, A.rad(sc.given), false);
    ctx.strokeStyle = '#e0950f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
    /* 빛나는 각 라벨 */
    var midAng = A.rad(sc.given / 2);
    var lx = axp + Math.cos(midAng) * rA * 1.36;
    var ly = ayp + Math.sin(midAng) * rA * 1.36;
    var fs = Math.max(11.5, Math.min(19, G.R * 0.085));
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + SANS;
    var tw = ctx.measureText(sc.givenLabel).width;
    ctx.save();
    A.roundRect(ctx, lx - tw / 2 - fs * 0.42, ly - fs * 0.78, tw + fs * 0.84, fs * 1.56, fs * 0.6);
    ctx.fillStyle = 'rgba(255,252,240,0.97)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,149,15,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#a86a00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc.givenLabel, lx, ly + 0.5);
    ctx.restore();
    /* 교차점 이름 */
    label(ctx, G, ax - 0.10, ay + 0.09, 'A', '#0d5f66');
    dot(ctx, G, ax, ay, '#0d5f66');
    dot(ctx, G, 0, 0, '#0d5f66');
    label(ctx, G, 0.10, -0.10, 'B', '#0d5f66');
  }

  /* ④ 수정 막대 세 개 → 삼각형 조립 */
  function drawTriangleScene(ctx, G, sc, demo) {
    var lens = sc.lens || [3, 4, 5];
    var nums = lens.map(function (v) { return typeof v === 'number' ? v : null; });
    var known = nums.filter(function (v) { return v !== null; });
    var maxL = Math.max.apply(null, known.concat([1]));
    var scale = 1.55 / maxL;           /* 장면 단위 — 가장 긴 막대가 1.55 */
    var thick = Math.max(12, G.R * 0.068);

    /* 삼각형 꼭짓점 (성립할 때만) */
    var tri = null;
    if (nums.length === 3 && known.length === 3) {
      var srt = nums.slice().sort(function (a, b) { return a - b; });
      if (srt[0] + srt[1] > srt[2]) {
        var c = srt[2], a2 = srt[0], b2 = srt[1];
        var cx0 = 0, cy0 = 0.16;
        var v0 = { x: cx0 - c * scale / 2, y: cy0 - 0.16 };
        var v1 = { x: cx0 + c * scale / 2, y: cy0 - 0.16 };
        var cosA = (c * c + b2 * b2 - a2 * a2) / (2 * c * b2);
        var cosB = (a2 * a2 + c * c - b2 * b2) / (2 * a2 * c);
        var angA = Math.acos(Math.max(-1, Math.min(1, cosA)));
        var angB = Math.acos(Math.max(-1, Math.min(1, cosB)));
        /* v1에서 각 angB, v0에서 각 angA 로 만나는 점 */
        var d = Math.hypot(v1.x - v0.x, v1.y - v0.y);
        var x = (d * d + b2 * b2 * scale * scale - a2 * a2 * scale * scale) / (2 * d);
        var y = Math.sqrt(Math.max(0, b2 * b2 * scale * scale - x * x));
        var v2 = { x: v0.x + x, y: v0.y + y };
        tri = [v0, v1, v2];
      }
    }

    /* 초기 모습: 아래쪽에 쌓인 막대 */
    var gap = (thick / G.R) + 0.085;
    var bars = nums.map(function (n, i) {
      var len = (n || 3) * scale;
      var y = 0.12 - i * gap;
      return { x: -len / 2, y: y, len: len, ang: 0 };
    });

    /* 애니메이션은 '답이 맞았는지'가 아니라 '이 세 막대로 삼각형이 만들어지는지'로 정한다.
       만들 수 있는 조합인데 '안 된다'고 답했다면 막대는 그래도 삼각형으로 붙어야 하고,
       만들 수 없는 조합이면 정답을 골라도 막대는 무너져야 한다. */
    var can = !!tri;
    /* 길이가 '?'인 막대가 있으면 만들 수 있는지 자체를 판정할 수 없다 → 연출 없이 그대로 둔다 */
    var undecided = nums.some(function (v) { return v === null; });
    var t = demo && demo.t ? demo.t : 0;
    if (demo) t = Math.min(1, Math.max(0, demo.t));
    var fallT = (demo && !can && !undecided) ? t : 0;

    for (var i = 0; i < 3; i++) {
      var b = bars[i];
      var target = null;
      if (tri) {
        /* 막대 i 를 삼각형의 변 i 에 맞춘다 (길이는 어차피 같다) */
        var e0 = tri[i % 3], e1 = tri[(i + 1) % 3];
        target = { x0: e0.x, y0: e0.y, x1: e1.x, y1: e1.y };
      }
      var x0, y0, x1, y1;
      var ease = t * t * (3 - 2 * t);
      if (target) {
        x0 = b.x * (1 - ease) + target.x0 * ease;
        y0 = b.y * (1 - ease) + target.y0 * ease;
        x1 = (b.x + b.len) * (1 - ease) + target.x1 * ease;
        y1 = b.y * (1 - ease) + target.y1 * ease;
      } else {
        x0 = b.x; y0 = b.y - fallT * 0.4;
        x1 = b.x + b.len; y1 = b.y - fallT * 0.75;
      }
      drawRod(ctx, G, x0, y0, x1, y1, thick, i, fallT);
      if (!(demo && demo.t > 0.15 && !undecided)) {
        var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        label(ctx, G, mx, my + 0.045, nums[i] === null ? '?' : String(nums[i]), '#0b5b63', Math.max(12, G.R * 0.095));
      }
    }
    if (tri && t > 0.98) {
      for (var k = 0; k < 3; k++) dot(ctx, G, tri[k].x, tri[k].y, '#12a08f', Math.max(3, G.R * 0.018));
    }
    if (demo && demo.t > 0.35 && !can && !undecided) {
      label(ctx, G, 0, 0.72, '— 만들 수 없다 —', '#c23a55', Math.max(13, G.R * 0.075));
    }
  }

  function drawRod(ctx, G, x0, y0, x1, y1, thick, i, fall) {
    var cols = ['#5bdcb4', '#7cc6ff', '#c8a6ff'];
    var colsD = ['#1f9d7c', '#2c82c8', '#7c5fd6'];
    var px0 = A.wx(G, x0), py0 = A.wy(G, y0), px1 = A.wx(G, x1), py1 = A.wy(G, y1);
    /* 막대가 기울어져도 음영이 일정하도록, 그라데이션은 막대에 수직인 방향으로 */
    var ddx = px1 - px0, ddy = py1 - py0;
    var L = Math.hypot(ddx, ddy) || 1;
    var nx = -ddy / L, ny = ddx / L;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = 1 - fall * 0.45;
    ctx.strokeStyle = 'rgba(10,60,60,0.16)';
    ctx.lineWidth = thick + 4;
    ctx.beginPath(); ctx.moveTo(px0, py0 + thick * 0.32); ctx.lineTo(px1, py1 + thick * 0.32); ctx.stroke();
    var g = ctx.createLinearGradient(px0 - nx * thick / 2, py0 - ny * thick / 2, px0 + nx * thick / 2, py0 + ny * thick / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, cols[i % 3]);
    g.addColorStop(1, colsD[i % 3]);
    ctx.strokeStyle = g;
    ctx.lineWidth = thick;
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = thick * 0.26;
    ctx.beginPath();
    ctx.moveTo(px0 - nx * thick * 0.20, py0 - ny * thick * 0.20);
    ctx.lineTo(px1 - nx * thick * 0.20, py1 - ny * thick * 0.20);
    ctx.stroke();
    ctx.restore();
  }

  /* ⑤ 합동 조건 — 두 삼각형과 표시 */
  function drawCongruence(ctx, G, sc, demo) {
    var parts = sc.parts || 'SSS';
    var pts = sc.lens || [];
    var w = 0.66, h = 0.78;          /* 장면 단위 */
    var midY = -0.02;
    var cxL = -0.62, cxR = 0.62;
    drawTriMarks(ctx, G, cxL, midY, w, h, parts, 0, demo);
    drawTriMarks(ctx, G, cxR, midY, w, h, parts, 1, demo);
    /* 대응 화살표 */
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(18,150,142,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(A.wx(G, cxL + 0.02), A.wy(G, midY));
    ctx.lineTo(A.wx(G, cxR - 0.02), A.wy(G, midY));
    ctx.stroke();
    ctx.restore();
    /* 도형 이름(△ABC·△EDF)은 꼭짓점 라벨이 대신한다 — 변·각을 가리키는 문제에서 글자가 겹치지 않게 */
    if (pts.length) {
      var txt = pts.map(function (v) { return v; }).join(', ');
      label(ctx, G, 0, 0.80, '주어진 길이 ' + txt, 'rgba(13,95,102,0.8)', Math.max(12, G.R * 0.06));
    }
    /* 표시된 부분이 합동을 말해 주는지(SSS·SAS·ASA) 아닌지(SSA·AAA)는 도형이 정한다. */
    var canSay = !(parts === 'SSA' || parts === 'AAA');
    if (demo && demo.t > 0.45) {
      label(ctx, G, 0, -0.80, canSay ? '≡ 이 표시만으로 합동' : '≡ 합동이라 말할 수 없다',
        canSay ? '#12a08f' : '#c23a55', Math.max(12.5, G.R * 0.072));
    }
  }

  function drawTriMarks(ctx, G, cx, cy, w, h, parts, mirror, demo) {
    var s = mirror ? -1 : 1;
    /* AAA는 오른쪽을 실제로 작게 그려 '모양만 같음'을 눈으로 확인하게 한다.
       SSA는 두 번째 꼭짓점 후보가 생기는 비율로 그린다(아래 점선 고스트). */
    if (parts === 'AAA' && mirror) { w *= 0.66; h *= 0.66; }
    if (parts === 'SSA') { w *= 1.18; h *= 0.72; }
    var v = [
      { x: cx - w / 2, y: cy - h / 2 },
      { x: cx + w / 2, y: cy - h / 2 },
      { x: cx + s * (w * 0.18), y: cy + h / 2 }
    ];
    /* 대응 순서로 다시 나열 — 오른쪽 △EDF는 뒤집힌 그림이라 아래 두 꼭짓점의 자리가
       왼쪽 △ABC와 반대다(왼쪽 아래 A ↔ 오른쪽 아래 E, 오른쪽 아래 B ↔ 왼쪽 아래 D,
       위 C ↔ 위 F). 눈금·호·이름표·SSA 고스트는 자리(v)가 아니라 대응 순서(V)에 붙여야
       두 삼각형의 변 길이와 표시·대응(AB↔ED, ∠B↔∠D)이 어긋나지 않는다. */
    var V = mirror ? [v[1], v[0], v[2]] : v;
    if (parts === 'SSA') {
      /* ∠A와 변 AB, 변 BC가 같아도 C 후보는 빛살 위에 둘 — 점선이 두 번째 삼각형 */
      var dx0 = V[2].x - V[0].x, dy0 = V[2].y - V[0].y;
      var len0 = Math.hypot(dx0, dy0) || 1;
      var proj = ((V[1].x - V[0].x) * dx0 + (V[1].y - V[0].y) * dy0) / len0;
      var altT = 2 * proj - len0;
      if (altT > 0.08 && altT < len0 - 0.08) {
        var alt = { x: V[0].x + dx0 / len0 * altT, y: V[0].y + dy0 / len0 * altT };
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(194,58,85,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(A.wx(G, V[0].x), A.wy(G, V[0].y));
        ctx.lineTo(A.wx(G, V[1].x), A.wy(G, V[1].y));
        ctx.lineTo(A.wx(G, alt.x), A.wy(G, alt.y));
        ctx.closePath(); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#c23a55';
        ctx.beginPath(); ctx.arc(A.wx(G, alt.x), A.wy(G, alt.y), Math.max(3, G.R * 0.018), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        label(ctx, G, alt.x, alt.y + 0.075, mirror ? 'F′' : 'C′', '#c23a55', Math.max(11, G.R * 0.058));
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(A.wx(G, v[0].x), A.wy(G, v[0].y));
    ctx.lineTo(A.wx(G, v[1].x), A.wy(G, v[1].y));
    ctx.lineTo(A.wx(G, v[2].x), A.wy(G, v[2].y));
    ctx.closePath();
    var g = ctx.createLinearGradient(0, A.wy(G, cy - h / 2), 0, A.wy(G, cy + h / 2));
    g.addColorStop(0, 'rgba(190,252,240,0.92)');
    g.addColorStop(1, 'rgba(150,232,224,0.80)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#0d5f66';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    function ticks(p, q, n) {
      var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      var dx = q.x - p.x, dy = q.y - p.y;
      var L = Math.hypot(dx, dy) || 1;
      var nx = -dy / L, ny = dx / L;
      var off = Math.max(7, G.R * 0.038);
      var gap = Math.max(8, G.R * 0.038) / G.R;   /* 장면 단위 */
      for (var i = 0; i < n; i++) {
        var t = (i - (n - 1) / 2) * gap;
        var bx = mx + dx / L * t, by = my + dy / L * t;
        var x1 = A.wx(G, bx - nx * off / G.R), y1 = A.wy(G, by - ny * off / G.R);
        var x2 = A.wx(G, bx + nx * off / G.R), y2 = A.wy(G, by + ny * off / G.R);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 6.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#c2691a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.restore();
      }
    }
    function arcAt(p, q1, q2, rFrac) {
      var a1 = Math.atan2(q1.y - p.y, q1.x - p.x);
      var a2 = Math.atan2(q2.y - p.y, q2.x - p.x);
      var rad = G.R * (rFrac || 0.105);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(A.wx(G, p.x), A.wy(G, p.y), rad, -Math.max(a1, a2), -Math.min(a1, a2), false);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(A.wx(G, p.x), A.wy(G, p.y), rad, -Math.max(a1, a2), -Math.min(a1, a2), false);
      ctx.strokeStyle = '#c2691a';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }
    if (parts === 'SSS') {
      ticks(V[0], V[1], 1); ticks(V[1], V[2], 2); ticks(V[2], V[0], 3);
    } else if (parts === 'SAS') {
      ticks(V[0], V[1], 1); ticks(V[0], V[2], 2); arcAt(V[0], V[1], V[2], 0.11);
    } else if (parts === 'ASA') {
      ticks(V[0], V[1], 1); arcAt(V[0], V[1], V[2], 0.10); arcAt(V[1], V[0], V[2], 0.10);
    } else if (parts === 'SSA') {
      /* 두 변 + 끼인각이 아닌 각 */
      ticks(V[0], V[1], 1); ticks(V[1], V[2], 2); arcAt(V[0], V[1], V[2], 0.10);
    } else if (parts === 'AAA') {
      arcAt(V[0], V[1], V[2], 0.10); arcAt(V[1], V[0], V[2], 0.10); arcAt(V[2], V[0], V[1], 0.10);
    }
    /* 꼭짓점 이름 — '변 AB', '∠B'처럼 어느 꼭짓점을 말하는지 도형에서 바로 읽히게 */
    /* 왼쪽 △ABC의 A·B·C 자리에 대응하는 오른쪽 △EDF의 E·D·F를 붙인다(A↔E, B↔D, C↔F) */
    var names = mirror ? ['E', 'D', 'F'] : ['A', 'B', 'C'];
    var fs = Math.max(12, G.R * 0.062);
    var off = 0.058;
    var side = mirror ? 1 : -1;      /* 왼쪽은 첫 꼭짓점 이름표를 바깥 왼쪽으로, 뒤집힌 오른쪽은 바깥 오른쪽으로 */
    var at = [
      [V[0].x + side * off, V[0].y - off * 0.9],
      [V[1].x - side * off, V[1].y - off * 0.9],
      [V[2].x, V[2].y + off * 1.15]
    ];
    for (var k = 0; k < 3; k++) label(ctx, G, at[k][0], at[k][1], names[k], '#0d5f66', fs);
  }

  /* ④ 도구 */
  function drawTools(ctx, G, sc) {
    var t = (sc && sc.tools) || 'compass';
    /* 컴퍼스 */
    ctx.save();
    ctx.translate(A.wx(G, -0.30), A.wy(G, 0.16));
    ctx.rotate(-0.10);
    var L = G.R * 0.52;
    ctx.strokeStyle = '#b98a2e';
    ctx.lineWidth = Math.max(5, G.R * 0.030);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -L * 0.42); ctx.lineTo(-L * 0.26, L * 0.52);
    ctx.moveTo(0, -L * 0.42); ctx.lineTo(L * 0.26, L * 0.52);
    ctx.stroke();
    ctx.strokeStyle = '#7a5a1c';
    ctx.beginPath();
    ctx.arc(0, -L * 0.46, G.R * 0.06, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5bdcb4';
    ctx.beginPath(); ctx.arc(-L * 0.26, L * 0.55, G.R * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(L * 0.26, L * 0.55, G.R * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    /* 자 */
    ctx.save();
    ctx.translate(A.wx(G, 0.36), A.wy(G, 0.10));
    ctx.rotate(-0.12);
    var rw = G.R * 0.66, rh = G.R * 0.12;
    var g = ctx.createLinearGradient(0, -rh / 2, 0, rh / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(206,240,236,0.95)');
    A.roundRect(ctx, -rw / 2, -rh / 2, rw, rh, rh * 0.3);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,120,120,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    /* 눈금 없는 자 — 눈금을 그리지 않고 반듯한 모서리선만 둔다 */
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-rw / 2 + rh * 0.4, -rh * 0.16);
    ctx.lineTo(rw / 2 - rh * 0.4, -rh * 0.16);
    ctx.stroke();
    ctx.restore();
    label(ctx, G, -0.30, -0.52, '컴퍼스', 'rgba(13,95,102,0.85)', Math.max(12, G.R * 0.06));
    label(ctx, G, 0.38, -0.42, '눈금 없는 자', 'rgba(13,95,102,0.85)', Math.max(12, G.R * 0.06));
  }

  /* ------------------------------------------------------------- 크리스탈 */
  /* 크리스탈·빛알 발광 스프라이트 — 매 프레임 방사형 그라데이션을 만드는 대신
     한 번 구운 작은 스프라이트를 drawImage로 찍는다 */
  A._glow = {};
  function glowSprite(kind) {
    var key = kind === 'rose' ? 'rose' : 'teal';
    if (A._glow[key]) return A._glow[key];
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (key === 'rose') {
      rg.addColorStop(0, 'rgba(255,170,200,0.50)');
      rg.addColorStop(1, 'rgba(255,170,200,0)');
    } else {
      rg.addColorStop(0, 'rgba(120,245,220,0.52)');
      rg.addColorStop(1, 'rgba(120,245,220,0)');
    }
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    A._glow[key] = c;
    return c;
  }
  A.glowSprite = glowSprite;
  A.particleSprite = function () {
    if (A._part) return A._part;
    var c = document.createElement('canvas'); c.width = 32; c.height = 32;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.45, 'rgba(150,255,235,0.6)');
    rg.addColorStop(1, 'rgba(150,255,235,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
    A._part = c;
    return c;
  };
  /* 조준 빔 번짐 — 길이·두께가 정해지면 한 장 구워 두고 회전해 찍는다 */
  A.beamSprite = function (G) {
    var len = Math.max(8, Math.ceil(G.R * 1.45)), lw = Math.max(12, G.R * 0.075);
    var key = len + 'x' + Math.round(lw);
    if (A._beam && A._beam.key === key) return A._beam;
    var H = Math.ceil(lw * 2);
    var c = document.createElement('canvas'); c.width = len; c.height = H;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, len, 0);
    lg.addColorStop(0, 'rgba(160,255,238,0.55)');
    lg.addColorStop(0.45, 'rgba(110,240,220,0.26)');
    lg.addColorStop(1, 'rgba(110,240,220,0.03)');
    g.strokeStyle = lg; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(len, H / 2); g.stroke();
    A._beam = { key: key, cv: c, h: H };
    return A._beam;
  };
  A.drawCrystal = function (ctx, G, ux, uy, size, opts) {
    opts = opts || {};
    var s = opts.rose ? A.spr.crystal2 : A.spr.crystal;
    var px = A.wx(G, ux), py = A.wy(G, uy);
    var w = size, h = size * (s.ok ? (s.h / s.w) : 1.25);
    if (opts.glow !== false) {
      var gs = glowSprite(opts.rose ? 'rose' : 'teal');
      var gr = w * 0.95;
      ctx.drawImage(gs, px - gr, py - gr, gr * 2, gr * 2);
    }
    ctx.save();
    ctx.translate(px, py);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    /* 그림자 */
    ctx.beginPath();
    ctx.ellipse(0, h * 0.42, w * 0.32, h * 0.10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12,80,80,0.16)';
    ctx.fill();
    if (s.ok) {
      ctx.drawImage(s.im, -w / 2, -h / 2, w, h);
    } else {
      /* 폴백: 결정 실루엣 */
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w * 0.36, -h * 0.16);
      ctx.lineTo(w * 0.26, h * 0.44);
      ctx.lineTo(-w * 0.26, h * 0.44);
      ctx.lineTo(-w * 0.36, -h * 0.16);
      ctx.closePath();
      var g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, opts.rose ? '#ffd0de' : '#c6fff2');
      g.addColorStop(1, opts.rose ? '#ff8fa3' : '#2fbfa0');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#0d5f66';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------- 발광기 */
  /* 발광기를 한 장으로 구워 두고 조준 방향으로 회전해 찍는다 —
     매 프레임 그라데이션 두 개와 링·보석을 다시 그리지 않게 */
  function emitterSprite(G) {
    var r = Math.max(13, G.R * 0.085);
    var size = Math.ceil(r * 3.6) + 4;
    var key = Math.round(r * 10);
    if (A._emit && A._emit.key === key) return A._emit;
    var c = document.createElement('canvas'); c.width = size; c.height = size;
    var g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    /* 바닥 링 */
    g.beginPath();
    g.arc(0, 0, r * 1.55, 0, Math.PI * 2);
    g.fillStyle = 'rgba(12,90,90,0.10)';
    g.fill();
    g.beginPath();
    g.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(198,150,46,0.85)';
    g.lineWidth = Math.max(3, r * 0.26);
    g.stroke();
    /* 노즐 (+x 방향) */
    var ng = g.createLinearGradient(0, -r * 0.4, 0, r * 0.4);
    ng.addColorStop(0, '#fff6d8');
    ng.addColorStop(0.45, '#ffd166');
    ng.addColorStop(1, '#d99a00');
    A.roundRect(g, -r * 0.22, -r * 0.34, r * 1.5, r * 0.68, r * 0.30);
    g.fillStyle = ng;
    g.fill();
    g.strokeStyle = 'rgba(140,96,0,0.55)';
    g.lineWidth = 1.2;
    g.stroke();
    /* 축 중심 보석 */
    g.beginPath();
    g.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    var cg = g.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 0.66);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.5, '#9ef3e0');
    cg.addColorStop(1, '#12a08f');
    g.fillStyle = cg;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 1.6;
    g.stroke();
    A._emit = { key: key, cv: c, size: size, r: r };
    return A._emit;
  }
  A.drawEmitter = function (ctx, G, aimDeg, S) {
    var cx = G.cx, cy = G.cy;
    var em = emitterSprite(G);
    var r = em.r;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-A.rad(aimDeg));
    ctx.drawImage(em.cv, -em.size / 2, -em.size / 2);
    /* 노즐 발광 */
    var pulse = 0.7 + 0.3 * Math.sin(((S && S.t) || 0) * 7);
    ctx.beginPath();
    ctx.arc(r * 1.34, 0, r * 0.26 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(180,255,235,0.95)';
    ctx.fill();
    ctx.restore();
  };

  /* ------------------------------------------------------------- 타이틀 */
  A.drawTitle = function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var useTall = h > w * 1.05;
    var im = useTall ? A.bg.tall : A.bg.wide;
    var ok = useTall ? A.bg.okT : A.bg.okW;
    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var sc = Math.max(w / iw, h / ih) * 1.18;
      var dw = iw * sc, dh = ih * sc;
      var dx = w / 2 - 0.5 * dw;
      var dy = h * 0.5 - (useTall ? 0.52 : 0.5) * dh;
      ctx.save();
      A.roundRect(ctx, 0, 0, w, h, 26);
      ctx.clip();
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    } else {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#cdfff4');
      g0.addColorStop(1, '#e7fbff');
      ctx.fillStyle = g0;
      ctx.fillRect(0, 0, w, h);
    }

    /* 작은 작도대 */
    var S = Math.min(w * 0.74, h * 0.80);
    var cx = w / 2, cy = h * 0.52;
    var R = S * 0.40;
    var G = { px: cx - S / 2, py: cy - S / 2, pw: S, ph: S, R: R, cx: cx, cy: cy };
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, S * 0.09);
    ctx.clip();
    var pg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.2);
    pg.addColorStop(0, 'rgba(226,255,250,0.62)');
    pg.addColorStop(0.7, 'rgba(196,246,240,0.50)');
    pg.addColorStop(1, 'rgba(170,236,232,0.40)');
    ctx.fillStyle = pg;
    ctx.fillRect(G.px, G.py, G.pw, G.ph);

    /* 각도기 링 */
    ctx.strokeStyle = 'rgba(24,132,124,0.22)';
    ctx.lineWidth = 1;
    for (var d = 0; d < 360; d += 15) {
      var a = A.rad(d);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.86, cy - Math.sin(a) * R * 0.86);
      ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy - Math.sin(a) * R * 0.96);
      ctx.stroke();
    }

    /* 도형: 두 직선 + 각 */
    ctx.strokeStyle = 'rgba(14,94,102,0.75)';
    ctx.lineWidth = 2.2;
    [0, 52].forEach(function (deg) {
      var a = A.rad(deg);
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1);
      ctx.lineTo(cx + Math.cos(a) * R * 1.1, cy - Math.sin(a) * R * 1.1);
      ctx.stroke();
    });
    ctx.beginPath();
    /* 호는 두 직선(0°·52°) 사이를 따라야 한다 — 캔버스 각(+)은 아래쪽으로 돌아 뒤집혀 있었음 */
    ctx.arc(cx, cy, R * 0.34, 0, -A.rad(52), true);
    ctx.strokeStyle = '#e0950f';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    /* 회전하는 빔 — shadowBlur 대신 겹침 획 */
    var aim = (t * 26) % 360;
    var aa = A.rad(aim);
    var pulse = 0.6 + 0.4 * Math.sin(t * 6);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(aa) * R * 1.16, cy - Math.sin(aa) * R * 1.16);
    ctx.strokeStyle = 'rgba(70,235,215,0.22)';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,255,236,0.92)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * pulse) + ')';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    /* 크리스탈들 */
    var cs = [
      { a: 25, r: 0.72, rose: false }, { a: 130, r: 0.62, rose: true },
      { a: 205, r: 0.76, rose: false }, { a: 300, r: 0.66, rose: true }
    ];
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var ux = Math.cos(A.rad(c.a)) * c.r, uy = Math.sin(A.rad(c.a)) * c.r;
      var bob = Math.sin(t * 2 + i) * R * 0.03;
      A.drawCrystal(ctx, G, ux, uy + bob / R, R * 0.42, { rose: c.rose });
    }
    /* 노즐도 빔과 같은 방향(aim)을 향하게 — -aim을 주면 노즐만 위아래 뒤집혀 돈다 */
    A.drawEmitter(ctx, G, aim, { t: t });
    ctx.restore();

    /* 테두리 */
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, S * 0.09);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(214,164,52,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };

  global.Art5 = A;
})(window);
