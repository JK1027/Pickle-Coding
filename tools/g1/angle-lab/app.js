/* 각도 탐험대 — 중1 도구 */
(function () {
  "use strict";

  var svg = document.getElementById("angSvg");
  var modeSeg = document.getElementById("modeSeg");
  var thetaRange = document.getElementById("thetaRange");
  var thetaOut = document.getElementById("thetaOut");
  var snapSeg = document.getElementById("snapSeg");
  var stageNote = document.getElementById("stageNote");
  var angleFormula = document.getElementById("angleFormula");
  var lb1 = document.getElementById("lb1"), st1 = document.getElementById("st1");
  var lb2 = document.getElementById("lb2"), st2 = document.getElementById("st2");
  var lb3 = document.getElementById("lb3"), st3 = document.getElementById("st3");
  var lb4 = document.getElementById("lb4"), st4 = document.getElementById("st4");
  var maskBtn = document.getElementById("maskBtn");

  var mode = "single";
  var theta = 60;
  var dragging = false;
  var masked = false;
  var lastDragTick = -999;

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }
  function tickPitch(t) { return 0.8 + (t / 180) * 0.45; }

  /* 가리기 중에는 슬라이더의 값(θ)도 화면 낭독기에 읽히지 않도록 aria-valuetext를 바꾼다 */
  var RANGE_HIDDEN_TEXT = "가려짐";
  var RANGE_PREV_ATTR = "data-prev-aria-valuetext";
  var RANGE_NO_PREV = "__none__";
  function applyRangeMask() {
    if (masked) {
      if (!thetaRange.hasAttribute(RANGE_PREV_ATTR)) {
        thetaRange.setAttribute(RANGE_PREV_ATTR, thetaRange.hasAttribute("aria-valuetext") ? thetaRange.getAttribute("aria-valuetext") : RANGE_NO_PREV);
      }
      thetaRange.setAttribute("aria-valuetext", RANGE_HIDDEN_TEXT);
    } else if (thetaRange.hasAttribute(RANGE_PREV_ATTR)) {
      var prev = thetaRange.getAttribute(RANGE_PREV_ATTR);
      thetaRange.removeAttribute(RANGE_PREV_ATTR);
      if (prev === RANGE_NO_PREV) thetaRange.removeAttribute("aria-valuetext");
      else thetaRange.setAttribute("aria-valuetext", prev);
    }
  }

  function rad(deg) { return deg * Math.PI / 180; }
  function pt(cx, cy, r, deg) {
    return [cx + r * Math.cos(rad(deg)), cy - r * Math.sin(rad(deg))];
  }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function arcPath(cx, cy, r, a1, a2) {
    var p1 = pt(cx, cy, r, a1), p2 = pt(cx, cy, r, a2);
    return "M " + f1(p1[0]) + " " + f1(p1[1]) + " A " + r + " " + r + " 0 0 0 " + f1(p2[0]) + " " + f1(p2[1]);
  }
  function sectorPath(cx, cy, r, a1, a2) {
    var p1 = pt(cx, cy, r, a1), p2 = pt(cx, cy, r, a2);
    return "M " + cx + " " + cy + " L " + f1(p1[0]) + " " + f1(p1[1]) +
      " A " + r + " " + r + " 0 0 0 " + f1(p2[0]) + " " + f1(p2[1]) + " Z";
  }
  function origin() {
    return mode === "single" ? { x: 320, y: 310 } : { x: 320, y: 220 };
  }
  function viewBoxSize() {
    return mode === "single" ? { w: 640, h: 390 } : { w: 640, h: 440 };
  }

  function renderSingle() {
    var ox = 320, oy = 310, len = 250, arcR = 68;
    var parts = [];
    var pEnd = pt(ox, oy, len, theta);
    var pArc = pt(ox, oy, arcR, theta);

    /* 색칠한 각 */
    if (theta > 0) {
      parts.push('<path d="' + sectorPath(ox, oy, arcR, 0, theta) + '" fill="rgba(245,159,0,.18)"/>');
      parts.push('<path d="' + arcPath(ox, oy, arcR, 0, theta) + '" fill="none" stroke="#e07b0c" stroke-width="4" stroke-linecap="round"/>');
    }

    /* 두 변 */
    parts.push('<line class="ray" x1="' + ox + '" y1="' + oy + '" x2="600" y2="' + oy + '"/>');
    parts.push('<line class="ray" x1="' + ox + '" y1="' + oy + '" x2="' + f1(pEnd[0]) + '" y2="' + f1(pEnd[1]) + '"/>');

    /* 직각 표시 */
    if (theta === 90) {
      parts.push('<path d="M ' + (ox + 24) + " " + oy + " V " + (oy - 24) + " H " + ox + '" fill="none" stroke="#e07b0c" stroke-width="3.5" stroke-linejoin="round"/>');
    }

    /* 꼭짓점과 변 이름 */
    parts.push('<circle cx="' + ox + '" cy="' + oy + '" r="5" fill="#334155"/>');
    parts.push('<text class="pt-label" x="' + (ox - 22) + '" y="' + (oy + 28) + '">O</text>');
    parts.push('<text class="pt-label" x="590" y="' + (oy + 32) + '">A</text>');
    var lpB = pt(ox, oy, len + 30, theta);
    var bx = Math.min(616, Math.max(24, lpB[0]));
    var by = Math.min(374, Math.max(26, lpB[1] + 6));
    parts.push('<text class="pt-label" x="' + f1(bx) + '" y="' + f1(by) + '" text-anchor="middle">B</text>');

    /* 각 크기 라벨 */
    var lx, ly;
    if (theta < 10) {
      lx = ox + 112; ly = oy - 24;
    } else {
      var mid = pt(ox, oy, 98, theta / 2);
      lx = mid[0]; ly = mid[1] + 7;
    }
    parts.push('<text class="ang-label mask-hide" x="' + f1(lx) + '" y="' + f1(ly) + '" text-anchor="middle" fill="#b45309">' + theta + "°</text>");

    /* 손잡이 */
    parts.push('<circle class="handle" data-drag="1" cx="' + f1(pEnd[0]) + '" cy="' + f1(pEnd[1]) + '" r="17"/>');
    parts.push('<circle cx="' + f1(pEnd[0]) + '" cy="' + f1(pEnd[1]) + '" r="42" fill="transparent"/>');

    if (window.ToolMask) ToolMask.aria(svg, "각의 크기가 " + theta + "도인 그림. 초록 손잡이를 끌어 각을 바꿀 수 있습니다.");
    else svg.setAttribute("aria-label", "각의 크기가 " + theta + "도인 그림. 초록 손잡이를 끌어 각을 바꿀 수 있습니다.");
    svg.innerHTML = parts.join("");
  }

  function renderVertical() {
    var ox = 320, oy = 220, L1 = 275, L2 = 205, r = 46;
    var parts = [];
    var a = theta, b = 180 - theta;
    var p1 = pt(ox, oy, L2, theta), p2 = pt(ox, oy, L2, theta + 180);

    /* 네 각의 색칠과 호 */
    var sectors = [
      { a1: 0, a2: theta, col: "rgba(245,159,0,.18)", stroke: "#e07b0c", label: theta + "°", fill: "#b45309" },
      { a1: theta, a2: 180, col: "rgba(14,159,142,.14)", stroke: "#0e9f8e", label: b + "°", fill: "#0b6b60" },
      { a1: 180, a2: 180 + theta, col: "rgba(245,159,0,.18)", stroke: "#e07b0c", label: theta + "°", fill: "#b45309" },
      { a1: 180 + theta, a2: 360, col: "rgba(14,159,142,.14)", stroke: "#0e9f8e", label: b + "°", fill: "#0b6b60" }
    ];
    sectors.forEach(function (s) {
      parts.push('<path d="' + sectorPath(ox, oy, r, s.a1, s.a2) + '" fill="' + s.col + '"/>');
      parts.push('<path d="' + arcPath(ox, oy, r, s.a1, s.a2) + '" fill="none" stroke="' + s.stroke + '" stroke-width="3.6" stroke-linecap="round"/>');
    });

    /* 두 직선 */
    parts.push('<line class="ray" x1="' + f1(pt(ox, oy, L1, 0)[0]) + '" y1="' + oy + '" x2="' + f1(pt(ox, oy, L1, 180)[0]) + '" y2="' + oy + '"/>');
    parts.push('<line class="ray" x1="' + f1(p1[0]) + '" y1="' + f1(p1[1]) + '" x2="' + f1(p2[0]) + '" y2="' + f1(p2[1]) + '"/>');
    parts.push('<circle cx="' + ox + '" cy="' + oy + '" r="5" fill="#334155"/>');
    parts.push('<text class="pt-label" x="' + (ox - 24) + '" y="' + (oy + 24) + '">O</text>');

    /* 각 라벨 */
    sectors.forEach(function (s) {
      var mid = pt(ox, oy, 80, (s.a1 + s.a2) / 2);
      parts.push('<text class="ang-label mask-hide" x="' + f1(mid[0]) + '" y="' + f1(mid[1] + 7) + '" text-anchor="middle" fill="' + s.fill + '">' + s.label + "</text>");
    });

    /* 손잡이 */
    parts.push('<circle class="handle" data-drag="1" cx="' + f1(p1[0]) + '" cy="' + f1(p1[1]) + '" r="17"/>');
    parts.push('<circle cx="' + f1(p1[0]) + '" cy="' + f1(p1[1]) + '" r="42" fill="transparent"/>');

    if (window.ToolMask) ToolMask.aria(svg, "두 직선이 만나 만든 네 각. 맞꼭지각은 " + theta + "도로 같고, 이웃한 각은 " + b + "도입니다.");
    else svg.setAttribute("aria-label", "두 직선이 만나 만든 네 각. 맞꼭지각은 " + theta + "도로 같고, 이웃한 각은 " + b + "도입니다.");
    svg.innerHTML = parts.join("");
  }

  function update() {
    var vb = viewBoxSize();
    svg.setAttribute("viewBox", "0 0 " + vb.w + " " + vb.h);
    /* 모드별 범위 */
    if (mode === "vertical") {
      thetaRange.min = "5"; thetaRange.max = "175";
      if (theta < 5) theta = 5;
      if (theta > 175) theta = 175;
    } else {
      thetaRange.min = "0"; thetaRange.max = "180";
    }
    thetaRange.value = theta;
    thetaOut.textContent = theta + "°";
    /* 가리기 중에는 화면 낭독기에도 슬라이더 값(θ)을 읽히지 않는다 */
    applyRangeMask();

    Array.prototype.forEach.call(snapSeg.querySelectorAll("button"), function (b) {
      var on = !masked && parseInt(b.getAttribute("data-deg"), 10) === theta;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === mode ? "true" : "false");
    });

    if (mode === "single") {
      renderSingle();
      var cls;
      if (theta === 0) cls = "각 아님";
      else if (theta < 90) cls = "예각";
      else if (theta === 90) cls = "직각";
      else if (theta < 180) cls = "둔각";
      else cls = "평각";
      var comp = theta === 90 ? "0°" : (theta > 0 && theta < 90 ? (90 - theta) + "°" : "없음");
      var supp = (theta > 0 && theta <= 180) ? (180 - theta) + "°" : "없음";

      lb1.textContent = "각 θ"; st1.textContent = theta + "°";
      lb2.textContent = "분류"; st2.textContent = cls;
      lb3.textContent = "여각 (90° − θ)"; st3.textContent = comp;
      lb4.textContent = "보각 (180° − θ)"; st4.textContent = supp;

      stageNote.textContent = "예각 0° < θ < 90° · 직각 θ = 90° · 둔각 90° < θ < 180° · 평각 θ = 180°";
      if (theta === 0) {
        angleFormula.textContent = "θ = 0° — 두 변이 겹쳐 아직 각이 만들어지지 않았습니다. 슬라이더를 올려 보세요. (여각·보각 모두 없음)";
      } else if (theta === 180) {
        angleFormula.textContent = "θ = 180°는 평각입니다. 두 변이 한 직선을 이룹니다. 여각은 없고, 보각 = 180° − 180° = 0°.";
      } else if (theta === 90) {
        angleFormula.textContent = "θ = 90°는 직각입니다. 여각 = 90° − 90° = 0°, 보각 = 180° − 90° = 90°.";
      } else if (theta < 90) {
        angleFormula.textContent = "θ = " + theta + "°는 예각입니다. 여각 = 90° − " + theta + "° = " + (90 - theta) + "°, 보각 = 180° − " + theta + "° = " + (180 - theta) + "°.";
      } else {
        angleFormula.textContent = "θ = " + theta + "°는 둔각입니다. 여각은 없고(90°보다 큼), 보각 = 180° − " + theta + "° = " + (180 - theta) + "°.";
      }
    } else {
      renderVertical();
      var nb = 180 - theta;
      lb1.textContent = "맞꼭지각"; st1.textContent = theta + "° 와 " + theta + "°";
      lb2.textContent = "이웃한 각"; st2.textContent = nb + "°";
      lb3.textContent = "맞꼭지각 + 이웃한 각"; st3.textContent = theta + "° + " + nb + "° = 180°";
      lb4.textContent = "네 각의 합"; st4.textContent = "360°";
      stageNote.textContent = "두 직선이 한 점에서 만날 때 마주 보는 두 각이 맞꼭지각이고, 크기가 항상 같습니다.";
      angleFormula.textContent = "맞꼭지각은 크기가 같습니다: θ = θ′ = " + theta + "°. 이웃한 각 = 180° − " + theta + "° = " + nb + "°. 맞꼭지각과 이웃한 각의 합 = " + theta + "° + " + nb + "° = 180°." +
        (theta === 90 ? " 네 각이 모두 90°인 직각입니다." : "");
    }
    /* 그림을 다시 그려 새로 생긴 .mask-hide 라벨에도 가리기 상태를 적용한다 */
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  function svgPoint(e) {
    var r = svg.getBoundingClientRect();
    var vb = viewBoxSize();
    return [(e.clientX - r.left) / r.width * vb.w, (e.clientY - r.top) / r.height * vb.h];
  }
  function handlePointer(e) {
    var p = svgPoint(e);
    var o = origin();
    var dx = p[0] - o.x, dy = o.y - p[1];
    var deg = Math.atan2(dy, dx) * 180 / Math.PI;
    var prev = theta;
    if (mode === "single") {
      if (deg < 0) deg += 360;
      if (deg > 180) deg = deg <= 270 ? 180 : 0;
      theta = Math.round(deg);
    } else {
      deg = ((deg % 180) + 180) % 180;
      if (deg < 5) deg = 5;
      if (deg > 175) deg = 175;
      theta = Math.round(deg);
    }
    if (theta !== prev && Math.abs(theta - lastDragTick) >= 5) {
      lastDragTick = theta;
      sfx("tick", { pitch: tickPitch(theta) });
    }
    update();
  }
  svg.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    dragging = true;
    if (svg.setPointerCapture) { try { svg.setPointerCapture(e.pointerId); } catch (err) {} }
    handlePointer(e);
  });
  svg.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    handlePointer(e);
  });
  function endDrag() { dragging = false; }
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);

  thetaRange.addEventListener("input", function () {
    var v = parseInt(thetaRange.value, 10);
    if (v !== theta) sfx("tick", { pitch: tickPitch(v) });
    theta = v;
    update();
  });
  snapSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-deg]");
    if (!b) return;
    sfx("pop");
    theta = parseInt(b.getAttribute("data-deg"), 10);
    update();
  });
  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    sfx("click");
    mode = b.getAttribute("data-mode");
    update();
  });

  maskBtn.addEventListener("click", function () {
    sfx("click");
    masked = !masked;
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 각·값 보이기" : "🙈 각·값 가리기";
    ToolMask.set(masked);
    update();
  });

  update();
})();
