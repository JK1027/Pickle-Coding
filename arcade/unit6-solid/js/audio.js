/* ==========================================================================
   arcade/unit6-solid/js/audio.js — Web Audio 합성 효과음
   외부 음원 파일 없이 오실레이터·노이즈 버퍼로 만든다. (설정집 §1.4)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true, ready = false;

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    ready = true;
    return ac;
  }

  function tone(opts) {
    if (!enabled) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (opts.delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(opts.freq, t0);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, opts.slide), t0 + opts.dur);
    var peak = opts.gain === undefined ? 0.08 : opts.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (opts.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    var dest = master;
    if (opts.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, opts.pan));
      p.connect(master);
      dest = p;
    }
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + opts.dur + 0.03);
  }

  function noise(opts) {
    if (!enabled) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + (opts.delay || 0);
    var dur = opts.dur || 0.2;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      var env = Math.pow(1 - i / len, opts.pow || 2);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = opts.filter || 'bandpass';
    f.frequency.setValueAtTime(opts.freq || 1200, t0);
    if (opts.freqTo) f.frequency.exponentialRampToValueAtTime(opts.freqTo, t0 + dur);
    f.Q.value = opts.q === undefined ? 0.9 : opts.q;
    var g = c.createGain(); g.gain.value = opts.gain === undefined ? 0.08 : opts.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  var api = {
    unlock: function () { ensure(); },
    setEnabled: function (v) { enabled = !!v; if (v) ensure(); },
    isEnabled: function () { return enabled; },

    tick: function () {
      tone({ freq: 740, dur: 0.05, type: 'triangle', gain: 0.035 });
    },
    select: function (i) {
      tone({ freq: 520 + (i || 0) * 70, dur: 0.07, type: 'sine', gain: 0.04 });
    },
    slice: function () {
      noise({ dur: 0.3, freq: 2600, freqTo: 400, gain: 0.16, q: 0.7, pow: 1.6 });
      tone({ freq: 190, slide: 70, dur: 0.28, type: 'triangle', gain: 0.06 });
      tone({ freq: 1250, slide: 2400, dur: 0.12, type: 'sine', gain: 0.05, delay: 0.02 });
    },
    pour: function () {
      noise({ dur: 0.5, freq: 520, freqTo: 980, gain: 0.1, q: 0.6, pow: 1.2 });
      for (var i = 0; i < 4; i++) {
        tone({ freq: 320 + Math.random() * 260, dur: 0.1, type: 'sine', gain: 0.035, delay: 0.05 + i * 0.08 });
      }
    },
    splash: function () {
      noise({ dur: 0.28, freq: 1500, freqTo: 500, gain: 0.12, q: 0.5 });
    },
    overflow: function () {
      noise({ dur: 0.55, freq: 700, freqTo: 260, gain: 0.14, q: 0.4, pow: 1.1 });
      tone({ freq: 150, slide: 90, dur: 0.4, type: 'sawtooth', gain: 0.05 });
      tone({ freq: 90, slide: 60, dur: 0.5, type: 'sine', gain: 0.05, delay: 0.1 });
    },
    correct: function (combo) {
      var base = 523 + Math.min(6, combo || 0) * 24;
      [0, 4, 7, 12].forEach(function (semi, i) {
        tone({ freq: base * Math.pow(2, semi / 12), dur: 0.2, type: 'sine', gain: 0.05, delay: i * 0.055 });
      });
    },
    wrong: function () {
      tone({ freq: 260, slide: 170, dur: 0.22, type: 'sawtooth', gain: 0.05 });
      tone({ freq: 180, slide: 120, dur: 0.3, type: 'square', gain: 0.03, delay: 0.08 });
    },
    fold: function () {
      noise({ dur: 0.22, freq: 1900, freqTo: 900, gain: 0.07, q: 1.4 });
      tone({ freq: 480, dur: 0.1, type: 'triangle', gain: 0.04 });
    },
    clear: function () {
      [523, 659, 784, 1046, 1318].forEach(function (f, i) {
        tone({ freq: f, dur: 0.34, type: 'sine', gain: 0.055, delay: i * 0.1 });
        tone({ freq: f * 2, dur: 0.18, type: 'triangle', gain: 0.018, delay: i * 0.1 });
      });
      noise({ dur: 0.6, freq: 3200, freqTo: 800, gain: 0.03, delay: 0.42, q: 0.7 });
    },
    record: function () {
      [784, 988, 1175, 1568, 1976].forEach(function (f, i) {
        tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.05, delay: i * 0.075 });
      });
      noise({ dur: 0.7, freq: 4200, freqTo: 1500, gain: 0.03, delay: 0.1, q: 1.2 });
    },
    speedup: function () {
      tone({ freq: 440, slide: 880, dur: 0.18, type: 'square', gain: 0.035 });
    },
    fever: function () {
      [392, 523, 659, 880, 1175].forEach(function (f, i) {
        tone({ freq: f, dur: 0.26, type: 'triangle', gain: 0.05, delay: i * 0.055 });
        tone({ freq: f * 2, dur: 0.16, type: 'sine', gain: 0.02, delay: i * 0.055 });
      });
      noise({ dur: 0.45, freq: 4200, freqTo: 1800, gain: 0.03, q: 1.1 });
    },
    feverOff: function () {
      tone({ freq: 620, slide: 320, dur: 0.28, type: 'sine', gain: 0.04 });
    },
    pourStart: function () {
      noise({ dur: 0.7, freq: 620, freqTo: 900, gain: 0.09, q: 0.5, pow: 0.7 });
    },
    pourStop: function () {
      noise({ dur: 0.16, freq: 1000, freqTo: 500, gain: 0.06, q: 0.6 });
    },
    splashBig: function () {
      noise({ dur: 0.38, freq: 1200, freqTo: 380, gain: 0.14, q: 0.45, pow: 1.1 });
      tone({ freq: 140, slide: 90, dur: 0.3, type: 'sawtooth', gain: 0.05 });
    }
  };

  global.Unit6Audio = api;
})(window);
