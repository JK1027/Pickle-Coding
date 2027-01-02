/* 지수법칙 · 식의 계산 실험기 — 중2 2단원 도구 */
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

  /* ══════════════ 공통 유틸 ══════════════ */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function su(n) { return "<sup>" + n + "</sup>"; }
  function fmtNum(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function basePow(bh, e) { return e === 1 ? bh : bh + su(e); }
  var SUPU = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻", "m": "ᵐ", "n": "ⁿ" };
  function supU(s) {
    return String(s).split("").map(function (c) { return SUPU[c] || c; }).join("");
  }
  function powText(b, e) { return e === 1 ? b : b + supU(e); }

  /* ══════════════ 정답 가리기 (두 실험실 공통 · 공용 ToolMask) ══════════════ */
  var maskBtn = document.getElementById("maskBtn");
  var classBar = document.getElementById("classBar");
  var sfxBtn = document.getElementById("sfxBtn");
  var masked = false;

  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    classBar.classList.toggle("on", masked);
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 정답 보이기" : "🙈 정답 가리기";
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }
  maskBtn.addEventListener("click", function () {
    masked = !masked;
    if (!masked) SFX.reveal(); else SFX.click();
    applyMask();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  /* ══════════════════════════════════════════════════════════════
     실험실 1 — 지수법칙 전개 시뮬레이터
     ══════════════════════════════════════════════════════════════ */
  var lawStage = document.getElementById("lawStage");
  var lawNote = document.getElementById("lawNote");
  var lawFormula = document.getElementById("lawFormula");
  var lawSt1 = document.getElementById("lawSt1");
  var lawSt2l = document.getElementById("lawSt2l"), lawSt2 = document.getElementById("lawSt2");
  var lawSt3l = document.getElementById("lawSt3l"), lawSt4l = document.getElementById("lawSt4l");
  var lawSt3 = document.getElementById("lawSt3"), lawSt4 = document.getElementById("lawSt4");
  var modeSeg = document.getElementById("modeSeg");
  var baseBox = document.getElementById("baseBox"), baseSeg = document.getElementById("baseSeg");
  var prodBaseBox = document.getElementById("prodBaseBox");
  var b1Seg = document.getElementById("b1Seg"), b2Seg = document.getElementById("b2Seg");
  var mWrap = document.getElementById("mWrap"), nWrap = document.getElementById("nWrap");
  var mRange = document.getElementById("mRange"), mOut = document.getElementById("mOut"), mLabel = document.getElementById("mLabel");
  var nRange = document.getElementById("nRange"), nOut = document.getElementById("nOut"), nLabel = document.getElementById("nLabel");
  var expHint = document.getElementById("expHint");
  var exSeg = document.getElementById("exSeg");
  var reset1Btn = document.getElementById("reset1Btn");

  var L = { mode: "mult", base: "a", b1: "a", b2: "b", m: 3, n: 2 };

  var MODE_CFG = {
    mult: {
      mMax: 8, nMax: 8, mLabel: "첫째 지수 m", nLabel: "둘째 지수 n",
      hint: "aᵐ × aⁿ: 밑이 같은 두 거듭제곱을 곱하면 밑은 그대로, 지수는 더합니다."
    },
    power: {
      mMax: 5, nMax: 5, mLabel: "안쪽 지수 m", nLabel: "바깥 지수 n",
      hint: "(aᵐ)ⁿ: aᵐ을 n번 곱하는 것이므로 지수는 곱합니다. 블록이 25개를 넘지 않게 1~5로 조절했어요."
    },
    div: {
      mMax: 8, nMax: 8, mLabel: "나뉘는 수의 지수 m", nLabel: "나누는 수의 지수 n",
      hint: "aᵐ ÷ aⁿ: 위아래 같은 밑을 짝지어 약분합니다. m > n, m = n, m < n 세 경우를 모두 볼 수 있어요."
    },
    product: {
      mMax: 5, nMax: 5, mLabel: "", nLabel: "지수 n",
      hint: "(ab)ⁿ: 괄호 안 각 인수가 n번씩 곱해지므로 aⁿbⁿ이 됩니다."
    }
  };

  var LAW_PRESETS = {
    mult: [
      { t: "a<sup>3</sup> × a<sup>2</sup>", v: { base: "a", m: 3, n: 2 } },
      { t: "x<sup>4</sup> × x", v: { base: "x", m: 4, n: 1 } },
      { t: "2<sup>2</sup> × 2<sup>3</sup>", v: { base: "2", m: 2, n: 3 } },
      { t: "3<sup>3</sup> × 3<sup>2</sup>", v: { base: "3", m: 3, n: 2 } }
    ],
    power: [
      { t: "(a<sup>2</sup>)<sup>3</sup>", v: { base: "a", m: 2, n: 3 } },
      { t: "(x<sup>3</sup>)<sup>2</sup>", v: { base: "x", m: 3, n: 2 } },
      { t: "(2<sup>2</sup>)<sup>3</sup>", v: { base: "2", m: 2, n: 3 } },
      { t: "(3<sup>2</sup>)<sup>2</sup>", v: { base: "3", m: 2, n: 2 } }
    ],
    div: [
      { t: "a<sup>5</sup> ÷ a<sup>2</sup>", v: { base: "a", m: 5, n: 2 } },
      { t: "a<sup>3</sup> ÷ a<sup>3</sup>", v: { base: "a", m: 3, n: 3 } },
      { t: "a<sup>2</sup> ÷ a<sup>5</sup>", v: { base: "a", m: 2, n: 5 } },
      { t: "2<sup>5</sup> ÷ 2<sup>2</sup>", v: { base: "2", m: 5, n: 2 } }
    ],
    product: [
      { t: "(ab)<sup>2</sup>", v: { b1: "a", b2: "b", n: 2 } },
      { t: "(ab)<sup>3</sup>", v: { b1: "a", b2: "b", n: 3 } },
      { t: "(2x)<sup>2</sup>", v: { b1: "2", b2: "x", n: 2 } },
      { t: "(3a)<sup>3</sup>", v: { b1: "3", b2: "a", n: 3 } },
      { t: "(xy)<sup>3</sup>", v: { b1: "x", b2: "y", n: 3 } }
    ]
  };

  /* 블록·그룹·스텝 조립 */
  function blk(label, cls, off) {
    return '<span class="blk ' + cls + (off ? " off" : "") + '" aria-hidden="true">' + esc(label) + "</span>";
  }
  function blocks(label, count, cls, offCount) {
    var h = "";
    for (var i = 0; i < count; i++) h += blk(label, cls, offCount && i < offCount);
    return h;
  }
  function xlRow(inner) { return '<div class="xl-row">' + inner + "</div>"; }
  function xlGroup(cap, inner) {
    return '<div class="xl-group"><div class="xl-gcap">' + cap + "</div>" + inner + "</div>";
  }
  function xlStep(no, cap, body) {
    return '<div class="xl-step"><div class="xl-step-head"><span class="xl-step-no">' + no +
      '</span><span class="xl-step-cap">' + cap + "</span></div>" + body + "</div>";
  }
  function xlArrow(text) { return '<div class="xl-arrow">' + text + "</div>"; }

  function isNumBase(x) { return x === "2" || x === "3"; }
  function frac(innerNum, innerDen) {
    return '<span class="frac"><span>' + innerNum + "</span><span>" + innerDen + "</span></span>";
  }

  /* ── 모드 1: aᵐ × aⁿ ── */
  function renderMult() {
    var b = L.base, bh = esc(b), m = L.m, n = L.n, t = m + n;
    var html = "";
    html += xlStep("1", "주어진 식 — " + basePow(bh, m) + " × " + basePow(bh, n),
      '<div class="xl-groups">' +
        xlGroup(basePow(bh, m) + " <small>(" + bh + "가 " + m + "개)</small>", xlRow(blocks(b, m, "t1"))) +
        '<span class="xl-op">×</span>' +
        xlGroup(basePow(bh, n) + " <small>(" + bh + "가 " + n + "개)</small>", xlRow(blocks(b, n, "t2"))) +
      "</div>");
    html += xlArrow("이어 붙이면 " + bh + "가 모두 " + m + " + " + n + "개");
    html += xlStep("2", '하나로 합치기 — <span class="answer">' + basePow(bh, t) + " (" + bh + "가 " + t + "개)</span>",
      '<div class="xl-groups">' + xlGroup("이어 붙인 블록", xlRow('<span class="mask-hide">' + blocks(b, m, "t1") + blocks(b, n, "t2") + "</span>")) + "</div>");
    lawStage.innerHTML = html;

    lawSt1.innerHTML = basePow(bh, m) + " × " + basePow(bh, n);
    lawSt2l.textContent = "지수의 계산";
    lawSt2.innerHTML = m + " + " + n + " = " + t;
    lawSt3l.textContent = "계산 결과";
    lawSt3.innerHTML = basePow(bh, t);
    lawSt4l.textContent = "지수법칙";
    lawSt4.innerHTML = "a" + su("m") + " × a" + su("n") + " = a" + su("m+n");
    lawFormula.innerHTML = basePow(bh, m) + " × " + basePow(bh, n) +
      ' = <span class="answer">' + bh + su(m + " + " + n) + " = " + basePow(bh, t) +
      (isNumBase(b) ? " = " + Math.pow(+b, t) : "") + "</span>";
    lawNote.textContent = "밑이 " + b + "로 같은 두 거듭제곱을 곱하면, 밑은 그대로이고 지수를 더합니다. 지수가 " + m + "인 것과 " + n +
      "인 것을 이어 붙이면 " + b + "가 (" + m + " + " + n + ")개가 됩니다.";
  }

  /* ── 모드 2: (aᵐ)ⁿ ── */
  function renderPower() {
    var b = L.base, bh = esc(b), m = L.m, n = L.n, t = m * n;
    var copies = "", i;
    for (i = 0; i < n; i++) {
      if (i) copies += '<span class="xl-op">×</span>';
      copies += xlGroup("복사 " + (i + 1) + " · " + basePow(bh, m), xlRow(blocks(b, m, i % 2 ? "t2" : "t1")));
    }
    var all = "";
    for (i = 0; i < n; i++) all += blocks(b, m, i % 2 ? "t2" : "t1");
    var html = "";
    html += xlStep("1", "주어진 식 — (" + basePow(bh, m) + ")" + su(n),
      '<div class="xl-gcap" style="margin-bottom:6px">' + basePow(bh, m) + "을 " + n + "번 곱한다</div>" +
      '<div class="xl-groups">' + copies + "</div>");
    html += xlArrow("모두 펼치면 " + bh + "가 " + m + " × " + n + "개");
    html += xlStep("2", '하나로 합치기 — <span class="answer">' + basePow(bh, t) + " (" + bh + "가 " + t + "개)</span>",
      '<div class="xl-groups">' + xlGroup("펼친 블록", xlRow('<span class="mask-hide">' + all + "</span>")) + "</div>");
    lawStage.innerHTML = html;

    lawSt1.innerHTML = "(" + basePow(bh, m) + ")" + su(n);
    lawSt2l.textContent = "지수의 계산";
    lawSt2.innerHTML = m + " × " + n + " = " + t;
    lawSt3l.textContent = "계산 결과";
    lawSt3.innerHTML = basePow(bh, t);
    lawSt4l.textContent = "지수법칙";
    lawSt4.innerHTML = "(a" + su("m") + ")" + su("n") + " = a" + su("mn");
    lawFormula.innerHTML = "(" + basePow(bh, m) + ")" + su(n) +
      ' = <span class="answer">' + bh + su(m + " × " + n) + " = " + basePow(bh, t) +
      (isNumBase(b) ? " = " + Math.pow(+b, t) : "") + "</span>";
    lawNote.textContent = "괄호 안 " + b + "를 " + m + "개 묶은 것을 " + n +
      "번 곱하므로, " + b + "가 모두 (" + m + " × " + n + ")개가 됩니다. 그래서 지수를 곱합니다.";
  }

  /* ── 모드 3: aᵐ ÷ aⁿ ── */
  function renderDiv() {
    var b = L.base, bh = esc(b), m = L.m, n = L.n;
    var k = Math.min(m, n), remNum = m - k, remDen = n - k;
    var html = "";

    var frac1 = '<div class="xl-frac">' +
      xlRow(blocks(b, m, "t1", k)) + '<div class="xl-fbar"></div>' + xlRow(blocks(b, n, "den", k)) +
      "</div>";
    html += xlStep("1", "주어진 식 — " + basePow(bh, m) + " ÷ " + basePow(bh, n) + " (위 " + m + "개, 아래 " + n + "개)",
      '<div class="xl-groups">' + frac1 + "</div>" +
      (k > 0
        ? '<div class="xl-legend"><span class="blk t1 off" aria-hidden="true">' + bh + "</span>표시 = 위·아래 " +
          k + "쌍이 짝을 이뤄 1로 약분되는 블록</div>"
        : ""));

    var resBody, resCap;
    if (remNum > 0 && remDen === 0) {
      resBody = '<div class="xl-groups">' + xlGroup(
        '위에 남은 블록 — <span class="answer">' + basePow(bh, remNum) + "</span>",
        xlRow('<span class="mask-hide">' + blocks(b, remNum, "t1") + "</span>")) + "</div>";
      resCap = "약분 후 — 위에 " + remNum + "개 남음";
    } else if (remNum === 0 && remDen === 0) {
      resBody = '<div class="xl-groups">' + xlGroup(
        '남은 블록 없음 — <span class="answer">1</span>',
        xlRow('<span class="mask-hide"><span class="xl-one">1</span></span>')) + "</div>";
      resCap = "약분 후 — 모두 1이 되어 1만 남음";
    } else {
      resBody = '<div class="xl-groups">' + xlGroup(
        '아래에 남은 블록 — <span class="answer">' + frac("1", basePow(bh, n - m)) + "</span>",
        '<div class="xl-frac">' + xlRow('<span class="xl-one">1</span>') +
        '<div class="xl-fbar"></div>' + xlRow('<span class="mask-hide">' + blocks(b, remDen, "den") + "</span>") + "</div>") + "</div>";
      resCap = "약분 후 — 아래에 " + remDen + "개 남음";
    }
    html += xlArrow(k > 0
      ? "위·아래 " + k + "쌍을 약분하면 남는 블록이 있습니다"
      : "약분할 짝이 없습니다");
    html += xlStep("2", '<span class="answer">' + resCap + "</span>", resBody);
    lawStage.innerHTML = html;

    var formulaAns, st2Label, st2Val, st3HTML, rule;
    if (m > n) {
      st2Label = "지수의 차 (m − n)";
      st2Val = m + " − " + n + " = " + (m - n);
      st3HTML = basePow(bh, m - n);
      rule = "a" + su("m") + " ÷ a" + su("n") + " = a" + su("m−n") + " <small>(m &gt; n)</small>";
      formulaAns = bh + su(m + " − " + n) + " = " + basePow(bh, m - n) +
        (isNumBase(b) ? " = " + Math.pow(+b, m - n) : "");
      lawNote.textContent = "위 " + b + " " + m + "개 중 " + k + "개가 아래 " + k + "개와 짝을 지어 1로 약분되고, 위에 블록이 남습니다. 남는 블록의 개수가 지수의 차 m − n이고, 그래서 " + powText(b, m) + " ÷ " + powText(b, n) + " = " + powText(b, "m−n") + "입니다.";
    } else if (m === n) {
      st2Label = "지수의 차 (m − n)";
      st2Val = m + " − " + n + " = 0";
      st3HTML = "1";
      rule = "a" + su("m") + " ÷ a" + su("m") + " = 1";
      formulaAns = bh + su(m + " − " + n) + " = " + bh + su("0") + " = 1";
      lawNote.textContent = "위·아래 " + b + "가 모두 " + m + "개씩 짝을 지어 약분되므로 블록이 남지 않습니다. 0이 아닌 수의 0제곱은 1이므로 결과는 1입니다.";
    } else {
      st2Label = "남는 지수 (n − m)";
      st2Val = n + " − " + m + " = " + (n - m);
      st3HTML = frac("1", basePow(bh, n - m));
      rule = "a" + su("m") + " ÷ a" + su("n") + " = 1 / a" + su("n−m") + " <small>(m &lt; n)</small>";
      formulaAns = frac("1", bh + su(n + " − " + m)) + " = " + frac("1", basePow(bh, n - m)) +
        (isNumBase(b) ? " = " + frac("1", String(Math.pow(+b, n - m))) : "");
      lawNote.textContent = "위 " + b + " " + m + "개가 아래 " + m + "개와 모두 약분되고, 아래에 블록이 남습니다. 남는 블록이 분모에 있으므로 1 / " + powText(b, "n−m") + " 꼴의 분수가 됩니다.";
    }
    lawSt1.innerHTML = basePow(bh, m) + " ÷ " + basePow(bh, n);
    lawSt2l.textContent = st2Label;
    lawSt2.innerHTML = st2Val;
    lawSt3l.textContent = "계산 결과";
    lawSt3.innerHTML = st3HTML;
    lawSt4l.textContent = "지수법칙";
    lawSt4.innerHTML = rule;
    lawFormula.innerHTML = basePow(bh, m) + " ÷ " + basePow(bh, n) +
      ' = <span class="answer">' + formulaAns + "</span>";
  }

  /* ── 모드 4: (ab)ⁿ ── */
  function prodBaseLabel(b1, b2) {
    var n1 = isNumBase(b1), n2 = isNumBase(b2);
    if (b1 === b2 && !n1) return b1 + "·" + b2;
    if (n1 && !n2) return b1 + b2;   /* 2x */
    if (!n1 && !n2) return b1 + b2;  /* ab */
    return b1 + " × " + b2;          /* 2 × 3, x × 2 */
  }
  function renderProduct() {
    var b1 = L.b1, b2 = L.b2, n = L.n;
    var bh1 = esc(b1), bh2 = esc(b2);
    var blabel = prodBaseLabel(bh1, bh2);
    var num1 = isNumBase(b1), num2 = isNumBase(b2);
    var p1 = Math.pow(+b1, n), p2 = Math.pow(+b2, n);
    /* n = 1이면 지수 1을 쓰지 않는다 — a¹b¹·2x¹ 대신 ab·2x */
    var pw1 = basePow(bh1, n), pw2 = basePow(bh2, n);
    var p1HTML = num1 ? (n > 1 ? pw1 + " = " + p1 : String(p1)) : pw1;
    var p2HTML = num2 ? (n > 1 ? pw2 + " = " + p2 : String(p2)) : pw2;
    var parenExpr = "(" + blabel + ")" + (n > 1 ? su(n) : "");

    var copies = "", i;
    for (i = 0; i < n; i++) {
      if (i) copies += '<span class="xl-op">×</span>';
      copies += xlGroup("(" + blabel + ") 복사 " + (i + 1), xlRow(blk(b1, "t1") + blk(b2, "t2")));
    }
    var html = "";
    html += xlStep("1", "주어진 식 — " + parenExpr,
      '<div class="xl-gcap" style="margin-bottom:6px">(' + blabel + ")를 " + n + "번 곱한다</div>" +
      '<div class="xl-groups">' + copies + "</div>");
    html += xlArrow("인수끼리 모으면 — " + bh1 + "는 " + n + "개, " + bh2 + "는 " + n + "개");
    html += xlStep("2", "같은 인수끼리 모으기",
      '<div class="xl-groups">' +
        xlGroup('<span class="answer">' + p1HTML + "</span> <small>(" + bh1 + "가 " + n + "개)</small>", xlRow(blocks(b1, n, "t1"))) +
        '<span class="xl-op">×</span>' +
        xlGroup('<span class="answer">' + p2HTML + "</span> <small>(" + bh2 + "가 " + n + "개)</small>", xlRow(blocks(b2, n, "t2"))) +
      "</div>");
    lawStage.innerHTML = html;

    /* 식과 결과 */
    var bothLetters = !num1 && !num2;
    var expr = parenExpr;
    var resultHTML, ansChain;
    if (bothLetters) {
      resultHTML = pw1 + pw2;
      ansChain = pw1 + " × " + pw2 + " = " + resultHTML;
    } else if (num1 && !num2) {
      resultHTML = p1 + pw2;
      ansChain = pw1 + " × " + pw2 + " = " + resultHTML;
    } else if (!num1 && num2) {
      resultHTML = p2 + pw1;
      ansChain = pw1 + " × " + pw2 + " = " + resultHTML;
    } else {
      resultHTML = String(p1 * p2);
      ansChain = pw1 + " × " + pw2 + (n > 1 ? " = " + p1 + " × " + p2 : "") + " = " + resultHTML;
    }

    lawSt1.innerHTML = expr;
    lawSt2l.innerHTML = "첫째 인수 " + pw1;
    lawSt2.innerHTML = p1HTML;
    lawSt3l.innerHTML = "둘째 인수 " + pw2;
    lawSt3.innerHTML = p2HTML;
    lawSt4l.textContent = "계산 결과";
    lawSt4.innerHTML = resultHTML;
    lawFormula.innerHTML = expr + ' = <span class="answer">' + ansChain + "</span>";
    lawNote.textContent = "(" + blabel + ")를 " + n + "번 곱하는 것이므로, " + b1 + "도 " + n + "개, " +
      b2 + "도 " + n + "개가 됩니다. 숫자는 거듭제곱해서 계산하고, 문자는 지수를 붙입니다.";
  }

  function renderLaw() {
    if (L.mode === "mult") renderMult();
    else if (L.mode === "power") renderPower();
    else if (L.mode === "div") renderDiv();
    else renderProduct();
    /* (ab)ⁿ 모드에서 #lawSt4는 '계산 결과'이므로 가리기 대상(.answer)으로 전환 */
    var prodMode = L.mode === "product";
    if (!prodMode && lawSt4.hasAttribute("data-prev-aria-hidden")) {
      /* 가리기 중에 .answer에서 빠진 경우에는 남아 있던 aria 숨김을 해제 */
      lawSt4.removeAttribute("aria-hidden");
      lawSt4.removeAttribute("data-prev-aria-hidden");
    }
    lawSt4.classList.toggle("answer", prodMode);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function renderLawPresets() {
    var list = LAW_PRESETS[L.mode];
    exSeg.innerHTML = list.map(function (p, i) {
      return '<button type="button" data-pi="' + i + '">' + p.t + "</button>";
    }).join("");
  }

  function updateLaw() {
    var cfg = MODE_CFG[L.mode];
    /* 버튼 상태 */
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === L.mode ? "true" : "false");
    });
    Array.prototype.forEach.call(baseSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-base") === L.base ? "true" : "false");
    });
    Array.prototype.forEach.call(b1Seg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-b1") === L.b1 ? "true" : "false");
    });
    Array.prototype.forEach.call(b2Seg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-b2") === L.b2 ? "true" : "false");
    });

    /* 모드에 맞는 컨트롤 보이기 */
    var prod = L.mode === "product";
    baseBox.hidden = prod;
    prodBaseBox.hidden = !prod;
    mWrap.hidden = prod;
    nWrap.style.marginTop = prod ? "0" : "8px";
    mRange.max = cfg.mMax;
    nRange.max = cfg.nMax;
    var clamped = false;
    if (L.m > cfg.mMax) { L.m = cfg.mMax; clamped = true; }
    if (L.n > cfg.nMax) { L.n = cfg.nMax; clamped = true; }
    if (L.m < 1) L.m = 1;
    if (L.n < 1) L.n = 1;
    mRange.value = L.m; nRange.value = L.n;
    mOut.textContent = L.m; nOut.textContent = L.n;
    mLabel.textContent = cfg.mLabel;
    nLabel.textContent = cfg.nLabel;
    expHint.textContent = cfg.hint + (clamped ? " (이 모드에서는 블록이 25개를 넘지 않도록 지수를 " + Math.min(cfg.mMax, cfg.nMax) + " 이하로 맞췄어요.)" : "");

    renderLaw();
  }

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    L.mode = b.getAttribute("data-mode");
    renderLawPresets();
    updateLaw();
  });
  baseSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-base]");
    if (!b) return;
    L.base = b.getAttribute("data-base");
    updateLaw();
  });
  b1Seg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-b1]");
    if (!b) return;
    L.b1 = b.getAttribute("data-b1");
    updateLaw();
  });
  b2Seg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-b2]");
    if (!b) return;
    L.b2 = b.getAttribute("data-b2");
    updateLaw();
  });
  mRange.addEventListener("input", function () { L.m = parseInt(mRange.value, 10); updateLaw(); });
  nRange.addEventListener("input", function () { L.n = parseInt(nRange.value, 10); updateLaw(); });
  exSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-pi]");
    if (!b) return;
    var p = LAW_PRESETS[L.mode][parseInt(b.getAttribute("data-pi"), 10)];
    if (!p) return;
    if (L.mode === "product") {
      L.b1 = p.v.b1; L.b2 = p.v.b2; L.n = p.v.n;
    } else {
      L.base = p.v.base; L.m = p.v.m; L.n = p.v.n;
    }
    updateLaw();
  });
  reset1Btn.addEventListener("click", function () {
    L.mode = "mult"; L.base = "a"; L.b1 = "a"; L.b2 = "b"; L.m = 3; L.n = 2;
    renderLawPresets();
    updateLaw();
  });

  /* ══════════════════════════════════════════════════════════════
     실험실 2 — 단항식·다항식 계산 & 동류항 타일 실험기
     ══════════════════════════════════════════════════════════════ */
  var polyStage = document.getElementById("polyStage");
  var polyNote = document.getElementById("polyNote");
  var polyFormula = document.getElementById("polyFormula");
  var polySteps = document.getElementById("polySteps");
  var polySt1 = document.getElementById("polySt1");
  var polySt2l = document.getElementById("polySt2l"), polySt2 = document.getElementById("polySt2");
  var polySt3l = document.getElementById("polySt3l"), polySt3 = document.getElementById("polySt3");
  var polySt4l = document.getElementById("polySt4l"), polySt4 = document.getElementById("polySt4");
  var polyModeSeg = document.getElementById("polyModeSeg");
  var polyPreset = document.getElementById("polyPreset");
  var addsubControls = document.getElementById("addsubControls");
  var distControls = document.getElementById("distControls");
  var opSeg = document.getElementById("opSeg");
  var previewA = document.getElementById("previewA"), previewB = document.getElementById("previewB");
  var aRanges = [document.getElementById("a2Range"), document.getElementById("a1Range"), document.getElementById("a0Range")];
  var aOuts = [document.getElementById("a2Out"), document.getElementById("a1Out"), document.getElementById("a0Out")];
  var bRanges = [document.getElementById("b2Range"), document.getElementById("b1Range"), document.getElementById("b0Range")];
  var bOuts = [document.getElementById("b2Out"), document.getElementById("b1Out"), document.getElementById("b0Out")];
  var distPreview = document.getElementById("distPreview");
  var dkRange = document.getElementById("dkRange"), dkOut = document.getElementById("dkOut");
  var daRange = document.getElementById("daRange"), daOut = document.getElementById("daOut");
  var dbRange = document.getElementById("dbRange"), dbOut = document.getElementById("dbOut");
  var powSeg = document.getElementById("powSeg");
  var reset2Btn = document.getElementById("reset2Btn");

  var ADDSUB_PRESETS = [
    { label: "(3x² + 2x − 1) + (x² − 4x + 5)", op: "+", A: [3, 2, -1], B: [1, -4, 5] },
    { label: "(3x² + 2x − 1) − (x² − 4x + 5)", op: "−", A: [3, 2, -1], B: [1, -4, 5] },
    { label: "(2x² − 3x + 4) + (4x² + 5x − 2)", op: "+", A: [2, -3, 4], B: [4, 5, -2] },
    { label: "(x² + 4x − 3) − (2x² − x + 1)", op: "−", A: [1, 4, -3], B: [2, -1, 1] },
    { label: "(4x² − 2x) − (4x² + 3x − 2)", op: "−", A: [4, -2, 0], B: [4, 3, -2] }
  ];
  var DIST_PRESETS = [
    { label: "2x(3x − 4y)", k: 2, p: 1, a: 3, t1v: "x", t1e: 1, b: -4, t2v: "y", t2e: 1 },
    { label: "3x(2x + 5)", k: 3, p: 1, a: 2, t1v: "x", t1e: 1, b: 5, t2v: "", t2e: 0 },
    { label: "−2x(x − 4)", k: -2, p: 1, a: 1, t1v: "x", t1e: 1, b: -4, t2v: "", t2e: 0 },
    { label: "2x²(3x − 1)", k: 2, p: 2, a: 3, t1v: "x", t1e: 1, b: -1, t2v: "", t2e: 0 },
    { label: "x(2x + 3y)", k: 1, p: 1, a: 2, t1v: "x", t1e: 1, b: 3, t2v: "y", t2e: 1 }
  ];

  var P = {
    mode: "addsub",
    op: "+",
    A: [3, 2, -1],
    B: [1, -4, 5],
    presetIdx: 0,
    D: { k: 2, p: 1, a: 3, t1v: "x", t1e: 1, b: -4, t2v: "y", t2e: 1 }
  };

  /* 다항식 표현 */
  function polyHTML(cs) {
    var vars = ["x" + su(2), "x", ""];
    var s = "";
    for (var i = 0; i < 3; i++) {
      var c = cs[i];
      if (!c) continue;
      var neg = c < 0, ac = Math.abs(c);
      var coef = (vars[i] !== "" && ac === 1) ? "" : String(ac);
      var body = coef + vars[i];
      if (!s) s = (neg ? "−" : "") + body;
      else s += (neg ? " − " : " + ") + body;
    }
    return s || "0";
  }
  function varHTML(v, e) {
    if (!v) return "";
    return v + (e > 1 ? su(e) : "");
  }
  function signedTerm(coef, vh) {
    if (coef === 0) return "0";
    var a = Math.abs(coef);
    var coefStr = (vh !== "" && a === 1) ? "" : String(a);
    return (coef < 0 ? "−" : "") + coefStr + vh;
  }
  function joinTerms(terms) {
    var out = "";
    terms.forEach(function (t) {
      if (t.coef === 0) return;
      var neg = t.coef < 0, a = Math.abs(t.coef);
      var coefStr = (t.varHTML !== "" && a === 1) ? "" : String(a);
      var body = coefStr + t.varHTML;
      if (!out) out = (neg ? "−" : "") + body;
      else out += (neg ? " − " : " + ") + body;
    });
    return out || "0";
  }
  function parenTerm(coef, vh) {
    var s = signedTerm(coef, vh);
    return coef < 0 ? "(" + s + ")" : s;
  }

  /* ── 동류항 타일 ── */
  function tilesHTML(coef, d) {
    if (coef === 0) return '<span class="xl-none">0 — 없음</span>';
    var deg = 2 - d; /* d: 0→x², 1→x, 2→상수 */
    var label = deg === 2 ? "x²" : (deg === 1 ? "x" : "1");
    var sign = coef < 0 ? "−" : "";
    var n = Math.abs(coef), h = "";
    for (var i = 0; i < n; i++) {
      h += '<span class="xl-tile d' + deg + (coef < 0 ? " neg" : "") + '" aria-hidden="true">' + sign + label + "</span>";
    }
    return h;
  }
  function sumStepHTML(a, beff) {
    var tail = beff < 0 ? " − " + Math.abs(beff) : " + " + beff;
    return fmtNum(a) + tail + " = " + fmtNum(a + beff);
  }
  function sumGroupHTML(a, beff) {
    var tail = beff < 0 ? " − " + Math.abs(beff) : " + " + beff;
    return "(" + fmtNum(a) + tail + ")";
  }

  /* ── 단항식 × 다항식 ── */
  function monoFactorHTML(k, p) {
    if (k === 0) return "0";
    var v = "x" + (p > 1 ? su(p) : "");
    var a = Math.abs(k);
    return (k < 0 ? "−" : "") + (a === 1 ? "" : String(a)) + v;
  }
  function binomHTML(a, v1, e1, b, v2, e2) {
    var parts = [];
    if (a !== 0) parts.push({ c: a, vh: varHTML(v1, e1) });
    if (b !== 0) parts.push({ c: b, vh: varHTML(v2, e2) });
    if (!parts.length) return "0";
    var s = "";
    parts.forEach(function (t, i) {
      var neg = t.c < 0, ac = Math.abs(t.c);
      var coefStr = (t.vh !== "" && ac === 1) ? "" : String(ac);
      var body = coefStr + t.vh;
      if (i === 0) s += (neg ? "−" : "") + body;
      else s += (neg ? " − " : " + ") + body;
    });
    return s;
  }
  function distExprHTML(D) {
    var mono = monoFactorHTML(D.k, D.p);
    return mono + "(" + binomHTML(D.a, D.t1v, D.t1e, D.b, D.t2v, D.t2e) + ")";
  }
  function mulTerm(k, p, c, v, e) {
    var coef = k * c, vh;
    if (v === "x") {
      var ex = p + e;
      vh = "x" + (ex > 1 ? su(ex) : "");
    } else if (v === "y") {
      vh = "x" + (p > 1 ? su(p) : "") + "y" + (e > 1 ? su(e) : "");
    } else {
      vh = "x" + (p > 1 ? su(p) : "");
    }
    return { coef: coef, varHTML: vh };
  }
  function factorNum(n) { return n < 0 ? "(" + fmtNum(n) + ")" : String(n); }
  function distVarLine(p, v, e, resVar) {
    var mv = "x" + (p > 1 ? su(p) : "");
    if (v === "") return "문자: " + mv + " 그대로";
    var tv = v + (e > 1 ? su(e) : "");
    return "문자: " + mv + " · " + tv + " = " + resVar;
  }
  function distCardHTML(no, res, k, c, p, v, e, cls) {
    var mono = monoFactorHTML(k, p);
    var termVH = varHTML(v, e);
    var headExpr = mono + " × " + parenTerm(c, termVH);
    var body;
    if (res.coef === 0) {
      body = '<div class="xl-dline">계수 0 → 항이 0이 됩니다</div><div class="xl-dres">0</div>';
    } else {
      body = '<div class="xl-dline">계수: ' + factorNum(k) + " × " + factorNum(c) + " = " + fmtNum(res.coef) + "</div>" +
        '<div class="xl-dline">' + distVarLine(p, v, e, res.varHTML) + "</div>" +
        '<div class="xl-dres">' + signedTerm(res.coef, res.varHTML) + "</div>";
    }
    return '<div class="xl-dcard ' + cls + '">' +
      '<div class="xl-dhead"><span class="xl-dno">' + no + '</span><span class="xl-dexpr">' + headExpr + "</span></div>" +
      '<div class="xl-dbody answer">' + body + "</div></div>";
  }

  /* ── 렌더: 두 다항식의 덧셈·뺄셈 ── */
  function renderAddSub() {
    var sign = P.op === "+" ? 1 : -1;
    var cols = "", d;
    var sums = [0, 0, 0];
    var labels = ["x" + su(2) + " 항", "x 항", "상수항"];
    for (d = 0; d < 3; d++) {
      var a = P.A[d], beff = P.B[d] * sign, sum = a + beff;
      sums[d] = sum;
      cols += '<div class="xl-col">' +
        '<div class="xl-col-head"><b>' + labels[d] + '</b><span class="xl-dot d' + (2 - d) + '" aria-hidden="true"></span></div>' +
        '<div class="xl-trow inA"><span class="xl-rlab a">A</span>' + tilesHTML(a, d) + "</div>" +
        '<div class="xl-trow inB"><span class="xl-rlab b' + (sign < 0 ? " flip" : "") + '">B' + (sign < 0 ? "(−)" : "") + "</span>" +
        tilesHTML(beff, d) + "</div>" +
        '<div class="xl-col-div"></div>' +
        '<div class="xl-trow res answer"><span class="xl-rlab r">합</span>' +
        (sum === 0 ? '<span class="xl-zero">0 — 상쇄!</span>' : tilesHTML(sum, d)) + "</div>" +
        "</div>";
    }

    var html = "";
    html += xlStep("1", "주어진 식",
      '<div class="xl-eq">(' + polyHTML(P.A) + ") " + (P.op === "+" ? "+" : "−") + " (" + polyHTML(P.B) + ")</div>");
    if (sign < 0) {
      var flipped = P.B.map(function (c) { return -c; });
      html += '<div class="xl-note"><span>빼는 식의 각 항의 부호를 바꾸어 더합니다 — −(' + polyHTML(P.B) + ") = " + polyHTML(flipped) + "</span></div>";
    }
    html += xlArrow("같은 차수끼리 모아 " + (sign < 0 ? "부호를 바꾼 B와 " : "계산"));
    html += xlStep("2", "동류항 타일끼리 모으기", '<div class="xl-board">' + cols + "</div>");
    polyStage.innerHTML = html;

    var expr = "(" + polyHTML(P.A) + ") " + (P.op === "+" ? "+" : "−") + " (" + polyHTML(P.B) + ")";
    var result = polyHTML(sums);
    polySt1.innerHTML = expr;
    polySt2l.innerHTML = "x" + su(2) + " 항";
    polySt2.innerHTML = sumStepHTML(P.A[0], P.B[0] * sign);
    polySt3l.textContent = "x 항";
    polySt3.innerHTML = sumStepHTML(P.A[1], P.B[1] * sign);
    polySt4l.textContent = "정리한 식";
    polySt4.innerHTML = result;

    polyFormula.innerHTML = expr + ' = <span class="answer">' + result + "</span>";

    var grouped = "";
    for (d = 0; d < 3; d++) {
      var piece = sumGroupHTML(P.A[d], P.B[d] * sign) + (d === 0 ? "x" + su(2) : (d === 1 ? "x" : ""));
      grouped += (d ? " + " : "") + piece;
    }
    polySteps.hidden = false;
    polySteps.innerHTML = '<span class="answer">동류항끼리 묶으면: ' + grouped + "</span>";

    polyNote.textContent = "같은 차수(x², x, 상수)의 항은 모양이 같은 동류항입니다. 계수끼리 더하거나 빼서 한 항으로 정리합니다." +
      (sign < 0 ? " 뺄셈은 빼는 식 B의 부호를 바꾸어 덧셈으로 바꾼 뒤 계산합니다." : "");
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  /* ── 렌더: 단항식 × 다항식 ── */
  function renderDist() {
    var D = P.D;
    var r1 = mulTerm(D.k, D.p, D.a, D.t1v, D.t1e);
    var r2 = mulTerm(D.k, D.p, D.b, D.t2v, D.t2e);
    var expr = distExprHTML(D);
    var html = "";
    html += xlStep("1", "주어진 식 — 단항식 × 다항식", '<div class="xl-eq">' + expr + "</div>");
    html += xlArrow("분배의 법칙 — " + monoFactorHTML(D.k, D.p) + "를 괄호 안 두 항에 각각 곱한다");
    html += xlStep("2", "각 항에 나누어 곱하기",
      '<div class="xl-dist">' +
        distCardHTML("①", r1, D.k, D.a, D.p, D.t1v, D.t1e, "t1c") +
        distCardHTML("②", r2, D.k, D.b, D.p, D.t2v, D.t2e, "t2c") +
      "</div>");
    polyStage.innerHTML = html;

    var result = joinTerms([r1, r2]);
    polySt1.innerHTML = expr;
    polySt2l.textContent = "①의 곱";
    polySt2.innerHTML = signedTerm(r1.coef, r1.varHTML);
    polySt3l.textContent = "②의 곱";
    polySt3.innerHTML = signedTerm(r2.coef, r2.varHTML);
    polySt4l.textContent = "전개한 식";
    polySt4.innerHTML = result;

    polyFormula.innerHTML = expr + ' = <span class="answer">' + result + "</span>";
    polySteps.hidden = false;
    var mono = monoFactorHTML(D.k, D.p);
    polySteps.innerHTML = '<span class="answer">' + mono + " × " + parenTerm(D.a, varHTML(D.t1v, D.t1e)) + " = " +
      signedTerm(r1.coef, r1.varHTML) + " , " + mono + " × " + parenTerm(D.b, varHTML(D.t2v, D.t2e)) + " = " +
      signedTerm(r2.coef, r2.varHTML) + "</span>";

    polyNote.textContent = "분배의 법칙: 단항식을 괄호 안 각 항에 곱합니다. 계수는 계수끼리, 문자는 지수법칙으로 곱합니다.";
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function renderPoly() {
    if (P.mode === "addsub") renderAddSub();
    else renderDist();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function renderPolyPresets() {
    var list = P.mode === "addsub" ? ADDSUB_PRESETS : DIST_PRESETS;
    polyPreset.innerHTML = list.map(function (p, i) {
      return '<option value="' + i + '">' + p.label + "</option>";
    }).join("");
    polyPreset.value = String(P.presetIdx);
  }

  function syncAddSubInputs() {
    for (var d = 0; d < 3; d++) {
      aRanges[d].value = P.A[d]; aOuts[d].textContent = fmtNum(P.A[d]);
      bRanges[d].value = P.B[d]; bOuts[d].textContent = fmtNum(P.B[d]);
    }
    previewA.innerHTML = polyHTML(P.A);
    previewB.innerHTML = polyHTML(P.B);
    Array.prototype.forEach.call(opSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-op") === P.op ? "true" : "false");
    });
  }
  function syncDistInputs() {
    var D = P.D;
    dkRange.value = D.k; dkOut.textContent = fmtNum(D.k);
    daRange.value = D.a; daOut.textContent = fmtNum(D.a);
    dbRange.value = D.b; dbOut.textContent = fmtNum(D.b);
    distPreview.innerHTML = distExprHTML(D);
    Array.prototype.forEach.call(powSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-p"), 10) === D.p ? "true" : "false");
    });
  }

  function applyAddSubPreset(i) {
    var p = ADDSUB_PRESETS[i] || ADDSUB_PRESETS[0];
    P.presetIdx = i;
    P.op = p.op; P.A = p.A.slice(); P.B = p.B.slice();
    polyPreset.value = String(i);
    syncAddSubInputs();
    renderAddSub();
  }
  function applyDistPreset(i) {
    var p = DIST_PRESETS[i] || DIST_PRESETS[0];
    P.presetIdx = i;
    P.D = { k: p.k, p: p.p, a: p.a, t1v: p.t1v, t1e: p.t1e, b: p.b, t2v: p.t2v, t2e: p.t2e };
    polyPreset.value = String(i);
    syncDistInputs();
    renderDist();
  }

  function updatePolyModeUI() {
    var addsub = P.mode === "addsub";
    addsubControls.hidden = !addsub;
    distControls.hidden = addsub;
    Array.prototype.forEach.call(polyModeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-pmode") === P.mode ? "true" : "false");
    });
  }

  polyModeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-pmode]");
    if (!b) return;
    var pm = b.getAttribute("data-pmode");
    if (pm === P.mode) return;
    P.mode = pm;
    P.presetIdx = 0;
    updatePolyModeUI();
    renderPolyPresets();
    if (pm === "addsub") applyAddSubPreset(0);
    else applyDistPreset(0);
  });
  polyPreset.addEventListener("change", function () {
    var i = parseInt(polyPreset.value, 10) || 0;
    if (P.mode === "addsub") applyAddSubPreset(i);
    else applyDistPreset(i);
  });
  opSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-op]");
    if (!b) return;
    P.op = b.getAttribute("data-op");
    syncAddSubInputs();
    renderAddSub();
  });
  for (var di = 0; di < 3; di++) {
    (function (d) {
      aRanges[d].addEventListener("input", function () {
        P.A[d] = parseInt(aRanges[d].value, 10);
        aOuts[d].textContent = fmtNum(P.A[d]);
        previewA.innerHTML = polyHTML(P.A);
        renderAddSub();
      });
      bRanges[d].addEventListener("input", function () {
        P.B[d] = parseInt(bRanges[d].value, 10);
        bOuts[d].textContent = fmtNum(P.B[d]);
        previewB.innerHTML = polyHTML(P.B);
        renderAddSub();
      });
    })(di);
  }
  dkRange.addEventListener("input", function () {
    P.D.k = parseInt(dkRange.value, 10); dkOut.textContent = fmtNum(P.D.k);
    distPreview.innerHTML = distExprHTML(P.D); renderDist();
  });
  daRange.addEventListener("input", function () {
    P.D.a = parseInt(daRange.value, 10); daOut.textContent = fmtNum(P.D.a);
    distPreview.innerHTML = distExprHTML(P.D); renderDist();
  });
  dbRange.addEventListener("input", function () {
    P.D.b = parseInt(dbRange.value, 10); dbOut.textContent = fmtNum(P.D.b);
    distPreview.innerHTML = distExprHTML(P.D); renderDist();
  });
  powSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-p]");
    if (!b) return;
    P.D.p = parseInt(b.getAttribute("data-p"), 10);
    syncDistInputs();
    renderDist();
  });
  reset2Btn.addEventListener("click", function () {
    P.mode = "addsub";
    P.presetIdx = 0;
    updatePolyModeUI();
    renderPolyPresets();
    applyAddSubPreset(0);
  });

  /* ══════════════ 효과음 연결 ══════════════ */
  [modeSeg, baseSeg, b1Seg, b2Seg, exSeg, reset1Btn, polyModeSeg, opSeg, powSeg, reset2Btn].forEach(function (el) {
    if (el) el.addEventListener("click", function () { SFX.click(); });
  });
  polyPreset.addEventListener("change", function () { SFX.click(); });
  [mRange, nRange, aRanges[0], aRanges[1], aRanges[2], bRanges[0], bRanges[1], bRanges[2], dkRange, daRange, dbRange].forEach(function (el) {
    if (el) el.addEventListener("change", function () { SFX.tick(); });
  });

  /* ══════════════ 시작 ══════════════ */
  applyMask();
  renderLawPresets();
  updateLaw();
  updatePolyModeUI();
  renderPolyPresets();
  applyAddSubPreset(0);

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__exponentLab = {
    law: function (mode, base, m, n) {
      L.mode = mode; if (base) L.base = base; L.m = m; L.n = n;
      renderLawPresets(); updateLaw();
      return { st2: lawSt2.textContent, st3: lawSt3.textContent, formula: lawFormula.textContent };
    },
    product: function (b1, b2, n) {
      L.mode = "product"; L.b1 = b1; L.b2 = b2; L.n = n;
      renderLawPresets(); updateLaw();
      return { st4: lawSt4.textContent, formula: lawFormula.textContent };
    },
    polyAddSub: function (op, A, B) {
      P.mode = "addsub"; P.op = op; P.A = A.slice(); P.B = B.slice();
      updatePolyModeUI(); syncAddSubInputs(); renderAddSub();
      return { result: polySt4.textContent, formula: polyFormula.textContent };
    },
    polyDist: function (D) {
      P.mode = "dist"; P.D = Object.assign({}, P.D, D);
      updatePolyModeUI(); syncDistInputs(); renderDist();
      return { result: polySt4.textContent, formula: polyFormula.textContent };
    }
  };
})();
