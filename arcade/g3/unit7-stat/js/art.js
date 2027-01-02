/* ==========================================================================
   arcade/g3/unit7-stat/js/art.js — 「통계 관제소 Ⅲ · 상자그림 팩트체크」 그래픽
   · 크림·농금 기상 관측소의 관제 보드 (평균선 · 편차 막대 · 제곱 탑)
   · 상자 작업대 (다섯 수 카드 · 상자그림 · 사분위범위 자)
   · 점 구름 레이더 (산점도 · 상관 판정 도장 · 위조 보고서 적발) · 두 집단 비교
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.StatData;
  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD_D = '#b38600';
  var TEAL = '#2f9fa0', TEAL_D = '#1f7c7d', SKY = '#3f9be0';
  var ROSE = '#e2576f', ROSE_D = '#b23a52';
  var GREEN_D = '#1f9550';

  var IMG = { wide: null, tall: null, loaded: 0, total: 2 };
  var GEO = { chart: null, gauge: null, iqr: null };

  function load(cb) {
    var list = [['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg']];
    IMG.loaded = 0;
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
  function ease(k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function txt(ctx, s, x, y, size, color, weight, align, base) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function mtx(ctx, s, x, y, size, color, weight, align, base) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + MONO;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }
  /* 라벨을 그리면서 박스도 기록한다 (겹침·잘림 검수용) */
  function ltxt(ctx, labels, s, x, y, size, color, weight, align, base) {
    size = Math.max(6, size);
    ctx.font = (weight || 700) + ' ' + size + 'px ' + SANS;
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
    var w = ctx.measureText(s).width;
    if (labels) {
      var h = size * 1.06;
      var left = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
      var top = base === 'middle' ? y - h / 2 : (base === 'top' ? y : (base === 'bottom' ? y - h : y - h * 0.84));
      labels.push({ t: String(s), x: left, y: top, w: w, h: h });
    }
    return w;
  }
  function measure(ctx, s, size, weight, mono) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + (mono ? MONO : SANS);
    return ctx.measureText(s).width;
  }
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(60,70,30,.18)';
    ctx.shadowBlur = blur === undefined ? 12 : blur;
    ctx.shadowOffsetY = offY === undefined ? 4 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

  /* ==========================================================================
     정적 레이어 비트맵 캐시 — shadowBlur·그라데이션이 든 판·카드 배경은 한 번만 그려 오프스크린
     캔버스에 담아 두고, 매 프레임에는 drawImage 로 붙여 넣는다(소프트웨어 래스터 비용 절감).
     · 좌표는 지금 ctx의 사용자 좌표계 기준. 흔들림 같은 ctx 변환은 그대로 탄다.
     · ctx 배율(dpr)이 바뀌면 키가 달라져 그 배율로 다시 그린다.
     ========================================================================== */
  var CACHE = {}, CACHE_KEYS = [], CACHE_MAX = 72;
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
  function cover(ctx, img, w, h) {
    if (!img || !img.width || !img.complete) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }
  function wrapLines(ctx, s, maxW, size, weight) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + SANS;
    var parts = String(s).split(' ');
    var lines = [], cur = '';
    for (var i = 0; i < parts.length; i++) {
      var test = cur ? cur + ' ' + parts[i] : parts[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur); cur = parts[i];
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function pill(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.4; ctx.stroke(); }
  }

  /* -------------------------------------------------------------- backdrop */
  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    var img = tall ? IMG.tall : IMG.wide;
    if (img && img.complete && img.width) {
      blit(ctx, 'bg:' + img.src, 0, 0, w, h, function (g) {
        cover(g, img, w, h);
        var veil = g.createLinearGradient(0, 0, 0, h);
        veil.addColorStop(0, 'rgba(255,252,240,.40)');
        veil.addColorStop(0.42, 'rgba(255,252,240,.18)');
        veil.addColorStop(1, 'rgba(255,248,226,.34)');
        g.fillStyle = veil; g.fillRect(0, 0, w, h);
      });
    } else {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#fff5d6'); g0.addColorStop(0.5, '#fff8e6'); g0.addColorStop(1, '#fdf1c8');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    if (opts.dim) { ctx.fillStyle = 'rgba(40,42,26,.26)'; ctx.fillRect(0, 0, w, h); }

    /* 크림빛 부유 입자 (관측소 먼지) */
    var n = tall ? 12 : 18;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      var ph = (t * 0.28 + i * 0.41) % 1;
      py = (py + Math.sin(t * 0.4 + i) * 8 - ph * 12 + h) % h;
      var a = 0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.1 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,214,110,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.2 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------ board */
  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    blit(ctx, 'board:' + b.w + 'x' + b.h, b.x - 36, b.y - 26, b.w + 72, b.h + 72, function (g) {
      g.save();
      shadow(g, 'rgba(90,70,10,.16)', 22, 10);
      var gr = g.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      gr.addColorStop(0, 'rgba(255,255,252,.93)');
      gr.addColorStop(0.55, 'rgba(255,254,248,.86)');
      gr.addColorStop(1, 'rgba(255,251,238,.88)');
      g.fillStyle = gr;
      rr(g, b.x, b.y, b.w, b.h, Math.min(24, b.w * 0.042));
      g.fill();
      noShadow(g);
      g.strokeStyle = 'rgba(255,255,255,.95)';
      g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = 'rgba(236,222,188,.8)';
      g.lineWidth = 1; g.stroke();
      g.restore();
    });
  }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(8, Math.min(11, b.w * 0.021));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.0, fs, '#b7a67c', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.0, fs, '#c4b48a', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind, opt) {
    opt = opt || {};
    var pad = clamp(b.w * 0.030, 7, 16);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 11;
    inner.y += headH; inner.h -= headH;
    /* 피드백 카드 자리 — 좁은(세로) 화면에서는 카드 글이 두세 줄이라 높이가 커서, 그만큼 넉넉히 비워 둔다 */
    /* R7: 아주 낮은 보스 판(568×320, bb.h 158)에서 피드백 자리 24px이 판 높이의 15%를 먹었다 — 160 미만은 18px로 */
    var feedH = tall ? clamp(b.h * 0.105, 44, 66) : clamp(b.h * 0.062, b.h < 160 ? 18 : 24, 44);
    inner.h -= feedH;
    var gap = clamp(inner.h * 0.018, 4, 9);
    var plates = (kind === 'plates');
    /* R8: 아주 낮은 판(568×320 보스 568×320 등 inner.h<128)에서는 문제 카드 최소 높이를 40→34로 낮춰
       고르기 카드에 세로 공간을 돌려준다 */
    var tinyP = plates && inner.h < 128;
    var pH = clamp(inner.h * (plates ? 0.135 : 0.12), plates ? (tinyP ? 34 : 40) : 34, plates ? 62 : 58);
    var problem = { x: inner.x, y: inner.y, w: inner.w, h: pH };
    var rest = { x: inner.x, y: inner.y + pH + gap, w: inner.w, h: inner.h - pH - gap };
    var out = { inner: inner, problem: problem, rest: rest, kind: kind, gap: gap };
    /* 보통은 넓은 캔버스(rest.w > 520)에서만 차트·콘솔을 좌우로 놓는다. 세로가 아주 낮은
       가로 화면(740×420·844×390 등, rest.h < 150)에서는 위아래로 쌓으면 차트가 40~70px로
       찌그러지므로 가로 비율이 크면 좌우 배치로 바꾼다 */
    var wide = (rest.w > 520 && rest.w / rest.h > 1.12) || (rest.h < 150 && rest.w / Math.max(1, rest.h) > 1.8);
    out.wide = wide;

    if (kind === 'chart') {
      if (wide) {
        var conW = clamp(rest.w * 0.30, rest.h < 150 ? 150 : 220, 330);
        out.chart = { x: rest.x, y: rest.y, w: rest.w - conW - gap, h: rest.h };
        out.console = { x: rest.x + rest.w - conW, y: rest.y, w: conW, h: rest.h };
      } else {
        var conH = clamp(rest.h * 0.275, 86, 148);
        out.chart = { x: rest.x, y: rest.y, w: rest.w, h: rest.h - conH - gap };
        out.console = { x: rest.x, y: rest.y + rest.h - conH, w: rest.w, h: conH };
      }
      return out;
    }
    if (kind === 'five') {
      /* R6: 낮은 가로(740×420·844×390·667×375·568×320)에서 최소값(트레이 76 + 슬롯 42)이
         rest.h(154·127·115·75)를 넘어 plot이 0 이하로 무너지고 슬롯 줄·자료 점이 문제 카드와
         안내 문장 위로 올라갔다. rest.h가 190 미만이면 트레이·슬롯을 비율로 줄이고 카드는
         6열 한 줄로 깐다. 자리가 모자라면(높이 40 미만) 상자 미리보기를 접는다 */
      var shortF = rest.h < 190;
      var trayH = shortF ? clamp(rest.h * 0.36, 40, 62) : clamp(rest.h * 0.29, 76, 122);
      var slotH = shortF ? clamp(rest.h * 0.26, 32, 40) : clamp(rest.h * 0.16, 42, 60);
      var plotH5 = rest.h - trayH - slotH - gap * 2;
      if (shortF && plotH5 < 40) {
        out.plot = { x: rest.x, y: rest.y, w: rest.w, h: 0 };
        out.slots = { x: rest.x, y: rest.y, w: rest.w, h: slotH };
        out.tray = { x: rest.x, y: rest.y + slotH + gap, w: rest.w, h: Math.max(24, rest.h - slotH - gap) };
        out.fiveWide = true;
        return out;
      }
      out.plot = { x: rest.x, y: rest.y, w: rest.w, h: plotH5 };
      out.slots = { x: rest.x, y: out.plot.y + out.plot.h + gap, w: rest.w, h: slotH };
      out.tray = { x: rest.x, y: out.slots.y + slotH + gap, w: rest.w, h: trayH };
      if (shortF) out.fiveWide = true;
      return out;
    }
    if (kind === 'iqr') {
      out.plot = { x: rest.x, y: rest.y, w: rest.w, h: rest.h };
      return out;
    }
    /* plates: pick / corr / verdict / compare */
    var hasPlot = !!opt.hasPlot;
    /* R6: 낮은 가로(844×390·667×375·568×320)에서 plot 최소 96px이 rest.h(127·115·75)를 먹어
       판정 카드가 17~27px로 눌려 라벨이 잘렸다 — 최소값을 rest.h의 42%로 낮춰 카드 자리를 지킨다 */
    var plotH = hasPlot ? clamp(rest.h * 0.53, Math.min(96, rest.h * 0.42), rest.h * 0.62) : 0;
    var n = Math.max(2, opt.n || 2);
    var cols = opt.cols || ((n <= 3) ? n : Math.ceil(n / 2));
    if (!wide && opt.stack && n === 2) cols = 1;
    var rows = Math.ceil(n / cols);
    var g2 = Math.max(5, gap);
    /* R8: 568×320 보스 고르기 카드가 25px(글자 10px)로 눌리던 것 — 카드에 최소 36px를 보장하고
       그림 판을 그만큼 줄인다(그림은 작은 판 전용 압축 배치가 이미 있다) */
    if (hasPlot && !opt.big && rest.h < 100) {
      var needH = 36 * rows + g2 * (rows - 1);
      if (rest.h - plotH - gap < needH) plotH = Math.max(22, rest.h - gap - needH);
    }
    out.plot = hasPlot ? { x: rest.x, y: rest.y, w: rest.w, h: plotH } : null;
    var pa = { x: rest.x, y: rest.y + (hasPlot ? plotH + gap : 0), w: rest.w, h: rest.h - (hasPlot ? plotH + gap : 0) };
    var cw = (pa.w - g2 * (cols - 1)) / cols;
    var maxH = (pa.h - g2 * (rows - 1)) / rows;
    var chh = Math.min(maxH, clamp(pa.h * (rows === 1 ? 0.82 : 0.47), 46, opt.big ? 280 : 150));
    var blockH = chh * rows + g2 * (rows - 1);
    var top0 = pa.y + Math.max(0, (pa.h - blockH) / 2);
    out.plates = [];
    for (var i = 0; i < n; i++) {
      var cx = i % cols, cy = Math.floor(i / cols);
      out.plates.push({ x: pa.x + cx * (cw + g2), y: top0 + cy * (chh + g2), w: cw, h: chh, idx: i });
    }
    return out;
  }

  /* --------------------------------------------------------- problem card */
  function drawProblemCard(ctx, r, label, opts) {
    opts = opts || {};
    blit(ctx, 'pcard:' + (opts.fill || '') + ':' + (opts.stroke || ''), r.x - 18, r.y - 16, r.w + 36, r.h + 34, function (g) {
      g.save();
      shadow(g, 'rgba(120,90,10,.12)', 12, 4);
      g.fillStyle = opts.fill || 'rgba(255,253,247,.97)';
      rr(g, r.x, r.y, r.w, r.h, Math.min(15, r.h * 0.30));
      g.fill();
      noShadow(g);
      g.strokeStyle = opts.stroke || '#ffe0a8';
      g.lineWidth = 1.6; g.stroke();
      g.restore();
      g.save();
      g.fillStyle = 'rgba(217,154,0,.9)';
      rr(g, r.x + 5, r.y + r.h * 0.20, 3.5, r.h * 0.60, 2);
      g.fill();
      g.restore();
    });
    mtx(ctx, opts.tag || 'STAT OBSERVATORY · Ⅲ', r.x + r.w - 8, r.y + Math.max(9, r.h * 0.18), Math.max(7, Math.min(8.5, r.h * 0.105)), '#cdbf9a', 700, 'right');
    var maxW = r.w - 26;
    var fs = Math.min(r.h * 0.36, r.w * 0.062, 15.5);
    var w0 = measure(ctx, label, fs, 900);
    if (w0 <= maxW && fs * 1.05 <= r.h * 0.62) {
      txt(ctx, label, r.x + r.w / 2, r.y + r.h * 0.60, fs, INK, 900, 'center');
      return;
    }
    var lines = null, blockTop = r.y;
    /* 두 줄로 접힐 때는 오른쪽 위 태그(BOSS · FACT CHECK 등) 아래에서 시작하게 — 좁은 화면의 긴 문항이 태그와 겹치지 않게
       아래로 밀고, 그러고도 카드 밖으로 넘치면 글자를 조금씩 줄인다 */
    var tagBottom = r.y + Math.max(9, r.h * 0.18) + 1.6;
    for (; fs > 9; fs -= 0.5) {
      lines = wrapLines(ctx, label, maxW, fs, 900);
      var tot = lines.length * fs * 1.16;
      blockTop = Math.max(r.y + (r.h - tot) / 2, tagBottom);
      if (lines.length <= 2 && blockTop + tot <= r.y + r.h - 3) break;
    }
    lines = wrapLines(ctx, label, maxW, fs, 900).slice(0, 2);
    var totH = lines.length * fs * 1.16;
    var ty = blockTop + fs * 0.95;
    for (var i = 0; i < lines.length; i++) {
      txt(ctx, lines[i], r.x + r.w / 2, ty + i * fs * 1.16, fs, INK, 900, 'center');
    }
  }

  /* ------------------------------------------------------------ boss strip */
  function drawBossStrip(ctx, r, boss, t) {
    blit(ctx, 'bossstrip', r.x - 14, r.y - 12, r.w + 28, r.h + 26, function (g) {
      g.save();
      shadow(g, 'rgba(180,60,80,.18)', 10, 3);
      var gr = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      gr.addColorStop(0, '#fff7f8'); gr.addColorStop(1, '#ffeef1');
      rr(g, r.x, r.y, r.w, r.h, Math.min(13, r.h * 0.42));
      g.fillStyle = gr; g.fill();
      noShadow(g);
      g.strokeStyle = '#ffd0d9'; g.lineWidth = 1.5; g.stroke();
      g.restore();
    });
    var cy = r.y + r.h / 2;
    var fs = clamp(r.h * 0.36, 9, 13);
    txt(ctx, '◆', r.x + 10, cy + fs * 0.36, fs * 0.86, ROSE, 900);
    txt(ctx, '팩트체크 심사관', r.x + 24, cy + fs * 0.36, fs, '#8f2f44', 900);
    var right = r.x + r.w - 8;
    var n = boss.max || 3, hp = boss.hp;
    var hitPulse = boss.hit > 0 ? 1 + boss.hit * 0.9 : 1;
    for (var i = 0; i < n; i++) {
      var on = i < hp;
      var cx = right - (n - 1 - i) * (fs * 1.25) - fs * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      if (on) ctx.scale(hitPulse, hitPulse);
      ctx.beginPath();
      ctx.arc(0, 0, fs * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = on ? (i === hp - 1 && boss.hit > 0 ? '#ffd6de' : ROSE) : '#f3dfe3';
      ctx.fill();
      ctx.strokeStyle = on ? '#c23a55' : '#e4c4ca';
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    }
  }

  /* ================================================================ CHART */
  function chartGeom(r, data, axis) {
    var padL = clamp(r.w * 0.095, 24, 40), padR = clamp(r.w * 0.065, 16, 30);
    var padT = 22, padB = clamp(r.h * 0.085, 20, 32);
    var x0 = r.x + padL, x1 = r.x + r.w - padR;
    var y0 = r.y + padT, y1 = r.y + r.h - padB;
    var hi = axis[1], lo = axis[0];
    function Y(v) { return y1 - (v - lo) / (hi - lo) * (y1 - y0); }
    function Yinv(y) { return lo + (y1 - y) / (y1 - y0) * (hi - lo); }
    var n = data.length;
    var colW = (x1 - x0) / n;
    function CX(i) { return x0 + colW * (i + 0.5); }
    return { x0: x0, x1: x1, y0: y0, y1: y1, hi: hi, lo: lo, Y: Y, Yinv: Yinv, n: n, colW: colW, CX: CX, r: r };
  }

  function drawChartPanel(ctx, r, title) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,250,.72)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,196,.9)';
    ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    mtx(ctx, title, r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);
  }

  function drawChartAxes(ctx, g, labels) {
    var step = (g.hi - g.lo) > 13 ? 2 : 1;
    for (var v = Math.ceil(g.lo / step) * step; v <= g.hi + 1e-6; v += step) {
      var y = g.Y(v);
      ctx.beginPath();
      ctx.moveTo(g.x0, y); ctx.lineTo(g.x1, y);
      ctx.strokeStyle = v === g.lo ? 'rgba(150,138,104,.75)' : 'rgba(214,206,184,.55)';
      ctx.lineWidth = v === g.lo ? 1.4 : 1;
      ctx.stroke();
      var lblEvery = (g.hi - g.lo) > 9 ? 2 * step : step;
      if (Math.abs(v / lblEvery - Math.round(v / lblEvery)) < 1e-6) {
        mtx(ctx, String(v), g.x0 - 5, y + 2.6, Math.max(7.2, Math.min(9, g.colW * 0.2)), '#8b97a8', 700, 'right');
      }
    }
  }

  function drawMeanLine(ctx, g, mean, opts) {
    opts = opts || {};
    var y = g.Y(mean);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(g.x0 - 4, y); ctx.lineTo(g.x1 + 4, y);
    ctx.strokeStyle = opts.color || '#d99a00';
    ctx.lineWidth = opts.reveal ? 2.4 : 2;
    ctx.stroke();
    ctx.restore();
    /* 끝 손잡이 */
    var hx = g.x1 + 1;
    ctx.beginPath();
    ctx.arc(hx, y, opts.handle === false ? 3.5 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = opts.reveal ? '#2fbf6a' : '#ffc53d';
    ctx.fill();
    ctx.strokeStyle = opts.reveal ? '#1f9550' : '#b38600';
    ctx.lineWidth = 1.5; ctx.stroke();
    if (opts.handle !== false && !opts.reveal) {
      /* 작은 위아래 화살표 */
      ctx.fillStyle = '#7a5a00';
      ctx.beginPath();
      ctx.moveTo(hx, y - 3.6); ctx.lineTo(hx - 2.4, y - 0.6); ctx.lineTo(hx + 2.4, y - 0.6);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx, y + 3.6); ctx.lineTo(hx - 2.4, y + 0.6); ctx.lineTo(hx + 2.4, y + 0.6);
      ctx.closePath(); ctx.fill();
    }
  }

  function devBar(ctx, g, i, v, mean, opt) {
    opt = opt || {};
    var cx = g.CX(i);
    var ym = g.Y(mean), yv = g.Y(v);
    var top = Math.min(ym, yv), bot = Math.max(ym, yv);
    var bw = Math.min(18, Math.max(9, g.colW * 0.34));
    if (Math.abs(v - mean) < 1e-9) return;
    ctx.save();
    ctx.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    /* 매 프레임 그라데이션을 만들지 않는다 — 막대는 단색(양끝 살짝 밝은 테두리)으로 */
    rr(ctx, cx - bw / 2, top, bw, Math.max(3, bot - top), Math.min(6, bw / 2));
    ctx.fillStyle = v > mean ? '#3aa9aa' : '#e2707f'; ctx.fill();
    ctx.strokeStyle = v > mean ? TEAL_D : ROSE_D;
    ctx.lineWidth = 1.1; ctx.stroke();
    ctx.restore();
  }

  function devLabel(ctx, labels, g, i, v, mean) {
    var d = Math.round((v - mean) * 100) / 100;
    if (Math.abs(d) < 1e-9) return;
    var cx = g.CX(i);
    var ym = g.Y(mean), yv = g.Y(v);
    var bw = Math.min(18, Math.max(9, g.colW * 0.34));
    var midY = (ym + yv) / 2;
    var s = (d > 0 ? '+' : '−') + Math.abs(d);
    var fs = clamp(g.colW * 0.2, 8, 11);
    ltxt(ctx, labels, s, cx + bw / 2 + 3, midY, fs, d > 0 ? TEAL_D : ROSE_D, 800, 'left', 'middle');
  }

  function valueDot(ctx, g, i, v, style) {
    var cx = g.CX(i), yv = g.Y(v);
    ctx.beginPath();
    ctx.arc(cx, yv, style && style.r ? style.r : 4.4, 0, Math.PI * 2);
    ctx.fillStyle = style && style.fill ? style.fill : '#fffdf4';
    ctx.fill();
    ctx.strokeStyle = style && style.stroke ? style.stroke : '#b38600';
    ctx.lineWidth = 1.6; ctx.stroke();
  }

  function drawXTicks(ctx, labels, g, data) {
    var fs = clamp(g.colW * 0.2, 8.5, 12);
    for (var i = 0; i < data.length; i++) {
      ltxt(ctx, labels, String(data[i]), g.CX(i), g.y1 + fs + 4, fs, SOFT, 800, 'center');
    }
  }

  /* -------- balance (① 평균선) ----------------------------------------- */
  function drawBalance(ctx, L, st, sv, S, hits, labels) {
    var r = L.chart;
    drawChartPanel(ctx, r, 'OBSERVATION BOARD · 평균선');
    var g = chartGeom(r, st.data, st.axis);
    GEO.chart = { g: g, unit: st.unit || 1, lo: st.axis[0], hi: st.axis[1] };
    drawChartAxes(ctx, g, labels);
    var mean = sv.mean;
    var sum = 0;
    st.data.forEach(function (v) { sum += v - mean; });
    sum = Math.round(sum * 100) / 100;

    /* 편차 막대 */
    for (var i = 0; i < st.data.length; i++) {
      devBar(ctx, g, i, st.data[i], mean, { alpha: sv.revealed ? 1 : (sv.dragging ? 0.95 : 0.86) });
      devLabel(ctx, labels, g, i, st.data[i], mean);
    }
    /* 값 점 + x축 */
    for (i = 0; i < st.data.length; i++) valueDot(ctx, g, i, st.data[i], sv.revealed ? { fill: '#e9fbf4', stroke: GREEN_D } : null);
    drawMeanLine(ctx, g, mean, { reveal: sv.revealed });
    drawXTicks(ctx, labels, g, st.data);

    /* 정답 표시 — 평균선 위 왼쪽(평균보다 작은 막대는 아래로만 뻗어 빈 자리). 오른쪽 끝에 두면 큰 값 막대·편차 라벨과 겹쳤다 */
    if (sv.revealed) {
      var y = g.Y(mean);
      var tag = '평균 ' + D.fmtNum(st.answer);
      var tw = measure(ctx, tag, 10, 800) + 14;
      pill(ctx, g.x0 - 2, y - 22, tw, 16, 8, '#e6fbf0', '#7fd9c2', 1.4);
      ltxt(ctx, labels, tag, g.x0 - 2 + tw / 2, y - 14, 10, GREEN_D, 800, 'center', 'middle');
    }
    hits.push({
      id: 'meanline', x: r.x + 4, y: g.Y(mean) - 15, w: r.w - 8, h: 30
    });
    GEO.chart.line = { y: g.Y(mean) };

    /* 콘솔 */
    var c = L.console;
    panelBg(ctx, c);
    var cw = c.w, cx = c.x + cw / 2;
    var wide = c.h > c.w * 1.05;
    var titleFs = clamp(c.w * 0.036, 9, 11);
    /* R6: 좁은 콘솔(667×375·568×320, c.w 150)에서 제목과 오른쪽 글자(균형! 편차의 합 = 0)가 겹쳐 제목을 줄인다 */
    mtx(ctx, c.w < 180 ? '평균선' : 'CONSOLE · 평균선', c.x + 12, c.y + 15, Math.min(9, titleFs), '#b7a67c', 700);
    if (wide) {
      blockLabel(ctx, labels, '평균선', c.x + 14, c.y + 40, 10, DIM);
      ltxt(ctx, labels, D.fmtNum(mean), c.x + 14, c.y + 76, 30, '#' + 'b38600', 900);
      var sumY = c.y + 120;
      blockLabel(ctx, labels, '편차의 합', c.x + 14, sumY, 10, DIM);
      ltxt(ctx, labels, sumTxt(sum), c.x + 14, sumY + 30, 22, sum === 0 ? GREEN_D : (sum > 0 ? TEAL_D : ROSE_D), 900);
      drawBeam(ctx, c.x + c.w / 2, c.y + c.h - 62, Math.min(c.w - 30, 180), sum);
      if (sum === 0) ltxt(ctx, labels, '균형! 편차의 합 = 0', c.x + c.w / 2, c.y + c.h - 14, 11, GREEN_D, 900, 'center');
      else ltxt(ctx, labels, '위아래 막대의 합을 0으로', c.x + c.w / 2, c.y + c.h - 14, 10, DIM, 700, 'center');
    } else {
      /* 좁은 콘솔 — 작은 제목(CONSOLE · 평균선)과 겹치지 않게 이름표를 값 왼쪽에 나란히 둔다 */
      var topY = c.y + c.h * 0.30;
      var valY = topY + 10;
      var wMeanLbl = ltxt(ctx, labels, '평균선', c.x + 14, valY, 9.5, DIM, 800);
      ltxt(ctx, labels, D.fmtNum(mean), c.x + 14 + wMeanLbl + 6, valY, 21, GOLD_D, 900);
      var sx = c.x + c.w * 0.52;
      var wSumLbl = ltxt(ctx, labels, '편차의 합', sx, valY, 9.5, DIM, 800);
      ltxt(ctx, labels, sumTxt(sum), sx + wSumLbl + 6, valY, 21, sum === 0 ? GREEN_D : (sum > 0 ? TEAL_D : ROSE_D), 900);
      drawBeam(ctx, c.x + c.w * 0.5, c.y + c.h - (c.h < 92 ? 16 : 28), Math.min(c.w * (c.h < 92 ? 0.46 : 0.62), 190), sum);
      if (sum === 0 && c.w >= 180) ltxt(ctx, labels, '균형! 편차의 합 = 0', c.x + c.w - 12, c.y + 16, 10, GREEN_D, 900, 'right');
    }
  }
  function sumTxt(sum) {
    if (sum === 0) return '0';
    return (sum > 0 ? '+' : '−') + D.fmtNum(Math.abs(sum));
  }
  function blockLabel(ctx, labels, s, x, y, size, color) {
    ltxt(ctx, labels, s, x, y, size, color || DIM, 700, 'left');
  }
  function panelBg(ctx, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,252,240,.88)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(238,224,190,.95)';
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  function drawBeam(ctx, cx, cy, halfW, sum) {
    var ang = clamp(sum * 0.045, -0.34, 0.34);
    ctx.save();
    ctx.translate(cx, cy);
    /* 받침 */
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-7, 12); ctx.lineTo(7, 12); ctx.closePath();
    ctx.fillStyle = sum === 0 ? '#7fd9c2' : '#e6d3a4';
    ctx.fill();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-halfW / 2, 0); ctx.lineTo(halfW / 2, 0);
    ctx.strokeStyle = sum === 0 ? '#1f9550' : '#b38600';
    ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
    [-halfW / 2, halfW / 2].forEach(function (x) {
      ctx.beginPath(); ctx.arc(x, 0, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = sum === 0 ? '#b9f2df' : '#ffe08a';
      ctx.fill();
      ctx.strokeStyle = sum === 0 ? '#1f9550' : '#b38600'; ctx.lineWidth = 1.6; ctx.stroke();
    });
    ctx.restore();
  }

  /* -------- devsum (① 편차의 합) --------------------------------------- */
  function drawDevsum(ctx, L, st, sv, S, hits, labels) {
    var r = L.chart;
    drawChartPanel(ctx, r, 'OBSERVATION BOARD · 편차 막대');
    var g = chartGeom(r, st.data, st.axis || [0, 12]);
    GEO.chart = { g: g, unit: st.unit || 1, lo: g.lo, hi: g.hi };
    drawChartAxes(ctx, g, labels);
    var mean = st.mean;
    var builtCount = 0;
    for (var i = 0; i < st.data.length; i++) {
      var built = sv.built[i];
      if (built) builtCount++;
      if (built) {
        devBar(ctx, g, i, st.data[i], mean, { alpha: 1 });
        devLabel(ctx, labels, g, i, st.data[i], mean);
      } else if (!sv.revealed) {
        /* 아직 안 세운 막대 — 점선 안내 */
        var cx = g.CX(i), ym = g.Y(mean), yv = g.Y(st.data[i]);
        ctx.save();
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, ym); ctx.lineTo(cx, yv);
        ctx.strokeStyle = 'rgba(180,170,140,.7)';
        ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
        /* 탭 유도 링 */
        var pulse = 0.5 + 0.5 * Math.sin((S ? S.t : 0) * 4 + i);
        ctx.beginPath();
        ctx.arc(cx, yv, 8 + pulse * 2.6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(217,154,0,' + (0.35 + pulse * 0.3).toFixed(2) + ')';
        ctx.lineWidth = 1.8; ctx.stroke();
      }
      valueDot(ctx, g, i, st.data[i], built ? { fill: '#e9fbf4', stroke: GREEN_D } : null);
    }
    drawMeanLine(ctx, g, mean, {
      handle: false,
      color: sv.revealed ? '#2fbf6a' : '#d99a00'
    });
    drawXTicks(ctx, labels, g, st.data);

    if (sv.revealed) {
      /* R6: 좁은 차트(568×320, r.w 220)에서 긴 오른쪽 문장이 제목과 겹쳐 짧은 형으로 */
      ltxt(ctx, labels, r.w < 300 ? '✓ 합 = 0' : '✓ 편차의 합 = 0', r.x + r.w - 10, r.y + 13, r.w < 300 ? 8 : 9.5, GREEN_D, 900, 'right');
    }

    /* 탭 영역: 아직 막대를 안 세운 자료 점 */
    if (!sv.revealed) {
      for (i = 0; i < st.data.length; i++) {
        if (sv.built[i]) continue;
        var x2 = g.CX(i), yv2 = g.Y(st.data[i]), ym2 = g.Y(mean);
        var topY = Math.min(yv2, ym2) - 18, botY = Math.max(yv2, ym2) + 18;
        hits.push({
          id: 'pin', i: i,
          x: x2 - Math.min(26, g.colW * 0.46), y: topY,
          w: Math.min(52, g.colW * 0.92), h: Math.max(44, botY - topY)
        });
      }
    }
    /* 힌트: 아직 남은 막대가 있는지 */
    if (!sv.revealed && builtCount < st.data.length) {
      ltxt(ctx, labels, r.w < 300 ? ('막대 ' + builtCount + '/' + st.data.length) : ('편차 막대 ' + builtCount + '/' + st.data.length + ' — 자료 점을 탭'), r.x + r.w - 10, r.y + 13, r.w < 300 ? 8 : 8.5, 'rgba(168,120,20,.95)', 700, 'right');
    }

    /* 콘솔: 편차의 합 게이지 */
    var c = L.console;
    panelBg(ctx, c);
    /* R6: 좁은 콘솔(667×375·568×320, c.w 150)에서 제목(110px)과 '평균 4 고정'(41px)이 겹쳐 제목을 줄인다 */
    mtx(ctx, c.w < 180 ? '편차의 합' : 'CONSOLE · 편차의 합 손잡이', c.x + 12, c.y + 15, 8.5, '#b7a67c', 700);
    ltxt(ctx, labels, '평균 ' + D.fmtNum(mean) + ' 고정', c.x + c.w - 12, c.y + 15, 9, DIM, 700, 'right');
    var wide = c.h > c.w * 1.05;
    /* R6: 아주 낮은 콘솔(568×320, c.h 75)에서 값 글자가 게이지 노브를 덮지 않게 게이지를 올리고 눈금을 바싹 붙인다 */
    var compactD = c.h < 92;
    var gx0, gx1, gy;
    if (wide) {
      gx0 = c.x + 16; gx1 = c.x + c.w - 16; gy = c.y + c.h * 0.56;
    } else {
      gx0 = c.x + 16; gx1 = c.x + c.w - 16; gy = c.y + c.h * (compactD ? 0.72 : 0.56);
    }
    var gm = st.gauge[0], gM = st.gauge[1];
    var dial = sv.dial;
    var k = (dial - gm) / (gM - gm);
    var kx = lerp(gx0, gx1, k);
    /* 트랙 */
    rr(ctx, gx0, gy - 5, gx1 - gx0, 10, 5);
    ctx.fillStyle = '#f3ead2'; ctx.fill();
    ctx.strokeStyle = '#e6d8b4'; ctx.lineWidth = 1.2; ctx.stroke();
    /* 0 지점 표시 */
    var zx = lerp(gx0, gx1, (0 - gm) / (gM - gm));
    ctx.beginPath(); ctx.moveTo(zx, gy - 8); ctx.lineTo(zx, gy + 8);
    ctx.strokeStyle = '#b9a97e'; ctx.lineWidth = 1.4; ctx.stroke();
    /* 눈금 숫자 — 1/4·1/2·3/4 지점. 예전 식은 (−10, 10)처럼 합이 0인 눈금에서 0만 세 번 찍혀 ±5 눈금이 사라졌다 */
    [gm, gm + (gM - gm) * 0.25, 0, gm + (gM - gm) * 0.75, gM].forEach(function (t) {
      var xx = lerp(gx0, gx1, (t - gm) / (gM - gm));
      ctx.beginPath(); ctx.moveTo(xx, gy + 5); ctx.lineTo(xx, gy + 9);
      ctx.strokeStyle = '#c8b88e'; ctx.lineWidth = 1; ctx.stroke();
      mtx(ctx, String(Math.round(t)).replace('-', '−'), xx, gy + (compactD ? 13 : 20), 8, '#9a8c66', 700, 'center');
    });
    /* 노브 */
    ctx.beginPath(); ctx.arc(kx, gy, 11, 0, Math.PI * 2);
    ctx.fillStyle = sv.dragging === 'dial' ? '#ffd66b' : '#ffc53d';
    ctx.fill();
    ctx.strokeStyle = '#a87800'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(kx, gy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf4'; ctx.fill();
    /* 값 읽기 */
    var valY = wide ? c.y + 62 : c.y + 34;
    ltxt(ctx, labels, '합 = ' + sumTxt(dial), c.x + c.w / 2, valY, wide ? 26 : 19, dial === 0 ? GREEN_D : INK, 900, 'center');
    hits.push({ id: 'dial', x: gx0 - 14, y: gy - 20, w: (gx1 - gx0) + 28, h: 40 });
    GEO.gauge = { x0: gx0, x1: gx1, min: gm, max: gM, y: gy, step: st.unit || 1 };
  }

  /* -------- tower (② 분산 · 표준편차) --------------------------------- */
  function drawTower(ctx, L, st, sv, S, hits, labels) {
    var r = L.chart;
    drawChartPanel(ctx, r, sv.divided ? 'STAT WORKBENCH · 분산 탑' : 'STAT WORKBENCH · 제곱 탑 쌓기');
    var g = chartGeom(r, st.data, st.axis || [0, 12]);
    GEO.chart = { g: g, unit: 1, lo: g.lo, hi: g.hi };
    drawChartAxes(ctx, g, labels);
    var mean = st.mean;
    var maxDev = 1;
    for (var i = 0; i < st.data.length; i++) maxDev = Math.max(maxDev, Math.abs(st.data[i] - mean));
    var unitH = Math.min(24, (g.y1 - g.y0) * 0.78 / (maxDev * maxDev));
    var blockW = Math.min(22, Math.max(10, g.colW * 0.42));
    var tNow = S ? S.t : 0;
    var sqCount = 0;
    for (i = 0; i < st.data.length; i++) {
      if (Math.abs(st.data[i] - mean) < 1e-9) continue;
      if (sv.sq[i]) sqCount++;
    }
    var nonZero = 0;
    for (i = 0; i < st.data.length; i++) if (Math.abs(st.data[i] - mean) > 1e-9) nonZero++;

    for (i = 0; i < st.data.length; i++) {
      var v = st.data[i], d = v - mean, cx = g.CX(i);
      if (!sv.sq[i] && Math.abs(d) > 1e-9) {
        /* 아직 제곱 전 — 편차 막대 */
        devBar(ctx, g, i, v, mean, { alpha: sv.revealed ? 0.35 : 1 });
        devLabel(ctx, labels, g, i, v, mean);
        valueDot(ctx, g, i, v, null);
        if (!sv.revealed) {
          var pulse = 0.5 + 0.5 * Math.sin(tNow * 4 + i);
          ctx.beginPath();
          ctx.arc(cx, g.Y(v), 8 + pulse * 2.8, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(217,154,0,' + (0.35 + pulse * 0.3).toFixed(2) + ')';
          ctx.lineWidth = 1.8; ctx.stroke();
        }
      } else if (Math.abs(d) > 1e-9) {
        /* 제곱 탑 — 바닥에서부터 d² 블록 */
        var blocks = d * d;
        var k = 1;
        if (sv.sqAt && sv.sqAt[i] >= 0) k = ease(clamp((tNow - sv.sqAt[i]) / 0.34, 0, 1));
        var shown = Math.round(blocks * k);
        var baseBottom = g.y1;
        ctx.save();
        if (sv.divided) ctx.globalAlpha = 0.22;
        for (var b = 0; b < shown; b++) {
          var by = baseBottom - (b + 1) * unitH;
          /* 매 블록 그라데이션 대신 단색(짝수 층만 살짝 밝게) */
          rr(ctx, cx - blockW / 2, by + 1.4, blockW, unitH - 2.8, Math.min(4, blockW * 0.2));
          ctx.fillStyle = (b % 2 === 0) ? '#ffd96e' : '#f7c144'; ctx.fill();
          ctx.strokeStyle = '#c58a12'; ctx.lineWidth = 1; ctx.stroke();
        }
        if (!sv.divided && k >= 1) {
          ltxt(ctx, labels, String(blocks), cx, baseBottom - blocks * unitH - 5, clamp(g.colW * 0.19, 8, 11), '#a87800', 900, 'center');
        }
        ctx.restore();
      }
      /* x축 자료 값 */
    }
    /* x축 눈금 (자료 값) */
    drawXTicks(ctx, labels, g, st.data);

    /* 평균선 */
    if (!sv.divided) drawMeanLine(ctx, g, mean, { handle: false, reveal: sv.revealed });

    /* 나눈 뒤 — 가운데 결과 탑 */
    if (sv.divided) {
      var divVal = sv.blocksTotal / st.div;
      var shownVal = sv.sqrted ? Math.sqrt(divVal) : divVal;
      var cx0 = (g.x0 + g.x1) / 2;
      var unitRes = Math.min(26, (g.y1 - g.y0) * 0.72 / Math.max(divVal, 1));
      var hPx = shownVal * unitRes;
      var resW = Math.min(52, g.colW * 1.1);
      ctx.save();
      rr(ctx, cx0 - resW / 2, g.y1 - hPx, resW, Math.max(4, hPx), Math.min(8, resW * 0.18));
      ctx.fillStyle = sv.sqrted ? '#4cc0c0' : '#ffcf5a'; ctx.fill();
      ctx.strokeStyle = sv.sqrted ? TEAL_D : '#c58a12';
      ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      var lbl = sv.sqrted ? ('표준편차 ' + st.answer) : ('분산 ' + D.fmtNum(divVal));
      var lw = measure(ctx, lbl, 11.5, 900) + 18;
      var ly = Math.max(g.y0 + 6, g.y1 - hPx - 26);
      pill(ctx, cx0 - lw / 2, ly, lw, 20, 10, sv.sqrted ? '#e3fbfb' : '#fff3d0', sv.sqrted ? '#7fd9c2' : '#ffd98a', 1.5);
      ltxt(ctx, labels, lbl, cx0, ly + 10, 11.5, sv.sqrted ? TEAL_D : '#8a6100', 900, 'center', 'middle');
    }

    /* 제곱 탭 영역 */
    if (!sv.revealed) {
      for (i = 0; i < st.data.length; i++) {
        var dd = st.data[i] - mean;
        if (Math.abs(dd) < 1e-9 || sv.sq[i]) continue;
        var x3 = g.CX(i), yv3 = g.Y(st.data[i]), ym3 = g.Y(mean);
        var t3 = Math.min(yv3, ym3) - 16, b3 = Math.max(yv3, ym3) + 16;
        hits.push({
          id: 'bar', i: i,
          x: x3 - Math.min(26, g.colW * 0.46), y: t3,
          w: Math.min(52, g.colW * 0.92), h: Math.max(42, b3 - t3)
        });
      }
    }
    if (!sv.revealed && sqCount < nonZero) {
      ltxt(ctx, labels, r.w < 300 ? ('제곱 ' + sqCount + '/' + nonZero) : ('제곱한 막대 ' + sqCount + '/' + nonZero + ' — 막대를 탭'), r.x + r.w - 10, r.y + 13, r.w < 300 ? 8 : 8.5, 'rgba(168,120,20,.95)', 700, 'right');
    }

    /* 콘솔 */
    var c = L.console;
    panelBg(ctx, c);
    mtx(ctx, 'CONSOLE · 탑 높이', c.x + 12, c.y + 15, 8.5, '#b7a67c', 700);
    ltxt(ctx, labels, '평균 ' + D.fmtNum(mean), c.x + c.w - 12, c.y + 15, 9, DIM, 700, 'right');
    var wide = c.h > c.w * 1.05;
    var total = sv.blocksTotal;
    var lines = [];
    lines.push({ k: '제곱 합', v: String(total), c: INK });
    if (sv.divided) lines.push({ k: '분산', v: D.fmtNum(total / st.div), c: GOLD_D });
    if (sv.sqrted) lines.push({ k: '표준편차', v: st.answer, c: TEAL_D });

    if (wide) {
      var yy = c.y + 44;
      for (var li = 0; li < lines.length; li++) {
        ltxt(ctx, labels, lines[li].k, c.x + 16, yy, 10, DIM, 700);
        ltxt(ctx, labels, lines[li].v, c.x + c.w - 16, yy, 22, lines[li].c, 900, 'right');
        yy += 34;
      }
      if (sqCount < nonZero) ltxt(ctx, labels, '막대를 모두 탭해 제곱하세요', c.x + 16, yy + 6, 10, DIM, 700);
      else if (!sv.divided) ltxt(ctx, labels, '이제 ÷ ' + st.div + ' 로 나눠요', c.x + 16, yy + 6, 10.5, GOLD_D, 800);
      else if (st.target === 'sd' && !sv.sqrted) ltxt(ctx, labels, '이제 √ 로 낮춰요', c.x + 16, yy + 6, 10.5, TEAL_D, 800);
    } else {
      var bw = c.w - 24;
      var colX = c.x + 12;
      ltxt(ctx, labels, '제곱 합 ' + total, colX, c.y + c.h * 0.46, 15, INK, 900);
      if (sv.divided) {
        ltxt(ctx, labels, '분산 ' + D.fmtNum(total / st.div), colX + bw * 0.38, c.y + c.h * 0.46, 15, GOLD_D, 900);
      }
      if (sv.sqrted) {
        ltxt(ctx, labels, '표준편차 ' + st.answer, colX + bw * 0.72, c.y + c.h * 0.46, 15, TEAL_D, 900);
      }
    }
    /* 캔버스 콘솔 버튼 (÷ · √ · 확정) */
    var btns = towerButtons(c, st, sv, wide);
    btns.forEach(function (b) {
      drawBtn(ctx, b, labels);
      hits.push({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h });
    });
  }

  function towerButtons(c, st, sv, wide) {
    var out = [];
    var needSqrt = st.target === 'sd';
    var divActive = !sv.divided;
    var sqrtActive = sv.divided && needSqrt && !sv.sqrted;
    var confActive = (sv.divided && (!needSqrt || sv.sqrted)) || (!sv.divided ? false : false);
    if (wide) {
      var bw2 = c.w - 28, bx = c.x + 14;
      var by = c.y + c.h - 3 * 42 - 14;
      out.push({ id: 'btnDiv', label: '÷ ' + st.div, sub: '자료 수로 나누기', x: bx, y: by, w: bw2, h: 34, kind: 'div', on: divActive });
      if (needSqrt) out.push({ id: 'btnSqrt', label: '√', sub: '제곱근', x: bx, y: by + 40, w: bw2, h: 34, kind: 'sqrt', on: sqrtActive });
      out.push({ id: 'btnConfirm', label: '확정', sub: '답 확정', x: bx, y: needSqrt ? by + 80 : by + 40, w: bw2, h: 36, kind: 'confirm', on: true });
    } else {
      var gap = 8;
      var items = [];
      items.push({ id: 'btnDiv', label: '÷ ' + st.div, kind: 'div', on: divActive });
      if (needSqrt) items.push({ id: 'btnSqrt', label: '√', kind: 'sqrt', on: sqrtActive });
      items.push({ id: 'btnConfirm', label: '확정', kind: 'confirm', on: true });
      var bw = (c.w - 24 - gap * (items.length - 1)) / items.length;
      var bhh = Math.min(34, c.h * 0.34);
      for (var i = 0; i < items.length; i++) {
        out.push({
          id: items[i].id, label: items[i].label, sub: '', kind: items[i].kind, on: items[i].on,
          x: c.x + 12 + i * (bw + gap), y: c.y + c.h - bhh - 8, w: bw, h: bhh
        });
      }
    }
    return out;
  }

  function drawBtn(ctx, b, labels) {
    var ink;
    if (b.on) {
      if (b.kind === 'confirm') ink = '#06301a';
      else ink = '#7a5600';
    } else ink = '#b3aa92';
    blit(ctx, 'tbtn:' + b.kind + ':' + (b.on ? 1 : 0), b.x - 4, b.y - 4, b.w + 8, b.h + 8, function (g) {
      g.save();
      if (b.on) {
        if (b.kind === 'confirm') {
          var gr = g.createLinearGradient(0, b.y, 0, b.y + b.h);
          gr.addColorStop(0, '#8ff5b8'); gr.addColorStop(1, '#2fbf6a');
          rr(g, b.x, b.y, b.w, b.h, Math.min(13, b.h * 0.36));
          g.fillStyle = gr; g.fill(); g.strokeStyle = '#1f9f56';
        } else {
          var g2 = g.createLinearGradient(0, b.y, 0, b.y + b.h);
          g2.addColorStop(0, '#fff8e2'); g2.addColorStop(1, '#ffe9ae');
          rr(g, b.x, b.y, b.w, b.h, Math.min(13, b.h * 0.36));
          g.fillStyle = g2; g.fill(); g.strokeStyle = '#f0c24a';
        }
      } else {
        rr(g, b.x, b.y, b.w, b.h, Math.min(13, b.h * 0.36));
        g.fillStyle = 'rgba(246,242,230,.9)'; g.fill(); g.strokeStyle = '#e2dac6';
      }
      g.lineWidth = 1.7; g.stroke();
      g.restore();
    });
    var fs = Math.min(14, b.h * 0.44);
    if (b.sub) {
      txt(ctx, b.label, b.x + 14, b.y + b.h * 0.5, fs, ink, 900, 'left', 'middle');
      txt(ctx, b.sub, b.x + b.w - 10, b.y + b.h * 0.5, Math.min(9.5, b.h * 0.3), b.on ? '#6b7f93' : '#c3bba7', 700, 'right', 'middle');
    } else {
      txt(ctx, b.label, b.x + b.w / 2, b.y + b.h * 0.5 + 0.5, fs, ink, 900, 'center', 'middle');
    }
  }

  /* ================================================================ FIVE */
  function valueX(axis, x0, x1, v) { return x0 + (v - axis[0]) / (axis[1] - axis[0]) * (x1 - x0); }

  function drawAxisLine(ctx, labels, r, axis, opt) {
    opt = opt || {};
    var padL = clamp(r.w * 0.07, 14, 34), padR = clamp(r.w * 0.07, 14, 34);
    /* R7: 낮은 판에서 축 이름표가 판 아래로 넘치지 않게 이름표 간격을 따로 줄일 수 있게 한다(기본 16px) */
    var tickDy = opt.tickDy || 16;
    var x0 = r.x + padL, x1 = r.x + r.w - padR;
    var ay = r.y + r.h * (opt.ayRatio || 0.66);
    var step = opt.step || 1;
    for (var v = Math.ceil(axis[0]); v <= axis[1] + 1e-6; v += step) {
      var x = valueX(axis, x0, x1, v);
      ctx.beginPath(); ctx.moveTo(x, ay - 4); ctx.lineTo(x, ay + 4);
      ctx.strokeStyle = '#c9bd9c'; ctx.lineWidth = 1.2; ctx.stroke();
      if (!opt.noTicks && (opt.labelEvery ? (v % opt.labelEvery === 0) : true)) {
        mtx(ctx, String(v), x, ay + tickDy, clamp((x1 - x0) / (axis[1] - axis[0]) * 0.26, 7.2, 10), '#9a8c66', 700, 'center');
      }
    }
    ctx.beginPath(); ctx.moveTo(x0 - 6, ay); ctx.lineTo(x1 + 6, ay);
    ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.8; ctx.stroke();
    return { x0: x0, x1: x1, ay: ay, xOf: function (v) { return valueX(axis, x0, x1, v); } };
  }

  function drawBoxShape(ctx, X, ay, five, opt) {
    opt = opt || {};
    var top = ay - (opt.raise || 44), bh = opt.bh || 28;
    var col = opt.color || '#ffd66b', edge = opt.edge || '#b38600';
    var midY = top + bh / 2;
    ctx.beginPath(); ctx.moveTo(X(five.min), midY); ctx.lineTo(X(five.q1), midY);
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(five.q3), midY); ctx.lineTo(X(five.max), midY);
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    /* 수염 끝 캡 */
    [five.min, five.max].forEach(function (v) {
      ctx.beginPath(); ctx.moveTo(X(v), midY - bh * 0.34); ctx.lineTo(X(v), midY + bh * 0.34);
      ctx.strokeStyle = edge; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    });
    /* 상자 */
    var bx = Math.min(X(five.q1), X(five.q3)), bw = Math.max(4, Math.abs(X(five.q3) - X(five.q1)));
    ctx.save();
    /* 그림자 — shadowBlur 대신 아래 반투명 실루엣 한 겹 */
    ctx.fillStyle = 'rgba(120,90,10,.16)';
    rr(ctx, bx, top + 3, bw, bh, Math.min(5, bh * 0.22)); ctx.fill();
    rr(ctx, bx, top, bw, bh, Math.min(5, bh * 0.22));
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    /* 중앙값 선 */
    ctx.beginPath(); ctx.moveTo(X(five.med), top + 1); ctx.lineTo(X(five.med), top + bh - 1);
    ctx.strokeStyle = opt.medColor || '#8a4a00'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
  }

  function drawFive(ctx, L, st, sv, S, hits, labels) {
    var r = L.plot;
    /* R6: 아주 낮은 가로(844×390 이하)에서는 layout이 상자 미리보기(plot)를 접고 슬롯·트레이만 남긴다 */
    var hasPlot = !!(r && r.h >= 22);
    if (hasPlot) {
      var shortF = r.h < 90;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,250,.74)';
      rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,222,196,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
      /* 낮은 plot에서는 제목·안내가 상자·이름표와 겹쳐 글자만 남긴다(숫자 축은 그대로) */
      if (!shortF) mtx(ctx, 'BOX WORKBENCH · 다섯 수', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);

      var ax = drawAxisLine(ctx, labels, r, st.axis, { ayRatio: shortF ? 0.60 : 0.72 });
      var X = ax.xOf;
      /* 자료 점 */
      var dotY = ax.ay - (shortF ? 3 : 16);
      for (var i = 0; i < st.data.length; i++) {
        var v = st.data[i], x = X(v);
        ctx.beginPath(); ctx.arc(x, dotY - (i % 2) * 0, shortF ? 2.6 : 3.4, 0, Math.PI * 2);
        ctx.fillStyle = SKY; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      /* 라이브 상자그림 */
      var pv = [null, null, null, null, null];
      for (var s = 0; s < 5; s++) {
        var ci = sv.placed[s];
        if (ci !== null && ci !== undefined && st.cards[ci] !== undefined) pv[s] = st.cards[ci];
      }
      var bh = clamp(r.h * 0.20, 10, 28);
      var raise = Math.min(70, Math.max(bh + 6, ax.ay - r.y - (shortF ? 16 : 18)));
      var top = ax.ay - raise, midY = top + bh / 2;
      ctx.save();
      ctx.globalAlpha = 0.95;
      /* 상자 */
      if (pv[1] !== null && pv[3] !== null && pv[1] < pv[3]) {
        var bx = X(pv[1]), bw = Math.max(2, X(pv[3]) - X(pv[1]));
        var okBox = sv.revealed;
        rr(ctx, bx, top, bw, bh, 5);
        ctx.fillStyle = okBox ? '#bff2df' : '#ffe08a';
        ctx.fill();
        ctx.strokeStyle = okBox ? GREEN_D : '#b38600';
        ctx.lineWidth = 2; ctx.stroke();
        if (pv[2] !== null && pv[2] >= pv[1] && pv[2] <= pv[3]) {
          ctx.beginPath(); ctx.moveTo(X(pv[2]), top + 1.5); ctx.lineTo(X(pv[2]), top + bh - 1.5);
          ctx.strokeStyle = okBox ? GREEN_D : '#8a4a00'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
        }
      } else if (pv[2] !== null) {
        ctx.beginPath(); ctx.moveTo(X(pv[2]), midY - bh * 0.4); ctx.lineTo(X(pv[2]), midY + bh * 0.4);
        ctx.strokeStyle = '#8a4a00'; ctx.lineWidth = 3.2; ctx.stroke();
      }
      /* 수염 */
      function whisker(from, to) {
        if (pv[from] === null || pv[to] === null) return;
        var a = X(pv[from]), b = X(pv[to]);
        if ((from === 0 && a <= b) || (from === 4 && a >= b)) {
          ctx.beginPath(); ctx.moveTo(a, midY); ctx.lineTo(b, midY);
          ctx.strokeStyle = sv.revealed ? GREEN_D : '#b38600'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(a, midY - bh * 0.36); ctx.lineTo(a, midY + bh * 0.36);
          ctx.strokeStyle = sv.revealed ? GREEN_D : '#b38600'; ctx.lineWidth = 2.6; ctx.stroke();
        }
      }
      whisker(0, 1); whisker(4, 3);
      ctx.restore();

      if (sv.revealed) {
        var tags = [
          { s: '최솟값 ' + D.fmtNum(st.five.min), v: st.five.min, row: 0 },
          { s: 'Q1 ' + D.fmtNum(st.five.q1), v: st.five.q1, row: 1 },
          { s: '중앙값 ' + D.fmtNum(st.five.med), v: st.five.med, row: 0 },
          { s: 'Q3 ' + D.fmtNum(st.five.q3), v: st.five.q3, row: 1 },
          { s: '최댓값 ' + D.fmtNum(st.five.max), v: st.five.max, row: 0 }
        ];
        for (var ti = 0; ti < tags.length; ti++) {
          var t = tags[ti];
          var tx = clamp(X(t.v), r.x + 26, r.x + r.w - 26);
          if (shortF) ltxt(ctx, labels, t.s, tx, top - 4, 7.5, GREEN_D, 800, 'center');
          else ltxt(ctx, labels, t.s, tx, top - 8 - (1 - t.row) * 13, 8.5, GREEN_D, 800, 'center');
        }
      } else if (!shortF) {
        ltxt(ctx, labels, '카드를 골라 자리에 꽂으세요', r.x + r.w - 10, r.y + 13, 8.5, 'rgba(168,120,20,.95)', 700, 'right');
      }
    }

    /* ---------------- 슬롯 줄 */
    var S5 = L.slots;
    var names = ['최솟값', 'Q1', '중앙값', 'Q3', '최댓값'];
    var keys = ['min', 'q1', 'med', 'q3', 'max'];
    var g2 = Math.max(3, S5.w * 0.012);
    var sw = (S5.w - g2 * 4) / 5;
    var slotShort = S5.h < 44;
    sv.slotRects = [];
    for (s = 0; s < 5; s++) {
      var sx = S5.x + s * (sw + g2);
      var rect = { x: sx, y: S5.y, w: sw, h: S5.h };
      sv.slotRects.push(rect);
      var placedCard = sv.placed[s];
      var placedVal = placedCard !== null && placedCard !== undefined ? st.cards[placedCard] : null;
      var canFit = false;
      if (placedVal === null && sv.sel !== null && sv.sel !== undefined && !sv.revealed) {
        canFit = canPlace(st, sv, s, st.cards[sv.sel]);
      }
      var shake = (sv.shakeSlot === s && S && (S.t - sv.shakeAt) < 0.34);
      ctx.save();
      if (shake) ctx.translate(Math.sin((S.t - sv.shakeAt) * 60) * 3.2, 0);
      rr(ctx, sx, S5.y, sw, S5.h, Math.min(11, sw * 0.2));
      ctx.fillStyle = placedVal !== null ? (sv.revealed ? '#e6fbf0' : '#fff3cf') : 'rgba(255,255,252,.92)';
      ctx.fill();
      ctx.setLineDash(canFit ? [4, 3] : []);
      ctx.strokeStyle = placedVal !== null ? (sv.revealed ? '#7fd9c2' : '#f0c24a') : (canFit ? '#d99a00' : '#e2d8be');
      ctx.lineWidth = canFit || sv.revealed ? 2 : 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ltxt(ctx, labels, names[s], sx + sw / 2, S5.y + (slotShort ? 11 : 13), clamp(sw * 0.2, 8, 10), DIM, 800, 'center');
      if (placedVal !== null) {
        ltxt(ctx, labels, D.fmtNum(placedVal), sx + sw / 2, S5.y + S5.h - (slotShort ? 5 : 9), slotShort ? clamp(sw * 0.26, 10, 13) : clamp(sw * 0.34, 12, 18), sv.revealed ? GREEN_D : '#7a5600', 900, 'center');
      } else {
        ltxt(ctx, labels, '—', sx + sw / 2, S5.y + S5.h - (slotShort ? 6 : 10), slotShort ? 11 : 13, '#cdc2a4', 700, 'center');
      }
      if (!sv.revealed) hits.push({ id: 'slot', i: s, x: rect.x, y: rect.y, w: rect.w, h: rect.h });
    }

    /* ---------------- 카드 트레이 */
    var T = L.tray;
    var n = st.cards.length;
    var wide = T.w > 420 || !!L.fiveWide;
    var cols = wide ? Math.min(n, 6) : 3;
    var rows = Math.ceil(n / cols);
    var cg = Math.max(4, T.w * 0.014);
    var cw = (T.w - cg * (cols - 1)) / cols;
    var ch = (T.h - cg * (rows - 1)) / rows;
    sv.cardRects = [];
    for (i = 0; i < n; i++) {
      var used = sv.placed.indexOf(i) >= 0;
      var cx = T.x + (i % cols) * (cw + cg);
      var cy = T.y + Math.floor(i / cols) * (ch + cg);
      sv.cardRects.push({ x: cx, y: cy, w: cw, h: ch });
      if (used) continue;
      if (sv.revealed) continue;   /* 정답 공개 뒤에는 남은 함정 카드를 치우고 안내만 남긴다 */
      var sel = sv.sel === i && !sv.revealed;
      ctx.save();
      if (sel) ctx.translate(0, -2.5);
      blit(ctx, 'fivecard:' + (sel ? 1 : 0), cx - 4, cy - 4, cw + 8, ch + 8, function (g) {
        shadow(g, 'rgba(120,90,10,.16)', sel ? 10 : 5, sel ? 4 : 2);
        rr(g, cx, cy, cw, ch, Math.min(12, ch * 0.26));
        var gp = g.createLinearGradient(0, cy, 0, cy + ch);
        if (sel) { gp.addColorStop(0, '#fff6da'); gp.addColorStop(1, '#ffe7a6'); }
        else { gp.addColorStop(0, '#ffffff'); gp.addColorStop(1, '#fff8e8'); }
        g.fillStyle = gp; g.fill();
        noShadow(g);
        g.strokeStyle = sel ? '#d99a00' : '#f0dfb8';
        g.lineWidth = sel ? 2.4 : 1.6; g.stroke();
      });
      ctx.restore();
      var fs = clamp(Math.min(cw, ch) * 0.44, 11, 20);
      txt(ctx, D.fmtNum(st.cards[i]), cx + cw / 2, cy + ch / 2 + 1, fs, '#5b4a20', 900, 'center', 'middle');
      if (!sv.revealed) hits.push({ id: 'card', i: i, x: cx, y: cy, w: cw, h: ch });
    }
    if (sv.revealed) {
      var leftCards = [];
      for (i = 0; i < n; i++) if (sv.placed.indexOf(i) < 0) leftCards.push(D.fmtNum(st.cards[i]));
      var trayMsg = leftCards.length ? ('남은 카드 ' + leftCards.join(', ') + ' — 다섯 수가 아니에요') : '모든 카드를 다 썼어요';
      ltxt(ctx, labels, trayMsg, T.x + T.w / 2, T.y + T.h / 2, clamp(T.h * 0.12, 9.5, 12.5), DIM, 800, 'center', 'middle');
    }
  }

  /* 순서(최솟값 ≤ Q1 ≤ 중앙값 ≤ Q3 ≤ 최댓값)를 지키면서 남은 카드로 다 채울 수 있는 자리인가 */
  function canPlace(st, sv, slot, val) {
    var placed = sv.placed || [null, null, null, null, null];
    var used = {};
    for (var s2 = 0; s2 < 5; s2++) {
      var c = placed[s2];
      if (s2 !== slot && c !== null && c !== undefined) used[c] = true;
    }
    var avail = [];
    for (var i = 0; i < st.cards.length; i++) {
      if (used[i]) continue;
      if (sv.sel !== null && sv.sel !== undefined && i === sv.sel) continue;   /* 지금 넣으려는 카드는 제외하고 기존 자리에 있던 카드는 트레이로 돌아온다 */
      avail.push(st.cards[i]);
    }
    avail.sort(function (x, y) { return x - y; });
    var cur = -Infinity, ai = 0;
    for (var s3 = 0; s3 < 5; s3++) {
      var v;
      if (s3 === slot) v = val;
      else {
        var c2 = placed[s3];
        if (c2 !== null && c2 !== undefined) v = st.cards[c2];
        else {
          while (ai < avail.length && avail[ai] < cur - 1e-9) ai++;
          if (ai >= avail.length) return false;
          v = avail[ai++];
        }
      }
      if (v < cur - 1e-9) return false;
      cur = v;
    }
    return true;
  }

  /* ================================================================ IQR */
  function drawIqr(ctx, L, st, sv, S, hits, labels) {
    var r = L.plot;
    /* R6: 낮은 가로(740×420 r.h 154 · 844×390 127 · 667×375 115 · 568×320 71)에서 고정값
       (상자 raise 62·bh 30, 이름표 두 줄, 제목·안내)이 문제 카드·서로 겹쳤다 — 높이에 비례해 줄이고
       r.h 170 미만에서는 제목·안내를 거두고 이름표 줄을 좁힌다(95 미만은 한 줄) */
    var shortI = r.h < 170;
    var tinyI = r.h < 95;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,250,.76)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,196,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    if (!shortI) mtx(ctx, 'BOX WORKBENCH · 사분위범위 자', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);

    var ax = drawAxisLine(ctx, labels, r, st.axis, { ayRatio: shortI ? 0.66 : 0.62 });
    var X = ax.xOf;
    var ay = ax.ay;
    /* 자료 점 */
    var dotDy = shortI ? 8 : 14;
    for (var i = 0; i < st.data.length; i++) {
      ctx.beginPath();
      ctx.arc(X(st.data[i]), ay - dotDy, shortI ? 2.8 : 3.3, 0, Math.PI * 2);
      ctx.fillStyle = SKY; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.1; ctx.stroke();
    }
    /* 상자그림 (정답 상자 — 늘 화면에 남는다) */
    var bhI = shortI ? clamp(r.h * 0.22, 12, 30) : 30;
    var raiseI = shortI ? clamp(r.h * 0.40, bhI + 10, 62) : 62;
    drawBoxShape(ctx, X, ay, st.five, {
      raise: raiseI, bh: bhI,
      color: sv.revealed ? '#bff2df' : '#ffd66b',
      edge: sv.revealed ? GREEN_D : '#b38600',
      medColor: sv.revealed ? GREEN_D : '#8a4a00'
    });
    var top = ay - raiseI;
    /* 다섯 수 이름표 — 두 줄 엇갈림 (아주 낮은 화면은 한 줄) */
    var tags = [
      { s: '최솟값 ' + D.fmtNum(st.five.min), v: st.five.min, row: 0 },
      { s: 'Q1 ' + D.fmtNum(st.five.q1), v: st.five.q1, row: 1, hl: true },
      { s: '중앙값 ' + D.fmtNum(st.five.med), v: st.five.med, row: 0 },
      { s: 'Q3 ' + D.fmtNum(st.five.q3), v: st.five.q3, row: 1, hl: true },
      { s: '최댓값 ' + D.fmtNum(st.five.max), v: st.five.max, row: 0 }
    ];
    var tagFs = tinyI ? 7.5 : 8.5;
    for (var t = 0; t < tags.length; t++) {
      var tg = tags[t];
      var tx = clamp(X(tg.v), r.x + 28, r.x + r.w - 28);
      var ty = tinyI ? (top - 4)
        : (shortI ? top - 5 - (1 - tg.row) * 10 : top - 10 - (1 - tg.row) * 15);
      if (tg.hl && sv.revealed) {
        var tw = measure(ctx, tg.s, tagFs, 800) + 10;
        pill(ctx, tx - tw / 2, ty - 9, tw, 13, 6.5, '#e6fbf0', '#7fd9c2', 1.2);
        ltxt(ctx, labels, tg.s, tx, ty, tagFs, GREEN_D, 800, 'center');
      } else {
        ltxt(ctx, labels, tg.s, tx, ty, tagFs, tg.hl ? GOLD_D : SOFT, tg.hl ? 900 : 700, 'center');
      }
    }
    /* 사분위범위 자 */
    var snaps = [st.five.min, st.five.q1, st.five.med, st.five.q3, st.five.max];
    var xs = snaps.map(function (v) { return X(v); });
    GEO.iqr = { xs: xs, y: 0 };
    var lx = xs[sv.l], rx = xs[sv.r];
    var by = shortI
      ? Math.min(r.y + r.h - (tinyI ? 16 : 22), ay + raiseI * 0.85)
      : Math.min(r.y + r.h - 34, ay + 62);
    GEO.iqr.y = by;
    /* 끝에서 축으로 내려오는 점선 */
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = sv.revealed ? 'rgba(31,149,80,.7)' : 'rgba(217,154,0,.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(lx, ay + 6); ctx.lineTo(lx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx, ay + 6); ctx.lineTo(rx, by); ctx.stroke();
    ctx.restore();
    /* 자 막대 */
    ctx.beginPath(); ctx.moveTo(lx, by); ctx.lineTo(rx, by);
    ctx.strokeStyle = sv.revealed ? GREEN_D : '#b38600'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    /* 손잡이 */
    [['l', lx], ['r', rx]].forEach(function (it) {
      var hx = it[1];
      ctx.save();
      /* 그림자 — shadowBlur 대신 아래 반투명 실루엣 */
      ctx.fillStyle = 'rgba(120,90,10,.22)';
      rr(ctx, hx - 9, by - 13 + 2.5, 18, 26, 7); ctx.fill();
      rr(ctx, hx - 9, by - 13, 18, 26, 7);
      ctx.fillStyle = sv.revealed ? '#8ff5b8' : (sv.drag === it[0] ? '#ffd66b' : '#ffc53d');
      ctx.fill();
      ctx.strokeStyle = sv.revealed ? GREEN_D : '#a87800'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(hx - 2.6, by - 5); ctx.lineTo(hx - 2.6, by + 5);
      ctx.moveTo(hx + 2.6, by - 5); ctx.lineTo(hx + 2.6, by + 5);
      ctx.strokeStyle = 'rgba(90,64,0,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
      hits.push({ id: it[0] === 'l' ? 'iqrL' : 'iqrR', x: hx - 16, y: by - 22, w: 32, h: 44 });
    });
    /* 길이 읽기 */
    var len = Math.round((snaps[sv.r] - snaps[sv.l]) * 100) / 100;
    var ltag = '길이 ' + D.fmtNum(len);
    var lenFs = tinyI ? 10 : 12.5;
    var lw = measure(ctx, ltag, lenFs, 900) + 18;
    var midx = (lx + rx) / 2;
    var pOff = shortI ? Math.max(17, Math.min(30, r.h * 0.28)) : 30;
    pill(ctx, midx - lw / 2, by - pOff, lw, 21, 10.5, sv.revealed ? '#e6fbf0' : '#fff7e0', sv.revealed ? '#7fd9c2' : '#f0c24a', 1.5);
    ltxt(ctx, labels, ltag, midx, by - pOff + 10.5, lenFs, sv.revealed ? GREEN_D : '#7a5600', 900, 'center', 'middle');
    if (!shortI) ltxt(ctx, labels, '자 양 끝을 Q1·Q3로 옮기세요', r.x + r.w - 10, r.y + 13, 8.5, sv.revealed ? GREEN_D : 'rgba(168,120,20,.95)', 700, 'right');
  }

  /* ================================================================ PLATES */
  function scatterGeom(r) {
    /* R7: 아주 낮은 판(568×320 등 r.h 30 내외)에서 고정 여백 22·12·12·18과 20px 하한이 점 구름을 판 밖으로
       밀어냈다 — 판 크기에 비례한 여백으로 줄이고(큰 판은 예전 값 그대로) 하한도 10px로 낮춘다 */
    var padL = Math.min(22, Math.max(6, r.w * 0.14));
    var padR = Math.min(12, Math.max(4, r.w * 0.06));
    var padT = Math.min(12, Math.max(4, r.h * 0.14));
    var padB = Math.min(18, Math.max(6, r.h * 0.24));
    var aw = Math.max(10, r.w - padL - padR), ah = Math.max(10, r.h - padT - padB);
    var cell = Math.min(aw, ah);
    var ox = r.x + padL + Math.max(0, (aw - cell) / 2);
    var oy = r.y + padT + Math.max(0, (ah - cell) / 2);
    function px(x) { return ox + (x / 10) * cell; }
    function py(y) { return oy + cell - (y / 10) * cell; }
    return {
      ox: ox, oy: oy, cell: cell, px: px, py: py, ax: ox, ay: oy + cell, right: ox + cell, top: oy,
      cx: ox + cell / 2, cy: oy + cell / 2
    };
  }

  function drawScatterInner(ctx, g, trend, opt) {
    opt = opt || {};
    /* 격자 */
    ctx.save();
    ctx.strokeStyle = 'rgba(220,210,186,.55)'; ctx.lineWidth = 1;
    for (var k = 2; k <= 8; k += 2) {
      ctx.beginPath(); ctx.moveTo(g.px(0), g.py(k)); ctx.lineTo(g.px(10), g.py(k)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g.px(k), g.py(0)); ctx.lineTo(g.px(k), g.py(10)); ctx.stroke();
    }
    ctx.restore();
    /* 축 */
    ctx.beginPath(); ctx.moveTo(g.px(0), g.py(10) - 4); ctx.lineTo(g.px(0), g.py(0)); ctx.lineTo(g.px(10) + 4, g.py(0));
    ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.7; ctx.stroke();
    mtx(ctx, 'x', g.px(10) + 6, g.py(0) + 4, 9, '#9a8c66', 800);
    /* y 이름표는 축 꼭대기 바로 안쪽(아래)에 — 위에 두면 좁은 화면에서 'POINT-CLOUD RADAR · 산점도' 제목과 겹친다 */
    mtx(ctx, 'y', g.px(0) - 4, g.py(10) + 11, 9, '#9a8c66', 800, 'right');
    /* 점 구름 */
    var pts = D.SCATTERS[trend] || D.SCATTERS.up;
    var r = Math.max(2.6, g.cell * 0.034);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var px = g.px(p[0]), py = g.py(p[1]);
      var appear = opt.appear === undefined ? 1 : clamp(opt.appear * 1.6 - i * 0.04, 0, 1);
      if (appear <= 0) continue;
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = opt.dotColor || '#2f9fa0'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();
    }
    return g;
  }

  function drawScatterPlot(ctx, r, trend, opt) {
    opt = opt || {};
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,250,.78)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,196,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    mtx(ctx, 'POINT-CLOUD RADAR · 산점도', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);
    var g = scatterGeom({ x: r.x + 4, y: r.y + 8, w: r.w - 8, h: r.h - 8 });
    return drawScatterInner(ctx, g, trend, opt);
  }

  function drawStampMark(ctx, cx, cy, label, opt) {
    opt = opt || {};
    var t = opt.t === undefined ? 1 : clamp(opt.t, 0, 1);
    var sc = lerp(1.7, 1, ease(t));
    var alpha = opt.fade !== undefined ? opt.fade : 0.92;
    var col = opt.ok ? '#1f8f6e' : '#c23a55';
    var fs = opt.size || 16;
    var w = measure(ctx, label, fs, 900) + 34;
    var h = fs * 2.15;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(-0.095);
    ctx.scale(sc, sc);
    ctx.globalAlpha = alpha * (t < 1 ? lerp(0.2, 1, t) : 1);
    rr(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = opt.ok ? 'rgba(230,251,240,.86)' : 'rgba(255,238,242,.84)';
    ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
    rr(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 5);
    ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke();
    txt(ctx, label, 0, 1, fs, col, 900, 'center', 'middle');
    if (opt.sub) txt(ctx, opt.sub, 0, h / 2 - 6, fs * 0.56, col, 800, 'center', 'middle');
    ctx.restore();
  }

  function drawPlates(ctx, L, st, sv, S, hits, labels) {
    /* ---- 맥락 그림 ---- */
    if (L.plot) {
      if (st.type === 'pick') drawPickPlot(ctx, L.plot, st, sv, labels, S);
      else if (st.type === 'corr') drawCorrPlot(ctx, L.plot, st, sv, S);
      else if (st.type === 'verdict') drawVerdictPlot(ctx, L.plot, st, sv, S, labels);
    }
    /* ---- 카드 / 판 ---- */
    var opts = st.opts || (st.type === 'compare' ? st.groups : []);
    for (var i = 0; i < opts.length; i++) {
      var pr = L.plates[i];
      if (!pr) continue;
      if (st.type === 'compare') drawComparePanel(ctx, pr, st, sv, i, S, labels);
      else if (st.type === 'corr' || st.type === 'verdict') drawStampCard(ctx, pr, opts[i], i, sv, st, labels);
      else drawPickCard(ctx, pr, opts[i], i, sv, st, labels);
      if (sv.phase === 'idle' && !sv.revealed) hits.push({ id: 'plate', i: i, x: pr.x, y: pr.y, w: pr.w, h: pr.h });
    }
  }

  function drawPickPlot(ctx, r, st, sv, labels, S) {
    var pl = st.plot;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,250,.78)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,196,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    /* R6: 낮은 가로(740×420·844×390·667×375·568×320)에서 plot.r.h가 60~82로 작아
       제목·평균 이름표·점·축 눈금이 문제 카드와 서로 겹쳤다 — 높이 100 미만은 압축 배치 */
    var compact = r.h < 100;
    var tinyPlot = r.h < 50;
    if (pl.kind === 'strip') {
      if (!compact) mtx(ctx, 'OBSERVATION STRIP · 관측값', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);
      var ax = drawAxisLine(ctx, labels, { x: r.x, y: r.y + (compact ? 4 : 20), w: r.w, h: r.h - (compact ? 14 : 34) }, pl.axis, { ayRatio: 0.7, step: 2, labelEvery: 2 });
      var X = ax.xOf, ay = ax.ay;
      /* 평균선 */
      var mx = X(pl.mean);
      var lineTop = compact ? clamp(r.h * 0.30, 16, 26) : 52;
      var dotDy = compact ? clamp(r.h * 0.18, 8, 16) : 26;
      if (tinyPlot) {
        /* R7: r.h 36 안팎에서 '평균 N' 이름표가 평균선 위로 올라가 판 위 경계(문제 카드 아래)를 넘었다 —
           이름표를 판 왼쪽 위로 옮기고 선·점은 그 아래 띠에만 둔다 */
        lineTop = clamp(r.h * 0.46, 12, 26);
        dotDy = clamp(r.h * 0.28, 7, 16);
      }
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(mx, ay - lineTop); ctx.lineTo(mx, ay + 4);
      ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      if (tinyPlot) ltxt(ctx, labels, '평균 ' + D.fmtNum(pl.mean), r.x + 8, r.y + 10, 8.5, GOLD_D, 800, 'left');
      else ltxt(ctx, labels, '평균 ' + D.fmtNum(pl.mean), clamp(mx, r.x + 30, r.x + r.w - 30), ay - lineTop - (compact ? 3 : 6), compact ? 8.5 : 10, GOLD_D, 800, 'center');
      /* 점 다섯 개 — 같은 값끼리 살짝 부채꼴로 */
      var n = pl.data.length;
      for (var i = 0; i < n; i++) {
        var off = (i - (n - 1) / 2) * 7;
        ctx.beginPath();
        ctx.arc(X(pl.data[i]) + off * 0.5, ay - dotDy - Math.abs(off) * 0.12, compact ? 4.2 : 5, 0, Math.PI * 2);
        ctx.fillStyle = TEAL; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
      }
      if (!compact) ltxt(ctx, labels, '관측값 ' + pl.data.join(', '), r.x + r.w / 2, r.y + r.h - 10, 10, SOFT, 800, 'center');
    } else if (pl.kind === 'box') {
      if (!compact) mtx(ctx, 'BOX WORKBENCH · 상자그림', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);
      /* R7: r.h 36~49에서 ayRatio 0.66 고정과 raise 18px이 상자·다섯 값 이름표를 판 위(문제 카드 경계)로
         밀어 올렸다 — 아래 축 이름표 자리(tickDy)를 먼저 떼고 남는 높이에 상자를 맞추는 압축 배치 */
      var tickDy = tinyPlot ? clamp(r.h * 0.26, 9, 16) : 16;
      var ax2rect = tinyPlot ? { x: r.x, y: r.y, w: r.w, h: r.h } : { x: r.x, y: r.y + (compact ? 4 : 18), w: r.w, h: r.h - (compact ? 14 : 28) };
      var ax2opt = tinyPlot
        ? { ayRatio: (r.h - tickDy - 1) / r.h, step: 2, labelEvery: 2, tickDy: tickDy }
        : { ayRatio: compact ? 0.66 : 0.8, step: 2, labelEvery: 2 };
      var ax2 = drawAxisLine(ctx, labels, ax2rect, pl.axis, ax2opt);
      var X2 = ax2.xOf, ay2 = ax2.ay;
      var raiseB = tinyPlot ? clamp(r.h - tickDy - 11, 7, 28) : (compact ? clamp(r.h * 0.36, 18, 56) : 56);
      var bhB = tinyPlot ? raiseB : (compact ? clamp(r.h * 0.20, 10, 28) : 28);
      drawBoxShape(ctx, X2, ay2, pl.five, { raise: raiseB, bh: bhB, color: sv.revealed ? '#bff2df' : '#ffd66b', edge: sv.revealed ? GREEN_D : '#b38600' });
      /* 다섯 값 표시 */
      var top = ay2 - raiseB;
      var tags = [
        { v: pl.five.min, row: 0 }, { v: pl.five.q1, row: 1 }, { v: pl.five.med, row: 0 },
        { v: pl.five.q3, row: 1 }, { v: pl.five.max, row: 0 }
      ];
      for (var ti = 0; ti < tags.length; ti++) {
        var tx = clamp(X2(tags[ti].v), r.x + 16, r.x + r.w - 16);
        /* R7: 아주 낮은 판(tinyPlot)에서는 상자 높이가 11~25px뿐이라 이름표를 7px로 더 줄이고 1px 올려
           강조 링이 이름표를 덮지 않게 한다 */
        if (tinyPlot) ltxt(ctx, labels, D.fmtNum(tags[ti].v), tx, top - 4, 7, SOFT, 800, 'center');
        else if (compact) ltxt(ctx, labels, D.fmtNum(tags[ti].v), tx, top - 3, 7.5, SOFT, 800, 'center');
        else ltxt(ctx, labels, D.fmtNum(tags[ti].v), tx, top - 6 - (1 - tags[ti].row) * 12, 8.5, SOFT, 800, 'center');
      }
      /* 강조 링 + ? */
      var hx, hy;
      if (pl.highlight === 'boxLeft') { hx = X2(pl.five.q1); hy = top + bhB / 2; }
      else { hx = X2(pl.five.med); hy = top + bhB / 2; }
      if (pl.highlight) {
        var pulse = 0.5 + 0.5 * Math.sin((sv.t || 0) * 4);
        var ringR = tinyPlot ? Math.min(bhB * 0.5 + 1, 12) + pulse * 1.4 : (compact ? 10 + pulse * 2 : 15 + pulse * 3.2);
        ctx.beginPath(); ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fill();
        ctx.strokeStyle = 'rgba(226,87,111,' + (0.65 + pulse * 0.3).toFixed(2) + ')'; ctx.lineWidth = tinyPlot ? 1.9 : 2.4; ctx.stroke();
        ltxt(ctx, labels, '?', hx, hy + 1, tinyPlot ? (bhB < 16 ? 9.5 : 11) : (compact ? 11 : 16), ROSE_D, 900, 'center', 'middle');
        if (S && S.sub && S.sub.wrongs >= 1 && !sv.revealed) {
          /* 한 번 틀리면 정답 자리에 노란 점선 — 2번째에 정답을 보여 준다 */
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.arc(hx, hy, tinyPlot ? ringR + 3 : (compact ? 15 : 22), 0, Math.PI * 2);
          ctx.strokeStyle = '#e0a300'; ctx.lineWidth = 2.4; ctx.stroke();
          ctx.restore();
        }
        if (sv.revealed) {
          ctx.beginPath(); ctx.arc(hx, hy, tinyPlot ? ringR + 1.5 : (compact ? 13 : 19), 0, Math.PI * 2);
          ctx.strokeStyle = GREEN_D; ctx.lineWidth = 2.6; ctx.stroke();
        }
      }
    }
  }

  function drawCorrPlot(ctx, r, st, sv, S) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,250,.78)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,196,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    /* R7: 판 높이 52 미만(568×320 r.h 42, 보스 31)에서는 제목·'도장 자리' 글자가
       STAMP 상자·도장과 겹치고 점 구름이 판 밖으로 나갔다 — 제목을 거두고 상자를 판 높이에 맞춰 채운다.
       R8: 640×360(r.h 52.8)·667×375(58.9)·740×360(53)에서 제목이 남아 있어 도장(폭 140px·높이 ~41px)이
       'POINT-CLOUD RADAR · 산점도'를 덮었다 → 판 높이 64 미만은 같은 압축 배치로 제목을 거두고,
       64 이상은 제목 아래에 도장 상자를 놓고 도장 크기를 그 상자 안에 맞춰 제목을 절대 덮지 않게 한다 */
    var compactCr = r.h < 64;
    if (!compactCr) mtx(ctx, 'POINT-CLOUD RADAR · 산점도', r.x + 10, r.y + 13, 8.5, '#b7a67c', 700);
    var wide = r.w / r.h > 1.45;
    var box = null, srect;
    if (wide) {
      var colW = clamp(r.w * 0.22, 96, 150);
      if (compactCr) {
        box = { x: r.x + 10, y: r.y + 4, w: colW, h: r.h - 8 };
        srect = { x: r.x + colW + 16, y: r.y + 4, w: r.w - colW - 24, h: r.h - 8 };
      } else {
        var areaY = r.y + 19, areaH = r.h - 19 - 6;
        var bh = Math.min(areaH, 60);
        box = { x: r.x + 12, y: areaY + (areaH - bh) / 2, w: colW, h: bh };
        srect = { x: r.x + colW + 12, y: r.y + 6, w: r.w - colW - 20, h: r.h - 10 };
      }
    } else {
      srect = { x: r.x + 2, y: r.y + (compactCr ? 4 : 14), w: r.w - 4, h: r.h - (compactCr ? 8 : 18) };
    }
    var g = scatterGeom(srect);
    drawScatterInner(ctx, g, st.scatter, {});
    if (box) {
      if (!sv.stamp) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        rr(ctx, box.x, box.y, box.w, box.h, 10);
        ctx.strokeStyle = 'rgba(190,176,140,.7)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
        mtx(ctx, 'STAMP', box.x + box.w / 2, box.y + box.h / 2 + 3, 8.5, 'rgba(170,156,120,.8)', 800, 'center', 'middle');
      }
      if (!compactCr && box.y + box.h + 14 <= r.y + r.h - 2) mtx(ctx, '도장 자리', box.x + box.w / 2, box.y + box.h + 13, 8, 'rgba(170,156,120,.8)', 700, 'center');
    }
    var cx = box ? box.x + box.w / 2 : g.cx;
    /* 도장도 판 높이 안에 들어오게 — 낮은 판에서 19px 도장(높이 41px)이 판 위 문제 카드·아래 카드로 삐져나왔다.
       R8: 제목이 있는 판은 제목 아래 상자 높이(box.h) 안에도 들어오게 상한을 하나 더 건다(긴 이름표의 기울어진 폭 포함) */
    var szMax = Math.min((r.h - 6) / 2.8, box ? (box.h - 3) / 2.5 : 99);
    var sz = Math.min(clamp(r.w * 0.058, 12, 19), Math.max(8.5, szMax));
    var cy0 = box ? box.y + box.h / 2 : g.cy;
    var cy = box ? clamp(cy0, r.y + sz * 1.35 + 1, r.y + r.h - sz * 1.35 - 1) : cy0;
    if (sv.stamp) {
      var t = clamp((S.t - sv.stamp.at) / 0.22, 0, 1);
      var fade = sv.stamp.ok ? 1 : clamp(1 - (S.t - sv.stamp.at - 0.7) / 0.35, 0, 1);
      if (fade > 0) {
        drawStampMark(ctx, cx, cy, sv.stamp.label, { ok: sv.stamp.ok, t: t, fade: fade * 0.94, size: sz });
      }
      if (!sv.stamp.ok && S.t - sv.stamp.at > 1.1 && sv.reveal) {
        var t2 = clamp((S.t - sv.stamp.at - 1.1) / 0.22, 0, 1);
        drawStampMark(ctx, cx, cy, sv.revealLabel, { ok: true, t: t2, fade: 0.94, size: sz });
      }
    }
  }

  function drawVerdictPlot(ctx, r, st, sv, S, labels) {
    /* 보고서 용지 */
    blit(ctx, 'vplot', r.x - 16, r.y - 14, r.w + 32, r.h + 30, function (g) {
      g.save();
      shadow(g, 'rgba(120,90,10,.14)', 8, 3);
      rr(g, r.x, r.y, r.w, r.h, Math.min(15, r.w * 0.045));
      var gp = g.createLinearGradient(0, r.y, 0, r.y + r.h);
      gp.addColorStop(0, '#fffdf8'); gp.addColorStop(1, '#fff6e4');
      g.fillStyle = gp; g.fill();
      noShadow(g);
      g.strokeStyle = '#ecd9ae'; g.lineWidth = 1.5; g.stroke();
      g.restore();
    });
    /* R7: 낮은 가로 판(568×320 31~42 · 640×360 보스 35.6 · 667×375 보스 41.9 · 844×390 보스 48.5)에서
       제목이 문장 첫 줄과 겹치고, 미니 산점도가 그려지지 않았으며, 20px 도장(높이 43px)이 판 밖으로 넘쳤다.
       52 미만은 제목을 거두고 문장을 위로 올린 압축 배치, 그보다 큰 판은 문장을 제목 아래로 내려 겹침을 없앤다 */
    var compactV = r.h < 52;
    if (!compactV) mtx(ctx, 'OBSERVATION REPORT · 검증 요청', r.x + 10, r.y + 14, 8.5, '#b7a67c', 700);
    /* 미니 산점도 (왼쪽) */
    var scatterW = compactV ? Math.min(r.w * 0.40, Math.max(26, r.h - 8)) : Math.min(r.w * 0.40, r.h * 0.78);
    var sr = compactV
      ? { x: r.x + 6, y: r.y + 3, w: scatterW, h: Math.min(r.h - 8, scatterW + 6) }
      : { x: r.x + 8, y: r.y + 20, w: scatterW, h: Math.min(r.h - 24, scatterW + 6) };
    if (sr.h > 20) {
      var g = scatterGeom(sr);
      ctx.save();
      ctx.strokeStyle = 'rgba(220,210,186,.6)'; ctx.lineWidth = 1;
      for (var k = 2; k <= 8; k += 2) {
        ctx.beginPath(); ctx.moveTo(g.px(0), g.py(k)); ctx.lineTo(g.px(10), g.py(k)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(g.px(k), g.py(0)); ctx.lineTo(g.px(k), g.py(10)); ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(g.px(0), g.py(10) - 3); ctx.lineTo(g.px(0), g.py(0)); ctx.lineTo(g.px(10) + 3, g.py(0));
      ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.5; ctx.stroke();
      var pts = D.SCATTERS[st.scatter] || D.SCATTERS.up;
      for (var i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(g.px(pts[i][0]), g.py(pts[i][1]), Math.max(1.8, g.cell * 0.034), 0, Math.PI * 2);
        ctx.fillStyle = '#2f9fa0'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1; ctx.stroke();
      }
      if (sr.h >= 70) mtx(ctx, '점 구름', sr.x + 4, sr.y + 10, 8, '#b3a37c', 700);
    }
    /* 문장 (오른쪽) */
    var tx = r.x + 16 + scatterW;
    var tw = r.w - scatterW - 26;
    var fs = clamp(Math.min(tw * 0.072, r.h * 0.105), 10.5, 15);
    var lines = wrapLines(ctx, st.claim, tw - 8, fs, 900);
    if (compactV) {
      for (; fs > 8.5; fs -= 0.5) { lines = wrapLines(ctx, st.claim, tw - 8, fs, 900); if (lines.length <= 1) break; }
      lines = wrapLines(ctx, st.claim, tw - 8, fs, 900).slice(0, 2);
    }
    var ly = compactV ? r.y + r.h * 0.34 : Math.max(r.y + r.h * 0.30, r.y + 16 + fs * 0.86 + 1);
    for (var li = 0; li < lines.length && li < 3; li++) {
      ltxt(ctx, labels, lines[li], tx + 2, ly + li * fs * 1.24, fs, INK, 900);
    }
    var subY = ly + Math.min(3, lines.length) * fs * 1.24 + 6;
    if (subY + 3 <= r.y + r.h) ltxt(ctx, labels, '이 문장은 사실일까, 위조일까?', tx + 2, subY, clamp(fs * 0.72, 8.5, 10.5), DIM, 700);
    /* 도장 임프린트 */
    if (sv.stamp) {
      var t = clamp((S.t - sv.stamp.at) / 0.22, 0, 1);
      var fade = sv.stamp.ok ? 1 : clamp(1 - (S.t - sv.stamp.at - 0.7) / 0.35, 0, 1);
      var cx = r.x + r.w * (compactV ? 0.80 : 0.64);
      var sz = Math.min(clamp(r.w * 0.062, 12, 20), Math.max(9, (r.h - 6) / 2.8));
      var cyV0 = r.y + r.h * (compactV ? 0.56 : 0.74);
      var cy = compactV ? cyV0 : clamp(cyV0, r.y + sz * 1.35 + 1, r.y + r.h - sz * 1.35 - 1);
      if (fade > 0 && sv.stamp) {
        drawStampMark(ctx, cx, cy, sv.stamp.label, { ok: sv.stamp.ok, t: t, fade: fade * 0.94, size: sz });
      }
      if (!sv.stamp.ok && S.t - sv.stamp.at > 1.1 && sv.revealLabel) {
        var t2 = clamp((S.t - sv.stamp.at - 1.1) / 0.22, 0, 1);
        drawStampMark(ctx, cx, cy, sv.revealLabel, { ok: true, t: t2, fade: 0.94, size: sz });
      }
    }
  }

  function drawPickCard(ctx, pr, opt, i, sv, st, labels) {
    var state = 'idle';
    if (sv.pick === i) state = sv.phase === 'ok' ? 'ok' : (sv.phase === 'bad' ? 'bad' : 'idle');
    if (sv.phase !== 'idle' && opt.ok) state = 'ok';
    if (sv.revealed && opt.ok) state = 'ok';
    drawPlateBase(ctx, pr, opt.label, i, state, labels, null);
  }

  function drawStampCard(ctx, pr, opt, i, sv, st, labels) {
    var state = 'idle';
    if (sv.pick === i) state = sv.phase === 'ok' ? 'ok' : (sv.phase === 'bad' ? 'bad' : 'idle');
    if ((sv.phase !== 'idle' || sv.revealed) && opt.ok) state = 'ok';
    drawPlateBase(ctx, pr, opt.label, i, state, labels, { stamp: true });
  }

  function drawPlateBase(ctx, pr, label, i, state, labels, style) {
    var lift = state === 'ok' ? -1 : 0;
    ctx.save();
    ctx.translate(0, lift);
    blit(ctx, 'plate:' + state + ':' + ((style && style.stamp) ? 1 : 0), pr.x - 4, pr.y - 4, pr.w + 8, pr.h + 10, function (g) {
      var stampStyle = !!(style && style.stamp);
      g.save();
      if (state === 'ok' || state === 'bad') {
        g.shadowColor = state === 'ok' ? 'rgba(47,159,128,.35)' : 'rgba(194,58,85,.30)';
        g.shadowBlur = 14; g.shadowOffsetY = 5;
      } else {
        g.shadowColor = 'rgba(120,90,10,.14)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
      }
      rr(g, pr.x, pr.y, pr.w, pr.h, Math.min(15, pr.h * 0.24));
      var gr = g.createLinearGradient(0, pr.y, 0, pr.y + pr.h);
      if (state === 'ok') { gr.addColorStop(0, '#effdf7'); gr.addColorStop(1, '#d8f7ea'); }
      else if (state === 'bad') { gr.addColorStop(0, '#fff5f7'); gr.addColorStop(1, '#ffe3e9'); }
      else if (stampStyle) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#fff6e2'); }
      else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#fff9ec'); }
      g.fillStyle = gr; g.fill();
      noShadow(g);
      g.strokeStyle = state === 'ok' ? '#5fcfae' : (state === 'bad' ? '#f292a5' : (stampStyle ? '#e9c98a' : '#ecd9ae'));
      g.lineWidth = state === 'idle' ? 1.7 : 2.2;
      g.stroke();
      g.restore();
    });
    ctx.restore();

    var key = String(i + 1);
    /* R8: 아주 낮은 고르기 카드(568×320 보스 25px·640×360 보스 27px)에서 번호 배지와 10px 글자가
       카드를 꽉 채워 읽기 어려웠다 — 작은 카드는 배지를 줄이고 글자를 키워 카드 높이에 맞춘다 */
    var tinyCard = pr.h < 40;
    var ks = clamp(pr.h * 0.24, tinyCard ? 11 : 13, 18);
    var kx = pr.x + (tinyCard ? 6 : 8), ky = pr.y + (tinyCard ? 6 : 8);
    ctx.save();
    rr(ctx, kx, ky, ks, ks, ks * 0.32);
    ctx.fillStyle = state === 'ok' ? '#c9f2e2' : (state === 'bad' ? '#ffd3dd' : '#fff3d0');
    ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#f6a9b7' : '#f0d89a');
    ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    mtx(ctx, key, kx + ks / 2, ky + ks / 2 + 0.5, ks * 0.62, state === 'ok' ? GREEN_D : (state === 'bad' ? ROSE_D : '#8a6100'), 900, 'center', 'middle');

    /* 도장 테두리 (상관 판정 카드) */
    if (style && style.stamp) {
      ctx.save();
      ctx.setLineDash([5, 3]);
      rr(ctx, pr.x + 5, pr.y + 5, pr.w - 10, pr.h - 10, Math.min(11, pr.h * 0.18));
      ctx.strokeStyle = state === 'ok' ? 'rgba(63,175,140,.7)' : (state === 'bad' ? 'rgba(226,87,111,.6)' : 'rgba(200,170,110,.65)');
      ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
    }

    /* 라벨 — 카드 안에 맞춰 줄바꿈 */
    var pad = Math.min(10, pr.w * 0.07);
    var maxW = pr.w - pad * 2;
    var areaTop = pr.y + pr.h * (tinyCard ? 0.08 : 0.30), areaH = pr.h * (tinyCard ? 0.86 : 0.66);
    var fs = tinyCard ? clamp(Math.min(pr.h * 0.42, pr.w * 0.15), 10, 13.5) : clamp(Math.min(pr.h * 0.27, pr.w * 0.15), 10, 15.5);
    var lines;
    for (; fs > 8; fs -= 0.5) {
      lines = wrapLines(ctx, label, maxW, fs, 900);
      if (lines.length * fs * 1.18 <= areaH) break;
    }
    lines = wrapLines(ctx, label, maxW, fs, 900);
    var totH = lines.length * fs * 1.16;
    var ty = areaTop + areaH / 2 - totH / 2 + fs * 0.92;
    var col = state === 'ok' ? GREEN_D : (state === 'bad' ? ROSE_D : INK);
    for (var li = 0; li < lines.length; li++) {
      ltxt(ctx, labels, lines[li], pr.x + pr.w / 2, ty + li * fs * 1.16, fs, col, 900, 'center');
    }
  }

  function drawComparePanel(ctx, pr, st, sv, i, S, labels) {
    var grp = st.groups[i];
    var state = 'idle';
    if (sv.pick === i) state = sv.phase === 'ok' ? 'ok' : (sv.phase === 'bad' ? 'bad' : 'idle');
    if ((sv.phase !== 'idle' || sv.revealed) && st.answer === i) state = 'ok';
    blit(ctx, 'cmp:' + state, pr.x - 4, pr.y - 4, pr.w + 8, pr.h + 10, function (g2) {
      g2.save();
      if (state === 'ok' || state === 'bad') {
        g2.shadowColor = state === 'ok' ? 'rgba(47,159,128,.35)' : 'rgba(194,58,85,.28)';
        g2.shadowBlur = 14; g2.shadowOffsetY = 5;
      } else { g2.shadowColor = 'rgba(120,90,10,.14)'; g2.shadowBlur = 8; g2.shadowOffsetY = 4; }
      rr(g2, pr.x, pr.y, pr.w, pr.h, Math.min(15, pr.h * 0.2));
      var grd = g2.createLinearGradient(0, pr.y, 0, pr.y + pr.h);
      if (state === 'ok') { grd.addColorStop(0, '#f0fdf8'); grd.addColorStop(1, '#d9f7eb'); }
      else if (state === 'bad') { grd.addColorStop(0, '#fff6f8'); grd.addColorStop(1, '#ffe4ea'); }
      else { grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#fff9ec'); }
      g2.fillStyle = grd; g2.fill();
      noShadow(g2);
      g2.strokeStyle = state === 'ok' ? '#5fcfae' : (state === 'bad' ? '#f292a5' : '#ecd9ae');
      g2.lineWidth = state === 'idle' ? 1.7 : 2.2; g2.stroke();
      g2.restore();
    });

    var headFs = clamp(pr.h * 0.16, 11, 15);
    var hm = measure(ctx, grp.name, headFs, 900) + 22;
    txt(ctx, grp.name, pr.x + 10, pr.y + headFs + 7, headFs, state === 'ok' ? GREEN_D : (state === 'bad' ? ROSE_D : INK), 900);
    /* R6: 아주 낮은 판(568×320, pr.h 62)에서는 둘째 머리글·띠 이름표가 점과 겹쳐 둘째 줄을 거둔다 */
    var compactC = pr.h < 80;
    if (!compactC) ltxt(ctx, labels, '평균 ' + grp.mean + ' · 표준편차 ' + grp.sd, pr.x + 14 + hm, pr.y + headFs + 5, clamp(headFs * 0.72, 8.5, 10.5), SOFT, 700);
    /* key 번호 */
    var ks = clamp(pr.h * 0.17, 13, 18);
    ctx.save(); rr(ctx, pr.x + pr.w - ks - 8, pr.y + 7, ks, ks, ks * 0.32);
    ctx.fillStyle = state === 'ok' ? '#c9f2e2' : (state === 'bad' ? '#ffd3dd' : '#fff3d0'); ctx.fill();
    ctx.strokeStyle = state === 'ok' ? '#7fd9c2' : (state === 'bad' ? '#f6a9b7' : '#f0d89a'); ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    mtx(ctx, String(i + 1), pr.x + pr.w - ks / 2 - 8, pr.y + 7 + ks / 2 + 0.5, ks * 0.62, state === 'ok' ? GREEN_D : (state === 'bad' ? ROSE_D : '#8a6100'), 900, 'center', 'middle');

    /* 점 구름 (가로 점 띠) */
    var ax0 = pr.x + 16, ax1 = pr.x + pr.w - 16;
    var ay = pr.y + pr.h - clamp(pr.h * 0.26, 20, 30);
    var axis = st.axis || [55, 85];
    function X(v) { return ax0 + (v - axis[0]) / (axis[1] - axis[0]) * (ax1 - ax0); }
    ctx.beginPath(); ctx.moveTo(ax0 - 4, ay); ctx.lineTo(ax1 + 4, ay);
    ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.6; ctx.stroke();
    /* 축 눈금 (양 끝과 평균) */
    [axis[0], axis[1]].forEach(function (v) {
      var x = X(v);
      ctx.beginPath(); ctx.moveTo(x, ay - 3); ctx.lineTo(x, ay + 3); ctx.strokeStyle = '#c9bd9c'; ctx.lineWidth = 1.1; ctx.stroke();
      mtx(ctx, String(v), x, ay + 14, 7.8, '#9a8c66', 700, 'center');
    });
    /* 평균선 */
    var mx = X(grp.mean);
    /* 흩어짐 띠 — 평균 ± 표준편차 구간을 옅게 칠해 두 반의 폭을 눈으로 보여 준다.
       R6: 낮은 판(568×320, pr.h 62)에서는 띠·이름표가 머리글·점과 겹쳐 띠를 거둔다 */
    var showBand = pr.h >= 80;
    var bandTop = pr.y + clamp(pr.h * 0.24, 30, 70);
    var bx0 = Math.max(pr.x + 8, X(grp.mean - grp.sd)), bx1 = Math.min(pr.x + pr.w - 8, X(grp.mean + grp.sd));
    if (showBand && bx1 > bx0 + 4) {
      ctx.save();
      ctx.fillStyle = state === 'ok' ? 'rgba(47,159,160,.14)' : (state === 'bad' ? 'rgba(226,87,111,.09)' : 'rgba(47,159,160,.09)');
      rr(ctx, bx0, bandTop, bx1 - bx0, Math.max(8, ay - bandTop), Math.min(10, (bx1 - bx0) * 0.08));
      ctx.fill();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = state === 'ok' ? 'rgba(31,149,128,.55)' : (state === 'bad' ? 'rgba(226,87,111,.5)' : 'rgba(47,159,160,.42)');
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(bx0, bandTop); ctx.lineTo(bx0, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx1, bandTop); ctx.lineTo(bx1, ay); ctx.stroke();
      ctx.restore();
      ltxt(ctx, labels, '평균 ± 표준편차', clamp((bx0 + bx1) / 2, pr.x + 56, pr.x + pr.w - 56), bandTop + 11, clamp(headFs * 0.66, 8, 9.5), state === 'ok' ? GREEN_D : '#2f7f80', 700, 'center');
    }
    ctx.save(); ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(mx, ay - clamp(pr.h * 0.40, compactC ? 9 : 26, 46)); ctx.lineTo(mx, ay + 3);
    ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
    /* 점 — 값 위치에, 겹치면 위로 층층이 */
    var used = {};
    for (var di = 0; di < grp.data.length; di++) {
      var v = grp.data[di];
      var lay = used[v] || 0; used[v] = lay + 1;
      var px = X(v), py = ay - (showBand ? 9 : (compactC ? 5 : 7)) - lay * clamp(pr.h * 0.034, compactC ? 4 : (showBand ? 8.5 : 5), 10.5);
      ctx.beginPath(); ctx.arc(px, py, Math.max(compactC ? 2.6 : 2.8, Math.min(4.5, pr.h * 0.034)), 0, Math.PI * 2);
      ctx.fillStyle = state === 'ok' ? TEAL_D : (state === 'bad' ? ROSE : '#2f9fa0'); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    /* 정답 표시 — R7: 낮은 판(compactC)에서는 아래쪽 축 이름표 '85'와 겹쳐 머리글 줄 오른쪽(키 상자 앞)으로 옮긴다 */
    if ((sv.phase !== 'idle' || sv.revealed) && st.answer === i) {
      if (compactC) ltxt(ctx, labels, '더 흩어짐 ✓', pr.x + pr.w - ks - 14, pr.y + headFs + 7, clamp(headFs * 0.78, 9, 11.5), GREEN_D, 900, 'right');
      else ltxt(ctx, labels, '더 흩어짐 ✓', pr.x + pr.w - 10, pr.y + pr.h - 8, clamp(headFs * 0.78, 9, 11.5), GREEN_D, 900, 'right');
    }
  }

  /* ================================================================ SPARKS */
  function drawSparks(ctx, parts) {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var k = p.t / p.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.6, p.r * (1 - k * 0.5)), 0, Math.PI * 2);
      ctx.fillStyle = p.color || '#ffc53d';
      ctx.fill();
      ctx.restore();
    }
  }

  /* ================================================================ TITLE */
  function drawTitle(ctx, w, h, t) {
    var s = Math.min(w, h);
    ctx.clearRect(0, 0, w, h);
    /* 카드 배경 */
    ctx.save();
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fffdf2'); g.addColorStop(0.6, '#fff7dc'); g.addColorStop(1, '#ffefc2');
    rr(ctx, 4, 4, w - 8, h - 8, Math.min(22, w * 0.07));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#ffe0a8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    var cyc = (t % 12) / 4;          /* 0~3 */
    var phase = Math.floor(cyc);
    var p = cyc - phase;
    var fadeIn = Math.min(1, p / 0.18);
    var fadeOut = Math.min(1, (1 - p) / 0.12);

    ctx.save();
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    var pad = s * 0.10;
    if (phase === 0) {
      /* 편차 막대 · 평균선 */
      var x0 = pad, x1 = w - pad, y0 = pad + s * 0.06, y1 = h - pad - s * 0.04;
      var hi = 12;
      function Y(v) { return y1 - v / hi * (y1 - y0); }
      var data = [2, 4, 6, 8, 10];
      var mean = lerp(5.2, 6, ease(Math.min(1, p / 0.45)));
      var colW = (x1 - x0) / data.length;
      for (var i = 0; i < data.length; i++) {
        var cx = x0 + colW * (i + 0.5);
        var ym = Y(mean), yv = Y(data[i]);
        var top = Math.min(ym, yv), bot = Math.max(ym, yv);
        var bw = Math.min(16, colW * 0.36);
        if (Math.abs(data[i] - mean) > 0.05) {
          rr(ctx, cx - bw / 2, top, bw, Math.max(2, bot - top), 5);
          ctx.fillStyle = data[i] > mean ? '#2f9fa0' : '#e2707f';
          ctx.fill();
        }
        ctx.beginPath(); ctx.arc(cx, yv, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#fffdf4'; ctx.fill();
        ctx.strokeStyle = '#b38600'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.save(); ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x0 - 8, Y(mean)); ctx.lineTo(x1 + 8, Y(mean));
      ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.arc(x1 + 6, Y(mean), 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffc53d'; ctx.fill(); ctx.strokeStyle = '#b38600'; ctx.lineWidth = 1.5; ctx.stroke();
      txt(ctx, '평균선', w / 2, h - pad * 0.42, s * 0.062, '#a87600', 900, 'center');
    } else if (phase === 1) {
      /* 상자그림 */
      var bx0 = pad, bx1 = w - pad;
      var ay = h * 0.62;
      var axis = [0, 9];
      function X(v) { return bx0 + (v) / 9 * (bx1 - bx0); }
      ctx.beginPath(); ctx.moveTo(bx0 - 4, ay); ctx.lineTo(bx1 + 4, ay);
      ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.8; ctx.stroke();
      var five = { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 };
      var prog = ease(clamp(p / 0.5, 0, 1));
      var top2 = ay - 42, bh = 26, midY = top2 + bh / 2;
      ctx.beginPath(); ctx.moveTo(X(five.min), midY); ctx.lineTo(lerp(X(five.min), X(five.q1), prog), midY);
      ctx.strokeStyle = '#b38600'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(five.q3), midY); ctx.lineTo(lerp(X(five.q3), X(five.max), prog), midY);
      ctx.strokeStyle = '#b38600'; ctx.lineWidth = 2; ctx.stroke();
      var bw2 = Math.max(2, (X(five.q3) - X(five.q1)) * prog);
      rr(ctx, X(five.q1), top2, bw2, bh, 5);
      ctx.fillStyle = '#ffd66b'; ctx.fill(); ctx.strokeStyle = '#b38600'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(five.med), top2 + 2); ctx.lineTo(X(five.med), top2 + bh - 2);
      ctx.strokeStyle = '#8a4a00'; ctx.lineWidth = 3; ctx.stroke();
      for (var d = 1; d <= 8; d++) {
        ctx.beginPath(); ctx.arc(X(d), ay - 14, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#3f9be0'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      }
      txt(ctx, '다섯 수 상자그림', w / 2, h - pad * 0.42, s * 0.062, '#a87600', 900, 'center');
    } else {
      /* 산점도 + 도장 */
      var gx0 = pad + s * 0.02, gy1 = h * 0.78, side = Math.min(w - pad * 2, h * 0.60);
      function SX(x) { return gx0 + x / 10 * side; }
      function SY(y) { return gy1 - y / 10 * side; }
      ctx.beginPath(); ctx.moveTo(SX(0), SY(10) - 4); ctx.lineTo(SX(0), SY(0)); ctx.lineTo(SX(10) + 4, SY(0));
      ctx.strokeStyle = '#a99a76'; ctx.lineWidth = 1.8; ctx.stroke();
      var pts = D.SCATTERS.up;
      var show = Math.min(pts.length, Math.floor(p * 3 * pts.length) + 2);
      for (var pi = 0; pi < pts.length; pi++) {
        var a = clamp((p * 3) - pi / pts.length * 0.9, 0, 1);
        if (a <= 0) continue;
        ctx.beginPath(); ctx.arc(SX(pts[pi][0]), SY(pts[pi][1]), Math.max(2.4, s * 0.017), 0, Math.PI * 2);
        ctx.fillStyle = '#2f9fa0'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      }
      if (p > 0.45) {
        var tk = clamp((p - 0.45) / 0.15, 0, 1);
        var sc = lerp(1.6, 1, ease(tk));
        ctx.save();
        ctx.translate(w * 0.60, h * 0.38); ctx.rotate(-0.1); ctx.scale(sc, sc);
        ctx.globalAlpha = 0.92 * tk;
        var lw = measure(ctx, '양의 상관관계', s * 0.055, 900) + 28;
        rr(ctx, -lw / 2, -s * 0.07, lw, s * 0.14, 8);
        ctx.fillStyle = 'rgba(230,251,240,.88)'; ctx.fill();
        ctx.strokeStyle = '#1f8f6e'; ctx.lineWidth = 2.4; ctx.stroke();
        txt(ctx, '양의 상관관계', 0, 1, s * 0.055, '#1f8f6e', 900, 'center', 'middle');
        ctx.restore();
      }
      txt(ctx, '점 구름 · 상관 판정 도장', w / 2, h - pad * 0.42, s * 0.062, '#a87600', 900, 'center');
    }
    ctx.restore();

    /* 위에 흩날리는 점 */
    for (var k = 0; k < 8; k++) {
      var px = ((k * 131 + 47) % 100) / 100 * w;
      var py = ((t * 10 + k * 37) % 100) / 100 * h;
      ctx.beginPath();
      ctx.arc(px, py, 1.2 + (k % 2), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,197,61,.28)';
      ctx.fill();
    }
  }

  /* ====================================================== 리포트 미니 그림 */
  function miniChartSVG(item, idx) {
    var inner = '';
    if (item.kind === 'box') {
      var f = item.five;
      var lo = Math.min(f.min, f.q1) - 0.8, hi = f.max + 0.8;
      function BX(v) { return 8 + (v - lo) / (hi - lo) * 84; }
      var midY = 26;
      inner += '<line x1="' + (BX(f.min) - 3).toFixed(1) + '" y1="' + midY + '" x2="' + (BX(f.max) + 3).toFixed(1) + '" y2="' + midY + '" stroke="#b38600" stroke-width="1.6"/>';
      inner += '<line x1="' + BX(f.min).toFixed(1) + '" y1="19" x2="' + BX(f.min).toFixed(1) + '" y2="33" stroke="#b38600" stroke-width="2"/>';
      inner += '<line x1="' + BX(f.max).toFixed(1) + '" y1="19" x2="' + BX(f.max).toFixed(1) + '" y2="33" stroke="#b38600" stroke-width="2"/>';
      inner += '<rect x="' + BX(f.q1).toFixed(1) + '" y="15" width="' + Math.max(2, BX(f.q3) - BX(f.q1)).toFixed(1) + '" height="22" rx="3" fill="#ffd66b" stroke="#b38600" stroke-width="1.6"/>';
      inner += '<line x1="' + BX(f.med).toFixed(1) + '" y1="16" x2="' + BX(f.med).toFixed(1) + '" y2="36" stroke="#8a4a00" stroke-width="2.2"/>';
      inner += '<text x="50" y="54" font-size="8" font-weight="800" fill="#7d8da6" text-anchor="middle" font-family="sans-serif">중앙값 ' + D.fmtNum(f.med) + '</text>';
    } else if (item.kind === 'scatter') {
      var pts = D.SCATTERS[item.trend] || D.SCATTERS.up;
      inner += '<line x1="8" y1="8" x2="8" y2="42" stroke="#c9bd9c" stroke-width="1.2"/>';
      inner += '<line x1="8" y1="42" x2="92" y2="42" stroke="#c9bd9c" stroke-width="1.2"/>';
      for (var i = 0; i < pts.length; i++) {
        var px = 8 + pts[i][0] / 10 * 82, py = 42 - pts[i][1] / 10 * 34;
        inner += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="1.9" fill="#2f9fa0"/>';
      }
    } else if (item.kind === 'dot') {
      var gs = item.groups;
      for (var gi = 0; gi < 2; gi++) {
        var cy = gi === 0 ? 17 : 33;
        inner += '<text x="6" y="' + (cy + 3) + '" font-size="7" font-weight="800" fill="#4f6484" font-family="sans-serif">' + esc(gs[gi].name) + '</text>';
        inner += '<line x1="24" y1="' + (cy + 8) + '" x2="94" y2="' + (cy + 8) + '" stroke="#e2d8be" stroke-width="1"/>';
        var sd = gs[gi].sd;
        var n = 8;
        /* 표준편차에 비례하되 viewBox(0~100) 밖으로 나가지 않게: 가장 큰 sd(9)가 ±35px, sd×1.25 간격을 4.2~10px로 묶는다.
           예전처럼 sd×2 간격을 쓰면 sd 8·9에서 점이 양 끝(3·115px)으로 잘려 나갔다 */
        var step = Math.min(10, Math.max(4.2, sd * 1.25));
        for (var di = 0; di < n; di++) {
          var off = (di - (n - 1) / 2) * step;
          var dx = 59 + off;
          inner += '<circle cx="' + dx.toFixed(1) + '" cy="' + (cy + 3) + '" r="1.8" fill="#2f9fa0"/>';
        }
      }
    }
    return '<div class="rep-chart-item">' +
      '<svg viewBox="0 0 100 60" aria-hidden="true">' +
        '<rect x="1" y="1" width="98" height="58" rx="8" fill="#fffdf6" stroke="#f2e6c8" stroke-width="1"/>' +
        inner +
      '</svg>' +
      '<span class="rq">' + esc(item.label || '') + '</span>' +
      '<span class="rn">' + (idx + 1) + '번째</span>' +
    '</div>';
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------- exports */
  function valueFromY(y) {
    var c = GEO.chart;
    if (!c) return 0;
    var g = c.g;
    var v = g.Yinv(y);
    var unit = c.unit || 1;
    v = Math.round(v / unit) * unit;
    return clamp(v, c.lo, c.hi);
  }
  function dialFromX(x) {
    var gz = GEO.gauge;
    if (!gz) return 0;
    var k = clamp((x - gz.x0) / Math.max(1, gz.x1 - gz.x0), 0, 1);
    var v = gz.min + k * (gz.max - gz.min);
    v = Math.round(v / gz.step) * gz.step;
    return clamp(v, gz.min, gz.max);
  }
  function iqrSnapAt(x) {
    var q = GEO.iqr;
    if (!q) return 0;
    var best = 0, bd = 1e9;
    for (var i = 0; i < q.xs.length; i++) {
      var d = Math.abs(q.xs[i] - x);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  global.Art7 = {
    load: load,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader, layout: layout,
    drawProblemCard: drawProblemCard, drawBossStrip: drawBossStrip,
    drawBalance: drawBalance, drawDevsum: drawDevsum, drawTower: drawTower,
    drawFive: drawFive, drawIqr: drawIqr, drawPlates: drawPlates,
    drawSparks: drawSparks, drawTitle: drawTitle,
    miniChartSVG: miniChartSVG,
    valueFromY: valueFromY, dialFromX: dialFromX, iqrSnapAt: iqrSnapAt,
    canPlace: canPlace,
    txt: txt, rr: rr, clamp: clamp
  };
})(window);
