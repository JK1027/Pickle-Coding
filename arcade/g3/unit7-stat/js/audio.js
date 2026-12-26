/* ==========================================================================
   arcade/g3/unit7-stat/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   관제 보드 틱 · 편차 블록 쌓기(나무 블록) · 상자 뚜껑 닫힘 · 적발 도장 쾅 ·
   나누기 · 제곱근 · 보스 · BGM(관측소 음악)
   소리 키: arcade.g3.sound (3학년 공통)
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, enabled = true;
  var STORE = 'arcade.g3.sound';
  var MASTER_ON = 0.40;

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
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------ BGM (루프) */
  /* 관제소 테마 — 맑은 종소리(글록켄슈필) 아르페지오 + 낮은 베이스 + 간헐적 시계 틱 */
  var bgm = { timer: null, playing: false, step: 0, nextT: 0 };
  var bgmWant = false;   /* BGM을 틀어 둘 화면인가 — 잠금 해제·탭 복귀 때 다시 켤지 판단 */
  var bgmHidden = false, bgmResume = false;
  var BGM_STEP = 0.24;
  var BGM_MEL = [659.25, 783.99, 880.00, 783.99, 987.77, 880.00, 783.99, 659.25,
                 587.33, 659.25, 783.99, 987.77, 1174.66, 987.77, 880.00, 783.99,
                 659.25, 783.99, 880.00, 1046.50, 987.77, 880.00, 783.99, 659.25,
                 587.33, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 659.25];
  var BGM_BASS = [164.81, 0, 0, 0, 0, 0, 0, 0, 146.83, 0, 0, 0, 0, 0, 0, 0,
                  130.81, 0, 0, 0, 0, 0, 0, 0, 146.83, 0, 0, 0, 0, 0, 0, 0];
  function bgmSchedule(step, t0) {
    var nowT = (ac ? ac.currentTime : 0);
    var d = Math.max(0, t0 - nowT);
    var mel = BGM_MEL[step];
    tone({ type: 'triangle', freq: mel, dur: 0.22, gain: 0.022, delay: d });
    if (step % 4 === 0) tone({ type: 'sine', freq: mel * 2, dur: 0.12, gain: 0.008, delay: d + 0.02 });
    if (BGM_BASS[step]) {
      tone({ type: 'sine', freq: BGM_BASS[step], dur: 0.44, gain: 0.038, delay: d });
      tone({ type: 'triangle', freq: BGM_BASS[step] * 1.5, dur: 0.30, gain: 0.012, delay: d + 0.02 });
    }
    if (step % 4 === 2) noise({ dur: 0.035, gain: 0.012, freq: 4200, q: 3.0, pow: 2.8, delay: d });
  }
  function bgmTick() {
    if (!bgm.playing || !enabled) return;
    var c = ensure(); if (!c) return;
    if (c.state === 'suspended') return;
    if (bgm.nextT < c.currentTime - 0.5) bgm.nextT = c.currentTime + 0.05;
    var guard = 0;
    while (bgm.nextT < c.currentTime + 0.35 && guard < 6) {
      bgmSchedule(bgm.step, bgm.nextT);
      bgm.step = (bgm.step + 1) % BGM_MEL.length;
      bgm.nextT += BGM_STEP;
      guard++;
    }
  }
  function bgmStart() {
    bgmWant = true;
    if (bgm.playing || bgmHidden || !enabled) return;
    var c = ensure(); if (!c) return;   /* 아직 사용자 제스처 전 — unlock 리스너가 다시 부른다 */
    bgm.playing = true;
    bgm.step = 0;
    bgm.nextT = c.currentTime + 0.08;
    bgm.timer = setInterval(bgmTick, 110);
    bgmTick();
  }
  function bgmStop() {
    bgmWant = false;
    if (bgmHidden) bgmResume = false;
    bgm.playing = false;
    if (bgm.timer) { clearInterval(bgm.timer); bgm.timer = null; }
  }

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 */
  try {
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (bgmWant && !bgmHidden && enabled && !bgm.playing) bgmStart();
      }, { passive: true });
    });
    /* 탭 숨김·화면 잠금 — BGM을 잠시 멈추고, 숨긴 동안 게임이 BGM을 끄지 않았을 때만 돌아와 다시 켠다 (g1 audio.js와 같은 가드) */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        bgmHidden = true;
        bgmResume = bgm.playing || bgmWant;
        bgm.playing = false;
        if (bgm.timer) { clearInterval(bgm.timer); bgm.timer = null; }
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

  var SFX = {
    unlock: function () {
      armed = true;
      ensure();
      if (bgmWant && !bgmHidden && enabled && !bgm.playing) bgmStart();
    },
    bgmStart: bgmStart,
    bgmStop: bgmStop,
    bgmPlaying: function () { return bgm.playing; },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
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
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035, delay: opt.delay || 0 });
          break;
        case 'start':
          [523.25, 659.25, 783.99, 1046.50].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'tick':
          /* 평균선·손잡이를 움직일 때 나는 짧은 틱 */
          tone({ type: 'square', freq: 1250, dur: 0.026, gain: 0.014 });
          break;
        case 'move':
          tone({ type: 'square', freq: 980, dur: 0.026, gain: 0.013 });
          break;
        case 'select':
          tone({ type: 'triangle', freq: 620, dur: 0.06, gain: 0.03 });
          tone({ type: 'triangle', freq: 930, dur: 0.09, gain: 0.024, delay: 0.05 });
          break;
        case 'block':
          /* 편차 막대가 제곱 블록 탑으로 — 나무 블록이 톡 얹히는 소리 */
          tone({ type: 'triangle', freq: 520, slide: 700, dur: 0.06, gain: 0.06 });
          noise({ dur: 0.05, gain: 0.05, freq: 1900, q: 2.2, pow: 2.6 });
          break;
        case 'blocks':
          /* 탑이 여러 층 쌓일 때 — 톡톡톡 */
          for (var bi = 0; bi < 3; bi++) {
            (function (k) {
              tone({ type: 'triangle', freq: 520 + k * 90, slide: 720 + k * 90, dur: 0.055, gain: 0.05, delay: k * 0.075 });
              noise({ dur: 0.04, gain: 0.04, freq: 1900, q: 2.2, pow: 2.6, delay: k * 0.075 });
            })(bi);
          }
          break;
        case 'div':
          /* 나누기 — 블록이 반으로 접히며 낮아짐 */
          tone({ type: 'sine', freq: 660, slide: 330, dur: 0.24, gain: 0.05 });
          noise({ dur: 0.16, gain: 0.03, freq: 1300, q: 1.2, pow: 1.8 });
          break;
        case 'sqrtf':
          /* 제곱근 — 높이가 한 번에 낮아지며 반짝 */
          tone({ type: 'sine', freq: 330, slide: 700, dur: 0.22, gain: 0.045 });
          tone({ type: 'triangle', freq: 880, dur: 0.14, gain: 0.03, delay: 0.14 });
          break;
        case 'cardpick':
          tone({ type: 'triangle', freq: 840, dur: 0.05, gain: 0.03 });
          break;
        case 'slot':
          tone({ type: 'square', freq: 300, dur: 0.05, gain: 0.03 });
          noise({ dur: 0.05, gain: 0.04, freq: 900, q: 1.4, pow: 2.2 });
          break;
        case 'boxclose':
          /* 상자 뚜껑이 닫히는 소리 + 수염이 뻗는 소리 */
          tone({ type: 'square', freq: 210, slide: 130, dur: 0.12, gain: 0.05 });
          noise({ dur: 0.09, gain: 0.07, freq: 700, q: 1.0, pow: 2.0 });
          tone({ type: 'triangle', freq: 784, dur: 0.14, gain: 0.04, delay: 0.06 });
          tone({ type: 'triangle', freq: 1046, dur: 0.18, gain: 0.035, delay: 0.12 });
          break;
        case 'stamp':
          /* 판정 도장 — 쾅 */
          tone({ type: 'sine', freq: 140, slide: 60, dur: 0.20, gain: 0.10 });
          noise({ dur: 0.12, gain: 0.11, freq: 420, q: 0.7, pow: 1.6 });
          break;
        case 'pierce':
          /* 정답 — 맑은 상승음 */
          noise({ dur: 0.10, gain: 0.05, freq: 3200, q: 1.5 });
          tone({ type: 'triangle', freq: 784, dur: 0.10, gain: 0.05 });
          tone({ type: 'triangle', freq: 1046, dur: 0.16, gain: 0.04, delay: 0.05 });
          tone({ type: 'sine', freq: 1568, dur: 0.22, gain: 0.03, delay: 0.10 });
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
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.028 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.024, delay: 0.07 });
          break;
        case 'timeout':
          tone({ type: 'sawtooth', freq: 220, slide: 110, dur: 0.35, gain: 0.05 });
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

  global.SFX7 = SFX;
})(window);
