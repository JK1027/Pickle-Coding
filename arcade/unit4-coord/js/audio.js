/* ==========================================================================
   arcade/unit4-coord/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   레이더 핑 · 조준 고정 · 레이저 발사 · 격추 · 오답 · 피버 · 보스 · 클리어
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.4.coord-radar.sound';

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
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035 });
          break;
        case 'start':
          [392, 523.25, 659.25, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'ping':
          /* 레이더 핑 — 목표 등장 */
          tone({ type: 'sine', freq: 1320, slide: 1760, dur: 0.10, gain: 0.05 });
          tone({ type: 'sine', freq: 660, dur: 0.16, gain: 0.03, delay: 0.05 });
          break;
        case 'move':
          tone({ type: 'triangle', freq: 900, dur: 0.03, gain: 0.014 });
          break;
        case 'lock':
          /* 조준 고정 — 짧은 두 음 */
          tone({ type: 'square', freq: 1320, dur: 0.04, gain: 0.02 });
          tone({ type: 'square', freq: 1760, dur: 0.05, gain: 0.018, delay: 0.045 });
          break;
        case 'fire':
          /* 레이저 발사 */
          tone({ type: 'sawtooth', freq: 1500, slide: 420, dur: 0.13, gain: 0.045 });
          noise({ dur: 0.07, gain: 0.032, freq: 2600, q: 1.8 });
          break;
        case 'hit':
          /* 격추 */
          noise({ dur: 0.30, gain: 0.16, freq: 700, q: 0.5, pow: 1.5 });
          tone({ type: 'square', freq: 260, slide: 90, dur: 0.26, gain: 0.06 });
          tone({ type: 'triangle', freq: 880, dur: 0.12, gain: 0.04, delay: 0.02 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 320, slide: 150, dur: 0.20, gain: 0.05 });
          tone({ type: 'sine', freq: 150, slide: 84, dur: 0.30, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.045, freq: 380, q: 0.6, pow: 1.6 });
          break;
        case 'timeout':
          tone({ type: 'square', freq: 420, slide: 200, dur: 0.22, gain: 0.045 });
          noise({ dur: 0.22, gain: 0.05, freq: 500, q: 0.7 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.10, gain: 0.028, delay: i * 0.055 });
          });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 96, slide: 58, dur: 0.85, gain: 0.085 });
          noise({ dur: 0.75, gain: 0.09, freq: 280, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.20, gain: 0.12, freq: 1700, q: 1.3 });
          tone({ type: 'square', freq: 300, slide: 130, dur: 0.22, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 0.85, gain: 0.18, freq: 460, q: 0.4, pow: 1.1 });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.10 });
          });
          break;
        case 'hurt':
          noise({ dur: 0.22, gain: 0.09, freq: 620, q: 0.6 });
          tone({ type: 'sawtooth', freq: 250, slide: 80, dur: 0.26, gain: 0.05 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.095 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.028, gain: 0.018 });
          break;
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.03 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.026, delay: 0.07 });
          break;
        default:
          break;
      }
    }
  };

  global.SFX4 = SFX;
})(window);
