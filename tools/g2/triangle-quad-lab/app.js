/* 삼각형 · 사각형의 성질 실험기 — 중2 6단원 수학도구 */
(function () {
  "use strict";

  /* ══════ 효과음 — Web Audio API · 외부 파일 없음 · 공용 음소거(pickle-tools-sfx) ══════ */
  var SFX = (function () {
    var KEY = "pickle-tools-sfx", on = true, ac = null;
    try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}
    function ctx() {
      if (!on) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) { try { ac = new AC(); } catch (e) { return null; } }
      if (ac.state === "suspended" && ac.resume) { try { ac.resume(); } catch (e) {} }
      return ac;
    }
    function tone(f, dur, type, vol, at) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + (at || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
    }
    return {
      on: function () { return on; },
      toggle: function () { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} return on; },
      click: function () { tone(620, 0.05, "triangle", 0.045); },
      tick: function () { tone(880, 0.04, "square", 0.03); },
      reveal: function () { tone(520, 0.09, "sine", 0.06); tone(780, 0.1, "sine", 0.045, 0.07); },
      correct: function () { tone(660, 0.09, "sine", 0.07); tone(880, 0.12, "sine", 0.07, 0.09); tone(1320, 0.16, "sine", 0.05, 0.19); },
      wrong: function () { tone(220, 0.15, "triangle", 0.08); tone(165, 0.2, "triangle", 0.06, 0.11); }
    };
  })();
  function syncSfxBtn(btn) {
    if (!btn) return;
    var on = SFX.on();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    btn.textContent = on ? "🔊 효과음" : "🔇 효과음";
  }

  var DEG = Math.PI / 180;
  var masked = false;

  /* ══════════════════════════════════════════════════
     공통 유틸
     ══════════════════════════════════════════════════ */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function cross(a, b) { return a.x * b.y - a.y * b.x; }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function norm(a) {
    var l = Math.sqrt(a.x * a.x + a.y * a.y);
    if (!l) return { x: 1, y: 0 };
    return { x: a.x / l, y: a.y / l };
  }
  function fmt1(n) {
    var r = Math.round(n * 10) / 10;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  /* 0.1° 단위 정수(tenths)를 "53°" · "57.3°" 꼴 문자열로 */
  function degStr(tenths) {
    var neg = tenths < 0;
    if (neg) tenths = -tenths;
    var whole = Math.floor(tenths / 10), frac = tenths % 10;
    var s = frac === 0 ? String(whole) : whole + "." + frac;
    return (neg ? "−" : "") + s + "°";
  }
  /* ∠PVQ의 크기(도) */
  function angleAt(P, V, Q) {
    var u = sub(P, V), v = sub(Q, V);
    var den = Math.sqrt(dot(u, u) * dot(v, v)) || 1;
    return Math.acos(clamp(dot(u, v) / den, -1, 1)) / DEG;
  }
  function clonePt(p) { return { x: p.x, y: p.y }; }

  /* ── 캔버스 DPR·크기 관리 ── */
  function setupCanvas(canvas) {
    var ctx = canvas.getContext("2d");
    var state = { W: 0, H: 0, dpr: 1 };
    function resize(minH, maxH, ratio) {
      var box = canvas.parentElement;
      var cssW = box.clientWidth;
      if (!cssW) return false;
      var cssH = Math.round(clamp(cssW * ratio, minH, maxH));
      if (cssW === state.W && cssH === state.H) return false;
      state.W = cssW; state.H = cssH;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * state.dpr);
      canvas.height = Math.round(cssH * state.dpr);
      canvas.style.height = cssH + "px";
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      return true;
    }
    return { ctx: ctx, s: state, resize: resize };
  }

  /* ── 글자(흰 테두리 halo) 캔버스 안으로 자동 클램프 ── */
  function paintText(ctx, text, x, y, o) {
    o = o || {};
    var size = o.size || 12;
    ctx.font = (o.weight || 800) + " " + size + 'px "Noto Sans KR","Apple SD Gothic Neo",system-ui,sans-serif';
    var w = ctx.measureText(text).width;
    var al = o.align || "left";
    var pad = o.pad == null ? 5 : o.pad;
    if (o.W) {
      if (al === "center") x = clamp(x, pad + w / 2, o.W - pad - w / 2);
      else if (al === "right") x = clamp(x, pad + w, o.W - pad);
      else x = clamp(x, pad, o.W - pad - w);
    }
    if (o.H) y = clamp(y, pad + size * 0.62, o.H - pad - size * 0.62);
    ctx.textAlign = al;
    ctx.textBaseline = "middle";
    if (o.halo !== false) {
      ctx.lineJoin = "round";
      ctx.lineWidth = o.haloW || Math.max(3.5, size * 0.36);
      ctx.strokeStyle = o.haloColor || "rgba(255,255,255,.95)";
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = o.color || "#1e293b";
    ctx.fillText(text, x, y);
    return { x: x, y: y, w: w };
  }

  /* ── 수학 각도(반시계 +) 호를 화면 좌표에 긋기 (y 반전 반영) ── */
  function strokeArcMath(ctx, c, rad, a0, a1, color, lw) {
    var n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 0.07));
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      var x = c.x + Math.cos(a) * rad;
      var y = c.y - Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = lw;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }
  /* 두 방향 사이의 (작은) 회전각으로 정규화 */
  function shortDiff(a0, a1) {
    var d = a1 - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  }

  /* ══════════════════════════════════════════════════
     실험실 1 — 삼각형의 외심 · 내심
     ══════════════════════════════════════════════════ */
  var triCanvas = document.getElementById("triCanvas");
  var triC = setupCanvas(triCanvas), tctx = triC.ctx, ts = triC.s;
  var triPreset = document.getElementById("triPreset");
  var triViewSeg = document.getElementById("triViewSeg");
  var triPill = document.getElementById("triPill");
  var triNote = document.getElementById("triNote");
  var stAngA = document.getElementById("stAngA"), stAngB = document.getElementById("stAngB"), stAngC = document.getElementById("stAngC");
  var stOPos = document.getElementById("stOPos"), stRad = document.getElementById("stRad");
  var relBOCBox = document.getElementById("relBOCBox"), relBICBox = document.getElementById("relBICBox");
  var relBOC = document.getElementById("relBOC"), relBOCSub = document.getElementById("relBOCSub");
  var relBIC = document.getElementById("relBIC"), relBICSub = document.getElementById("relBICSub");

  var TRI_PRESETS = [
    { name: "예각삼각형", A: { x: -3.4, y: -2.4 }, B: { x: 4.0, y: -2.4 }, C: { x: 0.6, y: 2.9 } },
    { name: "직각삼각형", A: { x: -3.0, y: -2.2 }, B: { x: 3.2, y: -2.2 }, C: { x: -3.0, y: 3.0 } },
    { name: "둔각삼각형", A: { x: 0.0, y: 0.284 }, B: { x: -2.5, y: -1.6 }, C: { x: 2.5, y: -1.6 } },
    { name: "정삼각형", A: { x: -3.0, y: -2.2 }, B: { x: 3.0, y: -2.2 }, C: { x: 0.0, y: 3.0 } },
    { name: "이등변삼각형", A: { x: 0.0, y: 2.466 }, B: { x: -2.9, y: -2.0 }, C: { x: 2.9, y: -2.0 } }
  ];
  var triState = { A: clonePt(TRI_PRESETS[0].A), B: clonePt(TRI_PRESETS[0].B), C: clonePt(TRI_PRESETS[0].C) };
  var triView = "both";

  function triGeom(A, B, C) {
    var a = dist(B, C), b = dist(C, A), c = dist(A, B);
    var s = (a + b + c) / 2;
    var area = Math.abs(cross(sub(B, A), sub(C, A))) / 2;
    var d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    var a2 = A.x * A.x + A.y * A.y, b2 = B.x * B.x + B.y * B.y, c2 = C.x * C.x + C.y * C.y;
    var ox = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
    var oy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
    var R = dist({ x: ox, y: oy }, A);
    var ix = (a * A.x + b * B.x + c * C.x) / (a + b + c);
    var iy = (a * A.y + b * B.y + c * C.y) / (a + b + c);
    var r = area / s;
    var angA = angleAt(B, A, C), angB = angleAt(A, B, C);
    var angC = Math.max(0, 180 - angA - angB);
    return { a: a, b: b, c: c, s: s, area: area, ox: ox, oy: oy, R: R, ix: ix, iy: iy, r: r, angA: angA, angB: angB, angC: angC };
  }

  /* 드래그 가능 여부: 꼭짓점·각도·외접원이 화면 밖으로 나가지 않도록 */
  function triValid(A, B, C) {
    var pts = [A, B, C];
    for (var i = 0; i < 3; i++) {
      if (Math.abs(pts[i].x) > 6.9 || Math.abs(pts[i].y) > 4.2) return false;
    }
    var g = triGeom(A, B, C);
    if (!isFinite(g.R) || !(g.R > 0)) return false;
    if (Math.min(g.angA, g.angB, g.angC) < 16) return false;
    if (Math.abs(g.ox) + g.R > 7.45 || Math.abs(g.oy) + g.R > 5.2) return false;
    return true;
  }

  function oppSide(v) { return v === "A" ? "BC" : (v === "B" ? "AC" : "AB"); }

  function triUpdate() {
    var A = triState.A, B = triState.B, C = triState.C;
    var g = triGeom(A, B, C);
    var ta = Math.round(g.angA * 10), tb = Math.round(g.angB * 10), tc = Math.round(g.angC * 10);
    /* 두 각이 같으면(이등변삼각형) 그 둘을 먼저 반올림하고 나머지를 180°에서 빼서 대칭과 합 180°를 지킨다 */
    if (Math.abs(g.angB - g.angC) < 0.05) { tb = Math.round(g.angB * 10); tc = tb; ta = 1800 - 2 * tb; }
    else if (Math.abs(g.angA - g.angC) < 0.05) { ta = Math.round(g.angA * 10); tc = ta; tb = 1800 - 2 * ta; }
    else if (Math.abs(g.angA - g.angB) < 0.05) { ta = Math.round(g.angA * 10); tb = ta; tc = 1800 - 2 * ta; }
    else { tc = 1800 - ta - tb; }
    if (tc < 0) tc = Math.round(g.angC * 10);
    var mx = Math.max(g.angA, g.angB, g.angC);
    var type = Math.abs(mx - 90) < 0.35 ? "right" : (mx < 90 ? "acute" : "obtuse");
    var typeName = type === "right" ? "직각삼각형" : (type === "acute" ? "예각삼각형" : "둔각삼각형");
    var rightV = g.angA === mx ? "A" : (g.angB === mx ? "B" : "C");
    var isEqui = Math.abs(g.angA - 60) < 0.4 && Math.abs(g.angB - 60) < 0.4;

    triCanvas.setAttribute("aria-label",
      "삼각형 ABC의 외심과 내심 그림. " + (masked ? "각도와 위치 판정은 가려져 있습니다." :
        typeName + ", ∠A " + degStr(ta) + ", ∠B " + degStr(tb) + ", ∠C " + degStr(tc) + "."));

    var triAria = "삼각형 ABC의 외심과 내심 그림. " + typeName + ", ∠A " + degStr(ta) + ", ∠B " + degStr(tb) + ", ∠C " + degStr(tc) +
      ". 외심 O의 위치: " + (type === "right" ? "빗변 " + oppSide(rightV) + " 중점" : (type === "acute" ? "삼각형 내부" : "삼각형 외부"));
    if (window.ToolMask) ToolMask.aria(triCanvas, triAria); else triCanvas.setAttribute("aria-label", masked ? "가려진 그림" : triAria);

    if (masked) {
      stAngA.textContent = "?"; stAngB.textContent = "?"; stAngC.textContent = "?";
      stOPos.textContent = "?"; stRad.textContent = "?";
      relBOC.textContent = "?"; relBIC.textContent = "?";
      relBOCSub.textContent = "가리기 켜짐 — ∠A를 보고 ∠BOC를 먼저 구해 보세요.";
      relBICSub.textContent = "가리기 켜짐 — ∠A를 보고 ∠BIC를 먼저 구해 보세요.";
      relBOCBox.classList.add("off"); relBICBox.classList.add("off");
      triPill.textContent = "🙈 가리기 켜짐";
      triNote.textContent = "가리기 켜짐 — 그림을 보고 삼각형의 종류, 외심 O의 위치, ∠BOC·∠BIC의 크기를 먼저 말해 보세요.";
    } else {
      stAngA.textContent = degStr(ta); stAngB.textContent = degStr(tb); stAngC.textContent = degStr(tc);
      stOPos.textContent = type === "right" ? "빗변 " + oppSide(rightV) + " 중점" : (type === "acute" ? "삼각형 내부" : "삼각형 외부");
      stRad.textContent = fmt1(g.R) + " · " + fmt1(g.r);
      if (ta <= 900 || (type === "right" && rightV === "A")) {
        var dispTa = (type === "right" && rightV === "A") ? 900 : ta;
        relBOC.textContent = "∠BOC = 2∠A = " + degStr(2 * dispTa);
        relBOCSub.textContent = "같은 호 BC에 대한 원주각 ∠A의 2배가 중심각 ∠BOC예요.";
      } else {
        relBOC.textContent = "∠BOC = 360° − 2∠A = " + degStr(3600 - 2 * ta);
        relBOCSub.textContent = "∠A가 둔각이면 외심이 삼각형 밖에 있어 ∠BOC는 360° − 2∠A로 계산해요.";
      }
      relBIC.textContent = "∠BIC = 90° + ∠A/2 = " + degStr(Math.round(900 + ta / 2));
      relBICSub.textContent = "내심 I는 항상 삼각형 내부에 있어요. ∠IBC + ∠ICB = 90° − ∠A/2.";
      relBOCBox.classList.remove("off"); relBICBox.classList.remove("off");
      triPill.textContent = typeName;
      if (isEqui) {
        triNote.textContent = "정삼각형은 외심과 내심이 같은 점이에요! 외접원과 내접원은 중심만 같고 크기는 달라요.";
      } else if (type === "right") {
        triNote.textContent = "직각삼각형이에요. 외심 O는 빗변 " + oppSide(rightV) + "의 중점에 놓여요.";
      } else if (type === "obtuse") {
        triNote.textContent = "둔각삼각형이에요. 외심 O가 삼각형 밖에 있어요. 내심 I는 늘 삼각형 안에 있어요.";
      } else {
        triNote.textContent = "예각삼각형이에요. 외심 O와 내심 I가 모두 삼각형 안에 있어요.";
      }
    }
    triDraw(g, ta, tb, tc);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function triDraw(g, ta, tb, tc) {
    var W = ts.W, H = ts.H;
    if (!W || !H) return;
    var ctx = tctx;
    var A = triState.A, B = triState.B, C = triState.C;
    var sc = Math.min(W / 15.8, H / 11.2);
    var cx = W / 2, cy = H / 2;
    function S(p) { return { x: cx + p.x * sc, y: cy - p.y * sc }; }
    var pA = S(A), pB = S(B), pC = S(C);
    var O = { x: g.ox, y: g.oy }, I = { x: g.ix, y: g.iy };
    var pO = S(O), pI = S(I);
    var showO = triView !== "in", showI = triView !== "circ";
    var fs = clamp(sc * 0.31, 10.5, 13.5);
    var fsBig = clamp(sc * 0.36, 11.5, 15);
    var arcR = clamp(sc * 0.52, 15, 22);
    var oR = clamp(sc * 0.6, 17, 25), iR = clamp(sc * 0.6, 17, 25);
    if (showO && showI && dist(pO, pI) < 6) { oR = clamp(sc * 0.74, 20, 30); iR = clamp(sc * 0.4, 12, 16); }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, W, H);

    /* 삼각형 채움 */
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.closePath();
    ctx.fillStyle = "rgba(77,149,236,.10)"; ctx.fill();

    /* 원 내부 옅은 채움 */
    if (showO) {
      ctx.beginPath(); ctx.arc(pO.x, pO.y, g.R * sc, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(245,159,0,.06)"; ctx.fill();
    }
    if (showI) {
      ctx.beginPath(); ctx.arc(pI.x, pI.y, g.r * sc, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(122,92,240,.10)"; ctx.fill();
    }

    /* 외심: 세 변의 수직이등분선 + 반지름 OB, OC */
    if (showO) {
      ctx.save();
      ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(224,123,12,.55)";
      [[A, B], [B, C], [C, A]].forEach(function (s) {
        var m = { x: (s[0].x + s[1].x) / 2, y: (s[0].y + s[1].y) / 2 };
        var d = norm({ x: -(s[1].y - s[0].y), y: s[1].x - s[0].x });
        var p1 = S({ x: m.x - d.x * 24, y: m.y - d.y * 24 });
        var p2 = S({ x: m.x + d.x * 24, y: m.y + d.y * 24 });
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(232,137,12,.9)";
      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y); ctx.lineTo(pB.x, pB.y);
      ctx.moveTo(pO.x, pO.y); ctx.lineTo(pC.x, pC.y);
      ctx.stroke();
      ctx.restore();
    }

    /* 내심: 세 내각의 이등분선 + 변 BC까지의 반지름 */
    if (showI) {
      ctx.save();
      ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(91,63,208,.55)";
      [[A, B, C], [B, C, A], [C, A, B]].forEach(function (t) {
        var V = t[0], P = t[1], Q = t[2];
        var d = norm(add(norm(sub(P, V)), norm(sub(Q, V))));
        var e = sub(Q, P);
        var den = cross(d, e);
        var len = Math.abs(den) > 1e-9 ? Math.abs(cross(sub(P, V), e) / den) : 4;
        var E = { x: V.x + d.x * len, y: V.y + d.y * len };
        var pV = S(V), pE = S(E);
        ctx.beginPath(); ctx.moveTo(pV.x, pV.y); ctx.lineTo(pE.x, pE.y); ctx.stroke();
      });
      ctx.setLineDash([]);
      var bc = sub(C, B);
      var tp = dot(sub(I, B), bc) / dot(bc, bc);
      var pF = S({ x: B.x + bc.x * tp, y: B.y + bc.y * tp });
      ctx.lineWidth = 1.7; ctx.strokeStyle = "rgba(91,63,208,.85)";
      ctx.beginPath(); ctx.moveTo(pI.x, pI.y); ctx.lineTo(pF.x, pF.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(pF.x, pF.y, 3, 0, Math.PI * 2); ctx.fillStyle = "#7a5cf0"; ctx.fill();
      ctx.restore();
    }

    /* 원 둘레 */
    if (showO) {
      ctx.beginPath(); ctx.arc(pO.x, pO.y, g.R * sc, 0, Math.PI * 2);
      ctx.lineWidth = 2.4; ctx.strokeStyle = "#e8890c"; ctx.stroke();
    }
    if (showI) {
      ctx.beginPath(); ctx.arc(pI.x, pI.y, g.r * sc, 0, Math.PI * 2);
      ctx.lineWidth = 2.4; ctx.strokeStyle = "#7a5cf0"; ctx.stroke();
    }

    /* 삼각형 둘레 */
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.closePath();
    ctx.lineWidth = 2.6; ctx.strokeStyle = "#1c63bd"; ctx.lineJoin = "round"; ctx.stroke();

    /* 세 내각 호 (각도 값은 꼭짓점 이름 옆 바깥에 표시) */
    [[A, B, C], [B, C, A], [C, A, B]].forEach(function (t) {
      var V = t[0], P = t[1], Q = t[2];
      var a1 = Math.atan2(P.y - V.y, P.x - V.x);
      var a2 = Math.atan2(Q.y - V.y, Q.x - V.x);
      var dd = shortDiff(a1, a2);
      var pV = S(V);
      strokeArcMath(ctx, pV, arcR, a1, a1 + dd, "rgba(37,65,95,.75)", 1.6);
    });

    /* 중심각 호: ∠BOC (주황), ∠BIC (보라) */
    if (showO) {
      var aB = Math.atan2(B.y - O.y, B.x - O.x), aC = Math.atan2(C.y - O.y, C.x - O.x);
      var dO = shortDiff(aB, aC);
      strokeArcMath(ctx, pO, oR, aB, aB + dO, "rgba(224,123,12,.95)", 3.2);
    }
    if (showI) {
      var bB = Math.atan2(B.y - I.y, B.x - I.x), bC = Math.atan2(C.y - I.y, C.x - I.x);
      var dI = shortDiff(bB, bC);
      strokeArcMath(ctx, pI, iR, bB, bB + dI, "rgba(91,63,208,.95)", 3.2);
    }

    /* 중심 점 */
    var dOIpx = dist(pO, pI);
    if (showO) {
      ctx.beginPath(); ctx.arc(pO.x, pO.y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e8890c"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
    }
    if (showI) {
      ctx.beginPath(); ctx.arc(pI.x, pI.y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = "#7a5cf0"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
    }
    if (showO && showI && dOIpx < 6) {
      ctx.beginPath(); ctx.arc(pO.x, pO.y, 9, 0, Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = "#e8890c"; ctx.stroke();
      if (!masked) paintText(ctx, "O = I", pO.x, pO.y - 24, { color: "#a4610a", size: fsBig, weight: 900, align: "center", W: W, H: H });
    } else if (showO && showI) {
      var uOI = norm(sub(pI, pO));
      paintText(ctx, "O", pO.x - uOI.x * 18, pO.y - uOI.y * 18, { color: "#a4570a", size: fsBig + 1, weight: 900, align: "center", W: W, H: H });
      paintText(ctx, "I", pI.x + uOI.x * 18, pI.y + uOI.y * 18, { color: "#4a35a8", size: fsBig + 1, weight: 900, align: "center", W: W, H: H });
    } else if (showO) {
      paintText(ctx, "O", pO.x + 13, pO.y - 13, { color: "#a4570a", size: fsBig + 1, weight: 900, align: "center", W: W, H: H });
    } else {
      paintText(ctx, "I", pI.x + 13, pI.y + 13, { color: "#4a35a8", size: fsBig + 1, weight: 900, align: "center", W: W, H: H });
    }

    /* 꼭짓점 점 + 이름 + 각도(바깥쪽으로 나란히) */
    var G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
    [[A, pA, "A", ta], [B, pB, "B", tb], [C, pC, "C", tc]].forEach(function (t) {
      var w = t[0], p = t[1], name = t[2], val = t[3];
      ctx.beginPath(); ctx.arc(p.x, p.y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#1c63bd"; ctx.stroke();
      var dir = norm(sub(w, G));
      var dx = dir.x, dy = -dir.y; /* 화면 좌표 방향 */
      var al = dx > 0.3 ? "left" : (dx < -0.3 ? "right" : "center");
      var d1 = 16, d2 = 16 + (fs + 2.5) * 1.3;
      paintText(ctx, name, p.x + dx * d1, p.y + dy * d1, { color: "#14498f", size: fs + 2.5, weight: 900, align: al, W: W, H: H });
      paintText(ctx, masked ? "?" : degStr(val), p.x + dx * d2, p.y + dy * d2, { color: "#3d5873", size: fs, weight: 800, align: al, W: W, H: H });
    });
  }

  /* ── 실험실 1: 드래그 ── */
  var triDrag = null;
  function triScale() { return Math.min(ts.W / 15.8, ts.H / 11.2); }
  function triScreenToWorld(px, py) {
    var sc = triScale();
    return { x: (px - ts.W / 2) / sc, y: (ts.H / 2 - py) / sc };
  }
  function triCanvasPos(e) {
    var r = triCanvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function triVertexAt(px, py) {
    var sc = triScale();
    var best = null, bd = 26;
    ["A", "B", "C"].forEach(function (k) {
      var p = triState[k];
      var sx = ts.W / 2 + p.x * sc, sy = ts.H / 2 - p.y * sc;
      var d = Math.sqrt((sx - px) * (sx - px) + (sy - py) * (sy - py));
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function triApplyVertex(key, cand) {
    var t = { A: clonePt(triState.A), B: clonePt(triState.B), C: clonePt(triState.C) };
    cand = { x: clamp(cand.x, -6.9, 6.9), y: clamp(cand.y, -4.2, 4.2) };
    t[key] = cand;
    if (triValid(t.A, t.B, t.C)) {
      triState = t;
      return true;
    }
    var old = triState[key], best = clonePt(old);
    var lo = 0, hi = 1;
    for (var i = 0; i < 14; i++) {
      var mid = (lo + hi) / 2;
      t[key] = { x: old.x + (cand.x - old.x) * mid, y: old.y + (cand.y - old.y) * mid };
      if (triValid(t.A, t.B, t.C)) { best = { x: t[key].x, y: t[key].y }; lo = mid; } else hi = mid;
    }
    triState[key] = best;
    return false;
  }
  triCanvas.addEventListener("pointerdown", function (e) {
    var pos = triCanvasPos(e);
    var key = triVertexAt(pos.x, pos.y);
    if (!key) return;
    triDrag = key;
    e.preventDefault();
    if (triCanvas.setPointerCapture) { try { triCanvas.setPointerCapture(e.pointerId); } catch (err) {} }
    triCanvas.style.cursor = "grabbing";
  });
  triCanvas.addEventListener("pointermove", function (e) {
    var pos = triCanvasPos(e);
    if (!triDrag) {
      triCanvas.style.cursor = triVertexAt(pos.x, pos.y) ? "grab" : "default";
      return;
    }
    e.preventDefault();
    var w = triScreenToWorld(pos.x, pos.y);
    triApplyVertex(triDrag, w);
    triPreset.value = "5";
    triUpdate();
  });
  function triDragEnd(e) {
    if (!triDrag) return;
    triDrag = null;
    triCanvas.style.cursor = "grab";
    if (e && e.pointerId != null && triCanvas.releasePointerCapture) {
      try { triCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  triCanvas.addEventListener("pointerup", triDragEnd);
  triCanvas.addEventListener("pointercancel", triDragEnd);

  function sameTri(t, p) {
    return Math.abs(t.A.x - p.A.x) < 1e-6 && Math.abs(t.A.y - p.A.y) < 1e-6 &&
      Math.abs(t.B.x - p.B.x) < 1e-6 && Math.abs(t.B.y - p.B.y) < 1e-6 &&
      Math.abs(t.C.x - p.C.x) < 1e-6 && Math.abs(t.C.y - p.C.y) < 1e-6;
  }
  triPreset.addEventListener("change", function () {
    var idx = parseInt(triPreset.value, 10);
    if (idx === 5) {
      /* ‘직접 옮긴 삼각형’을 골랐을 때: 지금 도형이 프리셋과 같으면 그 프리셋으로 표시 */
      for (var i = 0; i < TRI_PRESETS.length; i++) {
        if (sameTri(triState, TRI_PRESETS[i])) { triPreset.value = String(i); break; }
      }
      triUpdate();
      return;
    }
    if (!(idx >= 0 && idx < TRI_PRESETS.length)) return;
    var p = TRI_PRESETS[idx];
    triState = { A: clonePt(p.A), B: clonePt(p.B), C: clonePt(p.C) };
    triUpdate();
  });
  triViewSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-view]") : null;
    if (!b) return;
    triView = b.getAttribute("data-view");
    triViewSeg.querySelectorAll("button").forEach(function (x) {
      x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    triUpdate();
  });

  /* ══════════════════════════════════════════════════
     실험실 2 — 이등변삼각형의 성질
     ══════════════════════════════════════════════════ */
  var isoCanvas = document.getElementById("isoCanvas");
  var isoC = setupCanvas(isoCanvas), ictx = isoC.ctx, is = isoC.s;
  var isoRange = document.getElementById("isoRange"), isoOut = document.getElementById("isoOut");
  var isoQuick = document.getElementById("isoQuick");
  var isoPill = document.getElementById("isoPill"), isoNote = document.getElementById("isoNote");
  var stIsoApex = document.getElementById("stIsoApex"), stIsoBase = document.getElementById("stIsoBase");
  var stIsoSum = document.getElementById("stIsoSum"), stIsoBis = document.getElementById("stIsoBis");
  var isoProps = document.getElementById("isoProps");
  var isoApex = 70;
  var ISO_L = 5;

  var ISO_PROPS = [
    "∠B = ∠C — 두 밑각의 크기가 같다",
    "AB = AC — 길이가 같은 두 변(등변)이 있다",
    "AD ⊥ BC — 꼭지각의 이등분선은 밑변에 수직",
    "BD = DC — 꼭지각의 이등분선은 밑변을 이등분",
    "AD는 중선 · 높이 · 꼭지각의 이등분선이 모두 같은 직선"
  ];
  isoProps.innerHTML = ISO_PROPS.map(function (txt, i) {
    return '<div class="prop' + (i === ISO_PROPS.length - 1 ? " wide" : "") + '" data-i="' + i + '"><span class="mk">✓</span><span>' + txt + '</span></div>';
  }).join("");

  function tickAt(ctx, p, dir, len, count, gap, color) {
    var nx = -dir.y, ny = dir.x;
    ctx.save();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.lineCap = "round";
    for (var i = 0; i < count; i++) {
      var off = (i - (count - 1) / 2) * gap;
      var bx = p.x + dir.x * off, by = p.y + dir.y * off;
      ctx.beginPath();
      ctx.moveTo(bx - nx * len / 2, by - ny * len / 2);
      ctx.lineTo(bx + nx * len / 2, by + ny * len / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function isoUpdate() {
    var baseTenths = 900 - isoApex * 5; /* (180° − 꼭지각) ÷ 2, 0.1° 단위 */
    var btStr = degStr(baseTenths);
    isoRange.value = isoApex;
    isoOut.textContent = isoApex + "°";
    isoQuick.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-deg"), 10) === isoApex ? "true" : "false");
    });
    isoCanvas.setAttribute("aria-label",
      "이등변삼각형 ABC. 꼭지각 ∠A " + isoApex + "°, 두 밑각 " + btStr + ", 꼭지각의 이등분선 AD가 밑변 BC를 수직이등분합니다.");
    var isoAria = "이등변삼각형 ABC. 꼭지각 ∠A " + isoApex + "°, 두 밑각 " + btStr + ", 꼭지각의 이등분선 AD가 밑변 BC를 수직이등분합니다.";
    if (window.ToolMask) ToolMask.aria(isoCanvas, isoAria); else isoCanvas.setAttribute("aria-label", masked ? "가려진 그림" : isoAria);

    if (masked) {
      /* 꼭지각은 슬라이더로 주어진 값이므로 그대로 보여 주고, 두 밑각·합·이등분선 성질만 가린다 */
      stIsoApex.textContent = isoApex + "°"; stIsoBase.textContent = "?"; stIsoSum.textContent = "?"; stIsoBis.textContent = "?";
      isoPill.textContent = "🙈 가리기 켜짐";
      isoNote.textContent = "가리기 켜짐 — 꼭지각을 보고 두 밑각의 크기와 꼭지각의 이등분선이 밑변과 어떤 관계인지 먼저 말해 보세요.";
      isoProps.querySelectorAll(".prop").forEach(function (el) {
        el.className = "prop" + (el.getAttribute("data-i") === "4" ? " wide q" : " q");
        el.querySelector(".mk").textContent = "?";
      });
    } else {
      stIsoApex.textContent = isoApex + "°";
      stIsoBase.textContent = btStr;
      stIsoSum.textContent = degStr(1800 - isoApex * 10);
      stIsoBis.textContent = "밑변 수직이등분 ✓";
      isoPill.textContent = "AB = AC인 이등변삼각형";
      if (isoApex === 60) {
        isoNote.textContent = "꼭지각이 60°면 두 밑각도 60° — 정삼각형이에요! 세 각이 모두 같고 꼭지각의 이등분선은 밑변을 수직이등분해요.";
      } else if (isoApex > 110) {
        isoNote.textContent = "꼭지각이 " + isoApex + "°로 커지면 두 밑각은 (180° − " + isoApex + "°) ÷ 2 = " + btStr + "로 작아져요. 그래도 늘 서로 같아요.";
      } else {
        isoNote.textContent = "꼭지각이 " + isoApex + "°일 때 두 밑각은 (180° − " + isoApex + "°) ÷ 2 = " + btStr + "로 서로 같아요. 보라 점선 AD는 밑변을 수직으로 이등분해요.";
      }
      isoProps.querySelectorAll(".prop").forEach(function (el) {
        el.className = "prop" + (el.getAttribute("data-i") === "4" ? " wide on" : " on");
        el.querySelector(".mk").textContent = "✓";
      });
    }
    isoDraw();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function isoDraw() {
    var W = is.W, H = is.H;
    if (!W || !H) return;
    var ctx = ictx;
    var al = isoApex * DEG;
    var half = ISO_L * Math.sin(al / 2), h = ISO_L * Math.cos(al / 2);
    var padX = 54, padTop = 44, padBot = 50;
    var sc = Math.min((W - 2 * padX) / Math.max(2 * half, 0.6), (H - padTop - padBot) / h, 80);
    var cx = W / 2;
    var midY = padTop + (H - padTop - padBot) / 2;
    var baseY = midY + (h * sc) / 2;
    function S(p) { return { x: cx + p.x * sc, y: baseY - p.y * sc }; }
    var wA = { x: 0, y: h }, wB = { x: -half, y: 0 }, wC = { x: half, y: 0 }, wD = { x: 0, y: 0 };
    var pA = S(wA), pB = S(wB), pC = S(wC), pD = S(wD);
    var fs = clamp(sc * 0.34, 10.5, 14.5);
    var arcR = clamp(sc * 0.55, 16, 26);
    var narrow = 2 * half * sc < 120;
    var apexOutside = (arcR + fs) * Math.tan(al / 2) < fs * 1.6;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    /* 삼각형 */
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.closePath();
    ctx.fillStyle = "rgba(77,149,236,.10)"; ctx.fill();
    ctx.lineWidth = 2.6; ctx.strokeStyle = "#1c63bd"; ctx.lineJoin = "round"; ctx.stroke();

    /* 꼭지각의 이등분선 AD */
    ctx.save();
    ctx.setLineDash([7, 5]); ctx.lineWidth = 2.2; ctx.strokeStyle = "#7a5cf0";
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pD.x, pD.y); ctx.stroke();
    ctx.restore();

    /* D의 직각 표시 (DA는 위, DB는 왼쪽) */
    var ra = 10;
    ctx.save(); ctx.lineWidth = 1.8; ctx.strokeStyle = "#5b3fd0";
    ctx.beginPath();
    ctx.moveTo(pD.x - ra, pD.y); ctx.lineTo(pD.x - ra, pD.y - ra); ctx.lineTo(pD.x, pD.y - ra);
    ctx.stroke(); ctx.restore();

    /* 빗금: 두 변 AB·AC에 두 개, BD·DC에 하나 */
    var uAB = norm(sub(pB, pA)), uAC = norm(sub(pC, pA));
    tickAt(ctx, { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 }, uAB, 9, 2, 4.5, "#1c63bd");
    tickAt(ctx, { x: (pA.x + pC.x) / 2, y: (pA.y + pC.y) / 2 }, uAC, 9, 2, 4.5, "#1c63bd");
    var uBase = norm(sub(pC, pB));
    tickAt(ctx, { x: (pB.x + pD.x) / 2, y: (pB.y + pD.y) / 2 }, uBase, 10, 1, 0, "#1c63bd");
    tickAt(ctx, { x: (pD.x + pC.x) / 2, y: (pD.y + pC.y) / 2 }, uBase, 10, 1, 0, "#1c63bd");

    /* 세 각의 호 */
    var aAB = Math.atan2(wB.y - wA.y, wB.x - wA.x), aAC = Math.atan2(wC.y - wA.y, wC.x - wA.x);
    strokeArcMath(ctx, pA, arcR, aAB, aAB + shortDiff(aAB, aAC), "rgba(28,99,189,.85)", 2);
    var aBA = Math.atan2(wA.y - wB.y, wA.x - wB.x), aBC = Math.atan2(wC.y - wB.y, wC.x - wB.x);
    strokeArcMath(ctx, pB, arcR, aBA, aBA + shortDiff(aBA, aBC), "rgba(28,99,189,.85)", 2);
    var aCA = Math.atan2(wA.y - wC.y, wA.x - wC.x), aCB = Math.atan2(wB.y - wC.y, wB.x - wC.x);
    strokeArcMath(ctx, pC, arcR, aCA, aCA + shortDiff(aCA, aCB), "rgba(28,99,189,.85)", 2);

    /* 각도 라벨 */
    var baseVal = masked ? "?" : degStr(900 - isoApex * 5);
    var apexVal = isoApex + "°"; /* 꼭지각은 주어진 값 — 가리기 중에도 표시 */
    if (apexOutside) {
      paintText(ctx, apexVal, pA.x + fs * 0.8, pA.y - fs * 1.35, { color: "#14498f", size: fs + 1, weight: 900, align: "left", W: W, H: H });
    } else {
      paintText(ctx, apexVal, pA.x, pA.y + arcR + fs * 0.9, { color: "#14498f", size: fs + 1, weight: 900, align: "center", W: W, H: H });
    }
    if (narrow) {
      paintText(ctx, baseVal, pB.x - 10, pB.y + fs * 1.25, { color: "#14498f", size: fs, weight: 800, align: "right", W: W, H: H });
      paintText(ctx, baseVal, pC.x + 10, pC.y + fs * 1.25, { color: "#14498f", size: fs, weight: 800, align: "left", W: W, H: H });
    } else {
      var bB = norm(add(norm(sub(wA, wB)), norm(sub(wC, wB))));
      var lpB = S({ x: wB.x + bB.x * (arcR + fs * 0.85) / sc, y: wB.y + bB.y * (arcR + fs * 0.85) / sc });
      paintText(ctx, baseVal, lpB.x, lpB.y, { color: "#14498f", size: fs, weight: 800, align: "center", W: W, H: H });
      var bC = norm(add(norm(sub(wA, wC)), norm(sub(wB, wC))));
      var lpC = S({ x: wC.x + bC.x * (arcR + fs * 0.85) / sc, y: wC.y + bC.y * (arcR + fs * 0.85) / sc });
      paintText(ctx, baseVal, lpC.x, lpC.y, { color: "#14498f", size: fs, weight: 800, align: "center", W: W, H: H });
    }

    /* 점 D, 꼭짓점 점 */
    ctx.beginPath(); ctx.arc(pD.x, pD.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = "#7a5cf0"; ctx.fill();
    [[pA, "#1c63bd"], [pB, "#1c63bd"], [pC, "#1c63bd"]].forEach(function (t) {
      ctx.beginPath(); ctx.arc(t[0].x, t[0].y, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = t[1]; ctx.stroke();
    });

    /* 꼭짓점 이름 */
    paintText(ctx, "A", pA.x, pA.y - fs * 1.35, { color: "#14498f", size: fs + 2, weight: 900, align: "center", W: W, H: H });
    paintText(ctx, "B", pB.x - 12, pB.y - fs * 0.15, { color: "#14498f", size: fs + 2, weight: 900, align: "right", W: W, H: H });
    paintText(ctx, "C", pC.x + 12, pC.y - fs * 0.15, { color: "#14498f", size: fs + 2, weight: 900, align: "left", W: W, H: H });
    paintText(ctx, "D", pD.x, pD.y + fs * 1.45, { color: "#4a35a8", size: fs + 1, weight: 900, align: "center", W: W, H: H });
  }

  isoRange.addEventListener("input", function () {
    isoApex = parseInt(isoRange.value, 10) || 70;
    isoUpdate();
  });
  isoQuick.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-deg]") : null;
    if (!b) return;
    isoApex = parseInt(b.getAttribute("data-deg"), 10);
    isoUpdate();
  });

  /* ══════════════════════════════════════════════════
     실험실 3 — 사각형의 성질과 포함관계
     ══════════════════════════════════════════════════ */
  var quadCanvas = document.getElementById("quadCanvas");
  var quadC = setupCanvas(quadCanvas), qctx = quadC.ctx, qs = quadC.s;
  var quadPreset = document.getElementById("quadPreset");
  var pRange = document.getElementById("pRange"), qRange = document.getElementById("qRange");
  var thRange = document.getElementById("thRange"), tRange = document.getElementById("tRange");
  var pOut = document.getElementById("pOut"), qOut = document.getElementById("qOut");
  var thOut = document.getElementById("thOut"), tOut = document.getElementById("tOut");
  var quadPill = document.getElementById("quadPill"), quadNote = document.getElementById("quadNote");
  var stQuadName = document.getElementById("stQuadName"), stQuadPar = document.getElementById("stQuadPar");
  var stQuadDiag = document.getElementById("stQuadDiag"), stQuadAngle = document.getElementById("stQuadAngle");
  var quadProps = document.getElementById("quadProps");
  var inclDiagram = document.getElementById("inclDiagram");

  var QUAD_PRESETS = {
    trap: { p: 10, q: 8, theta: 70, t: 65 },
    para: { p: 10, q: 7, theta: 70, t: 50 },
    rect: { p: 9, q: 9, theta: 110, t: 50 },
    rhom: { p: 10.5, q: 6, theta: 90, t: 50 },
    sq: { p: 9, q: 9, theta: 90, t: 50 }
  };
  var quadState = { p: 10, q: 7, theta: 70, t: 50 };

  var QUAD_PROPS = [
    "두 쌍의 대변이 각각 평행",
    "두 쌍의 대변의 길이가 각각 같음",
    "두 쌍의 대각의 크기가 각각 같음",
    "두 대각선이 서로 이등분함",
    "두 대각선의 길이가 같음",
    "두 대각선이 수직으로 만남"
  ];
  quadProps.innerHTML = QUAD_PROPS.map(function (txt, i) {
    return '<div class="prop" data-i="' + i + '"><span class="mk">?</span><span>' + txt + '</span></div>';
  }).join("");

  var INCL_PATH = {
    trap: ["quad"],
    para: ["quad", "trap"],
    rect: ["quad", "trap", "para"],
    rhom: ["quad", "trap", "para"],
    sq: ["quad", "trap", "para", "rect", "rhom"]
  };
  var QUAD_KEY_NAME = { trap: "사다리꼴", para: "평행사변형", rect: "직사각형", rhom: "마름모", sq: "정사각형" };

  function quadGeom(p, q, thetaDeg, tPct) {
    var t = tPct / 100;
    var th = thetaDeg * DEG;
    var aAng = Math.PI / 2 - th / 2, bAng = Math.PI / 2 + th / 2;
    var P = { x: p * Math.cos(aAng), y: p * Math.sin(aAng) };
    var Q = { x: q * Math.cos(bAng), y: q * Math.sin(bAng) };
    var A = { x: -t * P.x, y: -t * P.y }, C = { x: (1 - t) * P.x, y: (1 - t) * P.y };
    var B = { x: -t * Q.x, y: -t * Q.y }, D = { x: (1 - t) * Q.x, y: (1 - t) * Q.y };
    var rot = -Math.atan2(B.y - A.y, B.x - A.x);
    var cs = Math.cos(rot), sn = Math.sin(rot);
    function Rr(pt) { return { x: pt.x * cs - pt.y * sn, y: pt.x * sn + pt.y * cs }; }
    A = Rr(A); B = Rr(B); C = Rr(C); D = Rr(D);
    var M = Rr({ x: 0, y: 0 });
    var V = { A: A, B: B, C: C, D: D, M: M };
    var sAB = dist(A, B), sBC = dist(B, C), sCD = dist(C, D), sDA = dist(D, A);
    var dAC = dist(A, C), dBD = dist(B, D);
    var eAB = sub(B, A), eBC = sub(C, B), eCD = sub(D, C), eDA = sub(A, D);
    var tolRel = 1e-4;
    function par(u, v) {
      var den = Math.sqrt(dot(u, u) * dot(v, v)) || 1;
      return Math.abs(cross(u, v)) <= tolRel * den;
    }
    function eq(x, y) { return Math.abs(x - y) <= tolRel * Math.max(1, Math.abs(x), Math.abs(y)); }
    var par1 = par(eAB, eCD), par2 = par(eBC, eDA);
    var diagEq = eq(dAC, dBD);
    var diagPerp = Math.abs(dot(sub(C, A), sub(D, B))) <= tolRel * dAC * dBD;
    var diagBisect = eq(dist(A, M), dist(C, M)) && eq(dist(B, M), dist(D, M));
    var oppSideEq = eq(sAB, sCD) && eq(sBC, sDA);
    var angA = angleAt(B, A, D), angB = angleAt(A, B, C), angC = angleAt(D, C, B), angD = angleAt(C, D, A);
    var oppAngEq = Math.abs(angA - angC) < 0.25 && Math.abs(angB - angD) < 0.25;
    var adjSideEq = eq(sAB, sBC);
    var allSideEq = eq(sAB, sBC) && eq(sBC, sCD) && eq(sCD, sDA);
    var rightAngleAll = Math.abs(angA - 90) < 0.25 && Math.abs(angB - 90) < 0.25 && Math.abs(angC - 90) < 0.25;

    var key, name;
    if (par1 && par2) {
      if (diagEq && diagPerp) { key = "sq"; name = "정사각형"; }
      else if (diagPerp) { key = "rhom"; name = "마름모"; }
      else if (diagEq) { key = "rect"; name = "직사각형"; }
      else { key = "para"; name = "평행사변형"; }
    } else {
      key = "trap"; name = "사다리꼴";
    }
    return {
      V: V, p: p, q: q, thetaDeg: thetaDeg, tPct: tPct,
      sAB: sAB, sBC: sBC, sCD: sCD, sDA: sDA, dAC: dAC, dBD: dBD,
      par1: par1, par2: par2, diagEq: diagEq, diagPerp: diagPerp, diagBisect: diagBisect,
      oppSideEq: oppSideEq, oppAngEq: oppAngEq, adjSideEq: adjSideEq, allSideEq: allSideEq, rightAngleAll: rightAngleAll,
      angA: angA, angB: angB, angC: angC, angD: angD,
      key: key, name: name, isoscelesTrap: key === "trap" && diagEq
    };
  }

  function quadPropsState(g) {
    return [
      g.par1 && g.par2,
      g.oppSideEq,
      g.oppAngEq,
      g.diagBisect,
      g.diagEq,
      g.diagPerp
    ];
  }

  function quadUpdate() {
    var g = quadGeom(quadState.p, quadState.q, quadState.theta, quadState.t);
    /* 슬라이더 표시 */
    pRange.value = quadState.p; qRange.value = quadState.q; thRange.value = quadState.theta; tRange.value = quadState.t;
    pOut.textContent = fmt1(quadState.p);
    qOut.textContent = fmt1(quadState.q);
    thOut.textContent = quadState.theta + "°";
    tOut.textContent = quadState.t + " : " + (100 - quadState.t);

    var quadAria = "사각형 ABCD와 두 대각선 AC, BD의 그림. " + g.name + ", 대각선 AC " + fmt1(g.dAC) + ", BD " + fmt1(g.dBD) +
      ", 두 대각선이 이루는 각 " + degStr(Math.round(g.thetaDeg * 10)) + ".";
    if (window.ToolMask) ToolMask.aria(quadCanvas, quadAria); else quadCanvas.setAttribute("aria-label", masked ? "가려진 그림" : quadAria);

    /* 프리셋 버튼 강조 (가리기 중에는 숨김) */
    quadPreset.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", (!masked && b.getAttribute("data-q") === g.key) ? "true" : "false");
    });
    /* 성질 체크 칩 */
    var pv = quadPropsState(g);
    quadProps.querySelectorAll(".prop").forEach(function (el, i) {
      if (masked) {
        el.className = "prop q";
        el.querySelector(".mk").textContent = "?";
      } else {
        el.className = "prop " + (pv[i] ? "on" : "off");
        el.querySelector(".mk").textContent = pv[i] ? "✓" : "✗";
      }
    });
    /* 포함관계 다이어그램 */
    var path = INCL_PATH[g.key] || [];
    inclDiagram.querySelectorAll(".node").forEach(function (el) {
      var k = el.getAttribute("data-incl");
      el.className = "node " + (el.classList.contains("span3") ? "span3" : (el.classList.contains("c1") ? "c1" : (el.classList.contains("c3") ? "c3" : "")));
      if (!masked) {
        if (k === g.key) el.classList.add("cur");
        else if (path.indexOf(k) >= 0) el.classList.add("path");
      }
    });

    if (masked) {
      stQuadName.textContent = "?"; stQuadPar.textContent = "?"; stQuadDiag.textContent = "?"; stQuadAngle.textContent = "?";
      quadPill.textContent = "🙈 가리기 켜짐";
      quadNote.textContent = "가리기 켜짐 — 그림을 보고 도형의 이름, 대변·대각·대각선의 성질을 먼저 말해 보세요.";
    } else {
      stQuadName.textContent = g.name;
      stQuadPar.textContent = g.par2 ? "두 쌍 모두 평행" : "한 쌍만 평행";
      stQuadDiag.textContent = g.diagEq ? "AC = BD = " + fmt1(g.dAC) : "AC " + fmt1(g.dAC) + " · BD " + fmt1(g.dBD);
      stQuadAngle.textContent = degStr(Math.round(g.thetaDeg * 10)) + (g.diagPerp ? " · 수직 ✓" : " · 수직 아님");
      quadPill.textContent = g.name;
      if (g.key === "sq") {
        quadNote.textContent = "정사각형 — 직사각형의 성질과 마름모의 성질을 모두 가지는 사각형이에요. 두 대각선이 길이가 같고 수직으로 만나며 서로 이등분해요.";
      } else if (g.key === "rect") {
        quadNote.textContent = "직사각형 — 평행사변형 중에서 두 대각선의 길이가 같으면(또는 한 내각이 90°이면) 직사각형이에요. 대각선은 길이만 같고 수직은 아니에요.";
      } else if (g.key === "rhom") {
        quadNote.textContent = "마름모 — 평행사변형 중에서 이웃한 두 변의 길이가 같으면(또는 두 대각선이 수직이면) 마름모예요. 대각선이 서로 수직으로 만나고 내각을 이등분해요.";
      } else if (g.key === "para") {
        quadNote.textContent = "평행사변형 — 두 쌍의 대변이 평행해요. 두 쌍의 대변·대각의 크기가 각각 같고, 두 대각선이 서로 이등분해요.";
      } else {
        quadNote.textContent = "사다리꼴 — 한 쌍의 대변이 평행한 사각형이에요(평행사변형도 사다리꼴에 포함됩니다). 지금은 AB와 DC 한 쌍만 평행해서 평행사변형은 아니에요." +
          (g.isoscelesTrap ? " 또 두 대각선의 길이가 같아 등변사다리꼴이에요." : "");
      }
    }
    quadDraw(g);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function quadDraw(g) {
    var W = qs.W, H = qs.H;
    if (!W || !H) return;
    var ctx = qctx;
    var V = g.V, A = V.A, B = V.B, C = V.C, D = V.D, M = V.M;
    var minX = Math.min(A.x, B.x, C.x, D.x), maxX = Math.max(A.x, B.x, C.x, D.x);
    var minY = Math.min(A.y, B.y, C.y, D.y), maxY = Math.max(A.y, B.y, C.y, D.y);
    var bw = maxX - minX, bh = maxY - minY;
    var pad = clamp(W * 0.1, 26, 56);
    var sc = Math.min((W - 2 * pad) / Math.max(bw, 0.5), (H - 2 * pad) / Math.max(bh, 0.5), 58);
    var cx = W / 2, cy = H / 2, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    function S(p) { return { x: cx + (p.x - mx) * sc, y: cy - (p.y - my) * sc }; }
    var pA = S(A), pB = S(B), pC = S(C), pD = S(D), pM = S(M);
    var fs = clamp(sc * 0.3, 10.5, 13.5);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    /* 사각형 */
    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.lineTo(pD.x, pD.y); ctx.closePath();
    ctx.fillStyle = "rgba(77,149,236,.10)"; ctx.fill();
    ctx.lineWidth = 2.6; ctx.strokeStyle = "#1c63bd"; ctx.lineJoin = "round"; ctx.stroke();

    /* 두 대각선 */
    ctx.save();
    ctx.setLineDash([7, 5]); ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(28,99,189,.6)";
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y); ctx.lineTo(pC.x, pC.y);
    ctx.moveTo(pB.x, pB.y); ctx.lineTo(pD.x, pD.y);
    ctx.stroke();
    ctx.restore();

    /* ── 성질 표시 (가리기 중에는 모두 숨김) ── */
    if (!masked) {
      function chevron(p0, p1, count) {
        var d = norm(sub(p1, p0)), n = { x: -d.y, y: d.x };
        var m = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
        ctx.save(); ctx.lineWidth = 1.9; ctx.strokeStyle = "#1c63bd"; ctx.lineCap = "round"; ctx.lineJoin = "round";
        for (var i = 0; i < count; i++) {
          var off = (i - (count - 1) / 2) * 6;
          var ox = m.x + d.x * off, oy = m.y + d.y * off;
          ctx.beginPath();
          ctx.moveTo(ox - d.x * 4.5 + n.x * 5, oy - d.y * 4.5 + n.y * 5);
          ctx.lineTo(ox + d.x * 4.5, oy + d.y * 4.5);
          ctx.lineTo(ox - d.x * 4.5 - n.x * 5, oy - d.y * 4.5 - n.y * 5);
          ctx.stroke();
        }
        ctx.restore();
      }
      function rightAngle(pV, pP, pQ, size) {
        var u = norm(sub(pP, pV)), v = norm(sub(pQ, pV));
        ctx.save(); ctx.lineWidth = 1.8; ctx.strokeStyle = "#1c63bd"; ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pV.x + u.x * size, pV.y + u.y * size);
        ctx.lineTo(pV.x + (u.x + v.x) * size, pV.y + (u.y + v.y) * size);
        ctx.lineTo(pV.x + v.x * size, pV.y + v.y * size);
        ctx.stroke(); ctx.restore();
      }
      function sideTick(p0, p1, count, frac) {
        var d = norm(sub(p1, p0));
        var f = frac == null ? 0.5 : frac;
        tickAt(ctx, { x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f }, d, 9, count, 4.5, "#1c63bd");
      }
      /* 평행 표시: AB∥DC 는 늘, 평행사변형이면 AD∥BC 도 */
      chevron(pA, pB, 1); chevron(pD, pC, 1);
      if (g.par2) { chevron(pA, pD, 2); chevron(pB, pC, 2); }
      /* 직각 표시 */
      if (Math.abs(g.angA - 90) < 0.25) rightAngle(pA, pB, pD, 10);
      if (Math.abs(g.angB - 90) < 0.25) rightAngle(pB, pC, pA, 10);
      if (Math.abs(g.angC - 90) < 0.25) rightAngle(pC, pD, pB, 10);
      if (Math.abs(g.angD - 90) < 0.25) rightAngle(pD, pA, pC, 10);
      /* 네 변의 길이가 모두 같을 때만(마름모·정사각형) 네 변에 빗금 — 사다리꼴에서 우연히 AB=BC가 되는 경우 잘못 표시하지 않도록 */
      if (g.allSideEq) {
        sideTick(pA, pB, 1, 0.7); sideTick(pB, pC, 1, 0.7); sideTick(pC, pD, 1, 0.7); sideTick(pD, pA, 1, 0.7);
      }
      /* 두 대각선 길이 같음: 대각선 40% 지점에 두 줄 빗금 (교점 M과 겹치지 않게) */
      if (g.diagEq) { sideTick(pA, pC, 2, 0.4); sideTick(pB, pD, 2, 0.4); }
      /* 두 대각선 수직: 교점 M 직각 표시 */
      if (g.diagPerp) rightAngle(pM, pA, pB, 9);
    }

    /* 대각선 교점 M 과 각 θ */
    var aMA = Math.atan2(A.y - M.y, A.x - M.x), aMB = Math.atan2(B.y - M.y, B.x - M.x);
    var dd = shortDiff(aMA, aMB);
    var thR = clamp(sc * 0.34, 14, 22);
    /* θ = 90°(두 대각선 수직)이고 가리기가 꺼져 있으면 교점 M의 직각 기호와 겹치므로 원호를 생략 */
    if (!(g.diagPerp && !masked)) {
      strokeArcMath(ctx, pM, thR, aMA, aMA + dd, "rgba(28,99,189,.85)", 1.9);
    }
    var bisA = aMA + dd / 2;
    var thLp = { x: pM.x + Math.cos(bisA) * (thR + fs * 1.05), y: pM.y - Math.sin(bisA) * (thR + fs * 1.05) };
    paintText(ctx, masked ? "?" : degStr(Math.round(g.thetaDeg * 10)), thLp.x, thLp.y, { color: "#1a56a3", size: fs, weight: 900, align: "center", W: W, H: H });

    ctx.beginPath(); ctx.arc(pM.x, pM.y, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = "#1c63bd"; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = "#fff"; ctx.stroke();
    paintText(ctx, "M", pM.x - Math.cos(bisA) * 15, pM.y + Math.sin(bisA) * 15, { color: "#1a56a3", size: fs, weight: 900, align: "center", W: W, H: H });

    /* 대각선 이름 */
    paintText(ctx, "AC", pA.x + (pC.x - pA.x) * 0.16, pA.y + (pC.y - pA.y) * 0.16, { color: "#3f78c9", size: fs - 1, weight: 800, align: "center", W: W, H: H });
    paintText(ctx, "BD", pB.x + (pD.x - pB.x) * 0.16, pB.y + (pD.y - pB.y) * 0.16, { color: "#3f78c9", size: fs - 1, weight: 800, align: "center", W: W, H: H });

    /* 꼭짓점 점 + 이름 */
    var G = { x: (A.x + B.x + C.x + D.x) / 4, y: (A.y + B.y + C.y + D.y) / 4 };
    [[A, pA, "A"], [B, pB, "B"], [C, pC, "C"], [D, pD, "D"]].forEach(function (t) {
      var w = t[0], p = t[1], name = t[2];
      ctx.beginPath(); ctx.arc(p.x, p.y, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = "#1c63bd"; ctx.stroke();
      var dir = norm(sub(w, G));
      var lp = S({ x: w.x + dir.x * 17 / sc, y: w.y + dir.y * 17 / sc });
      paintText(ctx, name, lp.x, lp.y, { color: "#14498f", size: fs + 2.5, weight: 900, align: "center", W: W, H: H });
    });
  }

  quadPreset.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-q]") : null;
    if (!b) return;
    var pr = QUAD_PRESETS[b.getAttribute("data-q")];
    if (!pr) return;
    quadState = { p: pr.p, q: pr.q, theta: pr.theta, t: pr.t };
    quadUpdate();
  });
  [pRange, qRange, thRange, tRange].forEach(function (r) {
    r.addEventListener("input", function () {
      quadState.p = parseFloat(pRange.value);
      quadState.q = parseFloat(qRange.value);
      quadState.theta = parseInt(thRange.value, 10);
      quadState.t = parseInt(tRange.value, 10);
      quadUpdate();
    });
  });

  /* ══════════════════════════════════════════════════
     가리기 토글 · 크기 변경 · 초기화
     ══════════════════════════════════════════════════ */
  var maskBtns = document.querySelectorAll(".mask-btn");
  var sfxBtn = document.getElementById("sfxBtn");
  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    var labels = ["🙈 각도·위치 판정 가리기", "🙈 각도·성질 판정 가리기", "🙈 도형 이름·성질 판정 가리기"];
    maskBtns.forEach(function (b, i) {
      b.setAttribute("aria-pressed", masked ? "true" : "false");
      b.textContent = masked ? "🙉 가리기 해제 (다시 보기)" : labels[i];
    });
    triUpdate();
    isoUpdate();
    quadUpdate();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }
  maskBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      masked = !masked;
      if (!masked) SFX.reveal(); else SFX.click();
      applyMask();
    });
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }
  triPreset.addEventListener("change", function () { SFX.click(); });
  triViewSeg.addEventListener("click", function () { SFX.click(); });
  isoQuick.addEventListener("click", function () { SFX.click(); });
  isoRange.addEventListener("change", function () { SFX.tick(); });
  quadPreset.addEventListener("click", function () { SFX.click(); });
  [pRange, qRange, thRange, tRange].forEach(function (r) { r.addEventListener("change", function () { SFX.tick(); }); });

  /* registry.js 에 아직 등록되지 않았을 때의 최소 뒤로가기 링크 */
  (function () {
    var data = window.MATH_TOOLS, found = false;
    if (data && Array.isArray(data.tools)) {
      data.tools.forEach(function (t) { if (t.id === "triangle-quad-lab") found = true; });
    }
    if (!found) {
      var back = document.getElementById("backRow");
      if (back && !back.innerHTML) {
        back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#g2">← 중2 도구 목록으로</a> ' +
          '<a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
      }
    }
  })();

  function resizeAll() {
    triC.resize(255, 470, 0.72);
    isoC.resize(255, 470, 0.72);
    quadC.resize(255, 430, 0.68);
    triUpdate();
    isoUpdate();
    quadUpdate();
  }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      if (triC.resize(255, 470, 0.72)) triUpdate();
      if (isoC.resize(255, 470, 0.72)) isoUpdate();
      if (quadC.resize(255, 430, 0.68)) quadUpdate();
    });
    ro.observe(triCanvas.parentElement);
    ro.observe(isoCanvas.parentElement);
    ro.observe(quadCanvas.parentElement);
  }
  window.addEventListener("resize", resizeAll);

  resizeAll();

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__triQuadLab = {
    quadGeom: quadGeom,
    quad: function (p, q, theta, t) {
      quadState = { p: p, q: q, theta: theta, t: t };
      quadUpdate();
      return quadGeom(p, q, theta, t);
    },
    geom: function () { var s = quadState; return quadGeom(s.p, s.q, s.theta, s.t); },
    iso: function (apex) { isoApex = apex; isoUpdate(); return { base: degStr(900 - isoApex * 5) }; }
  };
})();
