/* ==========================================================================
   arcade/unit1-prime/js/audio.js — Web Audio 합성 효과음 + 배경음악 (외부 음원 없음)
   소수 탄환 발사 · 소인수 분할 · 금속 디플렉트 · 블록 파쇄 · 2² 머지 ·
   피버 · 보스 실드 · 방어선 피격을 오실레이터와 노이즈로 만든다.
   배경음악은 같은 오실레이터로 만드는 수정 동굴 아케이드 루프(장면별 템포·조성 변화).
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true;
  var voices = 0, MAX_VOICES = 34;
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
      /* 마스터 리미터 — 효과음이 겹칠 때 찢어지지 않게 출력을 눌러 준다 */
      try {
        limiter = ac.createDynamicsCompressor();
        limiter.threshold.value = -9;
        limiter.knee.value = 8;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.24;
        limiter.connect(ac.destination);
      } catch (e2) { limiter = null; }
      var out = limiter || ac.destination;
      master = ac.createGain();
      master.gain.value = 0.5;
      master.connect(out);
      /* BGM 버스 — SFX와 분리해 음량을 따로 낮춘다 */
      bgmGain = ac.createGain();
      bgmGain.gain.value = 0.0001;
      try {
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 4200;
        lp.Q.value = 0.3;
        bgmGain.connect(lp);
        lp.connect(out);
      } catch (e3) { bgmGain.connect(out); }
    } catch (e) { return null; }
    return ac;
  }

  function tone(o) {
    if (!enabled) return;
    if (voices >= MAX_VOICES) return;
    var c = ensure(); if (!c) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.12;
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t0 + dur);
    var peak = o.gain === undefined ? 0.07 : o.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var dest = o.dst || master;
    if (o.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      p.connect(dest);
      dest = p;
    }
    osc.connect(g); g.connect(dest);
    voices++;
    osc.onended = function () { voices = Math.max(0, voices - 1); };
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function noise(o) {
    if (!enabled) return;
    var c = ensure(); if (!c) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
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
    src.connect(filter); filter.connect(g); g.connect(o.dst || master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ==========================================================================
     BGM — Web Audio로 직접 만드는 가벼운 아케이드 루프 (외부 음원 없음)
     · 4/4 한 마디 = 8분음표 8스텝, 4마디 진행을 25ms 룩어헤드로 미리 예약
     · SFX보다 확실히 낮은 음량이라 교실에서도 말소리·효과음을 가리지 않는다
     · 장면(title · main · boss · result)에 따라 템포·조성·음색이 바뀐다
     ========================================================================== */
  var MUSIC = {
    tempo: 118,
    root: 57,                    /* A3 — 모든 음의 기준 MIDI */
    lead: 'triangle',
    pad: 'sine',
    level: 0.20,                 /* main 장면 BGM 버스 음량 — SFX보다 확실히 낮게 */
    arp: [0, 2, 1, 3, 2, 1, 3, 2],
    prog: [                      /* 4마디 진행 (root 기준 반음) */
      [0, 3, 7, 10],             /* Am7 */
      [-4, 0, 3, 8],             /* F   */
      [-2, 2, 5, 9],             /* G6  */
      [0, 3, 7, 10]              /* Am7 */
    ],
    boss: [
      [0, 3, 7, 10],
      [-1, 3, 6, 10],
      [0, 3, 7, 10],
      [-5, -1, 3, 7]
    ]
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  var BGM = { want: 'off', track: '', timer: null, step: 0, next: 0, hidden: false, hold: false };

  function bgmSpec(track) {
    var b = MUSIC.tempo;
    if (track === 'boss') return { bpm: Math.round(b * 1.12), prog: MUSIC.boss, level: 0.18, kick: 1, hat: 1, bass8: 1, pad: 0.8, drone: 1, sparse: 0 };
    if (track === 'title') return { bpm: Math.round(b * 0.86), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 1 };
    if (track === 'result') return { bpm: Math.round(b * 0.95), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 0 };
    return { bpm: b, prog: MUSIC.prog, level: MUSIC.level, kick: 1, hat: 1, bass8: 0, pad: 1, drone: 0, sparse: 0 };
  }

  function bgmGainTo(v, sec) {
    if (!bgmGain || !ac) return;
    var t = ac.currentTime, g = bgmGain.gain, to = Math.max(0.0001, v);
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.exponentialRampToValueAtTime(to, t + (sec || 0.4));
    } catch (e) { try { g.value = to; } catch (e2) {} }
  }

  /* 8분음표 한 스텝을 예약한다 */
  function bgmStep(spec, step, t) {
    var per = 8, bars = spec.prog.length;
    var bar = Math.floor(step / per) % bars;
    var s = ((step % per) + per) % per;
    var ch = spec.prog[bar];
    var beat = 60 / spec.bpm, barDur = beat * 4, base = MUSIC.root;
    if (s === 0) {
      /* 패드 — 마디를 받쳐 주는 부드러운 화음 */
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[0] + 12), type: MUSIC.pad, dur: barDur * 0.92, gain: 0.017 * spec.pad, attack: 0.14 });
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[2] + 12), type: MUSIC.pad, dur: barDur * 0.92, gain: 0.013 * spec.pad, attack: 0.18 });
      if (spec.drone) tone({ at: t, dst: bgmGain, freq: mtof(base + ch[0] - 24), type: 'sawtooth', dur: barDur, gain: 0.012, attack: 0.22 });
    }
    /* 베이스 */
    if (spec.bass8) {
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[0] - 12), type: 'triangle', dur: 0.15, gain: 0.03, attack: 0.006 });
    } else if (s === 0 || s === 4) {
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[0] - 12), type: 'triangle', dur: beat * 0.72, gain: 0.042, attack: 0.008 });
    }
    /* 아르페지오 */
    if (!(spec.sparse && s % 2 === 1)) {
      var idx = MUSIC.arp[s % MUSIC.arp.length] % ch.length;
      var oct = (s === 6 && bar % 2 === 1) ? 12 : 0;
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[idx] + 12 + oct), type: MUSIC.lead, dur: 0.17, gain: 0.026, attack: 0.008 });
      if (s === 3) tone({ at: t + 0.001, dst: bgmGain, freq: mtof(base + ch[(idx + 2) % ch.length] + 24), type: 'sine', dur: 0.22, gain: 0.008, attack: 0.02 });
    }
    /* 퍼커션 — 아주 작게 */
    if (spec.kick && (s === 0 || (s === 4 && bar % 2 === 1))) {
      tone({ at: t, dst: bgmGain, freq: 96, slide: 48, type: 'sine', dur: 0.13, gain: 0.045 });
    }
    if (spec.hat && s % 2 === 1) {
      noise({ at: t, dst: bgmGain, dur: 0.03, gain: 0.006, freq: 6200, q: 0.7, pow: 2.6 });
    }
  }

  function bgmTick() {
    if (!ac || !BGM.timer || ac.state !== 'running') return;
    var spec = bgmSpec(BGM.track);
    var stepDur = 30 / spec.bpm;
    if (BGM.next < ac.currentTime - 0.4) BGM.next = ac.currentTime + 0.05;  /* 따라잡기 폭주 방지 */
    while (BGM.next < ac.currentTime + 0.16) {
      bgmStep(spec, BGM.step, BGM.next);
      BGM.step++;
      BGM.next += stepDur;
    }
  }

  function bgmStart(track) {
    if (!enabled || BGM.hidden) return;
    var c = ensure(); if (!c) return;
    var was = !!BGM.timer;
    if (was && BGM.track === track) { bgmGainTo(bgmSpec(track).level, 0.5); return; }
    BGM.track = track;
    BGM.step = 0;
    BGM.next = c.currentTime + (was ? 0.12 : 0.08);
    bgmGainTo(bgmSpec(track).level, was ? 0.3 : 0.7);
    if (!BGM.timer) BGM.timer = setInterval(bgmTick, 30);
  }

  function bgmStop(sec) {
    if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
    bgmGainTo(0.0001, sec === undefined ? 0.28 : sec);
  }

  /* 장면 전환 — 'title' | 'main' | 'boss' | 'result' | 'pause' | 'resume' | 'off' */
  function bgmScene(scene) {
    if (scene === 'off') { BGM.want = 'off'; BGM.hold = false; bgmStop(0.3); return; }
    if (scene === 'pause') { BGM.hold = true; bgmStop(0.16); return; }
    if (scene === 'resume') {
      BGM.hold = false;
      if (!BGM.want || BGM.want === 'off' || BGM.want === 'pause') BGM.want = 'main';
      bgmStart(BGM.want);
      return;
    }
    if (scene === 'play') scene = 'main';
    BGM.want = scene;
    BGM.hold = false;
    if (!enabled) return;
    bgmStart(scene);
  }

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 */
  try {
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        ensure();
        if (BGM.want !== 'off' && !BGM.hold && !BGM.timer) bgmStart(BGM.want);
      }, { passive: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { BGM.hidden = true; bgmStop(0.12); }
      else {
        BGM.hidden = false;
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
      }
    });
  } catch (e) {}

  var SFX = {
    unlock: function () {
      ensure();
      if (BGM.want !== 'off' && !BGM.hold && !BGM.timer) bgmStart(BGM.want);
    },
    bgm: bgmScene,
    bgmState: function () {
      return { want: BGM.want, track: BGM.track, running: !!BGM.timer, level: bgmGain ? bgmGain.gain.value : 0, ctx: ac ? ac.state : 'none', voices: voices };
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) bgmStop(0.12);
      else if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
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
        case 'countdown':
          /* 타임어택 막판 카운트 — 남은 초가 줄수록 높고 또렷하게 */
          var cd = Math.max(1, Math.min(5, opt.n || 5));
          tone({ type: 'square', freq: 1120 + (5 - cd) * 130, dur: 0.055, gain: 0.028 });
          noise({ dur: 0.03, gain: 0.018, freq: 5200, q: 2.2, pow: 2.6 });
          break;
      }
    }
  };

  global.SFX = SFX;
})(window);
