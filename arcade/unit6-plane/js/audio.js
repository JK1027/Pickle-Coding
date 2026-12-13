/* ==========================================================================
   arcade/unit6-plane/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   망치질 · 자원 획득 · 다각형 건설 완성 · 슬라임 · 감시탑 탐조등 · 피버
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.6.shelter-craft.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  function ensure() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.42;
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

  var SFX = {
    unlock: function () { ensure(); },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { ensure(); this.play('click'); }
      return on;
    },
    play: function (name, opt) {
      opt = opt || {};
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 700, dur: 0.045, gain: 0.04 });
          break;
        case 'start':
          [392, 523.25, 659.25].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'step':
          noise({ dur: 0.05, gain: 0.022, freq: 900 + Math.random() * 500, q: 0.8, pow: 2.6 });
          break;
        case 'pick':
          /* 자원 획득 — 짧은 유리 종소리 */
          tone({ type: 'sine', freq: 1180 + (opt.n || 0) * 70, slide: 1720, dur: 0.09, gain: 0.045 });
          tone({ type: 'triangle', freq: 2200, dur: 0.06, gain: 0.018, delay: 0.02 });
          break;
        case 'gauge':
          tone({ type: 'triangle', freq: 520, dur: 0.04, gain: 0.016 });
          break;
        case 'hammer':
          /* 망치질 — 둔탁 + 나무 틱 */
          noise({ dur: 0.07, gain: 0.10, freq: 480, q: 0.7, pow: 2.0 });
          tone({ type: 'square', freq: 190, slide: 120, dur: 0.07, gain: 0.035 });
          break;
        case 'build':
          /* 다각형 완성 — 망치 세 번 + 상승 아르페지오 */
          [0, 0.09, 0.18].forEach(function (d) {
            noise({ dur: 0.06, gain: 0.09, freq: 520, q: 0.7, pow: 2.0, delay: d });
            tone({ type: 'square', freq: 200, slide: 130, dur: 0.06, gain: 0.03, delay: d });
          });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.05, delay: 0.24 + i * 0.07 });
          });
          break;
        case 'correct':
          tone({ type: 'triangle', freq: 784, dur: 0.12, gain: 0.05 });
          tone({ type: 'sine', freq: 1046.5, dur: 0.18, gain: 0.045, delay: 0.07 });
          break;
        case 'wrong':
          /* 삐끗 — 낮게 가라앉는 두 음 */
          tone({ type: 'sawtooth', freq: 300, slide: 170, dur: 0.2, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 90, dur: 0.28, gain: 0.07, delay: 0.04 });
          noise({ dur: 0.18, gain: 0.05, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'lowres':
          tone({ type: 'triangle', freq: 300, dur: 0.07, gain: 0.04 });
          tone({ type: 'triangle', freq: 240, dur: 0.1, gain: 0.04, delay: 0.08 });
          break;
        case 'slime':
          tone({ type: 'sine', freq: 260, slide: 420, dur: 0.1, gain: 0.03, delay: opt.delay || 0 });
          break;
        case 'squash':
          tone({ type: 'sine', freq: 420, slide: 120, dur: 0.16, gain: 0.07 });
          noise({ dur: 0.12, gain: 0.07, freq: 900, q: 1.0, pow: 2.0 });
          break;
        case 'bolt':
          tone({ type: 'square', freq: 1500, slide: 900, dur: 0.04, gain: 0.013 });
          break;
        case 'zap':
          tone({ type: 'sawtooth', freq: 900, slide: 260, dur: 0.07, gain: 0.016 });
          noise({ dur: 0.05, gain: 0.02, freq: 3000, q: 2.0 });
          break;
        case 'hurt':
          noise({ dur: 0.2, gain: 0.09, freq: 600, q: 0.6 });
          tone({ type: 'sawtooth', freq: 240, slide: 80, dur: 0.24, gain: 0.05 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.11, gain: 0.032, delay: i * 0.06 });
          });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 90, slide: 60, dur: 0.8, gain: 0.09 });
          noise({ dur: 0.7, gain: 0.1, freq: 300, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.18, gain: 0.12, freq: 1800, q: 1.4 });
          tone({ type: 'square', freq: 320, slide: 140, dur: 0.2, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 0.8, gain: 0.2, freq: 500, q: 0.4, pow: 1.1 });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.055, delay: i * 0.11 });
          });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.05, delay: i * 0.1 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1200, dur: 0.03, gain: 0.02 });
          break;
        default:
          break;
      }
    }
  };

  global.SFX6 = SFX;
})(window);
