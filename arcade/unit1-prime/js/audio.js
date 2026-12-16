/* ==========================================================================
   arcade/unit1-prime/js/audio.js — Web Audio 합성 효과음 + 배경음악 (외부 음원 없음)
   칼날 스와이프 · 수정 절단 · 완성 · 피버 · 보스 방패를 오실레이터와 노이즈로 만든다.
   배경음악은 같은 오실레이터로 만드는 수정 동굴 아케이드 루프(장면별 템포·조성 변화).
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true;
  /* [D2] 노이즈(파편·휘익)도 보이스로 세므로 상한을 올린다 — 빠른 연쇄 베기에서
     상한에 닿아 정작 완성음·오답음이 떨어지는 일이 없게. 실제 출력은 리미터가 지킨다. */
  var voices = 0, MAX_VOICES = 64;
  var STORE = 'arcade.1.prime-merge.sound';

  try {
    var saved = localStorage.getItem(STORE);
    if (saved === '0') enabled = false;
  } catch (e) { /* 저장소를 못 쓰는 환경 */ }

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended' && ac.resume) {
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
    osc.frequency.setValueAtTime(Math.max(30, o.freq || 440), t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t0 + dur);
    var peak = Math.max(0.0002, o.gain === undefined ? 0.07 : o.gain);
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

  /* [D5] 노이즈 버퍼 캐시 — 같은 길이·감쇠면 샘플을 매번 다시 채우지 않는다 */
  var noiseBufs = {}, noiseBufN = 0;
  function noiseBuf(c, dur, pow) {
    var key = dur.toFixed(2) + '|' + pow + '|' + c.sampleRate;
    var buf = noiseBufs[key];
    if (buf) return buf;
    if (noiseBufN > 24) { noiseBufs = {}; noiseBufN = 0; }
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, pow);
    noiseBufs[key] = buf; noiseBufN++;
    return buf;
  }

  function noise(o) {
    if (!enabled) return;
    if (voices >= MAX_VOICES) return;
    var c = ensure(); if (!c) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.18;
    var buf = noiseBuf(c, dur, o.pow || 2.4);
    var src = c.createBufferSource(); src.buffer = buf;
    var filter = c.createBiquadFilter();
    filter.type = o.filter || 'bandpass';
    filter.frequency.setValueAtTime(Math.max(40, o.freq || 1400), t0);
    if (o.slide) {
      try { filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.slide), t0 + dur); } catch (e) {}
    }
    filter.Q.value = o.q || 0.9;
    var g = c.createGain();
    g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    var dest = o.dst || master;
    if (o.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      p.connect(dest);
      dest = p;
    }
    src.connect(filter); filter.connect(g); g.connect(dest);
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

  /* [D5] 장면 스펙은 상수 공유 — 30ms 틱마다 객체를 새로 만들지 않는다 */
  var BGM_SPECS = {
    boss: { bpm: Math.round(MUSIC.tempo * 1.12), prog: MUSIC.boss, level: 0.18, kick: 1, hat: 1, bass8: 1, pad: 0.8, drone: 1, sparse: 0 },
    title: { bpm: Math.round(MUSIC.tempo * 0.86), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 1 },
    result: { bpm: Math.round(MUSIC.tempo * 0.95), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 0 },
    main: { bpm: MUSIC.tempo, prog: MUSIC.prog, level: MUSIC.level, kick: 1, hat: 1, bass8: 0, pad: 1, drone: 0, sparse: 0 }
  };
  function bgmSpec(track) { return BGM_SPECS[track] || BGM_SPECS.main; }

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

  /* [D2] 콤보 음정 — 선형 Hz 상승(고콤보에서 날카로워짐) 대신 장5음계를 타고 오른다.
     콤보가 쌓일수록 '음악적으로' 높아지고, 18콤보에서 상한에 닿아 귀를 찌르지 않는다. */
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function comboSemi(n) {
    var i = Math.max(0, Math.min(9, Math.floor((n || 0) / 2)));   /* 최대 장7도 위까지만 — 그 이상은 날카롭다 */
    return PENTA[i];
  }
  function semiFreq(base, semi) { return base * Math.pow(2, semi / 12); }
  function clamp01(v, dflt) {
    v = (v === undefined || v === null || !isFinite(v)) ? dflt : v;
    return Math.max(0, Math.min(1, v));
  }
  function panOf(opt) {
    return (opt && isFinite(opt.x)) ? Math.max(-0.75, Math.min(0.75, opt.x)) : undefined;
  }
  /* 같은 소리가 한 프레임에 겹쳐 쌓이는 것 방지 (스와이프 휘익 등) */
  var lastPlayAt = {};
  function throttled(name, ms) {
    var now = (global.performance && performance.now) ? performance.now() : Date.now();
    if (lastPlayAt[name] && now - lastPlayAt[name] < ms) return true;
    lastPlayAt[name] = now;
    return false;
  }
  /* [D2] 완성·오답 순간 BGM을 잠깐 낮춰 효과음이 또렷이 들리게 한다(교실 소음 대비).
     장면이 바뀌어 BGM이 멈춘 뒤에는 복원하지 않는다. */
  var duckTimer = null;
  function duckBgm(sec) {
    if (!ac || !BGM.timer || !bgmGain) return;
    var track = BGM.track, level = bgmSpec(track).level;
    bgmGainTo(level * 0.35, 0.06);
    clearTimeout(duckTimer);
    duckTimer = setTimeout(function () {
      if (BGM.timer && BGM.track === track && !BGM.hold) bgmGainTo(level, 0.35);
    }, (sec || 0.45) * 1000);
  }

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
        case 'slash': {
          /* [D2] 칼날이 공기를 가르는 소리 — 스와이프 속도(v 0~1)가 밝기·크기·길이를,
             벤 위치(x -1~1)가 좌우 팬을 정한다. 느린 톡은 작고 둔하게, 빠른 베기는 날카롭게. */
          if (throttled('slash', 85)) break;
          var v = clamp01(opt.v, 0.45), pan = panOf(opt);
          var base = 1500 + (opt.p || 2) * 70;
          noise({ dur: 0.16 - v * 0.07, gain: 0.016 + v * 0.05, freq: base, slide: base + 900 + v * 2600,
                  q: 1.1 + v * 0.7, pow: 2.2, pan: pan });
          tone({ type: 'sine', freq: 900 + v * 700 + (opt.p || 2) * 40, slide: 1900 + v * 1900,
                 dur: 0.06 + v * 0.05, gain: 0.006 + v * 0.016, pan: pan });
          break;
        }
        case 'cut': {
          /* [D2] 수정이 쩍 갈라지는 소리 — 유리 절단 + 파편 + 콤보 음정 차임.
             연달아 베면 차임이 5음계를 타고 올라 '쌓이고 있다'는 신호가 되고,
             마지막 베기(finish)는 한 옥타브 위 반짝임으로 완성음과 이어진다. */
          var cpan = panOf(opt);
          tone({ type: 'triangle', freq: 1500 + (opt.p || 2) * 90, slide: 620, dur: 0.11, gain: 0.05, pan: cpan });
          noise({ dur: 0.1, gain: 0.075, freq: 3600, slide: 1900, q: 1.4, pow: 2.4, pan: cpan });
          noise({ dur: 0.2, gain: 0.045, freq: 1800, q: 0.7, pow: 1.6, delay: 0.02, pan: cpan });
          var chime = semiFreq(1046.5, comboSemi(opt.n));
          tone({ type: 'sine', freq: chime, dur: 0.13, gain: 0.026, delay: 0.015, pan: cpan });
          if (opt.finish) tone({ type: 'sine', freq: Math.min(5232, chime * 2), dur: 0.18, gain: 0.02, delay: 0.05, pan: cpan });
          break;
        }
        case 'multi': {
          /* [D2] 한 번에 여러 개 — 개수(n)만큼 음이 더 쌓이고 시작 음정도 높아진다 */
          var mn = Math.max(2, Math.min(6, opt.n || 2));
          for (var mi = 0; mi < mn; mi++) {
            tone({ type: 'triangle', freq: semiFreq(880, PENTA[Math.min(PENTA.length - 1, mi + mn - 2)]),
                   dur: 0.11, gain: 0.03, delay: mi * 0.035 });
          }
          break;
        }
        case 'complete': {
          /* [D2] 수정 완성 — 소인수 사슬이 끝나는 화음. 콤보가 높을수록 조성 자체가
             조금씩 올라가고(최대 장3도), 소인수가 많은 수(factors≥4)는 음이 하나 더 붙는다.
             마지막 베기 직후 울리도록 engine이 배너와 같은 순간에 호출한다. */
          duckBgm(0.5);
          var lift = Math.min(4, Math.floor((opt.n || 0) / 4));
          var root = semiFreq(659.25, lift);
          [0, 4, 7, 12].forEach(function (s, i) {
            tone({ type: 'triangle', freq: semiFreq(root, s), dur: 0.24, gain: 0.045, delay: i * 0.045 });
          });
          if ((opt.factors || 0) >= 4) {
            tone({ type: 'sine', freq: semiFreq(root, 16), dur: 0.3, gain: 0.032, delay: 0.19 });
          }
          tone({ type: 'sine', freq: root / 2, dur: 0.22, gain: 0.035 });
          noise({ dur: 0.35, gain: 0.05, freq: 5200, slide: 7600, q: 1.2, pow: 2.2, delay: 0.03 });
          break;
        }
        case 'primePass':
          /* 소수 수정을 건드리지 않고 통과시킴 — 맑은 종 */
          [1318.5, 1760].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.16, gain: 0.03, delay: i * 0.06 });
          });
          break;
        case 'wrong': {
          /* [D2] 오답 전용음 — 정답 차임(상승)과 반대 방향인 하강 단2도 + 둔탁한 금속 튕김.
             벌주는 듯한 날카로운 버저 대신 '튕겼다'는 질감만 또렷하게: 소수·1을 벤 경우(hard)는
             더 단단하게, 나누어떨어지지 않는 칼날은 낮고 짧게. */
          duckBgm(0.4);
          var wpan = panOf(opt), hard = !!opt.hard;
          tone({ type: 'triangle', freq: hard ? 587.33 : 523.25, slide: hard ? 466.16 : 415.3,
                 dur: 0.17, gain: 0.042, pan: wpan });
          tone({ type: 'square', freq: hard ? 1568 : 1244, slide: hard ? 1046 : 830,
                 dur: 0.09, gain: 0.016, pan: wpan });
          noise({ dur: 0.09, gain: 0.04, freq: hard ? 2800 : 1900, slide: 900, q: 1.6, pow: 2.4, pan: wpan });
          break;
        }
        case 'blade': {
          /* [D2] 칼날 교체 — 소수마다 음정이 달라 눈을 떼지 않고도 어떤 칼날인지 들린다 */
          var bp = { 2: 0, 3: 4, 5: 7, 7: 11, 11: 14 }[opt.p || 2] || 0;
          tone({ type: 'triangle', freq: semiFreq(659.25, bp), dur: 0.07, gain: 0.032 });
          tone({ type: 'sine', freq: semiFreq(1318.5, bp), dur: 0.09, gain: 0.016, delay: 0.02 });
          break;
        }
        case 'locked':
          /* 잠긴 칼날 — 낮고 짧은 둔탁한 틱 (오답음과 헷갈리지 않게) */
          tone({ type: 'triangle', freq: 233.08, slide: 196, dur: 0.08, gain: 0.03 });
          noise({ dur: 0.04, gain: 0.018, freq: 700, q: 1, pow: 2.6 });
          break;
        case 'warn':
          tone({ type: 'square', freq: 520, slide: 380, dur: 0.16, gain: 0.03 });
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
        case 'leak':
          /* 블록이 방어선에 닿음 — 둔탁한 쿵 + 경고 */
          tone({ type: 'sine', freq: 110, slide: 42, dur: 0.4, gain: 0.15 });
          noise({ dur: 0.2, gain: 0.12, freq: 320, q: 0.6, pow: 1.5 });
          tone({ type: 'square', freq: 300, dur: 0.09, gain: 0.03, delay: 0.16 });
          tone({ type: 'square', freq: 240, dur: 0.09, gain: 0.03, delay: 0.3 });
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
        case 'combo': {
          /* [D2] 콤보 마일스톤 — 실제 콤보 수(n)를 5음계 음정으로 바꿔 두 음이 뛰어오른다 */
          var cs = comboSemi(opt.n);
          tone({ type: 'triangle', freq: semiFreq(784, cs), dur: 0.09, gain: 0.038 });
          tone({ type: 'triangle', freq: semiFreq(784, Math.min(24, cs + 7)), dur: 0.14, gain: 0.038, delay: 0.055 });
          break;
        }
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
