/* ==========================================================================
   arcade/g3/unit2-factor/js/audio.js — Web Audio 합성 효과음 · BGM (외부 음원 없음)
   빔 발사 · 카드 파열 · 조각 겹침(딸깍) · 상쇄 연기 · 크레인 · 타워 · 성문
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true, bgmGain = null, bgmTimer = null;
  var STORE = 'arcade.g3.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  var MASTER_V = 0.42;       /* 켜짐 음량 — masterGainTo 램핑의 목표값 */
  var acFailed = false;      /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var armed = false;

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
      bgmGain = ac.createGain();
      bgmGain.gain.value = 0.0;
      bgmGain.connect(master);
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 tone이 connect(null)에서 던졌다 */
      ac = null; master = null; bgmGain = null; acFailed = true;
      return null;
    }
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
    if (!enabled || bgmHidden) return;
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
    osc.connect(g); g.connect(o.bus || master);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function noise(o) {
    if (!enabled || bgmHidden) return;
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
    src.connect(f); f.connect(g); g.connect(o.bus || master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ---------------------------------------------------------------- BGM
     아주 옅은 4음 아르페지오 — 문제 풀이를 방해하지 않는 배경음. */
  var SCALE = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
  var step = 0;
  function bgmTick() {
    if (!enabled || bgmHidden || !ac || !bgmGain) return;
    var f = SCALE[step % SCALE.length];
    tone({ type: 'sine', freq: f, dur: 0.9, gain: 0.035, attack: 0.18, bus: bgmGain });
    if (step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.6, gain: 0.03, attack: 0.3, bus: bgmGain });
    step++;
  }

  var SFX = {
    unlock: function () {
      armed = true;
      ensure();
      if (bgmWant && !bgmHidden && !bgmTimer) SFX.bgmStart();
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) { masterGainTo(0.0001, 0.03); SFX.bgmStop(); }
      else if (!bgmHidden) masterGainTo(MASTER_V, 0.05);
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { armed = true; ensure(); this.play('click', { delay: 0.07 }); }
      return on;
    },
    bgmStart: function () {
      bgmWant = true;
      if (!enabled || bgmHidden) return;
      var c = ensure(); if (!c || !bgmGain) return;
      if (bgmTimer) return;
      try { bgmGain.gain.setTargetAtTime(1, ac.currentTime, 0.6); } catch (e) {}
      bgmTimer = setInterval(bgmTick, 620);
    },
    bgmStop: function () {
      bgmWant = false;
      if (bgmHidden) bgmResume = false;
      clearInterval(bgmTimer); bgmTimer = null;
      if (bgmGain && ac) { try { bgmGain.gain.setTargetAtTime(0, ac.currentTime, 0.2); } catch (e) {} }
    },
    play: function (name, opt) {
      opt = opt || {};
      if (!enabled || bgmHidden) return;
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 700, dur: 0.045, gain: 0.04, delay: opt.delay || 0 });
          break;
        case 'start':
          [392, 523.25, 659.25].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'grab':
          tone({ type: 'sine', freq: 1180 + (opt.n || 0) * 60, slide: 1720, dur: 0.09, gain: 0.04 });
          break;
        case 'beam':
          /* 빔 발사 — 아래에서 위로 솟는 사각 + 공기 가르는 소리 */
          tone({ type: 'sawtooth', freq: 240, slide: 1500, dur: 0.22, gain: 0.05 });
          tone({ type: 'square', freq: 900, slide: 2200, dur: 0.16, gain: 0.02, delay: 0.04 });
          noise({ dur: 0.24, gain: 0.05, freq: 2600, q: 1.2, pow: 1.6 });
          break;
        case 'crack':
          /* 석재가 갈라지는 소리 — 조각이 흩어진다 */
          noise({ dur: 0.26, gain: 0.13, freq: 900, q: 0.7, pow: 1.3 });
          tone({ type: 'square', freq: 420, slide: 160, dur: 0.2, gain: 0.05 });
          break;
        case 'drop':
          tone({ type: 'triangle', freq: 520, slide: 380, dur: 0.08, gain: 0.035 });
          break;
        case 'merge':
          /* 조각이 맞물리는 딸깍 + 금빛 이음매 */
          tone({ type: 'square', freq: 760, slide: 1180, dur: 0.05, gain: 0.022 });
          tone({ type: 'triangle', freq: 1180, dur: 0.12, gain: 0.045, delay: 0.04 });
          tone({ type: 'sine', freq: 1760, dur: 0.18, gain: 0.03, delay: 0.08 });
          break;
        case 'annihilate':
          /* 서로 지워지며 연기 — 사라지는 숨소리 */
          noise({ dur: 0.42, gain: 0.09, freq: 900, q: 0.6, pow: 1.1 });
          tone({ type: 'sine', freq: 880, slide: 220, dur: 0.4, gain: 0.045 });
          break;
        case 'bounce':
          tone({ type: 'triangle', freq: 300, slide: 190, dur: 0.09, gain: 0.03 });
          break;
        case 'check':
          tone({ type: 'square', freq: 640, dur: 0.06, gain: 0.02 });
          tone({ type: 'triangle', freq: 960, dur: 0.1, gain: 0.035, delay: 0.05 });
          break;
        case 'slot':
          /* 괄호 조각이 홈에 끼는 소리 */
          noise({ dur: 0.1, gain: 0.07, freq: 1800, q: 2.4 });
          tone({ type: 'triangle', freq: 660, slide: 880, dur: 0.1, gain: 0.04 });
          break;
        case 'slotFail':
          noise({ dur: 0.16, gain: 0.08, freq: 700, q: 1.6 });
          tone({ type: 'sawtooth', freq: 320, slide: 150, dur: 0.18, gain: 0.04 });
          break;
        case 'crane':
          /* 크레인 우드득 — 쇠사슬이 감긴다 */
          noise({ dur: 0.42, gain: 0.07, freq: 420, q: 5, pow: 1.2 });
          tone({ type: 'square', freq: 120, slide: 90, dur: 0.4, gain: 0.04 });
          break;
        case 'lift':
          [392, 523, 659].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.2, gain: 0.045, delay: i * 0.06 });
          });
          break;
        case 'tower':
          /* 타워가 한 층 선다 — 돌이 포개지는 중저음 */
          tone({ type: 'square', freq: 180, slide: 260, dur: 0.18, gain: 0.045 });
          noise({ dur: 0.16, gain: 0.09, freq: 520, q: 0.8, pow: 2 });
          [784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.16, gain: 0.04, delay: 0.1 + i * 0.07 });
          });
          break;
        case 'crash':
          /* 타워 한 층 붕괴 */
          noise({ dur: 0.5, gain: 0.14, freq: 380, q: 0.5, pow: 1.1 });
          tone({ type: 'sawtooth', freq: 160, slide: 70, dur: 0.45, gain: 0.06 });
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
        case 'serve':
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.05, delay: i * 0.06 });
          });
          tone({ type: 'sine', freq: 2093, dur: 0.3, gain: 0.02, delay: 0.24 });
          break;
        case 'gate':
          noise({ dur: 0.7, gain: 0.12, freq: 500, q: 0.5, pow: 1.2 });
          [392, 494, 587, 784].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.4, gain: 0.05, delay: i * 0.12 });
          });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.11, gain: 0.03, delay: i * 0.06 });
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
          tone({ type: 'square', freq: 1200, dur: 0.03, gain: 0.018 });
          break;
        case 'hurt':
          noise({ dur: 0.2, gain: 0.09, freq: 600, q: 0.6 });
          tone({ type: 'sawtooth', freq: 240, slide: 80, dur: 0.24, gain: 0.05 });
          break;
        default:
          break;
      }
    }
  };

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 — 터치 기기는 touchend·pointerup에서 활성화가 잡힌다.
     엔진이 BGM을 원한 상태(bgmWant)면 여기서 뒤따라 BGM도 시작한다. */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (bgmWant && !bgmHidden && !bgmTimer) SFX.bgmStart();
      }, { passive: true });
    });
  } catch (e) {}

  /* 탭 숨김·화면 잠금 — BGM을 잠시 멈추고 음량을 부드럽게 낮췄다가, 돌아오면 다시 올려 연다 (g1 audio.js와 같은 가드) */
  var bgmHidden = false, bgmResume = false, bgmWant = false;
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        bgmHidden = true;
        bgmResume = !!bgmTimer;
        clearInterval(bgmTimer); bgmTimer = null;
        masterGainTo(0.0001, 0.03);
        if (ac && ac.state === 'running') { try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {} }
      } else {
        bgmHidden = false;
        if (enabled) masterGainTo(MASTER_V, 0.08);
        if (ac && (ac.state === 'suspended' || ac.state === 'interrupted')) { try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {} }
        var want = bgmResume && enabled && bgmWant;
        bgmResume = false;
        if (want) SFX.bgmStart();
      }
    });
  } catch (e) {}

  global.SFX3U2 = SFX;
})(window);
