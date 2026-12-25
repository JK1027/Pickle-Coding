/* 이차방정식 판별식 · 근의 공식 실험기 — 중3 도구 */
(function () {
  "use strict";

  /* ── 효과음(Web Audio API, 외부 파일 없음) · localStorage 공용 음소거 ── */
  var SFX_KEY = "pickle-tools-sfx";
  var sfxCtx = null;
  function sfxEnabled() {
    try { var v = localStorage.getItem(SFX_KEY); return !(v === "0" || v === "off" || v === "false"); }
    catch (e) { return true; }
  }
  function sfxSave(on) { try { localStorage.setItem(SFX_KEY, on ? "1" : "0"); } catch (e) {} }
  function sfxPlay(name) {
    if (!sfxEnabled()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === "suspended" && sfxCtx.resume) sfxCtx.resume();
      var t0 = sfxCtx.currentTime;
      var seq = {
        click: [[520, 0, 0.05, 0.05]],
        correct: [[660, 0, 0.09, 0.07], [880, 0.09, 0.14, 0.07]],
        wrong: [[240, 0, 0.12, 0.06], [180, 0.12, 0.16, 0.06]],
        reveal: [[480, 0, 0.08, 0.05], [640, 0.08, 0.12, 0.05]],
        chime: [[523.25, 0, 0.14, 0.06], [659.25, 0.11, 0.14, 0.06], [783.99, 0.22, 0.24, 0.06]],
        pop: [[700, 0, 0.06, 0.05]]
      }[name] || [[520, 0, 0.05, 0.05]];
      seq.forEach(function (n) {
        var o = sfxCtx.createOscillator(), g = sfxCtx.createGain();
        o.type = name === "wrong" ? "triangle" : "sine";
        o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t0 + n[1]);
        g.gain.exponentialRampToValueAtTime(n[3], t0 + n[1] + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
        o.connect(g); g.connect(sfxCtx.destination);
        o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.02);
      });
    } catch (e) {}
  }
  function sfxInit() {
    var b = document.getElementById("sfxBtn");
    if (!b) return;
    function paint() {
      var on = sfxEnabled();
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "🔊 효과음 켜짐" : "🔇 효과음 꺼짐";
      b.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    }
    b.addEventListener("click", function () {
      var next = !sfxEnabled();
      sfxSave(next);
      paint();
      if (next) sfxPlay("click");
    });
    paint();
  }
  var srTimer = null;
  function announce(text) {
    var el = document.getElementById("srLive");
    if (!el) return;
    clearTimeout(srTimer);
    srTimer = setTimeout(function () { el.textContent = text; }, 650);
  }

  /* ════════════════════════════════════════════════════════
     정확한 유리수(Fraction) 연산 — 유도 과정·근의 값을 분수로 표시
     ════════════════════════════════════════════════════════ */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function F(n, d) { if (d === undefined) d = 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fAdd(x, y) { return F(x.n * y.d + y.n * x.d, x.d * y.d); }
  function fSub(x, y) { return F(x.n * y.d - y.n * x.d, x.d * y.d); }
  function fMul(x, y) { return F(x.n * y.n, x.d * y.d); }
  function fDiv(x, y) { return F(x.n * y.d, x.d * y.n); }
  function fNeg(x) { return { n: -x.n, d: x.d }; }
  function fAbs(x) { return { n: Math.abs(x.n), d: x.d }; }
  function fSign(x) { return x.n < 0 ? -1 : (x.n > 0 ? 1 : 0); }
  function fNum(x) { return x.n / x.d; }
  function fIntStr(n) { return (n < 0 ? "−" : "") + Math.abs(n); }
  function fStr(x) {
    if (x.n === 0) return "0";
    return (x.n < 0 ? "−" : "") + Math.abs(x.n) + (x.d !== 1 ? "/" + x.d : "");
  }
  /* 분모가 2·5만의 곱이면 소수로, 아니면 분수로 (예: 17/4 → 4.25, 25/12 → 25/12) */
  function niceF(fr) {
    if (fr.n === 0) return "0";
    if (fr.d === 1) return fIntStr(fr.n);
    var d = fr.d, c2 = 0, c5 = 0;
    while (d % 2 === 0) { d /= 2; c2++; }
    while (d % 5 === 0) { d /= 5; c5++; }
    if (d !== 1) return fStr(fr);
    var k = Math.max(c2, c5), p10 = Math.pow(10, k);
    var val = Math.abs(fr.n) * (p10 / fr.d);
    var s = String(val);
    while (s.length <= k) s = "0" + s;
    var ip = s.slice(0, s.length - k) || "0";
    var fp = s.slice(s.length - k).replace(/0+$/, "");
    return (fr.n < 0 ? "−" : "") + ip + (fp ? "." + fp : "");
  }
  function fmtNum(x, maxD) {
    if (!isFinite(x)) return "—";
    if (Math.abs(x) < 1e-9) x = 0;
    var p = Math.pow(10, maxD || 2);
    var r = Math.round(x * p) / p;
    if (Object.is(r, -0)) r = 0;
    var s = String(r);
    if (s.indexOf("e") >= 0) s = r.toFixed(maxD || 2);
    return s.replace("-", "−");
  }

  /* ── 다항식 표기 ─────────────────────────────────────── */
  function polyStr(terms) {
    var s = "";
    terms.forEach(function (t) {
      var f = t[0], v = t[1];
      if (f.n === 0) return;
      var sign = f.n < 0 ? "−" : "+";
      var a = fAbs(f), mag;
      if (a.d === 1) mag = (a.n === 1 && v ? "" : String(a.n)) + v;
      else mag = "(" + fStr(a) + ")" + v;
      if (!s) s = (sign === "−" ? "−" : "") + mag;
      else s += " " + sign + " " + mag;
    });
    return s || "0";
  }
  function termAfter(f, v) {
    if (f.n === 0) return "";
    return (f.n > 0 ? " + " : " − ") + polyStr([[fAbs(f), v]]);
  }
  function kTerm(k) {
    if (k.n === 0) return "";
    return (k.n > 0 ? " + " : " − ") + fStr(fAbs(k));
  }
  function polyDec(a, b, c) {
    var s = "";
    function add(sign, mag) { if (!s) s = (sign === "−" ? "−" : "") + mag; else s += " " + sign + " " + mag; }
    if (Math.abs(a) > 1e-9) add(a < 0 ? "−" : "+", (Math.abs(Math.abs(a) - 1) < 1e-9 ? "" : fmtNum(Math.abs(a), 3)) + "x²");
    if (Math.abs(b) > 1e-9) add(b < 0 ? "−" : "+", (Math.abs(Math.abs(b) - 1) < 1e-9 ? "" : fmtNum(Math.abs(b), 3)) + "x");
    if (Math.abs(c) > 1e-9) add(c < 0 ? "−" : "+", fmtNum(Math.abs(c), 3));
    return s || "0";
  }

  /* ── 제곱근 정리: √m = k√(m') (m' 제곱인수 없음) ─────── */
  function sqrtInt(m) {
    if (m <= 0) return { k: 0, m: 1 };
    var k = 1, rest = m;
    for (var p = 2; p * p <= rest; p++) {
      while (rest % (p * p) === 0) { rest /= p * p; k *= p; }
    }
    return { k: k, m: rest };
  }
  function surdFracStr(kv, mv, den) {
    if (kv === 0) return "0";
    var g = gcd(kv, den); kv /= g; den /= g;
    if (mv === 1) return fStr(F(kv, den));
    var coef = (kv === 1 ? "" : String(kv)) + "√" + mv;
    return den === 1 ? coef : coef + "/" + den;
  }
  /* (p + s·k√m) / q 꼴 (q > 0, 정수) */
  function rootStr3(p, s, k, mv, q) {
    if (mv === 1) return fStr(F(p + s * k, q));
    var g = gcd(gcd(Math.abs(p), k), q);
    var pp = p / g, kk = k / g, qq = q / g;
    var surd = (kk === 1 ? "" : String(kk)) + "√" + mv;
    if (pp === 0) return (s < 0 ? "−" : "") + surd + (qq === 1 ? "" : "/" + qq);
    var pstr = fIntStr(pp) + (s > 0 ? " + " : " − ") + surd;
    return qq === 1 ? pstr : "(" + pstr + ")/" + qq;
  }

  /* ── ax² + bx + c = 0 (a ≠ 0) 정확한 풀이 ───────────── */
  function solveEq(aF, bF, cF) {
    var D = fSub(fMul(bF, bF), fMul(F(4), fMul(aF, cF)));
    var sign = fSign(D);
    var twoA = fMul(F(2), aF), negB = fNeg(bF);
    var out = { D: D, sign: sign, twoA: twoA, negB: negB, roots: [], sqrt: { k: 0, m: 1, d: 1, str: "—" } };
    if (sign < 0) return out;

    /* D = n/d (기약) → √D = √(n·d)/d = k√m / d */
    var sq = sqrtInt(D.n * D.d);
    var kv = sq.k, mv = sq.m, dd = D.d;
    out.sqrt = { k: kv, m: mv, d: dd, str: surdFracStr(kv, mv, dd) };

    if (sign === 0) {
      var r0 = fDiv(negB, twoA);
      out.roots.push({ str: fStr(r0), nice: niceF(r0), num: fNum(r0), irr: false });
      return out;
    }
    /* x = (negB ± √D) / twoA
       = [negB.n·twoA.d·d ± twoA.d·kv·negB.d·√mv] / [twoA.n·negB.d·d] */
    var an = twoA.n, ad = twoA.d, bn = negB.n, bd = negB.d;
    var p = bn * ad * dd;
    var k = ad * kv * bd;
    var q = an * bd * dd;
    if (q < 0) { p = -p; q = -q; }
    var nums = [(p - k * Math.sqrt(mv)) / q, (p + k * Math.sqrt(mv)) / q];
    var rMinus, rPlus;
    if (mv === 1) {
      var fm = F(p - k, q), fp = F(p + k, q);
      rMinus = { str: fStr(fm), nice: niceF(fm), num: fNum(fm), irr: false };
      rPlus = { str: fStr(fp), nice: niceF(fp), num: fNum(fp), irr: false };
    } else {
      rMinus = { str: rootStr3(p, -1, k, mv, q), nice: null, num: nums[0], irr: true };
      rPlus = { str: rootStr3(p, 1, k, mv, q), nice: null, num: nums[1], irr: true };
      rMinus.nice = rMinus.str; rPlus.nice = rPlus.str;
    }
    out.roots = (rMinus.num <= rPlus.num) ? [rMinus, rPlus] : [rPlus, rMinus];
    return out;
  }
  function approxNote(roots) {
    var irr = roots.some(function (r) { return r.irr; });
    if (!irr) return "";
    return " (근사값 x ≈ " + roots.map(function (r) { return fmtNum(r.num, 2); }).join(", ") + ")";
  }

  /* ════════════════════════════════════════════════════════
     DOM
     ════════════════════════════════════════════════════════ */
  var $ = function (id) { return document.getElementById(id); };

  var maskBtn = $("maskBtn");
  var masked = false;

  /* ── 실험실 1 엘리먼트 ── */
  var q1Preset = $("q1Preset"), q1aRange = $("q1aRange"), q1bRange = $("q1bRange"), q1cRange = $("q1cRange");
  var q1aOut = $("q1aOut"), q1bOut = $("q1bOut"), q1cOut = $("q1cOut");
  var q1Pill = $("q1Pill"), q1Result = $("q1Result");
  var dstep4 = $("dstep4"), dstep5 = $("dstep5");
  var d1f = $("d1f"), d1s = $("d1s"), d2f = $("d2f"), d2s = $("d2s"), d3f = $("d3f"), d3s = $("d3s");
  var d4f = $("d4f"), d4s = $("d4s"), d5f = $("d5f"), d5s = $("d5s");
  var sqCanvas = $("sqCanvas"), sqCtx = sqCanvas.getContext("2d"), sqNote = $("sqNote");
  var stQ1D = $("stQ1D"), stQ1CountBox = $("stQ1CountBox"), stQ1Count = $("stQ1Count"), stQ1Roots = $("stQ1Roots");

  /* ── 실험실 2 엘리먼트 ── */
  var q2Preset = $("q2Preset"), q2aRange = $("q2aRange"), q2bRange = $("q2bRange"), q2cRange = $("q2cRange");
  var q2aOut = $("q2aOut"), q2bOut = $("q2bOut"), q2cOut = $("q2cOut");
  var cPlay = $("cPlay"), cSnap = $("cSnap");
  var q2Pill = $("q2Pill"), q2Note = $("q2Note"), q2Formula = $("q2Formula");
  var graphCanvas = $("graphCanvas"), gCtx = graphCanvas.getContext("2d");
  var stQ2D = $("stQ2D"), stQ2Sign = $("stQ2Sign"), stQ2CountBox = $("stQ2CountBox"), stQ2Count = $("stQ2Count"), stQ2Roots = $("stQ2Roots");

  /* ════════════════════════════════════════════════════════
     실험실 1 — 완전제곱식 변형 & 근의 공식 유도기
     ════════════════════════════════════════════════════════ */
  var A1HALF = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]; /* 2a (0 제외) */
  var Q1_PRESETS = [
    { A: 2, B: -10, C: 24 },  /* x² − 5x + 6 = 0 */
    { A: 2, B: -8, C: 16 },   /* x² − 4x + 4 = 0 */
    { A: 2, B: 4, C: 12 },    /* x² + 2x + 3 = 0 */
    { A: 4, B: -6, C: -8 },   /* 2x² − 3x − 2 = 0 */
    { A: 2, B: -12, C: 28 }   /* x² − 6x + 7 = 0 */
  ];
  var q1 = { a: F(1), b: F(-5), c: F(6) };

  var sqW = 0, sqDpr = 1;

  function q1SetPreset(i) {
    var p = Q1_PRESETS[i];
    if (!p) return;
    q1.a = F(p.A, 2); q1.b = F(p.B, 2); q1.c = F(p.C, 4);
    q1aRange.value = String(A1HALF.indexOf(p.A));
    q1bRange.value = String(p.B / 2);
    q1cRange.value = String(p.C / 4);
    q1Update();
  }

  function q1Update() {
    var a = q1.a, b = q1.b, c = q1.c;
    q1aOut.textContent = niceF(a);
    q1bOut.textContent = niceF(b);
    q1cOut.textContent = niceF(c);

    var bOverA = fDiv(b, a);
    var negCOverA = fNeg(fDiv(c, a));
    var k = fDiv(b, fMul(F(2), a));
    var k2 = fMul(k, k);
    var sol = solveEq(a, b, c);
    var D = sol.D, ds = sol.sign;
    var rhs = fDiv(D, fMul(F(4), fMul(a, a)));
    var eq = polyStr([[a, "x²"], [b, "x"], [c, ""]]) + " = 0";
    q1Pill.textContent = eq;

    /* ① 양변을 a로 나누고 상수항 이항 */
    d1f.textContent = "x²" + termAfter(bOverA, "x") + " = " + fStr(negCOverA);
    d1s.textContent = "a = " + niceF(a) + " (≠ 0)이므로 양변을 a로 나눈 뒤 상수항을 오른쪽으로 옮기면 x² + (b/a)x = −c/a 가 됩니다.";

    /* ② x 계수 절반의 제곱을 양변에 더하기 */
    d2f.textContent = "x²" + termAfter(bOverA, "x") + " + " + fStr(k2) + " = " + fStr(negCOverA) + " + " + fStr(k2);
    if (b.n === 0) {
      d2s.textContent = "x의 계수 b/a = 0이면 더할 것 없이 좌변 x²이 이미 완전제곱식이에요.";
    } else {
      d2s.textContent = "x의 계수 " + fStr(bOverA) + "의 절반은 " + fStr(k) + ", 그 제곱은 (" + fStr(k) + ")² = " + fStr(k2) + "이에요. 양변에 " + fStr(k2) + "을 더합니다.";
    }

    /* ③ 완전제곱식 */
    var lhs3 = (k.n === 0) ? "x²" : "(x" + kTerm(k) + ")²";
    d3f.textContent = lhs3 + " = " + (masked ? "D / (4a²)" : fStr(rhs));
    if (masked) {
      d3s.textContent = "우변 −c/a + (b/2a)² = (b² − 4ac)/(4a²)의 분자 b² − 4ac가 바로 판별식 D예요. D의 값은 가려져 있습니다.";
    } else {
      d3s.textContent = "우변을 통분하면 −c/a + (b/2a)² = (b² − 4ac)/(4a²) = " + fStr(rhs) + ". 분자 b² − 4ac = " + fStr(D) + "가 판별식 D예요. (분모 4a² > 0)";
    }

    /* ④ 제곱근 */
    dstep4.classList.remove("warn");
    dstep5.classList.remove("warn");
    if (masked) {
      d4f.textContent = "x" + kTerm(k) + " = ± √(D / (4a²))";
      d4s.textContent = "D = b² − 4ac ≥ 0일 때만 제곱근을 실수로 씌울 수 있어요. √(D/(4a²)) = √D/(2a) 꼴이 됩니다. D의 값은 가려져 있어요.";
    } else if (ds < 0) {
      d4f.textContent = lhs3 + " = " + fStr(rhs) + " < 0";
      d4s.textContent = "분모 4a²은 양수이고 분자 D = " + fStr(D) + " < 0이므로 우변이 음수예요. 실수의 제곱은 음수가 될 수 없어 제곱근을 씌울 수 없습니다.";
      dstep4.classList.add("warn");
      dstep5.classList.add("warn");
    } else if (ds === 0) {
      d4f.textContent = "x" + kTerm(k) + " = ± √0 = 0";
      d4s.textContent = "D = 0이면 우변이 0이라 제곱근도 0 하나뿐이에요. 서로 같은 두 근(중근)이 됩니다.";
    } else {
      var Aabs = Math.abs(2 * a.n / a.d); /* |2a| 정수 */
      var surd4 = surdFracStr(sol.sqrt.k, sol.sqrt.m, sol.sqrt.d * Aabs);
      d4f.textContent = "x" + kTerm(k) + " = ± √(" + fStr(rhs) + ") = ± " + surd4;
      d4s.textContent = "D = " + fStr(D) + " > 0이므로 제곱근을 씌울 수 있어요. √(D/(4a²)) = √D/(2|a|) = " + surd4 + ". ± 기호가 양쪽 부호를 모두 담아 a의 부호와 상관없이 같은 두 근을 가리켜요.";
    }

    /* ⑤ 근의 공식 */
    if (masked) {
      d5f.textContent = "x = (−b ± √(b² − 4ac)) / (2a) = ?";
      d5s.textContent = "b, a, D의 값을 대입해 직접 계산해 보세요. 가리기를 끄면 근이 표시됩니다.";
    } else if (ds < 0) {
      d5f.textContent = "x = (−b ± √(b² − 4ac)) / (2a) → √(음수)라 실수 근이 없어요";
      d5s.textContent = "판별식 D = " + fStr(D) + " < 0이므로 이 이차방정식은 실수 범위에서 근을 갖지 않습니다.";
    } else if (ds === 0) {
      d5f.textContent = "x = −b/(2a) = " + sol.roots[0].str + "  (중근)";
      d5s.textContent = "D = 0이면 ± √D = 0이므로 근은 x = −b/(2a) 하나(중근)예요.";
    } else {
      var r0 = sol.roots[0], r1 = sol.roots[1];
      var rootTxt = "x = " + r0.str + " 또는 x = " + r1.str;
      d5f.textContent = "x = (" + fStr(sol.negB) + " ± " + sol.sqrt.str + ") / " + fStr(sol.twoA) + " → " + rootTxt;
      d5s.textContent = "분모 2a를 통분해 정리하면 근의 공식 x = (−b ± √(b² − 4ac)) / (2a) 완성!" + (r0.irr ? " 근사값은 x ≈ " + fmtNum(r0.num, 2) + ", " + fmtNum(r1.num, 2) + "이에요." : "");
    }

    /* 결론 상자 */
    if (masked) {
      q1Result.textContent = "🙈 가린 상태 — 식과 유도 단계만 보여요. 판별식과 근의 값은 가려져 있습니다.";
    } else if (ds < 0) {
      q1Result.textContent = "결론: 판별식 D = " + fStr(D) + " < 0 → 실수 범위에서 근이 없습니다.";
    } else if (ds === 0) {
      q1Result.textContent = "결론: (x" + kTerm(k) + ")² = 0 → 중근 x = " + sol.roots[0].str + approxNote(sol.roots);
    } else {
      q1Result.textContent = "결론: x = " + sol.roots[0].str + ", x = " + sol.roots[1].str + approxNote(sol.roots);
    }

    /* 판독값 */
    if (masked) {
      stQ1D.textContent = "?";
      stQ1Count.textContent = "?";
      stQ1Roots.textContent = "?";
      stQ1CountBox.className = "stat";
    } else {
      stQ1D.textContent = fStr(D);
      if (ds > 0) {
        stQ1Count.textContent = "D > 0 · 서로 다른 두 근 (2개)";
        stQ1CountBox.className = "stat good";
        stQ1Roots.textContent = "x = " + sol.roots[0].str + ", x = " + sol.roots[1].str;
      } else if (ds === 0) {
        stQ1Count.textContent = "D = 0 · 중근 (1개)";
        stQ1CountBox.className = "stat warn";
        stQ1Roots.textContent = "x = " + sol.roots[0].str + " (중근)";
      } else {
        stQ1Count.textContent = "D < 0 · 근이 없음 (0개)";
        stQ1CountBox.className = "stat violet";
        stQ1Roots.textContent = "없음";
      }
    }

    /* 정사각형 채우기 그림 + 설명 */
    drawSquare(k, k2, bOverA);
    if (k.n === 0) {
      sqNote.textContent = "b = 0이면 x의 계수가 0이라 x²은 이미 완전제곱식이에요. 채울 정사각형 조각이 없습니다.";
    } else if (k.n > 0) {
      sqNote.textContent = "한 변이 x" + kTerm(k) + "인 정사각형의 넓이는 (x" + kTerm(k) + ")² = x²" + termAfter(bOverA, "x") + " + " + fStr(k2) + ". 빈 모퉁이에 한 변이 " + fStr(fAbs(k)) + "인 작은 정사각형(넓이 " + fStr(k2) + ")을 채우면 완전제곱식이 완성돼요.";
    } else {
      sqNote.textContent = "b/2a = " + fStr(k) + "로 음수예요. (x" + kTerm(k) + ")² = x²" + termAfter(bOverA, "x") + " + " + fStr(k2) + "에서 x²에서 직사각형 2개(빨간 빗금 −x·" + fStr(fAbs(k)) + ")를 빼고, 두 번 빠진 모서리 " + fStr(k2) + "(노란색)을 한 번 더하면 한 변이 x" + kTerm(k) + "인 정사각형이 남아요.";
    }
    if (!masked) announce("판별식 " + fStr(D) + "일 때 " + (ds > 0 ? "서로 다른 두 근 " + sol.roots[0].str + "과 " + sol.roots[1].str : (ds === 0 ? "중근 " + sol.roots[0].str : "실수 근이 없습니다")) + "입니다.");
  }

  /* ── 정사각형 채우기 그림 (부호에 따라 더하기/빼기 모델을 구분) ── */
  function drawSquare(k, k2, bOverA) {
    if (!sqW) return;
    var W = sqW, ctx = sqCtx;
    ctx.setTransform(sqDpr, 0, 0, sqDpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, W, W);

    var padL = 30, padT = 28, padR = 10, padB = 10;
    var side = Math.min(W - padL - padR, W - padT - padB);
    var ox = padL + Math.max(0, (W - padL - padR - side) / 2);
    var oy = padT + Math.max(0, (W - padT - padB - side) / 2);
    var kZero = k.n === 0;
    var kNeg = k.n < 0;
    var big = kZero ? side : Math.round(side * 0.64);
    var sm = side - big;

    function box(x, y, w, h, fill, stroke, lw) {
      ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.6; ctx.strokeRect(x, y, w, h);
    }
    function hatch(x, y, w, h, color) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.strokeStyle = color; ctx.lineWidth = 1.1;
      for (var d = -h; d < w + h; d += 8) {
        ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke();
      }
      ctx.restore();
    }
    function label(text, x, y, color, font) {
      ctx.font = font || '800 14px "Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = color; ctx.fillText(text, x, y);
    }

    if (kZero) {
      box(ox, oy, side, side, "rgba(14,159,142,.14)", "#0b8a7a", 2);
      label("x²", ox + side / 2, oy + side / 2, "#0b5f55", '800 18px "Noto Sans KR",system-ui,sans-serif');
    } else {
      var kAbsStr = fStr(fAbs(k));
      if (!kNeg) {
        /* k > 0 : (x + k)² = x² + 2kx + k² — 직사각형 2개를 더하고 모퉁이를 채움 */
        box(ox, oy, big, big, "rgba(14,159,142,.14)", "#0b8a7a", 1.6);
        box(ox + big, oy, sm, big, "rgba(47,127,224,.12)", "#5b93e6", 1.6);
        box(ox, oy + big, big, sm, "rgba(47,127,224,.12)", "#5b93e6", 1.6);
        box(ox + big, oy + big, sm, sm, "rgba(245,159,0,.26)", "#e8890c", 2);

        var rectLabel = "x·" + kAbsStr;
        label("x²", ox + big / 2, oy + big / 2, "#0b5f55", '800 17px "Noto Sans KR",system-ui,sans-serif');
        ctx.font = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
        if (ctx.measureText(rectLabel).width <= sm - 8) {
          label(rectLabel, ox + big + sm / 2, oy + big / 2, "#245c9c", '800 11.5px "Noto Sans KR",system-ui,sans-serif');
          label(rectLabel, ox + big / 2, oy + big + sm / 2, "#245c9c", '800 11.5px "Noto Sans KR",system-ui,sans-serif');
        } else {
          label("x·", ox + big + sm / 2, oy + big / 2 - 8, "#245c9c", '800 11.5px "Noto Sans KR",system-ui,sans-serif');
          label(kAbsStr, ox + big + sm / 2, oy + big / 2 + 8, "#245c9c", '800 11.5px "Noto Sans KR",system-ui,sans-serif');
          label("x·" + kAbsStr, ox + big / 2, oy + big + sm / 2, "#245c9c", '800 11.5px "Noto Sans KR",system-ui,sans-serif');
        }
        label("(b/2a)²", ox + big + sm / 2, oy + big + sm / 2 - (sm > 54 ? 9 : 7), "#8a4a08", '800 11px "Noto Sans KR",system-ui,sans-serif');
        label("= " + fStr(k2), ox + big + sm / 2, oy + big + sm / 2 + (sm > 54 ? 9 : 7), "#8a4a08", '800 11px "Noto Sans KR",system-ui,sans-serif');

        ctx.strokeStyle = "#8aa0b4"; ctx.lineWidth = 1.2;
        var dy = oy - 8;
        ctx.beginPath(); ctx.moveTo(ox, dy); ctx.lineTo(ox + big, dy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox + big, dy); ctx.lineTo(ox + side, dy); ctx.stroke();
        [ox, ox + big, ox + side].forEach(function (xx) {
          ctx.beginPath(); ctx.moveTo(xx, dy - 4); ctx.lineTo(xx, dy + 4); ctx.stroke();
        });
        label("x", ox + big / 2, oy - 18, "#33495e", '800 12.5px "Noto Sans KR",system-ui,sans-serif');
        label(kAbsStr, ox + big + sm / 2, oy - 18, "#33495e", '800 12.5px "Noto Sans KR",system-ui,sans-serif');
      } else {
        /* k < 0 : (x − |k|)² = x² − 2|k|x + k² — 직사각형 2개를 빼고(빨간 빗금) 겹쳐 빠진 모서리를 한 번 더함 */
        box(ox, oy, side, side, "rgba(14,159,142,.14)", "#0b8a7a", 1.6);
        /* 오른쪽 세로 직사각형 x·|k| */
        box(ox + big, oy, sm, side, "rgba(255,240,236,.92)", "#e08a7a", 1.6);
        hatch(ox + big, oy, sm, side, "#f2b3a4");
        /* 아래 가로 직사각형 x·|k| (모서리에서 두 번 겹침) */
        box(ox, oy + big, side, sm, "rgba(255,240,236,.92)", "#e08a7a", 1.6);
        hatch(ox, oy + big, side, sm, "#f2b3a4");
        /* 겹쳐 빠진 모서리 +k² */
        box(ox + big, oy + big, sm, sm, "rgba(245,159,0,.30)", "#e8890c", 2);
        /* 남는 정사각형 (x − |k|)² \u2014 x²\uc758 \uc67c\uc6d0\uacfc \uac19\uc740 \ud06c\uae30 */
        ctx.save();
        ctx.strokeStyle = "#6a4bd8"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
        ctx.strokeRect(ox, oy, big, big);
        ctx.restore();
        label("x²", ox + big / 2, oy + big / 2 - (big > 110 ? 10 : 0), "#0b5f55", '800 17px "Noto Sans KR",system-ui,sans-serif');
        if (big > 88) label("남는 넓이 = (x" + (kNeg ? " − " : " + ") + kAbsStr + ")²", ox + big / 2, oy + big / 2 + 15, "#4a31c0", '800 10.5px "Noto Sans KR",system-ui,sans-serif');

        if (sm >= 26) {
          label("−x·" + kAbsStr, ox + big + sm / 2, oy + (side - sm) / 2, "#b23c2a", '800 10.5px "Noto Sans KR",system-ui,sans-serif');
          label("−x·" + kAbsStr, ox + big / 2, oy + big + sm / 2, "#b23c2a", '800 10.5px "Noto Sans KR",system-ui,sans-serif');
        }
        label("+k²", ox + big + sm / 2, oy + big + sm / 2 - (sm > 54 ? 9 : 7), "#8a4a08", '800 11px "Noto Sans KR",system-ui,sans-serif');
        label("= " + fStr(k2), ox + big + sm / 2, oy + big + sm / 2 + (sm > 54 ? 9 : 7), "#8a4a08", '800 11px "Noto Sans KR",system-ui,sans-serif');

        ctx.strokeStyle = "#8aa0b4"; ctx.lineWidth = 1.2;
        var dy2 = oy - 8;
        ctx.beginPath(); ctx.moveTo(ox, dy2); ctx.lineTo(ox + big, dy2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox + big, dy2); ctx.lineTo(ox + side, dy2); ctx.stroke();
        [ox, ox + big, ox + side].forEach(function (xx) {
          ctx.beginPath(); ctx.moveTo(xx, dy2 - 4); ctx.lineTo(xx, dy2 + 4); ctx.stroke();
        });
        label("x − " + kAbsStr, ox + big / 2, oy - 18, "#33495e", '800 12.5px "Noto Sans KR",system-ui,sans-serif');
        label(kAbsStr, ox + big + sm / 2, oy - 18, "#33495e", '800 12.5px "Noto Sans KR",system-ui,sans-serif');
      }
    }
    /* 테두리 강조 */
    ctx.strokeStyle = "#33495e"; ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, side, side);
    /* 왼쪽 세로 치수 라벨 (회전) */
    ctx.save();
    ctx.translate(13, oy + side / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '800 12.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#33495e";
    ctx.fillText(kZero ? "x" : (kNeg ? "x − " + fStr(fAbs(k)) : "x" + kTerm(k)), 0, 0);
    ctx.restore();

    var sqLabel = kZero
      ? "한 변이 x인 정사각형으로 이루어진 완전제곱식 x² 그림"
      : (kNeg
        ? "한 변이 x인 정사각형에서 가로·세로 |b/2a|만큼의 직사각형 2개를 빼고 모서리 (b/2a)²을 한 번 더해 한 변이 x + b/2a인 정사각형을 남기는 그림"
        : "한 변이 x + b/2a인 정사각형을 x², 직사각형 2개, 작은 정사각형 (b/2a)²으로 나눈 정사각형 채우기 그림");
    if (window.ToolMask) ToolMask.aria(sqCanvas, sqLabel);
    else sqCanvas.setAttribute("aria-label", sqLabel);
  }

  function sqResize() {
    var box = sqCanvas.parentElement;
    var w = Math.min(300, box.clientWidth);
    if (!w) return;
    if (w === sqW) return;
    sqW = w;
    sqDpr = Math.min(window.devicePixelRatio || 1, 2);
    sqCanvas.width = Math.round(w * sqDpr);
    sqCanvas.height = Math.round(w * sqDpr);
    sqCanvas.style.height = w + "px";
    drawSquare(fDiv(q1.b, fMul(F(2), q1.a)), fMul(fDiv(q1.b, fMul(F(2), q1.a)), fDiv(q1.b, fMul(F(2), q1.a))), fDiv(q1.b, q1.a));
  }

  /* ════════════════════════════════════════════════════════
     실험실 2 — 판별식 & 그래프 x축 교점 실험기
     ════════════════════════════════════════════════════════ */
  var A2VALS = [-3, -2.5, -2, -1.5, -1, 1, 1.5, 2, 2.5, 3];
  var Q2_PRESETS = [
    { a: 1, b: -4, c: 3 },   /* x² − 4x + 3 = 0  D > 0 */
    { a: 1, b: -4, c: 4 },   /* x² − 4x + 4 = 0  D = 0 */
    { a: 1, b: -4, c: 6 },   /* x² − 4x + 6 = 0  D < 0 */
    { a: -1, b: 2, c: 3 },   /* −x² + 2x + 3 = 0 */
    { a: 2, b: 3, c: 1 }     /* 2x² + 3x + 1 = 0 */
  ];
  var q2 = { aF: F(1), bF: F(-4), cF: F(3) };
  var gW = 0, gH = 0, gDpr = 1;

  var anim = { on: false, raf: 0, a: 1, b: -4, c: 3, c0: 0, t0: 0, period: 7000 };

  function q2SetPreset(i) {
    var p = Q2_PRESETS[i];
    if (!p) return;
    if (anim.on) stopAnim(false);
    q2.aF = F(p.a, 1); q2.bF = F(p.b, 1); q2.cF = F(p.c, 1);
    q2aRange.value = String(A2VALS.indexOf(p.a));
    q2bRange.value = String(p.b);
    q2cRange.value = String(p.c);
    q2Update();
  }

  /* 현재 식의 해석 결과 (정확 분수 또는 애니메이션 중 실수) */
  function q2View() {
    if (anim.on) {
      var a = anim.a, b = anim.b, c = anim.c;
      var D = b * b - 4 * a * c;
      if (Math.abs(D) < 1e-9) D = 0;
      var sign = D > 0 ? 1 : (D < 0 ? -1 : 0);
      var roots = [];
      if (sign > 0) {
        var sd = Math.sqrt(D);
        var r1 = (-b - sd) / (2 * a), r2 = (-b + sd) / (2 * a);
        roots = [
          { num: Math.min(r1, r2), str: null, nice: null },
          { num: Math.max(r1, r2), str: null, nice: null }
        ];
      } else if (sign === 0) {
        roots = [{ num: -b / (2 * a), str: null, nice: null }];
      }
      return { anim: true, a: a, b: b, c: c, D: D, sign: sign, roots: roots, sol: null };
    }
    var sol = solveEq(q2.aF, q2.bF, q2.cF);
    return {
      anim: false,
      a: fNum(q2.aF), b: fNum(q2.bF), c: fNum(q2.cF),
      D: fNum(sol.D), sign: sol.sign, roots: sol.roots, sol: sol
    };
  }

  function q2Update() {
    var v = q2View();
    var a = v.a, b = v.b, c = v.c, D = v.D, sign = v.sign;

    q2aOut.textContent = niceF(q2.aF);
    q2bOut.textContent = niceF(q2.bF);
    q2cOut.textContent = anim.on ? fmtNum(c, 2) : niceF(q2.cF);

    var eqTxt = "y = " + polyDec(a, b, c);
    var Dtxt = anim.on ? fmtNum(D, 2) : niceF(v.sol.D);

    /* 공식 줄 */
    if (masked) {
      q2Formula.textContent = eqTxt + "   →   D = b² − 4ac = ?";
    } else {
      var bTxt = b < 0 ? "(" + fmtNum(b, 3) + ")" : fmtNum(b, 3);
      var aTxt = a < 0 ? "(" + fmtNum(a, 3) + ")" : fmtNum(a, 3);
      var cTxt = c < 0 ? "(" + fmtNum(c, 3) + ")" : fmtNum(c, 3);
      var ac4 = 4 * a * c;
      var ac4Txt = ac4 < 0 ? "(" + fmtNum(ac4, 3) + ")" : fmtNum(ac4, 3);
      q2Formula.textContent = eqTxt + "   →   D = " + bTxt + "² − 4·" + aTxt + "·" + cTxt + " = " + fmtNum(b * b, 3) + " − " + ac4Txt + " = " + Dtxt + (sign < 0 ? " < 0" : "");
    }

    /* 상태 알약 */
    if (masked) {
      q2Pill.textContent = "🙈 판별식 · 근 가림";
      q2Pill.className = "pill-note dmask";
    } else if (sign > 0) {
      q2Pill.textContent = "D > 0 · 서로 다른 두 근";
      q2Pill.className = "pill-note dpos";
    } else if (sign === 0) {
      q2Pill.textContent = "D = 0 · 중근 (x축에 접함)";
      q2Pill.className = "pill-note dzero";
    } else {
      q2Pill.textContent = "D < 0 · 실근 없음 (x축과 만나지 않음)";
      q2Pill.className = "pill-note dneg";
    }

    /* 판독값 */
    var rootText;
    if (anim.on) {
      rootText = v.roots.map(function (r) { return "x ≈ " + fmtNum(r.num, 2); }).join(", ");
    } else {
      rootText = v.roots.map(function (r) { return "x = " + r.nice; }).join(", ");
    }
    if (masked) {
      stQ2D.textContent = "?";
      stQ2Sign.textContent = "?";
      stQ2Count.textContent = "?";
      stQ2Roots.textContent = "?";
      stQ2CountBox.className = "stat";
    } else {
      stQ2D.textContent = Dtxt;
      stQ2Sign.textContent = sign > 0 ? "D > 0" : (sign < 0 ? "D < 0" : "D = 0");
      if (sign > 0) {
        stQ2Count.textContent = "서로 다른 두 근 (2개)";
        stQ2CountBox.className = "stat good";
        stQ2Roots.textContent = rootText;
      } else if (sign === 0) {
        stQ2Count.textContent = "중근 (1개)";
        stQ2CountBox.className = "stat warn";
        stQ2Roots.textContent = rootText + " (중근)";
      } else {
        stQ2Count.textContent = "실근 없음 (0개)";
        stQ2CountBox.className = "stat violet";
        stQ2Roots.textContent = "없음";
      }
    }

    /* 풀이 문장 */
    var vp = -b / (2 * a), vq = c - b * b / (4 * a);
    if (masked) {
      q2Note.textContent = "가린 상태 — 포물선과 x축의 교점 개수를 직접 말해 보세요. 식과 포물선은 그대로 보입니다.";
    } else if (sign > 0) {
      var rn = v.roots.map(function (r) { return r.nice || fmtNum(r.num, 2); });
      q2Note.textContent = "포물선이 x축과 두 점 (" + rn[0] + ", 0), (" + rn[1] + ", 0)에서 만나요. 꼭짓점은 (" + fmtNum(vp, 2) + ", " + fmtNum(vq, 2) + "), 대칭축은 x = " + fmtNum(vp, 2) + "이에요.";
    } else if (sign === 0) {
      q2Note.textContent = "포물선이 x축에 한 점 (" + fmtNum(vp, 2) + ", 0)에서 접해요 — 꼭짓점이 바로 x축 위에 있어요! (중근)";
    } else {
      q2Note.textContent = "포물선이 x축과 만나지 않아요. 꼭짓점 (" + fmtNum(vp, 2) + ", " + fmtNum(vq, 2) + ")이 x축보다 " + fmtNum(Math.abs(vq), 2) + "만큼 " + (vq > 0 ? "위" : "아래") + "에 있고 " + (a > 0 ? "아래로 볼록" : "위로 볼록") + "해요.";
    }

    /* 캔버스 접근성 라벨 */
    var aria = "이차방정식 " + (polyDec(a, b, c)) + " = 0의 포물선 그래프";
    aria += sign > 0 ? ", x축과 두 점에서 만납니다" : (sign === 0 ? ", x축에 한 점에서 접합니다" : ", x축과 만나지 않습니다");
    if (window.ToolMask) ToolMask.aria(graphCanvas, aria);
    else graphCanvas.setAttribute("aria-label", masked ? "이차방정식 포물선 그래프 (가려짐)" : aria);

    drawGraph(v);
    if (!masked) announce("판별식 " + Dtxt + ", " + (sign > 0 ? "서로 다른 두 근 " + rootText : (sign === 0 ? "중근 " + rootText : "실근 없음")) + "입니다.");
  }

  /* ── 그래프 그리기 ─────────────────────────────────────── */
  function drawGraph(v) {
    if (!gW || !gH) return;
    var W = gW, H = gH, ctx = gCtx;
    ctx.setTransform(gDpr, 0, 0, gDpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    var yHalf = 14;
    var unit = H / (2 * yHalf);
    var xHalf = W / (2 * unit);
    function X(x) { return W / 2 + x * unit; }
    function Y(y) { return H / 2 - y * unit; }

    /* 격자 */
    var gx, gy;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0) continue;
      ctx.strokeStyle = (gx % 5 === 0) ? "#d9e7f1" : "#edf4f9";
      ctx.lineWidth = (gx % 5 === 0) ? 1.25 : 1;
      ctx.beginPath(); ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), H); ctx.stroke();
    }
    for (gy = -yHalf; gy <= yHalf; gy++) {
      if (gy === 0) continue;
      ctx.strokeStyle = (gy % 5 === 0) ? "#d9e7f1" : "#edf4f9";
      ctx.lineWidth = (gy % 5 === 0) ? 1.25 : 1;
      ctx.beginPath(); ctx.moveTo(0, Y(gy)); ctx.lineTo(W, Y(gy)); ctx.stroke();
    }

    /* x축 강조 띠 + 축 */
    ctx.fillStyle = "rgba(51,73,94,.06)";
    ctx.fillRect(0, Y(0) - 5, W, 10);
    ctx.strokeStyle = "#33495e"; ctx.lineWidth = 2.3;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W, Y(0)); ctx.lineTo(W - 10, Y(0) - 4.5); ctx.lineTo(W - 10, Y(0) + 4.5); ctx.closePath(); ctx.fillStyle = "#33495e"; ctx.fill();

    ctx.strokeStyle = "#8aa0b4"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(X(0), H); ctx.lineTo(X(0), 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0) - 4.5, 10); ctx.lineTo(X(0) + 4.5, 10); ctx.closePath(); ctx.fillStyle = "#8aa0b4"; ctx.fill();

    /* 눈금 숫자 */
    ctx.fillStyle = "#6b7c90";
    ctx.font = '600 10.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (gx = Math.ceil(-xHalf / 5) * 5; gx <= xHalf; gx += 5) {
      if (gx === 0) continue;
      var tx = X(gx);
      if (tx < 14 || tx > W - 14) continue;
      ctx.fillText(fIntStr(gx), tx, Y(0) + 6);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (gy = -10; gy <= 10; gy += 5) {
      if (gy === 0) continue;
      var ty = Y(gy);
      if (ty < 10 || ty > H - 10) continue;
      ctx.fillText(fIntStr(gy), Math.max(20, X(0) - 6), ty);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("x", W - 14, Y(0) + 6);
    ctx.fillText("y", X(0) + 7, 6);
    ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillText("O", X(0) - 5, Y(0) + 5);

    /* 포물선 */
    var a = v.a, b = v.b, c = v.c;
    var color = masked ? "#0b8a7a" : (v.sign > 0 ? "#0b8a7a" : (v.sign === 0 ? "#e8890c" : "#7a5cf0"));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var samples = Math.max(360, Math.floor(W * 1.2));
    var pen = false;
    for (var i = 0; i <= samples; i++) {
      var x = -xHalf + (2 * xHalf) * i / samples;
      var y = a * x * x + b * x + c;
      if (!isFinite(y) || Math.abs(y) > yHalf * 2.5) { pen = false; continue; }
      var sx = X(x), sy = Y(y);
      if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 3.8; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    /* ── 이하 주석: 가리기 상태에서는 그리지 않음 ── */
    if (masked) return;

    function label(text, x, y, col, align, font) {
      ctx.font = font || '800 11.5px "Noto Sans KR",system-ui,sans-serif';
      var w = ctx.measureText(text).width;
      var tx = x;
      if (align === "left") tx = Math.min(W - w - 5, Math.max(5, x));
      else if (align === "right") tx = Math.max(w + 5, Math.min(W - 5, x));
      else tx = Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, x));
      ctx.textAlign = align === "left" ? "left" : (align === "right" ? "right" : "center");
      ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(251,253,255,.96)";
      ctx.strokeText(text, tx, y);
      ctx.fillStyle = col; ctx.fillText(text, tx, y);
    }

    var vp = -b / (2 * a), vq = c - b * b / (4 * a);
    var vx = X(vp), vy = Y(vq);
    var y0 = Y(0);

    /* 대칭축 */
    if (vx >= 0 && vx <= W) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      ctx.strokeStyle = "rgba(122,92,240,.5)"; ctx.lineWidth = 1.8; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(vx, 0); ctx.lineTo(vx, H); ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);
      if (vx > W - 74) label("x = " + fmtNum(vp, 2), vx - 6, H - 14, "#5b3fd0", "right", '800 11px "Noto Sans KR",system-ui,sans-serif');
      else label("x = " + fmtNum(vp, 2), vx + 6, H - 14, "#5b3fd0", "left", '800 11px "Noto Sans KR",system-ui,sans-serif');
    }

    /* 꼭짓점 */
    if (vx >= 6 && vx <= W - 6 && vy >= 6 && vy <= H - 6) {
      ctx.beginPath(); ctx.arc(vx, vy, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#f59f00"; ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      if (v.sign < 0) {
        var vt = "(" + fmtNum(vp, 2) + ", " + fmtNum(vq, 2) + ")";
        if (vx > W - 105) label(vt, vx - 11, vy + (vq >= 0 ? -16 : 16), "#a4610a", "right");
        else label(vt, vx + 11, vy + (vq >= 0 ? -16 : 16), "#a4610a", "left");
      }
    }

    /* x축 교점 */
    if (v.sign === 0 && v.roots.length) {
      var rx = X(v.roots[0].num);
      if (rx >= 8 && rx <= W - 8) {
        ctx.beginPath(); ctx.arc(rx, y0, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#e8890c"; ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.8; ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, y0, 12, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(232,137,12,.55)"; ctx.lineWidth = 2; ctx.stroke();
      }
      var t0 = "x = " + (v.roots[0].nice || fmtNum(v.roots[0].num, 2)) + " (중근)";
      var ly0 = y0 - 24;
      if (ly0 < 16) ly0 = y0 + 24;
      label(t0, rx, ly0, "#8a4a08", "center");
    } else if (v.sign > 0 && v.roots.length === 2) {
      var rA = v.roots[0], rB = v.roots[1];
      var pxA = X(rA.num), pxB = X(rB.num);
      var inA = pxA >= 8 && pxA <= W - 8, inB = pxB >= 8 && pxB <= W - 8;
      var tA = "x = " + (rA.nice || ("≈ " + fmtNum(rA.num, 2)));
      var tB = "x = " + (rB.nice || ("≈ " + fmtNum(rB.num, 2)));
      ctx.font = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
      var close = inA && inB && Math.abs(pxB - pxA) < (ctx.measureText(tA).width + ctx.measureText(tB).width) / 2 + 10;
      [rA, rB].forEach(function (r, idx) {
        var px = X(r.num);
        if (px < 8 || px > W - 8) return;
        ctx.beginPath(); ctx.arc(px, y0, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#0e9f8e"; ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; ctx.stroke();
        var txt = (idx === 0) ? tA : tB;
        var ly = y0 + 22;
        if (close) ly = (idx === 0) ? (y0 - 22) : (y0 + 22);
        if (ly > H - 16) ly = y0 - 22;
        if (ly < 16) ly = y0 + 22;
        label(txt, px, ly, "#0b6b60", "center");
      });
    }
  }

  function gResize() {
    var box = graphCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(230, Math.min(cssW * 0.64, 440)));
    if (cssW === gW && cssH === gH) return;
    gW = cssW; gH = cssH;
    gDpr = Math.min(window.devicePixelRatio || 1, 2);
    graphCanvas.width = Math.round(gW * gDpr);
    graphCanvas.height = Math.round(gH * gDpr);
    graphCanvas.style.height = gH + "px";
    gCtx.setTransform(gDpr, 0, 0, gDpr, 0, 0);
    drawGraph(q2View());
  }

  /* ── c 자동 애니메이션 ─────────────────────────────────── */
  function nowMs() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }
  function startAnim() {
    anim.on = true;
    anim.a = A2VALS[parseInt(q2aRange.value, 10)];
    anim.b = parseFloat(q2bRange.value);
    var c0 = anim.b * anim.b / (4 * anim.a);
    anim.c0 = Math.max(-8, Math.min(8, c0));
    anim.c = anim.c0;
    anim.t0 = nowMs();
    anim.lastSign = null;
    cPlay.setAttribute("aria-pressed", "true");
    cPlay.textContent = "⏸ c 자동 멈추기";
    var step = function () {
      if (!anim.on) return;
      var th = (nowMs() - anim.t0) / anim.period * Math.PI * 2;
      var cc = anim.c0 + 4 * Math.sin(th);
      if (cc > 8) cc = 8;
      if (cc < -8) cc = -8;
      anim.c = cc;
      q2cRange.value = String(Math.round(cc * 4) / 4);
      var ad = anim.b * anim.b - 4 * anim.a * anim.c;
      var sg = Math.abs(ad) < 1e-9 ? 0 : (ad > 0 ? 1 : -1);
      if (anim.lastSign !== null && sg !== anim.lastSign) sfxPlay(sg === 0 ? "chime" : "reveal");
      anim.lastSign = sg;
      q2Update();
      anim.raf = requestAnimationFrame(step);
    };
    anim.raf = requestAnimationFrame(step);
  }
  function stopAnim(keepCurrent) {
    if (!anim.on) return;
    anim.on = false;
    cancelAnimationFrame(anim.raf);
    cPlay.setAttribute("aria-pressed", "false");
    cPlay.textContent = "▶ c 자동으로 움직이기";
    if (keepCurrent !== false) {
      var q = Math.round(anim.c * 4) / 4;
      if (q > 8) q = 8;
      if (q < -8) q = -8;
      q2.cF = F(Math.round(q * 4), 4);
      q2cRange.value = String(q);
      q2Preset.value = "5";
    }
  }

  /* ════════════════════════════════════════════════════════
     이벤트
     ════════════════════════════════════════════════════════ */
  /* 실험실 1 */
  q1Preset.addEventListener("change", function () {
    var v = parseInt(q1Preset.value, 10);
    if (v >= 0 && v < Q1_PRESETS.length) { sfxPlay("click"); q1SetPreset(v); }
  });
  q1aRange.addEventListener("input", function () {
    q1.a = F(A1HALF[parseInt(q1aRange.value, 10)], 2);
    q1Preset.value = "5";
    q1Update();
  });
  q1bRange.addEventListener("input", function () {
    q1.b = F(Math.round(parseFloat(q1bRange.value) * 2), 2);
    q1Preset.value = "5";
    q1Update();
  });
  q1cRange.addEventListener("input", function () {
    q1.c = F(Math.round(parseFloat(q1cRange.value) * 4), 4);
    q1Preset.value = "5";
    q1Update();
  });
  q1aRange.addEventListener("change", function () { sfxPlay("click"); });
  q1bRange.addEventListener("change", function () { sfxPlay("click"); });
  q1cRange.addEventListener("change", function () { sfxPlay("click"); });

  /* 실험실 2 */
  q2Preset.addEventListener("change", function () {
    var v = parseInt(q2Preset.value, 10);
    if (v >= 0 && v < Q2_PRESETS.length) { sfxPlay("click"); q2SetPreset(v); }
  });
  q2aRange.addEventListener("input", function () {
    if (anim.on) stopAnim(true);
    q2.aF = F(Math.round(A2VALS[parseInt(q2aRange.value, 10)] * 2), 2);
    q2Preset.value = "5";
    q2Update();
  });
  q2bRange.addEventListener("input", function () {
    if (anim.on) stopAnim(true);
    q2.bF = F(Math.round(parseFloat(q2bRange.value) * 2), 2);
    q2Preset.value = "5";
    q2Update();
  });
  q2cRange.addEventListener("input", function () {
    if (anim.on) stopAnim(false);
    q2.cF = F(Math.round(parseFloat(q2cRange.value) * 4), 4);
    q2Preset.value = "5";
    q2Update();
  });
  q2aRange.addEventListener("change", function () { sfxPlay("click"); });
  q2bRange.addEventListener("change", function () { sfxPlay("click"); });
  q2cRange.addEventListener("change", function () { sfxPlay("click"); });
  cPlay.addEventListener("click", function () {
    sfxPlay("click");
    if (anim.on) { stopAnim(true); q2Update(); }
    else startAnim();
  });
  cSnap.addEventListener("click", function () {
    if (anim.on) stopAnim(false);
    /* D = 0이 되는 c = b² / (4a) (정확한 분수) */
    var cSnapF = fDiv(fMul(q2.bF, q2.bF), fMul(F(4), q2.aF));
    var cv = fNum(cSnapF);
    if (cv > 8) cv = 8;
    if (cv < -8) cv = -8;
    q2.cF = cSnapF;
    q2cRange.value = String(cv);
    q2Preset.value = "5";
    sfxPlay("reveal");
    q2Update();
  });

  /* 수업용 가리기 */
  function applyMask() {
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "🙉 가리기 끄기 (값 보기)" : "🙈 판별식 · 근 가리기";
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    q1Update();
    q2Update();
    if (window.ToolMask) ToolMask.sync();
  }
  maskBtn.addEventListener("click", function () {
    masked = !masked;
    sfxPlay("reveal");
    applyMask();
  });

  /* ── 리사이즈 ─────────────────────────────────────────── */
  function resizeAll() {
    sqResize();
    gResize();
    /* 폭만 같고 높이가 바뀌는 경우(폰트 로드 등)를 대비해 다시 그림 */
    if (sqW) {
      var k = fDiv(q1.b, fMul(F(2), q1.a));
      drawSquare(k, fMul(k, k), fDiv(q1.b, q1.a));
    }
    if (gW) drawGraph(q2View());
  }

  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { resizeAll(); });
    ro.observe(sqCanvas.parentElement);
    ro.observe(graphCanvas.parentElement);
  }
  window.addEventListener("resize", resizeAll);

  /* registry.js 에 아직 등록되지 않았을 때의 최소 뒤로가기 링크 */
  (function () {
    var data = window.MATH_TOOLS, found = false;
    if (data && Array.isArray(data.tools)) {
      data.tools.forEach(function (t) { if (t.id === "quadeq-lab") found = true; });
    }
    if (!found) {
      var back = document.getElementById("backRow");
      if (back && !back.innerHTML) {
        back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#g3">← 중3 도구 목록으로</a> ' +
          '<a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
      }
    }
  })();

  /* 초기화 */
  sfxInit();
  resizeAll();
  q1Update();
  q2Update();
})();
