/* 에라토스테네스의 체 · 소인수분해 · 최대공약수·최소공배수 — 중1 도구 */
(function () {
  "use strict";

  /* ── 공통 수론 도우미 ───────────────────────────────── */
  function smallestPrimeFactor(n) {
    if (n % 2 === 0) return 2;
    for (var p = 3; p * p <= n; p += 2) {
      if (n % p === 0) return p;
    }
    return n;
  }
  function factorize(n) {
    var f = [], m = n;
    while (m > 1) {
      var p = smallestPrimeFactor(m), e = 0;
      while (m % p === 0) { m /= p; e++; }
      f.push([p, e]);
    }
    return f;
  }
  function factHTML(f) {
    if (!f.length) return "1";
    return f.map(function (pe) {
      return pe[0] + (pe[1] > 1 ? "<sup>" + pe[1] + "</sup>" : "");
    }).join(" × ");
  }
  function isPrime(n) {
    if (n < 2) return false;
    return smallestPrimeFactor(n) === n;
  }
  function divisorCount(f) {
    return f.reduce(function (acc, pe) { return acc * (pe[1] + 1); }, 1);
  }
  /* 수를 한글로 읽을 때 받침이 있는지(일·삼·육·칠·팔·십 → 은, 이·사·오·구 → 는) */
  function josaEun(n) {
    var d = Math.abs(n) % 10;
    if (d === 0) return "은";
    return (d === 1 || d === 3 || d === 6 || d === 7 || d === 8) ? "은" : "는";
  }

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* ══════════════ ① 체 ══════════════ */
  var grid = document.getElementById("sieveGrid");
  var stepBtn = document.getElementById("stepBtn");
  var resetBtn = document.getElementById("resetSieve");
  var allBtn = document.getElementById("allSieve");
  var candCountEl = document.getElementById("candCount");
  var primeCountEl = document.getElementById("primeCount");
  var sieveMsg = document.getElementById("sieveMsg");
  var cellInfo = document.getElementById("cellInfo");
  var primeList = document.getElementById("primeList");
  var cellRevealBtn = document.getElementById("cellRevealBtn");
  var maskBtn = document.getElementById("maskBtn");

  var STEPS = [2, 3, 5, 7];
  var stepIdx = 0;
  var eliminated = {};
  var recent = {};
  var selected = null;
  var cellRevealed = false;   /* 교사가 ‘판정 보기’를 누르기 전에는 셀 판정을 보여 주지 않는다 */
  var masked = false;

  var CELL_DEFAULT = "숫자를 누르면 그 수를 고릅니다. 소수인지 합성수인지는 ‘👁 선택한 수 판정 보기’를 눌러 확인하세요.";

  function cellPrompt(n) {
    return "<b>" + n + "</b> 선택 — 소수일까요, 합성수일까요? 생각한 뒤 ‘👁 선택한 수 판정 보기’를 눌러 확인하세요.";
  }

  function updateCellInfo() {
    if (selected === null) {
      cellRevealBtn.disabled = true;
      cellRevealBtn.setAttribute("aria-pressed", "false");
      cellRevealBtn.textContent = "👁 선택한 수 판정 보기";
      return;
    }
    cellRevealBtn.disabled = false;
    cellRevealBtn.setAttribute("aria-pressed", cellRevealed ? "true" : "false");
    cellRevealBtn.textContent = cellRevealed ? "🙈 선택한 수 판정 가리기" : "👁 선택한 수 판정 보기";
    cellInfo.innerHTML = cellRevealed ? describe(selected) : cellPrompt(selected);
  }

  function remainingCount() {
    var c = 0;
    for (var n = 2; n <= 100; n++) if (!eliminated[n]) c++;
    return c;
  }
  function confirmedPrimeCount() {
    if (stepIdx >= STEPS.length) return remainingCount();
    var c = 0;
    for (var i = 0; i < stepIdx; i++) if (!eliminated[STEPS[i]]) c++;
    return c;
  }
  function renderSieve() {
    var done = stepIdx >= STEPS.length;
    var html = [];
    for (var n = 1; n <= 100; n++) {
      var cls = [];
      if (n === 1) cls.push("neither");
      else if (eliminated[n]) cls.push(recent[n] ? "newhit" : "elim");
      else if (done) cls.push("prime");
      if (selected === n) cls.push("sel");
      html.push('<button type="button" data-n="' + n + '"' + (cls.length ? ' class="' + cls.join(" ") + '"' : "") + ">" + n + "</button>");
    }
    grid.innerHTML = html.join("");
    candCountEl.textContent = String(remainingCount());
    primeCountEl.textContent = String(confirmedPrimeCount());
    if (done) {
      stepBtn.disabled = true;
      stepBtn.textContent = "소수 찾기 완료!";
      var primes = [];
      for (var k = 2; k <= 100; k++) if (!eliminated[k]) primes.push(k);
      primeList.hidden = false;
      primeList.innerHTML = "100 이하의 소수 (" + primes.length + "개): " + primes.join(", ");
    } else {
      stepBtn.disabled = false;
      stepBtn.textContent = STEPS[stepIdx] + "의 배수 지우기";
      primeList.hidden = true;
    }
  }
  function describe(n) {
    if (n === 1) return "<b>1</b>은 소수도 합성수도 아닙니다. 1의 약수는 1 하나뿐이에요.";
    var f = factorize(n);
    if (f.length === 1 && f[0][1] === 1) {
      return "<b>" + n + "</b>" + josaEun(n) + " 소수입니다. 약수는 1과 " + n + " 두 개뿐입니다.";
    }
    return "<b>" + n + "</b>" + josaEun(n) + " 합성수입니다. " + n + " = " + factHTML(f) + " (약수 " + divisorCount(f) + "개)";
  }
  function doStep() {
    if (stepIdx >= STEPS.length) return;
    var p = STEPS[stepIdx];
    recent = {};
    for (var m = p * 2; m <= 100; m += p) {
      if (!eliminated[m]) { eliminated[m] = true; recent[m] = true; }
    }
    stepIdx++;
  }
  function sieveMessage() {
    if (stepIdx >= STEPS.length) {
      return "2, 3, 5, 7의 배수를 모두 지웠습니다. 남은 수가 소수 — 100 이하의 소수는 모두 25개입니다.";
    }
    return "다음은 " + STEPS[stepIdx] + "의 배수를 지울 차례입니다. (" + STEPS[stepIdx] + "는 소수라서 남깁니다)";
  }
  stepBtn.addEventListener("click", function () {
    doStep();
    sfx("pop", { pitch: 0.9 + stepIdx * 0.08 });
    sieveMsg.textContent = sieveMessage();
    renderSieve();
    if (selected !== null) updateCellInfo();
  });
  resetBtn.addEventListener("click", function () {
    sfx("click");
    stepIdx = 0; eliminated = {}; recent = {}; selected = null; cellRevealed = false;
    sieveMsg.textContent = "처음 상태로 돌아왔습니다. 먼저 2의 배수를 지워 보세요.";
    cellInfo.textContent = CELL_DEFAULT;
    updateCellInfo();
    renderSieve();
  });
  allBtn.addEventListener("click", function () {
    while (stepIdx < STEPS.length) doStep();
    sfx("chime");
    sieveMsg.textContent = sieveMessage();
    renderSieve();
    if (selected !== null) updateCellInfo();
  });
  grid.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-n]");
    if (!b) return;
    selected = parseInt(b.getAttribute("data-n"), 10);
    /* 셀을 새로 고르면 판정은 다시 가려진다(교사가 확인 버튼을 눌러야 보임). */
    cellRevealed = false;
    sfx("tick");              /* 선택만 — 정답 여부와 무관한 같은 소리 */
    updateCellInfo();
    renderSieve();
  });
  cellRevealBtn.addEventListener("click", function () {
    if (selected === null) return;
    cellRevealed = !cellRevealed;
    if (cellRevealed) sfx("reveal"); else sfx("click");
    updateCellInfo();
  });
  function applyMaskA11y() {
    if (masked) {
      candCountEl.setAttribute("aria-hidden", "true");
      sieveMsg.setAttribute("aria-live", "off");
      sieveMsg.setAttribute("aria-hidden", "true");
    } else {
      candCountEl.removeAttribute("aria-hidden");
      sieveMsg.setAttribute("aria-live", "polite");
      sieveMsg.removeAttribute("aria-hidden");
    }
  }
  maskBtn.addEventListener("click", function () {
    sfx("click");
    masked = !masked;
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 판정·답 보이기" : "🙈 판정·답 가리기";
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    applyMaskA11y();
  });
  renderSieve();

  /* ══════════════ ② 소인수분해 ══════════════ */
  var pfInput = document.getElementById("pfInput");
  var pfLadder = document.getElementById("pfLadder");
  var pfResult = document.getElementById("pfResult");
  var pfDivisors = document.getElementById("pfDivisors");
  var pfMsg = document.getElementById("pfMsg");
  var pfPresets = document.getElementById("pfPresets");

  function updatePF() {
    var raw = pfInput.value;
    var n = Number(raw);
    if (raw === "" || !isFinite(n) || Math.floor(n) !== n || n < 2 || n > 9999) {
      pfLadder.innerHTML = "";
      pfResult.textContent = "2 이상 9999 이하의 자연수를 넣어 주세요.";
      pfDivisors.textContent = "";
      pfMsg.textContent = "자연수만 입력할 수 있습니다.";
      pfMsg.classList.add("err");
      return;
    }
    pfMsg.classList.remove("err");
    var f = factorize(n);
    var m = n, chips = [];
    while (m > 1) {
      var p = smallestPrimeFactor(m);
      var q = m / p;
      if (q === 1) chips.push('<span>' + m + " ÷ " + p + " = <b>1</b></span>");
      else chips.push('<span>' + m + " ÷ " + p + " = <b>" + q + "</b></span>");
      m = q;
    }
    pfLadder.innerHTML = chips.join("");
    pfResult.innerHTML = n + " = " + factHTML(f);
    if (f.length === 1 && f[0][1] === 1) {
      pfDivisors.textContent = "약수의 개수: 2개 (1과 " + n + ")";
      pfMsg.textContent = n + josaEun(n) + " 소수입니다. 1과 자기 자신 외에는 나누어떨어지는 수가 없습니다.";
    } else {
      var pairs = f.map(function (pe) { return "(" + pe[1] + "+1)"; }).join(" × ");
      pfDivisors.innerHTML = "약수의 개수: " + pairs + " = <b>" + divisorCount(f) + "개</b>";
      var hasOne = f.some(function (pe) { return pe[1] === 1; });
      pfMsg.textContent = hasOne
        ? "지수가 1인 소인수는 보통 지수를 생략하고 씁니다. (예: 3¹ → 3)"
        : "모든 소인수의 지수를 지수 자리에 적었습니다.";
    }
  }
  pfInput.addEventListener("input", updatePF);
  pfInput.addEventListener("change", function () {
    var n = Number(pfInput.value);
    if (pfInput.value !== "" && isFinite(n) && Math.floor(n) === n && n >= 2 && n <= 9999) sfx("tick");
    else sfx("wrong");
  });
  pfPresets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-v]");
    if (!b) return;
    sfx("pop");
    pfInput.value = b.getAttribute("data-v");
    Array.prototype.forEach.call(pfPresets.querySelectorAll("button"), function (x) {
      x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    updatePF();
  });
  updatePF();

  /* ══════════════ ③ 최대공약수·최소공배수 ══════════════ */
  var numA = document.getElementById("numA");
  var numB = document.getElementById("numB");
  var glA = document.getElementById("glA");
  var glB = document.getElementById("glB");
  var glGcd = document.getElementById("glGcd");
  var glLcm = document.getElementById("glLcm");
  var glFormula = document.getElementById("glFormula");
  var glMsg = document.getElementById("glMsg");
  var glPresets = document.getElementById("glPresets");

  function expMap(f) {
    var m = {};
    f.forEach(function (pe) { m[pe[0]] = pe[1]; });
    return m;
  }
  function updateGL() {
    var ra = numA.value, rb = numB.value;
    var a = Number(ra), b = Number(rb);
    function ok(v, r) { return r !== "" && isFinite(v) && Math.floor(v) === v && v >= 2 && v <= 9999; }
    if (!ok(a, ra) || !ok(b, rb)) {
      glA.textContent = "—"; glB.textContent = "—"; glGcd.textContent = "—"; glLcm.textContent = "—";
      glFormula.textContent = "2 이상 9999 이하의 자연수 두 개를 넣어 주세요.";
      glMsg.textContent = "자연수만 입력할 수 있습니다.";
      glMsg.classList.add("err");
      return;
    }
    glMsg.classList.remove("err");
    var fA = factorize(a), fB = factorize(b);
    var eA = expMap(fA), eB = expMap(fB);
    var keys = Object.keys(eA).concat(Object.keys(eB)).map(Number).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort(function (x, y) { return x - y; });
    var gcdF = [], lcmF = [], gcd = 1, lcm = 1;
    keys.forEach(function (p) {
      var ea = eA[p] || 0, eb = eB[p] || 0;
      var mn = Math.min(ea, eb), mx = Math.max(ea, eb);
      if (mn > 0) { gcdF.push([p, mn]); gcd *= Math.pow(p, mn); }
      lcmF.push([p, mx]); lcm *= Math.pow(p, mx);
    });
    glA.innerHTML = a + " = " + factHTML(fA);
    glB.innerHTML = b + " = " + factHTML(fB);
    glGcd.textContent = String(gcd);
    glLcm.textContent = String(lcm);
    var f1 = gcd === 1 ? "최대공약수 = 1 (공통인 소인수가 없습니다)" : "최대공약수 = " + factHTML(gcdF) + " = " + gcd;
    var f2 = "최소공배수 = " + factHTML(lcmF) + " = " + lcm;
    glFormula.innerHTML = f1 + "<br>" + f2;
    glMsg.textContent = gcd === 1
      ? "두 수는 서로소입니다 (최대공약수가 1). 그래도 최소공배수는 " + lcm + "입니다."
      : "확인: 최대공약수 × 최소공배수 = " + gcd + " × " + lcm + " = " + (gcd * lcm) + " = " + a + " × " + b + " ✓";
  }
  numA.addEventListener("input", updateGL);
  numB.addEventListener("input", updateGL);
  numA.addEventListener("change", function () { var n = Number(numA.value); if (isFinite(n) && Math.floor(n) === n && n >= 2 && n <= 9999) sfx("tick"); else sfx("wrong"); });
  numB.addEventListener("change", function () { var n = Number(numB.value); if (isFinite(n) && Math.floor(n) === n && n >= 2 && n <= 9999) sfx("tick"); else sfx("wrong"); });
  glPresets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-a]");
    if (!b) return;
    sfx("pop");
    numA.value = b.getAttribute("data-a");
    numB.value = b.getAttribute("data-b");
    Array.prototype.forEach.call(glPresets.querySelectorAll("button"), function (x) {
      x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    updateGL();
  });
  updateGL();
})();
