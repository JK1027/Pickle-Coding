/* 일차부등식 저울 · 수직선 실험기 — 중2 3단원 도구 */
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

  /* ═══════════════════════════════════════════════════════════
     공통 상수 · 수 분수(fraction) 연산
     ═══════════════════════════════════════════════════════════ */
  var MINUS = "\u2212";
  var SYM = ["<", "≤", ">", "≥"];
  var SYM_LABEL = ["작다", "작거나 같다", "크다", "크거나 같다"];

  function $(id) { return document.getElementById(id); }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  /* 기약분수 {n, d} (d > 0) — 모든 계수·상수를 정확히 다루기 위해 */
  function F(n, d) {
    if (d === undefined) d = 1;
    if (!d) d = 1;
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return { n: 0, d: 1 };
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function fadd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fsub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fneg(a) { return { n: -a.n, d: a.d }; }
  function fcmp(a, b) { return a.n * b.d - b.n * a.d; }

  function fstr(f) {
    if (!f || f.n === 0) return "0";
    var sign = f.n < 0 ? MINUS : "";
    var an = Math.abs(f.n);
    return sign + (f.d === 1 ? String(an) : an + "/" + f.d);
  }
  function numStr(v) {
    return String(v).replace("-", MINUS);
  }
  /* 한국어 조사: 숫자를 읽었을 때 받침이 있는지 (0·1·3·6·7·8 = 영·일·삼·육·칠·팔) */
  function hasFinalNum(v) {
    var d = Math.abs(v) % 10;
    return d === 0 || d === 1 || d === 3 || d === 6 || d === 7 || d === 8;
  }
  function hasBatchim(f) { return hasFinalNum(f.n); }
  function josa(f, withB, withoutB) { return hasBatchim(f) ? withB : withoutB; }
  /* '로/으로': ㄹ 받침(1·7·8)은 '로', 그 외 받침(0·3·6)만 '으로' — "7로" "8로" "−1로" "3으로" */
  function ro(v) {
    var d = Math.abs(typeof v === "number" ? v : v.n) % 10;
    return (d === 0 || d === 3 || d === 6) ? "으로" : "로";
  }
  /* 받침에 따른 '이/가', '을/를' (숫자 인자) */
  function iga(v) { return hasFinalNum(v) ? "이" : "가"; }
  function eul(v) { return hasFinalNum(v) ? "을" : "를"; }
  function coefStr(f) {
    if (f.d === 1) {
      if (f.n === 1) return "";
      if (f.n === -1) return MINUS;
      return fstr(f);
    }
    return "(" + fstr(f) + ")";
  }
  /* ax + b 꼴을 문자열로: "−2x + 3", "7", "x − 1" */
  function polyStr(ax, b) {
    var s = "";
    if (ax.n !== 0) s = coefStr(ax) + "x";
    if (b.n !== 0) {
      if (!s) s = fstr(b);
      else if (b.n < 0) s += " " + MINUS + " " + fstr({ n: -b.n, d: b.d });
      else s += " + " + fstr(b);
    }
    return s || "0";
  }
  function exprText(s) {
    return polyStr(s.a, s.b) + " " + SYM[s.sym] + " " + polyStr(s.c, s.d);
  }
  function easeInOut(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function pickStep(span, maxTicks) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
    for (var i = 0; i < steps.length; i++) {
      if (span / steps[i] <= maxTicks) return steps[i];
    }
    return steps[steps.length - 1];
  }

  /* ═══════════════════════════════════════════════════════════
     1. 일차부등식 단계별 풀이 — 상태와 DOM
     ═══════════════════════════════════════════════════════════ */
  var ineqPreset = $("ineqPreset");
  var symSeg = $("symSeg");
  var aRange = $("aRange"), bRange = $("bRange"), cRange = $("cRange"), dRange = $("dRange");
  var aOut = $("aOut"), bOut = $("bOut"), cOut = $("cOut"), dOut = $("dOut");
  var opK = $("opK"), opMsg = $("opMsg");
  var opSign = $("opSign"), opQuick = $("opQuick");
  var opAdd = $("opAdd"), opSub = $("opSub"), opMul = $("opMul"), opDiv = $("opDiv");
  var moveBtn = $("moveBtn"), undoBtn = $("undoBtn"), resetBtn = $("resetBtn");
  var maskBtn = $("maskBtn"), sfxBtn = $("sfxBtn");
  var statePill = $("statePill");
  var leftExpr = $("leftExpr"), rightExpr = $("rightExpr"), symEl = $("ineqSym");
  var flipBadge = $("flipBadge"), flipBadgeTxt = $("flipBadgeTxt");
  var lineCanvas = $("lineCanvas");
  var stageNote = $("stageNote");
  var solOut = $("solOut"), stdOut = $("stdOut"), boundOut = $("boundOut"), flipOut = $("flipOut");
  var stepsList = $("stepsList"), stepsEmpty = $("stepsEmpty");

  var PRESETS = [
    { a: -2, b: 3, c: 0, d: 7, sym: 2 },   /* −2x + 3 > 7 */
    { a: 3, b: -4, c: 1, d: 2, sym: 1 },   /* 3x − 4 ≤ x + 2 */
    { a: 2, b: 5, c: 0, d: 11, sym: 3 },   /* 2x + 5 ≥ 11 */
    { a: -3, b: 1, c: 0, d: -5, sym: 0 },  /* −3x + 1 < −5 */
    { a: -1, b: 5, c: 2, d: -4, sym: 2 },  /* 5 − x > 2x − 4 */
    { a: 4, b: -7, c: 2, d: 3, sym: 0 },   /* 4x − 7 < 2x + 3 */
    { a: -1, b: 6, c: 0, d: 2, sym: 3 },   /* −x + 6 ≥ 2 */
    { a: 3, b: 1, c: 0, d: 8, sym: 2 },    /* 3x + 1 > 8 */
    { a: -2, b: 6, c: 2, d: -2, sym: 1 }   /* 6 − 2x ≤ 2x − 2 */
  ];

  var symIdx = 2;
  var masked = false;
  var base, cur, curSol = null;
  var history = [], stepLog = [];

  function makeState(a, b, c, d, sym) {
    return { a: F(a, 1), b: F(b, 1), c: F(c, 1), d: F(d, 1), sym: sym, flips: 0 };
  }
  function cloneState(s) {
    return { a: s.a, b: s.b, c: s.c, d: s.d, sym: s.sym, flips: s.flips };
  }
  function cmpSym(x, y, sym) {
    var c = fcmp(x, y);
    if (sym === 0) return c < 0;
    if (sym === 1) return c <= 0;
    if (sym === 2) return c > 0;
    return c >= 0;
  }
  /* 현재 부등식 ax + b □ cx + d 의 해: (a−c)x □ (d−b) */
  function solve(s) {
    var A = fsub(s.a, s.c), B = fsub(s.d, s.b);
    if (A.n === 0) {
      return cmpSym(s.b, s.d, s.sym) ? { kind: "all" } : { kind: "none" };
    }
    var sym = s.sym;
    var t = fdiv(B, A);
    if (A.n < 0) sym = sym ^ 2;
    return { kind: "ineq", sym: sym, t: t };
  }
  function solText(sol) {
    if (sol.kind === "ineq") return "x " + SYM[sol.sym] + " " + fstr(sol.t);
    if (sol.kind === "all") return "모든 수";
    return "해가 없다";
  }

  function syncSliderOuts() {
    aOut.textContent = numStr(aRange.value);
    bOut.textContent = numStr(bRange.value);
    cOut.textContent = numStr(cRange.value);
    dOut.textContent = numStr(dRange.value);
  }
  function syncSymButtons() {
    var btns = symSeg.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", String(parseInt(btns[i].getAttribute("data-sym"), 10) === symIdx));
    }
  }
  function currentBase() {
    return makeState(parseInt(aRange.value, 10), parseInt(bRange.value, 10),
      parseInt(cRange.value, 10), parseInt(dRange.value, 10), symIdx);
  }
  function showOpMsg(t) {
    opMsg.textContent = t;
    opK.classList.add("bad");
  }
  function clearOpMsg() {
    opMsg.textContent = "";
    opK.classList.remove("bad");
  }
  function readK() {
    var f = parseFractionText(opK.value);
    if (!f) { showOpMsg("k에 숫자를 넣어 주세요."); return null; }
    var v = f.n / f.d;
    if (v < -10 || v > 10) { showOpMsg("k는 −10부터 10 사이의 수로 넣어 주세요."); return null; }
    clearOpMsg();
    return f;
  }
  function parseFractionText(raw) {
    if (raw == null) return null;
    var s = String(raw).trim().replace(/\u2212/g, "-").replace(/\s+/g, "");
    if (!s) return null;
    var m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(s);
    if (!m) return null;
    var frac = m[3] || "";
    var n = parseInt(m[2], 10) * Math.pow(10, frac.length) + (frac ? parseInt(frac, 10) : 0);
    if (m[1] === "-") n = -n;
    var d = Math.pow(10, frac.length);
    return F(n, d);
  }

  function resetToBase() {
    history = [cloneState(base)];
    cur = history[0];
    stepLog = [];
    clearOpMsg();
    render();
    triggerLinePulse();
  }

  function flipBadgeText(kind, k, oldSym, newSym) {
    var how = kind === "mul"
      ? "양변에 " + fstr(k) + josa(k, "을", "를") + " 곱했더니 "
      : "양변을 " + fstr(k) + ro(k) + " 나눴더니 ";
    var ex2 = fmul(F(2, 1), k), ex5 = fmul(F(5, 1), k);
    return "<b>부등호 반전!</b> " + how + SYM[oldSym] + "가 " + SYM[newSym] +
      "로 뒤집혔어요. <b>2 &lt; 5</b>에 ×(" + fstr(k) + ")를 하면 <b>" + fstr(ex2) + " &gt; " + fstr(ex5) +
      "</b>처럼 0을 기준으로 대칭 이동해 대소가 반대가 됩니다.";
  }

  function pushStep(next, desc, flip, badge) {
    history.push(next);
    cur = next;
    stepLog.push({ desc: desc, res: exprText(cur), flip: !!flip, badge: badge || "" });
    render({ animSym: !!flip, animBadge: !!flip });
    triggerLinePulse();
    if (flip) SFX.reveal(); else SFX.click();
  }

  function applyOp(kind) {
    var k = readK();
    if (!k) return;
    var next, desc, flip = false, badge = "";
    var oldSym = cur.sym;
    if (kind === "add" || kind === "sub") {
      var dk = kind === "add" ? k : fneg(k);
      next = {
        a: cur.a, b: fadd(cur.b, dk), c: cur.c, d: fadd(cur.d, dk),
        sym: cur.sym, flips: cur.flips
      };
      desc = kind === "add"
        ? "양변에 " + fstr(k) + josa(k, "을", "를") + " 더하기"
        : "양변에서 " + fstr(k) + josa(k, "을", "를") + " 빼기";
    } else {
      if (k.n === 0) { showOpMsg("0으로는 곱하거나 나눌 수 없어요."); return; }
      flip = k.n < 0;
      var op = kind === "mul" ? fmul : fdiv;
      next = {
        a: op(cur.a, k), b: op(cur.b, k), c: op(cur.c, k), d: op(cur.d, k),
        sym: flip ? (cur.sym ^ 2) : cur.sym,
        flips: cur.flips + (flip ? 1 : 0)
      };
      desc = kind === "mul"
        ? "양변에 " + fstr(k) + josa(k, "을", "를") + " 곱하기"
        : "양변을 " + fstr(k) + ro(k) + " 나누기";
      if (flip) badge = flipBadgeText(kind, k, oldSym, next.sym);
    }
    pushStep(next, desc, flip, badge);
  }

  function applyMove() {
    clearOpMsg();
    if (cur.c.n === 0 && cur.b.n === 0) {
      showOpMsg("이미 x항은 왼쪽, 상수는 오른쪽으로 정리되어 있어요.");
      return;
    }
    var next = {
      a: fsub(cur.a, cur.c), b: F(0, 1), c: F(0, 1), d: fsub(cur.d, cur.b),
      sym: cur.sym, flips: cur.flips
    };
    pushStep(next, "이항 — x항은 왼쪽, 상수는 오른쪽으로", false, "");
  }

  function undo() {
    if (history.length <= 1) return;
    clearOpMsg();
    history.pop();
    stepLog.pop();
    cur = history[history.length - 1];
    SFX.click();
    render();
    triggerLinePulse();
  }

  function renderSteps() {
    stepsList.innerHTML = "";
    stepsEmpty.hidden = stepLog.length > 0;
    stepLog.forEach(function (s, idx) {
      var li = document.createElement("li");
      if (s.flip) li.className = "is-flip";
      var no = document.createElement("span"); no.className = "no"; no.textContent = String(idx + 1);
      var op = document.createElement("span"); op.className = "op"; op.textContent = s.desc;
      li.appendChild(no);
      li.appendChild(op);
      if (s.flip) {
        var tag = document.createElement("span"); tag.className = "flip-tag answer"; tag.textContent = "부등호 반전";
        li.appendChild(tag);
      }
      var res = document.createElement("span"); res.className = "res answer"; res.textContent = "→ " + s.res;
      li.appendChild(res);
      stepsList.appendChild(li);
    });
  }

  function render(opts) {
    opts = opts || {};
    leftExpr.textContent = polyStr(cur.a, cur.b);
    rightExpr.textContent = polyStr(cur.c, cur.d);
    symEl.textContent = masked ? "?" : SYM[cur.sym];
    symEl.setAttribute("aria-label", masked ? "가려진 부등호" : "부등호 " + SYM_LABEL[cur.sym]);
    if (opts.animSym && !masked) {
      symEl.classList.remove("flipping");
      void symEl.offsetWidth;
      symEl.classList.add("flipping");
    }

    curSol = solve(cur);
    solOut.textContent = solText(curSol);
    boundOut.textContent = curSol.kind === "ineq" ? fstr(curSol.t) : "—";
    var A = fsub(cur.a, cur.c), B = fsub(cur.d, cur.b);
    stdOut.textContent = polyStr(A, F(0, 1)) + " " + SYM[cur.sym] + " " + fstr(B);

    var fl = cur.flips;
    flipOut.textContent = masked ? "?" : (fl > 0 ? "뒤집힘 ×" + fl : "그대로");
    flipOut.parentElement.classList.toggle("warn", !masked && fl > 0);

    statePill.classList.toggle("flip", !masked && fl > 0);
    if (masked) statePill.textContent = "🙈 가리기 켜짐";
    else if (fl > 0) statePill.textContent = "⚠ 부등호 반전 ×" + fl;
    else if (stepLog.length) statePill.textContent = stepLog.length + "단계 풀이 중";
    else statePill.textContent = "시작 상태";

    var last = stepLog.length ? stepLog[stepLog.length - 1] : null;
    if (last && last.flip) {
      flipBadgeTxt.innerHTML = last.badge;
      flipBadge.hidden = masked;
      if (opts.animBadge && !masked) {
        flipBadge.classList.remove("pop");
        void flipBadge.offsetWidth;
        flipBadge.classList.add("pop");
      }
    } else {
      flipBadge.hidden = true;
      flipBadgeTxt.textContent = "";
    }

    stageNote.textContent = masked
      ? "🙈 해와 부등호를 가린 상태입니다. 수직선과 식을 보고 학생에게 해를 먼저 말하게 해 보세요."
      : "색칠한 부분이 현재 부등식의 해입니다. 열린 원 ○은 그 수를 포함하지 않음, 닫힌 원 ●은 포함함을 뜻합니다.";

    var ariaFull = "현재 부등식 " + exprText(cur) + "의 해를 나타낸 수직선. 해는 " + solText(curSol) + ".";
    if (window.ToolMask) ToolMask.aria(lineCanvas, ariaFull); else lineCanvas.setAttribute("aria-label", ariaFull);

    undoBtn.disabled = history.length <= 1;

    renderSteps();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
    drawLine(1);
  }

  /* ── 컨트롤 연결 ─────────────────────────────────────── */
  ineqPreset.addEventListener("change", function () {
    var v = ineqPreset.value;
    if (v === "custom") return;
    var p = PRESETS[parseInt(v, 10)] || PRESETS[0];
    aRange.value = p.a; bRange.value = p.b; cRange.value = p.c; dRange.value = p.d;
    symIdx = p.sym;
    syncSliderOuts();
    syncSymButtons();
    base = currentBase();
    resetToBase();
  });

  symSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-sym]") : null;
    if (!b) return;
    symIdx = parseInt(b.getAttribute("data-sym"), 10);
    syncSymButtons();
    ineqPreset.value = "custom";
    base = currentBase();
    SFX.click();
    resetToBase();
  });

  [aRange, bRange, cRange, dRange].forEach(function (r) {
    r.addEventListener("input", function () {
      ineqPreset.value = "custom";
      syncSliderOuts();
      base = currentBase();
      resetToBase();
    });
  });

  opAdd.addEventListener("click", function () { applyOp("add"); });
  opSub.addEventListener("click", function () { applyOp("sub"); });
  opMul.addEventListener("click", function () { applyOp("mul"); });
  opDiv.addEventListener("click", function () { applyOp("div"); });
  moveBtn.addEventListener("click", applyMove);
  undoBtn.addEventListener("click", undo);
  resetBtn.addEventListener("click", function () { SFX.click(); resetToBase(); });

  opK.addEventListener("input", function () { clearOpMsg(); });
  opK.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); applyOp("mul"); }
  });
  /* iOS 숫자 키보드에는 빼기(−) 키가 없으므로 ± 부호 전환 버튼과 −1·−2 빠른 입력 제공 */
  if (opSign) {
    opSign.addEventListener("click", function () {
      var raw = String(opK.value == null ? "" : opK.value).trim().replace(/\u2212/g, "-");
      var f = parseFractionText(raw);
      if (!f) { showOpMsg("k에 숫자를 넣어 주세요."); opK.focus(); return; }
      clearOpMsg();
      if (f.n === 0) { opK.value = "0"; opK.focus(); return; }
      opK.value = raw.charAt(0) === "-" ? raw.slice(1).replace(/^\+/, "") : "-" + raw.replace(/^\+/, "");
      SFX.click();
      opK.focus();
    });
  }
  if (opQuick) {
    opQuick.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-k]") : null;
      if (!b) return;
      opK.value = b.getAttribute("data-k");
      clearOpMsg();
      SFX.click();
    });
  }

  maskBtn.addEventListener("click", function () {
    masked = !masked;
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 해·부등호 보이기" : "🙈 해·부등호 가리기";
    if (!masked) SFX.reveal(); else SFX.click();
    render();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }
  if (ineqPreset) ineqPreset.addEventListener("change", function () { SFX.click(); });

  symEl.addEventListener("animationend", function () { symEl.classList.remove("flipping"); });

  /* ═══════════════════════════════════════════════════════════
     수직선 캔버스 — 해 구간 (열린 원 ○ / 닫힌 원 ● / 색 화살표)
     ═══════════════════════════════════════════════════════════ */
  var lctx = lineCanvas.getContext("2d");
  var LW = 0, LH = 0, LDPR = 1;
  var pulseRaf = null;

  function triggerLinePulse() {
    if (pulseRaf) { cancelAnimationFrame(pulseRaf); pulseRaf = null; }
    if (reducedMotion()) { drawLine(1); return; }
    var t0 = performance.now();
    function frame(now) {
      var p = Math.max(0, Math.min(1, (now - t0) / 480));
      drawLine(p);
      if (p < 1) pulseRaf = requestAnimationFrame(frame);
      else { pulseRaf = null; drawLine(1); }
    }
    pulseRaf = requestAnimationFrame(frame);
  }

  function drawLine(pv) {
    if (!LW || !LH) return;
    pv = pv == null ? 1 : Math.max(0, Math.min(1, pv));
    var W = LW, H = LH, c = lctx;
    c.setTransform(LDPR, 0, 0, LDPR, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#fbfdff";
    c.fillRect(0, 0, W, H);

    var sol = curSol || { kind: "none" };
    var lo, hi, tv = null;
    if (sol.kind === "ineq") {
      tv = sol.t.n / sol.t.d;
      lo = Math.min(Math.floor(tv) - 6, -2);
      hi = Math.max(Math.ceil(tv) + 6, 2);
    } else { lo = -6; hi = 6; }
    var span = hi - lo;
    var maxTicks = W < 430 ? 8 : 12;
    var step = pickStep(span, maxTicks);
    var padL = 22, padR = 28;
    var innerW = W - padL - padR;
    function X(v) { return padL + (v - lo) / span * innerW; }
    var axisY = Math.round(H * 0.58);

    /* 수직선 축 */
    c.strokeStyle = "#7b90a2"; c.lineWidth = 2; c.lineCap = "round";
    c.beginPath(); c.moveTo(padL - 10, axisY); c.lineTo(W - 12, axisY); c.stroke();
    c.fillStyle = "#7b90a2";
    c.beginPath(); c.moveTo(W - 4, axisY); c.lineTo(W - 16, axisY - 5.5); c.lineTo(W - 16, axisY + 5.5);
    c.closePath(); c.fill();

    /* 눈금 */
    c.font = '700 11px "Noto Sans KR",system-ui,sans-serif';
    c.textAlign = "center"; c.textBaseline = "top";
    var v0 = Math.ceil(lo / step) * step;
    for (var v = v0; v <= hi + 1e-9; v += step) {
      var vx = X(v);
      c.strokeStyle = "#9fb0bf"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(vx, axisY - 5); c.lineTo(vx, axisY + 5); c.stroke();
      if (v === 0) {
        c.fillStyle = "#33495e";
        c.fillText("0", vx, axisY + 9);
      } else if (!masked && sol.kind === "ineq" && Math.abs(vx - X(tv)) < 18) {
        /* 경계값 라벨 자리와 겹치므로 건너뜀 */
      } else {
        c.fillStyle = "#6b7c90";
        c.fillText(numStr(v), vx, axisY + 9);
      }
    }

    if (masked) {
      c.font = '800 12.5px "Noto Sans KR",system-ui,sans-serif';
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#9fb0bf";
      c.fillText("해 가리기 켜짐", W / 2, axisY - 36);
      return;
    }

    if (sol.kind === "ineq") {
      var tx = X(tv);
      var dir = (sol.sym === 2 || sol.sym === 3) ? 1 : -1;
      var closed = (sol.sym === 1 || sol.sym === 3);
      var col = "#2f7fe0";
      var endX = dir > 0 ? W - 10 : 8;

      /* 해 구간 띠 + 화살표 */
      c.save();
      c.lineCap = "round";
      c.strokeStyle = "rgba(47,127,224,.14)"; c.lineWidth = 16;
      c.beginPath(); c.moveTo(tx, axisY); c.lineTo(endX, axisY); c.stroke();
      c.strokeStyle = col; c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(tx, axisY); c.lineTo(endX, axisY); c.stroke();
      c.fillStyle = col;
      c.beginPath();
      if (dir > 0) {
        c.moveTo(W - 3, axisY); c.lineTo(W - 16, axisY - 8); c.lineTo(W - 16, axisY + 8);
      } else {
        c.moveTo(3, axisY); c.lineTo(16, axisY - 8); c.lineTo(16, axisY + 8);
      }
      c.closePath(); c.fill();
      c.restore();

      /* 경계 원 */
      if (pv < 1) {
        c.beginPath(); c.arc(tx, axisY, 9.5 + 18 * pv, 0, Math.PI * 2);
        c.strokeStyle = "rgba(47,127,224," + (0.5 * (1 - pv)).toFixed(3) + ")";
        c.lineWidth = 3; c.stroke();
      }
      if (closed) {
        c.beginPath(); c.arc(tx, axisY, 10, 0, Math.PI * 2);
        c.fillStyle = col; c.fill();
        c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.stroke();
        c.beginPath(); c.arc(tx, axisY, 11.8, 0, Math.PI * 2);
        c.strokeStyle = col; c.lineWidth = 2; c.stroke();
      } else {
        c.beginPath(); c.arc(tx, axisY, 9.5, 0, Math.PI * 2);
        c.fillStyle = "#fbfdff"; c.fill();
        c.strokeStyle = col; c.lineWidth = 4.5; c.stroke();
      }

      /* 경계값 라벨 */
      c.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
      c.textAlign = "center"; c.textBaseline = "top";
      c.lineJoin = "round"; c.lineWidth = 4; c.strokeStyle = "rgba(255,255,255,.95)";
      var btxt = fstr(sol.t);
      c.strokeText(btxt, tx, axisY + 9);
      c.fillStyle = "#1c63bd";
      c.fillText(btxt, tx, axisY + 9);

      /* 해 라벨 */
      var label = "x " + SYM[sol.sym] + " " + fstr(sol.t);
      c.font = '800 14.5px "Noto Sans KR",system-ui,sans-serif';
      var tw = c.measureText(label).width;
      var lx, align;
      if (dir > 0) {
        lx = tx + 16; align = "left";
        if (lx + tw > W - 8) { lx = tx - 16; align = "right"; }
      } else {
        lx = tx - 16; align = "right";
        if (lx - tw < 8) { lx = tx + 16; align = "left"; }
      }
      var ly = axisY - 36;
      c.textAlign = align; c.textBaseline = "middle";
      c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.96)";
      c.strokeText(label, lx, ly);
      c.fillStyle = "#1c63bd";
      c.fillText(label, lx, ly);
    } else if (sol.kind === "all") {
      c.save();
      c.lineCap = "round";
      c.strokeStyle = "rgba(14,159,142,.15)"; c.lineWidth = 16;
      c.beginPath(); c.moveTo(padL - 2, axisY); c.lineTo(W - 12, axisY); c.stroke();
      c.strokeStyle = "#0e9f8e"; c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(padL - 2, axisY); c.lineTo(W - 12, axisY); c.stroke();
      c.fillStyle = "#0e9f8e";
      c.beginPath(); c.moveTo(padL - 10, axisY); c.lineTo(padL + 2, axisY - 8); c.lineTo(padL + 2, axisY + 8);
      c.closePath(); c.fill();
      c.beginPath(); c.moveTo(W - 4, axisY); c.lineTo(W - 14, axisY - 8); c.lineTo(W - 14, axisY + 8);
      c.closePath(); c.fill();
      c.restore();
      c.font = '800 15px "Noto Sans KR",system-ui,sans-serif';
      c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.96)";
      c.strokeText("모든 수", W / 2, axisY - 36);
      c.fillStyle = "#0b7a6f";
      c.fillText("모든 수", W / 2, axisY - 36);
    } else {
      c.font = '800 15px "Noto Sans KR",system-ui,sans-serif';
      c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.96)";
      c.strokeText("해가 없다", W / 2, axisY - 36);
      c.fillStyle = "#c2410c";
      c.fillText("해가 없다", W / 2, axisY - 36);
    }
  }

  function resizeLine() {
    var box = lineCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(170, Math.min(cssW * 0.42, 270)));
    if (cssW === LW && cssH === LH) return;
    LW = cssW; LH = cssH;
    LDPR = Math.min(window.devicePixelRatio || 1, 2);
    lineCanvas.width = Math.round(LW * LDPR);
    lineCanvas.height = Math.round(LH * LDPR);
    lineCanvas.style.height = LH + "px";
    drawLine(1);
  }

  /* ═══════════════════════════════════════════════════════════
     2. 부등호 반전 대칭 실험
     ═══════════════════════════════════════════════════════════ */
  var pRange = $("pRange"), qRange = $("qRange"), pOut = $("pOut"), qOut = $("qOut");
  var mSeg = $("mSeg");
  var flipRunBtn = $("flipRunBtn"), flipResetBtn = $("flipResetBtn");
  var flipBefore = $("flipBefore"), flipOp = $("flipOp"), flipAfter = $("flipAfter"), flipNote = $("flipNote");
  var flipCanvas = $("flipCanvas");
  var fctx = flipCanvas.getContext("2d");
  var FW = 0, FH = 0, FDPR = 1;

  var fp = 2, fq = 5, fmVal = -1;
  var flipPhase = 0;      /* 0 = 원래 자리, 1 = 대칭 이동 뒤 */
  var flipProgress = 0;   /* 0..1 애니메이션 진행 값 */
  var flipAnimating = false, flipRaf = null;

  function syncMSeg() {
    var btns = mSeg.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", String(parseInt(btns[i].getAttribute("data-m"), 10) === fmVal));
    }
  }
  function updateFlipUI(anim) {
    var m = fmVal;
    pOut.textContent = numStr(fp);
    qOut.textContent = numStr(fq);
    flipBefore.textContent = numStr(fp) + " < " + numStr(fq);
    flipOp.textContent = "×(" + numStr(m) + ") →";
    flipRunBtn.textContent = flipPhase === 1
      ? "↩ 원래 자리로 돌리기"
      : "🔁 양변에 ×(" + numStr(m) + ") 하기";
    if (flipPhase === 1) {
      var p1 = fp * m, q1 = fq * m;
      var symAfter = m < 0 ? ">" : "<";
      var symHtml = symAfter === "<" ? "&lt;" : "&gt;";
      flipAfter.classList.add("done");
      flipAfter.classList.toggle("flipped", m < 0);
      flipAfter.innerHTML = numStr(p1) + ' <span class="fsym' + (anim && m < 0 ? " flipping" : "") + '">' +
        symHtml + "</span> " + numStr(q1);
      flipNote.className = "flip-note " + (m < 0 ? "warn" : "good");
      if (m < 0) {
        flipNote.innerHTML = "음수를 곱했어요! 0을 기준으로 대칭 이동해서 큰 수 " + numStr(fq) + iga(fq) + " " +
          numStr(q1) + ro(q1) + ", 작은 수 " + numStr(fp) + iga(fp) + " " + numStr(p1) +
          ro(p1) + " 가서 부등호가 <b>" + "&lt;에서 &gt;로 뒤집혔습니다.</b>";
      } else {
        flipNote.innerHTML = "양수를 곱했어요. 두 수 모두 0에서 같은 방향으로 멀어져서 <b>부등호 &lt;가 그대로</b>입니다.";
      }
    } else {
      flipAfter.classList.remove("done", "flipped");
      flipAfter.textContent = "?";
      flipNote.className = "flip-note";
      flipNote.textContent = "아래 버튼을 눌러 대칭 이동을 시작하세요.";
    }
    flipCanvas.setAttribute("aria-label",
      "p = " + numStr(fp) + ", q = " + numStr(fq) + "에 " + numStr(fmVal) + eul(fmVal) +
      " 곱했을 때 수직선에서 0을 기준으로 대칭 이동하는 모습" +
      (flipPhase === 1 ? " (이동 완료: " + numStr(fp * fmVal) + (fmVal < 0 ? " > " : " < ") + numStr(fq * fmVal) + ")" : ""));
  }

  function fmtOne(v) {
    var r = Math.round(v * 10) / 10;
    if (Object.is(r, -0)) r = 0;
    return numStr(r);
  }

  function drawFlip(e) {
    if (!FW || !FH) return;
    var W = FW, H = FH, c = fctx;
    c.setTransform(FDPR, 0, 0, FDPR, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#fbfdff";
    c.fillRect(0, 0, W, H);

    var p0 = fp, q0 = fq, p1 = fp * fmVal, q1 = fq * fmVal;
    var ee = easeInOut(e);
    var cp = p0 + (p1 - p0) * ee;
    var cq = q0 + (q1 - q0) * ee;

    var vals = [p0, q0, p1, q1, 0];
    var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals);
    var lo = Math.min(Math.floor(minV) - 1, -1);
    var hi = Math.max(Math.ceil(maxV) + 1, 1);
    var span = hi - lo;
    var maxTicks = W < 430 ? 6 : 10;
    var step = pickStep(span, maxTicks);
    var padL = 22, padR = 24;
    var innerW = W - padL - padR;
    function X(v) { return padL + (v - lo) / span * innerW; }
    var axisY = Math.round(H * 0.58);

    /* 0 대칭선 */
    var x0 = X(0);
    c.save();
    c.setLineDash([5, 5]);
    c.strokeStyle = "#c3d7ea"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x0, 20); c.lineTo(x0, H - 12); c.stroke();
    c.restore();
    c.font = '800 11px "Noto Sans KR",system-ui,sans-serif';
    c.textAlign = "center"; c.textBaseline = "top";
    c.fillStyle = "#5b7182";
    var lblX = Math.max(50, Math.min(W - 50, x0));
    c.fillText("0 (대칭의 기준)", lblX, 4);

    /* 축 */
    c.strokeStyle = "#7b90a2"; c.lineWidth = 2; c.lineCap = "round";
    c.beginPath(); c.moveTo(padL - 10, axisY); c.lineTo(W - 12, axisY); c.stroke();
    c.fillStyle = "#7b90a2";
    c.beginPath(); c.moveTo(W - 4, axisY); c.lineTo(W - 16, axisY - 5.5); c.lineTo(W - 16, axisY + 5.5);
    c.closePath(); c.fill();

    /* 눈금 */
    c.font = '700 11px "Noto Sans KR",system-ui,sans-serif';
    c.textAlign = "center"; c.textBaseline = "top";
    var v0 = Math.ceil(lo / step) * step;
    for (var v = v0; v <= hi + 1e-9; v += step) {
      var vx = X(v);
      c.strokeStyle = "#9fb0bf"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(vx, axisY - 5); c.lineTo(vx, axisY + 5); c.stroke();
      c.fillStyle = v === 0 ? "#33495e" : "#6b7c90";
      c.fillText(numStr(v), vx, axisY + 9);
    }

    /* 이동 경로 (대칭 호) */
    var maxLift = Math.max(18, axisY - 40);
    function arc(fromV, toV, extra) {
      var x1 = X(fromV), x2 = X(toV);
      var lift = Math.min(maxLift, 28 + Math.min(58, Math.abs(x2 - x1) * 0.24) + extra);
      c.beginPath();
      c.moveTo(x1, axisY);
      c.quadraticCurveTo((x1 + x2) / 2, axisY - lift, x2, axisY);
      c.strokeStyle = "rgba(47,127,224,.30)";
      c.lineWidth = 2; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    }
    arc(p0, p1, 0);
    arc(q0, q1, 12);

    /* 원래 자리 (회색 점선 원) */
    function ghost(v) {
      var gx = X(v);
      c.beginPath(); c.arc(gx, axisY, 9, 0, Math.PI * 2);
      c.fillStyle = "#fff"; c.fill();
      c.strokeStyle = "#b3c2d1"; c.lineWidth = 2.5; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
    }
    ghost(p0); ghost(q0);

    /* 현재 점 + 값 라벨 */
    function dot(v, fill, dark, text, lift) {
      var dx = X(v);
      c.beginPath(); c.arc(dx, axisY, 11, 0, Math.PI * 2);
      c.fillStyle = fill; c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.stroke();
      c.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
      c.textAlign = "center"; c.textBaseline = "middle";
      c.lineJoin = "round"; c.lineWidth = 4; c.strokeStyle = "rgba(255,255,255,.95)";
      c.strokeText(text, dx, axisY - lift);
      c.fillStyle = dark;
      c.fillText(text, dx, axisY - lift);
    }
    dot(cp, "#f59f00", "#a4610a", "p = " + fmtOne(cp), 26);
    dot(cq, "#2f7fe0", "#1c56a8", "q = " + fmtOne(cq), 44);
  }

  function resizeFlip() {
    var box = flipCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(170, Math.min(cssW * 0.4, 250)));
    if (cssW === FW && cssH === FH) return;
    FW = cssW; FH = cssH;
    FDPR = Math.min(window.devicePixelRatio || 1, 2);
    flipCanvas.width = Math.round(FW * FDPR);
    flipCanvas.height = Math.round(FH * FDPR);
    flipCanvas.style.height = FH + "px";
    drawFlip(flipProgress);
  }

  function clearFlipAnim() {
    if (flipRaf) cancelAnimationFrame(flipRaf);
    flipRaf = null;
    flipAnimating = false;
    flipRunBtn.disabled = false;
    flipResetBtn.disabled = false;
  }
  function resetFlipState() {
    clearFlipAnim();
    flipPhase = 0;
    flipProgress = 0;
    updateFlipUI(false);
    drawFlip(0);
  }
  function animateFlip(target) {
    if (reducedMotion()) {
      flipProgress = target;
      flipPhase = target;
      updateFlipUI(false);
      drawFlip(flipProgress);
      return;
    }
    flipAnimating = true;
    flipRunBtn.disabled = true;
    flipResetBtn.disabled = true;
    var start = flipProgress;
    var t0 = performance.now();
    var dur = 950;
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      flipProgress = start + (target - start) * t;
      drawFlip(flipProgress);
      if (t < 1) {
        flipRaf = requestAnimationFrame(frame);
      } else {
        flipRaf = null;
        flipAnimating = false;
        flipRunBtn.disabled = false;
        flipResetBtn.disabled = false;
        flipPhase = target;
        updateFlipUI(target === 1);
        drawFlip(flipProgress);
      }
    }
    flipRaf = requestAnimationFrame(frame);
  }

  var flipClamp = $("flipClamp");
  flipRunBtn.addEventListener("click", function () {
    if (flipAnimating) return;
    var target = flipPhase === 1 ? 0 : 1;
    if (target === 1) SFX.reveal(); else SFX.click();
    animateFlip(target);
  });
  flipResetBtn.addEventListener("click", function () {
    fp = 2; fq = 5; fmVal = -1;
    pRange.value = 2; qRange.value = 5;
    flipClamp.textContent = "";
    syncMSeg();
    SFX.click();
    resetFlipState();
  });
  pRange.addEventListener("input", function () {
    var raw = parseInt(pRange.value, 10);
    var v = raw, oldFq = fq;
    if (v >= fq) {
      fq = Math.min(6, v + 1);
      if (fq <= v) { v = fq - 1; pRange.value = v; }
      qRange.value = fq;
    }
    fp = v;
    flipClamp.textContent = v !== raw ? "p < q가 되도록 p를 " + numStr(v) + ro(v) + " 맞췄어요." : (fq !== oldFq ? "p < q가 되도록 q를 " + numStr(fq) + ro(fq) + " 올렸어요." : "");
    resetFlipState();
  });
  qRange.addEventListener("input", function () {
    var raw = parseInt(qRange.value, 10);
    var v = raw, oldFp = fp;
    if (v <= fp) {
      fp = Math.max(-6, v - 1);
      if (fp >= v) { v = fp + 1; qRange.value = v; }
      pRange.value = fp;
    }
    fq = v;
    flipClamp.textContent = v !== raw ? "p < q가 되도록 q를 " + numStr(v) + ro(v) + " 맞췄어요." : (fp !== oldFp ? "p < q가 되도록 p를 " + numStr(fp) + ro(fp) + " 내렸어요." : "");
    resetFlipState();
  });
  mSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-m]") : null;
    if (!b) return;
    fmVal = parseInt(b.getAttribute("data-m"), 10);
    syncMSeg();
    SFX.click();
    resetFlipState();
  });

  /* ═══════════════════════════════════════════════════════════
     초기화
     ═══════════════════════════════════════════════════════════ */
  syncSliderOuts();
  syncSymButtons();
  base = currentBase();
  cur = cloneState(base);
  history = [cur];
  render();

  syncMSeg();
  updateFlipUI(false);

  if (window.ResizeObserver) {
    new ResizeObserver(resizeLine).observe(lineCanvas.parentElement);
    new ResizeObserver(resizeFlip).observe(flipCanvas.parentElement);
  }
  window.addEventListener("resize", function () { resizeLine(); resizeFlip(); });
  resizeLine();
  resizeFlip();

  /* registry.js에 아직 등록되지 않아 shell.js가 비워 둔 경우의 최소 안내 */
  (function fallbackShell() {
    var rel = $("related");
    if (rel && !rel.children.length) rel.hidden = true;
    var back = $("backRow");
    if (back && !back.children.length) {
      back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#g2">← 중2 도구 목록으로</a>' +
        ' <a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
    }
  })();

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__ineqLab = {
    solve: function (a, b, c, d, sym) {
      var s = solve(makeState(a, b, c, d, sym));
      return { kind: s.kind, sym: s.sym, t: s.t ? fstr(s.t) : null, text: solText(s) };
    },
    state: function () { return { sol: solText(curSol), cur: exprText(cur), flips: cur.flips }; },
    parse: function (txt) { var f = parseFractionText(txt); return f ? f.n + "/" + f.d : null; },
    apply: function (kind, k) { opK.value = String(k); opK.dispatchEvent(new Event("input")); applyOp(kind); return window.__ineqLab.state(); }
  };
})();
