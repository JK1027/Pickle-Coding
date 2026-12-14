/* ==========================================================================
   arcade/unit5-figure/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   빛 모으기 · 발사 · 크리스탈 파열 · 오답 · 피버 · 보스 · 클리어
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true, resumeT = 0;
  var STORE = 'arcade.5.laser-atelier.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  function ensure() {
    if (ac) {
      /* 브라우저가 오디오 장치를 열지 못해도 게임은 그대로 돌아가야 한다 */
      if (ac.state === 'suspended' && Date.now() - resumeT > 900) {
        resumeT = Date.now();
        try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
      }
      return ac;
    }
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
        case 'ping':
          /* 새 결정 등장 — 유리 핑 */
          tone({ type: 'sine', freq: 1480, slide: 1980, dur: 0.10, gain: 0.045 });
          tone({ type: 'sine', freq: 740, dur: 0.18, gain: 0.028, delay: 0.05 });
          break;
        case 'move':
          tone({ type: 'triangle', freq: 1180, dur: 0.022, gain: 0.010 });
          break;
        case 'lock':
          tone({ type: 'square', freq: 1320, dur: 0.04, gain: 0.018 });
          tone({ type: 'square', freq: 1760, dur: 0.05, gain: 0.015, delay: 0.045 });
          break;
        case 'fire':
          /* 레이저 발사 — 쨍 하고 뻗는 소리 */
          tone({ type: 'sawtooth', freq: 1750, slide: 380, dur: 0.15, gain: 0.05 });
          tone({ type: 'sine', freq: 2600, slide: 900, dur: 0.09, gain: 0.03 });
          noise({ dur: 0.08, gain: 0.03, freq: 3200, q: 1.6 });
          break;
        case 'whiff':
          tone({ type: 'sine', freq: 700, slide: 300, dur: 0.10, gain: 0.026 });
          break;
        case 'hit':
          /* 크리스탈 파열 — 유리 부서짐 */
          noise({ dur: 0.34, gain: 0.15, freq: 2600, q: 0.7, pow: 1.6 });
          noise({ dur: 0.20, gain: 0.10, freq: 5200, q: 1.2, pow: 1.2, delay: 0.02 });
          tone({ type: 'triangle', freq: 1560, dur: 0.14, gain: 0.045 });
          tone({ type: 'sine', freq: 2340, dur: 0.20, gain: 0.030, delay: 0.03 });
          tone({ type: 'square', freq: 240, slide: 90, dur: 0.22, gain: 0.045 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 300, slide: 140, dur: 0.20, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 80, dur: 0.30, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.04, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'timeout':
          tone({ type: 'square', freq: 420, slide: 190, dur: 0.22, gain: 0.045 });
          noise({ dur: 0.22, gain: 0.045, freq: 500, q: 0.7 });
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
        case 'snap':
          /* 막대가 삼각형으로 붙는 소리 */
          noise({ dur: 0.14, gain: 0.09, freq: 2200, q: 1.0, pow: 2.0 });
          tone({ type: 'triangle', freq: 880, dur: 0.12, gain: 0.04 });
          tone({ type: 'triangle', freq: 1320, dur: 0.16, gain: 0.035, delay: 0.05 });
          break;
        case 'collapse':
          noise({ dur: 0.5, gain: 0.12, freq: 320, q: 0.5, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 220, slide: 70, dur: 0.42, gain: 0.05 });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.028, gain: 0.016 });
          break;
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.028 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.024, delay: 0.07 });
          break;
        default:
          break;
      }
    }
  };

  global.SFX5 = SFX;
})(window);
