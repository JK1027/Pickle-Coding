/* 연립방정식 교점 실험기 — 중2 도구 */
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

  var canvas = document.getElementById("sysCanvas");
  var ctx = canvas.getContext("2d");
  var sysPreset = document.getElementById("sysPreset");
  var eq1Preview = document.getElementById("eq1Preview");
  var eq2Preview = document.getElementById("eq2Preview");
  var stSol = document.getElementById("stSol");
  var stCount = document.getElementById("stCount");
  var stRel = document.getElementById("stRel");
  var stCheck = document.getElementById("stCheck");
  var sysFormula = document.getElementById("sysFormula");
  var solveAddBtn = document.getElementById("solveAddBtn");
  var solveSubBtn = document.getElementById("solveSubBtn");
  var solveSteps = document.getElementById("solveSteps");
  var guessX = document.getElementById("guessX");
  var guessY = document.getElementById("guessY");
  var guessBtn = document.getElementById("guessBtn");
  var guessMsg = document.getElementById("guessMsg");
  var maskBtn = document.getElementById("maskBtn");
  var sfxBtn = document.getElementById("sfxBtn");

  var ids = ["a1", "b1", "c1", "a2", "b2", "c2"];
  var ranges = {}, outs = {};
  ids.forEach(function (k) {
    ranges[k] = document.getElementById(k + "Range");
    outs[k] = document.getElementById(k + "Out");
  });

  /* 프리셋 — 정답(해)은 선택지 문구에 넣지 않는다 */
  var PRESETS = [
    { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 },
    { a1: 2, b1: 1, c1: 7, a2: 1, b2: 1, c2: 4 },
    { a1: 1, b1: 1, c1: 1, a2: 1, b2: -1, c2: 5 },
    { a1: 2, b1: 3, c1: 12, a2: 1, b2: -1, c2: 1 },
    { a1: 1, b1: -1, c1: -1, a2: 1, b2: -1, c2: -3 },
    { a1: 1, b1: 1, c1: 3, a2: 2, b2: 2, c2: 6 },
    { a1: 1, b1: 0, c1: 2, a2: 1, b2: 1, c2: 5 }
  ];
  var S = { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 };
  var solveMethod = "add";   /* add = 가감법, sub = 대입법 */
  var masked = false;

  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;

  /* ── 수 표현·문자열 도우미 ── */
  function fmt(n) {
    if (!isFinite(n)) return "—";
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function nstr(n) { return fmt(n).replace("-", "−"); }
  /* 숫자 뒤 '로/으로': 읽는 소리에 받침이 있는 0·3·6만 '으로', ㄹ 받침(1·7·8)을 포함한 나머지는 '로' */
  function roJosa(n) {
    var d = Math.abs(Math.round(n)) % 10;
    return (d === 0 || d === 3 || d === 6) ? "으로" : "로";
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function ratInfo(num, den) {
    if (den === 0) return { text: "—", approx: "" };
    if (den < 0) { num = -num; den = -den; }
    var g = gcd(num, den);
    var n = num / g, d = den / g;
    if (d === 1) return { text: nstr(n), approx: "" };
    var dd = d, twos = 0, fives = 0;
    while (dd % 2 === 0) { dd /= 2; twos++; }
    while (dd % 5 === 0) { dd /= 5; fives++; }
    if (dd === 1) {
      var digits = Math.max(twos, fives);
      var s = (n / d).toFixed(digits);
      if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
      return { text: s.replace("-", "−"), approx: "" };
    }
    return { text: (n + "/" + d).replace("-", "−"), approx: (n / d).toFixed(2).replace("-", "−") };
  }
  function termStr(c, v) {
    var ac = Math.abs(Math.round(c * 100) / 100);
    return (ac === 1 ? "" : nstr(ac)) + v;
  }
  function eqStr(aa, bb, cc) {
    var s = "";
    if (aa !== 0) s += (aa < 0 ? "−" : "") + termStr(aa, "x");
    if (bb !== 0) {
      if (!s) s += (bb < 0 ? "−" : "") + termStr(bb, "y");
      else s += (bb < 0 ? " − " : " + ") + termStr(bb, "y");
    }
    if (!s) s = "0";
    return s + " = " + nstr(cc);
  }

  /* ── 정확한 분수(약분된 정수 쌍) — 풀이 과정 계산용 ── */
  function F(n, d) {
    if (d === undefined) d = 1;
    if (!d) d = 1;
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return { n: 0, d: 1 };
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function fAdd(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fSub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function fDiv(a, b) { return F(a.n * b.d, a.d * b.n); }
  function fNeg(a) { return { n: -a.n, d: a.d }; }
  function fEq(a, b) { return a.n * b.d === b.n * a.d; }
  function fIsInt(a) { return a.d === 1; }
  function fStr(a) {
    var s = a.d === 1 ? String(a.n) : (a.n + "/" + a.d);
    return s.replace("-", "−");
  }
  /* 유리수 계수 eq의 표시: 1/2x + 3y = 2 같은 꼴 */
  function eqFStr(e) {
    var s = "";
    function coefTxt(f, v) {
      if (f.d === 1) {
        var a = Math.abs(f.n);
        return (a === 1 ? "" : String(a)) + v;
      }
      return fStr(f) + v;
    }
    if (e.a.n !== 0) s += (e.a.n < 0 ? "−" : "") + coefTxt(e.a, "x");
    if (e.b.n !== 0) {
      if (!s) s += (e.b.n < 0 ? "−" : "") + coefTxt(e.b, "y");
      else s += (e.b.n < 0 ? " − " : " + ") + coefTxt(e.b, "y");
    }
    if (!s) s = "0";
    return s + " = " + fStr(e.c);
  }

  /* ── 해 판별(정확) ───────────────────────────────────── */
  function analyze() {
    var A1 = Math.round(S.a1 * 2), B1 = Math.round(S.b1 * 2), C1 = Math.round(S.c1 * 2);
    var A2 = Math.round(S.a2 * 2), B2 = Math.round(S.b2 * 2), C2 = Math.round(S.c2 * 2);
    var D = A1 * B2 - A2 * B1;
    if (D !== 0) {
      var Nx = C1 * B2 - C2 * B1;
      var Ny = A1 * C2 - A2 * C1;
      return { type: "unique", D: D, Nx: Nx, Ny: Ny, x: Nx / D, y: Ny / D };
    }
    var z1 = (A1 === 0 && B1 === 0), z2 = (A2 === 0 && B2 === 0);
    if (z1 && z2) {
      return (C1 === 0 && C2 === 0)
        ? { type: "infinite", note: "두 방정식이 모두 0 = 0 꼴이라 모든 점이 해입니다." }
        : { type: "none", note: "한 방정식이 0 = (0이 아닌 수) 꼴이라 성립하지 않습니다." };
    }
    if (z1) {
      return C1 === 0
        ? { type: "infinite", note: "①이 0 = 0 꼴이라 ②의 직선 위 모든 점이 해입니다." }
        : { type: "none", note: "①이 0 = (0이 아닌 수) 꼴이라 해가 없습니다." };
    }
    if (z2) {
      return C2 === 0
        ? { type: "infinite", note: "②가 0 = 0 꼴이라 ①의 직선 위 모든 점이 해입니다." }
        : { type: "none", note: "②가 0 = (0이 아닌 수) 꼴이라 해가 없습니다." };
    }
    var consistent = (A1 * C2 - A2 * C1 === 0) && (B1 * C2 - B2 * C1 === 0);
    return consistent ? { type: "infinite" } : { type: "none" };
  }

  /* ═══════════════════════════════════════════════════════════
     풀이 과정 만들기 — 가감법(add) · 대입법(sub)
     교육과정 안의 방법만 사용한다: 두 식을 더하거나 빼서 한 문자를
     없애거나(가감법), 한 식을 한 문자에 대해 풀어 다른 식에 대입(대입법).
     ═══════════════════════════════════════════════════════════ */
  function baseEqs() {
    /* S의 반올림 없는 0.5 단위 계수를 정확한 분수로 */
    function h(v) { return F(Math.round(v * 2), 2); }
    return [
      { a: h(S.a1), b: h(S.b1), c: h(S.c1) },
      { a: h(S.a2), b: h(S.b2), c: h(S.c2) }
    ];
  }
  /* 계수를 정수로 만들고 공약수로 간단히 — 준비 단계 설명 포함 */
  function normalize(eqs) {
    var out = [], prep = [];
    eqs.forEach(function (e, i) {
      var mark = i === 0 ? "①" : "②";
      var L = 1;
      [e.a, e.b, e.c].forEach(function (f) { L = L * f.d / gcd(L, f.d); });
      var A = e.a.n * (L / e.a.d), B = e.b.n * (L / e.b.d), C = e.c.n * (L / e.c.d);
      if (L > 1) prep.push(mark + "의 양변에 " + L + "를 곱하면 " + eqStr(A, B, C));
      if (A !== 0 || B !== 0) {
        var g = gcd(gcd(A, B), C);
        if (g > 1) {
          A /= g; B /= g; C /= g;
          prep.push(mark + "의 양변을 " + g + roJosa(g) + " 나누면 " + eqStr(A, B, C));
        }
      }
      out.push({ a: A, b: B, c: C });
    });
    return { eq: out, prep: prep };
  }
  function subCoef(coef, v) {
    if (coef === 0) return "";
    var a = Math.abs(coef);
    return (coef < 0 ? "−" : "") + (a === 1 ? "" : String(a)) + v;
  }
  function absCoefVar(f, v) {
    var a = Math.abs(f.n);
    if (f.d === 1) return (a === 1 ? "" : String(a)) + v;
    return "(" + fStr({ n: a, d: f.d }) + ")" + v;
  }
  function signedCoefVar(f, v) {
    if (f.n === 0) return "";
    return (f.n < 0 ? "−" : "") + absCoefVar(f, v);
  }
  function substText(e, wVar, val) {
    /* e에 wVar = val 을 대입한 결과를 문자열로: "3 + y = 5 → y = 2" */
    var A = F(e.a), B = F(e.b), C = F(e.c);
    var coef = wVar === "x" ? A : B;
    var other = wVar === "x" ? B : A;
    var ov = wVar === "x" ? "y" : "x";
    var num = fMul(coef, val);
    var lhs;
    if (other.n === 0) lhs = fStr(num);
    else if (wVar === "x") {
      lhs = num.n === 0 ? signedCoefVar(other, ov) : fStr(num) + (other.n < 0 ? " − " : " + ") + absCoefVar(other, ov);
    } else {
      lhs = signedCoefVar(other, ov) + (num.n < 0 ? " − " + fStr(fNeg(num)) : (num.n > 0 ? " + " + fStr(num) : ""));
    }
    if (other.n === 0) return lhs + " = " + fStr(C);
    var rhsAfter = fDiv(fSub(C, num), other);
    if (num.n === 0 && other.d === 1 && other.n === 1) {
      /* 이미 ov = 값 꼴이면 그대로. other.n === -1이면 '−ov = C → ov = −C' 로 풀어야 한다 */
      return signedCoefVar(other, ov) + " = " + fStr(rhsAfter);
    }
    return lhs + " = " + fStr(C) + " → " + ov + " = " + fStr(rhsAfter);
  }
  /* k·v = r 를 v = ... 로 푸는 문장 */
  function solveVarStep(k, v, r) {
    var sol = fDiv(r, k);
    if (k.n === 1 && k.d === 1) return v + " = " + fStr(sol) + "입니다.";
    if (k.n === -1 && k.d === 1) return "양변에 −1을 곱하면 " + v + " = " + fStr(sol) + "입니다.";
    return "양변 ÷ " + (k.d === 1 ? fStr(k) : "(" + fStr(k) + ")") + " → " + v + " = " + fStr(sol) + "입니다.";
  }
  function coefVarF(f, v) {
    if (f.n === 0) return "0";
    if (f.d === 1) {
      var a = Math.abs(f.n);
      return (f.n < 0 ? "−" : "") + (a === 1 ? "" : String(a)) + v;
    }
    return "(" + fStr(f) + ")" + v;
  }
  function exprStr(v, p, q) {
    /* p*v + q 를 "−x + 5" 꼴로 */
    if (p.n === 0) return fStr(q);
    var cs;
    if (p.d === 1) cs = (p.n === 1 ? "" : (p.n === -1 ? "−" : fStr(p))) + v;
    else cs = "(" + fStr(p) + ")" + v;
    if (q.n !== 0) cs += (q.n < 0 ? " − " + fStr(fNeg(q)) : " + " + fStr(q));
    return cs;
  }
  function checkLine() {
    var a = analyze();
    if (a.type !== "unique") return null;
    var x = F(a.Nx, a.D), y = F(a.Ny, a.D);
    var eqs = baseEqs();
    var lhs = eqs.map(function (e) { return fAdd(fMul(e.a, x), fMul(e.b, y)); });
    var ok = eqs.map(function (e, i) { return fEq(lhs[i], e.c); });
    return { x: x, y: y, ok: ok, lhs: lhs, rhs: [eqs[0].c, eqs[1].c] };
  }

  function buildSteps() {
    var eqs = baseEqs();
    var cls = analyze();
    var norm = normalize(eqs);
    var e1 = norm.eq[0], e2 = norm.eq[1];
    var add = [], sub = [];
    var sol = cls.type === "unique" ? { x: F(cls.Nx, cls.D), y: F(cls.Ny, cls.D) } : null;

    /* ① 주어진 식 */
    add.push("주어진 연립방정식: ① " + eqStr(S.a1, S.b1, S.c1) + ", ② " + eqStr(S.a2, S.b2, S.c2));
    sub.push("주어진 연립방정식: ① " + eqStr(S.a1, S.b1, S.c1) + ", ② " + eqStr(S.a2, S.b2, S.c2));

    /* ② 계수 정리(정수·간단히) */
    if (norm.prep.length) {
      var pTxt = norm.prep.join(" · ");
      add.push("계수를 정리합니다 — " + pTxt + ". (정리한 식: ① " + eqStr(e1.a, e1.b, e1.c) + ", ② " + eqStr(e2.a, e2.b, e2.c) + ")");
      sub.push("계수를 정리합니다 — " + pTxt + ". (정리한 식: ① " + eqStr(e1.a, e1.b, e1.c) + ", ② " + eqStr(e2.a, e2.b, e2.c) + ")");
    }

    var z1 = e1.a === 0 && e1.b === 0, z2 = e2.a === 0 && e2.b === 0;

    /* ── 한 식이 0 = c 꼴(문자가 모두 사라진 경우) ── */
    if (z1 || z2) {
      if (z1 && z2) {
        if (e1.c === 0 && e2.c === 0) {
          add.push("두 식이 모두 0 = 0 꼴입니다. 어떤 x, y를 넣어도 항상 성립하므로 모든 순서쌍 (x, y)가 해입니다 → 해가 무수히 많습니다.");
          sub.push("두 식이 모두 0 = 0 꼴입니다. 어떤 x, y를 넣어도 항상 성립하므로 모든 순서쌍 (x, y)가 해입니다 → 해가 무수히 많습니다.");
        } else {
          add.push("0 = 0 꼴이 아닌 식이 있어 (0 = 0이 아닌 수)가 됩니다. 거짓인 등식이므로 해가 없습니다.");
          sub.push("0 = 0 꼴이 아닌 식이 있어 (0 = 0이 아닌 수)가 됩니다. 거짓인 등식이므로 해가 없습니다.");
        }
        return { add: add, sub: sub };
      }
      var zEq = z1 ? e1 : e2, oEq = z1 ? e2 : e1, zMark = z1 ? "①" : "②", oMark = z1 ? "②" : "①";
      if (zEq.c !== 0) {
        add.push(zMark + "은 0 = " + String(zEq.c).replace("-", "−") + " 꼴이 되어 어떤 x, y도 만족하지 못합니다 → 해가 없습니다.");
        sub.push(zMark + "은 0 = " + String(zEq.c).replace("-", "−") + " 꼴이 되어 어떤 x, y도 만족하지 못합니다 → 해가 없습니다.");
      } else {
        add.push(zMark + "은 0 = 0 꼴이라 모든 x, y에 대해 성립합니다. 따라서 " + oMark + " " + eqStr(oEq.a, oEq.b, oEq.c) + " 위의 모든 점이 해입니다 → 해가 무수히 많습니다.");
        sub.push(zMark + "은 0 = 0 꼴이라 모든 x, y에 대해 성립합니다. 따라서 " + oMark + " " + eqStr(oEq.a, oEq.b, oEq.c) + " 위의 모든 점이 해입니다 → 해가 무수히 많습니다.");
      }
      return { add: add, sub: sub };
    }

    /* ══════ 가감법 ══════ */
    var plan = null;
    var cands = [];
    if (e1.b !== 0 && e2.b !== 0) cands.push({ v: "y", c1: e1.b, c2: e2.b, other: "x" });
    if (e1.a !== 0 && e2.a !== 0) cands.push({ v: "x", c1: e1.a, c2: e2.a, other: "y" });
    if (cands.length) {
      cands.sort(function (p, q) {
        var l1 = Math.abs(p.c1) / gcd(p.c1, p.c2) * Math.abs(p.c2);
        var l2 = Math.abs(q.c1) / gcd(q.c1, q.c2) * Math.abs(q.c2);
        return (l1 - l2) || (p.v === "y" ? -1 : 1);
      });
      plan = cands[0];
    }

    if (!plan) {
      /* 두 식이 각각 x = k, y = k 꼴 (가감법 없이 바로 해) */
      var xv = fDiv(F(e1.a !== 0 ? e1.c : e2.c), F(e1.a !== 0 ? e1.a : e2.a));
      var yv = fDiv(F(e1.b !== 0 ? e1.c : e2.c), F(e1.b !== 0 ? e1.b : e2.b));
      add.push((e1.a !== 0 ? "①은 x만, ②는 y만" : "①은 y만, ②는 x만") +
        " 남아 있어 바로 해를 구할 수 있습니다: x = " + fStr(xv) + ", y = " + fStr(yv));
      if (sol) add.push("해는 x = " + fStr(sol.x) + ", y = " + fStr(sol.y) + "입니다.");
      else add.push("두 직선은 만나지 않습니다 → 해가 없습니다.");
    } else {
      var c1 = plan.c1, c2 = plan.c2;
      var g = gcd(c1, c2);
      var m1 = Math.abs(c2) / g, m2 = Math.abs(c1) / g;
      var sameSign = (c1 > 0) === (c2 > 0);
      var opTxt = sameSign ? "빼" : "더해";
      var s1 = { a: e1.a * m1, b: e1.b * m1, c: e1.c * m1 };
      var s2 = { a: e2.a * m2, b: e2.b * m2, c: e2.c * m2 };
      if (m1 === 1 && m2 === 1) {
        add.push("①과 ②의 " + plan.v + " 계수(" + nstr(c1) + ", " + nstr(c2) + ")가 " +
          (sameSign ? "같은 부호" : "반대 부호") + "이므로 두 식을 그대로 " + (sameSign ? "뺍니다." : "더합니다."));
      } else {
        var s1Txt = m1 === 1 ? "① 그대로" : "①×" + m1;
        var s2Txt = m2 === 1 ? "② 그대로" : "②×" + m2;
        add.push(plan.v + "의 계수를 같게 만들기 위해 " + s1Txt + ", " + s2Txt + " → ① " + eqStr(s1.a, s1.b, s1.c) + ", ② " + eqStr(s2.a, s2.b, s2.c));
        add.push("두 식을 " + opTxt + "서 " + plan.v + "항을 없앱니다.");
      }
      var K = sameSign ? (e1.a * m1 - e2.a * m2) : (e1.a * m1 + e2.a * m2);
      var Kp = sameSign ? (e1.b * m1 - e2.b * m2) : (e1.b * m1 + e2.b * m2);
      var R = sameSign ? (e1.c * m1 - e2.c * m2) : (e1.c * m1 + e2.c * m2);
      var coefOther = plan.other === "x" ? K : Kp;
      add.push("① " + (sameSign ? "−" : "+") + " ②: " + (coefOther === 0 ? "0" : subCoef(coefOther, plan.other)) + " = " + nstr(R) +
        " (" + plan.v + "항이 없어짐)");
      if (coefOther === 0) {
        if (R !== 0) {
          add.push("0 = " + nstr(R) + " — 거짓인 등식입니다 → 해가 없습니다. 두 직선은 평행하여 만나지 않습니다.");
        } else {
          add.push("0 = 0은 항상 성립합니다 → " + plan.other + "의 값이 무엇이든 ①을 만족하는 모든 (x, y)가 해입니다 → 해가 무수히 많습니다.");
        }
      } else {
        var vOther = F(R, coefOther);
        if (!(coefOther === 1)) add.push(solveVarStep(F(coefOther), plan.other, F(R)));
        /* 남은 문자(plan.v) 구하기 — 대입은 그 문자가 실제로 있는 식에만 한다.
           ① plan.v만 남은 식(예: ① x = 2)이 있으면 그 식에서 바로 값을 읽는다.
           ② 아니면 plan.v와 plan.other가 모두 0이 아닌 식을 우선해 plan.other 값을 대입한다. */
        var hasVar = function (e, v) { return v === "x" ? e.a !== 0 : e.b !== 0; };
        var useEq = null, useMark = "";
        if (hasVar(e1, plan.v) && !hasVar(e1, plan.other)) { useEq = e1; useMark = "①"; }
        else if (hasVar(e2, plan.v) && !hasVar(e2, plan.other)) { useEq = e2; useMark = "②"; }
        else if (hasVar(e1, plan.other) && hasVar(e1, plan.v)) { useEq = e1; useMark = "①"; }
        else if (hasVar(e2, plan.other) && hasVar(e2, plan.v)) { useEq = e2; useMark = "②"; }
        else if (hasVar(e1, plan.other)) { useEq = e1; useMark = "①"; }
        else if (hasVar(e2, plan.other)) { useEq = e2; useMark = "②"; }
        if (useEq && !hasVar(useEq, plan.other)) {
          var coefV = plan.v === "x" ? useEq.a : useEq.b;
          add.push(useMark + "에서 바로 " + plan.v + " = " + fStr(fDiv(F(useEq.c), F(coefV))) + "입니다.");
        } else if (useEq) {
          add.push(useMark + "에 " + plan.other + " = " + fStr(vOther) + " 대입 → " + substText(useEq, plan.other, vOther) + ".");
        }
        if (sol) add.push("해는 x = " + fStr(sol.x) + ", y = " + fStr(sol.y) + "입니다.");
      }
    }

    /* ══════ 대입법 ══════ */
    /* 한 문자의 계수가 ±1인 식을 우선 고른다 */
    var pick = null;
    var opts = [];
    [[e1, "①", e2, "②"], [e2, "②", e1, "①"]].forEach(function (row) {
      var e = row[0], mk = row[1];
      if (e.b !== 0) opts.push({ e: e, mk: mk, other: row[2], otherMk: row[3], out: "y", in: "x" });
      if (e.a !== 0) opts.push({ e: e, mk: mk, other: row[2], otherMk: row[3], out: "x", in: "y" });
    });
    opts.sort(function (p, q) {
      var cp = p.e[p.out], cq = q.e[q.out];
      var sp = Math.abs(cp) === 1 ? 0 : Math.abs(cp);
      var sq = Math.abs(cq) === 1 ? 0 : Math.abs(cq);
      return sp - sq;
    });
    pick = opts[0];

    if (!pick) {
      sub.push("두 식 모두 문자가 사라진 0 = c 꼴이라 대입할 식이 없습니다.");
    } else {
      var pe = pick.e, po = pick.other;
      /* out 변수 = p·in + q */
      var inCoef = pe[pick.in === "x" ? "a" : "b"], outCoef = pe[pick.in === "x" ? "b" : "a"];
      var pF = fDiv(F(-inCoef), F(outCoef));
      var qF = fDiv(F(pe.c), F(outCoef));
      var expr = exprStr(pick.in, pF, qF);
      sub.push(pick.mk + "을 " + pick.out + "에 대해 풀면 " + pick.out + " = " + expr + "입니다.");
      /* 다른 식에 대입 */
      var oInCoef = po[pick.in === "x" ? "a" : "b"], oOutCoef = po[pick.in === "x" ? "b" : "a"];
      var K2 = fAdd(F(oInCoef), fMul(F(oOutCoef), pF));
      var R2 = fSub(F(po.c), fMul(F(oOutCoef), qF));
      sub.push(pick.otherMk + "에 " + pick.out + " = " + (expr.indexOf(" ") >= 0 ? "(" + expr + ")" : expr) + " 대입 → " +
        coefVarF(K2, pick.in) + " = " + fStr(R2) + "입니다.");
      if (K2.n === 0) {
        if (R2.n !== 0) sub.push("0 = " + fStr(R2) + " (거짓) → 해가 없습니다. 두 직선은 평행합니다.");
        else sub.push("0 = 0이 되어 항상 성립합니다 → " + pick.in + "의 값에 관계없이 해가 무수히 많습니다.");
      } else {
        var vIn = fDiv(R2, K2);
        if (!(K2.n === 1 && K2.d === 1)) sub.push(solveVarStep(K2, pick.in, R2));
        sub.push("구한 " + pick.in + " 값 " + fStr(vIn) + " 대입 → " + pick.out + " = " +
          fStr(fAdd(fMul(pF, vIn), qF)) + "입니다.");
        if (sol) sub.push("해는 x = " + fStr(sol.x) + ", y = " + fStr(sol.y) + "입니다.");
      }
    }

    /* ⑥ 검산 */
    var chk = checkLine();
    if (chk) {
      var ok1 = "① 좌변 " + fStr(chk.lhs[0]) + ", 우변 " + fStr(chk.rhs[0]) + (chk.ok[0] ? " ✓" : " ✗");
      var ok2 = "② 좌변 " + fStr(chk.lhs[1]) + ", 우변 " + fStr(chk.rhs[1]) + (chk.ok[1] ? " ✓" : " ✗");
      var ck = "검산 — " + ok1 + " · " + ok2;
      add.push(ck); sub.push(ck);
    }
    return { add: add, sub: sub };
  }

  function renderSteps() {
    var st = buildSteps();
    var list = solveMethod === "add" ? st.add : st.sub;
    var html = "";
    list.forEach(function (line, i) {
      html += '<li><span class="st-no">' + (i + 1) + '</span><span class="st-txt">' + line + "</span></li>";
    });
    solveSteps.innerHTML = html;
    solveAddBtn.setAttribute("aria-pressed", solveMethod === "add" ? "true" : "false");
    solveSubBtn.setAttribute("aria-pressed", solveMethod === "sub" ? "true" : "false");
  }

  function update() {
    ids.forEach(function (k) {
      ranges[k].value = S[k];
      outs[k].textContent = nstr(S[k]);
    });
    eq1Preview.textContent = eqStr(S.a1, S.b1, S.c1);
    eq2Preview.textContent = eqStr(S.a2, S.b2, S.c2);

    var res = analyze();

    if (res.type === "unique") {
      var rx = ratInfo(res.Nx, res.D), ry = ratInfo(res.Ny, res.D);
      var xs = rx.text, ys = ry.text;
      stSol.textContent = "(" + xs + ", " + ys + ")";
      stCount.textContent = "1개 (교점 1개)";
      stRel.textContent = "한 점에서 교차";
      var chk = checkLine();
      stCheck.textContent = (chk && chk.ok[0] && chk.ok[1]) ? "① ✓ · ② ✓ (두 식 모두 만족)" : "—";
      var xf = xs + (rx.approx ? " ≈ " + rx.approx : "");
      var yf = ys + (ry.approx ? " ≈ " + ry.approx : "");
      sysFormula.textContent = "가감법·대입법으로 풀면 x = " + xf + ", y = " + yf +
        ". 두 직선의 교점 (" + xs + ", " + ys + ")이 곧 연립방정식의 해입니다.";
    } else if (res.type === "none") {
      stSol.textContent = "해 없음";
      stCount.textContent = "0개 (해 없음)";
      stRel.textContent = "평행 (만나지 않음)";
      stCheck.textContent = "—";
      sysFormula.textContent = "두 직선이 만나는 점이 없으므로 해가 없습니다." + (res.note ? " " + res.note : "");
    } else {
      stSol.textContent = "무수히 많음";
      stCount.textContent = "무수히 많음";
      stRel.textContent = "일치 (같은 직선)";
      stCheck.textContent = "—";
      sysFormula.textContent = "두 방정식이 같은 직선(일치)이므로 직선 위의 모든 점이 해입니다 — 해가 무수히 많습니다." + (res.note ? " " + res.note : "");
    }
    var ariaFull = "두 직선 " + eqStr(S.a1, S.b1, S.c1) + ", " + eqStr(S.a2, S.b2, S.c2) + "의 그래프" +
      (res.type === "unique" ? ". 교점 (" + stSol.textContent + ")" : (res.type === "none" ? ". 두 직선은 평행" : ". 두 직선은 일치"));
    if (window.ToolMask) ToolMask.aria(canvas, ariaFull); else canvas.setAttribute("aria-label", ariaFull);
    renderSteps();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
    draw(res);
  }

  /* ── 해 예측 → 확인 ── */
  /* 입력 문자열을 정확한 유리수로: 정수 · 소수(1.5, -2) · 분수(1/3, -2/3) 지원 (유니코드 − · 전각 ／ 허용) */
  function parseGuess(str) {
    var s = String(str == null ? "" : str).trim()
      .replace(/[\u2212\u2013\u2014]/g, "-").replace(/[／∕⁄]/g, "/").replace(/\s+/g, "");
    if (!s) return null;
    var m = s.match(/^([+-]?)(\d+)\/(\d+)$/);
    if (m) {
      var den = parseInt(m[3], 10);
      if (!den) return null;
      var num = parseInt(m[2], 10) * (m[1] === "-" ? -1 : 1);
      return F(num, den);
    }
    m = s.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
    if (!m) return null;
    var whole = parseInt(m[2], 10), frac = m[3] || "";
    var place = Math.pow(10, frac.length);
    var top = whole * place + (frac ? parseInt(frac, 10) : 0);
    if (m[1] === "-") top = -top;
    return F(top, place);
  }
  function checkGuess() {
    var res = analyze();
    if (res.type !== "unique") {
      SFX.reveal();
      guessMsg.className = "guess-msg warn";
      guessMsg.textContent = "이 연립방정식은 해가 하나가 아닙니다(" + (res.type === "none" ? "해 없음" : "무수히 많음") + "). 풀이 과정을 확인해 보세요.";
      return;
    }
    var gx = parseGuess(guessX.value), gy = parseGuess(guessY.value);
    if (!gx || !gy) {
      SFX.click();
      guessMsg.className = "guess-msg";
      guessMsg.textContent = "x와 y에 숫자나 분수(예: 1/3, -2/3)를 넣고 확인을 눌러 보세요.";
      return;
    }
    if (fEq(gx, F(res.Nx, res.D)) && fEq(gy, F(res.Ny, res.D))) {
      SFX.correct();
      guessMsg.className = "guess-msg ok";
      guessMsg.textContent = "정답! (" + ratInfo(res.Nx, res.D).text + ", " + ratInfo(res.Ny, res.D).text + ") — 두 식을 모두 만족합니다.";
    } else {
      SFX.wrong();
      guessMsg.className = "guess-msg bad";
      guessMsg.textContent = "아직 해가 아니에요. 아래 풀이 과정을 참고해 다시 풀어 보세요.";
    }
  }

  function X(x) { return W / 2 + x * unit; }
  function Y(y) { return H / 2 - y * unit; }

  function drawGrid() {
    var gx, gy;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0) continue;
      ctx.strokeStyle = (gx % 5 === 0) ? "#d3e4ef" : "#eaf3f8";
      ctx.lineWidth = (gx % 5 === 0) ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), H); ctx.stroke();
    }
    for (gy = -10; gy <= 10; gy++) {
      if (gy === 0) continue;
      ctx.strokeStyle = (gy % 5 === 0) ? "#d3e4ef" : "#eaf3f8";
      ctx.lineWidth = (gy % 5 === 0) ? 1.3 : 1;
      ctx.beginPath(); ctx.moveTo(0, Y(gy)); ctx.lineTo(W, Y(gy)); ctx.stroke();
    }
    ctx.strokeStyle = "#7b90a2"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), H); ctx.lineTo(X(0), 0); ctx.stroke();
    ctx.fillStyle = "#7b90a2";
    ctx.beginPath(); ctx.moveTo(W, Y(0)); ctx.lineTo(W - 9, Y(0) - 4.5); ctx.lineTo(W - 9, Y(0) + 4.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0) - 4.5, 9); ctx.lineTo(X(0) + 4.5, 9); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#6b7c90";
    ctx.font = '600 10.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    var step = unit < 15 ? 4 : 2;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0 || gx % step !== 0) continue;
      var tx = X(gx);
      if (tx < 10 || tx > W - 10) continue;
      ctx.fillText(String(gx), tx, Math.min(H - 15, Y(0) + 5));
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (gy = -8; gy <= 8; gy++) {
      if (gy === 0 || gy % step !== 0) continue;
      var ty = Y(gy);
      if (ty < 10 || ty > H - 10) continue;
      ctx.fillText(String(gy), Math.max(16, X(0) - 6), ty);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("x", W - 14, Y(0) + 5);
    ctx.fillText("y", X(0) + 6, 6);
  }

  function badge(txt, x, y, color) {
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = '900 12px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y + 0.5);
  }

  function drawEq(aa, bb, cc, color, num) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var labelAt = null;
    if (Math.abs(bb) > 1e-9) {
      var y1 = (cc - aa * (-xHalf)) / bb, y2 = (cc - aa * xHalf) / bb;
      ctx.moveTo(X(-xHalf), Y(y1)); ctx.lineTo(X(xHalf), Y(y2));
      var lx = xHalf - 1.5;
      var ly = (cc - aa * lx) / bb;
      if (ly >= -9.4 && ly <= 9.4) labelAt = [Math.min(W - 15, Math.max(15, X(lx))), Math.min(H - 15, Math.max(15, Y(ly)))];
    } else if (Math.abs(aa) > 1e-9) {
      var xv = cc / aa;
      ctx.moveTo(X(xv), 0); ctx.lineTo(X(xv), H);
      if (xv >= -xHalf + 0.8 && xv <= xHalf - 1.2) labelAt = [Math.min(W - 15, Math.max(15, X(xv))), 15];
    } else {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = color; ctx.lineWidth = 3.7; ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
    if (labelAt) badge(num, labelAt[0], labelAt[1], color);
  }

  function label(text, x, y, color, align) {
    ctx.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = 4.5; ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function draw(res) {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);
    unit = H / 20;
    xHalf = W / (2 * unit);
    drawGrid();

    drawEq(S.a1, S.b1, S.c1, "#0b8a7a", "1");
    drawEq(S.a2, S.b2, S.c2, "#2f7fe0", "2");
    /* 0 = c 꼴(문자가 모두 0)인 방정식은 직선이 아니다 */


    if (res && res.type === "unique") {
      var px = X(res.x), py = Y(res.y);
      if (px >= -10 && px <= W + 10 && py >= -10 && py <= H + 10) {
        ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f59f00"; ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
        var rx = ratInfo(res.Nx, res.D), ry = ratInfo(res.Ny, res.D);
        var txt = "(" + rx.text + ", " + ry.text + ")";
        var ly = py < 26 ? py + 20 : py - 16;
        if (px > W - 110) label(txt, px - 12, ly, "#a4610a", "right");
        else label(txt, px + 12, ly, "#a4610a", "left");
      }
    }
  }

  function resize() {
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(240, Math.min(cssW * 0.66, 440)));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    update();
  }

  ids.forEach(function (k) {
    ranges[k].addEventListener("input", function () {
      S[k] = parseFloat(ranges[k].value);
      guessMsg.textContent = "";
      update();
    });
    ranges[k].addEventListener("change", function () { SFX.tick(); });
  });

  sysPreset.addEventListener("change", function () {
    var p = PRESETS[parseInt(sysPreset.value, 10)] || PRESETS[0];
    ids.forEach(function (k) { S[k] = p[k]; });
    guessX.value = ""; guessY.value = "";
    guessMsg.textContent = "";
    SFX.click();
    update();
  });

  solveAddBtn.addEventListener("click", function () { solveMethod = "add"; SFX.click(); renderSteps(); if (window.ToolMask && ToolMask.sync) ToolMask.sync(); });
  solveSubBtn.addEventListener("click", function () { solveMethod = "sub"; SFX.click(); renderSteps(); if (window.ToolMask && ToolMask.sync) ToolMask.sync(); });
  guessBtn.addEventListener("click", checkGuess);

  maskBtn.addEventListener("click", function () {
    masked = !masked;
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 식·그래프·풀이 보이기" : "🙈 식·그래프·풀이 가리기";
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    if (!masked) SFX.reveal(); else SFX.click();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__systemLab = {
    analyze: function (st) {
      var keep = S;
      if (st) S = st;
      var r = analyze();
      var out = { type: r.type };
      if (r.type === "unique") { out.x = ratInfo(r.Nx, r.D).text; out.y = ratInfo(r.Ny, r.D).text; }
      S = keep;
      return out;
    },
    steps: function (st) {
      var keep = S;
      if (st) S = st;
      var s = buildSteps();
      S = keep;
      return s;
    },
    check: function () { return checkLine(); },
    parseGuess: function (s) { var r = parseGuess(s); return r ? fStr(r) : null; }
  };
})();
