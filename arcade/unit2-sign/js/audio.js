/* ==========================================================================
   arcade/unit2-sign/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   플라즈마 블래스터·홀로그램 게이트·외계 크리처 격파·피버·모선 실드 파괴를
   오실레이터와 노이즈로 만든다.
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true, ready = false;
  var STORE = 'arcade.2.sign-survival.sound';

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
      ready = true;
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
    /* 첫 사용자 입력에서 AudioContext를 깨운다 */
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
          tone({ type: 'triangle', freq: 660, dur: 0.045, gain: 0.045 });
          break;
        case 'start':
          tone({ type: 'triangle', freq: 392, dur: 0.16, gain: 0.06 });
          tone({ type: 'triangle', freq: 523.25, dur: 0.2, gain: 0.06, delay: 0.1 });
          tone({ type: 'triangle', freq: 659.25, dur: 0.3, gain: 0.055, delay: 0.2 });
          break;
        case 'shot':
          /* 플라즈마 블래스터 — 짧고 경쾌한 「피유」 */
          tone({ type: 'square', freq: 1680, slide: 460, dur: 0.055, gain: 0.02 });
          tone({ type: 'sawtooth', freq: 980, slide: 280, dur: 0.07, gain: 0.014, delay: 0.006 });
          tone({ type: 'sine', freq: 2400, slide: 1200, dur: 0.04, gain: 0.012 });
          noise({ dur: 0.035, gain: 0.022, freq: 4200, q: 1.8, pow: 3.2 });
          break;
        case 'bossShot':
          tone({ type: 'sawtooth', freq: 1400, slide: 200, dur: 0.1, gain: 0.04 });
          tone({ type: 'square', freq: 700, slide: 180, dur: 0.08, gain: 0.018, delay: 0.01 });
          noise({ dur: 0.07, gain: 0.04, freq: 3600 });
          break;
        case 'kill':
          /* 외계 크리처가 통통 터지는 소리 */
          tone({ type: 'sine', freq: 300, slide: 760, dur: 0.09, gain: 0.045 });
          tone({ type: 'triangle', freq: 620, slide: 1180, dur: 0.07, gain: 0.026, delay: 0.03 });
          noise({ dur: 0.1, gain: 0.05, freq: 1500, q: 1.1, pow: 2.2 });
          break;
        case 'gateUp':
          /* 홀로그램 게이트 통과 — 유리처럼 맑은 차임 */
          tone({ type: 'triangle', freq: 587.33, dur: 0.1, gain: 0.055 });
          tone({ type: 'sine', freq: 880, dur: 0.16, gain: 0.05, delay: 0.06 });
          tone({ type: 'sine', freq: 1760, dur: 0.1, gain: 0.02, delay: 0.12 });
          break;
        case 'gateDown':
          tone({ type: 'sawtooth', freq: 392, dur: 0.12, gain: 0.05, slide: 220 });
          tone({ type: 'sawtooth', freq: 261.63, dur: 0.2, gain: 0.05, delay: 0.1, slide: 130 });
          break;
        case 'miss':
          noise({ dur: 0.22, gain: 0.13, freq: 320, q: 0.7, pow: 1.6 });
          tone({ type: 'sine', freq: 150, slide: 80, dur: 0.26, gain: 0.09 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.1, gain: 0.038, delay: i * 0.06 });
          });
          break;
        case 'bossHit':
          /* 모선 에너지 실드에 탄환이 꿇히는 소리 */
          noise({ dur: 0.16, gain: 0.13, freq: 2600, q: 1.8 });
          tone({ type: 'square', freq: 320, slide: 120, dur: 0.2, gain: 0.05 });
          tone({ type: 'sine', freq: 1500, slide: 500, dur: 0.12, gain: 0.02 });
          break;
        case 'bossBreak':
          noise({ dur: 0.7, gain: 0.22, freq: 700, q: 0.5, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 160, slide: 40, dur: 0.7, gain: 0.1 });
          break;
        case 'bossWin':
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.06, delay: i * 0.11 });
          });
          break;
        case 'supply':
          tone({ type: 'sine', freq: 880, dur: 0.1, gain: 0.05 });
          tone({ type: 'sine', freq: 1174.66, dur: 0.18, gain: 0.05, delay: 0.09 });
          break;
        case 'combo':
          tone({ type: 'triangle', freq: 700 + (opt.n || 0) * 60, dur: 0.08, gain: 0.04 });
          break;
        case 'hurt':
          noise({ dur: 0.18, gain: 0.09, freq: 700, q: 0.7 });
          tone({ type: 'sawtooth', freq: 260, slide: 90, dur: 0.2, gain: 0.045 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'gateHit':
          /* 장벽에 총알이 박히는 유리 틱 */
          tone({ type: 'triangle', freq: 2200, slide: 1500, dur: 0.045, gain: 0.030 });
          noise({ dur: 0.05, gain: 0.05, freq: 4600, q: 1.6, pow: 2.6 });
          tone({ type: 'square', freq: 320, slide: 220, dur: 0.05, gain: 0.02 });
          break;
        case 'shatter':
          /* 와장창 — 유리 파쇄 */
          noise({ dur: 0.07, gain: 0.20, freq: 5200, q: 0.7, pow: 2.0 });
          noise({ dur: 0.26, gain: 0.17, freq: 3400, q: 0.5, pow: 1.6, delay: 0.02 });
          noise({ dur: 0.5, gain: 0.10, freq: 1500, q: 0.4, pow: 1.2, delay: 0.04 });
          [2600, 3400, 2100, 2900, 1700].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, slide: f * 0.55, dur: 0.09, gain: 0.022, delay: 0.012 * i });
          });
          tone({ type: 'sine', freq: 140, slide: 52, dur: 0.28, gain: 0.10 });
          break;
        case 'thud':
          /* 둔탁한 쾅 — 나쁜 게이트에 들이받을 때 */
          tone({ type: 'sine', freq: 120, slide: 42, dur: 0.36, gain: 0.16 });
          noise({ dur: 0.16, gain: 0.13, freq: 320, q: 0.6, pow: 1.5 });
          tone({ type: 'square', freq: 74, slide: 40, dur: 0.3, gain: 0.06, delay: 0.01 });
          break;
        case 'pop':
          /* 펑! 펑! — 팝콘 증원 */
          tone({ type: 'sine', freq: 520, slide: 1180, dur: 0.08, gain: 0.05, delay: opt.delay || 0 });
          tone({ type: 'triangle', freq: 900, slide: 1500, dur: 0.06, gain: 0.028, delay: (opt.delay || 0) + 0.03 });
          break;
        case 'itemGet':
          /* 아이템 획득 — 밝은 아르페지오 */
          [784, 1046, 1318].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.14, gain: 0.05, delay: i * 0.055 });
          });
          noise({ dur: 0.2, gain: 0.05, freq: 5200, q: 1.6, pow: 2.6 });
          break;
        case 'item':
          tone({ type: 'sine', freq: 660, slide: 990, dur: 0.07, gain: 0.04 });
          noise({ dur: 0.09, gain: 0.05, freq: 2600, q: 1.2 });
          break;
        case 'barrierWarn':
          tone({ type: 'square', freq: 220, dur: 0.1, gain: 0.05 });
          tone({ type: 'square', freq: 220, dur: 0.1, gain: 0.05, delay: 0.16 });
          break;
        case 'barrierBreak':
          noise({ dur: 0.45, gain: 0.2, freq: 900, q: 0.5, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 220, slide: 60, dur: 0.4, gain: 0.09 });
          [880, 1320, 1760].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.035, delay: 0.05 * i });
          });
          break;
        case 'crack':
          noise({ dur: 0.05, gain: 0.06, freq: 3000, q: 1.4, pow: 3 });
          break;
        case 'shieldBreak':
          [1320, 990, 660, 440].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.14, gain: 0.04, delay: 0.05 * i });
          });
          noise({ dur: 0.24, gain: 0.07, freq: 4200, q: 1.1, pow: 2 });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1000, dur: 0.03, gain: 0.03 });
          break;
        case 'gatePwr':
          /* 장벽을 쏘아 게이트 숫자가 +1 올라갈 때 — 짧게 차오르는 틱 */
          var gp = Math.max(1, Math.min(9, opt.n || 1));
          tone({ type: 'triangle', freq: 480 + gp * 78, dur: 0.07, gain: 0.042 });
          tone({ type: 'sine', freq: 760 + gp * 120, dur: 0.11, gain: 0.028, delay: 0.035 });
          noise({ dur: 0.05, gain: 0.028, freq: 3800, q: 1.6, pow: 2.8 });
          break;
        case 'popChain':
          /* 팝!팝!팝! — 증원 병력이 연달아 튀어오르는 팝콘 소리 */
          var pc = Math.max(2, Math.min(7, opt.n || 3));
          for (var pi = 0; pi < pc; pi++) {
            var pdl = pi * 0.085;
            tone({ type: 'sine', freq: 470 + pi * 92, slide: 980 + pi * 130, dur: 0.075, gain: 0.052, delay: pdl });
            tone({ type: 'triangle', freq: 840 + pi * 130, slide: 1440, dur: 0.05, gain: 0.026, delay: pdl + 0.028 });
          }
          noise({ dur: 0.16, gain: 0.05, freq: 5400, q: 1.2, pow: 2.4, delay: 0.02 });
          break;
        case 'trapWarn':
          tone({ type: 'square', freq: 700, dur: 0.06, gain: 0.028 });
          tone({ type: 'square', freq: 940, dur: 0.07, gain: 0.026, delay: 0.11 });
          break;
        case 'trap':
          /* 톱니·전기 가시에 밟혔다 — 쇠 긁힘 + 감전 */
          noise({ dur: 0.14, gain: 0.11, freq: 2400, q: 2.4, pow: 1.5 });
          tone({ type: 'sawtooth', freq: 950, slide: 280, dur: 0.18, gain: 0.05 });
          tone({ type: 'sine', freq: 160, slide: 58, dur: 0.24, gain: 0.075, delay: 0.02 });
          noise({ dur: 0.2, gain: 0.06, freq: 5200, q: 1.8, pow: 2.2, delay: 0.05 });
          break;
        case 'rocketLaunch':
          noise({ dur: 0.26, gain: 0.085, freq: 1100, q: 0.6, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 200, slide: 640, dur: 0.22, gain: 0.045 });
          break;
        case 'boom':
          noise({ dur: 0.5, gain: 0.19, freq: 420, q: 0.5, pow: 1.1 });
          tone({ type: 'sine', freq: 140, slide: 42, dur: 0.42, gain: 0.13 });
          tone({ type: 'square', freq: 92, slide: 44, dur: 0.3, gain: 0.05, delay: 0.02 });
          break;
        case 'bossVolley':
          /* 정답 일제 포격 — 레이저·미사일 합창 */
          for (var vi = 0; vi < 5; vi++) {
            tone({ type: 'square', freq: 1560 - vi * 130, slide: 420, dur: 0.14, gain: 0.03, delay: vi * 0.028 });
          }
          noise({ dur: 0.32, gain: 0.1, freq: 2600, q: 0.9, pow: 1.4 });
          tone({ type: 'sawtooth', freq: 170, slide: 58, dur: 0.34, gain: 0.06, delay: 0.06 });
          break;
        case 'bossChip':
          /* 모선 실드에 직접 사격이 박히는 작은 틱 */
          tone({ type: 'triangle', freq: 1500, slide: 880, dur: 0.04, gain: 0.018 });
          break;
      }
    }
  };

  global.SFX = SFX;
})(window);
