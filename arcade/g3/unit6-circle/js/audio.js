/* ==========================================================================
   arcade/g3/unit6-circle/js/audio.js — Web Audio 합성음 (외부 음원 없음)
   레이저 발사 · 리플렉터 접힘 · 수직 못 · 수선 잠금 · 접현각 게이지 · BGM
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
    if (o.sweep) {
      f.frequency.setValueAtTime(o.sweep, t0);
      f.frequency.exponentialRampToValueAtTime(o.freq || 1400, t0 + dur);
    }
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------- 배경 음 (BGM)
     천문대의 잔잔한 별빛 아르페지오 + 낮은 패드. 아주 작게 깔린다. */
  var bgm = { on: false, timer: null, step: 0 };

  var SFX = {
    unlock: function () { ensure(); },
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
      if (on) { ensure(); this.play('click'); }
      return on;
    },
    startBgm: function () {
      if (!enabled || bgm.on || bgmHidden) return;
      ensure();
      bgm.on = true; bgm.step = 0;
      var notes = [261.63, 329.63, 392.00, 493.88, 523.25, 392.00, 329.63, 293.66];
      bgm.timer = setInterval(function () {
        if (!enabled || !bgm.on) return;
        var f = notes[bgm.step % notes.length];
        tone({ type: 'triangle', freq: f, dur: 0.62, gain: 0.013, attack: 0.08 });
        if (bgm.step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.5, gain: 0.014, attack: 0.28 });
        if (bgm.step % 8 === 5) tone({ type: 'sine', freq: f * 2, dur: 0.5, gain: 0.006, attack: 0.04 });
        bgm.step++;
      }, 700);
    },
    stopBgm: function () {
      if (bgmHidden) bgmResume = false;
      if (bgm.timer) clearInterval(bgm.timer);
      bgm.timer = null; bgm.on = false;
    },
    bgmOn: function () { return bgm.on; },
    play: function (name) {
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035 });
          break;
        case 'select':
          tone({ type: 'triangle', freq: 880, dur: 0.04, gain: 0.026 });
          break;
        case 'move':
          tone({ type: 'square', freq: 1040, dur: 0.026, gain: 0.013 });
          break;
        case 'start':
          [392, 523.25, 659.25, 783.99].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.05, delay: i * 0.09 });
          });
          noise({ dur: 0.35, gain: 0.045, freq: 2400, q: 1.2, pow: 1.6 });
          break;
        case 'laser':
          /* 반사경 레이저 발사 — 높은 사인에서 내려꽂히는 빔 */
          tone({ type: 'sine', freq: 1760, slide: 880, dur: 0.22, gain: 0.05 });
          tone({ type: 'triangle', freq: 1320, slide: 660, dur: 0.26, gain: 0.035, delay: 0.02 });
          noise({ dur: 0.14, gain: 0.05, freq: 3200, q: 2.0, sweep: 900 });
          break;
        case 'fold':
          /* 광선이 정확히 절반으로 접히며 금빛으로 굳는 소리 */
          noise({ dur: 0.12, gain: 0.06, freq: 2800, q: 1.8 });
          [659.25, 783.99, 987.77, 1318.51].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.34, gain: 0.042, delay: 0.05 + i * 0.075 });
          });
          break;
        case 'lock':
          /* 수선이 수직으로 딱 내려앉음 — 쇠못이 박히는 톡 */
          noise({ dur: 0.07, gain: 0.09, freq: 2600, q: 2.4 });
          tone({ type: 'square', freq: 320, slide: 180, dur: 0.12, gain: 0.045 });
          tone({ type: 'triangle', freq: 784, dur: 0.18, gain: 0.035, delay: 0.05 });
          break;
        case 'nail':
          /* 수직 못 — 쇠 못을 박는 맑은 금속음 */
          noise({ dur: 0.08, gain: 0.11, freq: 3100, q: 2.8 });
          tone({ type: 'square', freq: 1480, dur: 0.22, gain: 0.035 });
          tone({ type: 'triangle', freq: 990, dur: 0.30, gain: 0.03, delay: 0.03 });
          tone({ type: 'sine', freq: 2200, dur: 0.18, gain: 0.02, delay: 0.05 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 300, slide: 140, dur: 0.22, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 80, dur: 0.32, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.04, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'reveal':
          [523.25, 659.25, 783.99].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.26, gain: 0.035, delay: i * 0.07 });
          });
          break;
        case 'fever':
          [660, 880, 1100, 1320, 1760].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.028, delay: i * 0.055 });
          });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 92, slide: 56, dur: 0.9, gain: 0.075 });
          noise({ dur: 0.8, gain: 0.07, freq: 260, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.2, gain: 0.11, freq: 1800, q: 1.3 });
          tone({ type: 'square', freq: 300, slide: 120, dur: 0.22, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 0.9, gain: 0.16, freq: 440, q: 0.4, pow: 1.1 });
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
          tone({ type: 'square', freq: 1250, dur: 0.028, gain: 0.015 });
          break;
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.026 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.022, delay: 0.07 });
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

  global.SFXC = SFX;
})(window);
