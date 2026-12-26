/* ==========================================================================
   arcade/g2/unit2-exponent/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   합체 · 지수 탁자 · 나눗셈 접시 · 레이저 조사 · 오븐 단 잠금 · 보스
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g2.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var armed = false;
  var hidden = false;
  var MASTER_V = 0.42;

  function ensure() {
    if (acFailed || !armed) return null;
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    if (ac) {
      /* iOS의 'interrupted'(전화·시리 뒤)도 suspended처럼 깨운다 */
      if ((ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
        try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
      }
      return ac;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = enabled ? MASTER_V : 0.0001;
      master.connect(ac.destination);
    } catch (e) { ac = null; master = null; acFailed = true; return null; }
    return ac;
  }

  /* 음량을 갑자기 끊지 않고 부드럽게 올리고 내린다 (숨김·복귀·소리 토글) */
  function masterGainTo(v, sec) {
    if (!master || !ac) return;
    var t = ac.currentTime, g = master.gain, to = Math.max(0.0001, v);
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.setTargetAtTime(to, t, Math.max(0.008, (sec || 0.05) / 3));
    } catch (e) { try { g.value = to; } catch (e2) {} }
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
    unlock: function () { armed = true; ensure(); },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) masterGainTo(0.0001, 0.03);
      else if (!hidden) masterGainTo(MASTER_V, 0.05);
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { armed = true; ensure(); this.play('click', { delay: 0.07 }); }
      return on;
    },
    play: function (name, opt) {
      opt = opt || {};
      if (!enabled || hidden) return;
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 700, dur: 0.045, gain: 0.04 });
          break;
        case 'start':
          [392, 523.25, 659.25].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'grab':
          tone({ type: 'sine', freq: 1180 + (opt.n || 0) * 60, slide: 1720, dur: 0.09, gain: 0.045 });
          break;
        case 'fuse':
          /* 같은 밑 카드가 녹아 하나가 되는 소리 — 상승 + 타오르는 숨 */
          tone({ type: 'triangle', freq: 520, slide: 1040, dur: 0.1, gain: 0.06 });
          tone({ type: 'sine', freq: 1560, dur: 0.16, gain: 0.035, delay: 0.06 });
          noise({ dur: 0.22, gain: 0.045, freq: 1100, q: 0.7, pow: 1.8 });
          break;
        case 'ticket':
          /* 지수 탁자가 자리에 들어가는 딸깍 */
          tone({ type: 'square', freq: 880, slide: 1320, dur: 0.05, gain: 0.02 });
          tone({ type: 'triangle', freq: 1320, dur: 0.1, gain: 0.04, delay: 0.03 });
          break;
        case 'divider':
          /* 나눗셈 접시 — 칼이 지나가는 사각 */
          tone({ type: 'square', freq: 1500, slide: 640, dur: 0.07, gain: 0.018 });
          noise({ dur: 0.1, gain: 0.04, freq: 2400, q: 1.8 });
          break;
        case 'frame':
          /* 거듭제곱 틀에 쏙 */
          tone({ type: 'triangle', freq: 660, dur: 0.1, gain: 0.05 });
          tone({ type: 'sine', freq: 990, dur: 0.14, gain: 0.04, delay: 0.06 });
          break;
        case 'lane':
          tone({ type: 'sine', freq: 980, slide: 1240, dur: 0.08, gain: 0.035 });
          break;
        case 'plate':
          noise({ dur: 0.14, gain: 0.05, freq: 1500, q: 2.2 });
          tone({ type: 'triangle', freq: 430, slide: 350, dur: 0.16, gain: 0.035 });
          break;
        case 'stamp':
          noise({ dur: 0.09, gain: 0.07, freq: 900, q: 0.8, pow: 3 });
          tone({ type: 'square', freq: 320, slide: 200, dur: 0.1, gain: 0.035 });
          break;
        case 'laser':
          /* 레이저 조사 — 지속음은 엔진이 beam 중에 반복 재생 */
          tone({ type: 'sawtooth', freq: 1600, slide: 900, dur: 0.08, gain: 0.014 });
          break;
        case 'laserHit':
          tone({ type: 'sine', freq: 1400, slide: 2100, dur: 0.06, gain: 0.03 });
          noise({ dur: 0.06, gain: 0.03, freq: 3000, q: 2.4 });
          break;
        case 'serve':
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.05, delay: i * 0.06 });
          });
          tone({ type: 'sine', freq: 2093, dur: 0.3, gain: 0.02, delay: 0.24 });
          break;
        case 'oven':
          noise({ dur: 0.3, gain: 0.07, freq: 900, q: 0.5, pow: 1.5 });
          break;
        case 'lock':
          /* 오븐 한 단이 잠기는 소리 — 무겁게 내려앉는다 */
          tone({ type: 'square', freq: 180, slide: 90, dur: 0.24, gain: 0.06 });
          noise({ dur: 0.3, gain: 0.09, freq: 420, q: 0.6, pow: 1.4 });
          break;
        case 'relight':
          noise({ dur: 0.4, gain: 0.08, freq: 700, q: 0.5, pow: 1.2 });
          [392, 523, 659].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.18, gain: 0.05, delay: 0.1 + i * 0.08 });
          });
          break;
        case 'correct':
          tone({ type: 'triangle', freq: 784, dur: 0.12, gain: 0.05 });
          tone({ type: 'sine', freq: 1046.5, dur: 0.18, gain: 0.045, delay: 0.07 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 300, slide: 170, dur: 0.2, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 90, dur: 0.28, gain: 0.07, delay: 0.04 });
          noise({ dur: 0.18, gain: 0.05, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'bounce':
          tone({ type: 'triangle', freq: 420, slide: 620, dur: 0.1, gain: 0.035 });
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

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 — 터치 기기는 touchend·pointerup에서 활성화가 잡힌다 */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () { armed = true; ensure(); }, { passive: true });
    });
  } catch (e) {}

  /* 탭 숨김·화면 잠금 — 오디오를 잠시 멈추고, 돌아오면 다시 연다 (g1 audio.js의 백그라운드 가드와 같은 역할) */
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hidden = true;
        masterGainTo(0.0001, 0.03);
        if (ac && ac.state === 'running') { try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {} }
      } else {
        hidden = false;
        if (enabled) masterGainTo(MASTER_V, 0.08);
        if (ac && (ac.state === 'suspended' || ac.state === 'interrupted')) { try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {} }
      }
    });
  } catch (e) {}

  global.SFX2 = SFX;
})(window);
