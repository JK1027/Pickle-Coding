/* ==========================================================================
   arcade/g3/unit1-real/js/audio.js — Web Audio 합성음 (외부 음원 없음)
   드릴 · 제곱수 파편 · 광차 · 탄도 사격 · 유리화 밸브 · 물소리 · 클리어
   저장 키: arcade.g3.sound (grade3-plan 1.4)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g3.sound';
  var STORE_LOCAL = 'arcade.g3.1.radical-mine.sound';
  var MASTER_ON = 0.38;

  try {
    var g = localStorage.getItem(STORE);
    if (g === '0' || (g === null && localStorage.getItem(STORE_LOCAL) === '0')) enabled = false;
  } catch (e) {}

  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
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
      master.gain.value = enabled ? MASTER_ON : 0.0001;
      master.connect(ac.destination);
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 모든 tone이 connect(null)에서 던졌다 */
      ac = null; master = null; acFailed = true;
      return null;
    }
    return ac;
  }

  /* 마스터 음량을 부드럽게 옮긴다 — 소리 토글·탭 숨김/복귀에서 딸깍 소리가 나지 않게 */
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
    osc.connect(g); g.connect(master);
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
    if (o.sweep) {
      f.frequency.setValueAtTime(o.sweep, t0);
      f.frequency.exponentialRampToValueAtTime(o.freq || 1400, t0 + dur);
    }
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------- 배경 음 (BGM)
     갱도의 낮은 웅웅거림 + 느린 펜타토닉 아르페지오. 아주 작게 깔린다. */
  var bgm = { on: false, timer: null, step: 0 };
  var bgmWant = false;   /* BGM을 틀어 둘 화면인가 — 잠금 해제·탭 복귀 때 다시 켤지 판단 */
  var bgmHidden = false, bgmResume = false;

  function bgmStart() {
    bgmWant = true;
    if (!enabled || bgm.on || bgmHidden) return;
    if (!ensure()) return;   /* 아직 사용자 제스처 전 — unlock 리스너가 다시 부른다 */
    bgm.on = true; bgm.step = 0;
    var notes = [261.63, 329.63, 392.00, 523.25, 440.00, 329.63];
    bgm.timer = setInterval(function () {
      if (!enabled || bgmHidden) return;
      var f = notes[bgm.step % notes.length];
      tone({ type: 'triangle', freq: f, dur: 0.55, gain: 0.011, attack: 0.06 });
      if (bgm.step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.4, gain: 0.013, attack: 0.25 });
      if (bgm.step % 8 === 3) tone({ type: 'sine', freq: 1046.5, dur: 0.5, gain: 0.006, attack: 0.05 });
      bgm.step++;
    }, 640);
  }
  function bgmStop() {
    bgmWant = false;
    if (bgmHidden) bgmResume = false;
    if (bgm.timer) clearInterval(bgm.timer);
    bgm.timer = null; bgm.on = false;
  }

  var SFX = {
    unlock: function () {
      armed = true;
      ensure();
      if (bgmWant && !bgmHidden && enabled && !bgm.on) bgmStart();
    },
    startBgm: bgmStart,
    stopBgm: bgmStop,
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try {
        localStorage.setItem(STORE, enabled ? '1' : '0');
        localStorage.setItem(STORE_LOCAL, enabled ? '1' : '0');
      } catch (e) {}
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmStop(); }
      else {
        if (!bgmHidden) masterGainTo(MASTER_ON, 0.05);
        if (bgmWant && !bgmHidden) bgmStart();
      }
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
      if (!enabled || bgmHidden) return;
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 620, dur: 0.045, gain: 0.032, delay: opt.delay || 0 });
          break;
        case 'hover':
          tone({ type: 'sine', freq: 880, dur: 0.03, gain: 0.014 });
          break;
        case 'start':
          [330, 440, 554, 660].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.05, delay: i * 0.1 });
          });
          noise({ dur: 0.3, gain: 0.05, freq: 700, q: 0.6, pow: 1.4 });
          break;
        case 'drill':
          /* 드릴 회전 — 낮게 감기며 올라가는 모터 */
          tone({ type: 'sawtooth', freq: 120, slide: 300, dur: 0.42, gain: 0.05 });
          tone({ type: 'square', freq: 62, slide: 150, dur: 0.42, gain: 0.03 });
          noise({ dur: 0.42, gain: 0.05, freq: 1800, q: 2.2, sweep: 500 });
          break;
        case 'drillDone':
          noise({ dur: 0.14, gain: 0.07, freq: 2400, q: 1.6 });
          [540, 720, 960].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.034, delay: i * 0.055 });
          });
          break;
        case 'shardPop':
          tone({ type: 'sine', freq: 1320, slide: 1980, dur: 0.09, gain: 0.03 });
          noise({ dur: 0.07, gain: 0.04, freq: 3000, q: 2 });
          break;
        case 'shardGrab':
          tone({ type: 'square', freq: 760, dur: 0.05, gain: 0.028 });
          tone({ type: 'triangle', freq: 1140, dur: 0.09, gain: 0.03, delay: 0.03 });
          break;
        case 'crumble':
          noise({ dur: 0.22, gain: 0.06, freq: 500, q: 0.7, pow: 1.5 });
          tone({ type: 'sawtooth', freq: 180, slide: 90, dur: 0.2, gain: 0.03 });
          break;
        case 'cartRoll':
          /* 쇠바퀴 굴러가기 */
          noise({ dur: 0.55, gain: 0.07, freq: 900, q: 1.2, pow: 1.4, sweep: 1600 });
          tone({ type: 'sawtooth', freq: 96, slide: 150, dur: 0.5, gain: 0.035 });
          [0, 0.09, 0.18].forEach(function (d) {
            noise({ dur: 0.05, gain: 0.05, freq: 2600, q: 2.4, delay: d });
          });
          break;
        case 'cartBack':
          tone({ type: 'square', freq: 220, slide: 140, dur: 0.24, gain: 0.04 });
          noise({ dur: 0.2, gain: 0.05, freq: 700, q: 0.9 });
          break;
        case 'clank':
          noise({ dur: 0.12, gain: 0.09, freq: 2500, q: 1.8 });
          tone({ type: 'square', freq: 340, slide: 220, dur: 0.16, gain: 0.045 });
          tone({ type: 'triangle', freq: 1700, dur: 0.1, gain: 0.02, delay: 0.02 });
          break;
        case 'shoot':
          noise({ dur: 0.14, gain: 0.08, freq: 2400, q: 0.9, sweep: 700 });
          tone({ type: 'square', freq: 520, slide: 1100, dur: 0.12, gain: 0.03 });
          break;
        case 'pop':
          /* 유리 캡슐 파열 */
          noise({ dur: 0.26, gain: 0.1, freq: 3200, q: 0.8, pow: 2.2, sweep: 1400 });
          [880, 1320].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.14, gain: 0.03, delay: i * 0.05 });
          });
          break;
        case 'valve':
          /* 밸브 손잡이 돌아가는 래칫 + 물 뿌리기 */
          noise({ dur: 0.5, gain: 0.06, freq: 900, q: 0.6, pow: 1.2, sweep: 2200 });
          [0, 0.12, 0.24, 0.36].forEach(function (d) {
            noise({ dur: 0.04, gain: 0.05, freq: 2100, q: 2.6, delay: d });
          });
          tone({ type: 'sine', freq: 300, slide: 520, dur: 0.5, gain: 0.025 });
          break;
        case 'water':
          noise({ dur: 0.3, gain: 0.04, freq: 1800, q: 0.5, pow: 1.4 });
          break;
        case 'lever':
          tone({ type: 'square', freq: 180, slide: 120, dur: 0.12, gain: 0.04 });
          noise({ dur: 0.1, gain: 0.06, freq: 1500, q: 1.4 });
          break;
        case 'reduce':
          [660, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.034, delay: i * 0.06 });
          });
          noise({ dur: 0.12, gain: 0.05, freq: 2600, q: 1.8 });
          break;
        case 'ship':
          /* 증기 기관차 출발 */
          tone({ type: 'sine', freq: 520, slide: 340, dur: 0.5, gain: 0.05 });
          noise({ dur: 0.5, gain: 0.07, freq: 1200, q: 0.6, pow: 1.3 });
          break;
        case 'good':
          noise({ dur: 0.08, gain: 0.055, freq: 2800, q: 1.6 });
          [700, 990, 1320].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.14, gain: 0.04, delay: i * 0.05 });
          });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 290, slide: 130, dur: 0.22, gain: 0.05 });
          tone({ type: 'sine', freq: 130, slide: 74, dur: 0.3, gain: 0.065, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.04, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'timeout':
          tone({ type: 'square', freq: 420, slide: 170, dur: 0.26, gain: 0.045 });
          noise({ dur: 0.26, gain: 0.045, freq: 480, q: 0.7 });
          break;
        case 'hurt':
          noise({ dur: 0.24, gain: 0.07, freq: 620, q: 0.6 });
          tone({ type: 'sawtooth', freq: 240, slide: 80, dur: 0.26, gain: 0.05 });
          break;
        case 'repair':
          [440, 560, 700].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.035, delay: i * 0.06 });
          });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.1, gain: 0.026, delay: i * 0.05 });
          });
          break;
        case 'combo':
          tone({ type: 'triangle', freq: 1046, dur: 0.08, gain: 0.028 });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 88, slide: 52, dur: 0.9, gain: 0.08 });
          noise({ dur: 0.8, gain: 0.08, freq: 240, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.24, gain: 0.1, freq: 1900, q: 1.2 });
          tone({ type: 'square', freq: 300, slide: 110, dur: 0.26, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 1.0, gain: 0.16, freq: 420, q: 0.4, pow: 1.1 });
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.05, delay: i * 0.1 });
          });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.095 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.026, gain: 0.014 });
          break;
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.026 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.022, delay: 0.07 });
          break;
        case 'pause':
          tone({ type: 'triangle', freq: 520, dur: 0.09, gain: 0.028 });
          tone({ type: 'triangle', freq: 392, dur: 0.12, gain: 0.026, delay: 0.08 });
          break;
        default:
          break;
      }
    }
  };

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (bgmWant && !bgmHidden && enabled && !bgm.on) bgmStart();
      }, { passive: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        bgmHidden = true;
        bgmResume = bgm.on || bgmWant;
        if (bgm.timer) clearInterval(bgm.timer);
        bgm.timer = null; bgm.on = false;
        masterGainTo(0.0001, 0.03);
        try { if (ac && ac.state === 'running' && ac.suspend) { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } } catch (e) {}
      } else {
        bgmHidden = false;
        try {
          if (ac && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
            var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {});
          }
        } catch (e) {}
        if (enabled) masterGainTo(MASTER_ON, 0.08);
        var want = bgmResume; bgmResume = false;
        if (want && enabled) bgmStart();
      }
    });
  } catch (e) {}

  global.SFXG3 = SFX;
})(window);
