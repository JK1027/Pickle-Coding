/* ==========================================================================
   arcade/unit3-expr/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   벨트 · 재료 집기 · 스냅 합체 · 서빙 · 역연산 탄환 · 저울 · 보스
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true;
  var voices = 0, MAX_VOICES = 34;
  var STORE = 'arcade.3.expr-workshop.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended') { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); }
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
      master.gain.value = 0.42;
      master.connect(out);
      /* BGM 버스 — SFX와 분리해 음량을 따로 낮춘다 */
      bgmGain = ac.createGain();
      bgmGain.gain.value = 0.0001;
      try {
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3400;
        lp.Q.value = 0.3;
        bgmGain.connect(lp);
        lp.connect(out);
      } catch (e3) { bgmGain.connect(out); }
    } catch (e) { return null; }
    return ac;
  }

  function tone(o) {
    if (!enabled || !o || !isFinite(o.freq) || o.freq <= 0) return;
    if (voices >= MAX_VOICES) return;
    var c = ensure(); if (!c) return;
    var t0 = (o.at !== undefined && isFinite(o.at)) ? o.at : c.currentTime + (isFinite(o.delay) ? o.delay : 0);
    var dur = (isFinite(o.dur) && o.dur > 0) ? o.dur : 0.12;
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (isFinite(o.slide) && o.slide > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t0 + dur);
    var peak = (o.gain === undefined || !isFinite(o.gain) || o.gain <= 0) ? 0.07 : o.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + ((isFinite(o.attack) && o.attack > 0) ? o.attack : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.dst || master);
    voices++;
    osc.onended = function () {
      voices = Math.max(0, voices - 1);
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  /* 노이즈 버퍼는 길이·감쇠가 같으면 재사용한다 — BGM 햇이 8분음표마다 버퍼를 새로 만들던 것 방지 */
  var noiseCache = {}, noiseCacheN = 0;
  function noise(o) {
    if (!enabled || !o) return;
    var c = ensure(); if (!c) return;
    var t0 = (o.at !== undefined && isFinite(o.at)) ? o.at : c.currentTime + (isFinite(o.delay) ? o.delay : 0);
    var dur = (isFinite(o.dur) && o.dur > 0) ? o.dur : 0.18;
    var pow = (isFinite(o.pow) && o.pow > 0) ? o.pow : 2.4;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var key = len + '|' + pow;
    var buf = noiseCache[key];
    if (!buf) {
      buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, pow);
      if (noiseCacheN > 24) { noiseCache = {}; noiseCacheN = 0; }
      noiseCache[key] = buf; noiseCacheN++;
    }
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = (isFinite(o.freq) && o.freq > 0) ? o.freq : 1400;
    f.Q.value = (isFinite(o.q) && o.q > 0) ? o.q : 0.9;
    var g = c.createGain();
    g.gain.value = (o.gain === undefined || !isFinite(o.gain) || o.gain < 0) ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(o.dst || master);
    src.onended = function () { try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {} };
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ==========================================================================
     BGM — Web Audio로 직접 만드는 가벼운 아케이드 루프 (외부 음원 없음)
     · 4/4 한 마디 = 8분음표 8스텝, 4마디 진행을 25ms 룩어헤드로 미리 예약
     · SFX보다 확실히 낮은 음량이라 교실에서도 말소리·효과음을 가리지 않는다
     · 장면(title · main · boss · result)에 따라 템포·조성·음색이 바뀐다
     ========================================================================== */
  var MUSIC = {
    tempo: 104,
    root: 60,                    /* C4 — 모든 음의 기준 MIDI */
    lead: 'triangle',
    pad: 'sine',
    level: 0.20,                 /* main 장면 BGM 버스 음량 — SFX보다 확실히 낮게 */
    arp: [0, 1, 2, 3, 2, 1, 2, 3],
    prog: [                      /* 4마디 진행 (root 기준 반음) — C 장조 공방 */
      [0, 4, 7, 11],             /* Cmaj7 */
      [-3, 0, 4, 7],             /* Am7  */
      [-7, -3, 0, 4],            /* Fmaj7 */
      [-5, -1, 2, 5]             /* G7   */
    ],
    boss: [
      [0, 3, 7, 10],             /* Cm7   */
      [-4, 0, 3, 7],             /* Ab   */
      [-5, -1, 2, 5],            /* G7   */
      [0, 3, 7, 10]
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
          [392, 523.25, 659.25].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'belt':
          noise({ dur: 0.06, gain: 0.012, freq: 620 + Math.random() * 160, q: 0.6, pow: 2.8 });
          break;
        case 'grab':
          /* 재료 집기 — 짧은 유리 종소리 */
          tone({ type: 'sine', freq: 1180 + (opt.n || 0) * 60, slide: 1720, dur: 0.09, gain: 0.045 });
          break;
        case 'snap':
          /* 스냅 합체 — 톡 붙는 두 음 */
          tone({ type: 'triangle', freq: 620, slide: 980, dur: 0.07, gain: 0.06 });
          tone({ type: 'sine', freq: 1320, dur: 0.12, gain: 0.04, delay: 0.05 });
          noise({ dur: 0.05, gain: 0.03, freq: 2600, q: 1.6 });
          break;
        case 'merge':
          /* 큰 합체 — 상승 아르페지오 */
          [660, 880, 1170].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.16, gain: 0.05, delay: i * 0.05 });
          });
          break;
        case 'serve':
          /* 서빙 — 접시 종 + 반짝 */
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.05, delay: i * 0.06 });
          });
          tone({ type: 'sine', freq: 2093, dur: 0.3, gain: 0.02, delay: 0.24 });
          break;
        case 'oven':
          noise({ dur: 0.3, gain: 0.07, freq: 900, q: 0.5, pow: 1.5 });
          break;
        case 'bullet':
          /* 역연산 탄환 */
          tone({ type: 'square', freq: 1500, slide: 820, dur: 0.05, gain: 0.016 });
          break;
        case 'pan':
          /* 접시가 출렁 — 금속 + 낮은 울림 */
          noise({ dur: 0.14, gain: 0.06, freq: 1500, q: 2.2 });
          tone({ type: 'triangle', freq: 380, slide: 300, dur: 0.2, gain: 0.04 });
          break;
        case 'balance':
          tone({ type: 'sine', freq: 523, dur: 0.14, gain: 0.05 });
          tone({ type: 'sine', freq: 784, dur: 0.16, gain: 0.04, delay: 0.06 });
          break;
        case 'correct':
          tone({ type: 'triangle', freq: 784, dur: 0.12, gain: 0.05 });
          tone({ type: 'sine', freq: 1046.5, dur: 0.18, gain: 0.045, delay: 0.07 });
          break;
        case 'wrong':
          /* 삐끗 — 낮게 가라앉는 두 음 */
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
        case 'combo':
          /* 연속 성공 — 콤보가 쌓일수록 음이 올라간다 (공방 마림바) */
          var cn = Math.max(0, Math.min(9, isFinite(opt.n) ? opt.n : 0));
          tone({ type: 'triangle', freq: 660 * Math.pow(2, cn / 12), dur: 0.09, gain: 0.045 });
          tone({ type: 'sine', freq: 990 * Math.pow(2, cn / 12), dur: 0.13, gain: 0.026, delay: 0.03 });
        case 'countdown':
          /* 타임어택 막판 카운트 — 남은 초가 줄수록 높고 또렷하게 */
          var cd = Math.max(1, Math.min(5, isFinite(opt.n) ? opt.n : 5));
          tone({ type: 'square', freq: 1120 + (5 - cd) * 130, dur: 0.055, gain: 0.028 });
          noise({ dur: 0.03, gain: 0.018, freq: 5200, q: 2.2, pow: 2.6 });
          break;
        default:
          break;
      }
    }
  };

  global.SFX3 = SFX;
})(window);
