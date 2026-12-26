/* 삼각비 실험기 — 중3 도구 (기본: 0°~90° 직각삼각형 · 확장: 단위원 0°~360°) */
(function () {
  "use strict";

  var canvas = document.getElementById("trigCanvas");
  var ctx = canvas.getContext("2d");
  var thetaRange = document.getElementById("thetaRange");
  var thetaOut = document.getElementById("thetaOut");
  var snapSeg = document.getElementById("snapSeg");
  var modeSeg = document.getElementById("modeSeg");
  var modeHint = document.getElementById("modeHint");
  var snapHint = document.getElementById("snapHint");
  var stageNote = document.getElementById("trigStageNote");
  var maskBtn = document.getElementById("maskBtn");
  var stTheta = document.getElementById("stTheta");
  var stSin = document.getElementById("stSin");
  var stCos = document.getElementById("stCos");
  var stTan = document.getElementById("stTan");
  var trigFormula = document.getElementById("trigFormula");
  var trigNote = document.getElementById("trigNote");

  /* ── 효과음(Web Audio API, 외부 파일 없음) · localStorage 공용 음소거 ── */
  var SFX_KEY = "pickle-tools-sfx";
  var sfxCtx = null;
  function sfxEnabled() {
    try { var v = localStorage.getItem(SFX_KEY); return !(v === "0" || v === "off" || v === "false"); }
    catch (e) { return true; }
  }
  function sfxSave(on) { try { localStorage.setItem(SFX_KEY, on ? "1" : "0"); } catch (e) {} }
  function sfxPlay(name) {
    if (!sfxEnabled()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === "suspended" && sfxCtx.resume) sfxCtx.resume();
      var t0 = sfxCtx.currentTime;
      var seq = {
        click: [[520, 0, 0.05, 0.05]],
        correct: [[660, 0, 0.09, 0.07], [880, 0.09, 0.14, 0.07]],
        wrong: [[240, 0, 0.12, 0.06], [180, 0.12, 0.16, 0.06]],
        reveal: [[480, 0, 0.08, 0.05], [640, 0.08, 0.12, 0.05]],
        chime: [[523.25, 0, 0.14, 0.06], [659.25, 0.11, 0.14, 0.06], [783.99, 0.22, 0.24, 0.06]],
        pop: [[700, 0, 0.06, 0.05]]
      }[name] || [[520, 0, 0.05, 0.05]];
      seq.forEach(function (n) {
        var o = sfxCtx.createOscillator(), g = sfxCtx.createGain();
        o.type = name === "wrong" ? "triangle" : "sine";
        o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t0 + n[1]);
        g.gain.exponentialRampToValueAtTime(n[3], t0 + n[1] + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
        o.connect(g); g.connect(sfxCtx.destination);
        o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.02);
      });
    } catch (e) {}
  }
  function sfxInit() {
    var b = document.getElementById("sfxBtn");
    if (!b) return;
    function paint() {
      var on = sfxEnabled();
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "🔊 효과음 켜짐" : "🔇 효과음 꺼짐";
      b.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    }
    b.addEventListener("click", function () {
      var next = !sfxEnabled();
      sfxSave(next);
      paint();
      if (next) sfxPlay("click");
    });
    paint();
  }
  var srTimer = null;
  function announce(text) {
    var el = document.getElementById("srLive");
    if (!el) return;
    clearTimeout(srTimer);
    srTimer = setTimeout(function () { el.textContent = text; }, 650);
  }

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

  var mode = "basic"; /* basic: 0°~90° 직각삼각형(중3 기본) / ext: 단위원 확장 0°~360° */
  var theta = 30;
  var masked = false;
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

  function applyModeUI() {
    var isBasic = mode === "basic";
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === mode ? "true" : "false");
    });
    Array.prototype.forEach.call(snapSeg.querySelectorAll("button"), function (b) {
      if (b.getAttribute("data-ext")) b.hidden = isBasic;
    });
    thetaRange.max = isBasic ? "90" : "360";
    thetaRange.setAttribute("aria-label", isBasic ? "각 θ (중3 기본 0°~90°)" : "각 θ (확장 단위원 0°~360°)");
    if (modeHint) {
      modeHint.textContent = isBasic
        ? "중3 교육과정의 삼각비는 0°~90°의 직각삼각형에서 정의합니다. 빗변을 1로 두면 높이 = sin θ, 밑변 = cos θ예요."
        : "확장(심화) 보기: 0°~360° 단위원에서 사분면 부호와 tan의 부호까지 탐색합니다. 중3 교육과정 범위 밖의 심화 내용이에요.";
    }
    if (snapHint) {
      snapHint.textContent = isBasic
        ? "기본 보기에는 0°·30°·45°·60°·90° 특수각만 보입니다. 확장 보기에서 120°~270°도 눌러 보세요."
        : "확장 보기에서는 0°~270°의 특수각 버튼이 모두 보입니다.";
    }
    if (stageNote) {
      stageNote.textContent = isBasic
        ? "빗변 OP = 1인 직각삼각형입니다. 높이가 sin θ, 밑변이 cos θ, 빗변이 1이에요. P를 끌면 0°~90° 안에서 각이 바뀝니다."
        : "초록 점 P의 좌표가 (cos θ, sin θ)입니다. P를 끌면 0°~360°로 각이 바뀝니다.";
    }
  }

  function setMode(next) {
    if (next !== "basic" && next !== "ext") return;
    mode = next;
    var before = theta;
    if (mode === "basic" && theta > 90) theta = 90;
    applyModeUI();
    if (mode === "basic" && before > 90 && modeHint) {
      modeHint.textContent = "기본 보기는 0°~90°까지만 다뤄요. θ를 90°로 맞췄어요. (90°를 넘는 각은 확장 보기에서)";
    }
    update();
  }

  function update() {
    theta = Math.max(0, Math.min(mode === "basic" ? 90 : 360, Math.round(theta)));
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

    var f;
    if (mode === "basic") {
      f = "직각삼각형에서 θ = " + theta + "° → sin " + theta + "° = 높이 ÷ 빗변 = " + sinTxt +
        ", cos " + theta + "° = 밑변 ÷ 빗변 = " + cosTxt + ", tan " + theta + "° = 높이 ÷ 밑변 = " + tanTxt + ".";
      if (tn === null) f += " cos " + theta + "° = 0이라 밑변이 0이 되어 tan " + theta + "°는 정의되지 않습니다.";
    } else {
      f = "단위원에서 θ = " + theta + "° → sin " + theta + "° = " + sinTxt + ", cos " + theta + "° = " + cosTxt + ", tan " + theta + "° = " + tanTxt + ".";
      if (tn === null) f += " cos " + theta + "° = 0이라 0으로 나눌 수 없어 tan " + theta + "°는 정의되지 않습니다.";
      f += " · " + quadrantText(theta) + ".";
    }
    trigFormula.textContent = f;

    var s2 = sn * sn, c2 = cs * cs;
    trigNote.hidden = false;
    var idLine = "sin²θ + cos²θ = (" + fmtRad(sn) + ")² + (" + fmtRad(cs) + ")² = " + s2.toFixed(3) + " + " + c2.toFixed(3) + " = " + (s2 + c2).toFixed(3) + " ✓";
    if (mode === "basic") {
      trigNote.textContent = "중3 기본 보기 · 빗변 OP = 1인 직각삼각형: 높이 = sin θ, 밑변 = cos θ, tan θ = 높이 ÷ 밑변. " + idLine + " (피타고라스 정리)";
    } else {
      trigNote.textContent = idLine + " — 단위원의 반지름이 1이기 때문입니다. · 확장(심화) 보기: 사분면 부호와 90°~360°는 중3 교육과정 밖의 심화 내용입니다.";
    }

    var canvasLabel = mode === "basic"
      ? "0도에서 90도 사이의 직각삼각형. 각 θ는 " + theta + "도, 높이 sin θ는 " + sinTxt + ", 밑변 cos θ는 " + cosTxt + ", 빗변은 1."
      : "단위원 위의 점 P. 각 θ는 " + theta + "도, sin θ는 " + sinTxt + ", cos θ는 " + cosTxt + ".";
    if (window.ToolMask) ToolMask.aria(canvas, canvasLabel);
    else canvas.setAttribute("aria-label", canvasLabel);

    if (mode === "basic") drawBasic(sn, cs);
    else drawExt(sn, cs, tn);

    if (!masked) announce("θ " + theta + "도일 때 sin " + sinTxt + ", cos " + cosTxt + ", tan " + tanTxt + "입니다. " + (mode === "basic" ? "중3 기본 직각삼각형 보기." : "확장 단위원 보기."));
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
  function head(x1, y1, x2, y2, color, lw) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 1.8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1), s = 8;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a - 0.4), y2 - s * Math.sin(a - 0.4));
    ctx.lineTo(x2 - s * Math.cos(a + 0.4), y2 - s * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  /* ── 중3 기본 보기: 0°~90° 직각삼각형 (빗변 1) ── */
  function drawBasic(sn, cs) {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fbfdff"; ctx.fillRect(0, 0, W, H);

    var padL = 44, padR = 28, padT = 26, padB = 40;
    var availW = W - padL - padR, availH = H - padT - padB;
    unit = Math.min(availW / 1.55, availH / 1.35);
    cx = padL + (availW - unit * 1.35) / 2;
    cy = H - padB;
    var fs = Math.max(10.5, Math.min(13, unit * 0.075));
    var apex = { x: X(cs), y: Y(sn) };
    var foot = { x: X(cs), y: Y(0) };

    /* 격자 (0~1.5) */
    var g;
    for (g = 0; g <= 1.5001; g += 0.5) {
      ctx.strokeStyle = Math.abs(g % 1) < 1e-9 ? "#e4eff6" : "#f1f7fb"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(g), Y(1.35)); ctx.lineTo(X(g), Y(0)); ctx.stroke();
      if (g > 0) { ctx.beginPath(); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(1.5), Y(g)); ctx.stroke(); }
    }
    /* 축 */
    head(X(0), Y(0), X(1.52) + 12, Y(0), "#7b90a2", 1.8);
    head(X(0), Y(0), X(0), Y(1.4), "#7b90a2", 1.8);
    text("x", W - 14, Y(0) + 16, "#485e72", fs);
    text("y", X(0) + 15, 14, "#485e72", fs);
    text("O", X(0) - 13, Y(0) + 14, "#485e72", fs);
    text("1", X(1), Y(0) + 14, "#6b7c90", 10.5);
    text("1", X(0) - 14, Y(1), "#6b7c90", 10.5);

    /* 사분원 호 (0°~90°) */
    ctx.save();
    ctx.strokeStyle = "rgba(107,91,224,.45)"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(X(0), Y(0), unit, -Math.PI / 2, 0, false); ctx.stroke();
    ctx.restore();
    text("빗변 = 1", X(cs / 2) - 10, Y(sn / 2) - 4, "#4a31c0", fs, "right");

    /* 직각삼각형 */
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0)); ctx.lineTo(foot.x, foot.y); ctx.lineTo(apex.x, apex.y); ctx.closePath();
    ctx.fillStyle = "rgba(47,127,224,.12)"; ctx.fill();
    ctx.strokeStyle = "#1f3348"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();

    /* 직각 표시 */
    var rq = Math.min(12, Math.max(7, unit * 0.06));
    if (cs > 0.06 && sn > 0.06) {
      ctx.strokeStyle = "#17243a"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(foot.x - rq, foot.y); ctx.lineTo(foot.x - rq, foot.y - rq); ctx.lineTo(foot.x, foot.y - rq);
      ctx.stroke();
    }

    /* 밑변(cos)·높이(sin) */
    if (cs > 0.05) text("밑변 = cos θ", X(cs / 2), Y(0) + 16, "#1c63bd", fs);
    if (sn > 0.05) text("높이 = sin θ", X(cs) + 10, Y(sn / 2), "#c96a06", fs, "left");
    if (cs <= 0.05) text("밑변 = 0", X(0) + 9, Y(0) + 16, "#1c63bd", fs, "left");

    /* 각 호 */
    if (theta > 0) {
      ctx.beginPath(); ctx.arc(X(0), Y(0), Math.max(18, unit * 0.24), -rad(theta), 0, false);
      ctx.strokeStyle = "#e07b0c"; ctx.lineWidth = 3; ctx.stroke();
    }
    var mid = rad(theta) / 2;
    text(theta + "°", X(0) + Math.cos(mid) * unit * 0.35, Y(0) - Math.sin(mid) * unit * 0.35, "#a4610a", fs + 1);

    /* 점 P */
    ctx.beginPath(); ctx.arc(apex.x, apex.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#0b8a7a"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    text("P", apex.x + 15, apex.y - 12, "#0b6b60", fs + 2);
    text("H", foot.x + 13, foot.y - 12, "#485e72", fs);
    text("📐 중3 기본 · 0°~90° 직각삼각형", 14, 16, "#5b3fd0", fs * 0.9, "left");
  }

  /* ── 확장 보기: 단위원 0°~360° ── */
  function drawExt(sn, cs, tn) {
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
    var midA = (theta === 0 || theta === 360) ? 0 : theta / 2;
    var lr = 0.44 * unit;
    var lx = cx + lr * Math.cos(rad(midA)), ly = cy - lr * Math.sin(rad(midA));
    if (theta < 10 || theta === 360) { lx = cx + 0.46 * unit; ly = cy - 0.16 * unit; }
    text(theta + "°", lx, ly + (theta === 0 ? 0 : 4), "#a4610a", fs + 1);

    /* 점 P */
    ctx.beginPath(); ctx.arc(X(cs), Y(sn), 8, 0, Math.PI * 2);
    ctx.fillStyle = "#0b8a7a"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    var dl = Math.hypot(cs, sn) || 1;
    text("P", X(cs) + (cs / dl) * 0.23 * unit, Y(sn) - (sn / dl) * 0.23 * unit, "#0b6b60", fs + 2);

    /* 확장 보기 표시 */
    text("🧭 확장 보기 · 단위원 0°~360° (심화)", 12, 14, "#5b3fd0", fs * 0.88, "left");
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
    var sn = clean(Math.sin(r)), cs = clean(Math.cos(r));
    if (mode === "basic") drawBasic(sn, cs); else drawExt(sn, cs, cs === 0 ? null : sn / cs);
  }

  var dragging = false;
  function pointerDeg(e) {
    var rect = canvas.getBoundingClientRect();
    var px = (e.clientX - rect.left) * (W / rect.width);
    var py = (e.clientY - rect.top) * (H / rect.height);
    if (mode === "basic") {
      /* 기본 보기: 원점 O 기준 각을 0°~90°로 제한 */
      var bx = X(0), by = Y(0);
      var dxB = px - bx, dyB = by - py;
      var degB = Math.atan2(dyB, dxB) * 180 / Math.PI;
      return Math.round(Math.max(0, Math.min(90, degB)));
    }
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
    var next = pointerDeg(e);
    if (next !== theta) { theta = next; update(); }
  });
  function endDrag() { dragging = false; }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  thetaRange.addEventListener("input", function () {
    theta = parseInt(thetaRange.value, 10);
    update();
  });
  thetaRange.addEventListener("change", function () { sfxPlay("click"); });
  snapSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-deg]");
    if (!b || b.hidden) return;
    theta = parseInt(b.getAttribute("data-deg"), 10);
    if (mode === "basic" && theta > 90) theta = 90;
    sfxPlay(EXACT[String(theta)] ? "chime" : "click");
    update();
  });
  if (modeSeg) modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    sfxPlay("click");
    setMode(b.getAttribute("data-mode"));
  });

  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked);
    else document.body.classList.toggle("masked", masked);
    if (maskBtn) {
      maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
      maskBtn.textContent = masked ? "🙉 가리기 끄기" : "🙈 삼각비 값 가리기";
    }
  }
  if (maskBtn) maskBtn.addEventListener("click", function () {
    masked = !masked;
    applyMask();
    sfxPlay("reveal");
    update();
  });

  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener("resize", resize);
  sfxInit();
  applyModeUI();
  applyMask();
  resize();
  update();
})();
