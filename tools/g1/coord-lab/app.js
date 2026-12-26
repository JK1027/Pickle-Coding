/* 좌표평면 · 정비례 · 반비례 수업판 — 중1 4단원 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("planeSvg");
  var modeSeg = document.getElementById("modeSeg");
  var pointsBox = document.getElementById("pointsBox");
  var directBox = document.getElementById("directBox");
  var inverseBox = document.getElementById("inverseBox");
  var symSeg = document.getElementById("symSeg");
  var exPoints = document.getElementById("exPoints");
  var aDir = document.getElementById("aDir"), aDirOut = document.getElementById("aDirOut");
  var cmpDir = document.getElementById("cmpDir");
  var aInv = document.getElementById("aInv"), aInvOut = document.getElementById("aInvOut");
  var cmpInv = document.getElementById("cmpInv");
  var maskBtn = document.getElementById("maskBtn");
  var resetBtn = document.getElementById("resetBtn");
  var ptLegend = document.getElementById("ptLegend");
  var stageNote = document.getElementById("stageNote");
  var st1l = document.getElementById("st1l"), st1 = document.getElementById("st1");
  var st2l = document.getElementById("st2l"), st2 = document.getElementById("st2");
  var st3l = document.getElementById("st3l"), st3 = document.getElementById("st3");
  var st4l = document.getElementById("st4l"), st4 = document.getElementById("st4");
  var tableWrap = document.getElementById("tableWrap");
  var valueTable = document.getElementById("valueTable");
  var formula = document.getElementById("formula");

  var C = 320, UNIT = 37.5, LIM = 8;
  var LETTERS = "ABCDEFGHIJKL";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  var S = {
    mode: "points",
    points: [{ x: 3, y: 2 }, { x: -4, y: 1 }, { x: 2, y: -3 }],
    lastIdx: 0,
    sym: { x: false, y: false, o: false },
    aDir: 2,
    cmpDir: false,
    aInv: 6,
    cmpInv: false,
    masked: false
  };

  function px(v) { return C + v * UNIT; }
  function py(v) { return C - v * UNIT; }
  function fmtNum(n) {
    if (Object.is(n, -0)) n = 0;
    return n < 0 ? "−" + Math.abs(n) : String(n);
  }
  function fmtDec(n) {
    var r = Math.round(n * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return String(r).replace("-", "−");
  }
  function pair(x, y) { return "(" + fmtNum(x) + ", " + fmtNum(y) + ")"; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function quadrant(x, y) {
    if (x === 0 && y === 0) return "원점";
    if (y === 0) return "x축 위";
    if (x === 0) return "y축 위";
    if (x > 0 && y > 0) return "제1사분면";
    if (x < 0 && y > 0) return "제2사분면";
    if (x < 0 && y < 0) return "제3사분면";
    return "제4사분면";
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fracStr(num, den) {
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return "0";
    var g = gcd(num, den);
    num /= g; den /= g;
    if (den === 1) return fmtNum(num);
    return (num < 0 ? "−" : "") + Math.abs(num) + "/" + den;
  }

  function drawBase(parts) {
    var v;
    for (v = -LIM; v <= LIM; v++) {
      if (v === 0) continue;
      var x = px(v).toFixed(1), y = py(v).toFixed(1);
      parts.push('<line class="grid-l" x1="' + x + '" y1="20" x2="' + x + '" y2="620"/>');
      parts.push('<line class="grid-l" x1="20" y1="' + y + '" x2="620" y2="' + y + '"/>');
    }
    parts.push('<line class="axis-l" x1="20" y1="320" x2="622" y2="320"/>');
    parts.push('<path d="M606 311 L623 320 L606 329" fill="none" stroke="#334155" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    parts.push('<line class="axis-l" x1="320" y1="620" x2="320" y2="18"/>');
    parts.push('<path d="M311 34 L320 17 L329 34" fill="none" stroke="#334155" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    for (v = -LIM; v <= LIM; v++) {
      if (v === 0) continue;
      parts.push('<text class="ax-num" x="' + px(v).toFixed(1) + '" y="338" text-anchor="middle">' + fmtNum(v) + '</text>');
      parts.push('<text class="ax-num" x="304" y="' + (py(v) + 4.5).toFixed(1) + '" text-anchor="end">' + fmtNum(v) + '</text>');
    }
    parts.push('<text class="ax-num" x="304" y="338" text-anchor="end" style="font-weight:900;fill:#334155">O</text>');
    parts.push('<text class="ax-num" x="626" y="344" text-anchor="end" style="font-weight:900;fill:#334155;font-style:italic">x</text>');
    parts.push('<text class="ax-num" x="334" y="30" text-anchor="start" style="font-weight:900;fill:#334155;font-style:italic">y</text>');
  }

  function dot(x, y, color, r) {
    return '<circle cx="' + px(x).toFixed(1) + '" cy="' + py(y).toFixed(1) + '" r="' + (r || 6.5) + '" fill="' + color + '" stroke="#fff" stroke-width="2.4"/>';
  }
  function hollow(x, y, color) {
    return '<circle cx="' + px(x).toFixed(1) + '" cy="' + py(y).toFixed(1) + '" r="6" fill="#ffffff" stroke="' + color + '" stroke-width="3"/>';
  }
  function plabel(x, y, text, color, dy, hide) {
    var lx = Math.max(22, Math.min(618, px(x) + 9));
    var ly = Math.max(20, Math.min(612, py(y) + (dy || -9)));
    return '<text class="pt-l' + (hide ? " mask-hide" : "") + '" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" fill="' + color + '">' + esc(text) + '</text>';
  }
  function segLine(ax, ay, bx, by, color) {
    return '<line x1="' + px(ax).toFixed(1) + '" y1="' + py(ay).toFixed(1) + '" x2="' + px(bx).toFixed(1) + '" y2="' + py(by).toFixed(1) + '" stroke="' + color + '" stroke-width="2" stroke-dasharray="6 5" opacity=".75"/>';
  }

  function renderPoints() {
    ptLegend.hidden = false;
    var parts = [];
    drawBase(parts);
    S.points.forEach(function (p, i) {
      var L = LETTERS[i] || ("P" + (i + 1));
      if (S.sym.x) {
        var yx = -p.y;
        if (yx !== p.y) {
          parts.push(segLine(p.x, p.y, p.x, yx, "#f59f00"));
          parts.push(hollow(p.x, yx, "#f59f00"));
          parts.push(plabel(p.x, yx, L + "′", "#a4610a", yx < p.y ? -9 : 21));
        }
      }
      if (S.sym.y) {
        var xy = -p.x;
        if (xy !== p.x) {
          parts.push(segLine(p.x, p.y, xy, p.y, "#2f7fe0"));
          parts.push(hollow(xy, p.y, "#2f7fe0"));
          parts.push(plabel(xy, p.y, L + "″", "#1c63bd", xy < p.x ? -9 : 21));
        }
      }
      if (S.sym.o) {
        var ox = -p.x, oy = -p.y;
        if (ox !== p.x || oy !== p.y) {
          parts.push(segLine(p.x, p.y, ox, oy, "#7a5cf0"));
          parts.push(hollow(ox, oy, "#7a5cf0"));
          parts.push(plabel(ox, oy, L + "‴", "#5b3fd0", oy < p.y ? -9 : 21));
        }
      }
      if (i === S.lastIdx) {
        parts.push('<circle cx="' + px(p.x).toFixed(1) + '" cy="' + py(p.y).toFixed(1) + '" r="13" fill="none" stroke="#0e9f8e" stroke-width="2.4" opacity=".55"/>');
      }
      parts.push(dot(p.x, p.y, "#0e9f8e", 7));
      parts.push(plabel(p.x, p.y, L, "#0b6b60", -11));
    });
    var ptsAria = "좌표평면. " + (S.points.length ? "찍은 점 " + S.points.length + "개." : "찍은 점 없음.");
    if (window.ToolMask) ToolMask.aria(svg, ptsAria); else svg.setAttribute("aria-label", ptsAria);
    svg.innerHTML = parts.join("");

    tableWrap.hidden = true;
    var n = S.points.length;
    if (!n) {
      st1l.textContent = "최근 점"; st1.textContent = "—";
      st2l.textContent = "사분면"; st2.textContent = "—";
      st3l.textContent = "원점 대칭점"; st3.textContent = "—";
      st4l.textContent = "찍은 점"; st4.textContent = "0개";
      stageNote.textContent = "격자를 눌러 점을 찍어 보세요.";
      formula.innerHTML = "격자의 정수 점을 누르면 점이 찍히고, 이미 찍은 점을 다시 누르면 지워집니다. 대칭 버튼을 켜면 대칭점이 함께 표시됩니다.";
      return;
    }
    var p = S.points[S.lastIdx] || S.points[n - 1];
    var L = LETTERS[S.lastIdx] || "P";
    st1l.textContent = "최근 점 " + L; st1.textContent = pair(p.x, p.y);
    st2l.textContent = "사분면"; st2.textContent = quadrant(p.x, p.y);
    st3l.textContent = "원점 대칭점(" + L + "‴)"; st3.textContent = pair(-p.x, -p.y);
    st4l.textContent = "찍은 점"; st4.textContent = n + "개";

    var q = quadrant(p.x, p.y);
    stageNote.textContent = "최근 점 " + L + pair(p.x, p.y) + " — " + (q.indexOf("축") >= 0 || q === "원점"
      ? q + "은 어느 사분면에도 속하지 않습니다."
      : q + "에 있습니다. 축에 대칭한 점은 (x, −y), (−x, y), (−x, −y)이지요.");
    formula.innerHTML = '<span class="answer">' + esc(L + pair(p.x, p.y) + " — " + q + ", x축 대칭점 " + pair(p.x, -p.y) + ", y축 대칭점 " + pair(-p.x, p.y) + ", 원점 대칭점 " + pair(-p.x, -p.y)) + '</span>';
  }

  function directLineEndpoints(a) {
    if (a === 0) return [[-LIM, 0], [LIM, 0]];
    var xm = Math.min(LIM, LIM / Math.abs(a));
    return [[-xm, -a * xm], [xm, a * xm]];
  }

  function drawDirectLine(parts, a, color, dashed) {
    var e = directLineEndpoints(a);
    parts.push('<line x1="' + px(e[0][0]).toFixed(1) + '" y1="' + py(e[0][1]).toFixed(1) + '" x2="' + px(e[1][0]).toFixed(1) + '" y2="' + py(e[1][1]).toFixed(1) + '" stroke="' + color + '" stroke-width="' + (dashed ? 3 : 4) + '" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="9 7" opacity=".7"' : '') + '/>');
  }

  function drawInverseCurve(parts, a, color, dashed) {
    if (!a) return;
    var xmin = Math.abs(a) / LIM;
    var N = 70;
    [1, -1].forEach(function (sgn) {
      var pts = [];
      for (var i = 0; i <= N; i++) {
        var ax = xmin * Math.pow(LIM / xmin, i / N);
        var x = ax * sgn;
        var y = a / x;
        if (Math.abs(y) <= LIM + 0.01) pts.push(px(x).toFixed(1) + "," + py(Math.max(-LIM, Math.min(LIM, y))).toFixed(1));
      }
      if (pts.length > 1) {
        parts.push('<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + color + '" stroke-width="' + (dashed ? 3 : 4) + '" stroke-linecap="round" stroke-linejoin="round"' + (dashed ? ' stroke-dasharray="9 7" opacity=".7"' : '') + '/>');
      }
    });
  }

  function renderDirect() {
    ptLegend.hidden = true;
    var a = S.aDir;
    var parts = [];
    drawBase(parts);
    if (S.cmpDir) drawInverseCurve(parts, a, "#2f7fe0", true);
    drawDirectLine(parts, a, a === 0 ? "#94a3a8" : "#0e9f8e", a === 0);
    if (a !== 0) {
      parts.push(dot(0, 0, "#0e9f8e", 6));
      if (Math.abs(a) <= LIM) {
        parts.push(dot(1, a, "#0e9f8e", 6));
        parts.push(plabel(1, a, "(1, " + fmtNum(a) + ")", "#0b6b60", a >= 0 ? -11 : 22, true));
      }
    }
    var dirAria = "정비례 y = " + fmtNum(a) + "x 그래프.";
    if (window.ToolMask) ToolMask.aria(svg, dirAria); else svg.setAttribute("aria-label", dirAria);
    svg.innerHTML = parts.join("");

    /* 대응표 */
    var h = '<tr><th class="rowh">x</th>';
    for (var x = -4; x <= 4; x++) h += '<th>' + fmtNum(x) + '</th>';
    h += '</tr><tr><th class="rowh answer">y = ' + (a === 1 ? "" : (a === -1 ? "−" : fmtDec(a))) + 'x</th>';
    for (x = -4; x <= 4; x++) {
      var y = a * x;
      h += '<td class="answer' + (y < 0 ? " neg" : "") + '">' + fmtDec(y) + '</td>';
    }
    h += '</tr>';
    valueTable.innerHTML = h;
    tableWrap.hidden = false;

    st1l.textContent = "식"; st1.textContent = "y = " + (a === 1 ? "x" : (a === -1 ? "−x" : fmtDec(a) + "x"));
    st2l.textContent = "비례상수 a"; st2.textContent = fmtDec(a);
    st3l.textContent = "x = 3일 때 y"; st3.textContent = fmtDec(3 * a);
    st4l.textContent = "x가 2배 되면"; st4.textContent = a === 0 ? "—" : "y도 2배";

    if (a === 0) {
      stageNote.textContent = "a = 0이면 y = 0인 가로선이 되어 정비례 관계가 아닙니다. 슬라이더를 움직여 0이 아닌 값으로 바꿔 보세요.";
      formula.innerHTML = '<span class="answer">a = 0일 때는 y = 0인 상수함수라서 정비례라고 하지 않습니다. y = ax (a ≠ 0)는 원점을 지나는 직선입니다.</span>';
    } else {
      stageNote.textContent = "정비례 y = ax의 그래프는 원점 (0, 0)을 지나는 직선입니다. " + (a > 0 ? "a > 0이므로 오른쪽 위로 향하고 제1·3사분면을 지납니다." : "a < 0이므로 오른쪽 아래로 향하고 제2·4사분면을 지납니다.");
      formula.innerHTML = '<span class="answer">' + esc("y = " + fmtDec(a) + "x — x = 1일 때 y = " + fmtDec(a) + ", x = 2일 때 y = " + fmtDec(2 * a) + ", x = 3일 때 y = " + fmtDec(3 * a) + ". y/x = " + fmtDec(a) + "로 일정하므로 x가 2배, 3배가 되면 y도 2배, 3배가 됩니다.") + (S.cmpDir ? " (파란 점선은 같은 a를 쓴 반비례 y = " + fmtDec(a) + "/x)" : "") + '</span>';
    }
  }

  function renderInverse() {
    ptLegend.hidden = true;
    var a = S.aInv;
    var parts = [];
    drawBase(parts);
    if (S.cmpInv) drawDirectLine(parts, a, "#f59f00", true);
    drawInverseCurve(parts, a, "#0e9f8e", false);
    if (Math.abs(a) <= LIM) {
      parts.push(dot(1, a, "#0e9f8e", 6));
      parts.push(plabel(1, a, "(1, " + fmtNum(a) + ")", "#0b6b60", a >= 0 ? -11 : 22, true));
    }
    if (Math.abs(a / 2) <= LIM) {
      parts.push(dot(2, a / 2, "#0e9f8e", 6));
      parts.push(plabel(2, a / 2, "(2, " + fracStr(a, 2) + ")", "#0b6b60", a >= 0 ? -11 : 22, true));
    }
    var invAria = "반비례 y = " + fmtNum(a) + "/x 그래프.";
    if (window.ToolMask) ToolMask.aria(svg, invAria); else svg.setAttribute("aria-label", invAria);
    svg.innerHTML = parts.join("");

    var xs = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
    var h = '<tr><th class="rowh">x</th>';
    xs.forEach(function (v) { h += '<th>' + fmtNum(v) + '</th>'; });
    h += '</tr><tr><th class="rowh answer">y = ' + fmtNum(a) + '/x</th>';
    xs.forEach(function (v) {
      var t = fracStr(a, v);
      h += '<td class="answer' + (t.charAt(0) === "−" ? " neg" : "") + '">' + t + '</td>';
    });
    h += '</tr>';
    valueTable.innerHTML = h;
    tableWrap.hidden = false;

    st1l.textContent = "식"; st1.textContent = "y = " + fmtNum(a) + "/x";
    st2l.textContent = "비례상수 a"; st2.textContent = fmtNum(a);
    st3l.textContent = "x = 3일 때 y"; st3.textContent = fracStr(a, 3);
    st4l.textContent = "xy의 값"; st4.textContent = "항상 " + fmtNum(a);

    stageNote.textContent = "반비례 y = a/x의 그래프는 원점을 지나지 않는 두 갈래 곡선(쌍곡선)입니다. " + (a > 0 ? "a > 0이므로 제1·3사분면에 그려집니다." : "a < 0이므로 제2·4사분면에 그려집니다.");
    formula.innerHTML = '<span class="answer">' + esc("y = " + fmtNum(a) + "/x — x = 1일 때 y = " + fmtNum(a) + ", x = 2일 때 y = " + fracStr(a, 2) + ", x = 3일 때 y = " + fracStr(a, 3) + ". x와 y의 곱 xy = " + fmtNum(a) + "로 항상 같으므로 x가 2배가 되면 y는 1/2배가 됩니다.") + (S.cmpInv ? " (주황 점선은 같은 a를 쓴 정비례 y = " + fmtNum(a) + "x)" : "") + '</span>';
  }

  function update() {
    pointsBox.hidden = S.mode !== "points";
    directBox.hidden = S.mode !== "direct";
    inverseBox.hidden = S.mode !== "inverse";
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === S.mode ? "true" : "false");
    });
    Array.prototype.forEach.call(symSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", S.sym[b.getAttribute("data-sym")] ? "true" : "false");
    });
    aDir.value = S.aDir; aDirOut.textContent = fmtDec(S.aDir);
    cmpDir.setAttribute("aria-pressed", S.cmpDir ? "true" : "false");
    cmpDir.textContent = S.cmpDir ? "반비례 함께 보기 켜짐" : "반비례 y=a/x도 함께 보기";
    aInv.value = S.aInv; aInvOut.textContent = fmtNum(S.aInv);
    cmpInv.setAttribute("aria-pressed", S.cmpInv ? "true" : "false");
    cmpInv.textContent = S.cmpInv ? "정비례 함께 보기 켜짐" : "정비례 y=ax도 함께 보기";

    st4.classList.toggle("answer", S.mode === "inverse");
    if (window.ToolMask) ToolMask.set(ToolMask.get());
    if (S.mode === "points") renderPoints();
    else if (S.mode === "direct") renderDirect();
    else renderInverse();
  }

  function svgCoords(e) {
    var r = svg.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * 640,
      y: (e.clientY - r.top) / r.height * 640
    };
  }

  svg.addEventListener("click", function (e) {
    if (S.mode !== "points") return;
    var c = svgCoords(e);
    var x = Math.round((c.x - C) / UNIT);
    var y = Math.round((C - c.y) / UNIT);
    if (x < -LIM || x > LIM || y < -LIM || y > LIM) return;
    var found = -1;
    S.points.forEach(function (p, i) { if (p.x === x && p.y === y) found = i; });
    if (found >= 0) {
      S.points.splice(found, 1);
      S.lastIdx = Math.max(0, S.points.length - 1);
      sfx("tick", { pitch: 0.6 });
    } else if (S.points.length < 12) {
      S.points.push({ x: x, y: y });
      S.lastIdx = S.points.length - 1;
      sfx("pop", { pitch: 0.9 + S.lastIdx * 0.03 });
    } else {
      stageNote.textContent = "점은 최대 12개까지 찍을 수 있어요. 하나를 지우고 다시 찍어 주세요.";
      sfx("wrong");
      return;
    }
    renderPoints();
  });

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    sfx("click");
    S.mode = b.getAttribute("data-mode");
    update();
  });

  symSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-sym]");
    if (!b) return;
    sfx("click");
    var k = b.getAttribute("data-sym");
    S.sym[k] = !S.sym[k];
    update();
  });

  exPoints.addEventListener("click", function () {
    sfx("pop");
    S.mode = "points";
    S.points = [{ x: 3, y: 2 }, { x: -4, y: 1 }, { x: 2, y: -3 }];
    S.lastIdx = 2;
    S.sym = { x: true, y: false, o: false };
    update();
  });

  aDir.addEventListener("input", function () {
    var v = parseFloat(aDir.value);
    if (v !== S.aDir) sfx("tick", { pitch: 0.85 + ((v + 4) / 8) * 0.4 });
    S.aDir = v;
    update();
  });
  cmpDir.addEventListener("click", function () { sfx("click"); S.cmpDir = !S.cmpDir; update(); });

  aInv.addEventListener("input", function () {
    var v = parseInt(aInv.value, 10);
    if (v === 0) { v = S.aInv > 0 ? -1 : 1; sfx("tick", { pitch: 0.7 }); }
    else if (v !== S.aInv) sfx("tick", { pitch: 0.85 + ((v + 8) / 16) * 0.4 });
    S.aInv = v;
    update();
  });
  cmpInv.addEventListener("click", function () { sfx("click"); S.cmpInv = !S.cmpInv; update(); });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    S.masked = !S.masked;
    maskBtn.setAttribute("aria-pressed", S.masked ? "true" : "false");
    maskBtn.textContent = S.masked ? "👁 식·표 값 보이기" : "🙈 식·표 값 가리기";
    if (window.ToolMask) ToolMask.set(S.masked); else document.body.classList.toggle("masked", S.masked);
  });

  resetBtn.addEventListener("click", function () {
    sfx("click");
    S.mode = "points";
    S.points = [{ x: 3, y: 2 }, { x: -4, y: 1 }, { x: 2, y: -3 }];
    S.lastIdx = 2;
    S.sym = { x: false, y: false, o: false };
    S.aDir = 2; S.cmpDir = false;
    S.aInv = 6; S.cmpInv = false;
    S.masked = false;
    maskBtn.setAttribute("aria-pressed", "false");
    maskBtn.textContent = "🙈 식·표 값 가리기";
    if (window.ToolMask) ToolMask.set(false); else document.body.classList.remove("masked");
    update();
  });

  update();
})();
