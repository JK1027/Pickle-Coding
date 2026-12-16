/* ==========================================================================
   arcade/unit3-expr/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   벨트 · 재료 집기 · 스냅 합체 · 서빙 · 역연산 탄환 · 저울 · 보스
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true;
  var voices = 0, MAX_VOICES = 34;
  /* play() 한 번 동안만 적용되는 SFX 전용 배율·지연 — 반복 감쇠와
     겹치는 큰 소리의 순서 배치(피버→서빙→업그레이드)에 쓴다.
     BGM 음(dst 지정)에는 적용하지 않는다. */
  var sfxScale = 1, sfxDelay = 0;
  var STORE = 'arcade.3.expr-workshop.sound';

  try { if (localStorage.getItem(STORE) === '0') enabled = false; } catch (e) {}

  function ensure() {
    if (ac && ac.state === 'closed') {
      /* 닫힌 컨텍스트는 되살릴 수 없다 — 붙잡고 있으면 BGM 인터벌만 영원히 돈다 */
      ac = null; master = null; limiter = null; bgmGain = null; voices = 0;
      if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
    }
    if (ac) {
      if (ac.state === 'suspended' || ac.state === 'interrupted') {
        try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {}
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
    if (!o.dst) t0 += sfxDelay;
    var dur = (isFinite(o.dur) && o.dur > 0) ? o.dur : 0.12;
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (isFinite(o.slide) && o.slide > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t0 + dur);
    var peak = (o.gain === undefined || !isFinite(o.gain) || o.gain <= 0) ? 0.07 : o.gain;
    if (!o.dst) peak *= sfxScale;
    try {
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
    } catch (e) {
      voices = Math.max(0, voices - 1);
      try { osc.disconnect(); g.disconnect(); } catch (e2) {}
    }
  }

  /* 노이즈 버퍼는 길이·감쇠가 같으면 재사용한다 — BGM 햇이 8분음표마다 버퍼를 새로 만들던 것 방지 */
  var noiseCache = {}, noiseCacheN = 0;
  function noise(o) {
    if (!enabled || !o) return;
    if (voices >= MAX_VOICES) return; /* 톤과 같은 상한 — 노이즈만 무제한 겹치지 않게 */
    var c = ensure(); if (!c) return;
    var t0 = (o.at !== undefined && isFinite(o.at)) ? o.at : c.currentTime + (isFinite(o.delay) ? o.delay : 0);
    if (!o.dst) t0 += sfxDelay;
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
    try {
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = (isFinite(o.freq) && o.freq > 0) ? o.freq : 1400;
    f.Q.value = (isFinite(o.q) && o.q > 0) ? o.q : 0.9;
    var g = c.createGain();
    g.gain.value = (o.gain === undefined || !isFinite(o.gain) || o.gain < 0) ? 0.16 : o.gain;
    if (!o.dst) g.gain.value *= sfxScale;
    src.connect(f); f.connect(g); g.connect(o.dst || master);
    voices++;
    src.onended = function () {
      voices = Math.max(0, voices - 1);
      try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
    };
    src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) { voices = Math.max(0, voices - 1); }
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
    try {
      var spec = bgmSpec(BGM.track);
      var stepDur = 30 / spec.bpm;
      if (!isFinite(BGM.next) || BGM.next < ac.currentTime - 0.4) BGM.next = ac.currentTime + 0.05;  /* 따라잡기 폭주 방지 */
      while (BGM.next < ac.currentTime + 0.16) {
        bgmStep(spec, BGM.step, BGM.next);
        BGM.step++;
        BGM.next += stepDur;
      }
    } catch (e) {
      /* 한 스텝이 던지면 같은 스텝을 30ms마다 재시도하며 음이 쌓인다 — 시계를 앞으로 민다 */
      try { BGM.next = ac.currentTime + 0.05; } catch (e2) {}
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
    try { bgmSceneInner(scene); } catch (e) { /* 오디오 전환 실패가 화면 전환을 막지 않게 */ }
  }
  function bgmSceneInner(scene) {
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

  /* ==========================================================================
     SFX 겹침·반복 관리
     · 쿨다운: 같은 소리가 프레임 단위로 몰려도 한 번만 (벨트 통과·틱 등)
     · 반복 감쇠: 작은 소리가 1.1초 안에 이어지면 점점 작아져 귀 피로를 줄인다
     · 순서 배치: 한 프레임에 몰리는 큰 소리(피버+콤보+서빙+업그레이드,
       오답+하트+오답 카드)를 시간축에 늘어놓아 각각 구분되게 들리게 한다
     · BGM 덕킹: 큰 피드백 순간만 BGM을 잠깐 낮춰 효과음이 묻히지 않게 한다
     ========================================================================== */
  var lastAt = {}, repAt = {}, grabStep = 0, duckTimer = 0;
  var COOL = {
    click: 50, grab: 75, pass: 160, tick: 380, bullet: 85, snap: 90, pan: 120,
    balance: 200, combo: 120, correct: 150, serve: 250, wrong: 300, hurt: 280,
    miss: 500, timeout: 500, wrongCard: 500, fever: 900, feverEnd: 900,
    upgrade: 900, clear: 700, countdown: 320, bossHit: 160, bossDown: 900, start: 400
  };
  var SMALL = { click: 1, grab: 1, pass: 1, tick: 1, bullet: 1, snap: 1, pan: 1, combo: 1 };

  function nowMs() {
    return (global.performance && performance.now) ? performance.now() : Date.now();
  }
  function ago(name, now) { return lastAt[name] === undefined ? 1e9 : now - lastAt[name]; }

  function duckBgm(ratio, holdMs) {
    if (!bgmGain || !ac || !BGM.timer || BGM.hold) return;
    bgmGainTo(bgmSpec(BGM.track).level * ratio, 0.06);
    clearTimeout(duckTimer);
    duckTimer = setTimeout(function () {
      if (BGM.timer && !BGM.hold) bgmGainTo(bgmSpec(BGM.track).level, 0.38);
    }, holdMs);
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
      try { SFX._play(name, opt); } catch (e) { /* 효과음 실패가 카운트다운·서빙을 멈추지 않게 */ }
    },
    _play: function (name, opt) {
      if (!enabled) return;
      opt = opt || {};
      if (name === 'belt') name = 'pass'; /* 옛 이름 — 벨트 통과(잘 보냈어요) */
      var now = nowMs();
      if (COOL[name] && ago(name, now) < COOL[name]) return;
      /* 피버 팡파레가 콤보 상승음을 이미 품고 있어 같은 프레임 콤보는 생략 */
      if (name === 'combo' && ago('fever', now) < 180) return;
      /* 작은 소리는 보이스가 붐빌 때 큰 피드백에 자리를 양보한다 */
      if (SMALL[name] && voices > 24) return;

      /* 순서 배치 — 같은 프레임에 몰린 소리를 시간축에 늘어놓는다 */
      sfxDelay = 0;
      if (name === 'serve') {
        if (ago('fever', now) < 180) sfxDelay = 0.20;       /* 피버 먼저, 서빙 종은 뒤에 */
        else if (ago('combo', now) < 180) sfxDelay = 0.09;  /* 콤보 음 뒤에 서빙 종 */
      } else if (name === 'upgrade') {
        sfxDelay = ago('fever', now) < 400 ? 0.54 : (ago('serve', now) < 400 ? 0.34 : 0);
      } else if (name === 'wrongCard') {
        if (ago('wrong', now) < 600 || ago('timeout', now) < 600 || ago('hurt', now) < 600) sfxDelay = 0.24;
      } else if (name === 'hurt' && ago('wrong', now) < 200) {
        sfxDelay = 0.07; /* 오답 선율 먼저, 하트 쿵은 살짝 뒤에 */
      } else if (name === 'bossHit') {
        sfxDelay = ago('upgrade', now) < 500 ? 0.58 : (ago('serve', now) < 400 ? 0.14 : 0);
      } else if (name === 'bossDown' && ago('bossHit', now) < 600) {
        sfxDelay = ago('upgrade', now) < 500 ? 0.78 : 0.18;
      }

      /* 반복 감쇠 — 작은 소리가 몰리면 단계적으로 작아진다 (최소 55%) */
      sfxScale = 1;
      if (SMALL[name]) {
        var rep = repAt[name];
        if (rep && now - rep.t < 1100) rep.n++;
        else rep = repAt[name] = { t: now, n: 1 };
        rep.t = now;
        sfxScale = Math.max(0.55, 1 - 0.10 * (rep.n - 1));
      }

      lastAt[name] = now;
      if (name === 'serve' || name === 'fever' || name === 'bossDown') duckBgm(0.45, 650);
      else if (name === 'upgrade' || name === 'clear') duckBgm(0.42, 1150);
      else if (name === 'wrong' || name === 'miss' || name === 'timeout') duckBgm(0.6, 500);

      try {
        switch (name) {
          case 'click':
            tone({ type: 'triangle', freq: 660, dur: 0.04, gain: 0.028 });
            break;
          case 'start':
            [392, 523.25, 659.25].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.045, delay: i * 0.1 });
            });
            break;
          case 'pass':
            /* 벨트 통과 — 오답을 흘려보낸 작은 보상. 바람결 + 두 음 차임,
               연속으로 보낼수록 반음씩 올라가(최대 +4) 흐름이 들린다.
               서빙 종보다 확실히 작게 — 자주 나는 소리라 피로 방지 우선. */
            var pn = Math.max(0, Math.min(4, (isFinite(opt.n) ? opt.n : 1) - 1));
            var pf = Math.pow(2, pn / 12);
            noise({ dur: 0.14, gain: 0.016, freq: 720, q: 0.7, pow: 2.2 });
            tone({ type: 'sine', freq: 880 * pf, dur: 0.1, gain: 0.021, delay: 0.02 });
            tone({ type: 'sine', freq: 1174.66 * pf, dur: 0.14, gain: 0.017, delay: 0.09 });
            break;
          case 'grab': {
            /* 재료 집기 — 음높이를 살짝 돌려 같은 음 반복의 피로를 줄인다 */
            var gf = [1046.5, 1174.66, 1318.51, 1174.66][grabStep++ % 4];
            if (isFinite(opt.n) && opt.n) gf *= Math.pow(2, Math.min(6, opt.n) / 12);
            tone({ type: 'sine', freq: gf, slide: gf * 1.18, dur: 0.08, gain: 0.026 });
            break;
          }
          case 'snap':
            /* 스냅 합체 — 톡 붙는 두 음 */
            tone({ type: 'triangle', freq: 620, slide: 980, dur: 0.07, gain: 0.05 });
            tone({ type: 'sine', freq: 1320, dur: 0.12, gain: 0.032, delay: 0.05 });
            noise({ dur: 0.05, gain: 0.02, freq: 2600, q: 1.6 });
            break;
          case 'merge':
            /* 큰 합체 — 상승 아르페지오 */
            [660, 880, 1170].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.16, gain: 0.042, delay: i * 0.05 });
            });
            break;
          case 'serve':
            /* 서빙 — 카운터 종(딩) + 접시 아르페지오. 피버(상승 스윕)·
               업그레이드(화음 팡파레)와 음색·리듬으로 구분한다. */
            tone({ type: 'sine', freq: 1567.98, dur: 0.34, gain: 0.03 });
            tone({ type: 'sine', freq: 3135.96, dur: 0.16, gain: 0.008 });
            [659.25, 783.99, 1046.5].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.036, delay: 0.05 + i * 0.055 });
            });
            tone({ type: 'sine', freq: 2093, dur: 0.26, gain: 0.013, delay: 0.24 });
            break;
          case 'oven':
            noise({ dur: 0.3, gain: 0.05, freq: 900, q: 0.5, pow: 1.5 });
            break;
          case 'bullet':
            /* 역연산 탄환 */
            tone({ type: 'square', freq: 1350, slide: 760, dur: 0.05, gain: 0.011 });
            break;
          case 'pan':
            /* 접시가 출렁 — 금속 + 낮은 울림 */
            noise({ dur: 0.14, gain: 0.045, freq: 1500, q: 2.2 });
            tone({ type: 'triangle', freq: 380, slide: 300, dur: 0.2, gain: 0.034 });
            break;
          case 'balance':
            tone({ type: 'sine', freq: 523.25, dur: 0.14, gain: 0.042 });
            tone({ type: 'sine', freq: 783.99, dur: 0.16, gain: 0.034, delay: 0.06 });
            break;
          case 'correct':
            tone({ type: 'triangle', freq: 783.99, dur: 0.12, gain: 0.042 });
            tone({ type: 'sine', freq: 1046.5, dur: 0.18, gain: 0.038, delay: 0.07 });
            break;
          case 'wrong':
            /* 오답 — 낮게 가라앉는 두 음. 톱니·노이즈의 거친 질감을 빼
               교실에서 벌점처럼 찌르지 않게, 그래도 방향(하강)은 분명히. */
            tone({ type: 'triangle', freq: 311.13, slide: 293.66, dur: 0.16, gain: 0.042 });
            tone({ type: 'triangle', freq: 233.08, slide: 220, dur: 0.24, gain: 0.04, delay: 0.13 });
            tone({ type: 'sine', freq: 155.56, slide: 116.54, dur: 0.3, gain: 0.028, delay: 0.13 });
            break;
          case 'miss':
            /* 정답이 벨트를 지나감 — 옆을 스치는 바람결 + 하강음.
               오답(두 음 하강)과 달리 '지나갔다'는 움직임이 들린다. */
            noise({ dur: 0.22, gain: 0.03, freq: 950, q: 0.8, pow: 1.8 });
            noise({ dur: 0.2, gain: 0.02, freq: 480, q: 0.8, pow: 1.8, delay: 0.1 });
            tone({ type: 'sine', freq: 659.25, slide: 329.63, dur: 0.3, gain: 0.028 });
            break;
          case 'timeout':
            /* 시간 초과 — 시계가 멈추는 두 음 (오답 카드가 뒤이어 열린다) */
            tone({ type: 'triangle', freq: 739.99, dur: 0.11, gain: 0.034 });
            tone({ type: 'triangle', freq: 587.33, dur: 0.2, gain: 0.034, delay: 0.14 });
            break;
          case 'wrongCard':
            /* 오답 카드 등장 — 카드 넘기는 종이결 + 부드러운 '똑'.
               벌점이 아니라 '읽어 보세요' 안내라 실패음보다 작고 맑게. */
            noise({ dur: 0.09, gain: 0.018, freq: 2400, q: 0.9, pow: 2.4 });
            tone({ type: 'sine', freq: 523.25, slide: 392, dur: 0.1, gain: 0.024, delay: 0.06 });
            tone({ type: 'sine', freq: 783.99, dur: 0.14, gain: 0.011, delay: 0.15 });
            break;
          case 'bounce':
            tone({ type: 'triangle', freq: 420, slide: 620, dur: 0.1, gain: 0.03 });
            break;
          case 'hurt':
            /* 하트 감소 — 낮은 쿵 하나만. 오답 선율과 겹쳐도 찢어지지 않게. */
            tone({ type: 'sine', freq: 164.81, slide: 82.41, dur: 0.24, gain: 0.052 });
            noise({ dur: 0.16, gain: 0.03, freq: 420, q: 0.5, filter: 'lowpass', pow: 1.8 });
            break;
          case 'fever':
            /* 피버 진입 — 상승 스윕 + 빠른 네 음 + 반짝임. 사각파를 빼
               서빙 종보다 크되 거칠지 않게, 방향은 위로 분명히. */
            tone({ type: 'sine', freq: 659.25, slide: 1318.51, dur: 0.3, gain: 0.03 });
            [880, 1108.73, 1318.51, 1760].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.16, gain: 0.04, delay: 0.04 + i * 0.055 });
            });
            noise({ dur: 0.3, gain: 0.013, freq: 5400, q: 0.8, pow: 2.0, delay: 0.1 });
            tone({ type: 'sine', freq: 2637.02, dur: 0.24, gain: 0.012, delay: 0.26 });
            break;
          case 'feverEnd':
            /* 피버 종료 — 조용히 내려앉는 두 음 (진입 팡파레의 반대 방향) */
            tone({ type: 'triangle', freq: 880, dur: 0.12, gain: 0.02 });
            tone({ type: 'triangle', freq: 659.25, dur: 0.18, gain: 0.018, delay: 0.1 });
            break;
          case 'upgrade':
            /* 공방 업그레이드 — 화음을 두 번 쌓는 팡파레 + 동전 반짝임.
               스테이지 클리어(한 줄 상승 선율)와 리듬으로 구분한다. */
            tone({ type: 'triangle', freq: 261.63, dur: 0.5, gain: 0.03 });
            [523.25, 659.25, 783.99].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.04, delay: i * 0.03 });
            });
            [1046.5, 1318.51].forEach(function (f) {
              tone({ type: 'triangle', freq: f, dur: 0.44, gain: 0.038, delay: 0.24 });
            });
            tone({ type: 'sine', freq: 1567.98, dur: 0.2, gain: 0.016, delay: 0.36 });
            tone({ type: 'sine', freq: 2093, dur: 0.28, gain: 0.014, delay: 0.46 });
            break;
          case 'bossSpawn':
            tone({ type: 'sawtooth', freq: 90, slide: 60, dur: 0.8, gain: 0.055 });
            noise({ dur: 0.7, gain: 0.055, freq: 300, q: 0.5, pow: 1.2 });
            break;
          case 'bossHit':
            noise({ dur: 0.16, gain: 0.065, freq: 1800, q: 1.4 });
            tone({ type: 'square', freq: 320, slide: 140, dur: 0.18, gain: 0.04 });
            break;
          case 'bossDown':
            noise({ dur: 0.8, gain: 0.11, freq: 500, q: 0.4, pow: 1.1 });
            [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.05, delay: 0.08 + i * 0.11 });
            });
            break;
          case 'clear':
            /* 스테이지 클리어 — 한 줄로 오르는 선율 + 마지막 화음 여운 */
            [392, 523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.046, delay: i * 0.1 });
            });
            tone({ type: 'sine', freq: 1318.51, dur: 0.5, gain: 0.02, delay: 0.42 });
            break;
          case 'tick':
            /* 출구 임박 틱 — 카운트다운보다 작고 둥글게, 쿨다운으로 몰림 방지 */
            tone({ type: 'triangle', freq: 1046.5, dur: 0.035, gain: 0.013 });
            break;
          case 'combo': {
            /* 연속 성공 — 콤보가 쌓일수록 음이 올라간다 (공방 마림바) */
            var cn = Math.max(0, Math.min(9, isFinite(opt.n) ? opt.n : 0));
            tone({ type: 'triangle', freq: 659.25 * Math.pow(2, cn / 12), dur: 0.09, gain: 0.034 });
            tone({ type: 'sine', freq: 987.77 * Math.pow(2, cn / 12), dur: 0.13, gain: 0.017, delay: 0.03 });
            break;
          }
          case 'countdown': {
            /* 남은 초(n)가 줄수록 높고 또렷하게 — 오답 카드 재개(3·2·1)와
               타임어택 막판(5…1)이 같은 규칙을 쓴다. 마지막 1초는 강조. */
            var cd = Math.max(1, Math.min(5, isFinite(opt.n) ? opt.n : 5));
            var cf = 1567.98 - (cd - 1) * 110;
            tone({ type: 'triangle', freq: cf, dur: cd === 1 ? 0.11 : 0.06, gain: cd === 1 ? 0.034 : 0.024 });
            if (cd === 1) tone({ type: 'sine', freq: cf * 2, dur: 0.14, gain: 0.012 });
            break;
          }
          default:
            break;
        }
      } finally {
        sfxScale = 1;
        sfxDelay = 0;
      }
    }
  };

  global.SFX3 = SFX;
})(window);
