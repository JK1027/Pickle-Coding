/* 수학도구 공용 효과음 — Web Audio API, 외부 오디오 파일 없음
   - window.ToolSFX
       enabled()                    지금 효과음이 켜져 있는지 (boolean)
       setEnabled(on)               켜기/끄기 설정 + localStorage 저장
       toggle()                     켜기/끄기 전환 (새 상태 반환)
       play(name[, opt])            이름별 효과음 재생. opt: pitch 배수(숫자) 또는 { pitch, vol, delay }
                                    name: click tick alarm roll win step correct wrong reveal chime pop
       mountButton(container)       container(요소 또는 선택자) 안에 무음 토글 버튼(.sfx-btn)을 붙인다
   - localStorage 키 "pickle-tools-sfx": "1" 켜짐(기본) / "0" 음소거
   - HTML에 [data-sfx-mount] 요소를 두면 페이지가 뜰 때 그 안에 토글 버튼을 자동으로 붙인다.
   - 토글 버튼은 aria-pressed(켜짐=true)와 🔊/🔇 라벨로 상태를 알린다. */
(function () {
  "use strict";

  var KEY = "pickle-tools-sfx";
  var on = true;
  try {
    var saved = window.localStorage.getItem(KEY);
    on = !(saved === "0" || saved === "off" || saved === "false");
  } catch (e) { on = true; }

  var ctx = null;
  var buttons = [];

  function save() {
    try { window.localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
  }

  function ensureCtx() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
      return ctx;
    } catch (e) { return null; }
  }

  /* 한 음: start(초)부터 dur 동안 freq(→to)로 울리는 톤 */
  function tone(c, freq, start, dur, type, vol, to) {
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || "sine";
    try { o.frequency.setValueAtTime(freq, start); } catch (e) {}
    if (to) { try { o.frequency.exponentialRampToValueAtTime(to, start + dur); } catch (e) {} }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.03);
  }

  /* 이름별 소리 — 각 음은 [주파수, 시작 오프셋(초), 길이(초), 파형, 음량, (선택)끝 주파수] */
  var RECIPES = {
    click:   [[660, 0, 0.05, "sine", 0.10]],
    tick:    [[1046.5, 0, 0.045, "triangle", 0.085]],
    pop:     [[520, 0, 0.09, "sine", 0.13, 880]],
    step:    [[587.33, 0, 0.06, "triangle", 0.09]],
    roll:    [[784, 0, 0.035, "triangle", 0.07]],
    correct: [[659.25, 0, 0.14, "sine", 0.16], [987.77, 0.1, 0.2, "sine", 0.16]],
    wrong:   [[311.13, 0, 0.16, "triangle", 0.14], [246.94, 0.13, 0.22, "triangle", 0.13]],
    reveal:  [[1174.66, 0, 0.26, "sine", 0.09], [1567.98, 0.02, 0.3, "sine", 0.07]],
    chime:   [[783.99, 0, 0.24, "sine", 0.13], [987.77, 0.11, 0.26, "sine", 0.13], [1318.51, 0.22, 0.34, "sine", 0.13]],
    alarm:   [[880, 0, 0.28, "sine", 0.2], [880, 0.34, 0.28, "sine", 0.2], [1174.66, 0.68, 0.34, "sine", 0.22]],
    win:     [[523.25, 0, 0.2, "sine", 0.15], [659.25, 0.09, 0.2, "sine", 0.15], [783.99, 0.18, 0.2, "sine", 0.15], [1046.5, 0.27, 0.32, "sine", 0.17]]
  };

  /* play("tick") / play("step", 1.2) / play("pop", { pitch: 0.8, vol: 0.7, delay: 0.05 }) */
  function play(name, opt) {
    if (!on) return false;
    var rec = RECIPES[name];
    if (!rec) return false;
    var c = ensureCtx();
    if (!c) return false;
    var pitch = 1, vol = 1, delay = 0;
    if (typeof opt === "number") pitch = opt;
    else if (opt) {
      if (opt.pitch != null) pitch = opt.pitch;
      if (opt.vol != null) vol = opt.vol;
      if (opt.delay != null) delay = opt.delay;
    }
    if (!(pitch > 0)) pitch = 1;
    if (!(vol > 0)) vol = 1;
    var t0 = c.currentTime + 0.012 + delay;
    try {
      for (var i = 0; i < rec.length; i++) {
        var n = rec[i];
        tone(c, n[0] * pitch, t0 + n[1], n[2], n[3], n[4] * vol, n[5] ? n[5] * pitch : 0);
      }
    } catch (e) { return false; }
    return true;
  }

  /* ── 무음 토글 버튼 ─────────────────────────────────── */
  function paintButton(b) {
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 음소거" : "효과음 꺼짐 — 누르면 켜기");
    b.title = on ? "효과음 켜짐 (누르면 끄기)" : "효과음 꺼짐 (누르면 켜기)";
    b.innerHTML = '<span class="sfx-ico" aria-hidden="true">' + (on ? "🔊" : "🔇") + '</span>' +
      '<span class="sfx-lbl">' + (on ? "효과음" : "음소거") + '</span>';
  }

  function syncButtons() {
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i] && buttons[i].parentNode) paintButton(buttons[i]);
      else buttons.splice(i--, 1);
    }
  }

  function setEnabled(next) {
    on = !!next;
    save();
    syncButtons();
    return on;
  }

  function toggle() {
    if (on) {
      /* 음소거 직전에 짧은 클릭음을 한 번 내 소리가 꺼졌음을 귀로도 알린다 */
      play("click");
      return setEnabled(false);
    }
    setEnabled(true);
    play("pop");
    return on;
  }

  function mountButton(container) {
    var el = container;
    if (typeof container === "string") el = document.querySelector(container);
    if (!el) return null;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sfx-btn";
    b.setAttribute("data-sfx-toggle", "");
    paintButton(b);
    b.addEventListener("click", function () { toggle(); });
    buttons.push(b);
    el.appendChild(b);
    return b;
  }

  function autoMount() {
    var slots = document.querySelectorAll("[data-sfx-mount]");
    for (var i = 0; i < slots.length; i++) {
      if (!slots[i].querySelector(".sfx-btn")) mountButton(slots[i]);
    }
  }

  window.ToolSFX = {
    enabled: function () { return on; },
    setEnabled: setEnabled,
    toggle: toggle,
    play: play,
    mountButton: mountButton,
    sounds: Object.keys(RECIPES)
  };

  /* 첫 터치·키 입력에서 오디오 컨텍스트를 미리 깨워 둔다(모바일 자동재생 정책) */
  function unlock() { if (on) ensureCtx(); }
  document.addEventListener("pointerdown", unlock, { once: true, passive: true });
  document.addEventListener("keydown", unlock, { once: true });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})();
