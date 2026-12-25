/* ==========================================================================
   arcade/g3/unit5-trig/js/audio.js — Web Audio 합성음 (외부 음원 없음)
   구름 위 사선 사격장: 비 레버 · 비 카드 장전 · 대포 발사 · 표적 명중 · 측량 드론
   BGM: 하늘을 떠다니는 듯한 느린 펜타토닉 아르페지오(아주 작게)
   저장 키: arcade.g3.sound (grade3-plan 1.4)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g3.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  function ensure() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.40;
      master.connect(ac.destination);
    } catch (e) { return null; }
    return ac;
  }

  function tone(o) {
    if (!enabled) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.12;
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t0 + dur);
    var peak = o.gain === undefined ? 0.07 : o.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function noise(o) {
    if (!enabled) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.18;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, o.pow || 2.4);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = o.freq || 1400;
    f.Q.value = o.q || 0.9;
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------- 배경 음 (BGM) */
  var bgm = { on: false, timer: null, step: 0 };

  var SFX = {
    unlock: function () { ensure(); if (enabled) this.startBgm(); },
    startBgm: function () {
      if (!enabled || bgm.on || bgmHidden) return;
      ensure();
      bgm.on = true; bgm.step = 0;
      /* 하늘 · 구름의 사선 사격장 — 느린 펜타토닉 아르페지오 */
      var notes = [392.00, 440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00];
      bgm.timer = setInterval(function () {
        if (!enabled) return;
        var f = notes[bgm.step % notes.length];
        tone({ type: 'sine', freq: f, dur: 0.72, gain: 0.010, attack: 0.08 });
        if (bgm.step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.8, gain: 0.012, attack: 0.3 });
        if (bgm.step % 8 === 5) tone({ type: 'triangle', freq: 1046.5, dur: 0.5, gain: 0.005, attack: 0.05 });
        bgm.step++;
      }, 660);
    },
    stopBgm: function () {
      if (bgmHidden) bgmResume = false;
      if (bgm.timer) clearInterval(bgm.timer);
      bgm.timer = null; bgm.on = false;
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      if (!enabled) this.stopBgm();
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { ensure(); this.startBgm(); this.play('click'); }
      return on;
    },
    play: function (name) {
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035 });
          break;
        case 'start':
          [392, 523.25, 659.25, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'lever':
          /* 비 레버가 철컥 돌아간다 */
          noise({ dur: 0.07, gain: 0.07, freq: 2600, q: 2.0 });
          tone({ type: 'square', freq: 460, slide: 300, dur: 0.10, gain: 0.035 });
          break;
        case 'select':
          /* 비 카드 장전 */
          tone({ type: 'triangle', freq: 620, dur: 0.06, gain: 0.04 });
          tone({ type: 'triangle', freq: 880, dur: 0.09, gain: 0.035, delay: 0.05 });
          break;
        case 'dial':
          /* 각도 눈금이 한 칸 움직인다 */
          tone({ type: 'square', freq: 980, dur: 0.03, gain: 0.02 });
          break;
        case 'dialSnap':
          /* 특수각에 철컥 붙는다 */
          tone({ type: 'square', freq: 760, dur: 0.035, gain: 0.026 });
          tone({ type: 'triangle', freq: 1140, dur: 0.07, gain: 0.03, delay: 0.03 });
          break;
        case 'fire':
          /* 대포 발사 — 바람을 가르는 사선 */
          noise({ dur: 0.26, gain: 0.11, freq: 900, q: 0.6, pow: 1.4 });
          tone({ type: 'sine', freq: 240, slide: 70, dur: 0.26, gain: 0.11 });
          tone({ type: 'triangle', freq: 900, slide: 1700, dur: 0.22, gain: 0.03, delay: 0.02 });
          break;
        case 'hit':
          /* 표적 명중 */
          noise({ dur: 0.10, gain: 0.08, freq: 3200, q: 1.6 });
          tone({ type: 'triangle', freq: 880, dur: 0.10, gain: 0.055 });
          tone({ type: 'triangle', freq: 1175, dur: 0.16, gain: 0.045, delay: 0.05 });
          tone({ type: 'sine', freq: 1568, dur: 0.26, gain: 0.035, delay: 0.10 });
          break;
        case 'miss':
          /* 사선이 표적을 빗나가 튕긴다 */
          noise({ dur: 0.14, gain: 0.05, freq: 700, q: 0.6, pow: 1.5 });
          tone({ type: 'sawtooth', freq: 320, slide: 150, dur: 0.22, gain: 0.05 });
          break;
        case 'drone':
          /* 드론 모터가 한 번 돈다 */
          tone({ type: 'sawtooth', freq: 190, slide: 240, dur: 0.14, gain: 0.03 });
          noise({ dur: 0.12, gain: 0.03, freq: 1500, q: 1.2 });
          break;
        case 'droneMove':
          tone({ type: 'square', freq: 440 + Math.random() * 40, dur: 0.028, gain: 0.016 });
          break;
        case 'sqrt':
          /* ×√3 꼴 바꾸기 */
          tone({ type: 'triangle', freq: 700, dur: 0.06, gain: 0.035 });
          tone({ type: 'triangle', freq: 990, dur: 0.08, gain: 0.03, delay: 0.04 });
          break;
        case 'lock':
          /* 드론 고도 확정 */
          tone({ type: 'square', freq: 300, slide: 520, dur: 0.16, gain: 0.03 });
          noise({ dur: 0.10, gain: 0.05, freq: 1800, q: 1.4 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 300, slide: 140, dur: 0.20, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 80, dur: 0.30, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.04, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'confirm':
          tone({ type: 'triangle', freq: 520, dur: 0.07, gain: 0.03 });
          tone({ type: 'triangle', freq: 780, dur: 0.12, gain: 0.03, delay: 0.05 });
          break;
        case 'move':
          tone({ type: 'square', freq: 1080, dur: 0.028, gain: 0.016 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.10, gain: 0.026, delay: i * 0.055 });
          });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 92, slide: 56, dur: 0.9, gain: 0.085 });
          noise({ dur: 0.8, gain: 0.09, freq: 260, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.22, gain: 0.12, freq: 1800, q: 1.3 });
          tone({ type: 'square', freq: 300, slide: 120, dur: 0.24, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 0.9, gain: 0.18, freq: 440, q: 0.4, pow: 1.1 });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.10 });
          });
          break;
        case 'hurt':
          noise({ dur: 0.22, gain: 0.08, freq: 620, q: 0.6 });
          tone({ type: 'sawtooth', freq: 250, slide: 80, dur: 0.26, gain: 0.05 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.095 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.028, gain: 0.016 });
          break;
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.028 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.024, delay: 0.07 });
          break;
        case 'pause':
          tone({ type: 'triangle', freq: 520, dur: 0.09, gain: 0.03 });
          tone({ type: 'triangle', freq: 392, dur: 0.12, gain: 0.028, delay: 0.08 });
          break;
        default:
          break;
      }
    }
  };

  /* 탭 숨김·화면 잠금 — BGM을 잠시 멈추고, 숨긴 동안 게임이 BGM을 끄지 않았을 때만 돌아와 다시 켠다 (g1 audio.js와 같은 가드) */
  var bgmHidden = false, bgmResume = false;
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        bgmHidden = true;
        bgmResume = bgm.on;
        if (bgm.timer) clearInterval(bgm.timer);
        bgm.timer = null; bgm.on = false;
      } else {
        bgmHidden = false;
        var want = bgmResume; bgmResume = false;
        if (want && enabled) SFX.startBgm();
      }
    });
  } catch (e) {}

  global.SFXT = SFX;
})(window);
