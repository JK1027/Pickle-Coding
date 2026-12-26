/* 정수와 유리수 수직선 연산기 — 중1 2단원 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("nlSvg");
  var modeSeg = document.getElementById("modeSeg");
  var addSubBox = document.getElementById("addSubBox");
  var singleBox = document.getElementById("singleBox");
  var aRange = document.getElementById("aRange"), aOut = document.getElementById("aOut");
  var aRange2 = document.getElementById("aRange2"), aOut2 = document.getElementById("aOut2");
  var singleHint = document.getElementById("singleHint");
  var opSeg = document.getElementById("opSeg");
  var bRange = document.getElementById("bRange"), bOut = document.getElementById("bOut");
  var exSeg = document.getElementById("exSeg");
  var maskBtn = document.getElementById("maskBtn");
  var resetBtn = document.getElementById("resetBtn");
  var stageNote = document.getElementById("stageNote");
  var st1l = document.getElementById("st1l"), st1 = document.getElementById("st1");
  var st2l = document.getElementById("st2l"), st2 = document.getElementById("st2");
  var st3l = document.getElementById("st3l"), st3 = document.getElementById("st3");
  var st4l = document.getElementById("st4l"), st4 = document.getElementById("st4");
  var tilesBox = document.getElementById("tilesBox");
  var tilesBody = document.getElementById("tilesBody");
  var tilesNote = document.getElementById("tilesNote");
  var formula = document.getElementById("formula");

  var S = { mode: "addsub", a: 3, b: 5, op: "+", masked: false };

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }
  function tickPitch(v) { return 0.8 + ((v + 10) / 20) * 0.45; }

  function fmtSigned(n) { return n > 0 ? "+" + n : (n < 0 ? "−" + Math.abs(n) : "0"); }
  function fmtNum(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function geom(R) {
    var cx = 360, axisY = 152, halfW = 330;
    var unit = halfW / R;
    return { cx: cx, axisY: axisY, unit: unit, R: R, x: function (v) { return cx + v * unit; } };
  }

  function arrowMarkers() {
    return '<defs>' +
      '<marker id="mkTeal" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#0e9f8e"/></marker>' +
      '<marker id="mkAmber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e07b0c"/></marker>' +
      '<marker id="mkPurple" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7a5cf0"/></marker>' +
      '</defs>';
  }

  function axisPart(g) {
    var R = g.R, y = g.axisY, parts = [];
    var step = R <= 12 ? 1 : 2;
    var xL = g.x(-R), xR = g.x(R);
    parts.push('<line class="axis" x1="' + (xL - 8) + '" y1="' + y + '" x2="' + (xR + 14) + '" y2="' + y + '" marker-end="url(#mkSlate)"/>');
    parts.push('<defs><marker id="mkSlate" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#52657a"/></marker></defs>');
    for (var v = -R; v <= R; v++) {
      var x = g.x(v);
      var major = (v % step === 0);
      parts.push('<line class="tick" x1="' + x.toFixed(1) + '" y1="' + (y - (major ? 6 : 3)) + '" x2="' + x.toFixed(1) + '" y2="' + (y + (major ? 6 : 3)) + '"' + (major ? '' : ' stroke-width="1.2" opacity=".55"') + '/>');
      if (major) {
        parts.push('<text class="tick-label" x="' + x.toFixed(1) + '" y="' + (y + 24) + '" text-anchor="middle">' + fmtNum(v) + '</text>');
      }
    }
    return parts.join("");
  }

  function fmtStr(kind) {
    var s = "(" + fmtSigned(S.a) + ")";
    if (kind === "add") return s + " + (" + fmtSigned(S.b) + ")";
    return s + " − (" + fmtSigned(S.b) + ")";
  }

  function renderAddSub() {
    var a = S.a, b = S.b, res = S.op === "+" ? a + b : a - b;
    var R = Math.min(22, Math.max(12, Math.abs(res) + 2, Math.abs(a) + 2, Math.abs(b) + 2));
    var g = geom(R);
    var y = g.axisY;
    var parts = [arrowMarkers(), axisPart(g)];

    var x0 = g.x(0), xa = g.x(a), xr = g.x(res);

    /* 화살표 1: 0 → a (위쪽 호) */
    if (a !== 0) {
      var midX1 = (x0 + xa) / 2;
      parts.push('<path d="M ' + x0.toFixed(1) + ' ' + y + ' Q ' + midX1.toFixed(1) + ' ' + (y - 104) + ' ' + xa.toFixed(1) + ' ' + y + '" fill="none" stroke="#0e9f8e" stroke-width="4.5" stroke-linecap="round" marker-end="url(#mkTeal)"/>');
      parts.push('<text class="arrow-label mask-hide" x="' + midX1.toFixed(1) + '" y="' + (y - 58) + '" text-anchor="middle" fill="#0b7a6f">' + fmtSigned(a) + '</text>');
    }

    /* 화살표 2: a → 결과 (아래쪽 호) */
    var move = S.op === "+" ? b : -b;
    if (xa !== xr) {
      var midX2 = (xa + xr) / 2;
      parts.push('<path d="M ' + xa.toFixed(1) + ' ' + y + ' Q ' + midX2.toFixed(1) + ' ' + (y + 104) + ' ' + xr.toFixed(1) + ' ' + y + '" fill="none" stroke="#e07b0c" stroke-width="4.5" stroke-linecap="round" marker-end="url(#mkAmber)"/>');
      parts.push('<text class="arrow-label mask-hide" x="' + midX2.toFixed(1) + '" y="' + (y + 76) + '" text-anchor="middle" fill="#a4610a">' + fmtSigned(move) + '</text>');
    }

    /* 시작점·결과점 */
    parts.push('<circle cx="' + x0.toFixed(1) + '" cy="' + y + '" r="5" fill="#334155"/>');
    parts.push('<circle cx="' + xa.toFixed(1) + '" cy="' + y + '" r="6.5" fill="#0e9f8e" stroke="#fff" stroke-width="2.5"/>');
    parts.push('<circle cx="' + xr.toFixed(1) + '" cy="' + y + '" r="6.5" fill="#f59f00" stroke="#fff" stroke-width="2.5"/>');

    svg.setAttribute("viewBox", "0 0 720 300");
    var addAria = "수직선. " + fmtSigned(a) + "에서 " + fmtSigned(move) + "만큼 이동해 " + fmtSigned(res) + "이 되는 모습.";
    if (window.ToolMask) ToolMask.aria(svg, addAria); else svg.setAttribute("aria-label", addAria);
    svg.innerHTML = parts.join("");

    /* 타일 계산 */
    var plus = 0, minus = 0;
    if (a > 0) plus += a; else if (a < 0) minus += -a;
    if (move > 0) plus += move; else if (move < 0) minus += -move;
    var pairs = Math.min(plus, minus);
    var leftPlus = plus - pairs, leftMinus = minus - pairs;

    var h = "";
    h += '<div class="tile-group"><span class="g-label">처음 수</span>';
    if (a === 0) h += '<span class="tile-none">0 — 타일 없음</span>';
    else {
      for (var i = 0; i < Math.abs(a); i++) h += '<span class="tile ' + (a > 0 ? "plus" : "minus") + '">' + (a > 0 ? "+" : "−") + '</span>';
    }
    h += '</div>';

    h += '<div class="tile-group"><span class="g-label">' + (S.op === "+" ? "더하는 수" : "빼는 수의 부호를 바꾼 것") + '</span>';
    if (move === 0) h += '<span class="tile-none">0 — 타일 없음</span>';
    for (var j = 0; j < Math.abs(move); j++) h += '<span class="tile ' + (move > 0 ? "plus" : "minus") + '">' + (move > 0 ? "+" : "−") + '</span>';
    h += '</div>';

    h += '<div class="tile-group"><span class="g-label">0이 되는 짝</span>';
    if (pairs === 0) h += '<span class="tile-none">짝 없음</span>';
    else for (var k = 0; k < pairs; k++) h += '<span class="tile-pair" aria-label="+ 타일과 − 타일 한 쌍은 0"><span class="p">+</span><span class="m">−</span></span>';
    h += '<span class="tile-none" style="margin-left:4px">' + pairs + '쌍 → 0</span></div>';

    h += '<div class="tile-group"><span class="g-label">남은 타일</span>';
    if (leftPlus === 0 && leftMinus === 0) h += '<span class="tile-none">없음 → 결과 0</span>';
    else {
      var cnt = leftPlus > 0 ? leftPlus : leftMinus;
      for (var m = 0; m < cnt; m++) h += '<span class="tile ' + (leftPlus > 0 ? "plus" : "minus") + '">' + (leftPlus > 0 ? "+" : "−") + '</span>';
      h += '<span class="tile-none" style="margin-left:4px">' + (leftPlus > 0 ? "양수" : "음수") + ' ' + cnt + '개</span>';
    }
    h += '</div>';
    tilesBody.innerHTML = h;
    tilesNote.textContent = "＋ 타일과 − 타일은 짝을 지어 0이 됩니다. " + (pairs ? pairs + "쌍이 0이 되었어요." : "이번에는 짝이 없어요.");
    tilesBox.hidden = false;

    /* 읽기값 */
    st1l.textContent = "식"; st1.textContent = fmtStr(S.op === "+" ? "add" : "sub");
    st2l.textContent = "결과"; st2.textContent = fmtSigned(res);
    st3l.textContent = "절댓값"; st3.textContent = "|" + fmtNum(res) + "| = " + Math.abs(res);
    st4l.textContent = "수직선 이동";
    st4.textContent = (a === 0 ? "제자리" : (a > 0 ? "→ " : "← ") + Math.abs(a)) + " · " +
      (move === 0 ? "제자리" : (move > 0 ? "→ " : "← ") + Math.abs(move));

    if (a === 0 && move === 0) {
      stageNote.textContent = "이동이 없습니다. 시작점과 도착점이 모두 0입니다.";
    } else if (a === 0) {
      stageNote.textContent = "첫 화살표는 0에서 출발하므로 길이가 0입니다. 두 번째 화살표(주황)는 0에서 " + fmtSigned(move) + "만큼 이동한 곳까지입니다.";
    } else if (move === 0) {
      stageNote.textContent = "첫 화살표(초록)는 0에서 " + fmtSigned(a) + "까지입니다. 두 번째 화살표는 이동이 0칸이라 그리지 않습니다.";
    } else {
      stageNote.textContent = "첫 화살표(초록)는 0에서 " + fmtSigned(a) + "까지, 두 번째 화살표(주황)는 " + fmtSigned(a) + "에서 " + fmtSigned(move) + "만큼 이동한 곳까지입니다.";
    }

    var text;
    if (S.op === "+") {
      text = fmtStr("add") + " = " + fmtSigned(res) + " — ";
      if (res === 0) {
        text += pairs > 0
          ? "＋ 타일 " + plus + "개와 − 타일 " + minus + "개가 " + pairs + "쌍을 지어 모두 0이 되고 남는 타일이 없습니다."
          : "더할 타일이 하나도 없어 결과가 0입니다.";
      } else if (pairs > 0) {
        text += "＋ 타일 " + plus + "개와 − 타일 " + minus + "개 중 " + pairs + "쌍이 0이 되어, " + (leftPlus > 0 ? "＋" : "−") + " 타일 " + Math.abs(res) + "개가 남습니다.";
      } else {
        text += (leftPlus > 0 ? "＋" : "−") + " 타일 " + Math.abs(res) + "개만 있어 그대로 " + fmtSigned(res) + "입니다.";
      }
    } else {
      var moveDesc = move > 0 ? "오른쪽으로 " + move + "칸" : (move < 0 ? "왼쪽으로 " + (-move) + "칸" : "제자리에서 0칸");
      text = fmtStr("sub") + " = (" + fmtSigned(a) + ") + (" + fmtSigned(-b) + ") = " + fmtSigned(res) + " — 뺄셈은 빼는 수의 부호를 바꾸어 더합니다. 수직선에서는 " + fmtSigned(a) + "에서 " + moveDesc + " 이동합니다.";
      if (res === 0) text += " 결과가 0이므로 부호를 붙이지 않고 0으로 씁니다.";
      else if (pairs > 0) text += " ＋ 타일 " + plus + "개와 − 타일 " + minus + "개 중 " + pairs + "쌍이 0이 되었습니다.";
    }
    if (a === 0) text += " 0에서 출발하면 " + (S.op === "+" ? "더하는 수" : "부호를 바꾼 수") + "가 그대로 결과가 됩니다.";
    formula.innerHTML = '<span class="answer">' + esc(text) + '</span>';
  }

  function renderSign() {
    var a = S.a, opp = -a;
    var R = Math.min(12, Math.max(6, Math.abs(a) + 2));
    var g = geom(R);
    var y = g.axisY;
    var parts = [arrowMarkers(), axisPart(g)];
    var x0 = g.x(0), xa = g.x(a), xo = g.x(opp);

    /* 0 기준 대칭 아치 */
    if (a !== 0) {
      parts.push('<path d="M ' + xa.toFixed(1) + ' ' + (y - 8) + ' Q ' + x0.toFixed(1) + ' ' + (y - 150) + ' ' + xo.toFixed(1) + ' ' + (y - 8) + '" fill="none" stroke="#7a5cf0" stroke-width="3.5" stroke-dasharray="8 6" marker-end="url(#mkPurple)"/>');
      parts.push('<text class="arrow-label mask-hide" x="' + x0.toFixed(1) + '" y="' + (y - 96) + '" text-anchor="middle" fill="#5b3fd0">0을 기준으로 반대쪽 · 같은 거리</text>');
      /* 거리 브래킷 */
      var yb = y + 66;
      var xl = Math.min(xa, xo), xr = Math.max(xa, xo);
      parts.push('<path d="M ' + xl.toFixed(1) + ' ' + (yb - 8) + ' V ' + (yb + 8) + ' M ' + xl.toFixed(1) + ' ' + yb + ' H ' + xr.toFixed(1) + ' M ' + xr.toFixed(1) + ' ' + (yb - 8) + ' V ' + (yb + 8) + '" fill="none" stroke="#64748b" stroke-width="2.5" stroke-linecap="round"/>');
      parts.push('<rect x="' + (x0 - 48).toFixed(1) + '" y="' + (yb + 1) + '" width="96" height="24" rx="8" fill="#f8fffd"/>');
      parts.push('<text class="arrow-label mask-hide" x="' + x0.toFixed(1) + '" y="' + (yb + 19) + '" text-anchor="middle" fill="#33495e" style="font-size:16px">2 × ' + Math.abs(a) + ' = ' + (2 * Math.abs(a)) + '</text>');
    }

    parts.push('<circle cx="' + x0.toFixed(1) + '" cy="' + y + '" r="5" fill="#334155"/>');
    parts.push('<circle cx="' + xa.toFixed(1) + '" cy="' + y + '" r="7" fill="#0e9f8e" stroke="#fff" stroke-width="2.5"/>');
    if (a === 0) {
      parts.push('<text class="pt-label mask-hide" x="' + xa.toFixed(1) + '" y="' + (y - 18) + '" text-anchor="middle" fill="#0b7a6f">a = −a = 0</text>');
    } else {
      parts.push('<circle cx="' + xo.toFixed(1) + '" cy="' + y + '" r="7" fill="#f59f00" stroke="#fff" stroke-width="2.5"/>');
      var ax = a > 0 ? xa + 11 : xa - 11, aAnc = a > 0 ? "start" : "end";
      var ox = opp > 0 ? xo + 11 : xo - 11, oAnc = opp > 0 ? "start" : "end";
      parts.push('<text class="pt-label mask-hide" x="' + ax.toFixed(1) + '" y="' + (y - 8) + '" text-anchor="' + aAnc + '" fill="#0b7a6f">a = ' + fmtSigned(a) + '</text>');
      parts.push('<text class="pt-label mask-hide" x="' + ox.toFixed(1) + '" y="' + (y - 8) + '" text-anchor="' + oAnc + '" fill="#a4610a">−a = ' + fmtSigned(opp) + '</text>');
    }

    svg.setAttribute("viewBox", "0 0 720 300");
    var signAria = "수직선에서 " + fmtSigned(a) + "와 그 반대수 " + fmtSigned(opp) + "가 0을 기준으로 대칭인 모습.";
    if (window.ToolMask) ToolMask.aria(svg, signAria); else svg.setAttribute("aria-label", signAria);
    svg.innerHTML = parts.join("");

    tilesBox.hidden = true;
    st1l.textContent = "수 a"; st1.textContent = fmtSigned(a);
    st2l.textContent = "반대수 −a"; st2.textContent = fmtSigned(opp);
    st3l.textContent = "0까지의 거리"; st3.textContent = Math.abs(a) + "";
    st4l.textContent = "절댓값"; st4.textContent = "|" + fmtNum(a) + "| = " + Math.abs(a);
    stageNote.textContent = "0을 기준으로 반대쪽에 있고 거리가 같은 두 수 " + fmtSigned(a) + "와 " + fmtSigned(opp) + "가 서로 반대수입니다.";
    formula.innerHTML = '<span class="answer">' + esc("−(" + fmtSigned(a) + ") = " + fmtSigned(opp) + " — 부호를 바꾸면 0을 기준으로 반대쪽의 같은 거리에 있는 수가 됩니다. 0의 반대수는 0입니다.") + '</span>';
  }

  function renderAbs() {
    var a = S.a, d = Math.abs(a);
    var R = Math.min(12, Math.max(5, d + 1));
    var g = geom(R);
    var y = g.axisY;
    var parts = [arrowMarkers(), axisPart(g)];
    var x0 = g.x(0), xa = g.x(a);

    var yb = y + 70;
    var xl = Math.min(x0, xa), xr = Math.max(x0, xa);
    if (a !== 0) {
      parts.push('<path d="M ' + xl.toFixed(1) + ' ' + (yb - 9) + ' V ' + (yb + 9) + ' M ' + xl.toFixed(1) + ' ' + yb + ' H ' + xr.toFixed(1) + ' M ' + xr.toFixed(1) + ' ' + (yb - 9) + ' V ' + (yb + 9) + '" fill="none" stroke="#0e9f8e" stroke-width="3" stroke-linecap="round"/>');
      parts.push('<line x1="' + xa.toFixed(1) + '" y1="' + (y + 7) + '" x2="' + xa.toFixed(1) + '" y2="' + (yb - 9) + '" stroke="#0e9f8e" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/>');
      parts.push('<rect x="' + ((x0 + xa) / 2 - 52).toFixed(1) + '" y="' + (yb + 2) + '" width="104" height="26" rx="8" fill="#f8fffd"/>');
      parts.push('<text class="arrow-label mask-hide" x="' + ((x0 + xa) / 2).toFixed(1) + '" y="' + (yb + 21) + '" text-anchor="middle" fill="#0b7a6f">|' + fmtNum(a) + '| = ' + d + '</text>');
    } else {
      parts.push('<text class="pt-label mask-hide" x="' + x0.toFixed(1) + '" y="' + (yb + 18) + '" text-anchor="middle" fill="#0b7a6f">|0| = 0 (거리 0)</text>');
    }
    parts.push('<circle cx="' + x0.toFixed(1) + '" cy="' + y + '" r="5" fill="#334155"/>');
    parts.push('<circle cx="' + xa.toFixed(1) + '" cy="' + y + '" r="7" fill="#0e9f8e" stroke="#fff" stroke-width="2.5"/>');
    parts.push('<text class="pt-label mask-hide" x="' + xa.toFixed(1) + '" y="' + (y - 18) + '" text-anchor="middle" fill="#0b7a6f">' + fmtSigned(a) + '</text>');
    parts.push('<text class="pt-label" x="' + x0.toFixed(1) + '" y="' + (y - 18) + '" text-anchor="middle" fill="#33495e">0</text>');

    svg.setAttribute("viewBox", "0 0 720 300");
    var absAria = "수직선에서 0부터 " + fmtSigned(a) + "까지의 거리가 " + d + "인 모습.";
    if (window.ToolMask) ToolMask.aria(svg, absAria); else svg.setAttribute("aria-label", absAria);
    svg.innerHTML = parts.join("");

    tilesBox.hidden = true;
    st1l.textContent = "수 a"; st1.textContent = fmtSigned(a);
    st2l.textContent = "절댓값 |a|"; st2.textContent = d + "";
    st3l.textContent = "0까지의 거리"; st3.textContent = d + "";
    st4l.textContent = "부호"; st4.textContent = a > 0 ? "양수" : (a < 0 ? "음수" : "0");
    stageNote.textContent = "절댓값은 수직선에서 그 수가 나타내는 점과 0 사이의 거리입니다. 거리는 항상 0 이상입니다.";
    formula.innerHTML = '<span class="answer">' + esc("|" + fmtNum(a) + "| = " + d + " — 0부터 " + fmtSigned(a) + "까지 " + d + "칸 떨어져 있습니다. " + (a < 0 ? "음수의 절댓값은 부호를 떼고 쓴 수와 같습니다." : (a > 0 ? "양수의 절댓값은 그 수 그대로입니다." : "0의 절댓값은 0입니다."))) + '</span>';
  }

  function update() {
    addSubBox.hidden = S.mode !== "addsub";
    singleBox.hidden = S.mode === "addsub";
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === S.mode ? "true" : "false");
    });
    Array.prototype.forEach.call(opSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-op") === S.op ? "true" : "false");
    });
    aRange.value = S.a;
    aRange2.value = S.a;
    aOut.textContent = fmtSigned(S.a);
    aOut2.textContent = fmtSigned(S.a);
    bRange.value = S.b;
    bOut.textContent = fmtSigned(S.b);
    singleHint.textContent = S.mode === "sign"
      ? "부호 바꾸기: 0을 기준으로 반대쪽, 같은 거리에 있는 수가 반대수입니다."
      : "절댓값: 수직선에서 0까지의 거리입니다. 거리는 항상 0 이상입니다.";

    st4.classList.toggle("answer", S.mode === "sign");
    if (window.ToolMask) ToolMask.set(ToolMask.get());
    if (S.mode === "addsub") renderAddSub();
    else if (S.mode === "sign") renderSign();
    else renderAbs();
  }

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    sfx("click");
    S.mode = b.getAttribute("data-mode");
    if (S.mode === "addsub" && S.a === 0 && S.b === 0) S.b = 5;
    update();
  });

  aRange.addEventListener("input", function () {
    var v = parseInt(aRange.value, 10);
    if (v !== S.a) sfx("tick", { pitch: tickPitch(v) });
    S.a = v; update();
  });
  aRange2.addEventListener("input", function () {
    var v = parseInt(aRange2.value, 10);
    if (v !== S.a) sfx("tick", { pitch: tickPitch(v) });
    S.a = v; update();
  });
  bRange.addEventListener("input", function () {
    var v = parseInt(bRange.value, 10);
    if (v !== S.b) sfx("tick", { pitch: tickPitch(v) });
    S.b = v; update();
  });
  opSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-op]");
    if (!b) return;
    sfx("click");
    S.op = b.getAttribute("data-op");
    update();
  });

  exSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-ex]");
    if (!b) return;
    sfx("pop");
    var ex = b.getAttribute("data-ex");
    if (ex === "add") { S.mode = "addsub"; S.a = 3; S.b = -5; S.op = "+"; }
    else if (ex === "sub") { S.mode = "addsub"; S.a = -2; S.b = -6; S.op = "-"; }
    else if (ex === "sign") { S.mode = "sign"; S.a = 4; }
    else if (ex === "abs") { S.mode = "abs"; S.a = -7; }
    S.masked = false;
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 식·결과 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    update();
  });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    S.masked = !S.masked;
    maskBtn.setAttribute("aria-pressed", S.masked ? "true" : "false");
    maskBtn.textContent = S.masked ? "👁 식·결과 보이기" : "🙈 식·결과 가리기";
    if (window.ToolMask) ToolMask.set(S.masked); else document.body.classList.toggle("masked", S.masked);
  });

  resetBtn.addEventListener("click", function () {
    sfx("click");
    S.mode = "addsub"; S.a = 3; S.b = 5; S.op = "+"; S.masked = false;
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 식·결과 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    update();
  });

  update();
})();
