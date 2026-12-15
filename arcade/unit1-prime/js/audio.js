/* ==========================================================================
   arcade/unit1-prime/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   소수 탄환 발사 · 소인수 분할 · 금속 디플렉트 · 블록 파쇄 · 2² 머지 ·
   피버 · 보스 실드 · 방어선 피격을 오실레이터와 노이즈로 만든다.
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.1.prime-merge.sound';

  try {
    var saved = localStorage.getItem(STORE);
    if (saved === '0') enabled = false;
  } catch (e) { /* 저장소를 못 쓰는 환경 */ }

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.5;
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
    var dest = master;
    if (o.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      p.connect(master);
      dest = p;
    }
    osc.connect(g); g.connect(dest);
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
    var filter = c.createBiquadFilter();
    filter.type = o.filter || 'bandpass';
    filter.frequency.value = o.freq || 1400;
    filter.Q.value = o.q || 0.9;
    var g = c.createGain();
    g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(filter); filter.connect(g); g.connect(master);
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
          [392, 523.25, 659.25, 784].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.055, delay: i * 0.09 });
          });
          break;
        case 'shot':
          /* 소수 타일 발사 — 짧은 「툭」 + 공기 가르는 소리 */
          tone({ type: 'triangle', freq: 880 + (opt.p || 2) * 55, slide: 1500, dur: 0.045, gain: 0.022 });
          noise({ dur: 0.03, gain: 0.012, freq: 3000, q: 2.2, pow: 3 });
          break;
        case 'shotMerge':
          /* 2² 묶음 탄 — 두 겹으로 울리는 발사 */
          tone({ type: 'triangle', freq: 660, slide: 1180, dur: 0.09, gain: 0.05 });
          tone({ type: 'sine', freq: 1320, slide: 1980, dur: 0.08, gain: 0.03, delay: 0.02 });
          noise({ dur: 0.06, gain: 0.03, freq: 4200, q: 1.8, pow: 2.6 });
          break;
        case 'slash':
          /* 칼날이 공기를 가르는 소리 — 짧은 휘익 */
          noise({ dur: 0.12, gain: 0.05, freq: 2600 + (opt.p || 2) * 90, q: 1.2, pow: 2.2 });
          tone({ type: 'sine', freq: 1400 + (opt.p || 2) * 60, slide: 3200, dur: 0.09, gain: 0.018 });
          break;
        case 'cut':
          /* 수정이 쩍 갈라지는 소리 — 유리 절단 + 짧은 파편 */
          tone({ type: 'triangle', freq: 1500 + (opt.p || 2) * 90, slide: 620, dur: 0.11, gain: 0.05 });
          noise({ dur: 0.1, gain: 0.075, freq: 3600, q: 1.4, pow: 2.4 });
          noise({ dur: 0.2, gain: 0.045, freq: 1800, q: 0.7, pow: 1.6, delay: 0.02 });
          tone({ type: 'sine', freq: 2200 + (opt.n || 0) * 90, dur: 0.1, gain: 0.022, delay: 0.02 });
          break;
        case 'multi':
          /* 한 번에 여러 개 — 겹쳐 올라가는 금속 차임 */
          [880, 1108, 1318].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.1, gain: 0.03, delay: i * 0.035 });
          });
          break;
        case 'complete':
          /* 수정 완성 — 소인수 사슬이 끝나는 화음 */
          [659.25, 830.6, 987.77, 1318.5].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.045, delay: i * 0.045 });
          });
          noise({ dur: 0.35, gain: 0.05, freq: 5200, q: 1.2, pow: 2.2, delay: 0.03 });
          break;
        case 'primePass':
          /* 소수 수정을 건드리지 않고 통과시킴 — 맑은 종 */
          [1318.5, 1760].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.16, gain: 0.03, delay: i * 0.06 });
          });
          break;
        case 'warn':
          tone({ type: 'square', freq: 520, slide: 380, dur: 0.16, gain: 0.03 });
          break;
        case 'hit':
          /* 타일이 블록에 맞아 한 겹 벗겨지는 소리 — 나무 틱 + 유리 차임 */
          tone({ type: 'triangle', freq: 1180 + (opt.p || 2) * 40, dur: 0.05, gain: 0.035 });
          tone({ type: 'sine', freq: 1760, dur: 0.09, gain: 0.022, delay: 0.012 });
          noise({ dur: 0.04, gain: 0.03, freq: 3400, q: 1.6, pow: 2.8 });
          break;
        case 'divide':
          /* 반으로 갈라지는 「촥」 — 아래로 흐르는 분할음 */
          tone({ type: 'sine', freq: 720, slide: 380, dur: 0.12, gain: 0.04 });
          noise({ dur: 0.09, gain: 0.05, freq: 2400, q: 1.1, pow: 2 });
          break;
        case 'break':
          /* 블록 파쇄 — 돌 부스러기 + 반짝 */
          noise({ dur: 0.08, gain: 0.16, freq: 1600, q: 0.7, pow: 2.2 });
          noise({ dur: 0.3, gain: 0.11, freq: 900, q: 0.5, pow: 1.5, delay: 0.02 });
          tone({ type: 'sine', freq: 180, slide: 60, dur: 0.22, gain: 0.08 });
          [1568, 2093, 2637].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.16, gain: 0.03, delay: 0.03 + i * 0.05 });
          });
          break;
        case 'deflect':
          /* 금속 튕김 — 「띠잉」 */
          tone({ type: 'square', freq: 1640, slide: 1180, dur: 0.16, gain: 0.05 });
          tone({ type: 'triangle', freq: 2450, slide: 1400, dur: 0.13, gain: 0.028, delay: 0.005 });
          tone({ type: 'sawtooth', freq: 620, slide: 300, dur: 0.12, gain: 0.02 });
          noise({ dur: 0.06, gain: 0.04, freq: 5200, q: 2.4, pow: 2.6 });
          break;
        case 'merge':
          /* 2² 장전 — 두 음이 하나로 합쳐지는 상승 차임 */
          tone({ type: 'triangle', freq: 880, dur: 0.1, gain: 0.045 });
          tone({ type: 'triangle', freq: 1174.66, dur: 0.14, gain: 0.045, delay: 0.07 });
          tone({ type: 'sine', freq: 1760, dur: 0.18, gain: 0.03, delay: 0.13 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.1, gain: 0.036, delay: i * 0.055 });
          });
          break;
        case 'item':
          [784, 1046, 1318].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.14, gain: 0.05, delay: i * 0.055 });
          });
          noise({ dur: 0.2, gain: 0.05, freq: 5200, q: 1.6, pow: 2.6 });
          break;
        case 'shield':
          tone({ type: 'sine', freq: 320, slide: 640, dur: 0.22, gain: 0.055 });
          tone({ type: 'triangle', freq: 640, dur: 0.18, gain: 0.03, delay: 0.05 });
          break;
        case 'slow':
          tone({ type: 'sine', freq: 900, slide: 320, dur: 0.4, gain: 0.05 });
          break;
        case 'leak':
          /* 블록이 방어선에 닿음 — 둔탁한 쿵 + 경고 */
          tone({ type: 'sine', freq: 110, slide: 42, dur: 0.4, gain: 0.15 });
          noise({ dur: 0.2, gain: 0.12, freq: 320, q: 0.6, pow: 1.5 });
          tone({ type: 'square', freq: 300, dur: 0.09, gain: 0.03, delay: 0.16 });
          tone({ type: 'square', freq: 240, dur: 0.09, gain: 0.03, delay: 0.3 });
          break;
        case 'pass1':
          /* 1 블록 통과 — 이미 다 쪼개진 수, 맑은 종소리 */
          [1046, 1568].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.18, gain: 0.04, delay: i * 0.08 });
          });
          break;
        case 'shieldHit':
          /* 보스 실드에 칼날이 튕김 */
          tone({ type: 'square', freq: 300, slide: 150, dur: 0.2, gain: 0.05 });
          noise({ dur: 0.14, gain: 0.06, freq: 900, q: 1.1, pow: 1.8 });
          break;
        case 'bossHit':
          tone({ type: 'triangle', freq: 520, slide: 300, dur: 0.1, gain: 0.05 });
          noise({ dur: 0.12, gain: 0.09, freq: 2600, q: 1.4 });
          break;
        case 'bossFloor':
          /* 보스 한 층 파괴 — 유리판이 깨지고 결정이 흩어짐 */
          noise({ dur: 0.1, gain: 0.2, freq: 5000, q: 0.8, pow: 2 });
          noise({ dur: 0.45, gain: 0.14, freq: 1400, q: 0.5, pow: 1.3, delay: 0.02 });
          [2200, 1760, 1320, 990].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, slide: f * 0.6, dur: 0.12, gain: 0.03, delay: i * 0.045 });
          });
          tone({ type: 'sine', freq: 140, slide: 54, dur: 0.32, gain: 0.1 });
          break;
        case 'bossBreak':
          noise({ dur: 0.8, gain: 0.2, freq: 700, q: 0.5, pow: 1.1 });
          tone({ type: 'sawtooth', freq: 150, slide: 40, dur: 0.7, gain: 0.09 });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.3, gain: 0.05, delay: 0.3 + i * 0.1 });
          });
          break;
        case 'bossWarn':
          tone({ type: 'square', freq: 200, dur: 0.12, gain: 0.045 });
          tone({ type: 'square', freq: 200, dur: 0.12, gain: 0.045, delay: 0.2 });
          break;
        case 'combo':
          tone({ type: 'triangle', freq: 700 + (opt.n || 0) * 70, dur: 0.08, gain: 0.04 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'timeup':
          [523, 440, 349].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.3, gain: 0.05, delay: i * 0.14 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1100, dur: 0.03, gain: 0.025 });
          break;
      }
    }
  };

  global.SFX = SFX;
})(window);
