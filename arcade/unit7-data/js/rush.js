/* 러시 아워 캔버스 연출 — 손님이 상대도수 비율대로 몰려와 간식을 산다.
   좌표계는 800×480 고정, 화면 폭에 맞춰 스케일. */
window.UNIT7Rush = (function () {
  'use strict';

  const LW = 800, LH = 480;
  const BASE = 232;          // 부스 바닥
  const COUNTER_Y = 168;     // 계산대 높이
  const HORIZON = 236;

  const SKIN = ['#ffe0c2', '#f7cfa6', '#e8b98c', '#ffd9b8'];
  const HAT = ['#ff8a5b', '#4dabf7', '#ff7fb0', '#51cf66', '#ffc53d', '#b197fc', '#20c997'];

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, k) => a + (b - a) * k;

  function run(canvas, opt, hooks) {
    hooks = hooks || {};
    const ctx = canvas.getContext('2d');
    const stalls = opt.stalls.map((s, i) => Object.assign({}, s, {
      x: LW * (0.2 + 0.3 * i),
      stock: opt.stock[i],
      demand: Math.round(s.rel * opt.total),
      served: 0,
      missedTotal: 0
    }));

    /* ── 손님 명단: 비율만큼 정확히, 도착 순서는 섞는다 ── */
    const bag = [];
    stalls.forEach((s, i) => { for (let k = 0; k < s.demand; k++) bag.push(i); });
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = bag[i]; bag[i] = bag[j]; bag[j] = t;
    }

    const servedCount = [0, 0, 0];
    const guests = [];
    const lastTs = [null, null, null];
    const t0base = 0.35, span = 5.4;

    bag.forEach((si, idx) => {
      const k = servedCount[si]++;
      const t0 = t0base + (idx / Math.max(1, bag.length - 1)) * span + Math.random() * 0.45;
      const walk1 = 0.85 + Math.random() * 0.35;
      const arrive = t0 + walk1;
      const prev = lastTs[si];
      const ts = Math.max(arrive, prev == null ? arrive : prev + 0.115);
      lastTs[si] = ts;
      const s = stalls[si];
      const slot = k % 21;
      const g = {
        si, k, t0, walk1, ts,
        ok: k < s.stock,
        color: HAT[(k * 3 + si * 5) % HAT.length],
        skin: SKIN[(k + si) % SKIN.length],
        seed: Math.random() * 9,
        start: { x: LW * 0.5 + (Math.random() * 90 - 45), y: 505 },
        spot: {
          x: s.x + ((slot % 3) - 1) * 17,
          y: BASE + 30 + Math.floor(slot / 3) * 14
        },
        counter: { x: s.x + ((slot % 2) ? 26 : -26), y: BASE + 18 },
        exit: { x: s.x + (k % 2 ? -1 : 1) * (120 + (k % 5) * 12), y: 520 }
      };
      guests.push(g);
    });

    const coins = [];
    const bubbles = [];
    let started = performance.now();
    let last = 0, raf = 0, done = false;
    const DUR = 11.3;

    function fit() {
      const cssW = canvas.clientWidth || 640;
      const cssH = Math.round(cssW * 0.6);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.height = cssH + 'px';
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      const sc = (cssW / LW) * dpr;
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
    }

    function posOf(g, t) {
      if (t < g.t0) return null;
      const tArr = g.t0 + g.walk1;
      if (t < tArr) {
        const k = easeOut((t - g.t0) / g.walk1);
        return { x: lerp(g.start.x, g.spot.x, k), y: lerp(g.start.y, g.spot.y, k), a: 1, sc: 1 };
      }
      if (t < g.ts) {
        return { x: g.spot.x, y: g.spot.y + Math.sin(t * 5 + g.seed) * 1.6, a: 1, sc: 1 };
      }
      if (t < g.ts + 0.22) {
        const k = easeOut((t - g.ts) / 0.22);
        return { x: lerp(g.spot.x, g.counter.x, k), y: lerp(g.spot.y, g.counter.y, k), a: 1, sc: 1 };
      }
      if (t < g.ts + 0.45) return { x: g.counter.x, y: g.counter.y, a: 1, sc: 1 };
      const k = (t - (g.ts + 0.45)) / 0.95;
      if (k >= 1) return null;
      return {
        x: lerp(g.counter.x, g.exit.x, k),
        y: lerp(g.counter.y, g.exit.y, k),
        a: Math.max(0, 1 - Math.max(0, k - 0.5) * 2),
        sc: 1
      };
    }

    function servedAt(si, t) {
      let n = 0;
      for (const g of guests) {
        if (g.si === si && g.ok && g.ts + 0.3 <= t) n++;
      }
      return n;
    }

    /* ── 배경 ─────────────────────────────────────────── */
    function sky() {
      const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
      g.addColorStop(0, '#a9def9');
      g.addColorStop(1, '#e7f7ff');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LW, HORIZON + 30);

      circle(ctx, 690, 62, 30, '#ffe681');
      circle(ctx, 690, 62, 22, '#fff2b0');

      ctx.fillStyle = 'rgba(255,255,255,.85)';
      [[120, 74, 1], [300, 52, .8], [520, 88, .7], [770, 120, .6]].forEach(([x, y, s]) => {
        ctx.beginPath();
        ctx.ellipse(x, y, 34 * s, 15 * s, 0, 0, 7); ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + 24 * s, y + 5 * s, 24 * s, 12 * s, 0, 0, 7); ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x - 26 * s, y + 6 * s, 20 * s, 10 * s, 0, 0, 7); ctx.fill();
      });

      // 관람차 실루엣
      const fx = 748, fy = 150, fr = 45;
      ctx.strokeStyle = '#cfe3f2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); ctx.stroke();
      }
      ctx.strokeStyle = '#bcd6e8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 26, HORIZON + 40); ctx.moveTo(fx, fy); ctx.lineTo(fx + 26, HORIZON + 40); ctx.stroke();

      // 잔디
      const gg = ctx.createLinearGradient(0, HORIZON, 0, LH);
      gg.addColorStop(0, '#c8ecad');
      gg.addColorStop(1, '#a8df8c');
      ctx.fillStyle = gg;
      ctx.fillRect(0, HORIZON, LW, LH - HORIZON);

      // 길
      ctx.fillStyle = 'rgba(255,248,216,.85)';
      ctx.beginPath();
      ctx.moveTo(LW / 2 - 60, HORIZON);
      ctx.lineTo(LW / 2 + 60, HORIZON);
      ctx.lineTo(LW / 2 + 190, LH);
      ctx.lineTo(LW / 2 - 190, LH);
      ctx.closePath(); ctx.fill();

      // 울타리
      ctx.fillStyle = '#fff';
      for (let x = 6; x < LW; x += 34) {
        rr(ctx, x, HORIZON - 26, 7, 30, 3); ctx.fill();
      }
      ctx.fillStyle = '#eaf7ff';
      ctx.fillRect(0, HORIZON - 22, LW, 6);
    }

    function drawStall(s, si, t) {
      const w = 152, h = 108, x = s.x, top = BASE - h;
      ctx.fillStyle = 'rgba(31,71,110,.10)';
      ctx.beginPath(); ctx.ellipse(x, BASE + 6, 82, 12, 0, 0, 7); ctx.fill();

      // 본체
      rr(ctx, x - w / 2, top, w, h, 14);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#e3ecf5'; ctx.stroke();

      // 어닝(차양)
      ctx.save();
      rr(ctx, x - w / 2 - 6, top - 16, w + 12, 30, 12);
      ctx.clip();
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : s.color;
        ctx.fillRect(x - w / 2 - 6 + i * ((w + 12) / 10), top - 16, (w + 12) / 10, 30);
      }
      ctx.restore();
      rr(ctx, x - w / 2 - 6, top - 16, w + 12, 30, 12);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(34,49,74,.08)'; ctx.stroke();

      // 간판
      rr(ctx, x - 52, top + 18, 104, 30, 15);
      ctx.fillStyle = s.accent; ctx.fill();
      ctx.fillStyle = '#22314a';
      ctx.font = '700 19px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.icon + ' ' + s.name, x, top + 34);

      // 진열대
      rr(ctx, x - w / 2 + 12, COUNTER_Y + 12, w - 24, 30, 10);
      ctx.fillStyle = s.accent; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 5; i++) circle(ctx, x - 44 + i * 22, COUNTER_Y + 27, 7, 'rgba(255,255,255,.75)');

      // 재고 표시
      const left = Math.max(0, s.stock - servedAt(si, t));
      const soldOut = left <= 0;
      rr(ctx, x - 40, BASE - 24, 80, 22, 11);
      ctx.fillStyle = soldOut ? '#ffe3e3' : '#fff';
      ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = soldOut ? '#ff8787' : '#e3ecf5'; ctx.stroke();
      ctx.fillStyle = soldOut ? '#e03131' : '#4f6484';
      ctx.font = '800 14px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.fillText(soldOut ? '품절!' : '재고 ' + left, x, BASE - 12);
    }

    function drawGuest(g, t) {
      const p = posOf(g, t);
      if (!p || p.a <= 0.02) return;
      const x = p.x, y = p.y;
      ctx.globalAlpha = p.a;

      ctx.fillStyle = 'rgba(31,71,110,.13)';
      ctx.beginPath(); ctx.ellipse(x, y + 10, 9, 3.6, 0, 0, 7); ctx.fill();

      // 다리
      const step = Math.sin(t * 14 + g.seed) * 2.4;
      ctx.strokeStyle = '#3b4b66'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 3.5, y + 4); ctx.lineTo(x - 3.5 + step, y + 11);
      ctx.moveTo(x + 3.5, y + 4); ctx.lineTo(x + 3.5 - step, y + 11); ctx.stroke();

      // 몸
      rr(ctx, x - 7, y - 6, 14, 12, 6);
      ctx.fillStyle = g.color; ctx.fill();

      // 머리
      circle(ctx, x, y - 12, 6.6, g.skin);
      // 모자
      ctx.beginPath();
      ctx.arc(x, y - 13, 6.8, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fillStyle = g.color; ctx.fill();
      ctx.fillRect(x - 7.4, y - 15.4, 14.8, 2.6);

      // 눈
      ctx.fillStyle = '#22314a';
      circle(ctx, x - 2.3, y - 11.6, 1.05, '#22314a');
      circle(ctx, x + 2.3, y - 11.6, 1.05, '#22314a');

      // 불만 말풍선
      if (!g.ok && t > g.ts + 0.22 && t < g.ts + 1.15) {
        const by = y - 26 - Math.sin((t - g.ts) * 6) * 1.5;
        circle(ctx, x, by, 9, '#ffd8d8');
        ctx.strokeStyle = '#ff8787'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, by, 9, 0, 7); ctx.stroke();
        ctx.fillStyle = '#e03131';
        ctx.font = '800 13px system-ui,sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('!', x, by + 1);
      }
      ctx.globalAlpha = 1;
    }

    function drawCoin(c, t) {
      const k = (t - c.t0) / 0.85;
      if (k < 0 || k >= 1) return;
      const y = c.y - 46 * easeOut(k);
      ctx.globalAlpha = 1 - k * k;
      circle(ctx, c.x, y, 7, '#ffc53d');
      circle(ctx, c.x - 1.5, y - 1.5, 4.2, '#ffe681');
      ctx.fillStyle = '#b57e00';
      ctx.font = '800 9px system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('₩', c.x, y + 1);
      ctx.globalAlpha = 1;
    }

    function hud(t, total) {
      rr(ctx, 16, 14, 300, 52, 18);
      ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();

      circle(ctx, 44, 40, 11, '#ffc53d');
      circle(ctx, 41, 37, 6, '#ffe681');
      ctx.fillStyle = '#22314a';
      ctx.font = '900 22px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(String(total), 62, 41);

      ctx.fillStyle = '#4f6484';
      ctx.font = '700 13px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.fillText('러시 아워', 150, 30);
      rr(ctx, 150, 42, 148, 10, 5);
      ctx.fillStyle = '#e3ecf5'; ctx.fill();
      const w = Math.max(0, Math.min(1, t / DUR));
      rr(ctx, 150, 42, Math.max(4, 148 * w), 10, 5);
      ctx.fillStyle = '#4dabf7'; ctx.fill();
    }

    function frame(now) {
      if (done) return;
      const t = (now - started) / 1000;
      // 코인 생성
      for (const g of guests) {
        if (g.ok && t >= g.ts + 0.3 && !g._coin) {
          g._coin = true;
          coins.push({ x: g.counter.x, y: g.counter.y - 20, t0: t });
        }
        if (!g.ok && t >= g.ts + 0.25 && !g._bad) {
          g._bad = true;
          stalls[g.si].missedTotal++;
          if (hooks.onMiss) hooks.onMiss();
        }
      }

      sky();
      stalls.forEach((s, si) => drawStall(s, si, t));

      // 손님: 뒤쪽(작은 y)부터
      const list = guests.map(g => ({ g, p: posOf(g, t) })).filter(o => o.p);
      list.sort((a, b) => a.p.y - b.p.y);
      list.forEach(o => drawGuest(o.g, t));

      coins.forEach(c => drawCoin(c, t));

      let total = 0;
      for (let i = 0; i < stalls.length; i++) total += servedAt(i, t);
      hud(t, total);
      if (hooks.onTick) hooks.onTick(total);

      if (t >= DUR) {
        done = true;
        const result = stalls.map(s => {
          const sold = Math.min(s.demand, s.stock);
          return {
            id: s.id, name: s.name, icon: s.icon,
            stock: s.stock, demand: s.demand,
            sold, missed: Math.max(0, s.demand - s.stock),
            left: Math.max(0, s.stock - s.demand)
          };
        });
        if (hooks.onDone) hooks.onDone({ stalls: result, coins: total });
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    fit();
    window.addEventListener('resize', fit);
    started = performance.now();
    raf = requestAnimationFrame(frame);

    return {
      stop() {
        done = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', fit);
      }
    };
  }

  return { run };
})();
