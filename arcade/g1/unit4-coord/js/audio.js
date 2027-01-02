/* ==========================================================================
   arcade/unit4-coord/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   레이더 핑 · 조준 고정 · 레이저 발사 · 격추 · 오답 · 피버 · 보스 · 클리어
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true;
  var voices = 0, MAX_VOICES = 34;
  var STORE = 'arcade.4.coord-radar.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var armed = false;
  var MASTER = 0.40;
  function ensure() {
    if (acFailed || !armed) return null;
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    /* 브라우저가 오디오 장치를 회수·종료하면 ac.state === 'closed'가 된다 — 닫힌 컨텍스트를
       계속 돌려주면 이후 모든 소리가 조용해지므로 버리고 새로 만든다 */
    if (ac && ac.state === 'closed') {
      ac = null; master = null; limiter = null; bgmGain = null;
      voices = 0; _noiseBufs = {}; _noiseN = 0;
    }
    if (ac) {
      /* iOS의 'interrupted'(전화·시리 뒤)도 suspended처럼 깨운다 */
      if (!BGM.hidden && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
        try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
      }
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
      master.gain.value = enabled ? MASTER : 0.0001;
      master.connect(out);
      /* BGM 버스 — SFX와 분리해 음량을 따로 낮춘다 */
      bgmGain = ac.createGain();
      bgmGain.gain.value = 0.0001;
      try {
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3000;
        lp.Q.value = 0.3;
        bgmGain.connect(lp);
        lp.connect(out);
      } catch (e3) { bgmGain.connect(out); }
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 모든 tone이 connect(null)에서 던졌다.
         실패로 기록해 재시도 폭주도 막는다 */
      ac = null; master = null; bgmGain = null; limiter = null; acFailed = true;
      return null;
    }
    return ac;
  }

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
    osc.connect(g); g.connect(o.dst || master);
    voices++;
    osc.onended = function () { voices = Math.max(0, voices - 1); };
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  /* 잡음 버퍼 캐시 — 같은 길이·감쇠 모양의 잡음을 매번 새로 만들지 않는다(최근 16개) */
  var _noiseBufs = {}, _noiseN = 0;
  function noise(o) {
    if (!enabled) return;
    if (voices >= MAX_VOICES) return; /* tone()과 같은 보이스 상한 — 겹칠 때 찢어짐·폭주 방지 */
    var c = ensure(); if (!c) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.18;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var nk = c.sampleRate + ':' + len + ':' + (o.pow || 2.4);
    var buf = _noiseBufs[nk];
    if (!buf) {
      buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, o.pow || 2.4);
      if (_noiseN >= 16) { _noiseBufs = {}; _noiseN = 0; }
      _noiseBufs[nk] = buf; _noiseN++;
    }
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = o.freq || 1400;
    f.Q.value = o.q || 0.9;
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(o.dst || master);
    voices++;
    src.onended = function () { voices = Math.max(0, voices - 1); };
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ==========================================================================
     BGM — Web Audio로 직접 만드는 가벼운 아케이드 루프 (외부 음원 없음)
     · 4/4 한 마디 = 8분음표 8스텝, 4마디 진행을 25ms 룩어헤드로 미리 예약
     · SFX보다 확실히 낮은 음량이라 교실에서도 말소리·효과음을 가리지 않는다
     · 장면(title · main · boss · result)에 따라 템포·조성·음색이 바뀐다
     ========================================================================== */
  var MUSIC = {
    tempo: 112,
    root: 53,                    /* F3 — 모든 음의 기준 MIDI */
    lead: 'sine',
    pad: 'triangle',
    level: 0.20,                 /* main 장면 BGM 버스 음량 — SFX보다 확실히 낮게 */
    arp: [0, 2, 3, 1, 2, 3, 1, 2],
    prog: [                      /* 4마디 진행 (root 기준 반음) — F 장조 관제소 */
      [0, 4, 7, 11],             /* Fmaj7 */
      [-3, 0, 4, 7],             /* Dm7  */
      [-7, -3, 0, 4],            /* Bbmaj7 */
      [-5, -1, 2, 5]             /* C7   */
    ],
    boss: [
      [0, 3, 7, 10],             /* Fm7 */
      [-8, -4, -1, 3],           /* Db  */
      [-5, -1, 2, 5],            /* C7  */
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
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      document.addEventListener(evt, function () {
        armed = true;
        ensure();
        if (BGM.want !== 'off' && !BGM.hold && !BGM.timer) bgmStart(BGM.want);
      }, { passive: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        /* 숨김 — BGM 정지·마스터 램프다운 뒤 AudioContext를 잠시 멈춘다 */
        BGM.hidden = true; bgmStop(0.12);
        masterGainTo(0.0001, 0.03);
        if (ac && ac.state === 'running' && ac.suspend) {
          try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {}
        }
      } else {
        /* 복귀 — 램프업 + (interrupted 포함) resume 뒤 BGM 재개 */
        BGM.hidden = false;
        if (ac && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
          try { var pr2 = ac.resume(); if (pr2 && pr2.catch) pr2.catch(function () {}); } catch (e) {}
        }
        if (enabled) masterGainTo(MASTER, 0.08);
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
      }
    });
  } catch (e) {}

  var SFX = {
    unlock: function () {
      armed = true;
      ensure();
      if (BGM.want !== 'off' && !BGM.hold && !BGM.timer) bgmStart(BGM.want);
    },
    bgm: bgmScene,
    bgmState: function () {
      return { want: BGM.want, track: BGM.track, running: !!BGM.timer, level: bgmGain ? bgmGain.gain.value : 0, master: master ? master.gain.value : 0, ctx: ac ? ac.state : 'none', voices: voices, armed: armed, hidden: BGM.hidden };
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmStop(0.05); }
      else {
        if (!BGM.hidden) masterGainTo(MASTER, 0.05);
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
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
      if (!enabled || BGM.hidden) return;
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 720, dur: 0.045, gain: 0.035, delay: opt.delay || 0 });
          break;
        case 'start':
          [392, 523.25, 659.25, 880].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.05, delay: i * 0.09 });
          });
          break;
        case 'ping':
          /* 레이더 핑 — 목표 등장 */
          tone({ type: 'sine', freq: 1320, slide: 1760, dur: 0.10, gain: 0.05 });
          tone({ type: 'sine', freq: 660, dur: 0.16, gain: 0.03, delay: 0.05 });
          break;
        case 'move':
          tone({ type: 'triangle', freq: 900, dur: 0.03, gain: 0.014 });
          break;
        case 'lock':
          /* 조준 고정 — 짧은 두 음 */
          tone({ type: 'square', freq: 1320, dur: 0.04, gain: 0.02 });
          tone({ type: 'square', freq: 1760, dur: 0.05, gain: 0.018, delay: 0.045 });
          break;
        case 'fire':
          /* 레이저 발사 */
          tone({ type: 'sawtooth', freq: 1500, slide: 420, dur: 0.13, gain: 0.045 });
          noise({ dur: 0.07, gain: 0.032, freq: 2600, q: 1.8 });
          break;
        case 'hit':
          /* 격추 */
          noise({ dur: 0.30, gain: 0.16, freq: 700, q: 0.5, pow: 1.5 });
          tone({ type: 'square', freq: 260, slide: 90, dur: 0.26, gain: 0.06 });
          tone({ type: 'triangle', freq: 880, dur: 0.12, gain: 0.04, delay: 0.02 });
          break;
        case 'wrong':
          tone({ type: 'sawtooth', freq: 320, slide: 150, dur: 0.20, gain: 0.05 });
          tone({ type: 'sine', freq: 150, slide: 84, dur: 0.30, gain: 0.07, delay: 0.03 });
          noise({ dur: 0.18, gain: 0.045, freq: 380, q: 0.6, pow: 1.6 });
          break;
        case 'timeout':
          tone({ type: 'square', freq: 420, slide: 200, dur: 0.22, gain: 0.045 });
          noise({ dur: 0.22, gain: 0.05, freq: 500, q: 0.7 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.10, gain: 0.028, delay: i * 0.055 });
          });
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 96, slide: 58, dur: 0.85, gain: 0.085 });
          noise({ dur: 0.75, gain: 0.09, freq: 280, q: 0.5, pow: 1.2 });
          break;
        case 'bossHit':
          noise({ dur: 0.20, gain: 0.12, freq: 1700, q: 1.3 });
          tone({ type: 'square', freq: 300, slide: 130, dur: 0.22, gain: 0.05 });
          break;
        case 'bossDown':
          noise({ dur: 0.85, gain: 0.18, freq: 460, q: 0.4, pow: 1.1 });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.10 });
          });
          break;
        case 'hurt':
          noise({ dur: 0.22, gain: 0.09, freq: 620, q: 0.6 });
          tone({ type: 'sawtooth', freq: 250, slide: 80, dur: 0.26, gain: 0.05 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.05, delay: i * 0.095 });
          });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1250, dur: 0.028, gain: 0.018 });
          break;
        case 'combo':
          /* 연속 격추 — 콤보가 쌓일수록 레이더 핑이 올라간다 */
          var cn4 = Math.max(0, Math.min(9, opt.n || 0));
          tone({ type: 'sine', freq: 880 * Math.pow(2, cn4 / 12), slide: 1320 * Math.pow(2, cn4 / 12), dur: 0.10, gain: 0.042 });
          tone({ type: 'square', freq: 440 * Math.pow(2, cn4 / 12), dur: 0.05, gain: 0.012, delay: 0.05 });
          break;   /* 예전에는 break가 빠져 아래 'urgent'의 두 고음(1560·1180Hz)까지 함께 울렸다 */
        case 'urgent':
          tone({ type: 'square', freq: 1560, dur: 0.05, gain: 0.03 });
          tone({ type: 'square', freq: 1180, dur: 0.05, gain: 0.026, delay: 0.07 });
          break;
        case 'countdown':
          /* 타임어택 막판 카운트 — 남은 초가 줄수록 높고 또렷하게 */
          var cd = Math.max(1, Math.min(5, opt.n || 5));
          tone({ type: 'square', freq: 1120 + (5 - cd) * 130, dur: 0.055, gain: 0.028 });
          noise({ dur: 0.03, gain: 0.018, freq: 5200, q: 2.2, pow: 2.6 });
          break;
        default:
          break;
      }
    }
  };

  global.SFX4 = SFX;
})(window);
