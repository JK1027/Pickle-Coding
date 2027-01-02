/* ==========================================================================
   arcade/unit6-plane/js/audio.js — Web Audio 합성 효과음 + 배경음악
   외부 음원 파일 없이 오실레이터·노이즈 버퍼로 만든다.
   효과음: 망치질 · 자원 획득 · 다각형 건설 · 슬라임 · 감시탑 · 피버 · 보스
   배경음악: 나무를 세우는 숲속 쉘터 — 마림바가 통통 튀는 루프
   ========================================================================== */
(function (global) {
  'use strict';

  var CONF = {
    store: 'arcade.6.shelter-craft.sound',
    master: 0.42,
    level: 0.40,
    music: {
      root: 55,            /* G3 */
      title: { bpm: 80,  prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], lead: 'marimba', bass: 'half',  drum: 'none', pad: 1, spark: 1 },
      play:  { bpm: 98,  prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], lead: 'marimba', bass: 'walk',  drum: 'soft', pad: 0, spark: 1 },
      clear: { bpm: 110, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [9, 'm']], lead: 'marimba', bass: 'walk',  drum: 'pop',  pad: 1, spark: 1 }
    }
  };

  var enabled = true;
  try { if (localStorage.getItem(CONF.store) === '0') enabled = false; } catch (e) {}
  /* ------------------------------------------------------------- 장치 준비 */
  var ac = null, master = null, limiter = null, sfxBus = null, musBus = null, drvBus = null;
  var resumeT = 0, vS = 0, vM = 0, MAXS = 22, MAXM = 16;

  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 첫 로드·허브 '바로 도전'
     (?mode=ta · ?mode=endless)에서 배경음을 바로 켜려다 브라우저 자동재생 경고가
     콘솔에 찍히던 것을 막는다. 첫 터치·키 입력·unlock()·소리 토글에서 armed가 켜지고,
     그때 실제 오디오가 준비된다. */
  var armed = false;
  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  var extraDelay = 0;     /* play(name, {delay}) — 토글 직후 클릭음 등을 램프 뒤로 미룬다 */

  function ensure() {
    /* armed만으로는 부족하다 — 터치 기기에서는 pointerdown·touchstart 시점에 아직
       사용자 활성화가 잡히지 않아(활성화는 touchend·pointerup에서) 그 자리에서 만들면
       경고가 찍힌다. 브라우저가 userActivation을 알려 주면 실제 활성화 뒤에만 만들고,
       모르는 브라우저는 armed만으로 진행한다. */
    if (!armed || acFailed) return null;
    try {
      if (global.navigator && global.navigator.userActivation && !global.navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    if (ac) {
      /* 브라우저가 오디오 장치를 열지 못해도 게임은 그대로 돌아가야 한다.
         iOS의 'interrupted'(전화·시리 뒤)도 suspended처럼 깨운다 */
      if ((ac.state === 'suspended' || ac.state === 'interrupted') && Date.now() - resumeT > 800) {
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
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 모든 tone이
         connect(null)에서 던졌다. 실패로 기록해 재시도 폭주도 막는다 */
      ac = null; master = null; limiter = null; sfxBus = null; musBus = null; drvBus = null; acFailed = true;
      return null;
    }
    return ac;
  }

  /* 마스터 음량을 부드럽게 램핑한다 — 소리 토글·탭 숨김/복귀에서 순간
     단전으로 '툭' 끊기지 않게. cancelAndHoldAtTime이 있으면 램프 중간값에서
     이어 가고, 없으면 cancelScheduledValues+setValueAtTime으로 대신한다. */
  function masterGainTo(v, sec) {
    if (!master || !ac) return;
    var t = ac.currentTime, g = master.gain, to = Math.max(0.0001, v);
    try {
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else { g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); }
      g.setTargetAtTime(to, t, Math.max(0.008, (sec || 0.05) / 3));
    } catch (e) { try { g.value = to; } catch (e2) {} }
  }

  /* --------------------------------------------------------- 효과음 한 음 */
  function tone(o) {
    if (!enabled) return;
    var c = ensure(); if (!c || vS >= MAXS) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + extraDelay + (o.delay || 0);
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
    if (!enabled) return;
    var c = ensure(); if (!c || vS >= MAXS) return;
    var t0 = o.at !== undefined ? o.at : c.currentTime + extraDelay + (o.delay || 0);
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
    if (!ac || !enabled || vM >= MAXM) return;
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
    if (!ac || !enabled || vM >= MAXM) return;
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
    on: false, paused: false, drive: false, hidden: false, step: 0, li: 0, next: 0, timer: 0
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
    if (!c || !bg.on || bg.paused || !enabled || bg.hidden) return;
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
    driveOn(bg.drive);
  }

  function stopMusic(fast) {
    if (bg.key) bg.last = bg.key;
    bg.key = null; bg.conf = null; bg.pendingKey = null;
    if (bg.timer) { try { global.clearInterval(bg.timer); } catch (e) {} bg.timer = 0; }
    bg.on = false;
    fadeMus(0.0001, fast ? 0.1 : 0.45);
  }

  /* 화면 이름(title/intro · play · clear · report)을 그대로 받아 음악을 고른다 */
  function music(name) {
    var key = (name === 'play') ? 'play' : (name === 'clear' ? 'clear'
      : ((name === 'title' || name === 'intro') ? 'title' : 'off'));
    if (key === 'off') { stopMusic(); return; }
    if (!enabled) { bg.pendingKey = key; return; }
    var c = ensure();
    if (!c || c.state !== 'running') { bg.pendingKey = key; return; }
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

  function driveOn(on) {
    bg.drive = !!on;
    if (!ac || !drvBus) return;
    var t = ac.currentTime;
    try {
      drvBus.gain.cancelScheduledValues(t);
      drvBus.gain.setValueAtTime(drvBus.gain.value, t);
      drvBus.gain.linearRampToValueAtTime(on ? 1 : 0, t + 0.5);
    } catch (e) {}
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
      if (!bg.hidden) masterGainTo(CONF.master, 0.05);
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

  function toggleEnabled() { return setEnabled(!enabled); }

  /* 첫 터치·클릭·키 입력에서 AudioContext를 깨우고, 그때 시작하려던 음악을 시작한다.
     터치 기기는 pointerdown만으로 활성화가 안 잡히는 경우가 있어 pointerup·touchend·click도 듣는다. */
  function arm() {
    armed = true;
    var c = ensure();
    if (!c || !enabled) return;
    var k = bg.pendingKey;
    if (!k) return;
    if (c.state !== 'running') return;
    startScene(k);
  }

  function unlock() { armed = true; ensure(); arm(); }

  /* 상태 점검용 — 소리 크기나 화면에는 영향이 없다 */
  function debugState() {
    return {
      ac: ac ? ac.state : null,
      enabled: enabled,
      scene: bg.key,
      on: bg.on,
      paused: bg.paused,
      hidden: bg.hidden,
      drive: bg.drive,
      level: musBus ? Math.round(musBus.gain.value * 1000) / 1000 : null,
      master: master ? Math.round(master.gain.value * 1000) / 1000 : null,
      voices: vS,
      musicVoices: vM
    };
  }

  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
    try { global.addEventListener(ev, arm, { passive: true }); }
    catch (e) { global.addEventListener(ev, arm, false); }
  });

  if (global.document && global.document.addEventListener) {
    global.document.addEventListener('visibilitychange', function () {
      if (global.document.hidden) {
        /* 탭을 벗어나면 소리를 접는다 — 램프다운 뒤 suspend로 오디오 스레드를 멈춰
           배경 탭에서 소리가 새지 않게 한다 */
        bg.hidden = true;
        if (bg.on) fadeMus(0.0001, 0.1);
        masterGainTo(0.0001, 0.03);
        try { if (ac && ac.state === 'running' && ac.suspend) { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } } catch (e) {}
      } else {
        bg.hidden = false;
        try {
          if (ac && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
            var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {});
          }
        } catch (e) {}
        if (enabled) masterGainTo(CONF.master, 0.08);
        if (bg.on) { if (!bg.paused) fadeMus(CONF.level, 0.35); }
        else if (bg.pendingKey && enabled) arm();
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
  var SFX = {
    unlock: core.unlock,
    enabled: core.enabled,
    setEnabled: core.setEnabled,
    toggle: function () {
      var on = !enabled;
      /* 켜기 직후에는 AudioContext가 게이트를 통과해야 하므로 armed를 먼저 올린다 */
      if (on) armed = true;
      core.setEnabled(on);
      /* 방금 켠 클릭음은 마스터 램프가 올라온 뒤(70ms)에 — 램프 중 잘린 소리가 나지 않게 */
      if (on) { ensure(); arm(); SFX.play('click', { delay: 0.07 }); }
      return on;
    },
    music: core.music,
    pauseMusic: core.pauseMusic,
    tension: core.tension,
    state: core.state,

    play: function (name, opt) {
      if (!enabled || bg.hidden) return;
      opt = opt || {};
      extraDelay = (isFinite(opt.delay) && opt.delay > 0) ? Math.min(0.4, opt.delay) : 0;
      var combo = opt.combo || 0;
      /* 콤보가 쌓일수록 반음씩 올라가는 음높이 */
      var hp = Math.pow(2, Math.min(10, Math.max(0, combo - 1)) / 12);
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 700, dur: 0.045, gain: 0.04 });
          break;
        case 'start':
          [392, 523.25, 659.25].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.24, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'step':
          noise({ dur: 0.05, gain: 0.022, freq: 900 + Math.random() * 500, q: 0.8, pow: 2.6 });
          break;
        case 'pick':
          /* 자원 획득 — 짧은 유리 종소리, 콤보·연속 획득에서 음이 올라간다 */
          tone({ type: 'sine', freq: (1180 + (opt.n || 0) * 70) * hp, slide: 1720 * hp, dur: 0.09, gain: 0.045 });
          tone({ type: 'triangle', freq: 2200 * hp, dur: 0.06, gain: 0.018, delay: 0.02 });
          break;
        case 'gauge':
          tone({ type: 'triangle', freq: 520, dur: 0.04, gain: 0.016 });
          break;
        case 'hammer':
          /* 망치질 — 둔탁 + 나무 틱 */
          noise({ dur: 0.07, gain: 0.10, freq: 480, q: 0.7, pow: 2.0 });
          tone({ type: 'square', freq: 190, slide: 120, dur: 0.07, gain: 0.035 });
          break;
        case 'build':
          /* 다각형 완성 — 망치 세 번 + 상승 아르페지오 */
          [0, 0.09, 0.18].forEach(function (d) {
            noise({ dur: 0.06, gain: 0.09, freq: 520, q: 0.7, pow: 2.0, delay: d });
            tone({ type: 'square', freq: 200, slide: 130, dur: 0.06, gain: 0.03, delay: d });
          });
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f * hp, dur: 0.2, gain: 0.05, delay: 0.24 + i * 0.07 });
          });
          break;
        case 'correct':
          tone({ type: 'triangle', freq: 784 * hp, dur: 0.12, gain: 0.05 });
          tone({ type: 'sine', freq: 1046.5 * hp, dur: 0.18, gain: 0.045, delay: 0.07 });
          if (combo > 1) tone({ type: 'sine', freq: 1568 * hp, dur: 0.14, gain: 0.016, delay: 0.02 });
          break;
        case 'milestone':
          var mb = 587.33 * Math.pow(2, Math.min(6, Math.floor((combo || 5) / 5)) / 12);
          [0, 4, 7, 12].forEach(function (s, i) {
            tone({ type: 'triangle', freq: mb * Math.pow(2, s / 12), dur: 0.24, gain: 0.05, delay: i * 0.06 });
          });
          tone({ type: 'sine', freq: mb * 4, dur: 0.5, gain: 0.02, delay: 0.18 });
          break;
        case 'wrong':
          /* 삐끗 — 낮게 가라앉는 두 음 */
          tone({ type: 'sawtooth', freq: 300, slide: 170, dur: 0.2, gain: 0.05 });
          tone({ type: 'sine', freq: 140, slide: 90, dur: 0.28, gain: 0.07, delay: 0.04 });
          noise({ dur: 0.18, gain: 0.05, freq: 420, q: 0.6, pow: 1.6 });
          break;
        case 'lowres':
          tone({ type: 'triangle', freq: 300, dur: 0.07, gain: 0.04 });
          tone({ type: 'triangle', freq: 240, dur: 0.1, gain: 0.04, delay: 0.08 });
          break;
        case 'slime':
          tone({ type: 'sine', freq: 260, slide: 420, dur: 0.1, gain: 0.03 });
          break;
        case 'squash':
          tone({ type: 'sine', freq: 420, slide: 120, dur: 0.16, gain: 0.07 });
          noise({ dur: 0.12, gain: 0.07, freq: 900, q: 1.0, pow: 2.0 });
          break;
        case 'bolt':
          tone({ type: 'square', freq: 1500, slide: 900, dur: 0.04, gain: 0.013 });
          break;
        case 'zap':
          tone({ type: 'sawtooth', freq: 900, slide: 260, dur: 0.07, gain: 0.016 });
          noise({ dur: 0.05, gain: 0.02, freq: 3000, q: 2.0 });
          break;
        case 'hurt':
          noise({ dur: 0.2, gain: 0.09, freq: 600, q: 0.6 });
          tone({ type: 'sawtooth', freq: 240, slide: 80, dur: 0.24, gain: 0.05 });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.11, gain: 0.032, delay: i * 0.06 });
          });
          driveOn(true);
          break;
        case 'feverOff':
          tone({ type: 'triangle', freq: 760, slide: 430, dur: 0.22, gain: 0.032 });
          tone({ type: 'sine', freq: 380, dur: 0.26, gain: 0.018, delay: 0.08 });
          driveOn(false);
          break;
        case 'bossSpawn':
          tone({ type: 'sawtooth', freq: 90, slide: 60, dur: 0.8, gain: 0.09 });
          noise({ dur: 0.7, gain: 0.1, freq: 300, q: 0.5, pow: 1.2 });
          driveOn(true);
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
          driveOn(false);
          duck(0.45, 0.7);
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.05, delay: i * 0.1 });
          });
          driveOn(false);
          duck(0.5, 0.9);
          break;
        case 'record':
          [0, 2, 4, 7, 9, 12].forEach(function (s, i) {
            tone({ type: 'triangle', freq: 523.25 * Math.pow(2, s / 12), dur: 0.30, gain: 0.045, delay: i * 0.07 });
          });
          noise({ dur: 0.5, gain: 0.03, freq: 4200, q: 1.2, delay: 0.3 });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1200, dur: 0.03, gain: 0.02 });
          break;
        case 'final':
          tone({ type: 'square', freq: 1760, dur: 0.07, gain: 0.032 });
          tone({ type: 'square', freq: 1320, dur: 0.07, gain: 0.028, delay: 0.1 });
          tone({ type: 'sine', freq: 880, dur: 0.1, gain: 0.03, delay: 0.2 });
          break;
        default:
          break;
      }
      extraDelay = 0;
    }
  };

  global.SFX6 = SFX;
})(window);
