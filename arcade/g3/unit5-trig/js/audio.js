/* ==========================================================================
   arcade/g3/unit5-trig/js/audio.js — Web Audio 합성음 (외부 음원 없음)
   구름 위 사선 사격장: 비 레버 · 비 카드 장전 · 대포 발사 · 표적 명중 · 측량 드론
   BGM: 하늘을 떠다니는 듯한 느린 펜타토닉 아르페지오(아주 작게)
   저장 키: arcade.g3.sound (grade3-plan 1.4)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g3.sound';
  var MASTER_V = 0.40;

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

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
      master.gain.value = enabled ? MASTER_V : 0.0001;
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
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------- 배경 음 (BGM)
     하늘 · 구름의 사선 사격장 — 느린 펜타토닉 아르페지오. 아주 작게 깔린다. */
  var bgm = { on: false, timer: null, step: 0 };
  var bgmWant = false;   /* BGM을 틀어 둘 화면인가 — 잠금 해제·탭 복귀 때 다시 켤지 판단 */
  var bgmHidden = false, bgmResume = false;

  function bgmStart() {
    bgmWant = true;
    if (!enabled || bgm.on || bgmHidden) return;
    if (!ensure()) return;   /* 아직 사용자 제스처 전 — unlock 리스너가 다시 부른다 */
    bgm.on = true; bgm.step = 0;
    var notes = [392.00, 440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00];
    bgm.timer = setInterval(function () {
      if (!enabled || bgmHidden) return;
      var f = notes[bgm.step % notes.length];
      tone({ type: 'sine', freq: f, dur: 0.72, gain: 0.010, attack: 0.08 });
      if (bgm.step % 4 === 0) tone({ type: 'sine', freq: f / 2, dur: 1.8, gain: 0.012, attack: 0.3 });
      if (bgm.step % 8 === 5) tone({ type: 'triangle', freq: 1046.5, dur: 0.5, gain: 0.005, attack: 0.05 });
      bgm.step++;
    }, 660);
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
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmStop(); }
      else {
        if (!bgmHidden) masterGainTo(MASTER_V, 0.05);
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
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035, delay: opt.delay || 0 });
          break;
        case 'start':
          [392, 523.25, 659.25, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'lever':
          /* 비 레버가 철컥 돌아간다 */
          noise({ dur: 0.07, gain: 0.07, freq: 2600, q: 2.0 });
          tone({ type: 'square', freq: 460, slide: 300, dur: 0.10, gain: 0.035 });
          break;
        case 'select':
          /* 비 카드 장전 */
          tone({ type: 'triangle', freq: 620, dur: 0.06, gain: 0.04 });
          tone({ type: 'triangle', freq: 880, dur: 0.09, gain: 0.035, delay: 0.05 });
          break;
        case 'dial':
          /* 각도 눈금이 한 칸 움직인다 */
          tone({ type: 'square', freq: 980, dur: 0.03, gain: 0.02 });
          break;
        case 'dialSnap':
          /* 특수각에 철컥 붙는다 */
          tone({ type: 'square', freq: 760, dur: 0.035, gain: 0.026 });
          tone({ type: 'triangle', freq: 1140, dur: 0.07, gain: 0.03, delay: 0.03 });
          break;
        case 'fire':
          /* 대포 발사 — 바람을 가르는 사선 */
          noise({ dur: 0.26, gain: 0.11, freq: 900, q: 0.6, pow: 1.4 });
          tone({ type: 'sine', freq: 240, slide: 70, dur: 0.26, gain: 0.11 });
          tone({ type: 'triangle', freq: 900, slide: 1700, dur: 0.22, gain: 0.03, delay: 0.02 });
          break;
        case 'hit':
          /* 표적 명중 */
          noise({ dur: 0.10, gain: 0.08, freq: 3200, q: 1.6 });
          tone({ type: 'triangle', freq: 880, dur: 0.10, gain: 0.055 });
          tone({ type: 'triangle', freq: 1175, dur: 0.16, gain: 0.045, delay: 0.05 });
          tone({ type: 'sine', freq: 1568, dur: 0.26, gain: 0.035, delay: 0.10 });
          break;
        case 'miss':
          /* 사선이 표적을 빗나가 튕긴다 */
          noise({ dur: 0.14, gain: 0.05, freq: 700, q: 0.6, pow: 1.5 });
          tone({ type: 'sawtooth', freq: 320, slide: 150, dur: 0.22, gain: 0.05 });
          break;
        case 'drone':
          /* 드론 모터가 한 번 돈다 */
          tone({ type: 'sawtooth', freq: 190, slide: 240, dur: 0.14, gain: 0.03 });
          noise({ dur: 0.12, gain: 0.03, freq: 1500, q: 1.2 });
          break;
        case 'droneMove':
          tone({ type: 'square', freq: 440 + Math.random() * 40, dur: 0.028, gain: 0.016 });
          break;
        case 'sqrt':
          /* ×√3 꼴 바꾸기 */
          tone({ type: 'triangle', freq: 700, dur: 0.06, gain: 0.035 });
          tone({ type: 'triangle', freq: 990, dur: 0.08, gain: 0.03, delay: 0.04 });
          break;
        case 'lock':
          /* 드론 고도 확정 */
          tone({ type: 'square', freq: 300, slide: 520, dur: 0.16, gain: 0.03 });
          noise({ dur: 0.10, gain: 0.05, freq: 1800, q: 1.4 });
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

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 — 터치 기기는 touchend·pointerup에서 활성화가 잡힌다.
     엔진이 BGM을 원한 상태(bgmWant)면 여기서 뒤따라 BGM도 시작한다. */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (bgmWant && !bgmHidden && enabled && !bgm.on) bgmStart();
      }, { passive: true });
    });
  } catch (e) {}

  /* 탭 숨김·화면 잠금 — BGM을 잠시 멈추고 음량을 부드럽게 낮췄다가, 돌아오면 다시 올려 연다 (g1 audio.js와 같은 가드) */
  try {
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
        if (enabled) masterGainTo(MASTER_V, 0.08);
        var want = bgmResume; bgmResume = false;
        if (want && enabled) bgmStart();
      }
    });
  } catch (e) {}

  global.SFXT = SFX;
})(window);
