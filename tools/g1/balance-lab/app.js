/* 일차방정식 저울 — 중1 도구 */
(function () {
  "use strict";

  var PRESETS = [
    { L: { x: 3, u: 2 }, R: { x: 1, u: 8 } },
    { L: { x: 2, u: 5 }, R: { x: 0, u: 13 } },
    { L: { x: 4, u: 1 }, R: { x: 1, u: 10 } },
    { L: { x: 5, u: 4 }, R: { x: 2, u: 19 } },
    { L: { x: 6, u: 0 }, R: { x: 2, u: 16 } },
    { L: { x: 7, u: 2 }, R: { x: 3, u: 14 } }
  ];

  var eqPreset = document.getElementById("eqPreset");
  var eqBig = document.getElementById("eqBig");
  var leftChips = document.getElementById("leftChips");
  var rightChips = document.getElementById("rightChips");
  var leftCount = document.getElementById("leftCount");
  var rightCount = document.getElementById("rightCount");
  var solveMsg = document.getElementById("solveMsg");
  var stepsList = document.getElementById("stepsList");
  var stepsEmpty = document.getElementById("stepsEmpty");
  var opRemoveX = document.getElementById("opRemoveX");
  var opRemoveU = document.getElementById("opRemoveU");
  var opDivide = document.getElementById("opDivide");
  var opWrongL = document.getElementById("opWrongL");
  var opWrongR = document.getElementById("opWrongR");
  var beam = document.getElementById("beam");
  var leftPan = document.getElementById("leftPan");
  var rightPan = document.getElementById("rightPan");
  var undoBtn = document.getElementById("undoBtn");
  var resetBtn = document.getElementById("resetBtn");
  var maskBtn = document.getElementById("maskBtn");
  var checkRange = document.getElementById("checkRange");
  var checkOut = document.getElementById("checkOut");
  var chkL = document.getElementById("chkL");
  var chkR = document.getElementById("chkR");
  var chkVerdict = document.getElementById("chkVerdict");
  var chkFormula = document.getElementById("chkFormula");

  var L = null, R = null, orig = null;
  var history = [], stepsLog = [];
  var tilt = null;        /* null = 평형 유지 · "L" = 왼쪽이 가벼워 위로 · "R" = 오른쪽이 가벼워 위로 (등식 깨짐) */
  var lastCheckVal = parseFloat(checkRange.value);

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  function clone(s) { return { x: s.x, u: s.u }; }
  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }
  function sideStr(s) {
    var parts = [];
    if (s.x > 0) parts.push(s.x === 1 ? "x" : s.x + "x");
    if (s.u > 0) parts.push(String(s.u));
    return parts.join(" + ") || "0";
  }
  function eqStr() { return sideStr(L) + " = " + sideStr(R); }
  function solution() {
    if (tilt !== null) return null;
    if (L.x === 1 && L.u === 0 && R.x === 0) return R.u;
    if (R.x === 1 && R.u === 0 && L.x === 0) return L.u;
    return null;
  }
  function canRemoveX() { return tilt === null && L.x > 0 && R.x > 0 && solution() === null; }
  function commonUnits() { return Math.min(L.u, R.u); }
  function divInfo() {
    if (tilt !== null) return null;
    if (solution() !== null) return null;
    if (L.x > 1 && L.u === 0 && R.x === 0 && R.u % L.x === 0) return { side: "L", k: L.x };
    if (R.x > 1 && R.u === 0 && L.x === 0 && L.u % R.x === 0) return { side: "R", k: R.x };
    return null;
  }

  function chipsHTML(s, side) {
    var html = "";
    for (var i = 0; i < s.x; i++) html += '<span class="xbox" title="x 상자">x</span>';
    for (var j = 0; j < s.u; j++) html += '<span class="unitwt" title="1짜리 추">1</span>';
    if (!html) html = '<span class="empty">' + (side === "L" ? "왼쪽" : "오른쪽") + " 접시가 비어 있어요</span>";
    return html;
  }
  function countText(s) {
    var p = [];
    if (s.x) p.push("x " + s.x + "개");
    if (s.u) p.push("추 " + s.u + "개");
    return p.join(" · ") || "비어 있음";
  }

  function render() {
    eqBig.textContent = eqStr();
    leftChips.innerHTML = chipsHTML(L, "L");
    rightChips.innerHTML = chipsHTML(R, "R");
    leftCount.textContent = countText(L);
    rightCount.textContent = countText(R);

    var sol = solution();
    var kU = commonUnits();
    var di = divInfo();

    opRemoveX.disabled = !canRemoveX();
    opRemoveU.disabled = !(tilt === null && kU > 0 && sol === null);
    opRemoveU.textContent = kU > 0 ? "1짜리 추 양변에서 " + kU + "개씩 덜어내기" : "1짜리 추 양변에서 덜어내기";
    opDivide.disabled = !di;
    opDivide.textContent = di ? "양변을 " + di.k + "로 나누기" : "양변을 나누기";
    undoBtn.disabled = history.length === 0;

    /* 저울 기울기·평형 표시 */
    beam.classList.toggle("tilt-l", tilt === "L");
    beam.classList.toggle("tilt-r", tilt === "R");
    beam.classList.toggle("balanced", sol !== null);
    leftPan.classList.toggle("tilt", tilt === "L");
    rightPan.classList.toggle("tilt", tilt === "R");
    /* 틀린 조작 버튼: 기울었거나 해를 찾은 뒤에는 잠시 막는다 */
    opWrongL.disabled = tilt !== null || sol !== null || L.u <= 0;
    opWrongR.disabled = tilt !== null || sol !== null || R.u <= 0;

    if (tilt !== null) {
      solveMsg.classList.remove("hint-ok");
      solveMsg.classList.add("hint-bad");
      solveMsg.textContent = "⚠ 저울이 기울었어요! " + (tilt === "L" ? "왼쪽" : "오른쪽") + "만 바꾸면 등식이 성립하지 않습니다. ↩ 되돌리기로 등식을 되돌린 뒤 양변에 똑같이 해 보세요.";
    } else if (sol !== null) {
      solveMsg.classList.remove("hint-bad");
      solveMsg.textContent = "해를 찾았습니다! x = " + sol + " — 양변의 무게가 같아졌어요. 🎉";
      solveMsg.classList.add("hint-ok");
    } else {
      solveMsg.classList.remove("hint-ok", "hint-bad");
      if (canRemoveX()) solveMsg.textContent = "양변에 함께 있는 x 상자를 하나씩 덜어내 보세요.";
      else if (kU > 0) solveMsg.textContent = "양변에 함께 있는 1짜리 추를 " + kU + "개씩 덜어내 보세요.";
      else if (di) solveMsg.textContent = "x가 한쪽에만 있으니 양변을 " + di.k + "로 나누어 x 하나만 남겨 보세요.";
      else solveMsg.textContent = "더 이상 할 수 있는 조작이 없어요. 처음부터 다시 해 보세요.";
    }

    if (stepsLog.length) {
      stepsEmpty.hidden = true;
      stepsList.innerHTML = stepsLog.map(function (s, i) {
        return '<li><span class="no">' + (i + 1) + "</span><span>" + s.text + " → <b>" + s.eq + "</b></span></li>";
      }).join("");
    } else {
      stepsEmpty.hidden = false;
      stepsList.innerHTML = "";
    }
  }

  function snapshot() {
    history.push({ L: clone(L), R: clone(R), tilt: tilt });
  }
  function pushStep(text) {
    stepsLog.push({ text: text, eq: eqStr() });
  }

  opRemoveX.addEventListener("click", function () {
    if (!canRemoveX()) return;
    snapshot();
    L.x -= 1; R.x -= 1;
    pushStep("양변에서 x 상자 1개씩 덜어냄");
    render();
    if (solution() !== null) sfx("win"); else sfx("pop");
  });
  opRemoveU.addEventListener("click", function () {
    var k = commonUnits();
    if (tilt !== null || k <= 0 || solution() !== null) return;
    snapshot();
    L.u -= k; R.u -= k;
    pushStep("양변에서 1짜리 추 " + k + "개씩 덜어냄");
    render();
    if (solution() !== null) sfx("win"); else sfx("pop");
  });
  opDivide.addEventListener("click", function () {
    var di = divInfo();
    if (!di) return;
    snapshot();
    if (di.side === "L") { L.x = 1; R.u = R.u / di.k; }
    else { R.x = 1; L.u = L.u / di.k; }
    pushStep("양변을 " + di.k + "로 나눔");
    render();
    if (solution() !== null) sfx("win"); else sfx("pop");
  });

  /* 틀린 조작: 한쪽 접시에서만 1짜리 추를 덜어 저울이 기울고 등식이 깨지는 것을 보여 준다 */
  function doWrong(side) {
    if (tilt !== null || solution() !== null) return;
    if (side === "L" && L.u <= 0) return;
    if (side === "R" && R.u <= 0) return;
    snapshot();
    if (side === "L") { L.u -= 1; tilt = "L"; pushStep("❌ 왼쪽에서만 1짜리 추 1개를 덜어냄 — 등식이 깨짐"); }
    else { R.u -= 1; tilt = "R"; pushStep("❌ 오른쪽에서만 1짜리 추 1개를 덜어냄 — 등식이 깨짐"); }
    render();
    sfx("wrong");
  }
  opWrongL.addEventListener("click", function () { doWrong("L"); });
  opWrongR.addEventListener("click", function () { doWrong("R"); });

  undoBtn.addEventListener("click", function () {
    if (!history.length) return;
    sfx("click");
    var prev = history.pop();
    L = prev.L; R = prev.R; tilt = prev.tilt == null ? null : prev.tilt;
    stepsLog.pop();
    render();
  });

  function loadPreset(idx) {
    var p = PRESETS[idx] || PRESETS[0];
    L = clone(p.L); R = clone(p.R);
    orig = { L: clone(p.L), R: clone(p.R) };
    history = []; stepsLog = []; tilt = null;
    render();
    updateCheck();
  }
  function resetCurrent() {
    L = clone(orig.L); R = clone(orig.R);
    history = []; stepsLog = []; tilt = null;
    render();
  }
  eqPreset.addEventListener("change", function () { sfx("click"); loadPreset(parseInt(eqPreset.value, 10)); });
  resetBtn.addEventListener("click", function () { sfx("click"); resetCurrent(); });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    var on = maskBtn.getAttribute("aria-pressed") !== "true";
    maskBtn.setAttribute("aria-pressed", on ? "true" : "false");
    maskBtn.textContent = on ? "👁 풀이·해 보이기" : "🙈 풀이·해 가리기";
    if (window.ToolMask) ToolMask.set(on); else document.body.classList.toggle("masked", on);
  });

  /* ── x 값 넣어 확인하기 ─────────────────────────────── */
  function tx(t) { return t < 0 ? "(" + fmt(t) + ")" : fmt(t); }
  function sideExpr(s, t) {
    if (s.x > 0 && s.u > 0) return s.x + "×" + tx(t) + " + " + s.u;
    if (s.x > 0) return s.x + "×" + tx(t);
    return String(s.u);
  }
  function updateCheck() {
    var t = parseFloat(checkRange.value);
    checkOut.textContent = fmt(t);
    var lv = orig.L.x * t + orig.L.u;
    var rv = orig.R.x * t + orig.R.u;
    chkL.textContent = fmt(lv);
    chkR.textContent = fmt(rv);
    var stat = chkVerdict.closest(".stat");
    var changed = t !== lastCheckVal;
    lastCheckVal = t;
    if (Math.abs(lv - rv) < 1e-9) {
      if (changed) sfx("correct");
      chkVerdict.textContent = "평형 ✓";
      stat.className = "stat good";
      chkFormula.textContent = "x = " + fmt(t) + ": 왼쪽 = " + sideExpr(orig.L, t) + " = " + fmt(lv) +
        ", 오른쪽 = " + sideExpr(orig.R, t) + " = " + fmt(rv) + " → 같습니다! x = " + fmt(t) + "가 이 방정식의 해입니다.";
    } else {
      if (changed) sfx("tick", { pitch: 0.85 + ((t + 5) / 15) * 0.3, vol: 0.7 });
      chkVerdict.textContent = lv < rv ? "왼쪽 < 오른쪽" : "왼쪽 > 오른쪽";
      stat.className = "stat warn";
      chkFormula.textContent = "x = " + fmt(t) + ": 왼쪽 = " + sideExpr(orig.L, t) + " = " + fmt(lv) +
        ", 오른쪽 = " + sideExpr(orig.R, t) + " = " + fmt(rv) + " → " + (lv < rv ? "왼쪽이 더 작습니다." : "왼쪽이 더 큽니다.") + " 아직 평형이 아니에요.";
    }
  }
  checkRange.addEventListener("input", updateCheck);

  loadPreset(0);
})();
