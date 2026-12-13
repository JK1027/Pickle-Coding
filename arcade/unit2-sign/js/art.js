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
  function marineSprite(frame, opt) {
    opt = opt || {};
    var elite = !!opt.elite;
    var visor = elite ? '#ffd76a' : '#7df6ff';
    var visorRGB = elite ? '255,215,106' : '125,246,255';
    var packLight = elite ? '255,205,90' : '125,246,255';
    var gunCore = elite ? '#ffd76a' : '#7df6ff';
    var padLine = elite ? 'rgba(255,197,61,.95)' : 'rgba(125,246,255,.8)';
    return sprite(88, 122, function (g) {
      var step = frame ? 2.4 : -2.4;
      var ink = '#08101e';
      var suitL = '#ffffff', suit = '#d3dded', suitD = '#8fa4c2';
      var steel = '#3b5072', dark = '#131d2f';

      /* ── 다리 ── */
      [-1, 1].forEach(function (s) {
        var lx = 44 + s * 11;
        var ly = 66 + (s > 0 ? step : -step);
        g.fillStyle = lg(g, lx - 8, 66, lx + 8, 104, [[0, suit], [0.6, suitD], [1, '#6b7f9c']]);
        rr(g, lx - 8, ly, 16, 32, 7); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.6; g.stroke();
        g.fillStyle = steel; rr(g, lx - 9, ly + 16, 18, 11, 5); g.fill();
        g.strokeStyle = ink; g.lineWidth = 1.8; g.stroke();
        g.fillStyle = lg(g, 0, 96, 0, 110, [[0, '#2e4260'], [1, '#0f1828']]);
        rr(g, lx - 10, ly + 27, 20, 13, 4); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke();
        g.fillStyle = elite ? 'rgba(255,205,90,.8)' : 'rgba(125,246,255,.55)';
        g.fillRect(lx - 7, ly + 30, 14, 1.6);
      });

      /* ── 몸통 ── */
      g.fillStyle = lg(g, 24, 24, 64, 76, [[0, suitL], [0.45, suit], [1, suitD]]);
      g.beginPath();
      g.moveTo(30, 30);
      g.quadraticCurveTo(44, 20, 58, 30);
      g.lineTo(63, 64);
      g.quadraticCurveTo(44, 74, 25, 64);
      g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = 2.8; g.stroke();

      /* ── 백팩 ── */
      g.fillStyle = lg(g, 30, 28, 58, 62, [[0, '#41597b'], [0.5, '#22314a'], [1, '#111a2b']]);
      rr(g, 32, 30, 24, 31, 7); g.fill();
      g.strokeStyle = ink; g.lineWidth = 2.4; g.stroke();
      g.fillStyle = rg(g, 44, 42, 1, 19, [[0, 'rgba(' + packLight + ',.55)'], [1, 'rgba(' + packLight + ',0)']]);
      g.beginPath(); g.arc(44, 42, 19, 0, 6.2832); g.fill();
      g.fillStyle = elite ? '#ffd76a' : '#7df6ff';
      rr(g, 36, 36.5, 16, 4.2, 2.1); g.fill();
      rr(g, 36, 44.5, 16, 4.2, 2.1); g.fill();
      g.fillStyle = '#fff8e0';
      rr(g, 38, 37.8, 7, 1.7, 0.85); g.fill();
      rr(g, 38, 45.8, 7, 1.7, 0.85); g.fill();

      /* ── 어깨 갑옷 ── */
      [-1, 1].forEach(function (s) {
        g.save();
        g.translate(44 + s * (elite ? 26 : 25), 33);
        g.rotate(s * 0.2);
        g.fillStyle = lg(g, -14, -12, 14, 12, [[0, suitL], [0.6, suit], [1, suitD]]);
        rr(g, -14, -12, elite ? 30 : 28, elite ? 26 : 24, 10); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.6; g.stroke();
        g.fillStyle = padLine;
        g.fillRect(-10, 4.5, 20, 2.4);
        if (elite) {
          g.fillStyle = 'rgba(255,197,61,.9)';
          rr(g, -11, -9, 22, 3.4, 1.7); g.fill();
        }
        g.restore();
      });

      /* ── 왼팔 ── */
      g.strokeStyle = suitD; g.lineWidth = 10;
      g.beginPath(); g.moveTo(24, 40); g.lineTo(20, 62); g.stroke();
      g.strokeStyle = ink; g.lineWidth = 2;
      g.beginPath(); g.moveTo(24, 40); g.lineTo(20, 62); g.stroke();
      g.fillStyle = steel; ell(g, 20, 64, 5.5, 5); g.fill();
      g.strokeStyle = ink; g.lineWidth = 1.6; g.stroke();

      /* ── 라이플 ── */
      g.save();
      g.translate(64, 54); g.rotate(-0.9);
      g.fillStyle = lg(g, -5, -30, 5, 14, [[0, elite ? '#6a5a86' : '#40587a'], [1, '#101a2b']]);
      rr(g, -5, elite ? -32 : -28, elite ? 12 : 10, elite ? 38 : 34, 3); g.fill();
      g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke();
      g.fillStyle = '#0e1829';
      rr(g, elite ? -4.4 : -3.6, elite ? -35 : -31, elite ? 8.8 : 7.2, 6, 2); g.fill();
      g.fillStyle = gunCore;
      rr(g, -1.3, elite ? -31 : -27, 2.6, elite ? 30 : 27, 1.3); g.fill();
      g.fillStyle = '#ffffff';
      rr(g, -0.7, elite ? -30 : -26, 1.4, 12, 0.7); g.fill();
      g.fillStyle = steel;
      rr(g, -4.5, 1, 9, 9, 2); g.fill();
      g.restore();

      /* ── 헬멧 ── */
      g.fillStyle = lg(g, 26, 2, 62, 34, [[0, suitL], [0.55, suit], [1, suitD]]);
      ell(g, 44, 17, 18, 17.5); g.fill();
      g.strokeStyle = ink; g.lineWidth = 2.8; g.stroke();
      g.fillStyle = 'rgba(' + visorRGB + ',.9)';
      ell(g, 27.5, 18, 2.6, 6, -0.15); g.fill();
      ell(g, 60.5, 18, 2.6, 6, 0.15); g.fill();
      if (!elite) {
        g.fillStyle = rg(g, 44, 18, 2, 22, [[0, 'rgba(' + visorRGB + ',.32)'], [1, 'rgba(' + visorRGB + ',0)']]);
        g.beginPath(); g.arc(44, 18, 22, 0, 6.2832); g.fill();
      } else {
        /* 정예 — 헬멧 금장 크레스트 */
        g.fillStyle = 'rgba(255,197,61,.30)';
        rr(g, 36, 7, 16, 7, 3.5); g.fill();
        g.fillStyle = 'rgba(255,197,61,.95)';
        rr(g, 38, 9, 12, 3, 1.5); g.fill();
      }
      g.strokeStyle = 'rgba(24,40,64,.4)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(44, 1); g.lineTo(44, 8); g.stroke();
      g.beginPath(); g.arc(44, 17, 13, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.fillStyle = dark;
      rr(g, 32, 29, 24, 6, 3); g.fill();
      g.strokeStyle = ink; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = 'rgba(' + visorRGB + ',.55)';
      g.fillRect(36, 31, 16, 1.6);
    });
  }

  /* ------------------------------------------------------- 메카 파워슈트 */
  function mechSprite(frame) {
    return sprite(112, 136, function (g) {
      var step = frame ? 2.6 : -2.6;
      var ink = '#070b16';
      var armorL = '#e9f2ff', armor = '#b7c8e0', armorD = '#6d829f';
      var navy = '#1a2740', steel = '#33465f';
      var cy = '#7df6ff', vi = '#c9a4ff';

      /* ── 다리(두꺼운 장갑) ── */
      [-1, 1].forEach(function (s) {
        var lx = 56 + s * 15;
        var ly = 78 + (s > 0 ? step : -step);
        g.fillStyle = lg(g, lx - 11, 76, lx + 11, 122, [[0, armor], [0.6, armorD], [1, '#485b77']]);
        rr(g, lx - 11, ly, 22, 38, 8); g.fill();
        g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
        g.fillStyle = steel; rr(g, lx - 12, ly + 16, 24, 12, 5); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2; g.stroke();
        g.fillStyle = lg(g, 0, 112, 0, 128, [[0, '#2b3d58'], [1, '#0d1524']]);
        rr(g, lx - 13, ly + 32, 26, 14, 4); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke();
        g.fillStyle = 'rgba(125,246,255,.6)';
        g.fillRect(lx - 9, ly + 35, 18, 1.8);
      });

      /* ── 몸통(파워 아머) ── */
      g.fillStyle = lg(g, 30, 28, 82, 82, [[0, armorL], [0.45, armor], [1, armorD]]);
      g.beginPath();
      g.moveTo(36, 38);
      g.quadraticCurveTo(56, 24, 76, 38);
      g.lineTo(82, 72);
      g.quadraticCurveTo(56, 88, 30, 72);
      g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = 3.2; g.stroke();

      /* 가슴 리액터 */
      g.fillStyle = rg(g, 56, 54, 2, 20, [[0, 'rgba(201,164,255,.95)'], [0.45, 'rgba(125,246,255,.55)'], [1, 'rgba(125,246,255,0)']]);
      g.beginPath(); g.arc(56, 54, 20, 0, 6.2832); g.fill();
      g.fillStyle = vi;
      rr(g, 48, 48, 16, 5, 2.5); g.fill();
      rr(g, 48, 55, 16, 5, 2.5); g.fill();

      /* 등판 장갑판 */
      g.fillStyle = 'rgba(24,36,56,.55)';
      rr(g, 40, 34, 32, 12, 5); g.fill();
      g.strokeStyle = 'rgba(125,246,255,.35)'; g.lineWidth = 1.4; g.stroke();

      /* ── 어깨 포드 + 캐논 ── */
      [-1, 1].forEach(function (s) {
        g.save();
        g.translate(56 + s * 34, 40);
        g.rotate(s * 0.12);
        g.fillStyle = lg(g, -18, -16, 18, 16, [[0, armorL], [0.55, armor], [1, armorD]]);
        rr(g, -18, -16, 36, 32, 12); g.fill();
        g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
        g.fillStyle = steel;
        rr(g, -14, -12, 28, 8, 4); g.fill();
        g.fillStyle = 'rgba(201,164,255,.9)';
        rr(g, -11, -9.5, 22, 3, 1.5); g.fill();
        /* 캐논 */
        g.fillStyle = '#22304a';
        rr(g, s * 12 - 6, -26, 12, 26, 4); g.fill();
        g.strokeStyle = ink; g.lineWidth = 2.4; g.stroke();
        g.fillStyle = cy;
        rr(g, s * 12 - 2, -27, 4, 24, 2); g.fill();
        g.fillStyle = '#ffffff';
        rr(g, s * 12 - 1, -26, 2, 10, 1); g.fill();
        glowMech(g, s * 12, -28, 9, '201,164,255', 0.8);
        g.restore();
      });

      /* ── 헬멧(작은 바이저 슬릿) ── */
      g.fillStyle = lg(g, 40, 8, 72, 34, [[0, armorL], [1, armorD]]);
      rr(g, 40, 8, 32, 26, 11); g.fill();
      g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
      g.fillStyle = vi;
      rr(g, 43, 17, 26, 5, 2.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)';
      rr(g, 46, 18, 9, 2, 1); g.fill();
      glowMech(g, 56, 20, 20, '201,164,255', 0.35);
    });
  }

  function glowMech(g, x, y, r, rgb, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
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
  /* 배경 이미지의 소실점 높이(0.605)와 가로 위치(이미지 폭 대비) */
  A.HORIZON = 0.605;
  A.VANISH = { wide: 0.415, tall: 0.5 };
  A.vanishX = function (w, h) { return (w / h) < 1.05 ? A.VANISH.tall : A.VANISH.wide; };

  /* --------------------------------------------------------------- 스프라이트 */
  var sprites = null;
  function build() {
    if (sprites) return sprites;
    sprites = {
      marine: [marineSprite(0), marineSprite(1)],
      elite: [marineSprite(0, { elite: true }), marineSprite(1, { elite: true })],
      mech: [mechSprite(0), mechSprite(1)],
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
