/* 수업 타이머 · 스톱워치 — 공통 수업 진행 도구 */
(function () {
  "use strict";

  var display = document.getElementById("display");
  var timerStage = document.getElementById("timerStage");
  var modeLabel = document.getElementById("modeLabel");
  var statusLine = document.getElementById("statusLine");
  var timerBar = document.getElementById("timerBar");
  var modeSeg = document.getElementById("modeSeg");
  var presetRow = document.getElementById("presetRow");
  var presetBox = document.getElementById("presetBox");
  var customMin = document.getElementById("customMin");
  var applyCustom = document.getElementById("applyCustom");
  var addMinBtn = document.getElementById("addMin");
  var startBtn = document.getElementById("startBtn");
  var resetBtn = document.getElementById("resetBtn");
  var lapRow = document.getElementById("lapRow");
  var lapBtn = document.getElementById("lapBtn");
  var lapList = document.getElementById("lapList");
  var st1l = document.getElementById("st1l"), st1 = document.getElementById("st1");
  var st2 = document.getElementById("st2"), st3 = document.getElementById("st3"), st4 = document.getElementById("st4");
  var timerFormula = document.getElementById("timerFormula");

  var DEFAULT_MIN = 5;
  var LS_KEY = "pickle-timer-lab-preset";
  var S = {
    mode: "countdown",
    running: false,
    finished: false,
    presetMs: DEFAULT_MIN * 60000,
    remainingMs: DEFAULT_MIN * 60000,
    endAt: 0,
    elapsedMs: 0,
    swStart: 0,
    laps: [],
    presetMin: DEFAULT_MIN,
    lastTickSec: -1
  };

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* 마지막으로 쓴 시간을 기억해 다음 수업에서도 그대로 쓴다 */
  function savePreset() {
    try { window.localStorage.setItem(LS_KEY, String(S.presetMin ? S.presetMin : (S.presetMs / 60000))); } catch (e) {}
  }
  function loadPreset() {
    try {
      var v = parseFloat(window.localStorage.getItem(LS_KEY));
      if (!isFinite(v) || v <= 0 || v > 180) return;
      S.presetMin = (v === Math.round(v)) ? v : 0;
      S.presetMs = Math.round(v * 60000);
      S.remainingMs = S.presetMs;
      customMin.value = v;
    } catch (e) {}
  }

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function fmtCountdown(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    return h > 0 ? h + ":" + pad2(m) + ":" + pad2(s) : pad2(m) + ":" + pad2(s);
  }

  function fmtStopwatch(ms) {
    var totalCs = Math.max(0, Math.floor(ms / 10));
    var cs = totalCs % 100;
    var totalS = Math.floor(totalCs / 100);
    var h = Math.floor(totalS / 3600);
    var m = Math.floor((totalS % 3600) / 60);
    var s = totalS % 60;
    return (h > 0 ? h + ":" + pad2(m) : pad2(m)) + ":" + pad2(s) + "." + pad2(cs);
  }

  function fmtDur(ms) {
    var total = Math.round(ms / 1000);
    var m = Math.floor(total / 60);
    var s = total % 60;
    var out = (m > 0 ? m + "분 " : "") + s + "초";
    return m === 0 && s === 0 ? "0초" : out.replace(/^0분 /, "");
  }

  function clockAt(date) {
    return pad2(date.getHours()) + ":" + pad2(date.getMinutes());
  }

  function clockAtSec(date) {
    return pad2(date.getHours()) + ":" + pad2(date.getMinutes()) + ":" + pad2(date.getSeconds());
  }

  function currentRemaining() {
    if (S.mode === "countdown" && S.running) return Math.max(0, S.endAt - now());
    return S.remainingMs;
  }

  function currentElapsed() {
    if (S.running) return S.elapsedMs + (now() - S.swStart);
    return S.elapsedMs;
  }

  function finishCountdown() {
    S.running = false;
    S.finished = true;
    S.remainingMs = 0;
    timerStage.classList.add("done");
    sfx("alarm");
    update();
  }

  function tick() {
    if (!S.running) return;
    if (S.mode === "countdown") {
      var rem = S.endAt - now();
      if (rem <= 0) { finishCountdown(); return; }
      S.remainingMs = rem;
    }
    /* 스톱워치: 경과 시간은 currentElapsed() = S.elapsedMs + (now − S.swStart) 로
       매번 새로 계산한다. 여기서 S.elapsedMs 에 다시 더하면 틱마다 시간이 겹쳐 쌓여
       (50ms 틱 기준 1초에 10.5초) 빨라지므로 건드리지 않는다. */
    paintLive();
  }

  function renderLaps() {
    var lapBase = 0;
    lapList.innerHTML = "";
    S.laps.forEach(function (ms, i) {
      var li = document.createElement("li");
      li.textContent = "랩 " + (i + 1) + " · " + fmtStopwatch(ms - lapBase) + " (누적 " + fmtStopwatch(ms) + ")";
      lapBase = ms;
      lapList.appendChild(li);
    });
  }

  function paintLive() {
    if (S.mode === "countdown") {
      var rem = currentRemaining();
      display.textContent = fmtCountdown(rem);
      st1.textContent = fmtDur(rem);
      timerBar.style.width = Math.max(0, Math.min(100, S.presetMs ? (rem / S.presetMs) * 100 : 0)) + "%";
      if (S.running) {
        var end = new Date(Date.now() + rem);
        var line = "⏳ " + clockAt(end) + " 종료 예정 · 이 화면을 켜 두세요.";
        /* 50ms마다 같은 문장을 다시 넣지 않아 화면 낭독기 낭독이 반복되지 않게 한다 */
        if (statusLine.textContent !== line) statusLine.textContent = line;
        statusLine.className = "timer-status";
        st2.textContent = clockAt(end) + " (" + clockAtSec(end) + ")";
        st4.textContent = "진행 중";
        /* 카운트다운 마지막 5초: 남은 초가 바뀔 때마다 째깍 */
        var secLeft = Math.ceil(rem / 1000);
        if (secLeft > 0 && secLeft <= 5 && secLeft !== S.lastTickSec) {
          S.lastTickSec = secLeft;
          sfx("tick", { pitch: 0.9 + (5 - secLeft) * 0.04 });
        }
      }
    } else {
      var el = currentElapsed();
      display.textContent = fmtStopwatch(el);
      st1.textContent = fmtStopwatch(el);
      st2.textContent = "—";
      if (S.running) {
        var swLine = "⏲️ 스톱워치로 시간을 재고 있습니다…";
        if (statusLine.textContent !== swLine) statusLine.textContent = swLine;
        statusLine.className = "timer-status";
        st4.textContent = "측정 중";
      }
    }
  }

  function update() {
    var isCd = S.mode === "countdown";
    display.className = "timer-digits" + (isCd ? "" : " sw");
    timerStage.className = "timer-stage" + (isCd ? "" : " stop") + (S.finished && isCd ? " done" : "");
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === S.mode ? "true" : "false");
    });
    presetBox.hidden = !isCd;
    addMinBtn.hidden = !isCd;
    lapRow.hidden = isCd;
    lapList.hidden = isCd;
    if (!isCd) renderLaps();

    if (isCd) {
      Array.prototype.forEach.call(presetRow.querySelectorAll("button"), function (b) {
        var on = parseInt(b.getAttribute("data-min"), 10) === S.presetMin && Math.abs(S.presetMs - S.presetMin * 60000) < 1;
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      modeLabel.textContent = "카운트다운 · " + (S.presetMin ? S.presetMin + "분" : fmtDur(S.presetMs));
      if (S.running) {
        startBtn.textContent = "⏸ 일시정지";
        statusLine.textContent = "⏳ " + S.presetMin + "분 카운트다운이 진행 중입니다.";
        st4.textContent = "진행 중";
        var end = new Date(Date.now() + currentRemaining());
        st2.textContent = clockAt(end) + " (" + clockAtSec(end) + ")";
      } else if (S.finished) {
        startBtn.textContent = "▶ 다시 시작";
        statusLine.textContent = "⏰ 시간 종료! 소리와 함께 깜빡였습니다. 다시 시작하거나 리셋하세요.";
        statusLine.className = "timer-status warn";
        st4.textContent = "시간 종료";
        st2.textContent = clockAt(new Date()) + " (종료)";
      } else if (S.remainingMs < S.presetMs) {
        startBtn.textContent = "▶ 계속하기";
        statusLine.textContent = "⏸ 일시정지됨 — 남은 시간 " + fmtDur(S.remainingMs);
        statusLine.className = "timer-status";
        st2.textContent = "일시정지 중";
        st4.textContent = "일시정지";
      } else {
        startBtn.textContent = "▶ 시작";
        statusLine.textContent = "시작 버튼을 누르면 " + fmtDur(S.presetMs) + " 카운트다운이 시작됩니다.";
        statusLine.className = "timer-status";
        st2.textContent = "—";
        st4.textContent = "대기";
      }
      st1l.textContent = "남은 시간";
      st3.textContent = fmtDur(S.presetMs);
      timerFormula.innerHTML = "카운트다운 " + fmtDur(S.presetMs) + " = " + Math.round(S.presetMs / 1000) + "초 · 시작하면 지금 시각에 남은 시간을 더한 <b>종료 예정 시각</b>을 보여 줍니다.";
    } else {
      modeLabel.textContent = "스톱워치";
      var el = currentElapsed();
      if (S.running) {
        startBtn.textContent = "⏸ 일시정지";
        statusLine.textContent = "⏲️ 스톱워치로 시간을 재고 있습니다…";
        statusLine.className = "timer-status";
        st4.textContent = "측정 중";
      } else if (el > 0) {
        startBtn.textContent = "▶ 계속하기";
        statusLine.textContent = "⏸ 일시정지됨 — 경과 " + fmtStopwatch(el);
        statusLine.className = "timer-status";
        st4.textContent = "일시정지";
      } else {
        startBtn.textContent = "▶ 시작";
        statusLine.textContent = "스톱워치를 시작하면 0.01초 단위로 시간을 잽니다.";
        statusLine.className = "timer-status";
        st4.textContent = "대기";
      }
      st1l.textContent = "경과 시간";
      st3.textContent = S.laps.length ? "랩 " + S.laps.length + "개 기록됨" : "—";
      timerFormula.innerHTML = "스톱워치는 <b>랩 기록</b> 버튼으로 구간 시간을 남길 수 있습니다. 리셋하면 0부터 다시 잽니다.";
    }
    paintLive();
  }

  function setPreset(min) {
    S.mode = "countdown";
    S.running = false;
    S.finished = false;
    S.presetMin = min;
    S.presetMs = Math.round(min * 60000);
    S.remainingMs = S.presetMs;
    S.lastTickSec = -1;
    timerStage.classList.remove("done");
    customMin.value = min;
    savePreset();
    update();
  }

  function setCustom() {
    var raw = parseFloat(customMin.value);
    if (!isFinite(raw) || raw <= 0) {
      statusLine.textContent = "0보다 큰 분 단위 숫자를 넣어 주세요. (예: 1.5 → 1분 30초)";
      statusLine.className = "timer-status warn";
      sfx("wrong");
      return;
    }
    var v = raw, clamped = false;
    if (v < 0.1) { v = 0.1; clamped = true; }
    if (v > 180) { v = 180; clamped = true; }
    v = Math.round(v * 100) / 100;
    customMin.value = v;
    S.mode = "countdown";
    S.running = false;
    S.finished = false;
    S.presetMin = (v === Math.round(v)) ? v : 0;
    S.presetMs = Math.round(v * 60000);
    S.remainingMs = S.presetMs;
    S.lastTickSec = -1;
    timerStage.classList.remove("done");
    savePreset();
    update();
    if (clamped) {
      statusLine.textContent = "타이머는 0.1~180분까지 넣을 수 있어요 — " + fmtDur(S.presetMs) + "으로 맞췄어요.";
      statusLine.className = "timer-status warn";
    }
  }

  function toggleStart() {
    sfx("click");
    if (S.mode === "countdown") {
      if (S.running) {
        S.remainingMs = Math.max(0, S.endAt - now());
        S.running = false;
      } else {
        if (S.finished || S.remainingMs <= 0) { S.remainingMs = S.presetMs; S.finished = false; S.lastTickSec = -1; }
        if (S.remainingMs > 5000) S.lastTickSec = -1;
        S.endAt = now() + S.remainingMs;
        S.running = true;
        timerStage.classList.remove("done");
      }
    } else {
      if (S.running) {
        S.elapsedMs = currentElapsed();
        S.running = false;
      } else {
        S.swStart = now();
        S.running = true;
      }
    }
    update();
  }

  function reset() {
    sfx("click");
    S.running = false;
    S.finished = false;
    S.lastTickSec = -1;
    timerStage.classList.remove("done");
    if (S.mode === "countdown") {
      S.remainingMs = S.presetMs;
    } else {
      S.elapsedMs = 0;
      S.laps = [];
      renderLaps();
    }
    update();
  }

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    var m = b.getAttribute("data-mode");
    if (m === S.mode) return;
    sfx("click");
    S.running = false;
    S.finished = false;
    S.lastTickSec = -1;
    timerStage.classList.remove("done");
    S.mode = m;
    if (m === "stopwatch") { S.elapsedMs = 0; S.laps = []; }
    else if (S.remainingMs <= 0) S.remainingMs = S.presetMs;
    update();
  });

  presetRow.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-min]");
    if (!b) return;
    sfx("click");
    setPreset(parseInt(b.getAttribute("data-min"), 10));
  });

  applyCustom.addEventListener("click", function () { sfx("click"); setCustom(); });
  customMin.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); sfx("click"); setCustom(); }
  });

  addMinBtn.addEventListener("click", function () {
    if (S.mode !== "countdown") return;
    sfx("pop");
    S.remainingMs = (S.running ? Math.max(0, S.endAt - now()) : S.remainingMs) + 60000;
    if (S.running) S.endAt += 60000;
    S.presetMs = Math.max(S.presetMs, S.remainingMs);
    S.presetMin = S.presetMs % 60000 === 0 ? S.presetMs / 60000 : 0;
    S.finished = false;
    S.lastTickSec = -1;
    timerStage.classList.remove("done");
    update();
  });

  startBtn.addEventListener("click", toggleStart);
  resetBtn.addEventListener("click", reset);
  lapBtn.addEventListener("click", function () {
    if (S.mode !== "stopwatch") return;
    sfx("pop");
    S.laps.push(currentElapsed());
    renderLaps();
    update();
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && S.running) tick();
  });

  /* 타이머는 하나만 돌린다(이중 등록되면 같은 시간을 여러 번 그려 빨라 보임). */
  if (window.__timerLabTickId) clearInterval(window.__timerLabTickId);
  window.__timerLabTickId = setInterval(function () { if (S.running) tick(); }, 50);
  loadPreset();
  update();
})();
