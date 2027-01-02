/* ==========================================================================
   arcade/g2/unit4-system/js/art.js — 「가감법 해독 관제소 · 교점 봉인」 그래픽
   · 크림·농금 관제실의 이중 레일 ①·② 와 소거 슬롯
   · 식 카드 · 스케일 복제본(×2/×3) · 대입 슬롯 · 교점 그래프
   · 레일 검문관(보스) · 해독관(플레이어) 스프라이트
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#b38600', SKY = '#4dabf7';
  var MINT = '#2fbfa0', MINT_D = '#1f8f78', ROSE = '#e2576f', VIOLET = '#8b7cf0';
  var BRASS = '#c9a227', CREAM = '#fffdf4';

  var IMG = { wide: null, tall: null, operator: null, boss: null, loaded: 0, total: 4 };
  /* 화면 크기에 따른 글자·요소 배율 (layout() 이 매 프레임 갱신) */
  var K = 1;

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['operator', 'spr/operator.webp'], ['boss', 'spr/rail-boss.webp']
    ];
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
  function measure(ctx, s, size, weight, mono) {
    ctx.font = (weight || 700) + ' ' + Math.max(6, size) + 'px ' + (mono ? MONO : SANS);
    return ctx.measureText(s).width;
  }
  function shadow(ctx, color, blur, offY) {
    ctx.shadowColor = color || 'rgba(31,71,110,.18)';
    ctx.shadowBlur = blur === undefined ? 14 : blur;
    ctx.shadowOffsetY = offY === undefined ? 5 : offY;
  }
  function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  function cover(ctx, img, w, h) {
    if (!img || !img.width || !img.complete) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }

  /* 연립방정식 — 두 식을 왼쪽 중괄호로 묶어 그린다 */
  var VAR_RE = /([xy])/;
  function drawSystem(ctx, r, sys, o) {
    o = o || {};
    ctx.save();
    var e1 = fmtEq(sys.e1), e2 = fmtEq(sys.e2);
    var two = true;
    var fs = Math.min(r.h * (two ? 0.30 : 0.44), r.w * 0.14, o.max || 26);
    var braceW = Math.max(9, fs * 0.55);
    var lineH = fs * 1.42;
    var midY = r.y + r.h / 2;
    var y1 = midY - lineH * 0.52, y2 = midY + lineH * 0.52;

    /* 중괄호 */
    var bx = r.x + braceW * 0.2;
    ctx.strokeStyle = o.brace || 'rgba(34,49,74,.55)';
    ctx.lineWidth = Math.max(1.6, fs * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + braceW * 0.75, y1 - fs * 0.72);
    ctx.quadraticCurveTo(bx, y1 - fs * 0.15, bx + braceW * 0.30, midY);
    ctx.quadraticCurveTo(bx, y2 + fs * 0.15, bx + braceW * 0.75, y2 + fs * 0.72);
    ctx.stroke();

    var tx = bx + braceW * 0.95;
    var maxW = r.w - (tx - r.x) - 4;
    var s1 = fit(ctx, e1, maxW, fs, 900, true), s2 = fit(ctx, e2, maxW, fs, 900, true);
    fs = Math.min(s1, s2);
    drawEqLine(ctx, e1, tx, y1, fs, o, 0);
    drawEqLine(ctx, e2, tx, y2, fs, o, 1);
    ctx.restore();
    return fs;
  }
  /* mono=true 이면 실제로 그릴 글꼴(MONO)로 폭을 잰다 — 예전에는 늘 SANS로 재서
     레일의 식(2x + 3y = 12)처럼 MONO로 그려지는 글자의 실제 폭과 어긋났다 */
  function fit(ctx, s, maxW, size, weight, mono) {
    var z = size;
    while (z > 8 && measure(ctx, s, z, weight, mono) > maxW) z -= 0.5;
    return z;
  }
  function fmtEq(e) {
    if (e.a === 0 && e.b === 0) return '0 = ' + (e.c === 0 ? '0' : e.c);
    var s = '';
    if (e.a !== 0) s += (e.a === 1 ? 'x' : e.a === -1 ? '−x' : (e.a < 0 ? '−' : '') + Math.abs(e.a) + 'x');
    if (e.b !== 0) {
      if (s) s += e.b > 0 ? ' + ' : ' − ';
      else if (e.b < 0) s += '−';
      s += (Math.abs(e.b) === 1 ? '' : Math.abs(e.b)) + 'y';
    }
    return s + ' = ' + (e.c < 0 ? '−' + Math.abs(e.c) : e.c);
  }
  /* 식 한 줄 — 좌변만 금색/강조 처리 */
  function drawEqLine(ctx, s, x, y, size, o, idx) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var parts = String(s).split('=');
    var left = parts[0], right = parts[1] || '';
    var wl = measure(ctx, left, size, 900, true);
    var we = measure(ctx, ' = ', size, 900, true);
    var total = wl + we + (!o.center ? 0 : 0);
    var col = (o.center ? total : 0);
    var startX = o.center ? (x - (total) / 2) : x;
    ctx.font = '900 ' + size + 'px ' + MONO;
    ctx.fillStyle = o.lineColor || INK;
    if (o.hiVar === (idx === 0 ? 'e1' : 'e2')) {
      /* 특정 식 강조 */
    }
    /* 왼쪽 변 글자 단위로 그리기 (x·y 색 구분) */
    var cx = startX;
    ctx.textAlign = 'center';
    for (var i = 0; i < left.length; i++) {
      var ch = left[i];
      var w = measure(ctx, ch, size, 900, true);
      var c = o.lineColor || INK;
      if (ch === 'x') c = o.xColor || '#1e6fd0';
      else if (ch === 'y') c = o.yColor || '#b8860b';
      else if (ch === '−' || ch === '+') c = '#7d8da6';
      ctx.fillStyle = c;
      ctx.fillText(ch, cx + w / 2, y + 1);
      cx += w;
    }
    ctx.fillStyle = o.eqColor || '#8fa1b8';
    ctx.textAlign = 'center';
    var eqW = measure(ctx, '=', size, 900, true);
    ctx.fillText('=', cx + size * 0.42, y + 1);
    cx += size * 0.84;
    var cRight = o.rightColor || GOLD_D;
    ctx.fillStyle = cRight;
    for (var j = 0; j < right.length; j++) {
      var ch2 = right[j];
      var w2 = measure(ctx, ch2, size, 900, true);
      ctx.fillText(ch2, cx + w2 / 2, y + 1);
      cx += w2;
    }
    ctx.restore();
    return cx - startX;
  }
  function eqWidth(ctx, s, size) {
    var parts = String(s).split('='), left = parts[0], right = parts[1] || '';
    var w = 0;
    for (var i = 0; i < left.length; i++) w += measure(ctx, left[i], size, 900, true);
    w += size * 0.84;
    for (var j = 0; j < right.length; j++) w += measure(ctx, right[j], size, 900, true);
    return w;
  }
  function showVar(ctx, s, x, y, size, color, weight) {
    ctx.font = (weight || 900) + ' ' + size + 'px ' + MONO;
    ctx.fillStyle = color || INK;
  }

  /* -------------------------------------------------------------- backdrop */
  function drawMotes(ctx, w, h, tall, t) {
    var n = tall ? 12 : 18;
    for (var i = 0; i < n; i++) {
      var px = ((i * 977 + 131) % 1000) / 1000 * w;
      var py = ((i * 613 + 271) % 1000) / 1000 * h;
      var ph = (t * 0.30 + i * 0.41) % 1;
      py = (py + Math.sin(t * 0.4 + i) * 8 - ph * 12 + h) % h;
      var a = 0.08 + 0.13 * (0.5 + 0.5 * Math.sin(t * 1.2 + i));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,232,160,' + a.toFixed(3) + ')';
      ctx.arc(px, py, 1.3 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackdrop(ctx, w, h, tall, t, opts) {
    opts = opts || {};
    var img = tall ? IMG.tall : IMG.wide;
    if (!cover(ctx, img, w, h)) {
      var g0 = ctx.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#eaf7ff'); g0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    }
    var veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, 'rgba(255,255,255,.34)');
    veil.addColorStop(0.42, 'rgba(255,255,255,.12)');
    veil.addColorStop(1, 'rgba(255,250,235,.28)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
    if (opts.dim) { ctx.fillStyle = 'rgba(24,42,66,.30)'; ctx.fillRect(0, 0, w, h); }
    /* opts.motes === false 이면 먼지 입자는 부르는 쪽이 따로 그린다(배경 캐시용) */
    if (opts.motes !== false) drawMotes(ctx, w, h, tall, t || 0);
  }

  /* ------------------------------------------------------------------ board */
  function drawBoard(ctx, b, opts) {
    opts = opts || {};
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.18)', 26, 12);
    var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    g.addColorStop(0, 'rgba(255,255,255,.80)');
    g.addColorStop(0.55, 'rgba(255,255,255,.62)');
    g.addColorStop(1, 'rgba(255,252,244,.70)');
    ctx.fillStyle = g;
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(26, b.w * 0.045));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,.96)';
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(210,224,238,.75)';
    ctx.lineWidth = 1; ctx.stroke();
    if (opts.dashed !== false) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(34,49,74,.06)';
      rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, Math.min(20, b.w * 0.04));
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function deckHeader(ctx, b, text, right) {
    var fs = Math.max(8, Math.min(12, b.w * 0.023));
    mtx(ctx, text, b.x + b.w * 0.035, b.y + fs * 2.0, fs, '#93a6bd', 700);
    if (right) mtx(ctx, right, b.x + b.w * 0.965, b.y + fs * 2.0, fs, '#b6c4d4', 700, 'right');
  }

  /* --------------------------------------------------------------- layout */
  function layout(b, tall, kind) {
    K = clamp(Math.min(b.w, b.h) / 560, 0.85, 1.45);
    var pad = clamp(b.w * 0.032, 8, 26);
    var inner = { x: b.x + pad, y: b.y + pad, w: b.w - pad * 2, h: b.h - pad * 2 };
    var headH = 12;
    inner.y += headH; inner.h -= headH;

    /* 피드백 배너 자리 */
    var feedH = clamp(b.h * 0.058, 24, 40);
    inner.h -= feedH;

    var out = { inner: inner, feed: { x: b.x, y: b.y + b.h - feedH - 2, w: b.w, h: feedH } };
    var gap = clamp(inner.h * 0.020, 4, 9);

    var compact = (kind === 'point');
    var railKind = (kind === 'pair' || kind === 'scale' || kind === 'elim' || kind === 'sub');
    var cardH = railKind ? 0 : clamp(inner.h * (compact ? 0.13 : 0.19), compact ? 40 : 48, compact ? 66 : 96);
    var sys = railKind ? null : { x: inner.x, y: inner.y, w: inner.w, h: cardH };
    var rest = railKind
      ? { x: inner.x, y: inner.y, w: inner.w, h: inner.h }
      : { x: inner.x, y: sys.y + cardH + gap, w: inner.w, h: inner.h - cardH - gap };
    out.sys = sys; out.rest = rest;

    if (kind === 'point') {
      var noteH = 0;
      out.notes = { x: rest.x, y: rest.y, w: rest.w, h: Math.min(26, rest.h * 0.12), on: false };
      noteH = out.notes.h;
      var gh = rest.h - noteH - gap;
      var gs = Math.min(rest.w, gh);
      /* 아주 낮은 캔버스(568×320·640×360)에서 최소 120px을 강제하면 그래프가 캔버스 밑으로
         잘려 x축·눈금이 사라졌다 — 들어갈 수 있는 크기(gh−4)까지 함께 줄여 온전히 보이게 한다 */
      var gsz = Math.max(48, Math.min(gs, gh - 4));
      out.graph = {
        x: rest.x + (rest.w - gsz) / 2, y: rest.y + noteH + gap + Math.max(0, (gh - gsz) / 2),
        w: gsz, h: gsz
      };
      out.rails = []; out.plates = []; out.pairCards = [];
      return out;
    }

    if (kind === 'card') {
      var n = 2;
      var ph = Math.min((rest.h - gap * (n - 1)) / n, 76);
      var totalH = n * ph + gap * (n - 1);
      var y00 = rest.y + Math.max(0, (rest.h - totalH) / 2);
      out.plates = [];
      for (var i = 0; i < n; i++) {
        out.plates.push({
          x: rest.x + rest.w * 0.02, y: y00 + i * (ph + gap),
          w: rest.w * 0.96, h: ph
        });
      }
      out.rails = []; out.graph = null; out.pairCards = [];
      out.notes = { x: rest.x, y: rest.y, w: rest.w, h: 0, on: false };
      return out;
    }

    /* pair — 두 카드 + 두 램프 */
    if (kind === 'pair' || kind === 'verdict') {
      /* 낮은 가로(568×320·640×360·667×375)에서 카드 하한(118K) 때문에 자리가 모자라면
         레일만 12~26px로 찌그러져 식 판이 잘렸다 — 남은 높이를 레일·카드에 같은 비율로
         나눠 둘 다 읽을 수 있는 크기로 줄인다 */
      var railH = clamp(rest.h * 0.185, 24, 106);
      var cH0 = clamp(rest.h * 0.46, 72 * K, 244 * K);
      var needH = railH * 2 + gap * 3 + cH0;
      if (needH > rest.h) {
        var fitP = Math.max(0.35, (rest.h - gap * 3) / (railH * 2 + cH0));
        railH *= fitP; cH0 *= fitP;
      }
      var deckH2 = railH * 2 + gap * 3 + cH0;
      var y02 = rest.y + Math.max(0, (rest.h - deckH2) / 2);
      out.rails = [
        { x: rest.x, y: y02, w: rest.w, h: railH, idx: 0 },
        { x: rest.x, y: y02 + railH + gap, w: rest.w, h: railH, idx: 1 }
      ];
      var cy = y02 + railH * 2 + gap * 2;
      var ch = rest.h - (cy - rest.y);
      out.pairCards = [];
      var cH = Math.min(Math.max(48, Math.min(ch * 0.92, cH0)), 244 * K);
      var cyy = cy + Math.max(0, (ch - cH) / 2);
      if (kind === 'pair') {
        var cw = (rest.w - gap) / 2;
        out.pairCards = [
          { x: rest.x, y: cyy, w: cw, h: cH, idx: 0 },
          { x: rest.x + cw + gap, y: cyy, w: cw, h: cH, idx: 1 }
        ];
      } else {
        out.pairCards = [{ x: rest.x + rest.w * 0.22, y: cyy, w: rest.w * 0.56, h: cH, idx: 0 }];
      }
      out.notes = { x: rest.x, y: cy, w: rest.w, h: ch, on: false };
      out.graph = null;
      return out;
    }

    /* scale / elim / sub — 이중 레일 + 마디 + 해독 노트 */
    var railH = clamp(rest.h * 0.255, 46, 186);
    var slotH = clamp(rest.h * 0.100, 20, 58);
    var toolH = clamp(rest.h * 0.165, 44, 116);
    var noteH = clamp(rest.h * 0.135, 40, 96);
    var deckH = railH * 2 + slotH + toolH + noteH + gap * 3;
    if (deckH > rest.h) {
      var f = rest.h / deckH;
      railH *= f; slotH *= f; toolH *= f; noteH *= f; deckH = rest.h;
    }
    var y0 = rest.y + Math.max(0, (rest.h - deckH) / 2);
    out.rails = [
      { x: rest.x, y: y0, w: rest.w, h: railH, idx: 0 },
      { x: rest.x, y: y0 + railH + slotH, w: rest.w, h: railH, idx: 1 }
    ];
    out.slot = { x: rest.x + rest.w * 0.05, y: y0 + railH + 2, w: rest.w * 0.90, h: slotH - 4 };
    var by = y0 + railH * 2 + slotH + gap;
    out.tool = { x: rest.x + rest.w * 0.03, y: by, w: rest.w * 0.94, h: toolH };
    out.notes = { x: rest.x, y: by + toolH + gap, w: rest.w, h: noteH, on: true };
    out.graph = null; out.plates = []; out.pairCards = [];
    return out;
  }

  /* --------------------------------------------------------- problem card */
  function drawProblemCard(ctx, r, label, opts) {
    opts = opts || {};
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.13)', 12, 4);
    ctx.fillStyle = opts.fill || 'rgba(255,253,247,.96)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.30));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = opts.stroke || '#ffe0a8';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(255,197,61,.9)';
    rr(ctx, r.x + 5, r.y + r.h * 0.20, 3.5, r.h * 0.60, 2);
    ctx.fill();
    ctx.restore();
    mtx(ctx, opts.tag || 'RAIL CONTROL', r.x + r.w - 9, r.y + Math.max(9, r.h * 0.16), Math.max(7, Math.min(9.5, r.h * 0.12)), '#c3cfdc', 700, 'right');
    var fs = Math.min(r.h * 0.34, r.w * 0.062, 15 * K);
    if (label) fs = Math.min(fs, fit(ctx, label, r.w - 24, fs, 900));   /* 긴 문장 문항도 카드 밖으로 넘치지 않게 */
    txt(ctx, label, r.x + r.w / 2, r.y + r.h * 0.6, fs, INK, 900, 'center');
  }

  /* 식 판 — 왼쪽에 레일 번호, 오른쪽에 계수 눈금 */
  function drawRail(ctx, r, eq, o) {
    o = o || {};
    var state = o.state || 'idle';
    var t = o.t || 0;
    ctx.save();
    /* 레일 받침 */
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.30)' : 'rgba(31,71,110,.16)', 12, 4);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff8'); g.addColorStop(1, '#e2fbef'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff6f8'); g.addColorStop(1, '#ffe9ee'); }
    else { g.addColorStop(0, 'rgba(255,255,255,.97)'); g.addColorStop(1, 'rgba(255,250,238,.97)'); }
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(15, r.h * 0.28));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.9)' : state === 'bad' ? 'rgba(226,87,111,.9)'
      : (o.hi ? 'rgba(255,197,61,.85)' : 'rgba(210,224,238,.95)');
    ctx.lineWidth = state === 'idle' && !o.hi ? 1.5 : 2;
    ctx.stroke();

    /* 아래 황동 레일 */
    var ly = r.y + r.h - 3;
    var lg = ctx.createLinearGradient(r.x, ly - 3, r.x, ly + 3);
    lg.addColorStop(0, '#f0d98a'); lg.addColorStop(0.5, BRASS); lg.addColorStop(1, '#8a6d10');
    ctx.fillStyle = lg;
    rr(ctx, r.x + 3, ly - 1.5, r.w - 6, 3.2, 1.6);
    ctx.fill();

    /* 번호 배지 + 식 — 두 요소를 한 덩어리로 가운데 정렬한다 */
    var bh = Math.min(r.h * 0.62, 26);
    var line = o.label || fmtEq(eq);
    var fs = Math.min(r.h * 0.46, r.w * 0.090, 27 * K);
    var maxW = r.w * (o.scaleBadge ? 0.66 : 0.90) - bh - 12;
    fs = fit(ctx, line, maxW, fs, 900, true);
    var total = eqWidth(ctx, line, fs);
    var groupW = total + bh + 10;
    var startX = r.x + Math.max(6, (r.w - groupW) / 2);
    var ex = startX + bh + 10;
    ctx.fillStyle = o.badgeFill || (r.idx === 0 ? '#e8f4ff' : '#fff6df');
    ctx.strokeStyle = o.badgeStroke || (r.idx === 0 ? '#9ccbf5' : '#ffd98a');
    ctx.lineWidth = 1.4;
    rr(ctx, startX, r.y + (r.h - bh) / 2 - 1, bh, bh, bh * 0.3);
    ctx.fill(); ctx.stroke();
    txt(ctx, o.badge || (r.idx === 0 ? '①' : '②'), startX + bh / 2, r.y + r.h / 2 + 0.5, Math.max(10, bh * 0.62), r.idx === 0 ? '#1668a8' : GOLD_D, 900, 'center', 'middle');
    drawEqLine(ctx, line, ex, r.y + r.h * 0.48, fs, {
      lineColor: state === 'bad' ? '#a3344a' : INK,
      hiVar: o.hiVar, xColor: o.hiVar === 'x' ? '#0f7fbf' : '#1e6fd0', yColor: o.hiVar === 'y' ? '#a06d00' : '#8a6100'
    });

    /* 계수 강조 표시 — 맞춰야 하는 문자 위에 골드 밑줄 */
    if (o.markAt !== undefined && o.markW) {
      ctx.save();
      ctx.strokeStyle = state === 'ok' ? 'rgba(47,191,160,.9)' : 'rgba(255,197,61,.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.markAt, r.y + r.h * 0.72);
      ctx.lineTo(o.markAt + o.markW, r.y + r.h * 0.72);
      ctx.stroke();
      ctx.restore();
    }

    /* 스케일 배지 */
    if (o.scaleBadge) {
      var bw = Math.min(r.w * 0.24, 64), bhh = Math.min(r.h * 0.44, 22);
      ctx.save();
      ctx.fillStyle = state === 'ok' ? 'rgba(47,191,160,.16)' : 'rgba(255,197,61,.22)';
      ctx.strokeStyle = state === 'ok' ? 'rgba(47,191,160,.7)' : 'rgba(196,141,0,.6)';
      ctx.lineWidth = 1.3;
      rr(ctx, r.x + r.w - bw - 8, r.y + r.h * 0.30, bw, bhh, bhh * 0.4);
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.scaleBadge, r.x + r.w - bw / 2 - 8, r.y + r.h * 0.30 + bhh / 2 + 0.5, Math.max(8, bhh * 0.62), state === 'ok' ? MINT_D : GOLD_D, 900, 'center', 'middle');
      ctx.restore();
    }
    ctx.restore();
  }

  /* 소거 슬롯 — 두 레일 사이 한 줄 */
  function drawSlotLine(ctx, r, o) {
    o = o || {};
    ctx.save();
    var midY = r.y + r.h / 2;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = 'rgba(196,141,0,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(r.x, midY); ctx.lineTo(r.x + r.w, midY); ctx.stroke();
    ctx.setLineDash([]);
    if (o.result) {
      var col = o.good ? MINT_D : (o.zero ? '#8a6100' : ROSE);
      ctx.fillStyle = 'rgba(255,255,255,.97)';
      ctx.strokeStyle = o.good ? 'rgba(78,203,113,.8)' : (o.zero ? 'rgba(196,141,0,.75)' : 'rgba(226,87,111,.75)');
      ctx.lineWidth = 1.6;
      /* 결과 칩('2x = 8'·'0 = −1') 최소 높이 17px — 낮은 가로(568×320·640×360·667×375·
         740×420·844×390)에서 소거 슬롯이 9~20px로 줄어 글자가 3.8~6.8px 얼룩이 됐다.
         모자라는 높이는 칩을 두 레일 사이에 반만 걸치게 그려(레일의 식 글자·번호 배지는
         가리지 않고 황동 레일 선 가운데만 잠깐 덮는다) 어느 화면에서도 약 10px로 읽히게 한다 */
      var chipH = Math.max(17, r.h * 0.68);
      var chipFs = Math.min(19, Math.max(r.h * 0.42, Math.min(10.5, chipH * 0.58)));
      var w = Math.min(r.w * 0.9, measure(ctx, o.result, 20, 900, true) + 36);
      rr(ctx, r.x + (r.w - w) / 2, midY - chipH / 2, w, chipH, Math.min(10, chipH * 0.45));
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.result, r.x + r.w / 2, midY + 0.5, chipFs, col, 900, 'center', 'middle');
    } else if (o.label !== null) {
      /* 두 레일 사이 간격(4~9px)에서는 글자가 1~3px로 찌그러져 얼룩처럼 보였다 —
         8px 이상 들어갈 때만 라벨을 그린다 */
      var lfs = Math.min(10, r.h * 0.34);
      if (lfs >= 8) mtx(ctx, o.label === undefined ? '소거 슬롯' : o.label, r.x + r.w / 2, midY + 1, lfs, 'rgba(150,120,40,.65)', 800, 'center', 'middle');
    }
    ctx.restore();
  }

  /* 가감 마디 — + / − 두 버튼 */
  function drawJoint(ctx, r, o) {
    o = o || {};
    ctx.save();
    var n = 2, gap = Math.min(12, r.w * 0.03);
    var bw = (r.w - gap) / n, bh = r.h;
    for (var i = 0; i < n; i++) {
      var b = { x: r.x + i * (bw + gap), y: r.y, w: bw, h: bh };
      var sign = i === 0 ? '+' : '−';
      var state = o.state || 'idle';
      var chosen = o.pick === i;
      var good = (chosen && o.okPick === i) || !!(o.reveal && o.okPick === i);
      var bad = chosen && o.okPick !== i;
      shadow(ctx, 'rgba(196,141,0,.20)', 8, 3);
      var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      if (good) { g.addColorStop(0, '#d9fff0'); g.addColorStop(1, '#b6f2dd'); }
      else if (bad) { g.addColorStop(0, '#ffe3e9'); g.addColorStop(1, '#ffcbd6'); }
      else { g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff3d6'); }
      ctx.fillStyle = g;
      rr(ctx, b.x, b.y, b.w, b.h, Math.min(15, b.h * 0.34));
      ctx.fill();
      noShadow(ctx);
      ctx.strokeStyle = good ? 'rgba(47,191,160,.9)' : bad ? 'rgba(226,87,111,.9)' : 'rgba(255,214,120,.95)';
      ctx.lineWidth = 1.8; ctx.stroke();
      var fs = Math.min(b.h * 0.52, b.w * 0.12, 30 * K);
      mtx(ctx, sign, b.x + b.w * 0.30, b.y + b.h * 0.54, fs, good ? MINT_D : bad ? ROSE : '#8a6100', 900, 'center', 'middle');
      txt(ctx, i === 0 ? '더하기' : '빼기', b.x + b.w * 0.62, b.y + b.h * 0.56, Math.min(b.h * 0.30, b.w * 0.055, 15 * K), good ? MINT_D : bad ? ROSE : SOFT, 900, 'center');
      if (o.hits) o.hits.push({ id: 'joint', i: i, x: b.x, y: b.y, w: b.w, h: b.h });
    }
    ctx.restore();
  }

  /* 스케일 다이얼 — ×1 ×2 ×3 */
  function drawDial(ctx, r, o) {
    o = o || {};
    ctx.save();
    var opts = o.opts || [{ m: 2 }, { m: 3 }, { m: 1 }];
    var gap = Math.min(10, r.w * 0.025);
    var bw = (r.w - gap * (opts.length - 1)) / opts.length;
    for (var i = 0; i < opts.length; i++) {
      var o2 = opts[i];
      var b = { x: r.x + i * (bw + gap), y: r.y, w: bw, h: r.h };
      var chosen = o.pick === i;
      var good = (chosen && o2.ok) || !!(o.reveal && i === o.okPick);
      var bad = chosen && !o2.ok;
      shadow(ctx, 'rgba(196,141,0,.18)', 8, 3);
      var g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      if (good) { g.addColorStop(0, '#d9fff0'); g.addColorStop(1, '#a9eed7'); }
      else if (bad) { g.addColorStop(0, '#ffe3e9'); g.addColorStop(1, '#ffcbd6'); }
      else { g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fff3d6'); }
      ctx.fillStyle = g;
      rr(ctx, b.x, b.y, b.w, b.h, Math.min(14, b.h * 0.32));
      ctx.fill(); noShadow(ctx);
      ctx.strokeStyle = good ? 'rgba(47,191,160,.9)' : bad ? 'rgba(226,87,111,.9)' : 'rgba(255,214,120,.95)';
      ctx.lineWidth = 1.7; ctx.stroke();
      var lab = o2.m === 1 ? '그대로' : '×' + o2.m;
      txt(ctx, lab, b.x + b.w / 2, b.y + b.h * 0.55, Math.min(b.h * 0.42, b.w * 0.11, 20 * K), good ? MINT_D : bad ? ROSE : '#8a6100', 900, 'center');
      var sub = o2.m === 1 ? '복제 없음' : (o2.m === 2 ? '한 번 복제' : '두 번 복제');
      txt(ctx, sub, b.x + b.w / 2, b.y + b.h * 0.86, Math.min(b.h * 0.22, b.w * 0.07, 10.5 * K), DIM, 700, 'center');
      if (o.hits) o.hits.push({ id: 'mult', i: i, m: o2.m, x: b.x, y: b.y, w: b.w, h: b.h });
    }
    ctx.restore();
  }

  /* 대입 슬롯 — 식의 x·y 자리를 상자로 */
  function drawSubRail(ctx, r, eq, o) {
    o = o || {};
    ctx.save();
    drawRail(ctx, r, eq, { hi: '', state: o.state || 'idle', t: o.t });
    /* 글자 위치를 계산해 슬롯 상자 덧그리기 — drawRail 과 같은 가운데 정렬 기준으로
       식의 시작점(ex)을 구해야 상자가 실제 x·y 글자 위에 놓인다 */
    var s = fmtEq(eq);
    var bh = Math.min(r.h * 0.62, 26);
    var fs0 = Math.min(r.h * 0.46, r.w * 0.090, 27 * K);
    var maxW = r.w * 0.90 - bh - 12;
    var fs = fit(ctx, s, maxW, fs0, 900, true);
    var total = eqWidth(ctx, s, fs);
    var groupW = total + bh + 10;
    var startX = r.x + Math.max(6, (r.w - groupW) / 2);
    var ex = startX + bh + 10;
    var left = s.split('=')[0];
    var cx = ex;
    var boxes = [];
    ctx.textBaseline = 'middle';
    for (var i = 0; i < left.length; i++) {
      var ch = left[i];
      var w = measure(ctx, ch, fs, 900, true);
      if (ch === 'x' || ch === 'y') {
        var isTarget = ch === o.var;
        var pad = Math.max(3, fs * 0.18);
        var bx = cx - pad, by = r.y + r.h * 0.48 - fs * 0.66, bw2 = w + pad * 2, bhh = fs * 1.32;
        if (isTarget) {
          /* state 'ok' 는 정답을 맞히거나 공개한 뒤 — 맞는 자리(?)의 상자를 초록으로 바꿔
             "어느 자리였는지"가 레일 색만으로는 드러나지 않던 것을 보완한다 */
          var okSlot = o.state === 'ok';
          ctx.save();
          /* 원래 글자를 지우고 빈 자리로 */
          ctx.fillStyle = okSlot ? 'rgba(233,255,242,.98)' : 'rgba(255,252,244,.98)';
          rr(ctx, bx, by, Math.max(bw2, fs * 0.9), bhh, 5);
          ctx.fill();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = okSlot ? 'rgba(78,203,113,.95)' : 'rgba(196,141,0,.85)';
          ctx.lineWidth = 1.8;
          rr(ctx, bx, by, Math.max(bw2, fs * 0.9), bhh, 6);
          ctx.stroke();
          ctx.setLineDash([]);
          mtx(ctx, '?', cx + w / 2, r.y + r.h * 0.48 + 1, fs * 1.0, okSlot ? '#1f7a3d' : 'rgba(150,100,0,.85)', 900, 'center', 'middle');
          ctx.restore();
          boxes.push({ id: 'slot', v: ch, x: bx - 4, y: by - 4, w: Math.max(bw2, fs * 0.9) + 8, h: bhh + 8 });
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(120,150,180,.45)';
          ctx.lineWidth = 1.2;
          rr(ctx, bx, by, bw2, bhh, 6);
          ctx.stroke();
          ctx.restore();
          boxes.push({ id: 'slot', v: ch, x: bx - 4, y: by - 4, w: bw2 + 8, h: bhh + 8 });
        }
      }
      cx += w;
    }
    /* 대입 카드 — 레벨 왼쪽 위에 매달린 카드 */
    if (o.card) {
      var cw = Math.min(r.w * 0.42, 118), chh = Math.min(r.h * 0.66, 30);
      var cardR = { x: r.x + r.w * 0.02, y: r.y - chh - 3, w: cw, h: chh };
      if (cardR.y > o.topLimit) {
        ctx.save();
        shadow(ctx, 'rgba(31,71,110,.18)', 8, 3);
        ctx.fillStyle = '#fffbe9';
        ctx.strokeStyle = 'rgba(255,197,61,.9)';
        ctx.lineWidth = 1.6;
        rr(ctx, cardR.x, cardR.y, cardR.w, cardR.h, 8);
        ctx.fill(); ctx.stroke();
        noShadow(ctx);
        mtx(ctx, o.card, cardR.x + cardR.w / 2, cardR.y + cardR.h / 2 + 1, Math.min(cardR.h * 0.52, 14), '#8a6100', 900, 'center', 'middle');
        ctx.restore();
      }
    }
    if (o.hits) boxes.forEach(function (b) { o.hits.push(b); });
    ctx.restore();
    return boxes;
  }

  /* 순서쌍 카드 — 두 램프(①·②)가 붙어 있다 */
  function drawPairCard(ctx, r, pair, o) {
    o = o || {};
    var state = o.state || 'idle';  /* idle | on | ok | bad */
    ctx.save();
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.28)' : 'rgba(31,71,110,.16)', 12, 5);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff8'); g.addColorStop(1, '#ddfaee'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff6f8'); g.addColorStop(1, '#ffe6ec'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fffaf0'); }
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.18));
    ctx.fill(); noShadow(ctx);
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.9)' : state === 'bad' ? 'rgba(226,87,111,.9)' : 'rgba(255,214,120,.9)';
    ctx.lineWidth = 2; ctx.stroke();

    var lab = '(' + (pair.x < 0 ? '−' + Math.abs(pair.x) : pair.x) + ', ' + (pair.y < 0 ? '−' + Math.abs(pair.y) : pair.y) + ')';
    var hasLamp = !!o.lamps;
    var keyY = r.y + r.h * (hasLamp ? 0.28 : 0.48);
    mtx(ctx, lab, r.x + r.w / 2, keyY, Math.min(r.h * 0.30, r.w * 0.20, 32 * K), state === 'bad' ? '#a3344a' : INK, 900, 'center', 'middle');

    /* 두 램프 줄 — ①/② 에 대입한 식까지 보여 준다 */
    var n = 2;
    var rowTop = r.y + r.h * (hasLamp ? 0.50 : 0.72);
    var rowH = Math.min((r.h * (hasLamp ? 0.46 : 0.24)) / n, 34);
    var rowW = r.w - 14;
    for (var i = 0; i < n; i++) {
      var res = o.lamps ? o.lamps[i] : null;
      var ry = rowTop + i * (rowH + 2);
      var col = res === true ? '#4ecb71' : res === false ? ROSE : 'rgba(205,218,232,.9)';
      ctx.save();
      ctx.fillStyle = res === null || res === undefined ? 'rgba(247,251,255,.95)' : (res ? 'rgba(233,255,242,.98)' : 'rgba(255,240,244,.98)');
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      rr(ctx, r.x + 7, ry, rowW, rowH, Math.min(7, rowH * 0.4));
      ctx.fill(); ctx.stroke();
      var fs = Math.max(8.5, Math.min(14 * K, rowH * 0.56));
      txt(ctx, i === 0 ? '①' : '②', r.x + 16, ry + rowH / 2 + 1, fs + 1, res === false ? ROSE : (res ? MINT_D : DIM), 900, 'center', 'middle');
      var eqTxt = o.eqs ? substLine(o.eqs[i], pair, res === null || res === undefined, res === false) : (i === 0 ? '식 ① 검문' : '식 ② 검문');
      var mark = res === true ? ' ✓' : res === false ? ' ✗' : '';
      /* 오답 램프는 '1 − 2 = −1 ≠ 1'까지 길어져 좁은 카드에서 넘칠 수 있다 — 줄 부 높이에 맞춰 글자만 줄인다 */
      var efs2 = fs;
      while (efs2 > 7 && measure(ctx, eqTxt + mark, efs2, 800, true) > rowW - 24) efs2 -= 0.5;
      mtx(ctx, eqTxt + mark, r.x + 26, ry + rowH / 2 + 1, efs2, res === false ? '#a3344a' : (res ? '#1f7a3d' : SOFT), 800, 'left', 'middle');
      ctx.restore();
    }
    /* 선택 키 */
    if (o.key) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.3;
      rr(ctx, r.x + 5, r.y + 5, 19, 17, 6);
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.key, r.x + 14.5, r.y + 17, 10, DIM, 900, 'center', 'middle');
      ctx.restore();
    }
    if (o.hits) o.hits.push({ id: 'pair', i: r.idx || 0, x: r.x, y: r.y, w: r.w, h: r.h });
    ctx.restore();
  }

  /* 대입한 식 — 2x+3y=12 , (3,2) → 6 + 6 = 12 (검문 전에는 6 + 6 = ?, 오답 램프는
     1 − 2 = −1 ≠ 1 처럼 계산한 좌변 값과 식의 우변을 나란히 보여 준다) */
  function substLine(e, p, hide, bad) {
    var vx = e.a * p.x, vy = e.b * p.y;
    function neg(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
    var s = '';
    if (e.a !== 0) s += neg(vx);
    if (e.b !== 0) {
      if (s) s += vy < 0 ? ' − ' + Math.abs(vy) : ' + ' + vy;
      else s += neg(vy);
    }
    if (hide) return s + ' = ?';
    if (bad) return s + ' = ' + neg(vx + vy) + ' ≠ ' + neg(e.c);
    return s + ' = ' + neg(e.c);
  }

  /* 판정 카드 — 긴 문장 */
  function drawPlate(ctx, r, label, o) {
    o = o || {};
    var state = o.state || 'idle';
    ctx.save();
    shadow(ctx, state === 'bad' ? 'rgba(226,87,111,.26)' : 'rgba(31,71,110,.15)', 12, 5);
    var g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (state === 'ok') { g.addColorStop(0, '#f2fff8'); g.addColorStop(1, '#dcfaee'); }
    else if (state === 'bad') { g.addColorStop(0, '#fff6f8'); g.addColorStop(1, '#ffe7ed'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff9ea'); }
    ctx.fillStyle = g;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(17, r.h * 0.26));
    ctx.fill(); noShadow(ctx);
    ctx.strokeStyle = state === 'ok' ? 'rgba(78,203,113,.9)' : state === 'bad' ? 'rgba(226,87,111,.9)' : 'rgba(255,214,120,.92)';
    ctx.lineWidth = 2; ctx.stroke();

    if (o.key) {
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.3;
      rr(ctx, r.x + 6, r.y + r.h / 2 - 10, 20, 20, 6);
      ctx.fill(); ctx.stroke();
      mtx(ctx, o.key, r.x + 16, r.y + r.h / 2 + 1, 11, DIM, 900, 'center', 'middle');
    }
    var fs = Math.min(r.h * 0.34, r.w * 0.075, 21 * K);
    var maxW = r.w - (o.key ? 52 : 26);
    while (fs > 9 && measure(ctx, label, fs, 900) > maxW) fs -= 0.5;
    var lines = wrap(ctx, label, maxW, fs, 900);
    if (lines.length > 2) { fs *= 0.86; lines = wrap(ctx, label, maxW, fs, 900); }
    var lh = fs * 1.26;
    var y0 = r.y + r.h / 2 - (lines.length - 1) * lh / 2;
    lines.slice(0, 3).forEach(function (ln, i) {
      txt(ctx, ln, r.x + r.w / 2 + (o.key ? 8 : 0), y0 + i * lh, fs, state === 'bad' ? '#a3344a' : INK, 900, 'center', 'middle');
    });
    if (o.hits) o.hits.push({ id: 'plate', i: o.i || 0, x: r.x, y: r.y, w: r.w, h: r.h });
    ctx.restore();
  }
  function wrap(ctx, s, maxW, size, weight) {
    var words = String(s).split(' ');
    var out = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (measure(ctx, test, size, weight) > maxW && cur) { out.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) out.push(cur);
    return out;
  }

  /* ---------------------------------------------------------------- graph */
  function drawGraph(ctx, r, o) {
    o = o || {};
    var lo = o.range ? o.range[0] : 0, hi = o.range ? o.range[1] : 6;
    var span = Math.max(1, hi - lo);
    /* [R9] 오른쪽·위 여백을 화살표 끝과 x·y 라벨이 들어갈 만큼 넓힌다 — 전에는 padR·padT가
       10이라 축 화살표가 판 밖으로 2px 삐져나오고 x·y 글자가 상자 밖에 그려졌다 */
    var padL = Math.max(18, r.w * 0.075), padR = Math.min(24, Math.max(14, r.w * 0.11));
    var padT = Math.min(24, Math.max(16, r.h * 0.12)), padB = Math.max(16, r.h * 0.09);
    var gx = r.x + padL, gy = r.y + r.h - padB;
    var gw = r.w - padL - padR, gh = r.h - padT - padB;
    var cell = Math.min(gw / span, gh / span);
    var x0 = gx, y1 = gy;
    var x1 = gx + cell * span, y0 = gy - cell * span;

    ctx.save();
    /* 배경 판 */
    shadow(ctx, 'rgba(31,71,110,.12)', 14, 5);
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(18, r.w * 0.045));
    ctx.fill(); noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,214,120,.85)';
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();

    function px(v) { return x0 + (v - lo) * cell; }
    function py(v) { return y1 - (v - lo) * cell; }

    ctx.save();
    /* 모눈 */
    for (var v = lo; v <= hi; v++) {
      ctx.strokeStyle = 'rgba(34,49,74,.07)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px(v), py(hi)); ctx.lineTo(px(v), py(lo)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(lo), py(v)); ctx.lineTo(px(hi), py(v)); ctx.stroke();
    }
    /* 축 */
    ctx.strokeStyle = 'rgba(91,107,131,.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(px(0) - 4, py(0)); ctx.lineTo(px(hi) + 6, py(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(0), py(0) + 4); ctx.lineTo(px(0), py(hi) - 6); ctx.stroke();
    /* 화살표 — 끝을 조금 당겨 판 안쪽에 들어오게 한다 */
    ctx.fillStyle = 'rgba(91,107,131,.85)';
    ctx.beginPath(); ctx.moveTo(px(hi) + 10, py(0)); ctx.lineTo(px(hi) + 4, py(0) - 4); ctx.lineTo(px(hi) + 4, py(0) + 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px(0), py(hi) - 10); ctx.lineTo(px(0) - 4, py(hi) - 4); ctx.lineTo(px(0) + 4, py(hi) - 4); ctx.closePath(); ctx.fill();
    /* 눈금 숫자 */
    var fs = Math.max(7, Math.min(11, cell * 0.42));
    if (o.minimal) fs = Math.max(6.5, Math.min(8, cell * 0.34));
    for (var v2 = lo; v2 <= hi; v2++) {
      if (v2 === 0) continue;
      if (o.minimal && v2 % 1 !== 0) continue;
      if (hi - lo > 6 && v2 % 2 !== 0) continue;
      mtx(ctx, String(v2), px(v2), py(0) + fs + 3, fs, DIM, 700, 'center');
      mtx(ctx, String(v2), px(0) - 5, py(v2) + 1, fs, DIM, 700, 'right', 'middle');
    }
    mtx(ctx, 'O', px(0) - 5, py(0) + fs + 3, fs, DIM, 800, 'right');
    mtx(ctx, 'x', px(hi) + 6, py(0) + fs + 2, fs + 1, SOFT, 900, 'left');
    mtx(ctx, 'y', px(0) + 4, py(hi) - 6, fs + 1, SOFT, 900, 'left');
    ctx.restore();

    /* 두 직선 */
    if (o.sys) {
      var g2 = { px: px, py: py, lo: lo, hi: hi, cell: cell };
      var ends = [linePts(o.sys.e1, g2), linePts(o.sys.e2, g2)];
      drawLineOf(ctx, o.sys.e1, g2, 0, o.lineGlow);
      drawLineOf(ctx, o.sys.e2, g2, 1, o.lineGlow);
      for (var li = 0; li < 2; li++) {
        var ed = ends[li];
        if (!ed) continue;
        /* 끝점 중 화면 오른쪽·위쪽에 가까운 쪽에 ①·② 배지 */
        var pickP = (ed[1][0] * 0.6 + (hi - ed[1][1]) * 0.4) > (ed[0][0] * 0.6 + (hi - ed[0][1]) * 0.4) ? ed[1] : ed[0];
        /* 축·눈금과 겹치지 않게 그래프 안쪽으로 조금 당긴다 */
        var cxm = g2.px((lo + hi) / 2), cym = g2.py((lo + hi) / 2);
        var bx2 = clamp(g2.px(pickP[0]) + (cxm - g2.px(pickP[0])) * 0.13, r.x + 12, r.x + r.w - 12);
        var by2 = clamp(g2.py(pickP[1]) + (cym - g2.py(pickP[1])) * 0.13, r.y + 12, r.y + r.h - 12);
        ctx.save();
        ctx.fillStyle = li === 0 ? 'rgba(30,111,208,.95)' : 'rgba(196,141,0,.95)';
        ctx.beginPath(); ctx.arc(bx2, by2, Math.max(6, cell * 0.18), 0, Math.PI * 2); ctx.fill();
        txt(ctx, li === 0 ? '①' : '②', bx2, by2 + 1, Math.max(8, cell * 0.26), '#fff', 900, 'center', 'middle');
        ctx.restore();
      }
    }

    /* 정답 교점 — 봉인 뒤에만 */
    if (o.solved && o.answer) {
      var ax = px(o.answer.x), ay = py(o.answer.y);
      ctx.save();
      var pulse = 0.5 + 0.5 * Math.sin((o.t || 0) * 4);
      var rg = ctx.createRadialGradient(ax, ay, 1, ax, ay, cell * 1.5);
      rg.addColorStop(0, 'rgba(255,197,61,.85)');
      rg.addColorStop(1, 'rgba(255,197,61,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(ax, ay, cell * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(224,163,0,.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(ax, ay, 6 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    /* 커서 + 봉인 시도 */
    if (o.cursor) {
      var cx = px(o.cursor.x), cy = py(o.cursor.y);
      ctx.save();
      if (o.sealState === 'bad') {
        ctx.strokeStyle = 'rgba(226,87,111,.95)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy - 5); ctx.lineTo(cx + 5, cy + 5);
        ctx.moveTo(cx + 5, cy - 5); ctx.lineTo(cx - 5, cy + 5);
        ctx.stroke();
      } else if (o.sealState === 'ok') {
        ctx.fillStyle = '#ffc53d';
        ctx.strokeStyle = '#b38600';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(30,111,208,.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(30,111,208,.55)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, cy - 11); ctx.lineTo(cx, cy + 11); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 11, cy); ctx.lineTo(cx + 11, cy); ctx.stroke();
      }
      /* 좌표 라벨 */
      if (o.minimal) { ctx.restore(); if (o.hits) o.hits.push({ id: 'graph', x: px(lo) - cell * 0.5, y: py(hi) - cell * 0.5, w: (span + 1) * cell, h: (span + 1) * cell }); return { px: px, py: py, cell: cell, lo: lo, hi: hi }; }
      var lab = '(' + o.cursor.x + ', ' + o.cursor.y + ')';
      var lw = measure(ctx, lab, 10, 800, true) + 10;
      var lx = clamp(cx - lw / 2, r.x + 2, r.x + r.w - lw - 2);
      var ly = clamp(cy - 26, r.y + 2, r.y + r.h - 16);
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      ctx.strokeStyle = 'rgba(210,224,238,.95)';
      ctx.lineWidth = 1.2;
      rr(ctx, lx, ly, lw, 15, 5);
      ctx.fill(); ctx.stroke();
      mtx(ctx, lab, lx + lw / 2, ly + 8, 10, INK, 800, 'center', 'middle');
      ctx.restore();
    }
    if (o.hits) o.hits.push({ id: 'graph', x: px(lo) - cell * 0.5, y: py(hi) - cell * 0.5, w: (span + 1) * cell, h: (span + 1) * cell });
    return { px: px, py: py, cell: cell, lo: lo, hi: hi };
  }

  function linePts(e, g) {
    /* ax + by = c 직선을 그래프 상자 [lo, hi]²에 정확히 자른 두 끝점.
       종전에는 정수 x 표본만 모아 선이 상자 가장자리까지 닿지 않고 중간에서 끊겼다
       (예: y = 3x − 1 은 (1,2)~(2,5)만 그려지고 (1/3,0)~(7/3,6) 구간이 빠졌다). */
    var lo = g.lo, hi = g.hi;
    if (hi <= lo || (e.a === 0 && e.b === 0)) return null;
    var EPS = 1e-9;
    var pts = [];
    function add(x, y) {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < lo - EPS || x > hi + EPS || y < lo - EPS || y > hi + EPS) return;
      x = clamp(x, lo, hi); y = clamp(y, lo, hi);
      for (var i = 0; i < pts.length; i++) {
        if (Math.abs(pts[i][0] - x) < 1e-6 && Math.abs(pts[i][1] - y) < 1e-6) return;
      }
      pts.push([x, y]);
    }
    /* 세로 경계 x = lo, x = hi 와의 교점 */
    if (e.b !== 0) {
      add(lo, (e.c - e.a * lo) / e.b);
      add(hi, (e.c - e.a * hi) / e.b);
    }
    /* 가로 경계 y = lo, y = hi 와의 교점 */
    if (e.a !== 0) {
      add((e.c - e.b * lo) / e.a, lo);
      add((e.c - e.b * hi) / e.a, hi);
    }
    if (pts.length < 2) return null;
    var best = [pts[0], pts[1]], bd = -1;
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        var d = Math.abs(pts[i][0] - pts[j][0]) + Math.abs(pts[i][1] - pts[j][1]);
        if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
      }
    }
    if (bd <= EPS) return null;
    return best;
  }

  function drawLineOf(ctx, e, g, idx, glow) {
    /* ax + by = c  →  y = (c − ax)/b */
    var ends = linePts(e, g);
    if (!ends) return;
    var a = ends[0], b = ends[1];
    ctx.save();
    ctx.lineCap = 'round';
    if (glow) {
      ctx.strokeStyle = 'rgba(255,197,61,.35)';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(g.px(a[0]), g.py(a[1])); ctx.lineTo(g.px(b[0]), g.py(b[1])); ctx.stroke();
    }
    ctx.strokeStyle = idx === 0 ? 'rgba(30,111,208,.55)' : 'rgba(196,141,0,.62)';
    ctx.lineWidth = 2.2;
    if (idx === 1) ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(g.px(a[0]), g.py(a[1])); ctx.lineTo(g.px(b[0]), g.py(b[1])); ctx.stroke();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- notes */
  function drawNotes(ctx, r, notes, o) {
    o = o || {};
    ctx.save();
    var n = notes.length;
    if (!n) { ctx.restore(); return; }
    var fs = Math.min(11, r.h * 0.42, 13);
    var w = (r.w - 6 * (n - 1)) / n;
    for (var i = 0; i < n; i++) {
      var b = { x: r.x + i * (w + 6), y: r.y, w: w, h: Math.min(r.h - 2, fs * 1.9) };
      ctx.fillStyle = 'rgba(255,248,230,.96)';
      ctx.strokeStyle = 'rgba(255,214,120,.9)';
      ctx.lineWidth = 1.2;
      rr(ctx, b.x, b.y, b.w, b.h, 7);
      ctx.fill(); ctx.stroke();
      var s = notes[i];
      var z = fs;
      while (z > 7 && measure(ctx, s, z, 800, true) > b.w - 8) z -= 0.5;
      mtx(ctx, s, b.x + b.w / 2, b.y + b.h / 2 + 1, z, '#8a6100', 800, 'center', 'middle');
    }
    ctx.restore();
  }

  /* 해독 노트 패널 — 소거 결과가 쌓이는 자리 */
  function drawNotePanel(ctx, r, notes, o) {
    o = o || {};
    ctx.save();
    ctx.fillStyle = 'rgba(255,252,242,.92)';
    ctx.strokeStyle = 'rgba(196,141,0,.28)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    var fs = Math.max(8, Math.min(10 * K, r.h * 0.17));
    mtx(ctx, '해독 노트', r.x + 9, r.y + fs + 4, fs, 'rgba(138,97,0,.8)', 800);
    if (!notes.length) {
      mtx(ctx, '레일을 겹치면 여기에 한 줄이 남습니다', r.x + r.w / 2, r.y + r.h * 0.62, Math.min(10.5, r.h * 0.24), 'rgba(150,160,175,.9)', 700, 'center');
      ctx.restore();
      return;
    }
    var top = r.y + fs + 9;
    var avail = r.h - (top - r.y) - 5;
    var n = notes.length;
    var chH = Math.min(24, (avail - 4 * (n - 1)) / n);
    for (var i = 0; i < n; i++) {
      var b = { x: r.x + 8, y: top + i * (chH + 4), w: r.w - 16, h: chH };
      ctx.fillStyle = 'rgba(255,247,224,.98)';
      ctx.strokeStyle = 'rgba(255,214,120,.95)';
      ctx.lineWidth = 1.2;
      rr(ctx, b.x, b.y, b.w, b.h, 7);
      ctx.fill(); ctx.stroke();
      var s = notes[i];
      var z = Math.min(12 * K, chH * 0.58);
      while (z > 7 && measure(ctx, s, z, 800, true) > b.w - 14) z -= 0.5;
      mtx(ctx, s, b.x + b.w / 2, b.y + b.h / 2 + 1, z, '#8a6100', 800, 'center', 'middle');
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------- golden dust */
  function drawDust(ctx, parts, t) {
    if (!parts) return;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.t > p.dur) continue;
      var k = p.t / p.dur;
      var x = p.x + p.vx * p.t;
      var y = p.y + p.vy * p.t + 90 * p.t * p.t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
      ctx.fillStyle = i % 3 === 0 ? '#fff3c4' : '#ffc53d';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, p.r * (1 - k * 0.4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------- sprites */
  function drawOperator(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.operator;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      var bob = Math.sin((opts.t || 0) * 2.4) * h * 0.012;
      if (opts.glow) {
        var g = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, h * 0.7);
        g.addColorStop(0, 'rgba(255,214,120,.30)');
        g.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y + bob, h * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.drawImage(im, x - w / 2, y - h + bob, w, h);
    } else {
      ctx.fillStyle = '#22314a';
      rr(ctx, x - h * 0.22, y - h, h * 0.44, h, h * 0.22);
      ctx.fill();
      ctx.fillStyle = '#ffc53d';
      ctx.beginPath(); ctx.arc(x, y - h * 0.68, h * 0.10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(34,49,74,.12)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, h * 0.18, h * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawBossImg(ctx, x, y, h, opts) {
    opts = opts || {};
    var im = IMG.boss;
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    if (im && im.complete && im.width) {
      var w = h * (im.width / im.height);
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    } else {
      ctx.fillStyle = '#d8cfff';
      rr(ctx, x - h * 0.3, y - h, h * 0.6, h, h * 0.2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBossStrip(ctx, r, boss, t) {
    ctx.save();
    shadow(ctx, 'rgba(31,71,110,.14)', 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(14, r.h * 0.4));
    ctx.fill(); noShadow(ctx);
    ctx.strokeStyle = 'rgba(255,214,120,.95)';
    ctx.lineWidth = 1.4; ctx.stroke();

    var imgH = r.h * 1.30;
    var bob = Math.sin(t * 2.2) * r.h * 0.02;
    drawBossImg(ctx, r.x + r.h * 0.50, r.y + r.h * 0.96 + bob, imgH, { alpha: 1 });
    txt(ctx, '레일 검문관', r.x + r.h * 1.28, r.y + r.h * 0.40, Math.max(10, r.h * 0.26), INK, 900);
    txt(ctx, '남은 봉인', r.x + r.h * 1.28, r.y + r.h * 0.78, Math.max(8, r.h * 0.19), DIM, 800);

    var segW = Math.min(17, (r.w * 0.30) / Math.max(1, boss.max));
    var bx = r.x + r.w - 10 - segW * boss.max;
    for (var i = 0; i < boss.max; i++) {
      ctx.fillStyle = i < boss.hp ? 'rgba(226,87,111,.9)' : 'rgba(210,224,238,.9)';
      rr(ctx, bx + i * segW, r.y + r.h * 0.20, segW * 0.76, r.h * 0.24, 2.5);
      ctx.fill();
    }
    txt(ctx, '레일 ' + boss.line + '/' + boss.maxLine, r.x + r.w - 10, r.y + r.h * 0.84, Math.max(8, r.h * 0.20), DIM, 800, 'right');
    ctx.restore();
  }

  /* ---------------------------------------------------------------- title */
  function drawTitle(ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var tall = h > w * 1.05;
    if (!cover(ctx, tall ? IMG.tall : IMG.wide, w, h)) {
      var bg0 = ctx.createLinearGradient(0, 0, 0, h);
      bg0.addColorStop(0, '#eaf7ff'); bg0.addColorStop(1, '#fff8e6');
      ctx.fillStyle = bg0; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(0, 0, w, h);

    var padX = w * 0.06;
    var railH = Math.min(h * 0.135, 52);
    var topY = h * 0.10;
    var r1 = { x: padX, y: topY, w: w - padX * 2, h: railH, idx: 0 };
    var r2 = { x: padX, y: topY + railH + railH * 0.52, w: w - padX * 2, h: railH, idx: 1 };
    var drift = Math.sin(t * 1.1) * 1.6;
    ctx.save();
    ctx.translate(0, drift);
    drawRail(ctx, r1, { a: 2, b: 3, c: 13 }, { state: 'idle', t: t, hi: 'x', hiVar: 'x' });
    drawRail(ctx, r2, { a: 2, b: 2, c: 10 }, { state: 'ok', t: t, hi: 'x', hiVar: 'x', scaleBadge: '×2' });
    ctx.restore();

    /* 소거 결과 한 줄 */
    var slotGap = r2.y - (r1.y + r1.h);
    if (slotGap > 14) {
      var midY = r1.y + r1.h + slotGap / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.97)';
      ctx.strokeStyle = 'rgba(78,203,113,.85)';
      ctx.lineWidth = 1.6;
      var sw = Math.min(w * 0.42, 120), shh = Math.min(slotGap - 4, 26);
      rr(ctx, w / 2 - sw / 2, midY - shh / 2, sw, shh, 9);
      ctx.fill(); ctx.stroke();
      mtx(ctx, 'y = 3', w / 2, midY + 1, Math.min(shh * 0.6, 15), MINT_D, 900, 'center', 'middle');
      ctx.restore();
    }

    /* 교점 그래프 — 왼쪽 아래 */
    var gy = r2.y + r2.h + h * 0.06;
    var avail = h - gy - h * 0.03;
    var gs = Math.min(w * 0.44, avail);
    if (gs > 54) {
      drawGraph(ctx, { x: padX, y: gy, w: gs, h: gs }, {
        range: [0, 3], t: t, minimal: gs < 130,
        sys: { e1: { a: 2, b: 3, c: 13 }, e2: { a: 2, b: 2, c: 10 } },
        cursor: { x: 2, y: 3 }, sealState: 'ok', solved: true, answer: { x: 2, y: 3 }
      });
    }
    /* 해독관 — 오른쪽 아래 */
    var opH = Math.min(h * 0.30, avail * 1.05, 150);
    if (opH > 40) drawOperator(ctx, w - padX - opH * 0.30, h - h * 0.03, opH, { t: t, glow: true });
  }

  global.Art4 = {
    load: load, rr: rr, txt: txt, mtx: mtx, measure: measure, clamp: clamp, lerp: lerp,
    shadow: shadow, noShadow: noShadow, wrap: wrap, fit: fit,
    drawBackdrop: drawBackdrop, drawMotes: drawMotes, drawBoard: drawBoard, deckHeader: deckHeader, layout: layout,
    drawProblemCard: drawProblemCard, drawSystem: drawSystem, drawRail: drawRail,
    drawSlotLine: drawSlotLine, drawJoint: drawJoint, drawDial: drawDial,
    drawSubRail: drawSubRail, drawPairCard: drawPairCard, drawPlate: drawPlate,
    drawGraph: drawGraph, drawNotes: drawNotes, drawNotePanel: drawNotePanel, drawDust: drawDust,
    drawOperator: drawOperator, drawBossStrip: drawBossStrip, drawTitle: drawTitle,
    fmtEq: fmtEq, IMG: IMG
  };
})(window);
