/* ==========================================================================
   arcade/g2/unit8-prob/js/art.js — 「사건 분기 터널 · 확률 팩트체크 관제소」 그래픽
   · 크림·민트 분기 터널: 갈림길 · 경우의 수 칸 · 확률 카드 · 게이지 · 적발 도장
   · 안내원(플레이어) · 팩트체크 심사관(보스) 스프라이트
   모든 도형은 캔버스에 직접 그린다 (외부 라이브러리 없음)
   ========================================================================== */
(function (global) {
  'use strict';

  var SANS = '"Pretendard","Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  var INK = '#22314a', SOFT = '#4f6484', DIM = '#7d8da6';
  var GOLD = '#ffc53d', GOLD_D = '#b38600', SKY = '#4dabf7';
  var MINT = '#2fbfa0', MINT_D = '#1a8a70', MINT_L = '#dff8ef', MINT_LL = '#f0fdf8';
  var ROSE = '#e2576f', ROSE_L = '#ffe6eb', ROSE_D = '#c23a55';
  var CREAM = '#fffdf4', LINE = '#e6e0cf', LINE2 = '#efe9da';

  var IMG = { wide: null, tall: null, guide: null, boss: null, loaded: 0, total: 4 };

  function load(cb) {
    var list = [
      ['wide', 'bg-wide.jpg'], ['tall', 'bg-tall.jpg'],
      ['guide', 'spr/guide.webp'], ['boss', 'spr/boss.webp']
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
  /* 큰 면의 둥근 카드 아래 — 매 프레임 shadowBlur 를 쓰면 dpr 2 폰에서 프레임이 떨어져(링크 34fps·도장 34fps),
     이 게임의 다른 UI 처럼 납작한 단색 받침(offset plate)으로 대신한다(시각적으로 같은 '0 4px 0' 계열). */
  function plate(ctx, color, x, y, w, h, r, offY) {
    ctx.save();
    ctx.fillStyle = color;
    rr(ctx, x, y + (offY === undefined ? 4 : offY), w, h, r);
    ctx.fill();
    ctx.restore();
  }
  function cover(ctx, img, w, h) {
    if (!img || !img.width || !img.complete) return false;
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return true;
  }
  function hit(hits, id, i, v, x, y, w, h) {
    if (!hits) return;
    hits.push({ id: id, i: i, v: v, x: x, y: y, w: w, h: h });
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }

  /* 굵은 표시(<b>)가 섞인 한 줄 텍스트를 폭에 맞춰 줄바꿈해 그린다 */
  function rich(ctx, html, x, y, maxW, size, col, hi, lineH, maxLines) {
    var segs = [], re = /<b>([\s\S]*?)<\/b>/g, last = 0, m;
    while ((m = re.exec(html))) {
      if (m.index > last) segs.push({ t: html.slice(last, m.index), b: false });
      segs.push({ t: m[1], b: true });
      last = m.index + m[0].length;
    }
    if (last < html.length) segs.push({ t: html.slice(last), b: false });

    var words = [];
    segs.forEach(function (s) {
      s.t.split(/(\s+)/).forEach(function (piece) {
        if (!piece) return;
        if (/^\s+$/.test(piece)) { if (words.length) words[words.length - 1].sp = true; return; }
        words.push({ t: piece, b: s.b, sp: false });
      });
    });

    var lines = [], cur = [], curW = 0;
    words.forEach(function (w) {
      var ww = measure(ctx, w.t, size, w.b ? 900 : 700) + (cur.length ? measure(ctx, ' ', size) : 0);
      if (curW + ww > maxW && cur.length) { lines.push(cur); cur = []; curW = 0; ww = measure(ctx, w.t, size, w.b ? 900 : 700); }
      cur.push(w); curW += ww;
    });
    if (cur.length) lines.push(cur);
    if (maxLines && lines.length > maxLines) lines = lines.slice(0, maxLines);

    lines.forEach(function (ln, li) {
      var total = 0;
      ln.forEach(function (w, wi) {
        total += measure(ctx, w.t, size, w.b ? 900 : 700) + (wi ? measure(ctx, ' ', size) : 0);
      });
      var cx = x + (maxW - total) / 2;
      ln.forEach(function (w) {
        ctx.font = (w.b ? 900 : 700) + ' ' + Math.max(6, size) + 'px ' + SANS;
        ctx.fillStyle = w.b ? (hi || INK) : (col || SOFT);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(w.t, cx, y + li * lineH);
        cx += measure(ctx, w.t, size, w.b ? 900 : 700) + measure(ctx, ' ', size);
      });
    });
    return y + lines.length * lineH;
  }

  /* --------------------------------------------------------------- 배경
     배경 사진 + 크림 베일을 매 프레임 풀스크린으로 그리면 dpr 2 폰에서 그 한 장이
     프레임을 54fps까지 떨어뜨렸다(분리 측정: 배경만 빼면 전 유형 60fps). 크기·dpr·이미지
     준비 상태가 그대로일 때는 기기 픽셀 그대로 오프스크린에 한 번 구워 두고 1:1로 복사한다. */
  var _bgGrad = null, _bgGradKey = '';
  var _bdCache = null, _bdKey = '';
  function drawBackdrop(ctx, w, h, tall, t) {
    var img = tall ? IMG.tall : IMG.wide;
    var imgReady = !!(img && img.complete && img.width);
    var tr = ctx.getTransform ? ctx.getTransform() : null;
    var dpr = Math.min(2, (tr && tr.a) || window.devicePixelRatio || 1);
    var key = w + 'x' + h + '|' + tall + '|' + dpr + '|' + (imgReady ? 1 : 0);
    if (!_bdCache || _bdKey !== key) {
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
      var g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#eaf6f1';
      g.fillRect(0, 0, w, h);
      if (cover(g, img, w, h)) {
        /* 배경 위 크림 베일(기존 호흡의 가운데 값으로 고정) */
        g.globalAlpha = 0.06;
        g.fillStyle = '#fff8e6';
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      } else {
        var bkey = w + 'x' + h;
        if (!_bgGrad || _bgGradKey !== bkey) {
          var gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#e6f7ff'); gr.addColorStop(0.55, '#f4fffb'); gr.addColorStop(1, '#fff8e6');
          _bgGrad = gr; _bgGradKey = bkey;
        }
        g.fillStyle = _bgGrad; g.fillRect(0, 0, w, h);
      }
      _bdCache = c; _bdKey = key;
    }
    ctx.drawImage(_bdCache, 0, 0, w, h);
  }

  /* --------------------------------------------------------------- 보드 */
  function drawBoard(ctx, r) {
    ctx.save();
    shadow(ctx, 'rgba(24,64,52,.20)', 22, 8);
    ctx.fillStyle = 'rgba(255,253,246,.96)';
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(26, r.w * 0.06));
    ctx.fill();
    noShadow(ctx);
    ctx.strokeStyle = 'rgba(214,232,222,.95)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    /* 안쪽 민트 라인 */
    ctx.strokeStyle = 'rgba(47,191,160,.20)';
    ctx.lineWidth = 1;
    rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, Math.min(22, r.w * 0.05));
    ctx.stroke();
    ctx.restore();
  }

  function deckHeader(ctx, r, label, time) {
    var h = Math.min(24, r.h * 0.09);
    var y = r.y + h * 0.5;
    /* 왼쪽 민트 램프 */
    ctx.save();
    ctx.fillStyle = MINT;
    ctx.beginPath();
    ctx.arc(r.x + 10, y, Math.max(2.4, h * 0.13), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    mtx(ctx, label, r.x + 19, y + 3.4, Math.min(10.5, h * 0.46), MINT_D, 900);
    if (time !== undefined) {
      mtx(ctx, time, r.x + r.w - 8, y + 3.4, Math.min(11, h * 0.5), DIM, 900, 'right');
    }
    ctx.strokeStyle = LINE2;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + h);
    ctx.lineTo(r.x + r.w - 8, r.y + h);
    ctx.stroke();
    return h;
  }

  /* 문제 카드 — 터널 표지판 */
  function drawProblemCard(ctx, r, html, opt) {
    opt = opt || {};
    var padX = Math.min(16, r.w * 0.035);
    var size = clamp(r.w * 0.032, 11.5, 17);
    var lineH = size * 1.42;
    ctx.save();
    ctx.fillStyle = 'rgba(240,253,248,.92)';
    ctx.strokeStyle = 'rgba(47,191,160,.35)';
    ctx.lineWidth = 1.4;
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.w * 0.03));
    ctx.fill(); ctx.stroke();
    /* 왼쪽 골드 띠 */
    ctx.fillStyle = GOLD;
    rr(ctx, r.x + 4, r.y + 6, 3, r.h - 12, 2);
    ctx.fill();
    ctx.restore();

    var tag = opt.tag || 'ASK';
    var ty = r.y + Math.min(14, r.h * 0.26);
    mtx(ctx, tag, r.x + padX, ty, Math.min(9.5, size * 0.63), GOLD_D, 900);

    var plain = stripTags(html);
    var lines = Math.max(1, Math.ceil(measure(ctx, plain, size, 700) / (r.w - padX * 2)));
    var y = r.y + r.h / 2 + (lines > 1 ? -lineH * 0.45 : size * 0.34) + (r.h > 46 ? 3 : 0);
    rich(ctx, html, r.x + padX, y, r.w - padX * 2, size, SOFT, INK, lineH, 3);
  }

  /* ------------------------------------------------------------- 제목 미리보기 */
  var _titleGrad = null, _titleGradKey = '';
  function drawTitle(ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var gkey = w + 'x' + h;
    if (!_titleGrad || _titleGradKey !== gkey) {
      var g0 = ctx.createLinearGradient(0, 0, w, h);
      g0.addColorStop(0, '#eefaf4'); g0.addColorStop(0.5, '#f7fffb'); g0.addColorStop(1, '#fff8e6');
      _titleGrad = g0; _titleGradKey = gkey;
    }
    ctx.fillStyle = _titleGrad;
    rr(ctx, 0, 0, w, h, 18);
    ctx.fill();

    /* 터널 아치 */
    ctx.save();
    ctx.strokeStyle = 'rgba(47,191,160,.30)';
    ctx.lineWidth = 2;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.30, w * (0.30 + i * 0.11), Math.PI * 0.92, Math.PI * 2.08);
      ctx.stroke();
    }
    ctx.restore();

    /* 갈림길 두 길 */
    var cx = w / 2, cy = h * 0.42;
    function path(sign, k) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + h * 0.30);
      ctx.quadraticCurveTo(cx + sign * w * 0.02, cy + h * 0.10, cx + sign * w * 0.30, cy - h * (0.04 + k * 0.03));
      ctx.stroke();
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(47,191,160,.35)';
    ctx.lineWidth = Math.max(6, w * 0.05);
    path(-1, 0); path(1, 1);
    ctx.strokeStyle = '#6fe0c4';
    ctx.lineWidth = Math.max(2, w * 0.016);
    path(-1, 0); path(1, 1);
    ctx.restore();

    /* 길 위의 표식 — 갈림길에 숫자, 두 길 끝에 + 와 × */
    var forkY = cy + h * 0.20;
    var items = [
      { s: '3', x: cx - w * 0.13, y: forkY, c: MINT_D, b: MINT },
      { s: '2', x: cx + w * 0.13, y: forkY, c: MINT_D, b: MINT },
      { s: '+', x: cx - w * 0.30, y: cy - h * 0.01, c: GOLD_D, b: GOLD },
      { s: '×', x: cx + w * 0.30, y: cy - h * 0.04, c: GOLD_D, b: GOLD }
    ];
    items.forEach(function (it, i) {
      var bob = Math.sin(t * 1.6 + i * 1.1) * h * 0.012;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      ctx.strokeStyle = it.b;
      ctx.lineWidth = 2;
      rr(ctx, it.x - w * 0.058, it.y - w * 0.052 + bob, w * 0.116, w * 0.104, w * 0.028);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      mtx(ctx, it.s, it.x, it.y + w * 0.022 + bob, w * 0.058, it.c, 900, 'center');
    });

    /* 아래: 확률 카드 — 작은 미리보기에서는 갈림길만 남긴다 */
    var tiny = h < 240;
    var fy = h * 0.70;
    if (!tiny) {
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(47,191,160,.5)';
    ctx.lineWidth = 1.8;
    rr(ctx, cx - w * 0.20, fy, w * 0.40, h * 0.22, 12);
    ctx.fill(); ctx.stroke();
    mtx(ctx, '1', cx - w * 0.055, fy + h * 0.10, w * 0.085, INK, 900, 'center');
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - w * 0.11, fy + h * 0.13); ctx.lineTo(cx + w * 0.11, fy + h * 0.13); ctx.stroke();
    mtx(ctx, '6', cx - w * 0.055, fy + h * 0.20, w * 0.085, INK, 900, 'center');
    mtx(ctx, '=', cx + w * 0.02, fy + h * 0.19, w * 0.07, DIM, 900, 'center');
    mtx(ctx, '?', cx + w * 0.10, fy + h * 0.19, w * 0.09, GOLD_D, 900, 'center');
    ctx.restore();
    }

    /* 안내원 */
    if (IMG.guide && IMG.guide.complete && IMG.guide.width) {
      var gh = h * 0.28, gw = gh * (IMG.guide.width / IMG.guide.height);
      var bx = w - gw * 0.86, by = h - gh * 0.94;
      ctx.save();
      ctx.globalAlpha = 0.98;
      ctx.drawImage(IMG.guide, bx, by + Math.sin(t * 1.4) * h * 0.008, gw, gh);
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------- 머리띠(보스) */
  function drawBossStrip(ctx, r, boss, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,251,240,.96)';
    ctx.strokeStyle = 'rgba(255,214,120,.9)';
    ctx.lineWidth = 1.4;
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill(); ctx.stroke();
    var hi = boss.hit > 0 ? boss.hit / 0.35 : 0;
    if (hi > 0) {
      ctx.globalAlpha = hi * 0.35;
      ctx.fillStyle = ROSE;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (IMG.boss && IMG.boss.complete && IMG.boss.width) {
      var bh = r.h * 0.96, bw = bh * (IMG.boss.width / IMG.boss.height);
      ctx.drawImage(IMG.boss, r.x + 4, r.y + (r.h - bh) / 2 + Math.sin(t * 2) * 1.2, bw, bh);
      txt(ctx, '팩트체크 심사관', r.x + bw + 10, r.y + r.h * 0.44, Math.min(13, r.h * 0.30), INK, 900);
      mtx(ctx, '남은 보고서', r.x + bw + 10, r.y + r.h * 0.80, Math.min(9, r.h * 0.22), DIM, 800);
    } else {
      txt(ctx, '팩트체크 심사관', r.x + 12, r.y + r.h * 0.5, Math.min(13, r.h * 0.32), INK, 900);
    }
    var hp = '';
    for (var i = 0; i < boss.max; i++) hp += (i < boss.hp ? '◆' : '◇');
    mtx(ctx, hp, r.x + r.w - 10, r.y + r.h * 0.60, Math.min(14, r.h * 0.34), '#' + 'c48d00', 900, 'right');
    ctx.restore();
  }

  /* 칸이 작아지면 줄 수를 줄여 타일을 키운다 (좁은 화면) */
  function pickCols(n, want, availW, gap) {
    var minTile = 60;
    var maxCols = Math.max(1, Math.floor((availW + gap) / (minTile + gap)));
    var cols = Math.min(want, maxCols);
    for (var c = cols; c >= 2; c--) if (n % c === 0) return c;
    return Math.max(1, cols);
  }

  /* ================================================================== ① GRID */
  /* 사건 판 — 칸을 골라 센다 */
  function drawGrid(ctx, area, d, o) {
    var hits = o.hits, t = o.t || 0;
    var marks = d.marks || [];
    var pad = Math.min(12, area.w * 0.028);
    var x0 = area.x + pad, y0 = area.y + pad;
    var w = area.w - pad * 2, h = area.h - pad * 2;

    var headH = Math.min(24, h * 0.10);
    txt(ctx, '사건 판', x0 + 2, y0 + headH * 0.72, Math.min(12.5, headH * 0.62), INK, 900);
    var marked = 0;
    for (var i = 0; i < marks.length; i++) if (marks[i]) marked++;
    var chipW = Math.min(96, w * 0.34), chipH = Math.min(21, headH * 0.95);
    ctx.save();
    ctx.fillStyle = MINT_LL;
    ctx.strokeStyle = 'rgba(47,191,160,.55)';
    ctx.lineWidth = 1.2;
    rr(ctx, x0 + w - chipW, y0 + 1, chipW, chipH, 10);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    mtx(ctx, '센 경우 ' + marked, x0 + w - chipW / 2, y0 + 1 + chipH * 0.52 + 3, Math.min(10, chipH * 0.52), MINT_D, 900, 'center');

    y0 += headH + 5; h -= headH + 5;

    var hintH = Math.min(22, h * 0.10);
    var hdrW = d.bundle ? Math.min(34, w * 0.085) : 0;
    var gap = Math.max(3, Math.min(6, w * 0.014));
    var availW = w - hdrW;
    var cols = d.bundle ? d.cols : pickCols(d.cells.length, d.cols, availW, 5);
    var rows = Math.ceil(d.cells.length / cols);
    /* 실제로 그려진 열·줄 수를 엔진에 돌려준다 — 좁은 화면에서 줄인 열 수에 맞춰
       방향키 커서가 움직이게(engine.js 키보드 처리) */
    if (o.out) { o.out.cols = cols; o.out.rows = rows; }
    var cwMax = Math.min(132, availW * 0.46);
    var cw = Math.min((availW - gap * (cols - 1)) / cols, cwMax);
    var gridW = cw * cols + gap * (cols - 1);
    var gx = x0 + hdrW + Math.max(0, (availW - gridW) / 2);
    var ch = (h - hintH - gap * (rows - 1)) / rows;
    var cellH = Math.min(ch, cw * 1.02);
    var gridH = cellH * rows + gap * (rows - 1);

    /* 사건 판 트레이 — 칸 묶음에 맞춰 높이를 잡고 가운데 둔다 */
    var trayH = h;
    var trayY = y0 + (h - trayH) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(240,253,248,.82)';
    ctx.strokeStyle = d.state === 'bad' ? 'rgba(226,87,111,.45)' : 'rgba(47,191,160,.30)';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 1.4;
    rr(ctx, x0 - 4, trayY, w + 8, trayH, 18);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    /* 터널 바닥 — 원근 결 */
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(47,191,160,.16)';
    ctx.lineWidth = 1;
    var vpx = x0 + w / 2, vpy = trayY - trayH * 0.35;
    for (var gl = 0; gl <= 8; gl++) {
      var bx = x0 + 6 + (w - 12) * gl / 8;
      var tx2 = vpx + (bx - vpx) * 0.30;
      ctx.beginPath();
      ctx.moveTo(tx2, trayY + 4);
      ctx.lineTo(bx, trayY + trayH - 4);
      ctx.stroke();
    }
    for (var gi = 1; gi <= 3; gi++) {
      var fy2 = trayY + trayH * (gi / 4);
      ctx.beginPath();
      ctx.moveTo(x0 + 10, fy2);
      ctx.quadraticCurveTo(x0 + w / 2, fy2 - trayH * 0.04, x0 + w - 10, fy2);
      ctx.stroke();
    }
    ctx.restore();

    var gy = trayY + Math.max(0, (trayH - hintH - gridH) * 0.5);

    var labels = [];
    for (var r = 0; r < rows; r++) {
      if (d.bundle) {
        var first = d.cells[r * cols];
        var hb = { x: gx - hdrW - 4, y: gy + r * (cellH + gap), w: hdrW - 2, h: cellH };
        var rowAll = true, rowMarked = 0;
        for (var c2 = 0; c2 < cols; c2++) { if (!marks[r * cols + c2]) rowAll = false; else rowMarked++; }
        ctx.save();
        ctx.fillStyle = rowAll ? MINT : '#f2fbf7';
        ctx.strokeStyle = MINT;
        ctx.lineWidth = 1.2;
        rr(ctx, hb.x, hb.y, hb.w, hb.h, 8);
        ctx.fill(); ctx.stroke();
        ctx.restore();
        mtx(ctx, first ? String(first.label).split('·')[0] : String(r + 1), hb.x + hb.w / 2, hb.y + hb.h * 0.46, Math.min(11, hb.h * 0.34), rowAll ? '#fff' : MINT_D, 900, 'center');
        mtx(ctx, rowMarked + '/' + cols, hb.x + hb.w / 2, hb.y + hb.h * 0.80, Math.min(8.5, hb.h * 0.24), rowAll ? '#eafff8' : DIM, 800, 'center');
        hit(hits, 'row', r, 'r' + r, hb.x, hb.y, hb.w, hb.h);
      }
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var cellObj = d.cells[idx];
        if (!cellObj) continue;
        var bx = gx + c * (cw + gap);
        var by = gy + r * (cellH + gap);
        var on = !!marks[idx];
        var state = d.state || 'idle';
        var bad = state === 'bad' && on && !cellObj.ok;
        var miss = state === 'bad' && !on && cellObj.ok;
        var goodOn = (state === 'ok' && on) || (state === 'bad' && on && cellObj.ok);
        ctx.save();
        ctx.fillStyle = bad ? ROSE_L : (goodOn ? MINT : (on ? MINT_L : '#fffdf6'));
        ctx.strokeStyle = bad ? ROSE : (goodOn ? MINT_D : (on ? MINT : LINE));
        ctx.lineWidth = on || goodOn ? 2 : 1.2;
        if (miss) { ctx.setLineDash([4, 3]); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; }
        if (d.cursor === idx && state === 'idle') {
          shadow(ctx, 'rgba(255,197,61,.6)', 10, 0);
        }
        rr(ctx, bx, by, cw, cellH, Math.min(9, cw * 0.22));
        ctx.fill(); ctx.stroke();
        noShadow(ctx);
        ctx.restore();
        var cs = Math.min(cw, cellH);
        var fs = Math.min(cellH * 0.40, cw * 0.30, 21);
        var lab = cellObj.label;
        if (lab.length >= 3) fs = Math.min(fs, cw * 0.26);
        else if (lab.length === 2) fs = Math.min(fs, cw * 0.34);
        mtx(ctx, lab, bx + cw / 2, by + cellH * 0.5 + fs * 0.36, fs, bad ? ROSE_D : (goodOn ? '#fff' : (on ? MINT_D : SOFT)), 900, 'center');
        if (on && !bad) {
          ctx.save();
          ctx.strokeStyle = goodOn ? '#eafff8' : MINT;
          ctx.lineWidth = Math.max(1.6, cs * 0.022);
          ctx.lineCap = 'round';
          var chk = Math.min(cs * 0.26, 26);
          ctx.beginPath();
          ctx.moveTo(bx + cw - chk * 1.55, by + chk * 0.95);
          ctx.lineTo(bx + cw - chk * 1.05, by + chk * 1.45);
          ctx.lineTo(bx + cw - chk * 0.35, by + chk * 0.55);
          ctx.stroke();
          ctx.restore();
        }
        if (d.cursor === idx && state === 'idle') {
          ctx.save();
          ctx.strokeStyle = GOLD_D;
          ctx.lineWidth = 2;
          rr(ctx, bx - 2, by - 2, cw + 4, cellH + 4, Math.min(10, cw * 0.24));
          ctx.stroke();
          ctx.restore();
        }
        hit(hits, 'cell', idx, String(idx), bx, by, cw, cellH);
      }
    }

    var hint = d.state === 'ok' ? '빠짐없이 셌어요' : d.state === 'bad' ? '빠뜨리거나 더 센 칸이 있어요'
      : (d.bundle ? '칸을 탭하거나, 줄 머리를 탭해 한 줄씩 세세요' : '물음에 맞는 칸을 모두 탭하세요');
    txt(ctx, hint, gx + gridW / 2, gy + gridH + hintH * 0.72, Math.min(11, hintH * 0.55),
      d.state === 'bad' ? ROSE_D : DIM, 800, 'center');
  }

  /* ================================================================== ② LINK */
  /* 갈림길 잇기 — 이어 붙이기(또는) vs 직렬 연결(그리고) */
  function drawLink(ctx, area, d, o) {
    var hits = o.hits, t = o.t || 0;
    var pad = Math.min(12, area.w * 0.03);
    var x0 = area.x + pad, y0 = area.y + pad;
    var w = area.w - pad * 2, h = area.h - pad * 2;
    var tall = area.h > area.w * 1.05;

    var toolH = Math.min(tall ? 96 : 78, h * 0.32);
    var fieldH = h - toolH - 10;
    var gapC = tall ? 14 : Math.min(58, w * 0.06);
    var cardH = Math.min(fieldH, tall ? (fieldH - gapC) / 2 : 236);
    var blockH = tall ? cardH * 2 + gapC : cardH;
    var top = y0 + Math.max(0, (fieldH - blockH) * 0.5);
    var cardW = tall ? w : (w - gapC) / 2;
    var rA = tall ? { x: x0, y: top, w: w, h: cardH } : { x: x0, y: top, w: cardW, h: cardH };
    var rB = tall ? { x: x0, y: top + cardH + gapC, w: w, h: cardH }
      : { x: x0 + cardW + gapC, y: top, w: cardW, h: cardH };

    var okNow = d.state === 'ok';
    var badNow = d.state === 'bad';

    function branch(r, data, side) {
      plate(ctx, okNow ? 'rgba(31,143,120,.22)' : 'rgba(31,120,96,.10)', r.x, r.y, r.w, r.h, 16, 4);
      ctx.save();
      ctx.fillStyle = okNow ? MINT_LL : '#fffdf6';
      ctx.strokeStyle = okNow ? MINT : 'rgba(47,191,160,.42)';
      ctx.lineWidth = okNow ? 2.2 : 1.4;
      if (badNow) { ctx.setLineDash([7, 5]); ctx.strokeStyle = 'rgba(226,87,111,.55)'; }
      rr(ctx, r.x, r.y, r.w, r.h, 16);
      ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      /* 갈림길 화살표 */
      ctx.save();
      ctx.globalAlpha = okNow ? 0.9 : 0.45;
      ctx.fillStyle = side < 0 ? MINT : GOLD;
      var ax = r.x + r.w - 18, ay = r.y + 16;
      ctx.beginPath();
      ctx.moveTo(ax - 9, ay - 6);
      ctx.lineTo(ax, ay + 1);
      ctx.lineTo(ax - 9, ay + 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      var fs = Math.min(r.w * 0.045, 14.5);
      txt(ctx, data.label, r.x + 14, r.y + fs * 1.7, fs, INK, 900);
      var items = data.items || '';
      ctx.save();
      ctx.font = '800 ' + Math.max(6, Math.min(fs * 0.82, 11.5)) + 'px ' + SANS;
      ctx.fillStyle = DIM;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      var maxW = r.w - 28, line = '', ly = r.y + fs * 1.7 + fs * 1.45;
      items.split(' ').forEach(function (wd) {
        var probe = line ? line + ' ' + wd : wd;
        if (ctx.measureText(probe).width > maxW && line) {
          ctx.fillText(line, r.x + 14, ly); line = wd; ly += fs * 1.25;
        } else line = probe;
      });
      if (line) ctx.fillText(line, r.x + 14, ly);
      ctx.restore();

      /* 경우 칸 — 카드 가운데에 경우를 하나씩 늘어놓는다 */
      var dn = Math.min(data.n, 12);
      if (dn > 0) {
        var ds = Math.min(18, (r.w - 60) / Math.max(dn, 1) * 0.62, r.h * 0.16);
        var totalW = dn * (ds * 2.1);
        var dx0 = r.x + (r.w - totalW) / 2 + ds * 1.05;
        var dy = r.y + r.h * 0.50;
        for (var di = 0; di < dn; di++) {
          var cx3 = dx0 + di * (ds * 2.1);
          ctx.save();
          ctx.fillStyle = okNow ? MINT : (side < 0 ? MINT_L : '#fff6dd');
          ctx.strokeStyle = okNow ? MINT_D : (side < 0 ? MINT : GOLD);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx3, dy, ds, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        if (data.n > 12) {
          mtx(ctx, '…', dx0 + dn * (ds * 2.1), dy + ds * 0.4, ds, DIM, 900, 'center');
        }
        mtx(ctx, data.n + '가지', r.x + r.w / 2, dy + ds * 2.4, Math.min(13, ds * 0.95), okNow ? MINT_D : DIM, 900, 'center');
      }

      /* 경우의 수 배지 */
      var bs = Math.min(r.h * 0.42, r.w * 0.24, 84);
      var bx = r.x + r.w - bs - 14, by = r.y + r.h - bs - 12;
      ctx.save();
      shadow(ctx, okNow ? 'rgba(31,143,120,.35)' : 'rgba(179,134,0,.18)', 8, 3);
      ctx.fillStyle = okNow ? MINT : '#fffdf2';
      ctx.strokeStyle = okNow ? MINT_D : GOLD;
      ctx.lineWidth = 1.8;
      rr(ctx, bx, by, bs, bs * 0.72, bs * 0.18);
      ctx.fill(); ctx.stroke();
      noShadow(ctx);
      ctx.restore();
      mtx(ctx, data.n + '가지', bx + bs / 2, by + bs * 0.72 * 0.62, Math.min(bs * 0.26, 15),
        okNow ? '#ffffff' : GOLD_D, 900, 'center');
      mtx(ctx, 'CASE', bx + bs / 2, by + bs * 0.72 * 0.88, Math.min(bs * 0.13, 7.5),
        okNow ? '#d8fff4' : 'rgba(179,134,0,.65)', 800, 'center');
    }

    branch(rA, d.a, -1);
    branch(rB, d.b, 1);

    /* 잇는 표식 — 두 카드 사이 */
    var mjx = tall ? x0 + w / 2 : rA.x + rA.w + gapC / 2;
    var mjy = tall ? rA.y + rA.h + gapC / 2 : rA.y + rA.h * 0.5;
    var sym = okNow ? (d.op === '+' ? '+' : '×') : '?';
    var symR = Math.min(tall ? 16 : 21, gapC * 0.62);
    ctx.save();
    if (okNow) shadow(ctx, 'rgba(255,197,61,.55)', 16, 0);
    ctx.fillStyle = okNow ? (d.op === '+' ? MINT : GOLD) : (badNow ? '#fff1f4' : '#ffffff');
    ctx.strokeStyle = okNow ? (d.op === '+' ? MINT_D : GOLD_D) : (badNow ? ROSE : 'rgba(47,191,160,.5)');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mjx, mjy, symR, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    noShadow(ctx);
    ctx.restore();
    mtx(ctx, sym, mjx, mjy + symR * 0.34, symR * 1.02, okNow ? '#ffffff' : (badNow ? ROSE_D : MINT_D), 900, 'center');

    if (okNow) {
      var k = Math.min(1, (d.okT || 0) * 2.4);
      ctx.save();
      ctx.globalAlpha = k;
      mtx(ctx, d.result, mjx, mjy - symR - 8, Math.min(15, symR * 0.8), GOLD_D, 900, 'center');
      ctx.restore();
    }
    if (badNow) {
      ctx.save();
      ctx.strokeStyle = ROSE;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      if (tall) { ctx.moveTo(mjx - 20, mjy); ctx.lineTo(mjx + 20, mjy); }
      else { ctx.moveTo(mjx, mjy - 20); ctx.lineTo(mjx, mjy + 20); }
      ctx.stroke();
      ctx.restore();
      mtx(ctx, '끊김', mjx, mjy + symR + 13, 10, ROSE_D, 900, 'center');
    }

    /* 조작 — 두 개의 잇기 노드 (좌우 자리 order 는 스텝마다 한 번 섞인다) */
    var ty = y0 + h - toolH;
    var gap2 = 8;
    var bw2 = (w - gap2) / 2;
    var opts = [
      { t: '이어 붙이기', s: '또는 → +', sym2: '+' },
      { t: '직렬 연결', s: '그리고 → ×', sym2: '×' }
    ];
    var order = d.order || [0, 1];
    order.forEach(function (act, pos) {
      var op = opts[act];
      var r = { x: x0 + pos * (bw2 + gap2), y: ty, w: bw2, h: toolH - 2 };
      var sel = d.pick === act;
      var good = sel && okNow, bad2 = sel && badNow;
      plate(ctx, good ? 'rgba(31,143,120,.30)' : 'rgba(30,80,66,.10)', r.x, r.y, r.w, r.h, 14, 3);
      ctx.save();
      ctx.fillStyle = good ? MINT : (bad2 ? ROSE_L : (sel ? MINT_L : '#ffffff'));
      ctx.strokeStyle = good ? MINT_D : (bad2 ? ROSE : (act === 0 ? 'rgba(47,191,160,.6)' : 'rgba(179,134,0,.55)'));
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      var cx2 = r.x + r.w / 2;
      mtx(ctx, op.sym2, cx2, r.y + r.h * 0.42, Math.min(r.h * 0.40, 26), good ? '#fff' : (act === 0 ? MINT_D : GOLD_D), 900, 'center');
      txt(ctx, op.t, cx2, r.y + r.h * 0.68, Math.min(r.h * 0.19, 13), good ? '#fff' : INK, 900, 'center');
      txt(ctx, op.s, cx2, r.y + r.h * 0.87, Math.min(r.h * 0.15, 10), good ? '#dcfff4' : DIM, 700, 'center');
      hit(hits, 'link', act, 'l' + act, r.x, r.y, r.w, r.h);
    });
  }

  /* ================================================================= ③ RATIO */
  /* 확률 카드 조립 — 칸을 보고 분자·분모를 올린다 */
  function drawRatio(ctx, area, d, o) {
    var hits = o.hits, t = o.t || 0;
    var pad = Math.min(12, area.w * 0.03);
    var x0 = area.x + pad, y0 = area.y + pad;
    var w = area.w - pad * 2, h = area.h - pad * 2;
    var tall = area.h > area.w * 1.02;

    /* --- 터널 칸 --- */
    var cols = d.cols || Math.min(d.total, 6);
    var rows = Math.ceil(d.total / cols);
    var gap = Math.max(2, Math.min(5, w * 0.012));
    var laneAreaW = tall ? (w - 14) : (w - Math.min(w * 0.36, 220) - 14);
    var cwMax = d.total <= 6 ? 104 : 92;
    var cw = Math.min((laneAreaW - gap * (cols - 1)) / cols, cwMax);
    var gridW = cw * cols + gap * (cols - 1);
    var gx = x0 + (tall ? 7 : 0) + Math.max(0, (laneAreaW - gridW) / 2);
    var capH = Math.min(18, h * 0.035);
    var cellHc = cw * 1.10;
    var bandNeed = capH + rows * cellHc + gap * (rows - 1) + 12;
    var bandH = Math.min(bandNeed, tall ? h * 0.46 : h * 0.60);

    /* --- 확률 카드 / 숫자 패드 --- */
    var padH = Math.min(52, h * 0.14);
    var cardW = tall ? Math.min(w * 0.68, 214) : Math.min(w * 0.28, 196);
    var cardH = tall ? clamp(h * 0.24, 112, 176) : Math.min(232, h * 0.52);
    var contentH = tall ? bandH + 14 + cardH : Math.max(bandH, cardH);
    var blockH = contentH + 14 + padH;
    var blockTop = y0 + Math.max(0, (h - blockH) * 0.5);

    var cellH = Math.min((bandH - capH - gap * (rows - 1)) / rows, cellHc);
    var gridH = cellH * rows + gap * (rows - 1);
    var gy = blockTop + capH + Math.max(0, (bandH - capH - gridH) * 0.5);

    txt(ctx, '터널 ' + d.total + '칸 · 사건 ' + d.hit + '칸', gx, blockTop + capH * 0.80,
      Math.min(11, capH * 0.80), DIM, 800);

    for (var i = 0; i < d.total; i++) {
      var lane = d.lanes[i] || { label: String(i + 1), ok: false };
      var r0 = Math.floor(i / cols), c0 = i % cols;
      var bx = gx + c0 * (cw + gap);
      var by = gy + r0 * (cellH + gap);
      ctx.save();
      if (lane.ok) {
        ctx.fillStyle = d.state === 'ok' ? MINT : MINT_L;
        ctx.strokeStyle = d.state === 'ok' ? MINT_D : MINT;
        ctx.lineWidth = 1.8;
      } else {
        ctx.fillStyle = '#fffdf6';
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1.1;
      }
      rr(ctx, bx, by, cw, cellH, Math.min(7, cw * 0.20));
      ctx.fill(); ctx.stroke();
      ctx.restore();
      var fs2 = Math.min(cellH * 0.40, cw * 0.32, 13);
      mtx(ctx, lane.label, bx + cw / 2, by + cellH * 0.5 + fs2 * 0.35, fs2,
        lane.ok ? (d.state === 'ok' ? '#fff' : MINT_D) : DIM, lane.ok ? 900 : 700, 'center');
    }

    /* --- 확률 카드 --- */
    var cardX = tall ? (x0 + (w - cardW) / 2) : (x0 + w - cardW);
    var cardY = tall ? (blockTop + bandH + 14) : (blockTop + (contentH - cardH) / 2);

    plate(ctx, d.state === 'ok' ? 'rgba(31,143,120,.20)' : 'rgba(30,80,66,.10)', cardX, cardY, cardW, cardH, 14, 4);
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = d.state === 'ok' ? MINT_D : (d.state === 'bad' ? ROSE : 'rgba(47,191,160,.5)');
    ctx.lineWidth = d.state === 'ok' || d.state === 'bad' ? 2.4 : 1.6;
    rr(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    mtx(ctx, 'PROBABILITY CARD', cardX + cardW * 0.5, cardY + Math.min(14, cardH * 0.11),
      Math.min(9, cardH * 0.055), GOLD_D, 900, 'center');

    var slotW = cardW * 0.66, slotH = cardH * 0.30;
    var slotX = cardX + (cardW - slotW) / 2;
    var numY = cardY + cardH * 0.20;
    var denY = cardY + cardH * 0.60;

    [[d.pick.num, numY, 'num'], [d.pick.den, denY, 'den']].forEach(function (sl) {
      var act = d.slot === sl[2];
      ctx.save();
      ctx.fillStyle = act ? MINT_L : '#f8fdfb';
      ctx.strokeStyle = act ? MINT_D : (sl[0] !== null && sl[0] !== '' ? MINT : LINE2);
      ctx.lineWidth = act ? 2.2 : 1.3;
      if (act) { ctx.setLineDash([5, 3]); }
      rr(ctx, slotX, sl[1], slotW, slotH, 10);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      var hasV = sl[0] !== null && sl[0] !== '' && sl[0] !== undefined;
      var ph2 = sl[2] === 'num' ? '사건 수' : '전체 수';
      mtx(ctx, hasV ? String(sl[0]) : ph2, slotX + slotW / 2, sl[1] + slotH * 0.68,
        hasV ? Math.min(slotH * 0.56, 24) : Math.min(slotH * 0.40, 12),
        hasV ? INK : (act ? MINT_D : DIM), hasV ? 900 : 700, 'center');
      hit(hits, 'slot', sl[2] === 'num' ? 0 : 1, sl[2], slotX, sl[1], slotW, slotH);
    });

    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + cardW * 0.16, cardY + cardH * 0.535);
    ctx.lineTo(cardX + cardW * 0.84, cardY + cardH * 0.535);
    ctx.stroke();
    ctx.restore();

    if (d.state === 'ok' && d.simplified) {
      mtx(ctx, '= ' + d.simplified, cardX + cardW / 2, cardY + cardH - 6, Math.min(12, cardH * 0.085), MINT_D, 900, 'center');
    }

    /* --- 숫자 카드 패드 --- */
    var padY = blockTop + contentH + 14;
    var n = d.pad.length;
    var pg = Math.min(8, w * 0.016);
    var pw = Math.min((w - pg * (n - 1)) / n, 92);
    var padX0 = x0 + Math.max(0, (w - (pw * n + pg * (n - 1))) / 2);
    txt(ctx, '숫자 카드', padX0 + 2, padY - 3, Math.min(9.5, padH * 0.18), DIM, 800);
    for (var k = 0; k < n; k++) {
      var px = padX0 + k * (pw + pg), py = padY;
      var used = (String(d.pick.num) === String(d.pad[k])) || (String(d.pick.den) === String(d.pad[k]));
      ctx.save();
      ctx.fillStyle = used ? '#f2f6f4' : '#ffffff';
      ctx.strokeStyle = used ? LINE2 : 'rgba(47,191,160,.55)';
      ctx.lineWidth = 1.4;
      rr(ctx, px, py, pw, padH - 4, 11);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      mtx(ctx, String(d.pad[k]), px + pw / 2, py + (padH - 4) * 0.62, Math.min((padH - 4) * 0.46, pw * 0.44, 20),
        used ? DIM : INK, 900, 'center');
      hit(hits, 'num', k, String(d.pad[k]), px, py, pw, padH - 4);
    }
  }

  /* ================================================================= ④ GAUGE */
  /* 소수 읽기에 맞는 목적격 조사 — 0.1·0.6·0.7·0.8·0.9는 받침이 있어 '을', 0.2·0.4·0.5는 '를' */
  function gaugeObj(p) {
    var d = String(p.toFixed(1)).slice(-1);
    return (d === '2' || d === '4' || d === '5' || d === '9') ? '를' : '을';
  }
  function drawGauge(ctx, area, d, o) {
    var hits = o.hits, t = o.t || 0;
    var pad = Math.min(14, area.w * 0.035);
    var x0 = area.x + pad, y0 = area.y + pad;
    var w = area.w - pad * 2, h = area.h - pad * 2;

    var barW = Math.min(w, 660);
    var barX = x0 + (w - barW) / 2;
    var barH = clamp(h * 0.11, 30, 50);
    var stripH = Math.min(42, h * 0.13);
    var blockH = 26 + barH + 46 + stripH;
    var blockTop = y0 + Math.max(6, (h - blockH) * 0.46);
    var barY = blockTop + 26 + barH * 0.5;
    var val = d.value;

    txt(ctx, '관제소 확률 게이지', barX, blockTop + Math.min(14, h * 0.045), Math.min(13, w * 0.03), INK, 900);
    /* 현재 값 칩 */
    var chipW = Math.min(112, w * 0.24), chipH = Math.min(24, h * 0.06);
    ctx.save();
    ctx.fillStyle = d.state === 'bad' ? ROSE_L : MINT_LL;
    ctx.strokeStyle = d.state === 'bad' ? ROSE : 'rgba(47,191,160,.55)';
    ctx.lineWidth = 1.3;
    rr(ctx, barX + barW - chipW, blockTop + 1, chipW, chipH, 10);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    mtx(ctx, '지금 ' + val.toFixed(2), barX + barW - chipW / 2, blockTop + 1 + chipH * 0.66,
      Math.min(11, chipH * 0.52), d.state === 'bad' ? ROSE_D : MINT_D, 900, 'center');

    /* 게이지 트랙 */
    ctx.save();
    ctx.fillStyle = '#f4f9f7';
    ctx.strokeStyle = 'rgba(47,191,160,.42)';
    ctx.lineWidth = 1.4;
    rr(ctx, barX, barY, barW, barH, barH * 0.26);
    ctx.fill(); ctx.stroke();
    /* 주어진 확률 p — 옅은 파랑 */
    ctx.fillStyle = 'rgba(77,171,247,.18)';
    rr(ctx, barX, barY, barW * d.p, barH, barH * 0.26);
    ctx.fill();
    /* 채워진 값 */
    if (val > 0) {
      ctx.fillStyle = d.state === 'bad' ? 'rgba(226,87,111,.20)' : 'rgba(47,191,160,.32)';
      rr(ctx, barX, barY, barW * val, barH, barH * 0.26);
      ctx.fill();
    }
    /* 눈금 */
    for (var i = 0; i <= 10; i++) {
      var tx = barX + barW * i / 10;
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(34,49,74,.30)' : 'rgba(34,49,74,.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx, barY);
      ctx.lineTo(tx, barY + barH * (i % 5 === 0 ? 0.34 : 0.22));
      ctx.stroke();
    }
    ctx.restore();

    /* p 표시 */
    ctx.save();
    ctx.strokeStyle = SKY;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(barX + barW * d.p, barY - 7);
    ctx.lineTo(barX + barW * d.p, barY + barH);
    ctx.stroke();
    ctx.restore();
    mtx(ctx, 'P = ' + d.p.toFixed(1), barX + barW * d.p, barY - 11, Math.min(11, barH * 0.30), '#1668a8', 900, 'center');

    /* 값 마커 */
    var mx = barX + barW * val;
    var mr = Math.max(9, barH * 0.36);
    ctx.save();
    shadow(ctx, 'rgba(31,120,96,.30)', 10, 3);
    ctx.fillStyle = d.state === 'ok' ? MINT_D : (d.state === 'bad' ? ROSE : MINT);
    ctx.beginPath();
    ctx.arc(mx, barY + barH * 0.5, mr, 0, Math.PI * 2);
    ctx.fill();
    noShadow(ctx);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(mx, barY + barH * 0.5, mr * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* 값 라벨 — 막대 아래 */
    mtx(ctx, val.toFixed(2), clamp(mx, barX + 22, barX + barW - 22), barY + barH + Math.min(18, barH * 0.48),
      Math.min(13, barH * 0.38), d.state === 'bad' ? ROSE_D : MINT_D, 900, 'center');
    mtx(ctx, '0', barX, barY + barH + Math.min(34, barH * 0.86), Math.min(10, barH * 0.28), DIM, 800, 'left');
    mtx(ctx, '1', barX + barW, barY + barH + Math.min(34, barH * 0.86), Math.min(10, barH * 0.28), DIM, 800, 'right');

    /* 수식 띠 */
    var fy = barY + barH + Math.min(58, h * 0.16);
    ctx.save();
    ctx.fillStyle = 'rgba(240,253,248,.95)';
    ctx.strokeStyle = 'rgba(47,191,160,.35)';
    ctx.lineWidth = 1.3;
    rr(ctx, barX, fy, barW, Math.min(42, h * 0.13), 12);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    var shown = d.state === 'ok'
      ? '1 − ' + d.p.toFixed(1) + ' = ' + val.toFixed(1)
      : '전체가 1 — ' + d.p.toFixed(1) + gaugeObj(d.p) + ' 1에서 빼면?';
    mtx(ctx, shown, barX + barW / 2, fy + Math.min(27, h * 0.085), Math.min(15, w * 0.036),
      d.state === 'ok' ? MINT_D : SOFT, 900, 'center');

    /* 게이지 전체가 탭 영역 */
    hit(hits, 'gauge', 0, 'g', barX, barY - 18, barW, barH + 46);
  }

  /* ================================================================= ⑤ STAMP */
  function drawStamp(ctx, area, d, o) {
    var hits = o.hits, t = o.t || 0;
    var pad = Math.min(12, area.w * 0.03);
    var x0 = area.x + pad, y0 = area.y + pad;
    var w = area.w - pad * 2, h = area.h - pad * 2;

    var toolH = Math.min(74, h * 0.28);
    var cardH = h - toolH - 10;

    /* 보고서 */
    plate(ctx, d.state === 'ok' ? 'rgba(31,143,120,.18)' : (d.state === 'bad' ? 'rgba(226,87,111,.18)' : 'rgba(60,50,20,.12)'), x0, y0, w, cardH, 14, 5);
    ctx.save();
    ctx.fillStyle = '#fffef8';
    ctx.strokeStyle = d.state === 'ok' ? MINT_D : (d.state === 'bad' ? ROSE : 'rgba(214,196,150,.9)');
    ctx.lineWidth = d.state === 'ok' || d.state === 'bad' ? 2.6 : 1.6;
    rr(ctx, x0, y0, w, cardH, 14);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    /* 머리 */
    mtx(ctx, d.claim.head || '확률 보고서', x0 + 14, y0 + Math.min(20, cardH * 0.15), Math.min(10, cardH * 0.075), GOLD_D, 900);
    ctx.save();
    ctx.strokeStyle = 'rgba(214,196,150,.7)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + 12, y0 + Math.min(28, cardH * 0.20));
    ctx.lineTo(x0 + w - 12, y0 + Math.min(28, cardH * 0.20));
    ctx.stroke();
    ctx.restore();

    /* 주장 문장 */
    var lsize = clamp(w * 0.045, 13, 21);
    var ly = y0 + cardH * 0.50;
    rich(ctx, d.claim.line, x0 + 14, ly, w - 28, lsize, INK, ROSE_D, lsize * 1.35, 3);

    if (d.claim.sub) {
      txt(ctx, d.claim.sub, x0 + w / 2, y0 + cardH - Math.min(18, cardH * 0.13), Math.min(10.5, cardH * 0.075), DIM, 800, 'center');
    }

    /* 도장 자국 */
    if (d.state === 'ok' || d.state === 'bad') {
      var k = Math.min(1, (d.stampT || 0) * 3.2);
      var isForged = d.verdict === 'forged';
      var sx = x0 + w * 0.62, sy = y0 + cardH * 0.30, sR = Math.min(cardH * 0.26, w * 0.22);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.20);
      ctx.globalAlpha = 0.92 * k;
      ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
      ctx.strokeStyle = isForged ? ROSE : MINT_D;
      ctx.fillStyle = isForged ? ROSE : MINT;
      ctx.lineWidth = Math.max(2.4, sR * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, sR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.10 * k;
      ctx.beginPath();
      ctx.arc(0, 0, sR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95 * k;
      txt(ctx, isForged ? '적발' : '승인', 0, sR * 0.24, sR * 0.62, isForged ? ROSE_D : MINT_D, 900, 'center');
      txt(ctx, isForged ? 'REJECT' : 'APPROVED', 0, -sR * 0.34, sR * 0.22, isForged ? ROSE_D : MINT_D, 800, 'center');
      ctx.restore();
    }

    /* 도장 두 개 */
    var ty = y0 + h - toolH;
    var gap = Math.min(12, w * 0.03);
    var bw = (w - gap) / 2;
    var stamps = [
      { v: 'true', t: '승 인', s: '맞는 보고서', col: MINT, colD: MINT_D, light: MINT_L },
      { v: 'forged', t: '적 발', s: '위조 보고서', col: ROSE, colD: ROSE_D, light: ROSE_L }
    ];
    stamps.forEach(function (st, i) {
      var r = { x: x0 + i * (bw + gap), y: ty, w: bw, h: toolH - 2 };
      var sel = d.pick === i;
      var good = sel && d.correct, bad2 = sel && d.state === 'bad';
      plate(ctx, good ? 'rgba(31,143,120,.24)' : 'rgba(60,40,40,.10)', r.x, r.y, r.w, r.h, 14, 3);
      ctx.save();
      ctx.fillStyle = good ? st.col : (bad2 ? '#fff5f7' : (sel ? st.light : '#ffffff'));
      ctx.strokeStyle = good ? st.colD : st.col;
      ctx.lineWidth = 2.2;
      rr(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      /* 손잡이 달린 도장 모양 */
      var cx2 = r.x + r.w / 2;
      var hd = Math.min(r.h * 0.34, 16);
      ctx.save();
      ctx.fillStyle = good ? '#ffffff' : st.colD;
      rr(ctx, cx2 - hd * 0.75, r.y + r.h * 0.12, hd * 1.5, hd * 0.55, hd * 0.22);
      ctx.fill();
      ctx.fillStyle = good ? st.colD : st.col;
      rr(ctx, cx2 - hd * 0.45, r.y + r.h * 0.12 + hd * 0.5, hd * 0.9, hd * 0.30, 3);
      ctx.fill();
      ctx.restore();
      txt(ctx, st.t, cx2, r.y + r.h * 0.66, Math.min(r.h * 0.30, 19), good ? '#ffffff' : st.colD, 900, 'center');
      txt(ctx, st.s, cx2, r.y + r.h * 0.87, Math.min(r.h * 0.17, 11), good ? '#ffe9ee' : DIM, 700, 'center');
      hit(hits, 'stamp', i, st.v, r.x, r.y, r.w, r.h);
    });
  }

  /* ------------------------------------------------------------------ 먼지 */
  function drawDust(ctx, dust, t) {
    if (!dust || !dust.length) return;
    ctx.save();
    dust.forEach(function (p) {
      var k = 1 - p.t / p.dur;
      ctx.globalAlpha = Math.max(0, k) * 0.9;
      ctx.fillStyle = p.color || '#ffd166';
      ctx.beginPath();
      ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t + 40 * p.t * p.t, Math.max(0.6, p.r * k), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  global.Art8 = {
    load: load,
    drawBackdrop: drawBackdrop, drawBoard: drawBoard, deckHeader: deckHeader,
    drawProblemCard: drawProblemCard, drawTitle: drawTitle, drawBossStrip: drawBossStrip,
    drawGrid: drawGrid, drawLink: drawLink, drawRatio: drawRatio, drawGauge: drawGauge, drawStamp: drawStamp,
    drawDust: drawDust,
    rr: rr, txt: txt, mtx: mtx, measure: measure, hit: hit, stripTags: stripTags, clamp: clamp,
    IMG: IMG
  };
})(window);
