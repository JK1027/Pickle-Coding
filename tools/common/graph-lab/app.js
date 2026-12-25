/* 함수 그래프 실험기 — 공통 도구 */
(function () {
  "use strict";

  var canvas = document.getElementById("graphCanvas");
  var ctx = canvas.getContext("2d");
  var familySel = document.getElementById("family");
  var paramBox = document.getElementById("paramControls");
  var formulaEl = document.getElementById("formula");
  var noteEl = document.getElementById("familyNote");
  var domainEl = document.getElementById("domainText");
  var traceXEl = document.getElementById("traceX");
  var traceYEl = document.getElementById("traceY");
  var tableWrap = document.getElementById("tableWrap");

  function fmt(n) {
    if (!isFinite(n)) return "정의 안 됨";
    if (Math.abs(n) >= 1e6) return Number(n).toPrecision(4);
    var r = Math.round(n * 1000) / 1000;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }

  function poly(terms) {
    var s = "";
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (Math.abs(c) < 1e-9) return;
      var neg = c < 0, ac = Math.abs(Math.round(c * 1000) / 1000);
      var coef = (v !== "" && ac === 1) ? "" : fmt(ac);
      var piece = coef + v;
      if (!s) s = (neg ? "-" : "") + piece;
      else s += (neg ? " - " : " + ") + piece;
    });
    return s || "0";
  }

  var FAMILIES = {
    linear: {
      params: [
        { key: "a", label: "기울기 a", min: -5, max: 5, step: 0.5, def: 1 },
        { key: "b", label: "y절편 b", min: -8, max: 8, step: 0.5, def: 2 }
      ],
      domain: function () { return "모든 실수"; },
      f: function (p, x) { return p.a * x + p.b; },
      formula: function (p) {
        if (p.a === 0) return "y = " + fmt(p.b) + " (상수함수 · 일차함수 아님)";
        return "y = " + poly([[p.a, "x"], [p.b, ""]]);
      },
      note: function (p) {
        if (p.a !== 0) return "";
        if (p.b === 0) return "a = 0이면 일차함수(y = ax + b, a ≠ 0)가 아니라 상수함수 y = 0의 그래프, 곧 x축입니다.";
        return "a = 0이면 일차함수(y = ax + b, a ≠ 0)가 아니라 상수함수 y = " + fmt(p.b) + "의 그래프, 곧 x축에 나란한 가로 직선이 됩니다.";
      }
    },
    quad: {
      params: [
        { key: "a", label: "x²의 계수 a", min: -2, max: 2, step: 0.25, def: 1 },
        { key: "b", label: "x의 계수 b", min: -6, max: 6, step: 0.5, def: 0 },
        { key: "c", label: "상수항 c", min: -8, max: 8, step: 0.5, def: 0 }
      ],
      domain: function () { return "모든 실수"; },
      f: function (p, x) { return p.a * x * x + p.b * x + p.c; },
      formula: function (p) {
        if (p.a === 0) return "y = " + poly([[p.b, "x"], [p.c, ""]]) + " (이차함수 아님)";
        return "y = " + poly([[p.a, "x²"], [p.b, "x"], [p.c, ""]]);
      },
      note: function (p) {
        if (p.a === 0) {
          if (p.b === 0) {
            if (p.c === 0) return "a = 0, b = 0이면 이차함수가 아니라 상수함수 y = 0의 그래프, 곧 x축입니다.";
            return "a = 0, b = 0이면 이차함수가 아니라 상수함수 y = " + fmt(p.c) + "의 그래프, 곧 x축에 나란한 가로 직선이 됩니다.";
          }
          return "a = 0이면 이차함수가 아니라 일차함수 y = " + poly([[p.b, "x"], [p.c, ""]]) + "의 그래프(직선)가 됩니다.";
        }
        return p.a > 0 ? "a > 0이면 그래프가 아래로 볼록합니다." : "a < 0이면 그래프가 위로 볼록합니다.";
      }
    },
    direct: {
      params: [{ key: "a", label: "비례상수 a", min: -5, max: 5, step: 0.5, def: 2 }],
      domain: function () { return "모든 실수"; },
      f: function (p, x) { return p.a * x; },
      formula: function (p) { return "y = " + poly([[p.a, "x"]]); },
      note: function (p) {
        if (p.a !== 0) return "";
        return "a = 0이면 정비례(y = ax, a ≠ 0)가 아니라 상수함수 y = 0의 그래프, 곧 x축입니다.";
      }
    },
    inverse: {
      params: [{ key: "a", label: "비례상수 a", min: -10, max: 10, step: 0.5, def: 6 }],
      domain: function () { return "0이 아닌 모든 실수"; },
      f: function (p, x) { return x === 0 ? NaN : p.a / x; },
      formula: function (p) {
        if (p.a === 0) return "y = 0 (x ≠ 0) · 반비례 아님";
        if (p.a === 1) return "y = 1/x";
        if (p.a === -1) return "y = -1/x";
        return "y = " + fmt(p.a) + "/x";
      },
      note: function (p) {
        if (p.a === 0) return "a = 0이면 반비례(y = a/x, a ≠ 0)가 아닙니다. y = 0/x = 0 (x ≠ 0)이라 x축에서 원점만 뺀 직선이 그려집니다.";
        return "x = 0은 분모가 0이라 제외됩니다. (x ≠ 0) — a의 부호에 따라 두 곡선이 놓이는 사분면이 달라집니다.";
      }
    },
    sqrt: {
      params: [{ key: "a", label: "계수 a", min: -5, max: 5, step: 0.5, def: 2 }],
      domain: function () { return "x ≥ 0"; },
      f: function (p, x) { return x < 0 ? NaN : p.a * Math.sqrt(x); },
      formula: function (p) {
        if (p.a === 0) return "y = 0 (x ≥ 0)";
        if (p.a === 1) return "y = √x";
        if (p.a === -1) return "y = -√x";
        return "y = " + fmt(p.a) + "√x";
      },
      note: function (p) {
        if (p.a === 0) return "a = 0이면 y = 0 (x ≥ 0)인 가로 반직선이 됩니다. √ 안이 0 이상이라야 해서 x ≥ 0에서만 정의됩니다.";
        return "√ 안이 0 이상이라야 해서 x ≥ 0에서만 정의됩니다.";
      }
    }
  };

  var famKey = "linear";
  var fam = FAMILIES[famKey];
  var params = {};
  var traceX = 2;
  var LS_KEY = "pickle-graph-lab";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* 마지막으로 보던 함수 종류와 계수를 기억한다 */
  function saveState() {
    try { window.localStorage.setItem(LS_KEY, JSON.stringify({ family: famKey, params: params })); } catch (e) {}
  }
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o) return;
      if (FAMILIES[o.family]) { famKey = o.family; fam = FAMILIES[famKey]; }
      resetParams();
      if (o.params) {
        fam.params.forEach(function (p) {
          var v = parseFloat(o.params[p.key]);
          if (isFinite(v) && v >= p.min && v <= p.max) params[p.key] = v;
        });
      }
    } catch (e) {}
  }

  var W = 0, H = 0, DPR = 1, unit = 20, xHalf = 10;
  function X(x) { return W / 2 + x * unit; }
  function Y(y) { return H / 2 - y * unit; }

  function resetParams() {
    params = {};
    fam.params.forEach(function (p) { params[p.key] = p.def; });
  }

  function buildControls() {
    paramBox.innerHTML = fam.params.map(function (p) {
      var id = "p-" + p.key;
      return '<div class="control">' +
        '<div class="control-head"><label for="' + id + '">' + p.label + '</label><span class="val" id="v-' + p.key + '">' + params[p.key] + '</span></div>' +
        '<input type="range" id="' + id + '" data-key="' + p.key + '" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + params[p.key] + '" aria-label="' + p.label + '">' +
        '</div>';
    }).join("");
    Array.prototype.forEach.call(paramBox.querySelectorAll('input[type="range"]'), function (inp) {
      inp.addEventListener("input", function () {
        var k = inp.getAttribute("data-key");
        params[k] = parseFloat(inp.value);
        document.getElementById("v-" + k).textContent = fmt(params[k]);
        update();
      });
      /* 슬라이더를 놓을 때 한 번만 부드러운 틱 (끄는 동안은 조용히) */
      inp.addEventListener("change", function () {
        var p = null;
        fam.params.forEach(function (q) { if (q.key === inp.getAttribute("data-key")) p = q; });
        var ratio = p && p.max > p.min ? (params[p.key] - p.min) / (p.max - p.min) : 0.5;
        sfx("tick", { pitch: 0.85 + ratio * 0.45 });
        saveState();
      });
    });
  }

  function syncControls() {
    fam.params.forEach(function (p) {
      var inp = document.getElementById("p-" + p.key);
      if (inp) inp.value = params[p.key];
      var v = document.getElementById("v-" + p.key);
      if (v) v.textContent = fmt(params[p.key]);
    });
  }

  function buildTable() {
    var xs = [-3, -2, -1, 0, 1, 2, 3];
    var head = '<tr><th class="left">x</th>' + xs.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>";
    var ys = xs.map(function (x) {
      var y = fam.f(params, x);
      var isHi = Math.abs(x - traceX) < 0.051;
      return '<td' + (isHi ? ' class="hi"' : "") + ">" + (isFinite(y) ? fmt(y) : "—") + "</td>";
    }).join("");
    tableWrap.innerHTML = '<table class="data"><thead>' + head + "</thead><tbody><tr><th class=\"left\">y = f(x)</th>" + ys + "</tr></tbody></table>";
  }

  function update() {
    formulaEl.textContent = fam.formula(params);
    var note = fam.note(params);
    noteEl.hidden = !note;
    noteEl.textContent = note || "";
    domainEl.textContent = fam.domain(params);
    canvas.setAttribute("aria-label", fam.formula(params) + "의 그래프가 그려진 좌표평면. 격자를 누르면 함수값을 읽습니다.");
    buildTable();
    var ty = fam.f(params, traceX);
    traceXEl.textContent = fmt(traceX);
    traceYEl.textContent = isFinite(ty) ? fmt(ty) : "정의 안 됨";
    draw();
  }

  function drawGridAndAxes() {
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
    // 축
    ctx.strokeStyle = "#7b90a2";
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), H); ctx.lineTo(X(0), 0); ctx.stroke();
    // 화살표
    ctx.fillStyle = "#7b90a2";
    ctx.beginPath(); ctx.moveTo(W, Y(0)); ctx.lineTo(W - 9, Y(0) - 4.5); ctx.lineTo(W - 9, Y(0) + 4.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0) - 4.5, 9); ctx.lineTo(X(0) + 4.5, 9); ctx.closePath(); ctx.fill();
    // 눈금 숫자
    ctx.fillStyle = "#6b7c90";
    ctx.font = '600 10.5px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    var labelStep = (unit < 15) ? 4 : 2;
    for (gx = Math.ceil(-xHalf); gx <= Math.floor(xHalf); gx++) {
      if (gx === 0 || gx % labelStep !== 0) continue;
      var tx = X(gx);
      if (tx < 10 || tx > W - 10) continue;
      ctx.fillText(String(gx), tx, Math.min(H - 15, Y(0) + 5));
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (gy = -8; gy <= 8; gy++) {
      if (gy === 0 || gy % labelStep !== 0) continue;
      var ty = Y(gy);
      if (ty < 10 || ty > H - 10) continue;
      ctx.fillText(String(gy), Math.max(16, X(0) - 6), ty);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("x", W - 14, Y(0) + 5);
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("y", X(0) + 6, 6);
  }

  function drawCurve() {
    var samples = Math.max(420, Math.floor(W));
    var f = fam.f;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.beginPath();
    var pen = false, prevX = null;
    for (var i = 0; i <= samples; i++) {
      var x = -xHalf + (2 * xHalf) * i / samples;
      var y = f(params, x);
      if (prevX !== null && ((prevX < 0 && x > 0) || (prevX > 0 && x < 0))) pen = false;
      if (!isFinite(y) || Math.abs(y) > 40) { pen = false; }
      else {
        var sx = X(x), sy = Y(y);
        if (!pen) { ctx.moveTo(sx, sy); pen = true; }
        else ctx.lineTo(sx, sy);
      }
      prevX = x;
    }
    ctx.strokeStyle = "#0b8a7a";
    ctx.lineWidth = 3.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function drawTrace() {
    var tx = X(traceX);
    var ty = fam.f(params, traceX);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.strokeStyle = "rgba(245,159,0,.72)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, H); ctx.stroke();
    if (isFinite(ty)) {
      var sy = Y(ty);
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(tx, sy); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (isFinite(ty)) {
      var py = Y(ty);
      if (py >= -30 && py <= H + 30) {
        ctx.beginPath(); ctx.arc(tx, py, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f59f00"; ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(tx, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff"; ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff";
    ctx.fillRect(0, 0, W, H);
    unit = H / 20;
    xHalf = W / (2 * unit);
    drawGridAndAxes();
    drawCurve();
    drawTrace();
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
    draw();
  }

  function pointerToX(e) {
    var r = canvas.getBoundingClientRect();
    var px = (e.clientX - r.left) * (W / r.width);
    var x = (px - W / 2) / unit;
    x = Math.round(x * 10) / 10;
    if (x < -xHalf) x = -Math.round(xHalf * 10) / 10;
    if (x > xHalf) x = Math.round(xHalf * 10) / 10;
    return x;
  }

  function setTrace(e) {
    var x = pointerToX(e);
    if (x === traceX) return;
    traceX = x;
    update();
  }

  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    sfx("tick");
    setTrace(e);
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" || e.buttons) setTrace(e);
  });

  familySel.addEventListener("change", function () {
    sfx("click");
    famKey = familySel.value;
    fam = FAMILIES[famKey];
    resetParams();
    buildControls();
    update();
    saveState();
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    sfx("click");
    resetParams();
    syncControls();
    update();
    saveState();
  });
  document.getElementById("traceReset").addEventListener("click", function () {
    sfx("pop");
    traceX = 2;
    update();
  });

  resetParams();
  loadState();
  familySel.value = famKey;
  buildControls();
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(canvas.parentElement);
  }
  window.addEventListener("resize", resize);
  resize();
  update();
})();
