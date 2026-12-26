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

  /* 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 첫 로드·허브 '바로 도전'
     (?mode=ta 등)에서 BGM을 바로 켜려다 브라우저 자동재생 경고가 콘솔에 찍히던 것을 막는다.
     첫 터치·키 입력·unlock()·소리 토글에서 armed가 켜지고, 그때 실제 오디오가 준비된다. */
  var armed = false;
  var acFailed = false;   /* 생성 실패를 매 효과음마다 재시도하지 않는다 */
  var MASTER_V = 0.42;    /* 켜짐일 때의 마스터 음량 */

  function ensure() {
    /* armed만으로는 부족하다 — 터치 기기에서는 pointerdown·touchstart 시점에
       아직 사용자 활성화가 잡히지 않아(활성화는 touchend·pointerup에서)
       그 자리에서 AudioContext를 만들면 자동재생 경고가 찍힌다.
       브라우저가 userActivation을 알려 주면 실제 활성화 뒤에만 만들고,
       모르는 브라우저(Safari 구버전)는 armed만으로 진행한다. */
    if (!armed || acFailed) return null;
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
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
      master.gain.value = enabled ? MASTER_V : 0.0001;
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
    } catch (e) {
      /* 부분 초기화 롤백 — ac만 남고 master가 null이면 이후 모든 tone이
         connect(null)에서 던졌다. 실패로 기록해 재시도 폭주도 막는다 */
      ac = null; master = null; limiter = null; bgmGain = null; voices = 0; acFailed = true;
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
    var counted = false;
    try {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + ((isFinite(o.attack) && o.attack > 0) ? o.attack : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.dst || master);
    voices++; counted = true;
    osc.onended = function () {
      voices = Math.max(0, voices - 1);
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
    osc.start(t0); osc.stop(t0 + dur + 0.04);
    } catch (e) {
      /* voices++ 전에 던졌으면 빼지 않는다 — 살아 있는 보이스를 과소계상해
         상한(MAX_VOICES)이 뚫리던 것을 막는다 */
      if (counted) voices = Math.max(0, voices - 1);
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
    var ngain = (o.gain === undefined || !isFinite(o.gain) || o.gain < 0) ? 0.16 : o.gain;
    if (!o.dst) ngain *= sfxScale;
    var countedN = false;
    /* 노이즈는 버퍼 첫 샘플부터 최대 진폭이라 그대로 틀면 '틱' 클릭이 난다.
       6ms 페이드인으로 시작 클릭만 지우고 질감(버퍼 감쇠)은 그대로 둔다. */
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, ngain), t0 + Math.min(0.006, dur * 0.25));
    src.connect(f); f.connect(g); g.connect(o.dst || master);
    voices++; countedN = true;
    src.onended = function () {
      voices = Math.max(0, voices - 1);
      try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {}
    };
    src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) { if (countedN) voices = Math.max(0, voices - 1); }
  }

  /* ==========================================================================
     BGM — Web Audio로 직접 만드는 가벼운 아케이드 루프 (외부 음원 없음)
     · 4/4 한 마디 = 8분음표 8스텝, 4마디 진행을 25ms 룩어헤드로 미리 예약
     · SFX보다 확실히 낮은 음량이라 교실에서도 말소리·효과음을 가리지 않는다
     · 장면(title · main · boss · bossEnrage · result)에 따라 템포·조성·음색이 바뀐다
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

  var BGM = { want: 'off', track: '', timer: null, step: 0, next: 0, hidden: false, hold: false, fever: false };

  function bgmSpec(track) {
    var b = MUSIC.tempo;
    if (track === 'boss') return { bpm: Math.round(b * 1.12), prog: MUSIC.boss, level: 0.18, kick: 1, hat: 1, bass8: 1, pad: 0.8, drone: 1, droneGain: 0.012, sparse: 0 };
    /* 분노 구간 — 같은 진행을 더 빠르게, 드론·햇을 키워 압박만 올린다 */
    if (track === 'bossEnrage') return { bpm: Math.round(b * 1.24), prog: MUSIC.boss, level: 0.19, kick: 1, hat: 2, bass8: 1, pad: 0.65, drone: 1, droneGain: 0.021, sparse: 0 };
    if (track === 'title') return { bpm: Math.round(b * 0.86), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 1 };
    if (track === 'result') return { bpm: Math.round(b * 0.95), prog: MUSIC.prog, level: 0.16, kick: 0, hat: 0, bass8: 0, pad: 1, drone: 0, sparse: 0 };
    return { bpm: b, prog: MUSIC.prog, level: MUSIC.level, kick: 1, hat: 1, bass8: 0, pad: 1, drone: 0, sparse: 0 };
  }

  /* 지금 트랙의 기준 음량 — 피버 중에는 살짝 올려(×1.13) 화면의 금빛
     프레임·불꽃과 함께 BGM도 한 단계 뜨겁게 들린다. 덕킹 복원도 이 값을
     기준으로 삼아야 피버가 끝나기 전에 음량이 먼저 식지 않는다. */
  function bgmBaseLevel() {
    return bgmSpec(BGM.track || 'main').level * (BGM.fever ? 1.13 : 1);
  }
  function bgmGainTo(v, sec) {
    if (!bgmGain || !ac) return;
    var t = ac.currentTime, g = bgmGain.gain, to = Math.max(0.0001, v);
    try {
      /* cancelScheduledValues+g.value는 램프 중간값을 못 읽어 음량이
         튀었다 — cancelAndHoldAtTime으로 지금 들리는 값에서 이어 간다. */
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t);
      else { g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); }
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
      if (spec.drone) tone({ at: t, dst: bgmGain, freq: mtof(base + ch[0] - 24), type: 'sawtooth', dur: barDur, gain: spec.droneGain || 0.012, attack: 0.22 });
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
      /* 스텝별 세기 윤곽 — 같은 음량으로 8분음표가 끝없이 찍히면
         기계처럼 들려 귀가 피로하다. 강박만 또렷하게, 나머지는 물러난다. */
      var vel = [1, 0.72, 0.88, 0.72, 0.95, 0.72, 0.88, 0.66][s];
      tone({ at: t, dst: bgmGain, freq: mtof(base + ch[idx] + 12 + oct), type: MUSIC.lead, dur: 0.17, gain: 0.026 * vel, attack: 0.008 });
      /* 피버 레이어 — 2·6스텝에 한 옥타브 위 반짝임을 얹는다(새 트랙으로
         갈아타지 않아 진행·템포는 그대로, 열기만 오른다) */
      if (BGM.fever && (s === 2 || s === 6)) {
        tone({ at: t, dst: bgmGain, freq: mtof(base + ch[idx] + 24), type: 'sine', dur: 0.2, gain: 0.009, attack: 0.01 });
      }
      if (s === 3) tone({ at: t + 0.001, dst: bgmGain, freq: mtof(base + ch[(idx + 2) % ch.length] + 24), type: 'sine', dur: 0.22, gain: 0.008, attack: 0.02 });
    }
    /* 퍼커션 — 아주 작게 */
    if (spec.kick && (s === 0 || (s === 4 && bar % 2 === 1))) {
      tone({ at: t, dst: bgmGain, freq: 96, slide: 48, type: 'sine', dur: 0.13, gain: 0.045 });
    }
    /* 마지막 마디 끝 스텝은 햇을 비워 루프가 숨 쉬게 한다(분노 구간 제외) */
    if (spec.hat && (s % 2 === 1 || spec.hat > 1) && !(bar === bars - 1 && s === 7 && spec.hat < 2)) {
      noise({ at: t, dst: bgmGain, dur: 0.03, gain: (s % 2 === 1 ? 0.006 : 0.0035) * (BGM.fever ? 1.5 : 1), freq: 6200, q: 0.7, pow: 2.6 });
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
    if (was && BGM.track === track) { duckReset(); bgmGainTo(bgmBaseLevel(), 0.5); return; }
    BGM.track = track;
    BGM.step = 0;
    BGM.next = c.currentTime + (was ? 0.12 : 0.08);
    duckReset(); /* 장면이 바뀌면 이전 장면의 덕킹 복원이 새 음량을 덮지 않게 */
    bgmGainTo(bgmBaseLevel(), was ? 0.3 : 0.7);
    if (!BGM.timer) BGM.timer = setInterval(bgmTick, 30);
  }

  function bgmStop(sec) {
    if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
    duckReset();
    bgmGainTo(0.0001, sec === undefined ? 0.28 : sec);
  }

  /* 장면 전환 — 'title' | 'main' | 'boss' | 'bossEnrage' | 'result' | 'pause' | 'resume' | 'off' */
  function bgmScene(scene) {
    try { bgmSceneInner(scene); } catch (e) { /* 오디오 전환 실패가 화면 전환을 막지 않게 */ }
  }
  function bgmSceneInner(scene) {
    if (scene === 'off') { BGM.want = 'off'; BGM.hold = false; BGM.fever = false; bgmStop(0.3); return; }
    if (scene === 'pause') { BGM.hold = true; bgmStop(0.16); return; }
    if (scene === 'resume') {
      BGM.hold = false;
      if (!BGM.want || BGM.want === 'off' || BGM.want === 'pause') BGM.want = 'main';
      bgmStart(BGM.want);
      return;
    }
    if (scene === 'play') scene = 'main';
    if (scene === 'title' || scene === 'result') BGM.fever = false;
    BGM.want = scene;
    BGM.hold = false;
    if (!enabled) return;
    bgmStart(scene);
  }

  /* 첫 터치·클릭·키 입력에서 오디오 잠금을 확실히 푼다 — 터치 기기에서는
     touchstart·pointerdown만으로는 사용자 활성화가 안 잡히는 경우가 있어
     touchend·pointerup·click도 함께 듣는다. */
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
        /* 탭을 벗어나면 소리를 접는다 — 램프다운 뒤 suspend로 오디오 스레드를 멈춰
           배경 탭에서 소리가 새지 않게 한다 */
        BGM.hidden = true; bgmStop(0.12);
        masterGainTo(0.0001, 0.03);
        try { if (ac && ac.state === 'running' && ac.suspend) { var sp = ac.suspend(); if (sp && sp.catch) sp.catch(function () {}); } } catch (e) {}
      } else {
        BGM.hidden = false;
        try {
          if (ac && (ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
            var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {});
          }
        } catch (e) {}
        if (enabled) masterGainTo(MASTER_V, 0.08);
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
  var duck = { ratio: 1, until: 0 }; /* 진행 중인 덕킹 — 약한 덕킹이 강한 덕킹을 풀지 않게 */
  var melDelay = 0; /* 임팩트(화면과 동시)는 두고 선율층만 뒤로 미루는 지연 */
  var lastFeverEndAt = -1e9;
  var COOL = {
    /* grab 200: 탭 한 번에 pointerdown·pointerup 선택이 겹쳐 두 번 울리던 것 방지.
       wrong 600: 틀린 합체는 반동 280ms 뒤 badHit이 다시 울리려 해, 타이머가
       조금만 늦어도 오답음이 카드와 함께 반복됐다(다음 오답은 카드+카운트다운 뒤라 안전). */
    click: 50, grab: 200, pass: 160, tick: 380, bullet: 85, snap: 90, pan: 120,
    panHover: 140, settle: 300, feverWarn: 1400,
    balance: 200, combo: 120, correct: 150, serve: 250, wrong: 600, hurt: 400,
    miss: 500, timeout: 500, wrongCard: 500, fever: 900, feverEnd: 900,
    upgrade: 900, clear: 700, countdown: 320, bossHit: 160, bossDown: 900, bossLand: 500, bossEnrage: 900, start: 400
  };
  var SMALL = { click: 1, grab: 1, pass: 1, tick: 1, bullet: 1, snap: 1, pan: 1, panHover: 1, settle: 1, combo: 1 };

  function nowMs() {
    return (global.performance && performance.now) ? performance.now() : Date.now();
  }
  function ago(name, now) { return lastAt[name] === undefined ? 1e9 : now - lastAt[name]; }

  function duckReset() {
    duck.ratio = 1; duck.until = 0;
    clearTimeout(duckTimer); duckTimer = 0;
  }
  function duckRestoreSoon() {
    clearTimeout(duckTimer);
    var ms = Math.max(0, (duck.until - (ac ? ac.currentTime : 0)) * 1000);
    duckTimer = setTimeout(function () {
      duck.ratio = 1; duck.until = 0;
      if (BGM.timer && !BGM.hold) bgmGainTo(bgmBaseLevel(), 0.38);
    }, ms);
  }
  /* 덕킹 우선순위 — 서빙(0.45)으로 깊이 눌린 중에 오답(0.6)이 겹치면
     예전엔 BGM이 오히려 다시 올라왔다. 강한 덕킹이 살아 있는 동안 약한
     덕킹은 깊이를 풀지 못하고, 더 길 때만 복원 시점만 늦춘다. */
  function duckBgm(ratio, holdMs) {
    if (!bgmGain || !ac || !BGM.timer || BGM.hold) return;
    var now = ac.currentTime, end = now + holdMs / 1000;
    if (now < duck.until && duck.ratio < ratio) {
      if (end > duck.until) { duck.until = end; duckRestoreSoon(); }
      return;
    }
    duck.ratio = ratio; duck.until = end;
    bgmGainTo(bgmBaseLevel() * ratio, 0.06);
    duckRestoreSoon();
  }

  var SFX = {
    unlock: function () {
      armed = true;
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
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmStop(0.05); }
      else {
        if (!BGM.hidden) masterGainTo(MASTER_V, 0.05);
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
      }
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      /* 방금 켠 클릭음은 마스터 램프가 올라온 뒤(70ms)에 — 램프 중 잘린 소리가 나지 않게 */
      if (on) { armed = true; ensure(); this.play('click', { delay: 0.07 }); }
      return on;
    },
    play: function (name, opt) {
      try { SFX._play(name, opt); } catch (e) { /* 효과음 실패가 카운트다운·서빙을 멈추지 않게 */ }
    },
    _play: function (name, opt) {
      if (!enabled || BGM.hidden) return;
      opt = opt || {};
      if (name === 'belt') name = 'pass'; /* 옛 이름 — 벨트 통과(잘 보냈어요) */
      var now = nowMs();
      if (COOL[name] && ago(name, now) < COOL[name]) return;
      /* 피버 팡파레가 콤보 상승음을 이미 품고 있어 같은 프레임 콤보는 생략 */
      if (name === 'combo' && ago('fever', now) < 180) return;
      /* 작은 소리는 보이스가 붐빌 때 큰 피드백에 자리를 양보한다 */
      if (SMALL[name] && voices > 24) return;

      /* 순서 배치 — 임팩트층(종 딩·폭발·카드 스윕·피격 쿵)은 화면 연출과
         같은 프레임에 두고, 선율층만 melDelay만큼 뒤로 늘어놓는다.
         예전엔 소리 전체를 미뤄 버스트·배너·흔들림보다 소리가 늦었다. */
      sfxDelay = (isFinite(opt.delay) && opt.delay > 0) ? Math.min(0.4, opt.delay) : 0;
      melDelay = 0;
      if (name === 'serve') {
        if (ago('fever', now) < 180) melDelay = 0.20;       /* 피버 스윕 뒤에 접시 아르페지오 */
        else if (ago('combo', now) < 180) melDelay = 0.09;  /* 콤보 음 뒤에 아르페지오 */
      } else if (name === 'upgrade') {
        melDelay = ago('fever', now) < 400 ? 0.54 : (ago('serve', now) < 400 ? 0.34 : 0);
      } else if (name === 'wrongCard') {
        if (ago('wrong', now) < 900 || ago('timeout', now) < 900 || ago('hurt', now) < 900) melDelay = 0.30;
      } else if (name === 'bossHit') {
        melDelay = ago('upgrade', now) < 500 ? 0.58 : (ago('serve', now) < 400 ? 0.14 : 0);
      } else if (name === 'bossDown' && ago('bossHit', now) < 600) {
        melDelay = ago('upgrade', now) < 500 ? 0.78 : 0.18;
      }
      /* hurt·bossEnrage는 미루지 않는다 — 하트 감소·분노 배너와 같은 순간이다 */

      /* 반복 감쇠 — 작은 소리가 몰리면 단계적으로 작아진다 (최소 55%) */
      sfxScale = 1;
      if (SMALL[name]) {
        var rep = repAt[name];
        if (rep && now - rep.t < 1100) rep.n++;
        else rep = repAt[name] = { t: now, n: 1 };
        rep.t = now;
        sfxScale = Math.max(0.55, 1 - 0.10 * (rep.n - 1));
      }

      /* 오답이 짧은 간격으로 반복되면 살짝 눌러 준다 — 같은 실수를 연달아
         짚는 구간에서 벌점음이 귀를 때리지 않게(방향은 그대로 들린다) */
      if (name === 'wrong' && ago('wrong', now) > 600 && ago('wrong', now) < 7000) sfxScale = 0.82;
      if (name === 'fever') BGM.fever = true;
      if ((name === 'feverEnd' || name === 'wrong' || name === 'miss' || name === 'timeout' ||
           name === 'clear' || name === 'bossDown') && BGM.fever) {
        BGM.fever = false; lastFeverEndAt = now;
        if (name === 'feverEnd' && BGM.timer && !BGM.hold && !(ac && ac.currentTime < duck.until)) bgmGainTo(bgmBaseLevel(), 0.6);
      }
      lastAt[name] = now;
      if (name === 'bossEnrage') duckBgm(0.4, 850);
      else if (name === 'bossLand') duckBgm(0.6, 420);
      else if (name === 'serve' || name === 'fever' || name === 'bossDown') duckBgm(0.45, 650);
      else if (name === 'upgrade' || name === 'clear') duckBgm(0.42, 1150);
      else if (name === 'wrong' || name === 'miss' || name === 'timeout') duckBgm(0.6, 500);
      else if (name === 'merge') duckBgm(0.72, 450);
      else if (name === 'balance') duckBgm(0.78, 420);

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
            /* 담기 비행(opt.fly초) — 칩이 포물선으로 날아가는 동안 바람결이
               따라가고 서빙 종 직전에 잦아든다. 예전엔 집는 소리 뒤 0.42초가
               무음이라 비행이 화면에서만 일어났다. */
            if (isFinite(opt.fly) && opt.fly > 0.1) {
              noise({ dur: opt.fly * 0.85, gain: 0.013, freq: 820, q: 0.8, pow: 1.7, delay: 0.03 });
              tone({ type: 'sine', freq: 690, slide: 1150, dur: opt.fly * 0.72, gain: 0.011, delay: 0.04 });
            }
            break;
          }
          case 'snap': case 'merge': {
            /* 합체 동기 — 두 항 고스트가 중심으로 빨려 들어가는 동안
               (mergeFx 수렴 ≈0.15초, RM 0.05초) 흡입 바람결이 차오르고,
               닿는 순간(opt.contact)에야 '톡' 붙는 소리가 난다.
               예전엔 놓는 순간 소리가 먼저 나고 항은 한참 뒤에 만났다.
               연속 합체(chain)는 반음씩 올라 흐름이 들린다. */
            var ct = (isFinite(opt.contact) && opt.contact >= 0) ? opt.contact : 0.15;
            var chn = Math.max(0, Math.min(3, (isFinite(opt.chain) ? opt.chain : 1) - 1));
            var cpf = Math.pow(2, chn / 12);
            if (ct > 0.03) {
              noise({ dur: ct + 0.04, gain: 0.011, freq: 760, q: 0.9, pow: 1.5 });
              tone({ type: 'sine', freq: 520 * cpf, slide: 860 * cpf, dur: ct, gain: 0.009 });
            }
            if (name === 'snap') {
              tone({ type: 'triangle', freq: 620 * cpf, slide: 980 * cpf, dur: 0.07, gain: 0.05, delay: ct });
              tone({ type: 'sine', freq: 1320 * cpf, dur: 0.12, gain: 0.032, delay: ct + 0.05 });
              noise({ dur: 0.05, gain: 0.02, freq: 2600, q: 1.6, delay: ct });
            } else {
              tone({ type: 'sine', freq: 330 * cpf, dur: 0.22, gain: 0.03, delay: ct });
              [660, 880, 1170].forEach(function (f, i) {
                tone({ type: 'triangle', freq: f * cpf, dur: 0.16, gain: 0.042, delay: ct + i * 0.05 });
              });
              noise({ dur: 0.07, gain: 0.022, freq: 2400, q: 1.4, delay: ct });
            }
            break;
          }
          case 'panHover':
            /* 접시에 올라타는 순간 — 합체 스냅과 구분되는 아주 작은 톡.
               드래그 중 경계를 오가도 피로하지 않게 최소 음량·반복 감쇠. */
            tone({ type: 'triangle', freq: 1174.66, dur: 0.035, gain: 0.012 });
            break;
          case 'settle': {
            /* 저울 균형 회복 — 수평계가 초록으로 멈추는 프레임과 동시.
               흘려보내기(pass) 바람결과 헷갈리지 않는 맑은 두 음, 단계마다 상승. */
            var stf = Math.pow(2, Math.max(0, Math.min(4, (isFinite(opt.n) ? opt.n : 1) - 1)) / 12);
            tone({ type: 'sine', freq: 880 * stf, dur: 0.11, gain: 0.014 });
            tone({ type: 'sine', freq: 1318.51 * stf, dur: 0.14, gain: 0.009, delay: 0.045 });
            break;
          }
          case 'serve':
            /* 서빙 — 카운터 종(딩) + 접시 아르페지오. 피버(상승 스윕)·
               업그레이드(화음 팡파레)와 음색·리듬으로 구분한다. */
            /* 종 딩은 오븐 버스트·코인 출발과 같은 프레임, 아르페지오만
               피버/콤보 뒤로 물러난다(melDelay) */
            tone({ type: 'sine', freq: 1567.98, dur: 0.34, gain: 0.03 });
            tone({ type: 'sine', freq: 3135.96, dur: 0.16, gain: 0.008 });
            [659.25, 783.99, 1046.5].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.2, gain: 0.036, delay: melDelay + 0.05 + i * 0.055 });
            });
            tone({ type: 'sine', freq: 2093, dur: 0.26, gain: 0.013, delay: melDelay + 0.24 });
            break;
          case 'oven':
            noise({ dur: 0.3, gain: 0.05, freq: 900, q: 0.5, pow: 1.5 });
            break;
          case 'bullet': {
            /* 역연산 칩 3박자 동기 — 화면 타임라인(분리 22%→비행 56%→
               호버·착지 22%, 전체 opt.dur초)을 그대로 탄다.
               분리 팝 → 비행 바람결 → 호버 틱, 착지 쿵은 pan이 맡는다.
               예전엔 발사 순간 0.05초 잽 뒤 0.4초가 무음이었다. */
            var bd = (isFinite(opt.dur) && opt.dur > 0.08) ? opt.dur : 0.46;
            tone({ type: 'triangle', freq: 880, slide: 660, dur: 0.05, gain: 0.02 });
            tone({ type: 'triangle', freq: 660, slide: 880, dur: 0.05, gain: 0.016, delay: bd * 0.10 });
            noise({ dur: bd * 0.52, gain: 0.009, freq: 1250, q: 0.9, pow: 1.6, delay: bd * 0.24 });
            tone({ type: 'sine', freq: 540, slide: 920, dur: bd * 0.54, gain: 0.010, delay: bd * 0.22 });
            tone({ type: 'sine', freq: 1567.98, dur: 0.04, gain: 0.008, delay: bd * 0.78 });
            break;
          }
          case 'pan': {
            /* 접시 착지 — 단계(opt.n)가 쌓일수록 반음씩 올라 진행이 들리고,
               접시가 가장 깊이 눌리는 순간(dip 바닥 ≈0.12초)에 낮은 삐걱이
               한 번 더 얹혀 무게감이 화면과 맞는다 */
            var ppf = Math.pow(2, Math.max(0, Math.min(4, (isFinite(opt.n) ? opt.n : 1) - 1)) / 12);
            noise({ dur: 0.14, gain: 0.045, freq: 1500 * ppf, q: 2.2 });
            tone({ type: 'triangle', freq: 380 * ppf, slide: 300 * ppf, dur: 0.2, gain: 0.034 });
            tone({ type: 'sine', freq: 242 * ppf, slide: 182 * ppf, dur: 0.18, gain: 0.013, delay: 0.12 });
            break;
          }
          case 'balance':
            /* 균형 차임은 착지 쿵(pan)과 겹치지 않게 dip 바닥(0.12초)에
               시작해 식 모핑이 열리는 동안 오르고, correct(0.42초)가 받는다 */
            tone({ type: 'sine', freq: 523.25, dur: 0.16, gain: 0.036, delay: 0.12 });
            tone({ type: 'sine', freq: 659.25, dur: 0.18, gain: 0.030, delay: 0.26 });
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
            /* 종이 스윕은 카드가 뜨는 프레임과 동시, '똑'은 오답 선율이
               가라앉은 뒤(melDelay)에 — 예전엔 카드보다 소리가 0.24초 늦었다 */
            noise({ dur: 0.09, gain: 0.018, freq: 2400, q: 0.9, pow: 2.4 });
            var kd = melDelay > 0 ? melDelay : 0.06;
            tone({ type: 'sine', freq: 523.25, slide: 392, dur: 0.1, gain: 0.024, delay: kd });
            tone({ type: 'sine', freq: 783.99, dur: 0.14, gain: 0.011, delay: kd + 0.09 });
            break;
          case 'bounce':
            tone({ type: 'triangle', freq: 420, slide: 620, dur: 0.1, gain: 0.03 });
            break;
          case 'hurt':
            /* 하트 감소 — 낮은 쿵 하나만. 오답 선율과 겹쳐도 찢어지지 않게. */
            tone({ type: 'sine', freq: 164.81, slide: 82.41, dur: 0.24, gain: 0.052 });
            noise({ dur: 0.16, gain: 0.03, freq: 420, q: 0.5, filter: 'lowpass', pow: 1.8 });
            break;
          case 'fever': {
            /* 피버 진입 — 상승 스윕 + 빠른 네 음 + 반짝임. 사각파를 빼
               서빙 종보다 크되 거칠지 않게, 방향은 위로 분명히.
               방금 꺼졌다 다시 켜지는 재진입(5초 안)은 팡파레를 줄여
               매 서빙마다 같은 축포가 터지는 피로를 막는다. */
            var fv = (now - lastFeverEndAt < 5000) ? 0.68 : 1;
            tone({ type: 'sine', freq: 659.25, slide: 1318.51, dur: 0.3, gain: 0.03 * fv });
            [880, 1108.73, 1318.51, 1760].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.16, gain: 0.04 * fv, delay: 0.04 + i * 0.055 });
            });
            if (fv === 1) noise({ dur: 0.3, gain: 0.013, freq: 5400, q: 0.8, pow: 2.0, delay: 0.1 });
            tone({ type: 'sine', freq: 2637.02, dur: 0.24, gain: 0.012 * fv, delay: 0.26 });
            break;
          }
          case 'feverWarn':
            /* 피버 종료 예고 — 배지가 깜빡이기 시작하는 순간(남은 1.5초)
               부터 0.5초 간격으로 아주 작게 내려가는 틱 셋, feverEnd의
               하강 두 음으로 이어진다. 갑자기 꺼지는 느낌을 없앤다. */
            [1567.98, 1318.51, 1046.5].forEach(function (f, i) {
              tone({ type: 'sine', freq: f, dur: 0.05, gain: 0.008, delay: i * 0.5 });
            });
            break;
          case 'feverEnd':
            /* 피버 종료 — 조용히 내려앉는 두 음 (진입 팡파레의 반대 방향) */
            tone({ type: 'triangle', freq: 880, dur: 0.12, gain: 0.02 });
            tone({ type: 'triangle', freq: 659.25, dur: 0.18, gain: 0.018, delay: 0.1 });
            break;
          case 'upgrade':
            /* 공방 업그레이드 — 화음을 두 번 쌓는 팡파레 + 동전 반짝임.
               스테이지 클리어(한 줄 상승 선율)와 리듬으로 구분한다. */
            /* 동전 반짝임은 색종이·토스트와 같은 프레임, 팡파레 화음만
               서빙/피버 선율 뒤로 물러난다(melDelay) */
            tone({ type: 'sine', freq: 2093, dur: 0.14, gain: 0.014, delay: 0.02 });
            tone({ type: 'sine', freq: 2637.02, dur: 0.16, gain: 0.011, delay: 0.09 });
            tone({ type: 'triangle', freq: 261.63, dur: 0.5, gain: 0.03, delay: melDelay });
            [523.25, 659.25, 783.99].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.04, delay: melDelay + i * 0.03 });
            });
            [1046.5, 1318.51].forEach(function (f) {
              tone({ type: 'triangle', freq: f, dur: 0.44, gain: 0.038, delay: melDelay + 0.24 });
            });
            tone({ type: 'sine', freq: 1567.98, dur: 0.2, gain: 0.016, delay: melDelay + 0.36 });
            tone({ type: 'sine', freq: 2093, dur: 0.28, gain: 0.014, delay: melDelay + 0.46 });
            break;
          case 'bossSpawn':
            /* 낙하 예고 — 낮은 맥박이 세 번 조여들고, 착지는 bossLand가 맡는다 */
            tone({ type: 'sawtooth', freq: 90, slide: 60, dur: 0.8, gain: 0.05 });
            noise({ dur: 0.7, gain: 0.045, freq: 300, q: 0.5, pow: 1.2 });
            [0, 0.38, 0.72].forEach(function (d, i) {
              tone({ type: 'sine', freq: 74 + i * 14, slide: 48, dur: 0.22, gain: 0.05 + i * 0.018, delay: d });
            });
            break;
          case 'bossLand':
            /* 착지 쿵 — 몸통 울림 + 먼지 */
            tone({ type: 'sine', freq: 112, slide: 40, dur: 0.38, gain: 0.10 });
            tone({ type: 'triangle', freq: 196, slide: 82, dur: 0.22, gain: 0.045 });
            noise({ dur: 0.34, gain: 0.07, freq: 260, q: 0.5, pow: 1.3 });
            break;
          case 'bossHit': {
            /* opt.n = 남은 체력 비율 — 닳을수록 낮고 무겁게, 금속성 균열음 동반 */
            var bf = isFinite(opt.n) ? Math.max(0, Math.min(1, opt.n)) : 0.5;
            var bhz = 250 + 190 * bf;
            /* 임팩트(노이즈+몸통 쿵)는 스파크·흔들림과 같은 프레임,
               금속 균열음만 서빙/업그레이드 선율 뒤로(melDelay) */
            noise({ dur: 0.16, gain: 0.065, freq: 1800, q: 1.4 });
            tone({ type: 'sine', freq: 96, slide: 52, dur: 0.20, gain: 0.05 });
            tone({ type: 'square', freq: bhz, slide: bhz * 0.44, dur: 0.19, gain: 0.042, delay: melDelay });
            tone({ type: 'triangle', freq: bhz * 2.7, slide: bhz * 1.9, dur: 0.10, gain: 0.016, delay: melDelay + 0.015 });
            break;
          }
          case 'bossEnrage':
            /* 포효 — 톱니파가 치솟고 증기가 뿜어진다 */
            tone({ type: 'sawtooth', freq: 98, slide: 208, dur: 0.58, gain: 0.062 });
            tone({ type: 'sawtooth', freq: 147, slide: 311, dur: 0.52, gain: 0.034, delay: 0.05 });
            tone({ type: 'sine', freq: 64, slide: 44, dur: 0.6, gain: 0.07 });
            noise({ dur: 0.55, gain: 0.038, freq: 3400, q: 0.6, pow: 1.1 });
            break;
          case 'bossDown':
            /* 믹서가 돌다 멈추는 하강음 위에 승리 팡파레 */
            tone({ type: 'sawtooth', freq: 430, slide: 58, dur: 0.75, gain: 0.030 });
            noise({ dur: 0.8, gain: 0.11, freq: 500, q: 0.4, pow: 1.1 });
            [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
              tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.05, delay: melDelay + 0.08 + i * 0.11 });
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
            /* 틱 — 출구 임박(낮게, 결정 재촉)과 합체 상대 걸림(opt.arm,
               높게, 붙을 수 있음)을 음높이로 구분한다 */
            tone({ type: 'triangle', freq: opt.arm ? 1318.51 : 1046.5, dur: 0.035, gain: 0.013 });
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
        melDelay = 0;
      }
    }
  };

  global.SFX3 = SFX;
})(window);
