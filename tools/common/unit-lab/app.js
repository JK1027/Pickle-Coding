/* 단위 변환 실험기 — 공통 도구 */
(function () {
  "use strict";

  var CATS = {
    length: {
      label: "길이", anchor: "m",
      units: [
        { id: "mm", sym: "mm", name: "밀리미터", factor: 0.001 },
        { id: "cm", sym: "cm", name: "센티미터", factor: 0.01 },
        { id: "m", sym: "m", name: "미터", factor: 1 },
        { id: "km", sym: "km", name: "킬로미터", factor: 1000 }
      ],
      presets: [{ v: 3.5, u: "km" }, { v: 1, u: "m" }, { v: 250, u: "cm" }],
      note: "기준 관계: 1 km = 1000 m, 1 m = 100 cm = 1000 mm"
    },
    mass: {
      label: "질량", anchor: "kg",
      units: [
        { id: "mg", sym: "mg", name: "밀리그램", factor: 0.001 },
        { id: "g", sym: "g", name: "그램", factor: 1 },
        { id: "kg", sym: "kg", name: "킬로그램", factor: 1000 },
        { id: "t", sym: "t", name: "톤", factor: 1000000 }
      ],
      presets: [{ v: 500, u: "g" }, { v: 1, u: "kg" }, { v: 2, u: "t" }],
      note: "기준 관계: 1 t = 1000 kg, 1 kg = 1000 g = 1,000,000 mg"
    },
    area: {
      label: "넓이", anchor: "m2",
      units: [
        { id: "cm2", sym: "cm²", name: "제곱센티미터", factor: 0.0001 },
        { id: "m2", sym: "m²", name: "제곱미터", factor: 1 },
        { id: "a", sym: "a", name: "아르", factor: 100 },
        { id: "ha", sym: "ha", name: "헥타르", factor: 10000 },
        { id: "km2", sym: "km²", name: "제곱킬로미터", factor: 1000000 }
      ],
      presets: [{ v: 1, u: "a" }, { v: 1, u: "m2" }, { v: 1, u: "ha" }],
      note: "기준 관계: 1 km² = 1,000,000 m², 1 ha = 10,000 m², 1 a = 100 m², 1 m² = 10,000 cm²"
    },
    volume: {
      label: "부피", anchor: "L",
      units: [
        { id: "mL", sym: "mL", name: "밀리리터", factor: 0.001 },
        { id: "L", sym: "L", name: "리터", factor: 1 },
        { id: "m3", sym: "m³", name: "세제곱미터", factor: 1000 }
      ],
      presets: [{ v: 500, u: "mL" }, { v: 1, u: "L" }, { v: 1, u: "m3" }],
      note: "기준 관계: 1 m³ = 1000 L, 1 L = 1000 mL = 1000 cm³"
    },
    speed: {
      label: "속력", anchor: "ms",
      units: [
        { id: "ms", sym: "m/s", name: "미터 매 초", factor: 1 },
        { id: "kmh", sym: "km/h", name: "킬로미터 매 시", factor: 5 / 18 }
      ],
      presets: [{ v: 36, u: "kmh" }, { v: 1, u: "ms" }, { v: 72, u: "kmh" }],
      note: "기준 관계: 1 m/s = 3.6 km/h, 1 km/h = 5/18 m/s ≈ 0.2778 m/s"
    }
  };

  var catSeg = document.getElementById("catSeg");
  var unitValue = document.getElementById("unitValue");
  var unitFrom = document.getElementById("unitFrom");
  var presetsEl = document.getElementById("presets");
  var unitRows = document.getElementById("unitRows");
  var mainFormula = document.getElementById("mainFormula");
  var catNote = document.getElementById("catNote");
  var unitHint = document.getElementById("unitHint");

  var catKey = "length";
  var LS_KEY = "pickle-unit-lab";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  function saveState() {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify({ cat: catKey, value: unitValue.value, unit: unitFrom.value }));
    } catch (e) {}
  }
  /* 마지막으로 보던 분류·값·단위를 기억한다 */
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o || !CATS[o.cat]) return false;
      catKey = o.cat;
      Array.prototype.forEach.call(catSeg.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-cat") === catKey ? "true" : "false");
      });
      var c = cat();
      buildUnits();
      buildPresets();
      var exists = false;
      c.units.forEach(function (u) { if (u.id === o.unit) exists = true; });
      unitFrom.value = exists ? o.unit : c.presets[0].u;
      var v = parseFloat(o.value);
      unitValue.value = (o.value !== "" && o.value != null && isFinite(v)) ? o.value : c.presets[0].v;
      catNote.textContent = c.note;
      Array.prototype.forEach.call(presetsEl.querySelectorAll("button"), function (b) {
        var same = parseFloat(b.getAttribute("data-v")) === parseFloat(unitValue.value) && b.getAttribute("data-u") === unitFrom.value;
        b.setAttribute("aria-pressed", same ? "true" : "false");
      });
      return true;
    } catch (e) { return false; }
  }

  function fmtNum(x) {
    if (!isFinite(x)) return "—";
    if (x === 0) return "0";
    var a = Math.abs(x);
    if (Number.isInteger(x) && a < 1e15) return x.toLocaleString("ko-KR");
    var p = Number(x.toPrecision(10));
    if (a < 1e-6) return p.toExponential(3);
    return p.toLocaleString("ko-KR", { maximumFractionDigits: 10 });
  }

  function ratioText(from, to) {
    var r = from.factor / to.factor;
    if (Math.abs(r - 1) < 1e-12) return "그대로";
    if (r > 1) {
      if (Math.abs(r - Math.round(r)) < 1e-9) return "× " + Math.round(r).toLocaleString("ko-KR");
      return "× " + fmtNum(r);
    }
    var inv = 1 / r;
    if (Math.abs(inv - Math.round(inv)) < 1e-9) return "÷ " + Math.round(inv).toLocaleString("ko-KR");
    return "÷ " + fmtNum(inv);
  }

  function cat() { return CATS[catKey]; }
  function findUnit(id) {
    var u = null;
    cat().units.forEach(function (x) { if (x.id === id) u = x; });
    return u || cat().units[0];
  }

  function buildUnits() {
    var c = cat();
    unitFrom.innerHTML = c.units.map(function (u) {
      return '<option value="' + u.id + '">' + u.sym + " (" + u.name + ")</option>";
    }).join("");
    unitFrom.value = c.units[0].id;
  }

  function buildPresets() {
    presetsEl.innerHTML = cat().presets.map(function (p, i) {
      var u = findUnit(p.u);
      return '<button type="button" data-v="' + p.v + '" data-u="' + p.u + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + p.v + " " + u.sym + "</button>";
    }).join("");
  }

  function selectCat(key) {
    catKey = key;
    Array.prototype.forEach.call(catSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-cat") === key ? "true" : "false");
    });
    var c = cat();
    buildUnits();
    buildPresets();
    /* 첫 예시 값으로 맞춤 */
    var p0 = c.presets[0];
    unitValue.value = p0.v;
    unitFrom.value = p0.u;
    catNote.textContent = c.note;
    update();
  }

  function update() {
    saveState();
    var c = cat();
    var from = findUnit(unitFrom.value);
    var raw = unitValue.value;
    var val = raw === "" ? NaN : Number(raw);
    var valid = isFinite(val);

    if (!valid) {
      mainFormula.textContent = "값을 입력하면 단위를 바꿔 줍니다.";
      unitRows.innerHTML = c.units.map(function (u) {
        return '<tr><td class="unitcell">' + u.sym + '<span class="unit-sym">' + u.name + "</span></td><td class=\"num\">—</td><td class=\"how\">—</td></tr>";
      }).join("");
      return;
    }

    var base = val * from.factor;
    unitRows.innerHTML = c.units.map(function (u) {
      var res = base / u.factor;
      var isFrom = u.id === from.id;
      return '<tr>' +
        '<td class="unitcell' + (isFrom ? " from-row" : "") + '">' + u.sym + '<span class="unit-sym">' + u.name + "</span></td>" +
        '<td class="num' + (isFrom ? " from-row" : "") + '">' + fmtNum(res) + " " + u.sym + "</td>" +
        '<td class="how">' + ratioText(from, u) + "</td>" +
        "</tr>";
    }).join("");

    var anchor = findUnit(c.anchor);
    var anchorVal = base / anchor.factor;
    mainFormula.textContent = fmtNum(val) + " " + from.sym + " = " + fmtNum(anchorVal) + " " + anchor.sym;
    unitHint.textContent = "기준 단위 " + anchor.sym + "로 바꾼 값을 거쳐 다른 단위로 계산합니다.";
  }

  catSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-cat]");
    if (!b) return;
    if (b.getAttribute("data-cat") === catKey) return;
    sfx("click");
    selectCat(b.getAttribute("data-cat"));
  });
  unitValue.addEventListener("input", function () {
    Array.prototype.forEach.call(presetsEl.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", "false"); });
    update();
  });
  unitValue.addEventListener("change", function () {
    var v = parseFloat(unitValue.value);
    if (unitValue.value !== "" && !isFinite(v)) sfx("wrong");
    else sfx("tick");
  });
  unitFrom.addEventListener("change", function () {
    sfx("click");
    /* 예시 버튼 강조 해제 */
    Array.prototype.forEach.call(presetsEl.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", "false"); });
    update();
  });
  presetsEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-v]");
    if (!b) return;
    sfx("pop");
    unitValue.value = b.getAttribute("data-v");
    unitFrom.value = b.getAttribute("data-u");
    Array.prototype.forEach.call(presetsEl.querySelectorAll("button"), function (x) {
      x.setAttribute("aria-pressed", x === b ? "true" : "false");
    });
    update();
  });

  if (!loadState()) selectCat("length"); else update();
})();
