/* ==========================================================================
   arcade/unit2-sign/js/art.js — 외계인 침공 아트 레이어
   · 배경: 생성 일러스트(우주 정거장 교량 + 성운 + 원거리 비콘) 2종(와이드/세로)
   · 캐릭터: 오프스크린 캔버스에 고해상도로 한 번만 그려 두는 스프라이트
             (우주 해병대 · 외계 크리처 · UFO 드론 · 사이보그 모선)
   · 게임 로직과 분리되어 있고, 실패해도 엔진은 기존 벡터 드로잉으로 돌아간다.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = {};
  var BASE = './assets/';

  function mkImg(src) {
    var im = new Image();
    im.src = src;
    return im;
  }

  /* ---------------------------------------------------------------- 스프라이트 */
  var K = 3;                       /* 3배 슈퍼샘플링 → 축소해서 부드럽게 */
  function sprite(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = Math.round(w * K);
    c.height = Math.round(h * K);
    var g = c.getContext('2d');
    g.scale(K, K);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    draw(g, w, h);
    return { cv: c, w: w, h: h };
  }
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function ell(g, x, y, rx, ry, rot) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832);
  }
  function lg(g, x0, y0, x1, y1, stops) {
    var gr = g.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    return gr;
  }
  function rg(g, x, y, r0, r1, stops) {
    var gr = g.createRadialGradient(x, y, r0, x, y, r1);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    return gr;
  }
  var INK = '#0a0f1e';

  /* ------------------------------------------------------- 우주 해병대(등 뒤) */
  function marineSprite(frame) {
    return sprite(88, 122, function (g, W, H) {
      var step = frame ? 2.2 : -2.2;
      var white = '#f4f8ff', whiteD = '#b8c7dd', steel = '#8fa3bf';
      var navy = '#101b2e', plate = '#33455f', cyan = '#7df6ff';

      /* ── 다리 ── */
      g.fillStyle = lg(g, 0, 66, 0, 104, [[0, '#d7e0ee'], [1, '#8496b1']]);
      g.strokeStyle = INK; g.lineWidth = 2.4;
      rr(g, 27, 66 + step, 13, 30, 6); g.fill(); g.stroke();
      rr(g, 44, 66 - step, 13, 30, 6); g.fill(); g.stroke();

      /* 무릎 패드 */
      g.fillStyle = plate;
      rr(g, 26, 82 + step, 15, 10, 5); g.fill();
      rr(g, 43, 82 - step, 15, 10, 5); g.fill();

      /* 부츠 */
      g.fillStyle = lg(g, 0, 94, 0, 108, [[0, '#2b3c58'], [1, '#151f33']]);
      rr(g, 25, 96 + step, 17, 11, 4); g.fill(); g.stroke();
      rr(g, 42, 96 - step, 17, 11, 4); g.fill(); g.stroke();

      /* ── 몸통(등판) ── */
      var tg = lg(g, 22, 26, 62, 72, [[0, '#ffffff'], [0.45, '#e4ecf7'], [1, steel]]);
      g.fillStyle = tg;
      rr(g, 24, 26, 40, 46, 13); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();

      /* 등판 패널 라인 */
      g.strokeStyle = 'rgba(28,46,72,.35)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(44, 30); g.lineTo(44, 68); g.stroke();
      g.beginPath(); g.moveTo(30, 44); g.lineTo(38, 44); g.moveTo(50, 44); g.lineTo(58, 44); g.stroke();
      /* 측면 판금 하이라이트 */
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(28, 34); g.lineTo(28, 60); g.stroke();

      /* ── 백팩 ── */
      g.fillStyle = lg(g, 0, 30, 0, 60, [[0, '#3b4f6e'], [1, '#1f2c42']]);
      rr(g, 32, 31, 24, 28, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      /* 백팩 라이트 */
      g.fillStyle = rg(g, 44, 40, 1, 16, [[0, 'rgba(125,246,255,.55)'], [1, 'rgba(125,246,255,0)']]);
      g.fillRect(28, 26, 32, 30);
      g.fillStyle = cyan;
      rr(g, 35, 37, 18, 3.4, 1.7); g.fill();
      rr(g, 35, 44, 18, 3.4, 1.7); g.fill();
      g.fillStyle = '#ffffff';
      rr(g, 37, 38, 8, 1.4, 0.7); g.fill();
      rr(g, 37, 45, 8, 1.4, 0.7); g.fill();
      /* 어깨 스트랩 */
      g.strokeStyle = plate; g.lineWidth = 3;
      g.beginPath(); g.moveTo(30, 34); g.lineTo(26, 60); g.moveTo(58, 34); g.lineTo(62, 60); g.stroke();

      /* ── 어깨 갑옷 ── */
      [-1, 1].forEach(function (s) {
        var cx = 44 + s * 24;
        g.fillStyle = lg(g, cx - 12, 26, cx + 12, 42, [[0, '#ffffff'], [1, '#aebfd6']]);
        ell(g, cx, 34, 13, 10, s * 0.28); g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
        g.strokeStyle = 'rgba(125,246,255,.55)'; g.lineWidth = 1.6;
        g.beginPath();
        g.arc(cx, 34, 10, s > 0 ? -0.8 : Math.PI, s > 0 ? 0.5 : Math.PI + 1.3);
        g.stroke();
      });

      /* ── 팔 ── */
      g.strokeStyle = lg(g, 58, 38, 70, 60, [[0, '#dfe8f5'], [1, '#9db0c8']]);
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(65, 40); g.lineTo(69, 58); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(65, 40); g.lineTo(69, 58); g.stroke();
      g.fillStyle = plate;
      ell(g, 70, 60, 5.5, 5); g.fill();

      /* ── 플라즈마 라이플 ── */
      g.save();
      g.translate(68, 50); g.rotate(-0.92);
      g.fillStyle = lg(g, -5, -26, 5, 12, [[0, '#3c5375'], [1, '#16233a']]);
      rr(g, -5, -26, 10, 34, 3); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#0f1a2c';
      rr(g, -3.6, -28, 7.2, 6, 2); g.fill();
      g.fillStyle = cyan;
      rr(g, -1.2, -25, 2.4, 26, 1.2); g.fill();
      g.fillStyle = '#ffffff';
      rr(g, -0.7, -24, 1.4, 12, 0.7); g.fill();
      g.fillStyle = plate;
      rr(g, -4, 2, 8, 8, 2); g.fill();
      g.restore();

      /* ── 헬멧(뒤통수) ── */
      g.fillStyle = lg(g, 24, 2, 64, 34, [[0, '#ffffff'], [0.55, '#e7eef9'], [1, '#b3c2d8']]);
      ell(g, 44, 17, 17.5, 17); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
      /* 헬멧 패널 */
      g.strokeStyle = 'rgba(38,58,88,.32)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(44, 17, 12, -1.1, 1.1); g.stroke();
      g.beginPath(); g.moveTo(44, 1); g.lineTo(44, 7); g.stroke();
      /* 목 링 */
      g.fillStyle = '#2c3d59';
      rr(g, 32, 29, 24, 6, 3); g.fill();
      g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
      /* 뒤통수 라이트 */
      g.fillStyle = rg(g, 44, 24, 1, 9, [[0, 'rgba(125,246,255,.85)'], [1, 'rgba(125,246,255,0)']]);
      g.beginPath(); g.arc(44, 24, 9, 0, 6.2832); g.fill();
      g.fillStyle = cyan;
      ell(g, 44, 24, 3.2, 2.2); g.fill();
      /* 바이저 빛이 옆으로 새는 표현 */
      g.fillStyle = 'rgba(125,246,255,.55)';
      ell(g, 29, 18, 2.2, 4.6, -0.2); g.fill();
      ell(g, 59, 18, 2.2, 4.6, 0.2); g.fill();
    });
  }

  /* ------------------------------------------------------------- 외계 크리처 */
  var PAL = {
    kid: { body: '#a468ea', bodyL: '#c48ffb', bodyD: '#5f2f9e', belly: '#e2c8ff', eye: '#ffe45c', eyeGlow: '255,228,92', ink: '#2a0f4a' },
    big: { body: '#84d363', bodyL: '#b3ef92', bodyD: '#3c7d31', belly: '#dcffbc', eye: '#ff5f7e', eyeGlow: '255,95,126', ink: '#1d3a14' },
    shield: { body: '#9a86ff', bodyL: '#c1b2ff', bodyD: '#4e3ba8', belly: '#e2daff', eye: '#8dffe6', eyeGlow: '125,255,224', ink: '#221a52' }
  };

  function alienSprite(type, frame) {
    var P = PAL[type] || PAL.kid;
    var big = type === 'big';
    var W = big ? 108 : 84, H = big ? 128 : 104;
    return sprite(W, H, function (g) {
      var cx = W / 2;
      var sway = frame ? 1 : -1;
      /* ── 발 ── */
      g.fillStyle = lg(g, 0, H - 18, 0, H, [[0, P.body], [1, P.bodyD]]);
      g.strokeStyle = P.ink; g.lineWidth = 2.2;
      rr(g, cx - 20, H - 17 + (frame ? 1.4 : -1.4), 17, 13, 6); g.fill(); g.stroke();
      rr(g, cx + 3, H - 17 - (frame ? 1.4 : -1.4), 17, 13, 6); g.fill(); g.stroke();
      /* 발톱 */
      g.fillStyle = '#f4eaff';
      for (var t = 0; t < 3; t++) {
        ell(g, cx - 16 + t * 5, H - 5 + (frame ? 1.4 : -1.4), 2, 2.6); g.fill();
        ell(g, cx + 7 + t * 5, H - 5 - (frame ? 1.4 : -1.4), 2, 2.6); g.fill();
      }

      /* ── 몸통 ── */
      var by = H * 0.52, rx = W * 0.3, ry = H * 0.31;
      var bg = rg(g, cx - rx * 0.4, by - ry * 0.5, rx * 0.2, rx * 1.7,
        [[0, P.bodyL], [0.5, P.body], [1, P.bodyD]]);
      g.fillStyle = bg;
      ell(g, cx, by, rx, ry); g.fill();
      g.strokeStyle = P.ink; g.lineWidth = big ? 3 : 2.4; g.stroke();

      /* 등 가시(큰 크리처) */
      if (big) {
        g.fillStyle = P.bodyD;
        for (var s = 0; s < 3; s++) {
          var sx = cx - 18 + s * 18;
          g.beginPath();
          g.moveTo(sx - 6, by - ry * 0.75);
          g.lineTo(sx, by - ry * 1.22);
          g.lineTo(sx + 6, by - ry * 0.75);
          g.closePath(); g.fill();
        }
      }

      /* ── 배 ── */
      g.fillStyle = rg(g, cx, by + ry * 0.35, 2, rx * 0.9,
        [[0, P.belly], [0.75, P.belly], [1, 'rgba(255,255,255,.25)']]);
      ell(g, cx, by + ry * 0.24, rx * 0.55, ry * 0.55); g.fill();
      g.strokeStyle = 'rgba(40,16,70,.22)'; g.lineWidth = 1.4;
      for (var rb = 0; rb < 3; rb++) {
        g.beginPath();
        g.arc(cx, by + ry * 0.24, rx * 0.3 + rb * 4, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      }

      /* ── 팔 ── */
      [-1, 1].forEach(function (s) {
        var ax = cx + s * (rx + 2), ay = by - ry * 0.05 + sway * s * 2;
        g.fillStyle = lg(g, ax - 8, ay - 8, ax + 8, ay + 10, [[0, P.bodyL], [1, P.bodyD]]);
        ell(g, ax, ay, 8, 11, s * 0.35); g.fill();
        g.strokeStyle = P.ink; g.lineWidth = 2; g.stroke();
        g.fillStyle = P.bodyD;
        for (var f = 0; f < 3; f++) {
          ell(g, ax + s * (3 + f * 2), ay + 9 + f * 1.5, 2.2, 3.2, s * 0.3); g.fill();
        }
      });

      /* ── 더듬이 ── */
      [-1, 1].forEach(function (s) {
        g.strokeStyle = P.bodyD; g.lineWidth = big ? 3.4 : 2.6;
        g.beginPath();
        g.moveTo(cx + s * rx * 0.42, by - ry * 0.82);
        g.quadraticCurveTo(cx + s * rx * 0.95, by - ry * 1.5 + sway * 2, cx + s * rx * 0.62, by - ry * 1.85);
        g.stroke();
        var bx = cx + s * rx * 0.62, byy = by - ry * 1.85;
        g.fillStyle = rg(g, bx, byy, 1, 14, [[0, 'rgba(' + P.eyeGlow + ',.85)'], [1, 'rgba(' + P.eyeGlow + ',0)']]);
        g.beginPath(); g.arc(bx, byy, 14, 0, 6.2832); g.fill();
        g.fillStyle = P.eye;
        ell(g, bx, byy, 4.2, 4.6); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)';
        ell(g, bx - 1.2, byy - 1.4, 1.4, 1.6); g.fill();
      });

      /* ── 눈 ── */
      var ey = by - ry * 0.22, erx = rx * 0.34, ery = ry * 0.34;
      [-1, 1].forEach(function (s) {
        var ex = cx + s * rx * 0.38;
        g.fillStyle = rg(g, ex, ey, 1, erx * 1.9, [[0, 'rgba(' + P.eyeGlow + ',.55)'], [1, 'rgba(' + P.eyeGlow + ',0)']]);
        g.beginPath(); g.arc(ex, ey, erx * 1.9, 0, 6.2832); g.fill();
        g.fillStyle = rg(g, ex - erx * 0.25, ey - ery * 0.3, 1, erx * 1.15,
          [[0, '#ffffff'], [0.35, P.eye], [1, 'rgba(' + P.eyeGlow + ',.95)']]);
        ell(g, ex, ey, erx, ery); g.fill();
        g.strokeStyle = 'rgba(20,6,40,.55)'; g.lineWidth = 1.6; g.stroke();
        /* 세로 동공 */
        g.fillStyle = 'rgba(14,4,30,.9)';
        ell(g, ex, ey + ery * 0.08, erx * 0.22, ery * 0.55); g.fill();
        g.fillStyle = 'rgba(255,255,255,.95)';
        ell(g, ex - erx * 0.36, ey - ery * 0.36, erx * 0.2, ery * 0.22, -0.3); g.fill();
      });

      /* ── 입 ── */
      var mY = by + ry * 0.42;
      g.fillStyle = '#2a0f33';
      ell(g, cx, mY, rx * 0.34, ry * 0.11); g.fill();
      g.fillStyle = '#f2fffa';
      var teeth = big ? 4 : 3, tw = rx * 0.16;
      for (var i = 0; i < teeth; i++) {
        var tx = cx - rx * 0.26 + i * (rx * 0.52 / (teeth - 1));
        g.beginPath();
        g.moveTo(tx - tw / 2, mY - ry * 0.06);
        g.lineTo(tx + tw / 2, mY - ry * 0.06);
        g.lineTo(tx, mY + ry * 0.12);
        g.closePath(); g.fill();
      }

      /* ── 몸통 반점 ── */
      g.fillStyle = 'rgba(255,255,255,.10)';
      ell(g, cx - rx * 0.55, by + ry * 0.1, rx * 0.18, ry * 0.12, 0.4); g.fill();
      ell(g, cx + rx * 0.6, by - ry * 0.15, rx * 0.13, ry * 0.1, -0.3); g.fill();

      /* ── 큰 크리처 뿔 ── */
      if (big) {
        g.fillStyle = '#f0ffe4';
        g.strokeStyle = P.ink; g.lineWidth = 2;
        [-1, 1].forEach(function (s) {
          g.beginPath();
          g.moveTo(cx + s * rx * 0.55, by - ry * 0.55);
          g.quadraticCurveTo(cx + s * rx * 0.95, by - ry * 0.95, cx + s * rx * 0.82, by - ry * 1.18);
          g.quadraticCurveTo(cx + s * rx * 0.72, by - ry * 0.9, cx + s * rx * 0.42, by - ry * 0.62);
          g.closePath(); g.fill(); g.stroke();
        });
      }
    });
  }

  /* ----------------------------------------------------------------- UFO 드론 */
  function droneSprite() {
    return sprite(104, 72, function (g, W, H) {
      var cx = W / 2, cy = H * 0.6;
      /* 빛무리 */
      g.fillStyle = rg(g, cx, cy + 8, 2, 46, [[0, 'rgba(125,246,255,.22)'], [1, 'rgba(125,246,255,0)']]);
      g.beginPath(); g.arc(cx, cy + 8, 46, 0, 6.2832); g.fill();
      /* 돔 */
      g.fillStyle = rg(g, cx - 8, cy - 20, 2, 26, [[0, 'rgba(220,245,255,.95)'], [0.6, 'rgba(140,200,255,.45)'], [1, 'rgba(80,120,220,.25)']]);
      ell(g, cx, cy - 8, 20, 17, 0); g.fill();
      g.strokeStyle = 'rgba(190,235,255,.75)'; g.lineWidth = 2; g.stroke();
      /* 조종사 실루엣 */
      g.fillStyle = 'rgba(60,26,110,.65)';
      ell(g, cx, cy - 6, 7, 8); g.fill();
      g.fillStyle = 'rgba(255,228,92,.95)';
      ell(g, cx - 3, cy - 8, 1.8, 2.2); g.fill();
      ell(g, cx + 3, cy - 8, 1.8, 2.2); g.fill();
      /* 동체 */
      g.fillStyle = lg(g, 0, cy - 8, 0, cy + 16, [[0, '#b0a2ff'], [0.45, '#7d6bdc'], [1, '#3c2f86']]);
      ell(g, cx, cy, 36, 11); g.fill();
      g.strokeStyle = '#221652'; g.lineWidth = 2.6; g.stroke();
      /* 상판 라인 */
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.6;
      ell(g, cx, cy - 2, 30, 7); g.stroke();
      /* 램프 */
      for (var i = -2; i <= 2; i++) {
        var lx = cx + i * 13;
        var col = i === 0 ? '255,120,230' : '125,246,255';
        g.fillStyle = rg(g, lx, cy + 7, 1, 9, [[0, 'rgba(' + col + ',.85)'], [1, 'rgba(' + col + ',0)']]);
        g.beginPath(); g.arc(lx, cy + 7, 9, 0, 6.2832); g.fill();
        g.fillStyle = i === 0 ? '#ffb4f0' : '#c8fbff';
        ell(g, lx, cy + 7, 2.6, 2.2); g.fill();
      }
      /* 하부 트랙터 빔 */
      g.fillStyle = lg(g, 0, cy + 10, 0, H, [[0, 'rgba(125,246,255,.22)'], [1, 'rgba(125,246,255,0)']]);
      g.beginPath();
      g.moveTo(cx - 8, cy + 9); g.lineTo(cx + 8, cy + 9);
      g.lineTo(cx + 24, H); g.lineTo(cx - 24, H);
      g.closePath(); g.fill();
    });
  }

  /* ------------------------------------------------------------ 사이보그 모선 */
  function bossSprite() {
    return sprite(460, 330, function (g, W, H) {
      var cx = W / 2;
      var ink = '#1a0b2e';

      /* ── 뒤쪽 촉수 ── */
      for (var k = 0; k < 7; k++) {
        var dir = (k - 3) / 3;
        var x0 = cx + dir * 70, y0 = H * 0.62;
        var x1 = cx + dir * 190, y1 = H * 0.86;
        var x2 = cx + dir * 150, y2 = H * 0.99;
        [26, 17, 9].forEach(function (wd, wi) {
          g.strokeStyle = wi === 0 ? '#3a2058' : (wi === 1 ? '#512f74' : '#6b4094');
          g.lineWidth = wd;
          g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
        });
        g.fillStyle = 'rgba(255,130,235,.55)';
        for (var su = 0; su < 3; su++) {
          var tt = 0.4 + su * 0.2;
          var sx = (1 - tt) * (1 - tt) * x0 + 2 * (1 - tt) * tt * x1 + tt * tt * x2;
          var sy = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * y1 + tt * tt * y2;
          g.beginPath(); g.arc(sx, sy, 3.6 - su * 0.6, 0, 6.2832); g.fill();
        }
      }

      /* ── 몸통 ── */
      var bGrad = lg(g, cx - 150, H * 0.45, cx + 150, H * 0.95,
        [[0, '#6a469c'], [0.45, '#422a68'], [1, '#1d1030']]);
      g.fillStyle = bGrad;
      ell(g, cx, H * 0.8, 150, 104); g.fill();
      g.strokeStyle = ink; g.lineWidth = 5; g.stroke();

      /* 어깨 장갑판 */
      [-1, 1].forEach(function (s) {
        g.save();
        g.translate(cx + s * 150, H * 0.68);
        g.rotate(s * 0.15);
        g.fillStyle = lg(g, -50, -40, 50, 40, [[0, '#5b4180'], [1, '#281740']]);
        rr(g, -52, -36, 104, 74, 22); g.fill();
        g.strokeStyle = ink; g.lineWidth = 4; g.stroke();
        g.strokeStyle = 'rgba(180,140,255,.35)'; g.lineWidth = 2;
        rr(g, -42, -26, 84, 54, 16); g.stroke();
        /* 포탑 구 */
        g.fillStyle = rg(g, s * 18, 0, 2, 26, [[0, '#8d6bd0'], [1, '#38224f']]);
        ell(g, s * 20, 2, 22, 20); g.fill();
        g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
        /* 포신 */
        g.fillStyle = '#241635';
        rr(g, s * 30 - 7, 12, 14, 40, 6); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.4; g.stroke();
        g.fillStyle = 'rgba(255,150,120,.85)';
        ell(g, s * 30, 52, 5, 4); g.fill();
        g.restore();
      });

      /* 가슴 코어 */
      g.fillStyle = rg(g, cx, H * 0.78, 4, 60, [[0, 'rgba(160,250,255,.85)'], [0.4, 'rgba(90,180,255,.35)'], [1, 'rgba(40,80,180,0)']]);
      g.beginPath(); g.arc(cx, H * 0.78, 60, 0, 6.2832); g.fill();

      /* ── 머리 ── */
      var hx = cx, hy = H * 0.34;
      var hg = rg(g, hx - 50, hy - 60, 10, 150,
        [[0, '#8a63c2'], [0.55, '#5b3a86'], [1, '#2c1750']]);
      g.fillStyle = hg;
      ell(g, hx, hy, 104, 92); g.fill();
      g.strokeStyle = ink; g.lineWidth = 5; g.stroke();

      /* 머리 장갑판 */
      g.fillStyle = 'rgba(28,16,48,.92)';
      g.beginPath();
      g.moveTo(hx - 104, hy - 8);
      g.quadraticCurveTo(hx - 70, hy - 86, hx - 10, hy - 88);
      g.lineTo(hx - 22, hy - 40);
      g.quadraticCurveTo(hx - 66, hy - 34, hx - 86, hy + 10);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(140,235,255,.45)'; g.lineWidth = 2.4; g.stroke();
      /* 이마 중앙 판 */
      g.fillStyle = 'rgba(40,24,68,.9)';
      g.beginPath();
      g.moveTo(hx + 6, hy - 84);
      g.lineTo(hx + 62, hy - 62);
      g.lineTo(hx + 40, hy - 18);
      g.lineTo(hx + 4, hy - 30);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(180,150,255,.3)'; g.lineWidth = 1.8; g.stroke();

      /* 더듬이 */
      [-1, 1].forEach(function (s) {
        g.strokeStyle = '#3f2560'; g.lineWidth = 9;
        g.beginPath();
        g.moveTo(hx + s * 60, hy - 84);
        g.quadraticCurveTo(hx + s * 118, hy - 128, hx + s * 96, hy - 150);
        g.stroke();
        g.fillStyle = rg(g, hx + s * 96, hy - 150, 2, 22, [[0, 'rgba(125,246,255,.75)'], [1, 'rgba(125,246,255,0)']]);
        g.beginPath(); g.arc(hx + s * 96, hy - 150, 22, 0, 6.2832); g.fill();
        g.fillStyle = '#bff8ff';
        ell(g, hx + s * 96, hy - 150, 7, 8); g.fill();
      });

      /* 눈 */
      [-1, 1].forEach(function (s) {
        var ex = hx + s * 40, ey = hy - 8;
        g.fillStyle = rg(g, ex, ey, 2, 44, [[0, 'rgba(255,90,190,.55)'], [1, 'rgba(255,90,190,0)']]);
        g.beginPath(); g.arc(ex, ey, 44, 0, 6.2832); g.fill();
        g.fillStyle = rg(g, ex - 8, ey - 10, 2, 34,
          [[0, '#ffffff'], [0.3, '#ff9ce0'], [0.75, '#ff3fa8'], [1, '#8c1466']]);
        ell(g, ex, ey, 26, 30, s * 0.08); g.fill();
        g.strokeStyle = 'rgba(40,0,30,.6)'; g.lineWidth = 3; g.stroke();
        g.fillStyle = 'rgba(24,0,20,.92)';
        ell(g, ex + s * 2, ey + 2, 7, 17); g.fill();
        g.fillStyle = 'rgba(255,255,255,.95)';
        ell(g, ex - 9, ey - 11, 5, 6, -0.3); g.fill();
      });

      /* 입 */
      g.fillStyle = '#180a24';
      g.beginPath();
      g.moveTo(hx - 58, hy + 48);
      g.quadraticCurveTo(hx, hy + 78, hx + 58, hy + 48);
      g.quadraticCurveTo(hx, hy + 64, hx - 58, hy + 48);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,140,230,.35)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(240,255,255,.92)';
      for (var t2 = 0; t2 < 6; t2++) {
        var tx2 = hx - 44 + t2 * 18;
        g.beginPath();
        g.moveTo(tx2 - 7, hy + 50);
        g.lineTo(tx2 + 7, hy + 50);
        g.lineTo(tx2, hy + 68);
        g.closePath(); g.fill();
      }

      /* 볼 쪽 발광 */
      g.fillStyle = 'rgba(255,120,220,.18)';
      ell(g, hx - 74, hy + 26, 20, 12, 0.3); g.fill();
      ell(g, hx + 74, hy + 26, 20, 12, -0.3); g.fill();
    });
  }

  /* --------------------------------------------------------------- 배경 로드 */
  A.bg = {
    wide: mkImg(BASE + 'space-bridge-wide.jpg'),
    tall: mkImg(BASE + 'space-bridge-tall.jpg'),
    wideOK: false,
    tallOK: false
  };
  A.bg.wide.onload = function () { A.bg.wideOK = true; };
  A.bg.tall.onload = function () { A.bg.tallOK = true; };
  A.bg.wide.onerror = function () { A.bg.wideOK = false; };
  A.bg.tall.onerror = function () { A.bg.tallOK = false; };
  /* 배경 이미지의 소실점(지평선) 높이 비율 — 두 배경 모두 0.605 */
  A.HORIZON = 0.605;

  /* --------------------------------------------------------------- 스프라이트 */
  var sprites = null;
  function build() {
    if (sprites) return sprites;
    sprites = {
      marine: [marineSprite(0), marineSprite(1)],
      alien: {
        kid: [alienSprite('kid', 0), alienSprite('kid', 1)],
        big: [alienSprite('big', 0), alienSprite('big', 1)],
        shield: [alienSprite('shield', 0), alienSprite('shield', 1)]
      },
      drone: droneSprite(),
      boss: bossSprite()
    };
    return sprites;
  }

  A.get = function () { return build(); };
  A.ready = function (w, h) {
    return (w / h) < 1.05 ? A.bg.tallOK : A.bg.wideOK;
  };
  A.pickBg = function (w, h) { return (w / h) < 1.05 ? A.bg.tall : A.bg.wide; };

  global.Unit2Art = A;
})(window);
