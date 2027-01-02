/* ==========================================================================
   arcade/unit7-solid/js/audio.js — Web Audio 합성 효과음 + 배경음악
   외부 음원 파일 없이 오실레이터·노이즈 버퍼로 만든다. (설정집 §1.4)
   효과음: 단면 슬라이스 · 회전 스핀 · 물 붓기 · 전개도 접기 · 출고 도장
   배경음악: 벨트가 돌아가는 입체 공방 — 또각이는 기계 리듬의 루프
   ========================================================================== */
(function (global) {
  'use strict';

  var CONF = {
    store: 'arcade.7.solid-slice.sound',
    master: 0.55,
    level: 0.34,
    music: {
      root: 52,            /* E3 */
      title: { bpm: 96,  prog: [[0, 'm'], [8, 'M'], [10, 'M'], [5, 'm']], lead: 'pluck', bass: 'half',  drum: 'soft',  pad: 1, spark: 1 },
      play:  { bpm: 124, prog: [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'M']], lead: 'pluck', bass: 'pulse', drum: 'drive', pad: 0, spark: 1 },
      clear: { bpm: 126, prog: [[0, 'M'], [7, 'M'], [5, 'M'], [10, 'M']], lead: 'pluck', bass: 'walk',  drum: 'pop',  pad: 1, spark: 1 }
    }
  };

  var enabled = true;
  try { if (localStorage.getItem(CONF.store) === '0') enabled = false; } catch (e) {}
  /* ------------------------------------------------------------- 장치 준비 */
  var ac = null, master = null, limiter = null, sfxBus = null, musBus = null, drvBus = null;
  var resumeT = 0, vS = 0, vM = 0, MAXS = 22, MAXM = 16;
  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  var armed = false;      /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크 첫 로드 자동재생 경고 방지 */
  var hidden = false;     /* 탭이 숨겨진 동안은 소리를 내지 않고 AudioContext를 잠시 멈춘다 */

  function ensure() {
    if (acFailed || !armed) return null;
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    if (ac) {
      /* 브라우저가 오디오 장치를 열지 못해도 게임은 그대로 돌아가야 한다
         iOS의 'interrupted'(전화·시리 뒤)도 suspended처럼 깨운다 */
      if (!hidden && (ac.state === 'suspended' || ac.state === 'interrupted') && Date.now() - resumeT > 800) {
        resumeT = Date.now();
        try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
      }
      return ac;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = enabled ? CONF.master : 0.0001;
      /* 효과음이 몰려 터질 때 찢어지지 않게 마지막에 리미터를 둔다 */
      if (ac.createDynamicsCompressor) {
        limiter = ac.createDynamicsCompressor();
        try {
          limiter.threshold.value = -9;
          limiter.knee.value = 10;
          limiter.ratio.value = 8;
          limiter.attack.value = 0.003;
          limiter.release.value = 0.18;
        } catch (e) {}
        master.connect(limiter); limiter.connect(ac.destination);
      } else {
        master.connect(ac.destination);
      }
      sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = 0.0001; musBus.connect(master);
      drvBus = ac.createGain(); drvBus.gain.value = 0; drvBus.connect(musBus);
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 버스가 비면 이후 tone이 connect(null)에서 던졌다.
         실패로 기록해 재시도 폭주도 막는다 */
      ac = null; master = null; limiter = null; sfxBus = null; musBus = null; drvBus = null; acFailed = true;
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

  /* --------------------------------------------------------- 효과음 한 음 */
  function tone(o) {
    if (!enabled || !armed || hidden) return;
    var c = ensure(); if (!c || vS >= MAXS) return;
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
    osc.connect(g); g.connect(sfxBus);
    vS++;
    osc.onended = function () { vS = Math.max(0, vS - 1); };
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function noise(o) {
    if (!enabled || !armed || hidden) return;
    var c = ensure(); if (!c || vS >= MAXS) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + (o.delay || 0);
    var dur = o.dur || 0.18;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, o.pow || 2.4);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1400, t0);
    if (o.freqTo) {
      try { f.frequency.exponentialRampToValueAtTime(Math.max(30, o.freqTo), t0 + dur); } catch (e) {}
    }
    f.Q.value = o.q || 0.9;
    var g = c.createGain(); g.gain.value = o.gain === undefined ? 0.16 : o.gain;
    src.connect(f); f.connect(g); g.connect(sfxBus);
    vS++;
    src.onended = function () { vS = Math.max(0, vS - 1); };
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  /* ------------------------------------------------------------ 배경음악
     외부 mp3 없이 오실레이터·노이즈만으로 만드는 짧은 아케이드 루프.
     8분음표 16칸 × 4마디 진행을 미리 0.2초 앞까지 예약해 두는 방식이라
     setInterval이 조금 늦어도 박자가 흔들리지 않는다. */
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function mtone(f, t, dur, type, gain, attack, slide, bus) {
    if (!ac || !enabled || hidden || vM >= MAXM) return;
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    var a = attack === undefined ? 0.008 : attack;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(bus || musBus);
    vM++;
    osc.onended = function () { vM = Math.max(0, vM - 1); };
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  function mnoise(t, dur, freq, gain, filter, q, bus) {
    if (!ac || !enabled || hidden || vM >= MAXM) return;
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter();
    f.type = filter || 'highpass';
    f.frequency.value = freq || 6000;
    f.Q.value = q || 1;
    var g = ac.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(bus || musBus);
    vM++;
    src.onended = function () { vM = Math.max(0, vM - 1); };
    src.start(t); src.stop(t + dur + 0.01);
  }

  var CHORD = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus: [0, 5, 7] };
  var BASS = {
    half:    [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
    quarter: [1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
    pulse:   [1, 0, 0, 2, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 2, 0],
    walk:    [1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 0, 2, 1]
  };
  var LEAD = {
    arp:    [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],
    arp16:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1],
    sparse: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    hook:   [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]
  };
  var ZERO16 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var DRUM = {
    none:  { kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hat: ZERO16, clap: ZERO16 },
    soft:  { kick: [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0], clap: ZERO16 },
    pop:   { kick: [1, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0, 1, 0], hat: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] },
    drive: { kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], hat: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], clap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] }
  };

  var bg = {
    key: null, last: null, pendingKey: null, conf: null, masks: null,
    on: false, paused: false, drive: false, step: 0, li: 0, next: 0, timer: 0
  };

  function masksOf(conf) {
    return {
      bass: BASS[conf.bass] || BASS.pulse,
      lead: LEAD[conf.lead] || LEAD.arp,
      drum: DRUM[conf.drum] || DRUM.soft,
      pad: conf.pad ? 1 : 0,
      spark: conf.spark ? 1 : 0,
      kind: conf.lead
    };
  }

  function leadNote(f, t, kind) {
    if (kind === 'bell') {
      mtone(f, t, 0.50, 'sine', 0.055);
      mtone(f * 2, t, 0.30, 'triangle', 0.012);
    } else if (kind === 'marimba') {
      mtone(f, t, 0.24, 'triangle', 0.060);
      mtone(f * 2, t, 0.10, 'sine', 0.012);
    } else if (kind === 'synth') {
      mtone(f, t, 0.16, 'square', 0.022);
      mtone(f * 2, t, 0.09, 'square', 0.008);
    } else {
      mtone(f, t, 0.18, 'triangle', 0.058);
    }
  }

  function scheduleStep(step, t) {
    var conf = bg.conf, m = bg.masks;
    if (!conf || !m || !ac) return;
    var i = step & 15;
    var bar = Math.floor(step / 16) % conf.prog.length;
    var ch = conf.prog[bar] || [0, 'M'];
    var tones = CHORD[ch[1]] || CHORD.M;
    var base = CONF.music.root + ch[0];

    var b = m.bass[i];
    if (b) {
      var bo = b === 2 ? tones[2] : (b === 3 ? 12 : 0);
      mtone(midi(base - 24 + bo), t, 0.26, 'triangle', 0.07);
    }
    if (m.pad && i === 0) {
      for (var k = 0; k < tones.length; k++) mtone(midi(base - 12 + tones[k]), t, 1.7, 'sine', 0.016, 0.35);
    }
    if (m.lead[i]) {
      var seq = tones.concat([12, 12 + tones[1], 12 + tones[2], 24]);
      var ln = base + 12 + seq[bg.li % seq.length];
      bg.li = (bg.li + 1) % 97;
      leadNote(midi(ln), t, m.kind);
    }
    if (m.drum.kick[i]) mtone(70, t, 0.16, 'sine', i % 8 ? 0.05 : 0.08, 0.002, 42);
    if (m.drum.hat[i]) mnoise(t, 0.035, 7600, 0.014, 'highpass', 1.1);
    if (m.drum.clap[i]) mnoise(t, 0.11, 1700, 0.026, 'bandpass', 1.6);
    if (m.spark && i === 0 && (Math.floor(step / 16) & 3) === 0) mtone(midi(base + 36), t, 0.5, 'sine', 0.011);
    /* 보스·피버·막판 카운트에서 한 겹 더 — 같은 루프 위에 긴장 레이어만 얹는다 */
    if (bg.drive) {
      if (i & 1) mnoise(t, 0.03, 8200, 0.010, 'highpass', 1.2, drvBus);
      if (i === 4 || i === 12) mnoise(t, 0.09, 1900, 0.026, 'bandpass', 1.5, drvBus);
      if (!(i & 1)) mtone(midi(base + 24), t, 0.10, 'square', 0.010, 0.005, null, drvBus);
    }
  }

  function bgTick() {
    var c = ac;
    if (!c || !bg.on || bg.paused || !enabled || hidden) return;
    if (bg.next < c.currentTime) bg.next = c.currentTime + 0.02;
    var ahead = c.currentTime + 0.24;
    var guard = 0;
    while (bg.next < ahead && guard++ < 24) {
      var bpm = (bg.conf && bg.conf.bpm) || 100;
      scheduleStep(bg.step, bg.next);
      bg.step++;
      bg.next += 60 / bpm / 2;
    }
  }

  function fadeMus(v, sec) {
    if (!ac || !musBus) return;
    var t = ac.currentTime;
    var to = Math.max(0.0001, v);
    try {
      musBus.gain.cancelScheduledValues(t);
      musBus.gain.setValueAtTime(Math.max(0.0001, musBus.gain.value), t);
      musBus.gain.linearRampToValueAtTime(to, t + (sec || 0.3));
    } catch (e) { try { musBus.gain.value = to; } catch (e2) {} }
  }

  function startScene(key) {
    var conf = CONF.music[key];
    if (!conf) return;
    if (!enabled) { bg.pendingKey = key; return; }
    var c = ensure();
    if (!c) return;
    bg.key = key; bg.last = key; bg.conf = conf; bg.masks = masksOf(conf); bg.pendingKey = null;
    if (!bg.on) {
      bg.on = true; bg.step = 0; bg.li = 0;
      bg.next = c.currentTime + 0.08;
      bg.timer = global.setInterval(bgTick, 60);
    }
    bg.paused = false;
    fadeMus(CONF.level, 0.4);
    /* 씬을 새로 열 때도 지금 긴장 상태를 버스에 그대로 반영한다(상태는 바꾸지 않는다) */
    applyDrive(bg.drive);
  }

  function stopMusic(fast) {
    if (bg.key) bg.last = bg.key;
    bg.key = null; bg.conf = null; bg.pendingKey = null;
    if (bg.timer) { try { global.clearInterval(bg.timer); } catch (e) {} bg.timer = 0; }
    bg.on = false;
    fadeMus(0.0001, fast ? 0.1 : 0.45);
  }

  /* 화면 이름(title/intro · play · clear · report)을 그대로 받아 음악을 고른다.
     첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 딥링크(?mode=ta 등)로
     바로 들어와도 브라우저 자동재생 경고가 콘솔에 찍히지 않고, 첫 터치/키에서 시작한다. */
  function music(name) {
    var key = (name === 'play') ? 'play' : (name === 'clear' ? 'clear'
      : ((name === 'title' || name === 'intro') ? 'title' : 'off'));
    if (key === 'off') { stopMusic(); return; }
    if (!enabled) { bg.pendingKey = key; return; }
    if (!armed || !ac || hidden || acFailed) { bg.pendingKey = key; return; }
    if (ac.state !== 'running') { bg.pendingKey = key; return; }
    if (bg.key === key && bg.on) { if (bg.paused) pauseMusic(false); return; }
    startScene(key);
  }
  function pauseMusic(on) {
    if (on) {
      bg.paused = true;
      fadeMus(0.0001, 0.12);
    } else {
      if (!bg.on) { if (bg.pendingKey) startScene(bg.pendingKey); return; }
      bg.paused = false;
      if (ac) bg.next = ac.currentTime + 0.05;
      fadeMus(CONF.level, 0.3);
    }
  }

  /* 긴장 레이어 버스 게인만 맞춘다 — 상태(bg.drive)는 건드리지 않는다. startScene 초기 적용용 */
  function applyDrive(on) {
    if (!ac || !drvBus) return;
    var t = ac.currentTime;
    try {
      drvBus.gain.cancelScheduledValues(t);
      drvBus.gain.setValueAtTime(drvBus.gain.value, t);
      drvBus.gain.linearRampToValueAtTime(on ? 1 : 0, t + 0.5);
    } catch (e) {}
  }

  function driveOn(on) {
    on = !!on;
    /* 같은 상태를 매 프레임 다시 걸면 첫 램프가 끝나기 전에 매번 취소·재예약돼
       게인이 영영 목표치에 닿지 않는다 — 바뀔 때만 램프를 건다 */
    if (bg.drive === on) return;
    bg.drive = on;
    applyDrive(on);
  }

  /* 큰 소리(클리어·보스 격파)가 날 때 배경음만 잠깐 눌러 준다 */
  function duck(amount, hold) {
    if (!ac || !musBus || !bg.on || bg.paused || !enabled) return;
    var t = ac.currentTime;
    var lvl = CONF.level;
    var low = Math.max(0.0001, lvl * (amount || 0.5));
    try {
      musBus.gain.cancelScheduledValues(t);
      musBus.gain.setValueAtTime(Math.max(0.0001, musBus.gain.value), t);
      musBus.gain.linearRampToValueAtTime(low, t + 0.05);
      musBus.gain.setValueAtTime(low, t + (hold || 0.5));
      musBus.gain.linearRampToValueAtTime(lvl, t + (hold || 0.5) + 0.35);
    } catch (e) {}
  }

  function setEnabled(v) {
    enabled = !!v;
    try { localStorage.setItem(CONF.store, enabled ? '1' : '0'); } catch (e) {}
    if (!enabled) {
      masterGainTo(0.0001, 0.03);
      stopMusic(true);
    } else {
      if (!hidden) masterGainTo(CONF.master, 0.05);
      var k = bg.last || bg.pendingKey;
      if (k) {
        bg.pendingKey = k;
        var c = ensure();
        if (c && c.state === 'running') {
          var wasPaused = bg.paused;
          startScene(k);
          if (wasPaused) pauseMusic(true);
        }
      }
    }
    return enabled;
  }

  /* 소리 켜기 — 켤 때는 클릭 음을 조금 늦게(0.07초) 울려 램프업한 마스터를 지나가게 한다 */
  function toggleEnabled() {
    var on = !enabled;
    if (on) armed = true;
    setEnabled(on);
    if (on) {
      ensure();
      tone({ freq: 740, dur: 0.05, type: 'triangle', gain: 0.035, delay: 0.07 });
    }
    return on;
  }

  /* 첫 터치·클릭·키 입력에서 AudioContext를 깨우고, 그때 시작하려던 음악을 시작한다 */
  function arm() {
    armed = true;
    var c = ensure();
    if (!c || !enabled || hidden) return;
    var k = bg.pendingKey;
    if (!k) return;
    startScene(k);
  }

  function unlock() { armed = true; ensure(); arm(); }

  /* 상태 점검용 — 소리 크기나 화면에는 영향이 없다 */
  function debugState() {
    return {
      ac: ac ? ac.state : null,
      enabled: enabled,
      armed: armed,
      hidden: hidden,
      scene: bg.key,
      on: bg.on,
      paused: bg.paused,
      drive: bg.drive,
      master: master ? Math.round(master.gain.value * 1000) / 1000 : null,
      level: musBus ? Math.round(musBus.gain.value * 1000) / 1000 : null,
      voices: vS,
      musicVoices: vM
    };
  }

  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    try { global.addEventListener(ev, arm, { passive: true }); }
    catch (e) { global.addEventListener(ev, arm, false); }
  });

  if (global.document && global.document.addEventListener) {
    /* 탭 숨김 — 마스터 램프다운 + AudioContext suspend, 복귀 — resume(interrupted 포함)·램프업 + 음악 재개 */
    global.document.addEventListener('visibilitychange', function () {
      if (global.document.hidden) {
        hidden = true;
        fadeMus(0.0001, 0.08);
        masterGainTo(0.0001, 0.03);
        if (ac && ac.state === 'running' && ac.suspend) {
          try { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } catch (e) {}
        }
      } else {
        hidden = false;
        if (ac && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
          try { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
        }
        if (enabled) masterGainTo(CONF.master, 0.08);
        if (bg.on && !bg.paused && enabled) {
          if (ac) bg.next = ac.currentTime + 0.05;
          fadeMus(CONF.level, 0.35);
        }
      }
    });
  }

  var core = {
    unlock: unlock,
    enabled: function () { return enabled; },
    setEnabled: setEnabled,
    toggle: toggleEnabled,
    music: music,
    pauseMusic: pauseMusic,
    tension: driveOn,
    drive: driveOn,
    duck: duck,
    state: debugState
  };

  /* -------------------------------------------------------------- 효과음 목록 */
  var api = {
    unlock: core.unlock,
    setEnabled: core.setEnabled,
    toggle: core.toggle,
    isEnabled: core.enabled,
    music: core.music,
    pauseMusic: core.pauseMusic,
    tension: core.tension,
    state: core.state,

    tick: function () {
      tone({ freq: 740, dur: 0.05, type: 'triangle', gain: 0.035 });
    },
    select: function (i) {
      tone({ freq: 520 + (i || 0) * 70, dur: 0.07, type: 'sine', gain: 0.04 });
    },
    slice: function () {
      noise({ dur: 0.3, freq: 2600, freqTo: 400, gain: 0.16, q: 0.7, pow: 1.6 });
      tone({ freq: 190, slide: 70, dur: 0.28, type: 'triangle', gain: 0.06 });
      tone({ freq: 1250, slide: 2400, dur: 0.12, type: 'sine', gain: 0.05, delay: 0.02 });
    },
    pour: function () {
      noise({ dur: 0.5, freq: 520, freqTo: 980, gain: 0.1, q: 0.6, pow: 1.2 });
      for (var i = 0; i < 4; i++) {
        tone({ freq: 320 + Math.random() * 260, dur: 0.1, type: 'sine', gain: 0.035, delay: 0.05 + i * 0.08 });
      }
    },
    splash: function () {
      noise({ dur: 0.28, freq: 1500, freqTo: 500, gain: 0.12, q: 0.5 });
    },
    overflow: function () {
      noise({ dur: 0.55, freq: 700, freqTo: 260, gain: 0.14, q: 0.4, pow: 1.1 });
      tone({ freq: 150, slide: 90, dur: 0.4, type: 'sawtooth', gain: 0.05 });
      tone({ freq: 90, slide: 60, dur: 0.5, type: 'sine', gain: 0.05, delay: 0.1 });
    },
    correct: function (combo) {
      var base = 523 * Math.pow(2, Math.min(8, combo || 0) / 12);
      [0, 4, 7, 12].forEach(function (semi, i) {
        tone({ freq: base * Math.pow(2, semi / 12), dur: 0.2, type: 'sine', gain: 0.05, delay: i * 0.055 });
      });
    },
    wrong: function () {
      tone({ freq: 260, slide: 170, dur: 0.22, type: 'sawtooth', gain: 0.05 });
      tone({ freq: 180, slide: 120, dur: 0.3, type: 'square', gain: 0.03, delay: 0.08 });
    },
    fold: function () {
      noise({ dur: 0.22, freq: 1900, freqTo: 900, gain: 0.07, q: 1.4 });
      tone({ freq: 480, dur: 0.1, type: 'triangle', gain: 0.04 });
    },
    clear: function () {
      [523, 659, 784, 1046, 1318].forEach(function (f, i) {
        tone({ freq: f, dur: 0.34, type: 'sine', gain: 0.055, delay: i * 0.1 });
        tone({ freq: f * 2, dur: 0.18, type: 'triangle', gain: 0.018, delay: i * 0.1 });
      });
      noise({ dur: 0.6, freq: 3200, freqTo: 800, gain: 0.03, delay: 0.42, q: 0.7 });
      driveOn(false);
      duck(0.5, 0.9);
    },
    record: function () {
      [784, 988, 1175, 1568, 1976].forEach(function (f, i) {
        tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.05, delay: i * 0.075 });
      });
      noise({ dur: 0.7, freq: 4200, freqTo: 1500, gain: 0.03, delay: 0.1, q: 1.2 });
    },
    speedup: function () {
      tone({ freq: 440, slide: 880, dur: 0.18, type: 'square', gain: 0.035 });
    },
    fever: function () {
      [392, 523, 659, 880, 1175].forEach(function (f, i) {
        tone({ freq: f, dur: 0.26, type: 'triangle', gain: 0.05, delay: i * 0.055 });
        tone({ freq: f * 2, dur: 0.16, type: 'sine', gain: 0.02, delay: i * 0.055 });
      });
      noise({ dur: 0.45, freq: 4200, freqTo: 1800, gain: 0.03, q: 1.1 });
    },
    feverOff: function () {
      tone({ freq: 620, slide: 320, dur: 0.28, type: 'sine', gain: 0.04 });
    },
    pourStart: function () {
      noise({ dur: 0.7, freq: 620, freqTo: 900, gain: 0.09, q: 0.5, pow: 0.7 });
    },
    pourStop: function () {
      noise({ dur: 0.16, freq: 1000, freqTo: 500, gain: 0.06, q: 0.6 });
    },
    splashBig: function () {
      noise({ dur: 0.38, freq: 1200, freqTo: 380, gain: 0.14, q: 0.45, pow: 1.1 });
      tone({ freq: 140, slide: 90, dur: 0.3, type: 'sawtooth', gain: 0.05 });
    },

    /* ---------- 공방 러시 ---------- */
    /* 주문 카드가 벨트에서 내려온다 */
    arrive: function () {
      noise({ dur: 0.16, freq: 900, freqTo: 400, gain: 0.07, q: 0.8 });
      tone({ freq: 320, slide: 520, dur: 0.12, type: 'triangle', gain: 0.045 });
    },
    /* 돌리기 — 문지른 거리에 맞춰 짧게 */
    spin: function (k) {
      var f = 300 + (k || 0) * 260;
      noise({ dur: 0.12, freq: f, freqTo: f * 0.7, gain: 0.05, q: 1.2 });
      tone({ freq: f * 1.6, dur: 0.05, type: 'sine', gain: 0.018 });
    },
    /* 회전체가 완성되는 순간 */
    spinDone: function () {
      noise({ dur: 0.42, freq: 500, freqTo: 2400, gain: 0.1, q: 0.6, pow: 1.2 });
      [523, 784, 1046].forEach(function (f, i) {
        tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.04, delay: i * 0.045 });
      });
    },
    /* 도장 쿵 — 출고. 콤보만큼 종소리가 올라간다 */
    stamp: function (combo) {
      tone({ freq: 150, slide: 55, dur: 0.2, type: 'square', gain: 0.1 });
      noise({ dur: 0.2, freq: 420, freqTo: 140, gain: 0.16, q: 0.5, pow: 1.8 });
      var base = 560 + Math.min(5, combo || 0) * 32;
      tone({ freq: base, dur: 0.16, type: 'sine', gain: 0.05, delay: 0.05 });
      tone({ freq: base * 1.5, dur: 0.22, type: 'triangle', gain: 0.035, delay: 0.1 });
      if ((combo || 0) > 1) tone({ freq: base * 2, dur: 0.14, type: 'sine', gain: 0.016, delay: 0.03 });
    },
    /* 5·10·15 콤보 — 한 단계 올라선 짧은 팡파레 */
    milestone: function (combo) {
      var mb = 587.33 * Math.pow(2, Math.min(6, Math.floor((combo || 5) / 5)) / 12);
      [0, 4, 7, 12].forEach(function (s, i) {
        tone({ freq: mb * Math.pow(2, s / 12), dur: 0.24, type: 'triangle', gain: 0.048, delay: i * 0.06 });
      });
      tone({ freq: mb * 4, dur: 0.5, type: 'sine', gain: 0.02, delay: 0.18 });
    },
    /* 반송 — 주문 실패 */
    reject: function () {
      tone({ freq: 220, slide: 110, dur: 0.34, type: 'sawtooth', gain: 0.06 });
      noise({ dur: 0.3, freq: 600, freqTo: 180, gain: 0.1, q: 0.6 });
    },
    /* 벨트 위 카드가 지나가는 잔소리 */
    belt: function () {
      noise({ dur: 0.05, freq: 1600, freqTo: 1200, gain: 0.018, q: 2.0 });
    },
    /* 게이지가 바닥에 가까울 때 */
    tickLow: function () {
      tone({ freq: 980, dur: 0.05, type: 'square', gain: 0.03 });
    },
    /* 타임어택 막판 3초 — 더 쨍하게 */
    finalTick: function () {
      tone({ freq: 1760, dur: 0.07, type: 'square', gain: 0.032 });
      tone({ freq: 1320, dur: 0.07, type: 'square', gain: 0.028, delay: 0.1 });
      tone({ freq: 880, dur: 0.1, type: 'sine', gain: 0.03, delay: 0.2 });
    }
  };

  global.Unit6Audio = api;
})(window);
