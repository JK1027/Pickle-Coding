/* 진법 변환 실험기 — 공통 도구 */
(function () {
  "use strict";

  var decInput = document.getElementById("decInput");
  var decRange = document.getElementById("decRange");
  var decOut = document.getElementById("decOut");
  var baseSelect = document.getElementById("baseSelect");
  var baseInput = document.getElementById("baseInput");
  var inputMsg = document.getElementById("inputMsg");
  var presets = document.getElementById("presets");
  var bitsBox = document.getElementById("bits");
  var out10 = document.getElementById("out10");
  var out2 = document.getElementById("out2");
  var out8 = document.getElementById("out8");
  var out16 = document.getElementById("out16");
  var placeFormula = document.getElementById("placeFormula");
  var divisions = document.getElementById("divisions");
  var divResult = document.getElementById("divResult");

  var PLACES = [512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  var MSG_DEFAULT = "입력한 진법에 맞는 수를 넣으면 바로 바뀝니다. (16진법은 A~F 사용)";
  var value = 182;

  function supNum(n) {
    return String(n).split("").map(function (d) { return SUP[+d]; }).join("");
  }
  function group2(s) {
    return s.replace(/\B(?=(\d{4})+(?!\d))/g, " ");
  }
  function formatInBase(v, base) {
    return v.toString(base).toUpperCase();
  }
  function parseBase(s, base) {
    if (!s) return null;
    var re = base === 2 ? /^[01]+$/ : base === 8 ? /^[0-7]+$/ : base === 10 ? /^[0-9]+$/ : /^[0-9a-fA-F]+$/;
    if (!re.test(s)) return null;
    return parseInt(s, base);
  }
  function digitRule(base) {
    if (base === 2) return "2진법에는 0과 1만 씁니다.";
    if (base === 8) return "8진법에는 0~7만 씁니다.";
    if (base === 10) return "10진법에는 0~9만 씁니다.";
    return "16진법에는 0~9와 A~F만 씁니다.";
  }

  function buildBits() {
    bitsBox.innerHTML = PLACES.map(function (pl) {
      var exp = Math.round(Math.log(pl) / Math.log(2));
      return '<button type="button" class="bit" data-place="' + pl + '" aria-pressed="false" aria-label="2의 ' + exp + '제곱 자리, ' + pl + '">' +
        '<small>2' + supNum(exp) + ' = ' + pl + '</small><b>0</b></button>';
    }).join("");
  }

  function setPresetPressed(btn) {
    Array.prototype.forEach.call(presets.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
  }

  function msg(text, isErr) {
    inputMsg.textContent = text;
    inputMsg.classList.toggle("err", !!isErr);
  }

  function update(skipEl) {
    /* 입력 칸 동기화 */
    if (skipEl !== decInput) decInput.value = value;
    if (skipEl !== decRange) decRange.value = value;
    decOut.textContent = String(value);

    var bin = value.toString(2);
    var binGrouped = group2(bin);
    out10.innerHTML = String(value);
    out2.innerHTML = binGrouped + '<span class="sub">₂</span>';
    out8.innerHTML = value.toString(8) + '<span class="sub">₈</span>';
    out16.innerHTML = value.toString(16).toUpperCase() + '<span class="sub">₁₆</span>';

    /* 비트 버튼 */
    Array.prototype.forEach.call(bitsBox.querySelectorAll(".bit"), function (btn) {
      var pl = parseInt(btn.getAttribute("data-place"), 10);
      var on = (value & pl) !== 0;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.querySelector("b").textContent = on ? "1" : "0";
    });

    /* 자릿값의 합 */
    if (value === 0) {
      placeFormula.textContent = "0 = 켜진 비트가 없습니다. 모든 자릿값이 0이에요.";
    } else {
      var terms = [], sums = [];
      for (var i = 0; i < PLACES.length; i++) {
        var pl = PLACES[i];
        if (value & pl) {
          terms.push("1×" + pl);
          sums.push(String(pl));
        }
      }
      // 큰 자리부터: 0×인 자리도 보여 주되 0은 생략
      placeFormula.textContent = value + " = " + terms.join(" + ") + " = " + sums.join(" + ") + " = " + value;
    }

    /* 2로 나누는 과정 */
    if (value === 0) {
      divisions.innerHTML = '<span class="divided">0은 2로 나누어도 몫과 나머지가 모두 0</span>';
      divResult.textContent = "0₁₀ = 0₂";
    } else {
      var n = value, chips = [], remainders = [];
      while (n > 0) {
        var q = Math.floor(n / 2), r = n % 2;
        chips.push('<span class="divided">' + n + " ÷ 2 = " + q + " <b>… " + r + "</b></span>");
        remainders.push(r);
        n = q;
      }
      var binRev = remainders.slice().reverse().join("");
      divisions.innerHTML = chips.join("");
      divResult.textContent = "나머지를 마지막 몫부터 거꾸로 읽으면 " + value + "₁₀ = " + binRev + "₂";
    }

    /* 다른 진법 직접 입력 칸 */
    var base = parseInt(baseSelect.value, 10);
    if (skipEl !== baseInput) baseInput.value = formatInBase(value, base);
    if (skipEl !== baseInput) msg(MSG_DEFAULT, false);
  }

  decInput.addEventListener("input", function () {
    if (decInput.value === "") return;
    var n = Math.floor(Number(decInput.value));
    if (!isFinite(n)) return;
    if (n < 0) n = 0;
    if (n > 1023) n = 1023;
    value = n;
    setPresetPressed(null);
    update(decInput);
  });
  decInput.addEventListener("blur", function () { decInput.value = value; });

  decRange.addEventListener("input", function () {
    value = parseInt(decRange.value, 10);
    setPresetPressed(null);
    update(decRange);
  });

  baseSelect.addEventListener("change", function () {
    baseInput.value = formatInBase(value, parseInt(baseSelect.value, 10));
    msg(MSG_DEFAULT, false);
  });

  baseInput.addEventListener("input", function () {
    var base = parseInt(baseSelect.value, 10);
    var raw = baseInput.value.trim().replace(/\s+/g, "");
    if (!raw) { msg("수를 입력하면 그 진법으로 읽어 바꿔 줍니다.", false); return; }
    var parsed = parseBase(raw, base);
    if (parsed === null) { msg(digitRule(base), true); return; }
    if (parsed > 1023) { msg("0 ~ 1023 사이의 수만 다룹니다. 더 작은 수를 넣어 보세요.", true); return; }
    value = parsed;
    setPresetPressed(null);
    update(baseInput);
    msg(raw.toUpperCase() + " (" + base + "진법) → " + value + " (10진법)", false);
  });
  baseInput.addEventListener("blur", function () {
    baseInput.value = formatInBase(value, parseInt(baseSelect.value, 10));
    msg(MSG_DEFAULT, false);
  });
  baseInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); baseInput.blur(); }
  });

  presets.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-v]");
    if (!btn) return;
    value = parseInt(btn.getAttribute("data-v"), 10);
    setPresetPressed(btn);
    update();
  });

  bitsBox.addEventListener("click", function (e) {
    var btn = e.target.closest(".bit");
    if (!btn) return;
    var pl = parseInt(btn.getAttribute("data-place"), 10);
    if (value & pl) value -= pl; else value += pl;
    setPresetPressed(null);
    update();
  });

  buildBits();
  update();
})();
