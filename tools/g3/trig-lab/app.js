/* 삼각비 단위원 실험기 — 중3 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("trigCanvas");
  var ctx = canvas.getContext("2d");
  var thetaRange = document.getElementById("thetaRange");
  var thetaOut = document.getElementById("thetaOut");
  var snapSeg = document.getElementById("snapSeg");
  var stTheta = document.getElementById("stTheta");
  var stSin = document.getElementById("stSin");
  var stCos = document.getElementById("stCos");
  var stTan = document.getElementById("stTan");
  var trigFormula = document.getElementById("trigFormula");
  var trigNote = document.getElementById("trigNote");

  var EXACT = {
    "0": { sin: "0", cos: "1", tan: "0" },
    "30": { sin: "1/2", cos: "√3/2", tan: "√3/3" },
    "45": { sin: "√2/2", cos: "√2/2", tan: "1" },
    "60": { sin: "√3/2", cos: "1/2", tan: "√3" },
    "90": { sin: "1", cos: "0", tan: null },
    "120": { sin: "√3/2", cos: "-1/2", tan: "-√3" },
    "135": { sin: "√2/2", cos: "-√2/2", tan: "-1" },
    "150": { sin: "1/2", cos: "-√3/2", tan: "-√3/3" },
    "180": { sin: "0", cos: "-1", tan: "0" },
    "210": { sin: "-1/2", cos: "-√3/2", tan: "√3/3" },
    "225": { sin: "-√2/2", cos: "-√2/2", tan: "1" },
    "240": { sin: "-√3/2", cos: "-1/2", tan: "√3" },
    "270": { sin: "-1", cos: "0", tan: null },
    "300": { sin: "-√3/2", cos: "1/2", tan: "-√3" },
    "315": { sin: "-√2/2", cos: "√2/2", tan: "-1" },
    "330": { sin: "-1/2", cos: "√3/2", tan: "-√3/3" },
    "360": { sin: "0", cos: "1", tan: "0" }
  };

  var theta = 30;
  var W = 0, H = 0, DPR = 1, unit = 100, cx = 0, cy = 0;

  function rad(d) { return d * Math.PI / 180; }
  function clean(n) { return Math.abs(n) < 1e-10 ? 0 : n; }
  function num3(n) { var r = Math.round(n * 1000) / 1000; if (Object.is(r, -0)) r = 0; return String(r); }
  function fmtRad(n) { return Math.abs(n) < 1e-10 ? "0" : n.toFixed(3); }

  function quadrantText(t) {
    var d = ((t % 360) + 360) % 360;
    if (d === 0 || d === 90 || d === 180 || d === 270) return "좌표축 위의 각 (축 위에서는 부호 대신 0이 나옵니다)";
    if (d < 90) return "제1사분면 — sin +, cos +, tan +";
    if (d < 180) return "제2사분면 — sin +, cos −, tan −";
    if (d < 270) return "제3사분면 — sin −, cos −, tan +";
    return "제4사분면 — sin −, cos +, tan −";
  }

  function showExact(ex, num) {
    if (ex === null || ex === undefined) return "정의 안 됨";
    if (ex === "0" || ex === "1" || ex === "-1") return ex;
    return ex + " ≈ " + num3(num);
  }

  function update() {
    thetaRange.value = theta;
    thetaOut.textContent = theta + "°";
    Array.prototype.forEach.call(snapSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-deg"), 10) === theta ? "true" : "false");
    });

    var r = rad(theta);
    var sn = clean(Math.sin(r)), cs = clean(Math.cos(r));
    var tn = cs === 0 ? null : sn / cs;
    var ex = EXACT[String(theta)];

    var sinTxt = ex ? showExact(ex.sin, sn) : fmtRad(sn);
    var cosTxt = ex ? showExact(ex.cos, cs) : fmtRad(cs);
    var tanTxt = (tn === null) ? "정의 안 됨" : (ex ? showExact(ex.tan, tn) : fmtRad(tn));

    stTheta.textContent = theta + "°";
    stSin.textContent = sinTxt;
    stCos.textContent = cosTxt;
    stTan.textContent = tanTxt;

    var f = "θ = " + theta + "° → sin " + theta + "° = " + sinTxt + ", cos " + theta + "° = " + cosTxt + ", tan " + theta + "° = " + tanTxt + ".";
    if (tn === null) f += " cos " + theta + "° = 0이라 0으로 나눌 수 없어 tan " + theta + "°는 정의되지 않습니다.";
    f += " · " + quadrantText(theta) + ".";
    trigFormula.textContent = f;

    var s2 = sn * sn, c2 = cs * cs;
    trigNote.hidden = false;
    trigNote.textContent = "sin²θ + cos²θ = (" + fmtRad(sn) + ")² + (" + fmtRad(cs) + ")² = " + s2.toFixed(3) + " + " + c2.toFixed(3) + " = " + (s2 + c2).toFixed(3) + " ✓  — 단위원의 반지름이 1이기 때문입니다.";

    canvas.setAttribute("aria-label", "단위원 위의 점 P. 각 θ는 " + theta + "도, sin θ는 " + sinTxt + ", cos θ는 " + cosTxt + ".");
    draw(sn, cs, tn);
  }

  function X(x) { return cx + x * unit; }
  function Y(y) { return cy - y * unit; }

  function text(t, px, py, color, fs, align) {
    ctx.font = "800 " + fs + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3.5, fs * 0.34); ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.strokeText(t, px, py);
    ctx.fillStyle = color; ctx.fillText(t, px, py);
  }

  function draw(sn, cs, tn) {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    unit = H / 3.25;
    cx = W / 2; cy = H / 2;
    var xHalf = W / (2 * unit);
    var fs = Math.max(10, Math.min(13, unit * 0.095));

    /* 격자 */
    var g;
    for (g = -1.5; g <= 1.51; g += 0.5) {
      if (Math.abs(g) < 1e-9) continue;
      ctx.strokeStyle = "#eef5f9"; ctx.lineWidth = 1;
      if (g >= -xHalf && g <= xHalf) { ctx.beginPath(); ctx.moveTo(X(g), 0); ctx.lineTo(X(g), H); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, Y(g)); ctx.lineTo(W, Y(g)); ctx.stroke();
    }
    /* 축 */
    ctx.strokeStyle = "#7b90a2"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), H); ctx.lineTo(X(0), 0); ctx.stroke();
    ctx.fillStyle = "#7b90a2";
    ctx.beginPath(); ctx.moveTo(W - 2, Y(0)); ctx.lineTo(W - 11, Y(0) - 4.5); ctx.lineTo(W - 11, Y(0) + 4.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(0), 2); ctx.lineTo(X(0) - 4.5, 11); ctx.lineTo(X(0) + 4.5, 11); ctx.closePath(); ctx.fill();

    /* 눈금 */
    text("1", X(1), Y(0) + 14, "#6b7c90", 10.5);
    text("-1", X(-1), Y(0) + 14, "#6b7c90", 10.5);
    text("1", X(0) - 14, Y(1), "#6b7c90", 10.5);
    text("-1", X(0) - 15, Y(-1), "#6b7c90", 10.5);
    text("O", X(0) - 13, Y(0) + 14, "#485e72", fs);
    text("x", W - 14, Y(0) + 16, "#485e72", fs);
    text("y", X(0) + 15, 14, "#485e72", fs);

    /* 단위원 */
    ctx.beginPath(); ctx.arc(cx, cy, unit, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(122,92,240,.05)"; ctx.fill();
    ctx.strokeStyle = "#6b5be0"; ctx.lineWidth = 3; ctx.stroke();

    /* 접선 x = 1 */
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.strokeStyle = "#a3b4c4"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(X(1), 0); ctx.lineTo(X(1), H); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    text("x = 1", X(1) + 8, 15, "#6b7c90", 10.5, "left");

    /* 직각삼각형 음영 */
    if (Math.abs(sn) > 1e-9 && Math.abs(cs) > 1e-9) {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(cs), Y(0)); ctx.lineTo(X(cs), Y(sn)); ctx.closePath();
      ctx.fillStyle = "rgba(47,127,224,.09)"; ctx.fill();
    }

    /* tan 확장선 (P에서 접선 교점까지) */
    if (tn !== null && Math.abs(tn) > 1e-9) {
      var tclamp = Math.max(-1.55, Math.min(1.55, tn));
      var distPQ = Math.hypot(1 - cs, tn - sn);
      if (distPQ > 0.02) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
        ctx.strokeStyle = "rgba(122,92,240,.55)"; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(X(cs), Y(sn)); ctx.lineTo(X(1), Y(tclamp)); ctx.stroke();
        ctx.restore();
      }
    }

    /* cos 선분 (가로) */
    if (Math.abs(cs) > 1e-9) {
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(cs), Y(0));
      ctx.strokeStyle = "#2f7fe0"; ctx.lineWidth = 6.5; ctx.lineCap = "round"; ctx.stroke();
      text("cos θ", X(cs / 2), Y(0) + 17, "#1c63bd", fs + 1);
    }

    /* sin 선분 (세로) */
    if (Math.abs(sn) > 1e-9) {
      ctx.beginPath(); ctx.moveTo(X(cs), Y(0)); ctx.lineTo(X(cs), Y(sn));
      ctx.strokeStyle = "#f0801a"; ctx.lineWidth = 6.5; ctx.lineCap = "round"; ctx.stroke();
      if (cs >= 0) text("sin θ", X(cs) + 9, Y(sn / 2), "#c96a06", fs + 1, "left");
      else text("sin θ", X(cs) - 9, Y(sn / 2), "#c96a06", fs + 1, "right");
    }

    /* tan 선분 (접선 위) */
    if (tn !== null && Math.abs(tn) > 1e-9) {
      var tyc = Math.max(-1.52, Math.min(1.52, tn));
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      ctx.beginPath(); ctx.moveTo(X(1), Y(0)); ctx.lineTo(X(1), Y(tyc));
      ctx.strokeStyle = "#7a5cf0"; ctx.lineWidth = 6.5; ctx.lineCap = "round"; ctx.stroke();
      ctx.restore();
      if (Math.abs(tn) > 1.52) {
        var ay = tn > 0 ? 6 : H - 6;
        ctx.beginPath(); ctx.moveTo(X(1), ay + (tn > 0 ? 12 : -12)); ctx.lineTo(X(1) - 5, ay); ctx.lineTo(X(1) + 5, ay); ctx.closePath();
        ctx.fillStyle = "#7a5cf0"; ctx.fill();
      }
      text("tan θ", X(1) + 9, Y(tyc / 2) + (tn > 0 ? 11 : -11), "#5b3fd0", fs + 1, "left");
    }

    /* 반지름 OP */
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(cs), Y(sn));
    ctx.strokeStyle = "#17243a"; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.stroke();

    /* 각 호 */
    if (theta > 0 && theta < 360) {
      ctx.beginPath(); ctx.arc(cx, cy, 0.25 * unit, 0, -rad(theta), true);
      ctx.strokeStyle = "#e07b0c"; ctx.lineWidth = 3.2; ctx.stroke();
    }
    var midA = theta === 0 ? 0 : theta / 2;
    var lr = 0.44 * unit;
    var lx = cx + lr * Math.cos(rad(midA)), ly = cy - lr * Math.sin(rad(midA));
    if (theta < 10) { lx = cx + 0.46 * unit; ly = cy - 0.16 * unit; }
    text(theta + "°", lx, ly + (theta === 0 ? 0 : 4), "#a4610a", fs + 1);

    /* 점 P */
    ctx.beginPath(); ctx.arc(X(cs), Y(sn), 8, 0, Math.PI * 2);
    ctx.fillStyle = "#0b8a7a"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    var pxOut = 1 + 0.19, dl = Math.hypot(cs, sn) || 1;
    text("P", X(cs) + (cs / dl) * 0.23 * unit, Y(sn) - (sn / dl) * 0.23 * unit, "#0b6b60", fs + 2);
  }

  function resize() {
    var box = canvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(260, Math.min(cssW * 0.62, 430)));
    if (cssW === W && cssH === H) return;
    W = cssW; H = cssH;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var r = rad(theta);
    draw(clean(Math.sin(r)), clean(Math.cos(r)), clean(Math.cos(r)) === 0 ? null : clean(Math.sin(r)) / clean(Math.cos(r)));
  }

  var dragging = false;
  function pointerDeg(e) {
    var rect = canvas.getBoundingClientRect();
    var px = (e.clientX - rect.left) * (W / rect.width);
    var py = (e.clientY - rect.top) * (H / rect.height);
    var dx = px - cx, dy = cy - py;
    var deg = Math.atan2(dy, dx) * 180 / Math.PI;
    if (deg < 0) deg += 360;
    deg = Math.round(deg) % 360;
    return deg;
  }
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    dragging = true;
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    theta = pointerDeg(e);
    update();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    theta = pointerDeg(e);
    update();
  });
  function endDrag() { dragging = false; }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  thetaRange.addEventListener("input", function () {
    theta = parseInt(thetaRange.value, 10);
    update();
  });
  snapSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-deg]");
    if (!b) return;
    theta = parseInt(b.getAttribute("data-deg"), 10);
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  resize();
  update();
})();
