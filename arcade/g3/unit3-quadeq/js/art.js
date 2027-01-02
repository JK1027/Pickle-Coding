/* ==========================================================================
   arcade/g3/unit3-quadeq/js/art.js — 「근의 게이트 러너 · 판별 신호등」 그래픽
   · 크림 고가도로 · 이차방정식 게이트 · 판별 신호등 · 값을 든 러너 카드
   · 수식 렌더러: ² 위첨자 · √ 근호 · ± · a/b 분수 · 한글 라벨까지 한 줄에서 처리
   ========================================================================== */
(function (global) {
  'use strict';

  var IMG = { wide: null, tall: null, runner: null, boss: null, loaded: 0, total: 4 };
  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#c48d00';
  var GREEN = '#2fbf6a', AMBER = '#f0a500', RED = '#e2576f';
  var SKY = '#4dabf7', TEAL = '#2fbfa0';

  /* ==========================================================================
     정적 레이어 캐시 — 배경·판·게이트 판 같은 정적인 그림은 크기·dpr별로 한 번만
     그려 두고 매 프레임 drawImage 한 번으로 그린다, shadowBlur·그라데이션 생성이
     프레임마다 쌓이지 않게(초당 수백 회) 하는 것이 목적이다.
     ========================================================================== */
  var _dpr = 1;
  function setDpr(d) { if (d > 0) _dpr = d; }
  var CACHE = {}, CACHE_N = 0;
  function cacheGet(key, wCss, hCss, paint) {
    key = (_dpr || 1) + '|' + key;   /* dpr이 바뀌면(화면 옴김·줌) 이전 해상도 캐시를 쓰지 않는다 */
    var c = CACHE[key];
    if (c) return c;
    var d = _dpr || 1;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(wCss * d));
    cv.height = Math.max(1, Math.ceil(hCss * d));
    var x = cv.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    paint(x, wCss, hCss);
    if (CACHE_N > 140) { CACHE = {}; CACHE_N = 0; }
    CACHE[key] = cv; CACHE_N++;
    return cv;
  }
  /* 그라데이션 객체 재사용(좌표가 같은 그라데이션은 한 번만 만든다) — 그라데이션은 만든 캔버스 문맥에서만 쓰도록 문맥 번호를 키에 붙인다 */
  var GRAD = {}, GRAD_N = 0, CG_PREFIX = '', CTX_N = 0;
  function cg(key, make) {
    key = CG_PREFIX + key;
    var g = GRAD[key];
    if (!g) { if (GRAD_N > 220) { GRAD = {}; GRAD_N = 0; } g = GRAD[key] = make(); GRAD_N++; }
    return g;
  }

  function load(cb) {
    if (IMG.loaded >= IMG.total) { if (cb) cb(); return; }
    var list = [['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'], ['runner', 'spr/runner.webp'], ['boss', 'spr/boss.webp']];
    list.forEach(function (it) {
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
  function mtx(ctx, s, x, y, size, color, weight, align) {
    ctx.save();
    ctx.font = font(size, weight);
    ctx.fillStyle = color || DIM;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
  }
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

  /* 좌변('x = ')과 우변 분수('(4 ± √12) / 2')가 섞인 식은 '=' 앞을 분자 밖으로 분리한다 */
  function splitEqFrac(s) {
    var f = splitFrac(s);
    if (!f) return null;
    var depth = 0, eq = -1;
    for (var i = 0; i < f[0].length; i++) {
      var c = f[0][i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === '=' && depth === 0) { eq = i; break; }
    }
    if (eq < 0) return null;
    return { pre: f[0].slice(0, eq + 1) + ' ', num: f[0].slice(eq + 1).replace(/^\s+/, ''), den: f[1] };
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
        ctx.font = font(size * 0.86, weight);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(tok.t, cx + measure(ctx, '√', size * 1.02, weight) * 0.96, cy + size * 0.34);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, size * 0.055);
        ctx.beginPath();
        ctx.moveTo(cx + measure(ctx, '√', size * 1.02, weight) * 0.92, cy - size * 0.30);
        ctx.lineTo(cx + measure(ctx, '√', size * 1.02, weight) * 0.95 + rw + size * 0.03, cy - size * 0.30);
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

  function mathWidth(ctx, s, size, weight) {
    var ef = splitEqFrac(s);
    if (ef) {
      var preW = mathWidth(ctx, ef.pre, size, weight);
      var fracW = Math.max(mathWidth(ctx, ef.num, size * 0.92, weight), mathWidth(ctx, ef.den, size * 0.92, weight)) + size * 0.16;
      return preW + fracW;
    }
    var f = splitFrac(s);
    if (f) {
      return Math.max(mathWidth(ctx, f[0], size * 0.92, weight), mathWidth(ctx, f[1], size * 0.92, weight)) + size * 0.16;
    }
    var toks = tokens(s), w = 0;
    toks.forEach(function (t) { w += tokenWidth(ctx, t, size, weight); });
    return w;
  }

  /* 가운데 정렬 수식 — cy는 세로 중심 */
  function drawMath(ctx, s, cx, cy, size, o) {
    o = o || {};
    var color = o.color || INK, weight = o.weight || 900;
    var maxW = o.maxW || 0;
    if (maxW > 0) {
      var guard = 0;
      while (size > 9 && mathWidth(ctx, s, size, weight) > maxW && guard++ < 40) size *= 0.94;
    }
    var ef = splitEqFrac(s);
    if (ef) {
      var preToks = tokens(ef.pre), preW = 0;
      preToks.forEach(function (t) { preW += tokenWidth(ctx, t, size, weight); });
      var eNumW = mathWidth(ctx, ef.num, size * 0.92, weight);
      var eDenW = mathWidth(ctx, ef.den, size * 0.92, weight);
      var fracW = Math.max(eNumW, eDenW) + size * 0.14;
      var allW = preW + fracW;
      var allLeft = cx - allW / 2;
      drawTokens(ctx, preToks, allLeft, cy, size, color, weight);
      var fCx = allLeft + preW + fracW / 2;
      drawMath(ctx, ef.num, fCx, cy - size * 0.52, size * 0.92, { color: color, weight: weight });
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, size * 0.075);
      ctx.beginPath();
      ctx.moveTo(allLeft + preW + size * 0.02, cy + size * 0.02);
      ctx.lineTo(allLeft + allW - size * 0.02, cy + size * 0.02);
      ctx.stroke();
      ctx.restore();
      drawMath(ctx, ef.den, fCx, cy + size * 0.54, size * 0.92, { color: color, weight: weight });
      return allW;
    }
    var f = splitFrac(s);
    if (f) {
      var numW = mathWidth(ctx, f[0], size * 0.92, weight);
      var denW = mathWidth(ctx, f[1], size * 0.92, weight);
      var totalW = Math.max(numW, denW) + size * 0.14;
      var left = cx - totalW / 2;
      drawMath(ctx, f[0], cx, cy - size * 0.52, size * 0.92, { color: color, weight: weight });
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, size * 0.075);
      ctx.beginPath();
      ctx.moveTo(left + size * 0.02, cy + size * 0.02);
      ctx.lineTo(left + totalW - size * 0.02, cy + size * 0.02);
      ctx.stroke();
      ctx.restore();
      drawMath(ctx, f[1], cx, cy + size * 0.54, size * 0.92, { color: color, weight: weight });
      return totalW;
    }
    var toks = tokens(s), w = 0;
    toks.forEach(function (t) { w += tokenWidth(ctx, t, size, weight); });
    drawTokens(ctx, toks, cx - w / 2, cy, size, color, weight);
    return w;
  }

  /* ==========================================================================
     배경 · 보드 · 도로
     ========================================================================== */
  function drawBackdrop(ctx, w, h, tall, t) {
    var img = tall ? IMG.tall : IMG.wide;
    /* 배경 사진 + 베일은 정적 — 크기·dpr·이미지 로드 상태가 같으면 캐시를 그대로 그린다 */
    var layer = cacheGet('bd|' + Math.ceil(w) + 'x' + Math.ceil(h) + '|' + (tall ? 1 : 0) + '|' + (IMG.loaded | 0), w, h, function (x) {
      if (!cover(x, img, w, h)) {
        var g0 = x.createLinearGradient(0, 0, 0, h);
        g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(0.6, '#fdf7e8'); g0.addColorStop(1, '#fff8e6');
        x.fillStyle = g0; x.fillRect(0, 0, w, h);
      }
      var veil = x.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, 'rgba(255,255,255,.26)');
      veil.addColorStop(0.45, 'rgba(255,255,255,.10)');
      veil.addColorStop(1, 'rgba(255,250,235,.28)');
      x.fillStyle = veil; x.fillRect(0, 0, w, h);
    });
    ctx.drawImage(layer, 0, 0, w, h);

    /* 떠다니는 반짝임 */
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

  var BOARD_PAD = 44;
  function drawBoard(ctx, b) {
    var pad = BOARD_PAD;
    var layer = cacheGet('brd|' + [b.x, b.y, b.w, b.h].map(Math.round).join(',') + '|' + Math.round(b.w * 0.045), b.w + pad * 2, b.h + pad * 2, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.20)', 26, 12);
      var g = x.createLinearGradient(pad, pad, pad, pad + b.h);
      g.addColorStop(0, 'rgba(255,255,255,.80)');
      g.addColorStop(0.5, 'rgba(255,255,255,.62)');
      g.addColorStop(1, 'rgba(255,252,244,.70)');
      x.fillStyle = g;
      rr(x, pad, pad, b.w, b.h, Math.min(26, b.w * 0.045));
      x.fill();
      noShadow(x);
      x.strokeStyle = 'rgba(255,255,255,.96)';
      x.lineWidth = 2.5; x.stroke();
      x.strokeStyle = 'rgba(210,224,238,.75)';
      x.lineWidth = 1; x.stroke();
      x.restore();
    });
    ctx.drawImage(layer, b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2);
  }

  /* 고가도로 — 아래에서 게이트로 좁아지는 원근 도로 */
  function drawRoad(ctx, field, t) {
    var cx = field.x + field.w / 2;
    var topW = field.w * 0.34, botW = field.w * 1.02;
    var ty = field.y + field.h * 0.02, by = field.y + field.h;
    /* 정적 바탕(도로 그라데이션 + 골드 난간)은 캐시 — 도로가 칸보다 아래로 1% 넓어지는 것은 여유분으로 덮는다 */
    var ex = Math.ceil(field.w * 0.02) + 2;
    var layer = cacheGet('road|' + [field.x, field.y, field.w, field.h].map(Math.round).join(','), field.w + ex * 2, field.h, function (x) {
      var lx = field.w / 2 + ex, lTop = field.h * 0.02, lBot = field.h;
      x.save();
      var g = x.createLinearGradient(0, lTop, 0, lBot);
      g.addColorStop(0, 'rgba(255,252,240,.55)');
      g.addColorStop(0.4, 'rgba(255,248,228,.72)');
      g.addColorStop(1, 'rgba(255,245,215,.92)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(lx - topW / 2, lTop);
      x.lineTo(lx + topW / 2, lTop);
      x.lineTo(lx + botW / 2, lBot);
      x.lineTo(lx - botW / 2, lBot);
      x.closePath();
      x.fill();
      x.strokeStyle = 'rgba(224,163,0,.42)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(lx - topW / 2, lTop); x.lineTo(lx - botW / 2, lBot);
      x.moveTo(lx + topW / 2, lTop); x.lineTo(lx + botW / 2, lBot);
      x.stroke();
      x.restore();
    });
    ctx.drawImage(layer, field.x - ex, field.y, field.w + ex * 2, field.h);
    ctx.save();

    /* 가운데 점선 */
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = Math.max(2, field.w * 0.006);
    ctx.setLineDash([field.w * 0.04, field.w * 0.05]);
    ctx.lineDashOffset = -(t * field.w * 0.10) % (field.w * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx, ty + field.h * 0.05);
    ctx.lineTo(cx, by);
    ctx.stroke();
    ctx.setLineDash([]);

    /* 가로 칸 — 진행감 */
    for (var i = 0; i < 6; i++) {
      var k = ((i / 6) + ((t * 0.16) % (1 / 6))) % 1;
      var y = lerp(ty, by, k * k);
      var half = lerp(topW, botW, k * k) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.08 + k * 0.22).toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function deckHeader(ctx, b, text, right) {
    var fs = clamp(b.w * 0.020, 8.5, 12);
    mtx(ctx, text, b.x + b.w * 0.03, b.y + fs * 2.0, fs, '#9aabc0', 800);
    if (right) mtx(ctx, right, b.x + b.w * 0.97, b.y + fs * 2.0, fs, '#b6c4d4', 800, 'right');
  }

  /* ==========================================================================
     레이아웃
     ========================================================================== */
  function layout(b, tall, kind) {
    var pad = clamp(b.w * 0.032, 8, 18);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 15;
    inner.y += headH; inner.h -= headH;

    var confirmH = 0;             /* 확정 버튼은 캔버스 밖 HTML 바가 맡는다 */
    var gap = clamp(b.h * 0.012, 5, 9);
    var confirm = { x: inner.x, y: inner.y + inner.h, w: inner.w, h: 0 };
    var field = { x: inner.x, y: inner.y, w: inner.w, h: inner.h - confirmH - gap };

    var signH = clamp(field.h * 0.17, 24, 68);
    var signW = Math.min(field.w, clamp(field.w * 1.0, 0, 620));
    var sign = { x: field.x + (field.w - signW) / 2, y: field.y, w: signW, h: signH };
    /* 짧은 가로 화면(740×420 등)은 필드 높이가 200px 안팎이라 예전 최소값(가로 110·세로 96)이
       게이트 아치 자리를 통째로 먹었다 — 최소값을 낮춰 식 판·게이트·러너 카드가 함께 남게 */
    var lanesH = tall ? clamp(field.h * 0.345, Math.min(96, field.h * 0.38), 260)
      : clamp(field.h * 0.30, Math.min(110, field.h * 0.34), 168);
    var gate = { x: field.x, y: sign.y + sign.h + 2, w: field.w, h: field.h - sign.h - 2 - lanesH - gap };
    var lanes = { x: field.x, y: field.y + field.h - lanesH, w: field.w, h: lanesH };

    var o = { inner: inner, field: field, sign: sign, gate: gate, lanes: lanes, confirm: confirm, kind: kind };

    /* 게이트 아치가 실제로 그려지는 사각형 — 보드 안에서 너무 커지지 않게 간다 */
    o.arch = gateRect(gate);
    /* 아치 위에 얹히는 판별 신호등(아치 위로 86% 높이)이 식 판 아래로 파고들면
       식(예: '= 0')의 아래쪽을 가린다 — 모바일 풀블리드(0.76 미만)뿐 아니라
       768 태블릿·1280·1920 PC 레이아웃에서도 신호등 박스가 식 판 하단을 덮고 있었다.
       신호등 윗변이 식 판 아래에서 시작하도록 아치를 내리고 남는 높이만큼 줄인다
       (아치 아래끝은 게이트 바닥 그대로). */
    var sigUp = Math.min(o.arch.h * 0.22, 30) * 0.86;
    var minArchY = sign.y + sign.h + 4 + sigUp;
    if (o.arch.y < minArchY) {
      var archBottom = gate.y + gate.h;
      o.arch.y = minArchY;
      o.arch.h = Math.max(o.arch.h * 0.6, Math.min(o.arch.h, archBottom - minArchY));
    }

    /* 근의 공식 차선 — 게이트 아래에 그려지는 띠 */
    o.formula = { x: o.arch.x + o.arch.w * 0.02, y: o.arch.y + o.arch.h * 0.70, w: o.arch.w * 0.96, h: Math.min(o.arch.h * 0.24, 40) };
    /* 레버 */
    var lh = clamp(lanes.h * 0.92, 84, 128);
    o.lever = { x: lanes.x + lanes.w * 0.06, y: lanes.y + (lanes.h - lh) / 2, w: lanes.w * 0.88, h: lh };
    /* 판별 신호등 — 아치 위에 얹힌다 */
    var sw = Math.min(o.arch.w * 0.44, 120), sh = Math.min(o.arch.h * 0.22, 30);
    o.signal = { x: o.arch.x + o.arch.w / 2 - sw / 2, y: o.arch.y - sh * 0.86, w: sw, h: sh };
    return o;
  }

  function gateRect(r) {
    var gw = Math.min(r.w * 0.74, r.h * 1.02, 560);
    var gh = Math.min(r.h, gw * 1.02);
    return { x: r.x + (r.w - gw) / 2, y: r.y + (r.h - gh) * 0.62, w: gw, h: gh };
  }

  /* 문 중심 좌표 — drawGateArch와 같은 식 */
  function doorCenters(arch, doors) {
    var n = Math.max(1, doors);
    var span = Math.min(arch.w * 0.94, arch.h * 1.5);
    var postW = Math.max(7, arch.w * 0.055);
    var innerW = span - postW * 1.4;
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push({ x: arch.x + arch.w / 2 - innerW / 2 + innerW / n * (i + 0.5), y: arch.y + arch.h * 0.55 });
    }
    return out;
  }

  /* 러너 카드 배치 — 3개/4개를 세로 2열 또는 가로 1렬로 */
  function cardRects(lanes, n, tall) {
    var gap = Math.max(6, lanes.w * 0.018);
    var out = [];
    if (!n) return out;
    if (tall) {
      var cols = n >= 3 ? 2 : n;
      var rows = Math.ceil(n / cols);
      var cw = (lanes.w - gap * (cols - 1)) / cols;
      var ch = Math.min((lanes.h - gap * (rows - 1)) / rows, cw * 0.86);
      var totalH = ch * rows + gap * (rows - 1);
      var y0 = lanes.y + (lanes.h - totalH) / 2;
      for (var i = 0; i < n; i++) {
        var r = Math.floor(i / cols), c = i % cols;
        var rowN = Math.min(cols, n - r * cols);
        var rowW = cw * rowN + gap * (rowN - 1);
        var x0 = lanes.x + (lanes.w - rowW) / 2;
        out.push({ x: x0 + c * (cw + gap), y: y0 + r * (ch + gap), w: cw, h: ch });
      }
      return out;
    }
    var cw2 = Math.min((lanes.w - gap * (n - 1)) / n, 200, lanes.h / 0.66);
    var ch2 = Math.min(lanes.h, cw2 * 0.70, 136);
    var totW = cw2 * n + gap * (n - 1);
    var x1 = lanes.x + (lanes.w - totW) / 2;
    var y1 = lanes.y + (lanes.h - ch2) / 2;
    for (var j = 0; j < n; j++) out.push({ x: x1 + j * (cw2 + gap), y: y1, w: cw2, h: ch2 });
    return out;
  }

  /* ==========================================================================
     게이트
     ========================================================================== */
  var SIGN_PAD = 26;
  function drawSign(ctx, r, text, o) {
    o = o || {};
    var t = o.t || 0;
    var bad = !!o.bad, good = !!o.good;
    /* 게이트 판(그림자·판·식·꼬리표)은 식과 상태가 그대로면 캐시를 그린다 — 펄스 테두리만 살아 있음 */
    var layer = cacheGet('sign|' + Math.round(r.w) + 'x' + Math.round(r.h) + '|' + text + '|' + (bad ? 1 : 0) + (good ? 1 : 0) + '|' + (o.tag || ''), r.w + SIGN_PAD * 2, r.h + SIGN_PAD * 2, function (x) {
      paintSign(x, { x: SIGN_PAD, y: SIGN_PAD, w: r.w, h: r.h }, text, { bad: bad, good: good, tag: o.tag });
    });
    ctx.drawImage(layer, r.x - SIGN_PAD, r.y - SIGN_PAD, r.w + SIGN_PAD * 2, r.h + SIGN_PAD * 2);
    if (o.pulse) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 6);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, Math.min(18, r.h * 0.34));
      ctx.stroke();
      ctx.restore();
    }
  }
  function paintSign(ctx, r, text, o) {
    o = o || {};
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.18)', 14, 5);
    ctx.fillStyle = o.bad ? 'rgba(255,242,245,.99)' : 'rgba(255,255,255,.99)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.32));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = o.bad ? 'rgba(226,87,111,.8)' : o.good ? 'rgba(47,191,106,.85)' : 'rgba(255,197,61,.85)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    /* 매다는 고리 */
    ctx.save();
    ctx.strokeStyle = 'rgba(160,180,200,.5)';
    ctx.lineWidth = 1.3;
    var cxx = r.x + r.w / 2;
    ctx.beginPath();
    ctx.moveTo(cxx - r.w * 0.22, r.y);
    ctx.lineTo(cxx - r.w * 0.20, r.y - 6);
    ctx.moveTo(cxx + r.w * 0.22, r.y);
    ctx.lineTo(cxx + r.w * 0.20, r.y - 6);
    ctx.stroke();
    ctx.restore();

    var size = Math.min(r.h * 0.60, r.w * 0.17, 42);
    var maxW = r.w - 22;
    var oneW = mathWidth(ctx, text, size, 900);
    var words = text.split(' ');
    var canWrap = text.indexOf('=') < 0 && words.length > 2 && r.h > size * 1.5;
    if (oneW > maxW && canWrap) {
      /* 산문형 문장만 두 줄로 — 단어 경계에서 나눈다 */
      var best = null;
      for (var wi = 1; wi < words.length; wi++) {
        var l1 = words.slice(0, wi).join(' '), l2 = words.slice(wi).join(' ');
        var w1 = mathWidth(ctx, l1, size * 0.78, 900), w2 = mathWidth(ctx, l2, size * 0.78, 900);
        var m = Math.max(w1, w2);
        if (!best || m < best.m) best = { m: m, l1: l1, l2: l2 };
      }
      if (best && best.m <= maxW) {
        var s2 = size * 0.78;
        drawMath(ctx, best.l1, r.x + r.w / 2, r.y + r.h * 0.34, s2, { maxW: maxW, color: o.bad ? '#a3344a' : INK });
        drawMath(ctx, best.l2, r.x + r.w / 2, r.y + r.h * 0.69, s2, { maxW: maxW, color: o.bad ? '#a3344a' : INK });
      } else {
        drawMath(ctx, text, r.x + r.w / 2, r.y + r.h * 0.53, size, { maxW: maxW, color: o.bad ? '#a3344a' : INK });
      }
    } else {
      drawMath(ctx, text, r.x + r.w / 2, r.y + r.h * 0.53, size, { maxW: maxW, color: o.bad ? '#a3344a' : INK });
    }
    mtxctx(ctx, o.tag || 'GATE', r.x + r.w - 9, r.y + 9, Math.max(6.5, r.h * 0.11), '#c8d4e2', 800, 'right');
  }
  function mtxctx(ctx, s, x, y, size, color, weight, align) { mtx(ctx, s, x, y, size, color, weight, align); }

  /* 판별 신호등 — 초록 2 · 노랑 1 · 빨강 0 */
  /* 램프 불빛 글로우 — 원형 그라데이션 스프라이트를 색마다 한 번만 만들어 drawImage */
  var GLOW = {};
  function glowSprite(col) {
    if (GLOW[col]) return GLOW[col];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d');
    var g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, col + '99');
    g.addColorStop(1, col + '00');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    GLOW[col] = cv;
    return cv;
  }
  function drawSignal(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var lit = o.lit;              /* 'green' | 'amber' | 'red' | null */
    var pending = !!o.pending;    /* 아직 고르지 않음 */
    var plate = cacheGet('sig|' + Math.round(r.w) + 'x' + Math.round(r.h), r.w + 20, r.h + 20, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.16)', 8, 3);
      x.fillStyle = 'rgba(255,255,255,.96)';
      rr(x, 10, 10, r.w, r.h, r.h * 0.34);
      x.fill();
      noShadow(x);
      x.strokeStyle = 'rgba(224,163,0,.55)';
      x.lineWidth = 1.6; x.stroke();
      x.restore();
    });
    ctx.save();
    ctx.drawImage(plate, r.x - 10, r.y - 10, r.w + 20, r.h + 20);

    var lamps = [['green', GREEN], ['amber', AMBER], ['red', RED]];
    var pad = r.h * 0.18;
    var lr = (r.h - pad * 2) / 2;
    var gap = (r.w - pad * 2 - lr * 6) / 4;
    for (var i = 0; i < 3; i++) {
      var cx = r.x + pad + lr + i * (lr * 2 + gap);
      var cy = r.y + r.h / 2;
      var on = lit === lamps[i][0];
      if (on) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 4);
        ctx.drawImage(glowSprite(lamps[i][1]), cx - lr * 2.4, cy - lr * 2.4, lr * 4.8, lr * 4.8);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.fillStyle = on ? lamps[i][1] : 'rgba(214,226,238,.85)';
      ctx.arc(cx, cy, lr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, lr, 0, Math.PI * 2); ctx.stroke();
    }
    if (pending) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 5);
      ctx.strokeStyle = 'rgba(224,163,0,.9)';
      ctx.lineWidth = 2.4;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, r.h * 0.36);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function doorState(o, i) {
    var arr = o.open || [];
    return arr[i] || 0;
  }

  function drawGateArch(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    if (!ctx.__cid) ctx.__cid = ++CTX_N;
    CG_PREFIX = 'c' + ctx.__cid + '|';
    var doors = o.doors === undefined ? 2 : o.doors;
    var cx = r.x + r.w / 2;
    var baseY = r.y + r.h;
    var postW = Math.max(7, r.w * 0.055);
    var span = Math.min(r.w * 0.94, r.h * 1.5);
    var leftX = cx - span / 2, rightX = cx + span / 2;
    var topY = r.y + r.h * 0.12;

    ctx.save();
    /* 바닥 그림자 */
    ctx.fillStyle = 'rgba(34,49,74,.10)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, span * 0.52, Math.max(5, r.h * 0.045), 0, 0, Math.PI * 2);
    ctx.fill();

    /* 문 안쪽 빛 */
    var lit = doors > 0;
    var archKey = [Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h), doors].join(',');
    var beam = cg('beam|' + archKey + '|' + (o.sealed ? 1 : 0) + '|' + (lit ? 1 : 0), function () {
      var g = ctx.createLinearGradient(0, topY, 0, baseY);
      if (o.sealed) {
        g.addColorStop(0, 'rgba(200,214,228,.55)');
        g.addColorStop(1, 'rgba(180,196,214,.20)');
      } else {
        g.addColorStop(0, 'rgba(255,236,168,' + (lit ? 0.75 : 0.25) + ')');
        g.addColorStop(1, 'rgba(255,246,205,' + (lit ? 0.55 : 0.12) + ')');
      }
      return g;
    });
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(leftX + postW * 0.4, baseY);
    ctx.lineTo(rightX - postW * 0.4, baseY);
    ctx.lineTo(rightX - postW * 0.4, topY + r.h * 0.12);
    ctx.quadraticCurveTo(cx, topY - r.h * 0.06, leftX + postW * 0.4, topY + r.h * 0.12);
    ctx.closePath();
    ctx.fill();

    /* 문짝 — 문 수만큼 나눠 그리고, 열린 문은 위로 접힌다 */
    if (doors > 0) {
      var innerW = span - postW * 1.6;
      var dw = innerW / doors;
      var dyTop = topY + r.h * 0.13;
      var dyH = baseY - dyTop - 4;
      /* 문틀 */
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.50)';
      rr(ctx, cx - innerW / 2 - 2, dyTop - 2, innerW + 4, dyH + 4, 8);
      ctx.fill();
      ctx.restore();
      for (var i = 0; i < doors; i++) {
        var p = clamp(doorState(o, i), 0, 1);
        var dx = cx - innerW / 2 + i * dw;
        ctx.save();
        if (p > 0.02) {
          var hh = dyH * (1 - p);
          /* 남은 문짝은 위로 접혀 올라간다 */
          if (hh > 2) {
            ctx.globalAlpha = 1 - p * 0.5;
            ctx.fillStyle = 'rgba(255,255,255,.94)';
            rr(ctx, dx + 2, dyTop, dw - 4, hh, 5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(224,163,0,' + (0.7 - p * 0.4) + ')';
            ctx.lineWidth = 1.5; ctx.stroke();
          }
          /* 열린 만큼 금빛 세로 광선 — 위쪽 알파만 살아 숨쉬게 색을 입힌다 */
          ctx.globalAlpha = 1;
          var openTop = dyTop + hh;
          var gg = cg('gg|' + Math.round(dx) + '|' + Math.round(openTop) + '|' + Math.round(baseY), function () {
            var g = ctx.createLinearGradient(0, openTop, 0, baseY);
            g.addColorStop(0, 'rgba(255,214,90,.20)');
            g.addColorStop(1, 'rgba(255,214,90,.85)');
            return g;
          });
          ctx.fillStyle = gg;
          rr(ctx, dx + 3, openTop, dw - 6, Math.max(0, baseY - openTop), 4);
          ctx.fill();
          /* 문턱 금빛 */
          ctx.fillStyle = 'rgba(255,197,61,.95)';
          ctx.fillRect(dx + 3, baseY - 3, dw - 6, 3);
        } else {
          var g2 = cg('door|' + Math.round(dx) + '|' + Math.round(dyTop) + '|' + Math.round(baseY), function () {
            var g = ctx.createLinearGradient(dx, dyTop, dx, baseY);
            g.addColorStop(0, 'rgba(255,255,255,.96)');
            g.addColorStop(1, 'rgba(255,249,230,.96)');
            return g;
          });
          ctx.fillStyle = g2;
          rr(ctx, dx + 2, dyTop, dw - 4, dyH, 5);
          ctx.fill();
          ctx.strokeStyle = o.state === 'bad' ? 'rgba(226,87,111,.8)' : 'rgba(224,163,0,.6)';
          ctx.lineWidth = 1.6; ctx.stroke();
          /* 사선 무늬 — 아래쪽만 흐리게 */
          ctx.save();
          rr(ctx, dx + 2, dyTop, dw - 4, dyH, 5); ctx.clip();
          ctx.strokeStyle = 'rgba(224,163,0,.13)';
          ctx.lineWidth = 1.2;
          for (var k = -dyH; k < dw + dyH; k += 13) {
            ctx.beginPath();
            ctx.moveTo(dx + k, baseY);
            ctx.lineTo(dx + k + dyH, dyTop);
            ctx.stroke();
          }
          ctx.restore();
          /* 문 잠금 표시 + 번호 */
          var lockR = Math.max(3.5, Math.min(dw, dyH) * 0.055);
          var lx = dx + dw / 2, ly = dyTop + dyH * 0.52;
          ctx.save();
          ctx.strokeStyle = 'rgba(196,141,0,.75)';
          ctx.fillStyle = 'rgba(196,141,0,.55)';
          ctx.lineWidth = Math.max(1.4, lockR * 0.34);
          ctx.beginPath();
          ctx.arc(lx, ly - lockR * 0.55, lockR * 0.62, Math.PI, 0);
          ctx.stroke();
          rr(ctx, lx - lockR * 0.95, ly - lockR * 0.30, lockR * 1.9, lockR * 1.5, lockR * 0.35);
          ctx.fill();
          ctx.restore();
          if (doors > 1) {
            txt(ctx, String(i + 1), dx + dw / 2, dyTop + dyH * 0.76, Math.max(8, Math.min(dw, dyH) * 0.12), 'rgba(196,141,0,.55)', 900, 'center');
          }
        }
        ctx.restore();
      }
    }

    /* 봉인 — D<0 이면 문이 벽이 되고 안개가 흐른다 */
    if (o.sealed) {
      var innerW2 = span - postW * 1.2;
      ctx.save();
      ctx.fillStyle = 'rgba(226,235,244,.92)';
      rr(ctx, cx - innerW2 / 2, topY + r.h * 0.10, innerW2, baseY - topY - r.h * 0.10, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(170,188,208,.9)';
      ctx.lineWidth = 2; ctx.stroke();
      drawMath(ctx, '실수 해 없음', cx, topY + r.h * 0.30, Math.min(r.h * 0.075, r.w * 0.05, 17), { maxW: innerW2 - 10, color: '#5a6d88' });
      /* 안개 */
      for (var fgi = 0; fgi < 3; fgi++) {
        var fy = baseY - r.h * (0.10 + fgi * 0.07);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + (0.34 - fgi * 0.08) + ')';
        ctx.ellipse(cx + Math.sin(t * 0.8 + fgi) * span * 0.10, fy, span * 0.46, r.h * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* 기둥 */
    ctx.lineCap = 'round';
    var pg = cg('post|' + archKey, function () {
      var g = ctx.createLinearGradient(0, topY, 0, baseY);
      g.addColorStop(0, 'rgba(255,197,61,.98)');
      g.addColorStop(1, 'rgba(224,163,0,.55)');
      return g;
    });
    ctx.strokeStyle = pg;
    ctx.lineWidth = postW;
    ctx.beginPath();
    ctx.moveTo(leftX, baseY); ctx.lineTo(leftX, topY + r.h * 0.10);
    ctx.moveTo(rightX, baseY); ctx.lineTo(rightX, topY + r.h * 0.10);
    ctx.stroke();
    /* 아치 머리 */
    ctx.strokeStyle = 'rgba(255,197,61,.95)';
    ctx.lineWidth = postW * 0.92;
    ctx.beginPath();
    ctx.moveTo(leftX, topY + r.h * 0.10);
    ctx.quadraticCurveTo(cx, topY - r.h * 0.08, rightX, topY + r.h * 0.10);
    ctx.stroke();
    /* 기둥 발 */
    ctx.fillStyle = 'rgba(224,163,0,.75)';
    rr(ctx, leftX - postW * 0.7, baseY - postW * 0.55, postW * 1.4, postW * 0.55, 3);
    ctx.fill();
    rr(ctx, rightX - postW * 0.7, baseY - postW * 0.55, postW * 1.4, postW * 0.55, 3);
    ctx.fill();
    ctx.restore();
  }

  /* ==========================================================================
     러너 · 러너 카드
     ========================================================================== */
  function drawRunnerImg(ctx, x, y, h, o) {
    o = o || {};
    var im = IMG.runner;
    ctx.save();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    if (o.glow) {
      var g = ctx.createRadialGradient(x, y - h * 0.45, 2, x, y - h * 0.45, h * 0.8);
      g.addColorStop(0, 'rgba(255,226,140,.35)');
      g.addColorStop(1, 'rgba(255,226,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - h * 0.45, h * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      ctx.translate(x, y);
      ctx.scale(o.flip ? -1 : 1, 1);
      var bob = Math.sin((o.t || 0) * 6.5) * h * 0.02;
      if (o.tilt) ctx.rotate(o.tilt);
      ctx.drawImage(im, -w / 2, -h + bob, w, h);
    } else {
      ctx.fillStyle = '#fff3d6';
      ctx.strokeStyle = '#e6cc95';
      ctx.lineWidth = 2;
      rr(ctx, x - h * 0.22, y - h, h * 0.44, h, h * 0.18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = TEAL;
      ctx.beginPath(); ctx.arc(x, y - h * 0.66, h * 0.10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBossImg(ctx, x, y, h, o) {
    o = o || {};
    var im = IMG.boss;
    ctx.save();
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    } else {
      ctx.fillStyle = '#f3e6c8';
      rr(ctx, x - h * 0.3, y - h, h * 0.6, h, h * 0.2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* 값을 든 러너 카드 — state: idle | pass | bounce | partial | ghost */
  var CARD_PAD = 24;
  /* 카드 바탕(밑 그림자·그라데이션·테두리·윗 띠)은 크기·상태별로 캐시하고, 값·키 배지·스프라이트만 살아서 그린다 */
  function paintCardPlate(x, w, h, state) {
    var ox = CARD_PAD, oy = CARD_PAD;
    x.save();
    /* 그림자 */
    x.fillStyle = 'rgba(34,49,74,.10)';
    x.beginPath();
    x.ellipse(ox + w / 2, oy + h + 3, w * 0.34, h * 0.055, 0, 0, Math.PI * 2);
    x.fill();

    var bd = 'rgba(210,224,238,.95)';
    var fillA = '#ffffff', fillB = '#fbfdff';
    if (state === 'pass') { bd = 'rgba(47,191,106,.85)'; fillA = '#f4fffa'; fillB = '#e8fbf1'; }
    else if (state === 'bounce') { bd = 'rgba(226,87,111,.85)'; fillA = '#fff7f9'; fillB = '#ffeef2'; }
    else if (state === 'partial') { bd = 'rgba(240,165,0,.9)'; fillA = '#fffdf3'; fillB = '#fff5dc'; }
    else if (state === 'ghost') { bd = 'rgba(140,160,190,.9)'; fillA = 'rgba(240,246,252,.75)'; fillB = 'rgba(228,238,248,.75)'; }

    shadow(x, state === 'pass' ? 'rgba(47,191,106,.25)' : (state === 'bounce' ? 'rgba(226,87,111,.22)' : 'rgba(31,71,110,.14)'), 12, 4);
    var g = x.createLinearGradient(ox, oy, ox, oy + h);
    g.addColorStop(0, fillA); g.addColorStop(1, fillB);
    x.fillStyle = g;
    rr(x, ox, oy, w, h, Math.min(16, h * 0.26));
    x.fill();
    noShadow(x);
    if (state === 'ghost') x.setLineDash([5, 4]);
    x.strokeStyle = bd;
    x.lineWidth = 2;
    rr(x, ox, oy, w, h, Math.min(16, h * 0.26));
    x.stroke();
    x.setLineDash([]);

    /* 위쪽 골드 띠 — 문을 여는 카드임을 알린다 */
    x.save();
    rr(x, ox, oy, w, h, Math.min(16, h * 0.26));
    x.clip();
    x.fillStyle = state === 'pass' ? 'rgba(47,191,106,.9)' : state === 'bounce' ? 'rgba(226,87,111,.9)'
      : state === 'partial' ? 'rgba(240,165,0,.9)' : 'rgba(255,197,61,.85)';
    x.fillRect(ox, oy, w, Math.max(3, h * 0.045));
    x.restore();
    x.restore();
  }
  function drawRunnerCard(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var state = o.state || 'idle';
    var press = clamp(o.press || 0, 0, 1);

    ctx.save();
    if (state === 'ghost') ctx.globalAlpha = 0.55;

    var lift = (state === 'idle' ? Math.sin(t * 2.4 + (o.seed || 0)) * 1.6 : 0) - press * 3;
    var x = r.x, y = r.y + lift, w = r.w, h = r.h;

    /* 러너 스프라이트 — 카드 위에 올라선 러너 */
    if (o.sprite && state !== 'ghost' && state !== 'bounce') {
      ctx.save();
      ctx.globalAlpha = 0.98;
      var sh = Math.min(h * 0.34, w * 0.42);
      drawRunnerImg(ctx, x + w * 0.76, y + 1, sh, { t: t, tilt: 0.04 });
      ctx.restore();
    }

    /* 카드 바탕 */
    var plate = cacheGet('card|' + Math.round(w) + 'x' + Math.round(h) + '|' + state, w + CARD_PAD * 2, h + CARD_PAD * 2, function (px) {
      paintCardPlate(px, w, h, state);
    });
    ctx.drawImage(plate, x - CARD_PAD, y - CARD_PAD, w + CARD_PAD * 2, h + CARD_PAD * 2);

    /* 값 */
    var vh = h * 0.46;
    var padTop = h * 0.10;
    var vcx = x + w / 2 - (o.sprite ? w * 0.10 : 0);
    drawMath(ctx, o.v || '', vcx, y + padTop + vh * 0.62, Math.min(h * 0.40, w * 0.26, 40),
      { maxW: w - (o.sprite ? w * 0.34 : 14), color: state === 'bounce' ? '#a3344a' : (state === 'pass' ? '#1f7a45' : INK) });

    if (state === 'ghost') {
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawRunnerImg(ctx, x + w - h * 0.30, y + h * 0.72, h * 0.5, { t: t, alpha: 0.6 });
      ctx.restore();
    }

    /* 키 배지 */
    if (o.key) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.3;
      rr(ctx, x + 6, y + h - 20, 18, 15, 5);
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.key, x + 15, y + h - 12, 9.5, DIM, 800, 'center');
      ctx.restore();
    }
    /* 상태 표식 */
    if (state === 'pass' || state === 'bounce' || state === 'partial') {
      var mark = state === 'pass' ? '✓' : (state === 'partial' ? '!' : '✕');
      mtx(ctx, mark, x + w - 10, y + h - 12, Math.max(10, h * 0.16), state === 'pass' ? '#2e9e5b' : (state === 'partial' ? '#c48d00' : '#c23a55'), 900, 'right');
    }
    ctx.restore();
  }

  /* ==========================================================================
     근의 공식 레버 · 확정 버튼 · 공식 띠
     ========================================================================== */
  var LEV_PAD = 24;
  function drawLever(ctx, r, o) {
    o = o || {};
    var t = o.t || 0;
    var k = clamp(o.pull || 0, 0, 1);
    var open = k > 0.6;
    /* 레버 판(그림자·판·홈·문구)은 캐시, 손잡이와 펄스 테두리만 살아 움직인다 */
    var plate = cacheGet('lev|' + Math.round(r.w) + 'x' + Math.round(r.h) + '|' + (open ? 1 : 0) + '|' + (o.sub || ''), r.w + LEV_PAD * 2, r.h + LEV_PAD * 2, function (x) {
      var ox = LEV_PAD, oy = LEV_PAD;
      var pr = { x: ox, y: oy, w: r.w, h: r.h };
      x.save();
      shadow(x, 'rgba(31,71,110,.16)', 14, 5);
      x.fillStyle = 'rgba(255,255,255,.96)';
      rr(x, pr.x, pr.y, pr.w, pr.h, Math.min(18, pr.h * 0.24));
      x.fill();
      noShadow(x);
      x.strokeStyle = open ? 'rgba(47,191,106,.85)' : 'rgba(255,197,61,.8)';
      x.lineWidth = 2; x.stroke();
      var sY = pr.y + pr.h * 0.62;
      x.strokeStyle = 'rgba(210,224,238,.95)';
      x.lineWidth = Math.max(5, pr.h * 0.07);
      x.lineCap = 'round';
      x.beginPath(); x.moveTo(pr.x + pr.w * 0.16, sY); x.lineTo(pr.x + pr.w * 0.84, sY); x.stroke();
      mtx(x, '근의 공식 레버', pr.x + pr.w / 2, pr.y + pr.h * 0.20, Math.min(pr.h * 0.17, pr.w * 0.085, 15), INK, 900, 'center');
      if (o.sub) mtx(x, o.sub, pr.x + pr.w / 2, pr.y + pr.h * 0.40, Math.min(pr.h * 0.12, pr.w * 0.058, 11.5), SOFT, 800, 'center');
      mtx(x, open ? '차선 열림 — 공식이 도로에 그려졌어요' : '당겨서 근의 공식 차선 열기', pr.x + pr.w / 2, pr.y + pr.h * 0.86,
        Math.min(pr.h * 0.13, pr.w * 0.065, 12), open ? '#2e9e5b' : SOFT, 800, 'center');
      /* 키 배지 */
      x.fillStyle = 'rgba(255,255,255,.96)';
      x.strokeStyle = 'rgba(210,224,238,.95)';
      x.lineWidth = 1.3;
      rr(x, pr.x + 8, pr.y + 8, 18, 15, 5);
      x.fill(); x.stroke();
      mtx(x, 'F', pr.x + 17, pr.y + 16, 9.5, DIM, 800, 'center');
      x.restore();
    });
    ctx.save();
    ctx.drawImage(plate, r.x - LEV_PAD, r.y - LEV_PAD, r.w + LEV_PAD * 2, r.h + LEV_PAD * 2);

    var slotY = r.y + r.h * 0.62;
    var x0 = r.x + r.w * 0.16, x1 = r.x + r.w * 0.84;
    /* 손잡이 */
    var hx = lerp(x0, x1, k);
    var hy = slotY;
    ctx.save();
    ctx.shadowColor = 'rgba(196,141,0,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = open ? '#4ecb71' : GOLD;
    ctx.beginPath(); ctx.arc(hx, hy, Math.max(9, r.h * 0.13), 0, Math.PI * 2); ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, Math.max(9, r.h * 0.13), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    if (k <= 0.6) {
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.35 * Math.sin(t * 4);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.4;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, Math.min(20, r.h * 0.26));
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawConfirm(ctx, r, o) {
    o = o || {};
    var ready = !!o.ready;
    var t = o.t || 0;
    var press = o.press ? 2 : 0;
    ctx.save();
    if (ready) {
      shadow(ctx, 'rgba(47,191,106,.30)', 14, 5);
      var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      g.addColorStop(0, '#7ff0b0'); g.addColorStop(1, '#2fbf6a');
      ctx.fillStyle = g;
    } else {
      shadow(ctx, 'rgba(31,71,110,.10)', 8, 3);
      var g2 = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#f1f7fd');
      ctx.fillStyle = g2;
    }
    rr(ctx, r.x, r.y + press, r.w, r.h, Math.min(16, r.h * 0.34));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = ready ? 'rgba(24,140,80,.6)' : 'rgba(210,224,238,.95)';
    ctx.lineWidth = 1.8; ctx.stroke();
    if (ready) {
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.14 * Math.sin(t * 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, Math.min(13, r.h * 0.28));
      ctx.stroke();
      ctx.restore();
    }
    var fs = Math.min(r.h * 0.36, r.w * 0.075, 21);
    var label = ready ? '게이트 확정  ▶' : '문을 모두 열고 확정';
    txt(ctx, label, r.x + r.w / 2, r.y + r.h * 0.52 + press, fs, ready ? '#0b3d24' : '#93a6bd', 900, 'center');
    /* Enter 배지 */
    ctx.fillStyle = ready ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.9)';
    ctx.strokeStyle = ready ? 'rgba(24,140,80,.4)' : 'rgba(210,224,238,.95)';
    ctx.lineWidth = 1.2;
    var bw = Math.max(30, fs * 2.6);
    rr(ctx, r.x + r.w - bw - 8, r.y + r.h / 2 - 9 + press, bw, 18, 6);
    ctx.fill(); ctx.stroke();
    mtx(ctx, 'Enter', r.x + r.w - bw / 2 - 8, r.y + r.h / 2 + 1 + press, 9.5, ready ? '#0b3d24' : DIM, 800, 'center');
    ctx.restore();
  }

  /* 근의 공식 띠 — 레버를 당기면 도로 위에 그려진다 */
  function drawFormula(ctx, r, o) {
    o = o || {};
    var k = clamp(o.k || 0, 0, 1);
    if (k <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(255,253,240,.95)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.3));
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,197,61,.85)';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.3)); ctx.clip();
    ctx.fillStyle = 'rgba(255,197,61,.16)';
    ctx.fillRect(r.x, r.y, r.w * k, r.h);
    ctx.restore();
    mtx(ctx, '근의 공식', r.x + 8, r.y + r.h * 0.24, Math.max(7, r.h * 0.17), '#a97500', 800);
    if (o.formula) {
      drawMath(ctx, o.formula, r.x + r.w * (r.w > 200 ? 0.60 : 0.52), r.y + r.h * 0.58,
        Math.min(r.h * 0.50, r.w * (r.w > 200 ? 0.10 : 0.09), 22), { maxW: r.w * 0.86, color: INK });
    }
    ctx.restore();
  }

  /* ==========================================================================
     보스 · 버튼 · 타이틀
     ========================================================================== */
  function drawBossStrip(ctx, r, boss, t) {
    var plate = cacheGet('boss|' + Math.round(r.w) + 'x' + Math.round(r.h), r.w + 20, r.h + 20, function (x) {
      x.save();
      shadow(x, 'rgba(31,71,110,.14)', 12, 4);
      x.fillStyle = 'rgba(255,255,255,.95)';
      rr(x, 10, 10, r.w, r.h, Math.min(14, r.h * 0.4));
      x.fill();
      noShadow(x);
      x.strokeStyle = 'rgba(226,87,111,.55)';
      x.lineWidth = 1.4; x.stroke();
      x.restore();
    });
    ctx.save();
    ctx.drawImage(plate, r.x - 10, r.y - 10, r.w + 20, r.h + 20);

    var imgH = r.h * 0.92;
    var bob = Math.sin(t * 2.2) * r.h * 0.03;
    drawBossImg(ctx, r.x + imgH * 0.5, r.y + r.h * 0.97 + bob, imgH, {});
    txt(ctx, '판별 문지기', r.x + imgH * 1.06, r.y + r.h * 0.42, Math.max(9, r.h * 0.26), INK, 900);
    txt(ctx, '남은 게이트', r.x + imgH * 1.06, r.y + r.h * 0.80, Math.max(8, r.h * 0.19), DIM, 800);

    var segW = Math.min(18, (r.w * 0.26) / Math.max(1, boss.max));
    var bx = r.x + r.w - 10 - segW * boss.max;
    for (var i = 0; i < boss.max; i++) {
      ctx.fillStyle = i < boss.hp ? 'rgba(226,87,111,.9)' : 'rgba(210,224,238,.9)';
      rr(ctx, bx + i * segW, r.y + r.h * 0.20, segW * 0.78, r.h * 0.26, 3);
      ctx.fill();
    }
    txt(ctx, '도로 ' + boss.line + '/' + boss.maxLine, r.x + r.w - 10, r.y + r.h * 0.86, Math.max(8, r.h * 0.20), DIM, 800, 'right');
    ctx.restore();
  }

  function drawBtn(ctx, r, label, icon, o) {
    o = o || {};
    var press = o.pressed ? 2 : 0;
    ctx.save();
    shadow(ctx, o.shadow || 'rgba(196,141,0,.22)', 10, o.pressed ? 1 : 4);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (o.kind === 'plain') { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f4f8ff'); }
    else { g.addColorStop(0, '#ffe681'); g.addColorStop(1, '#ffc53d'); }
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y + press, r.w, r.h, Math.min(16, r.h * 0.4));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = o.kind === 'plain' ? 'rgba(210,224,238,.95)' : 'rgba(196,141,0,.55)';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    var fs = Math.min(r.h * 0.42, r.w * 0.12, 22);
    txt(ctx, icon ? icon + '  ' + label : label, r.x + r.w / 2, r.y + r.h * 0.58 + press, fs, o.kind === 'plain' ? INK : '#5a3a00', 900, 'center');
  }

  /* 타이틀 미리보기 — 게이트 하나와 러너 셋 */
  function drawTitle(ctx, w, h, t) {
    drawBackdrop(ctx, w, h, h > w * 1.05, t);
    ctx.save();
    rr(ctx, 0, 0, w, h, 26); ctx.clip();

    var field = { x: w * 0.04, y: h * 0.06, w: w * 0.92, h: h * 0.86 };
    drawRoad(ctx, field, t);

    var sign = { x: w * 0.12, y: h * 0.10, w: w * 0.76, h: Math.min(h * 0.15, 52) };
    drawSign(ctx, sign, 'x² − 5x + 6 = 0', { doors: 2, tag: 'GATE ②', t: t });
    var gate = { x: w * 0.10, y: sign.y + sign.h + 2, w: w * 0.80, h: h * 0.36 };
    var arch = gateRect(gate);
    drawGateArch(ctx, arch, { doors: 2, open: [0, 0], t: t });
    var sw = Math.min(arch.w * 0.44, 74), sh = Math.min(arch.h * 0.22, 24);
    drawSignal(ctx, { x: arch.x + arch.w / 2 - sw / 2, y: arch.y - sh * 0.42, w: sw, h: sh }, { lit: 'green', t: t });

    var n = 3, cw = Math.min(w * 0.27, 92), chh = Math.min(cw * 0.86, h * 0.19);
    var gap = w * 0.03;
    var total = cw * n + gap * (n - 1);
    var x0 = (w - total) / 2, y0 = h * 0.64;
    var vals = ['2', '3', '−2'];
    for (var i = 0; i < n; i++) {
      drawRunnerCard(ctx, { x: x0 + i * (cw + gap), y: y0 + Math.sin(t * 2 + i) * 3, w: cw, h: chh }, {
        v: vals[i], t: t, seed: i, sprite: i === 1, state: i === 2 ? 'bounce' : 'idle'
      });
    }
    drawBossImg(ctx, w * 0.90, h * 1.01, h * 0.19, { alpha: 0.95 });
    ctx.restore();
    /* 테두리 */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 4;
    rr(ctx, 2, 2, w - 4, h - 4, 24); ctx.stroke();
    ctx.restore();
  }

  global.ArtQ = {
    load: load, clamp: clamp, lerp: lerp, rr: rr, txt: txt, mtx: mtx, measure: measure,
    shadow: shadow, noShadow: noShadow, setDpr: setDpr,
    drawMath: drawMath, mathWidth: mathWidth,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, drawRoad: drawRoad, deckHeader: deckHeader,
    layout: layout, cardRects: cardRects,
    drawSign: drawSign, drawSignal: drawSignal, drawGateArch: drawGateArch,
    gateRect: gateRect, doorCenters: doorCenters,
    drawRunnerCard: drawRunnerCard, drawRunnerImg: drawRunnerImg, drawBossImg: drawBossImg,
    drawLever: drawLever, drawConfirm: drawConfirm, drawFormula: drawFormula,
    drawBossStrip: drawBossStrip, drawBtn: drawBtn, drawTitle: drawTitle,
    INK: INK, SOFT: SOFT, DIM: DIM, GOLD: GOLD, GOLD_D: GOLD_D, GREEN: GREEN, AMBER: AMBER, RED: RED
  };
})(window);
