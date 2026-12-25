/* ==========================================================================
   arcade/g3/unit3-quadeq/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   러너 출발 · 금빛 게이트 통과 · 튕김 · 판별 신호등 · 근의 공식 레버 · 문 봉인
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
    if (!enabled || hidden) return;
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
    if (!enabled || hidden) return;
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
        case 'dash':
          /* 러너 출발 — 도로를 밟고 나가는 소리 */
          noise({ dur: 0.18, gain: 0.06, freq: 1300, q: 0.8, pow: 1.6 });
          tone({ type: 'triangle', freq: 360, slide: 780, dur: 0.18, gain: 0.035 });
          break;
        case 'gate':
          /* 금빛 게이트가 열리며 통과 */
          noise({ dur: 0.10, gain: 0.07, freq: 3000, q: 1.5 });
          tone({ type: 'triangle', freq: 660, dur: 0.10, gain: 0.05 });
          tone({ type: 'triangle', freq: 990, dur: 0.18, gain: 0.04, delay: 0.05 });
          tone({ type: 'sine', freq: 1320, dur: 0.22, gain: 0.03, delay: 0.10 });
          break;
        case 'bounce':
          /* 틀린 러너가 튕겨 나감 */
          tone({ type: 'sawtooth', freq: 300, slide: 120, dur: 0.22, gain: 0.055 });
          noise({ dur: 0.16, gain: 0.05, freq: 520, q: 0.6, pow: 1.5 });
          break;
        case 'signal':
          /* 판별 신호등이 켜짐 */
          tone({ type: 'square', freq: 880, dur: 0.06, gain: 0.03 });
          tone({ type: 'square', freq: 1180, dur: 0.09, gain: 0.028, delay: 0.07 });
          break;
        case 'signalBad':
          tone({ type: 'sawtooth', freq: 240, slide: 120, dur: 0.26, gain: 0.05 });
          noise({ dur: 0.2, gain: 0.05, freq: 380, q: 0.6 });
          break;
        case 'lever':
          /* 근의 공식 레버 — 쇠 지렛대가 돌아가는 소리 */
          noise({ dur: 0.10, gain: 0.08, freq: 2200, q: 1.8 });
          tone({ type: 'square', freq: 180, slide: 90, dur: 0.30, gain: 0.05 });
          tone({ type: 'triangle', freq: 620, dur: 0.18, gain: 0.035, delay: 0.14 });
          break;
        case 'formula':
          /* 공식 차선이 그려지며 올라오는 소리 */
          [523, 659, 784].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.16, gain: 0.03, delay: i * 0.06 });
          });
          break;
        case 'seal':
          /* 문이 닫히고 안개 — D<0 */
          tone({ type: 'sawtooth', freq: 160, slide: 60, dur: 0.6, gain: 0.06 });
          noise({ dur: 0.7, gain: 0.06, freq: 300, q: 0.4, pow: 1.2 });
          break;
        case 'ghost':
          /* 사라진 러너가 유령으로 남음 */
          tone({ type: 'sine', freq: 740, slide: 420, dur: 0.5, gain: 0.035 });
          tone({ type: 'sine', freq: 560, slide: 320, dur: 0.6, gain: 0.03, delay: 0.10 });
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

  /* 탭 숨김·화면 잠금 — 오디오를 잠시 멈추고, 돌아오면 다시 연다 (g1 audio.js의 백그라운드 가드와 같은 역할) */
  var hidden = false;
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hidden = true;
        if (ac && ac.state === 'running') { try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {} }
      } else {
        hidden = false;
        if (ac && ac.state === 'suspended') { try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {} }
      }
    });
  } catch (e) {}

  global.SFXQ = SFX;
})(window);
