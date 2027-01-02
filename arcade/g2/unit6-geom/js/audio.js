/* ==========================================================================
   arcade/g2/unit6-geom/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   종이 접기 · 조각 끼우기 · 컴퍼스 긋기 · 도장 찍기 · 버팀대 박기
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g2.sound';
  var MASTER_V = 0.40;

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) { }

  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var armed = false;
  var hidden = false;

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
    if (!AC) { acFailed = true; return null; }
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = enabled ? MASTER_V : 0.0001;
      master.connect(ac.destination);
    } catch (e) {
      ac = null; master = null; acFailed = true;
      return null;
    }
    return ac;
  }

  /* 음량은 뚝 끊지 않고 짧게 램핑한다 — 끄기·숨김·복귀 때 딸깍 소리가 섞이지 않게 */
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
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) { }
      if (!enabled) masterGainTo(0.0001, 0.03);
      else if (!hidden) masterGainTo(MASTER_V, 0.05);
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { armed = true; ensure(); this.play('click'); }
      return on;
    },
    play: function (name) {
      if (!enabled || hidden) return;
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035 });
          break;
        case 'start':
          [392, 523.25, 659.25, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'fold':                       /* 종이가 접히는 소리 */
          noise({ dur: 0.26, gain: 0.075, freq: 2600, q: 0.7, pow: 1.4 });
          tone({ type: 'triangle', freq: 520, slide: 260, dur: 0.20, gain: 0.03 });
          break;
        case 'slide':                      /* 조각이 미끄러져 들어감 */
          noise({ dur: 0.18, gain: 0.05, freq: 1100, q: 0.8, pow: 1.6 });
          tone({ type: 'triangle', freq: 320, slide: 560, dur: 0.16, gain: 0.03 });
          break;
        case 'nail':                       /* 버팀대를 쾅 박는 소리 */
          noise({ dur: 0.09, gain: 0.13, freq: 2400, q: 1.6 });
          tone({ type: 'square', freq: 190, slide: 120, dur: 0.16, gain: 0.055 });
          tone({ type: 'triangle', freq: 880, dur: 0.10, gain: 0.035, delay: 0.03 });
          break;
        case 'draw':                       /* 컴퍼스로 원을 긋는 소리 */
          noise({ dur: 0.42, gain: 0.035, freq: 3200, q: 2.4, pow: 0.9 });
          tone({ type: 'sine', freq: 660, slide: 1320, dur: 0.42, gain: 0.025 });
          break;
        case 'clack':                      /* 못이 딸각 붙는 소리 */
          noise({ dur: 0.05, gain: 0.10, freq: 2600, q: 2.2 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.035 });
          break;
        case 'stamp':                      /* 도장 찍는 소리 */
          noise({ dur: 0.12, gain: 0.14, freq: 900, q: 0.8, pow: 1.2 });
          tone({ type: 'square', freq: 140, slide: 70, dur: 0.20, gain: 0.06 });
          break;
        case 'evolve':                     /* 도형이 진화하는 소리 */
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.20, gain: 0.04, delay: 0.04 + i * 0.06 });
          });
          noise({ dur: 0.30, gain: 0.05, freq: 4200, q: 1.4, pow: 1.2 });
          break;
        case 'seal':
          noise({ dur: 0.07, gain: 0.10, freq: 2200, q: 1.8 });
          [660, 990].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.18, gain: 0.045, delay: 0.05 + i * 0.07 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.026, gain: 0.018 });
          break;
        case 'move':
          tone({ type: 'square', freq: 1040, dur: 0.026, gain: 0.016 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 300, slide: 140, dur: 0.20, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 80, dur: 0.30, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.04, freq: 420, q: 0.6, pow: 1.6 });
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
        case 'timeout':
          tone({ type: 'square', freq: 420, slide: 190, dur: 0.22, gain: 0.045 });
          noise({ dur: 0.22, gain: 0.045, freq: 500, q: 0.7 });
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

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다.
     터치 기기는 pointerdown·touchstart 시점에 아직 사용자 활성화가 잡히지 않아
     touchend·pointerup·click까지 함께 듣는다(브라우저가 userActivation을 알려 주면 그때 생성). */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () { armed = true; ensure(); }, { passive: true });
    });
  } catch (e) {}

  /* 탭 숨김·화면 잠금 — 소리를 부드럽게 줄이고 잠시 멈추고, 돌아오면 다시 연다 */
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

  global.SFX6 = SFX;
})(window);
