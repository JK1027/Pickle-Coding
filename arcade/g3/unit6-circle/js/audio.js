/* ==========================================================================
   arcade/g3/unit6-circle/js/audio.js — Web Audio 합성음 (외부 음원 없음)
   레이저 발사 · 리플렉터 접힘 · 수직 못 · 수선 잠금 · 접현각 게이지 · BGM
   저장 키: arcade.g3.sound (grade3-plan 1.4)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var hidden = false;
  var STORE = 'arcade.g3.sound';
  var MASTER_VOL = 0.40;

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  var acFailed = false;   /* AudioContext 생성 실패를 매 효과음마다 재시도하지 않는다 */
  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var armed = false;

  function ensure() {
    if (acFailed || !armed) return null;
    /* 터치 기기에서는 pointerdown·touchstart 시점에 아직 사용자 활성화가 잡히지 않는다.
       브라우저가 userActivation을 알려 주면 실제 활성화 뒤에만 만든다. */
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    if (ac) {
      /* iOS의 'interrupted'(전화·시리 뒤)도 suspended처럼 깨운다 */
      if ((ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
        try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {}
      }
      return ac;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = (enabled && !hidden) ? MASTER_VOL : 0.0001;
      master.connect(ac.destination);
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 모든 tone이 connect(null)에서 던졌다 */
      ac = null; master = null; acFailed = true;
      return null;
    }
    return ac;
  }

  /* 마스터 음량을 부드럽게 — 숨김/복귀·소리 끄고 켜기에서 딸깍 소리가 나지 않게 */
  function masterGainTo(v, sec) {
    if (!master || !ac) return;
    var t = ac.currentTime, g = master.gain, to = Math.max(0.0001, v);
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.setTargetAtTime(to, t, Math.max(0.008, (sec || 0.05) / 3));
    } catch (e) { try { g.value = to; } catch (e2) {} }
  }
  function finA(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

  function tone(o) {
    if (!enabled || hidden) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + Math.max(0, finA(o.delay, 0));
    var dur = Math.max(0.01, finA(o.dur, 0.12));
    try {
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(30, finA(o.freq, 440)), t0);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, finA(o.slide, 440)), t0 + dur);
      var peak = Math.max(0.0002, finA(o.gain, 0.07));
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    } catch (e1) { /* 수치가 이상해도 호출 쪽 프레임을 깨지 않는다 */ }
  }

  function noise(o) {
    if (!enabled || hidden) return;
    var c = ensure(); if (!c) return;
    var t0 = c.currentTime + Math.max(0, finA(o.delay, 0));
    var dur = Math.max(0.01, finA(o.dur, 0.18));
    try {
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, o.pow || 2.4);
      var src = c.createBufferSource(); src.buffer = buf;
      var f = c.createBiquadFilter();
      f.type = o.filter || 'bandpass';
      f.frequency.value = finA(o.freq, 1400);
      f.Q.value = finA(o.q, 0.9);
      if (o.sweep) {
        f.frequency.setValueAtTime(Math.max(30, finA(o.sweep, 900)), t0);
        f.frequency.exponentialRampToValueAtTime(Math.max(30, finA(o.freq, 1400)), t0 + dur);
      }
      var g = c.createGain(); g.gain.value = Math.max(0, finA(o.gain, 0.16));
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e2) {}
  }

  /* ------------------------------------------------------------- 배경 음 (BGM)
     천문대의 잔잔한 별빛 아르페지오 + 낮은 패드. 아주 작게 깔린다.
     want: 게임이 BGM을 원하는 상태(플레이 중) — 탭 숨김·첫 제스처 전·소리 끔 상태에서도
     기억해 두었다가 돌아오면 다시 켠다. */
  var bgm = { on: false, timer: null, step: 0, want: false };

  function bgmTimerStop() {
    if (bgm.timer) clearInterval(bgm.timer);
    bgm.timer = null; bgm.on = false;
  }

  var SFX = {
    unlock: function () {
      armed = true;
      ensure();
      if (bgm.want && !bgm.on && enabled && !hidden) SFX.startBgm();
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmTimerStop(); }
      else {
        if (!hidden) masterGainTo(MASTER_VOL, 0.05);
        if (bgm.want && !hidden) SFX.startBgm();
      }
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      if (on) { armed = true; ensure(); this.play('click', { delay: 0.07 }); }
      return on;
    },
    startBgm: function () {
      bgm.want = true;
      if (!enabled || hidden || bgm.on) return;
      if (!ensure()) return;
      bgm.on = true; bgm.step = 0;
      var notes = [261.63, 329.63, 392.00, 493.88, 523.25, 392.00, 329.63, 293.66];
      bgm.timer = setInterval(function () {
        if (!enabled || hidden || !bgm.on) return;
        var f = notes[bgm.step % notes.length];
        tone({ type: 'triangle', freq: f, dur: 0.62, gain: 0.013, attack: 0.08 });
        if (bgm.step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.5, gain: 0.014, attack: 0.28 });
        if (bgm.step % 8 === 5) tone({ type: 'sine', freq: f * 2, dur: 0.5, gain: 0.006, attack: 0.04 });
        bgm.step++;
      }, 700);
    },
    stopBgm: function () {
      bgm.want = false;
      bgmTimerStop();
    },
    bgmOn: function () { return bgm.on; },
    play: function (name, opt) {
      opt = opt || {};
      if (!enabled || hidden) return;
      switch (name) {
        case 'click':
          /* 소리 켜기 직후에는 사용자 활성화가 잡힌 뒤 울리도록 살짝 미룬다 */
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035, delay: Math.max(0, Math.min(0.4, finA(opt.delay, 0))) });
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

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다.
     터치 기기는 touchend·pointerup에서 활성화가 잡히므로 그 이벤트도 함께 듣는다. */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (bgm.want && !bgm.on && enabled && !hidden) SFX.startBgm();
      }, { passive: true });
    });
    /* 탭 숨김·화면 잠금 — 소리를 부드럽게 줄이고 멈췄다가, 돌아오면 되살린다 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hidden = true;
        bgmTimerStop();
        masterGainTo(0.0001, 0.03);
        if (ac && ac.state === 'running') { try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {} }
      } else {
        hidden = false;
        if (enabled) masterGainTo(MASTER_VOL, 0.08);
        if (ac && (ac.state === 'suspended' || ac.state === 'interrupted')) { try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e2) {} }
        if (bgm.want && enabled) SFX.startBgm();
      }
    });
  } catch (e) {}

  global.SFXC = SFX;
})(window);
