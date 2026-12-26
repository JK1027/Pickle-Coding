/* ==========================================================================
   arcade/unit2-sign/js/audio.js — Web Audio 합성 효과음 (외부 음원 없음)
   플라즈마 블래스터·홀로그램 게이트·외계 크리처 격파·피버·모선 실드 파괴를
   오실레이터와 노이즈로 만든다.
   ========================================================================== */
(function (global) {
  'use strict';

  var ac = null, master = null, limiter = null, bgmGain = null, enabled = true, ready = false;
  /* E(심층1): SFX와 BGM 보이스를 분리한다. 종전에는 상한 34를 공유해
     착탄·처치가 몰리면 BGM 아르페지오·베이스가 상한에 밀려 박자에 구멍이
     나고, 반대로 긴 BGM 패드가 SFX 자리를 차지했다. BGM은 자기 상한
     안에서만 솎이고, SFX 우선순위(LOW 차단)는 SFX 보이스만 보고 판단한다. */
  var voices = 0, MAX_VOICES = 34;
  var bgmVoices = 0, MAX_BGM_VOICES = 18;
  var noiseBuf = null;   /* E(심층1): 공유 화이트노이즈 버퍼(아래 noise 참고) */
  var STORE = 'arcade.2.sign-survival.sound';

  try {
    var saved = localStorage.getItem(STORE);
    if (saved === '0') enabled = false;
  } catch (e) { /* 저장소를 못 쓰는 환경 */ }

  /* v13: 첫 사용자 제스처 전에는 AudioContext를 만들지 않는다 — 첫 로드·허브
     '바로 도전'(?mode=ta·?mode=endless)에서 BGM을 바로 켜려다 브라우저
     자동재생 경고가 콘솔에 찍히던 것을 막는다(3단원·6단원과 같은 규칙).
     첫 터치·키 입력·unlock()·소리 토글에서 armed가 켜지고 그때 오디오가 준비된다. */
  var armed = false;
  var acFailed = false;

  function ensure() {
    /* armed만으로는 부족하다 — 터치 기기에서는 pointerdown·touchstart 시점에
       아직 사용자 활성화가 잡히지 않아(활성화는 touchend·pointerup에서)
       그 자리에서 AudioContext를 만들면 자동재생 경고가 찍힌다.
       브라우저가 userActivation을 알려 주면 실제 활성화 뒤에만 만든다. */
    if (!armed || acFailed) return null;
    try {
      if (global.navigator && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    } catch (e0) {}
    if (ac) {
      if ((ac.state === 'suspended' || ac.state === 'interrupted') && ac.resume) {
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
      /* E(심층1): 저장된 음소거 상태로 시작하면 마스터도 닫힌 채로 만든다
         (종전에는 0.5로 열려 있어 예약음 차단이 play() 가드에만 의존했다) */
      master.gain.value = enabled ? 0.5 : 0.0001;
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
      ready = true;
    } catch (e) {
      ac = null; master = null; bgmGain = null; limiter = null; ready = false; acFailed = true;
      return null;
    }
    return ac;
  }

  /* E(심층1): 마스터 게인을 램프로 여닫는다 — 음소거·백그라운드 전환 시
     이미 예약된 지연음(파쇄 아르페지오·팝콘 연쇄 등 최대 ~0.7초)까지
     즉시 끊긴다. 종전 setEnabled(false)는 새 play()만 막고 예약분은
     그대로 울려, 교실에서 M을 눌러도 한참 소리가 났다. */
  function masterGainTo(v, sec) {
    if (!master || !ac) return;
    var t = ac.currentTime, g = master.gain, to = Math.max(0.0001, v);
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      /* setTargetAtTime — 닫을 때 30ms 안에 사실상 무음이 되고,
         열 때도 지수 램프보다 빨리 차올라 확인음이 묻히지 않는다 */
      g.setTargetAtTime(to, t, Math.max(0.008, (sec || 0.05) / 3));
    } catch (e) { try { g.value = to; } catch (e2) {} }
  }

  /* E(버그헌트): 비유한 수치가 Web Audio에 닿으면 예외가 엔진 프레임까지
     전파되고, start에서 던지면 보이스 카운터가 새어 결국 모든 효과음이
     상한에 막혔다. 입력 단계에서 유한한 값으로 묶는다. */
  function fin(v, fb) { return (typeof v === 'number' && isFinite(v)) ? v : fb; }
  function clampN(v, a, b, fb) { v = fin(v, fb); return v < a ? a : (v > b ? b : v); }

  function tone(o) {
    if (!enabled) return;
    var isBgm = !!(o.dst && bgmGain && o.dst === bgmGain);
    if (isBgm ? bgmVoices >= MAX_BGM_VOICES : voices >= MAX_VOICES) return;
    var c = ensure(); if (!c) return;
    var t0 = fin(o.at, NaN);
    if (!(t0 >= 0)) t0 = c.currentTime + clampN(o.delay, 0, 5, 0);
    var dur = clampN(o.dur, 0.01, 4, 0.12);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(clampN(o.freq, 20, 16000, 440), t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(clampN(o.slide, 30, 16000, 440), t0 + dur);
    var peak = clampN(o.gain, 0.0002, 1, 0.07);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + clampN(o.attack, 0.001, dur, 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var dest = o.dst || master;
    if (o.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      p.connect(dest);
      dest = p;
    }
    osc.connect(g); g.connect(dest);
    if (isBgm) bgmVoices++; else voices++;
    var counted = true;
    osc.onended = function () {
      if (!counted) return; counted = false;
      if (isBgm) bgmVoices = Math.max(0, bgmVoices - 1);
      else voices = Math.max(0, voices - 1);
    };
    try { osc.start(t0); osc.stop(t0 + dur + 0.04); }
    catch (e) { osc.onended(); }  /* E(버그헌트): 시작 실패 시 보이스 반환 */
  }

  function noise(o) {
    if (!enabled) return;
    /* E(타격 동기화): 노이즈도 보이스 상한에 포함한다 — 기존에는 tone만 세어
       착탄 노이즈가 무제한으로 쌓여 모바일에서 찢어짐·부하가 됐다.
       E(심층1): BGM 햇은 BGM 보이스로 따로 센다(위 분리 참고). */
    var isBgm = !!(o.dst && bgmGain && o.dst === bgmGain);
    if (isBgm ? bgmVoices >= MAX_BGM_VOICES : voices >= MAX_VOICES) return;
    var c = ensure(); if (!c) return;
    var t0 = fin(o.at, NaN);
    if (!(t0 >= 0)) t0 = c.currentTime + clampN(o.delay, 0, 5, 0);
    var dur = clampN(o.dur, 0.01, 4, 0.18);
    /* E(심층1): 종전에는 호출마다 AudioBuffer를 새로 만들고 샘플을 전부
       채웠다(발사 박자 최대 ~24회/초 + 착탄 + BGM 햇). 할당·GC 히치가
       프레임과 발사 박자를 함께 흔들었다. 1초 공유 버퍼를 한 번만 만들어
       무작위 오프셋부터 재생하고, 기존 pow 감쇠는 게인 엔벨로프로 옮긴다
       (지수 램프가 pow 1.2~3.2 감쇠와 같은 인상을 낸다). */
    if (!noiseBuf) {
      var nlen = Math.max(1, Math.floor(c.sampleRate));
      noiseBuf = c.createBuffer(1, nlen, c.sampleRate);
      var nd = noiseBuf.getChannelData(0);
      for (var i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
    }
    var src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var filter = c.createBiquadFilter();
    filter.type = o.filter || 'bandpass';
    filter.frequency.value = clampN(o.freq, 20, 16000, 1400);
    filter.Q.value = clampN(o.q, 0.1, 20, 0.9);
    var g = c.createGain();
    var peak = clampN(o.gain, 0.0002, 1, 0.16);
    /* pow가 클수록 빨리 죽는다 — 지수 램프의 도달점을 앞당겨 근사 */
    var decayT = dur * Math.min(1, 2.4 / clampN(o.pow, 0.2, 10, 2.4));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.01, decayT));
    src.connect(filter); filter.connect(g);
    /* E(10x r4): 노이즈에도 팬을 건다 — 종전에는 tone만 팬이 있어
       명중·게이트·캡슐 소리의 몸통(노이즈)은 항상 중앙에서 울리고
       음정 성분만 좌우로 갈려, 소리 위치가 화면 착탄과 어긋났다 */
    var ndest = o.dst || master;
    if (o.pan !== undefined && c.createStereoPanner) {
      var np = c.createStereoPanner();
      np.pan.value = Math.max(-1, Math.min(1, o.pan));
      np.connect(ndest);
      ndest = np;
    }
    g.connect(ndest);
    if (isBgm) bgmVoices++; else voices++;
    var counted = true;
    src.onended = function () {
      if (!counted) return; counted = false;
      if (isBgm) bgmVoices = Math.max(0, bgmVoices - 1);
      else voices = Math.max(0, voices - 1);
    };
    try { src.start(t0, Math.random() * 0.9); src.stop(t0 + dur + 0.02); }
    catch (e) { src.onended(); }  /* E(버그헌트): 시작 실패 시 보이스 반환 */
  }

  /* ==========================================================================
     BGM — Web Audio로 직접 만드는 가벼운 아케이드 루프 (외부 음원 없음)
     · 4/4 한 마디 = 8분음표 8스텝, 4마디 진행을 25ms 룩어헤드로 미리 예약
     · SFX보다 확실히 낮은 음량이라 교실에서도 말소리·효과음을 가리지 않는다
     · 장면(title · main · boss · result)에 따라 템포·조성·음색이 바뀐다
     ========================================================================== */
  var MUSIC = {
    tempo: 132,
    root: 50,                    /* D3 — 모든 음의 기준 MIDI */
    lead: 'sawtooth',
    pad: 'triangle',
    level: 0.20,                 /* main 장면 BGM 버스 음량 — SFX보다 확실히 낮게 */
    arp: [0, 2, 1, 3, 2, 3, 1, 2],
    prog: [                      /* 4마디 진행 (root 기준 반음) — D 도리안 */
      [0, 3, 7, 10],             /* Dm7 */
      [5, 9, 12, 16],            /* G   */
      [7, 10, 14, 17],           /* Am7 */
      [0, 3, 7, 10]              /* Dm7 */
    ],
    boss: [
      [0, 3, 7, 10],
      [8, 12, 15, 19],           /* Bbmaj7 */
      [7, 11, 14, 17],           /* A7  */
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
    /* E(버그헌트): next/step이 비유한이면 비교가 전부 거짓이 돼 타이머만
       돌고 BGM이 영원히 안 울렸다 — 현재 시각부터 다시 잡는다 */
    if (!isFinite(BGM.next) || !isFinite(BGM.step)) {
      BGM.step = 0; BGM.next = ac.currentTime + 0.05;
    }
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
        BGM.hidden = true; bgmStop(0.12);
        masterGainTo(0.0001, 0.03);  /* E(심층1): 예약된 SFX도 백그라운드에서 울리지 않게 */
      } else {
        BGM.hidden = false;
        if (enabled) masterGainTo(0.5, 0.08);
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
      }
    });
  } catch (e) {}

  var SFX = {
    /* 첫 사용자 입력에서 AudioContext를 깨운다 */
    unlock: function () {
      armed = true;
      ensure();
      if (BGM.want !== 'off' && !BGM.hold && !BGM.timer) bgmStart(BGM.want);
    },
    bgm: bgmScene,
    bgmState: function () {
      return { want: BGM.want, track: BGM.track, running: !!BGM.timer, level: bgmGain ? bgmGain.gain.value : 0, ctx: ac ? ac.state : 'none', voices: voices + bgmVoices, sfxVoices: voices, bgmVoices: bgmVoices };
    },
    enabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(STORE, enabled ? '1' : '0'); } catch (e) {}
      /* E(심층1): 음소거는 마스터를 닫아 예약음까지 즉시 끊고, 해제하면
         마스터를 다시 연 뒤 BGM을 잇는다(toggle의 확인 클릭음도 들린다) */
      if (!enabled) { masterGainTo(0.0001, 0.03); bgmStop(0.05); }
      else {
        /* E(버그헌트): 탭이 숨은 동안 켜면 visibilitychange가 닫아 둔
           마스터가 다시 열려 백그라운드에서 소리가 났다 — 보이는 순간
           visibility 핸들러가 enabled를 보고 다시 연다 */
        if (!BGM.hidden) masterGainTo(0.5, 0.05);
        if (BGM.want !== 'off' && !BGM.hold) bgmStart(BGM.want);
      }
      return enabled;
    },
    toggle: function () {
      var on = !enabled;
      this.setEnabled(on);
      /* E(심층1): 마스터가 다시 열리는 동안 확인음이 묻히지 않게 살짝 늦춘다 */
      if (on) { armed = true; ensure(); this.play('click', { delay: 0.07 }); }
      return on;
    },
    play: function (name, opt) {
      opt = opt || {};
      if (!enabled || BGM.hidden) return;  /* E(버그헌트): 숨은 탭에서는 예약음도 만들지 않는다 */
      /* E(타격 동기화): 반복성 착탄·발사음 솎음 — 같은 소리가 최소 간격 안에
         다시 오면 합친다(일제 착탄·연쇄 처치가 소리 벽이 되지 않게).
         간격은 최速 박자(연사+피버 0.041초)보다 짧게 둬 박자 자체는 안 먹는다.
         또 보이스가 붐빌 때는 낮은 우선순위 소리부터 버려, 파쇄·피격·격파
         같은 중요한 소리가 상한에 밀려 사라지지 않게 자리를 남긴다 */
      var THIN = { shot: 0.03, hitTick: 0.05, gateHit: 0.05, crack: 0.05,
                   kill: 0.05, bossChip: 0.05, gatePwr: 0.06, pop: 0.04, itemGet: 0.07 };
      var LOW = { shot: 1, hitTick: 1, gateHit: 1, crack: 1, bossChip: 1 };
      /* E(10x r4): 공간 단서 공통값 — pan은 착탄 화면 위치, dist는
         0(코앞)~1(사거리 끝). 먼 명중은 작고 둔하게(고역 노이즈 감쇠)
         들려 원근이 귀로도 읽힌다. opt 없는 기존 호출은 종전과 동일 */
      var pan = Math.max(-1, Math.min(1, opt.pan || 0));
      var dist = Math.max(0, Math.min(1, opt.dist || 0));
      var dg = 1 - 0.45 * dist;
      if (LOW[name] && voices >= MAX_VOICES - 10) return;
      if (THIN[name]) {
        var c0 = ensure(); if (!c0) return;
        var now = c0.currentTime;
        if (this._thinAt && this._thinAt[name] !== undefined &&
            now - this._thinAt[name] < THIN[name]) return;
        (this._thinAt = this._thinAt || {})[name] = now;
      }
      switch (name) {
        case 'click':
          tone({ type: 'triangle', freq: 660, dur: 0.045, gain: 0.045, delay: opt.delay || 0 });
          break;
        case 'start':
          tone({ type: 'triangle', freq: 392, dur: 0.16, gain: 0.06 });
          tone({ type: 'triangle', freq: 523.25, dur: 0.2, gain: 0.06, delay: 0.1 });
          tone({ type: 'triangle', freq: 659.25, dur: 0.3, gain: 0.055, delay: 0.2 });
          break;
        case 'shot':
          /* 플라즈마 블래스터 — 짧고 경쾌한 「피유」.
             E(타격 동기화): 일제사격 한 박자에 한 번만 울리고, 탄 밀도(n)가
             늘수록 겹쳐 울리는 대신 음량만 살짝 굵어진다(상한 있음) */
          var sg = Math.min(1.7, 0.85 + 0.09 * (opt.n || 1));
          /* E(10x r4): 분대가 선 쪽에서 울리고, 연사(금빛 탄)·피버에서는
             음정이 올라가 화면의 탄 색·박자 가속과 같은 신호를 준다.
             종전에는 상태가 바뀌어도 발사음이 똑같아 가속이 귀로 안 읽혔다 */
          var hot = Math.max(0, Math.min(2, opt.hot || 0));
          var sf = 1 + hot * 0.14;
          tone({ type: 'square', freq: 1680 * sf, slide: 460 * sf, dur: 0.055, gain: 0.02 * sg, pan: pan });
          tone({ type: 'sawtooth', freq: 980 * sf, slide: 280 * sf, dur: 0.07, gain: 0.014 * sg, delay: 0.006, pan: pan });
          tone({ type: 'sine', freq: 2400 * sf, slide: 1200 * sf, dur: 0.04, gain: 0.012 * sg, pan: pan });
          noise({ dur: 0.035, gain: 0.022 * sg, freq: 4200 * sf, q: 1.8, pow: 3.2, pan: pan });
          break;
        case 'bossShot':
          tone({ type: 'sawtooth', freq: 1400, slide: 200, dur: 0.1, gain: 0.04 });
          tone({ type: 'square', freq: 700, slide: 180, dur: 0.08, gain: 0.018, delay: 0.01 });
          noise({ dur: 0.07, gain: 0.04, freq: 3600 });
          break;
        case 'kill': {
          /* 외계 크리처가 통통 터지는 소리.
             E(10x r4): 착탄 위치 팬 + 거리 감쇠, 큰 적은 낮고 굵게,
             연속 처치가 쌓일수록 음이 조금씩 올라 콤보가 귀로도 차오른다
             (상한 있어 연쇄 처치가 소리 벽·과한 고음이 되지 않는다) */
          var kf = (opt.heavy ? 0.72 : 1) * (1 + Math.min(10, opt.combo || 0) * 0.022);
          var kg = (opt.heavy ? 1.35 : 1) * dg;
          tone({ type: 'sine', freq: 300 * kf, slide: 760 * kf, dur: 0.09, gain: 0.045 * kg, pan: pan });
          tone({ type: 'triangle', freq: 620 * kf, slide: 1180 * kf, dur: 0.07, gain: 0.026 * kg, delay: 0.03, pan: pan });
          noise({ dur: 0.1, gain: 0.05 * kg, freq: (opt.heavy ? 950 : 1500) * (1 - 0.35 * dist), q: 1.1, pow: 2.2, pan: pan });
          break;
        }
        case 'gateUp':
          /* 홀로그램 게이트 통과 — 유리처럼 맑은 차임 */
          tone({ type: 'triangle', freq: 587.33, dur: 0.1, gain: 0.055, pan: pan });
          tone({ type: 'sine', freq: 880, dur: 0.16, gain: 0.05, delay: 0.06, pan: pan });
          tone({ type: 'sine', freq: 1760, dur: 0.1, gain: 0.02, delay: 0.12, pan: pan });
          break;
        case 'gateDown':
          tone({ type: 'sawtooth', freq: 392, dur: 0.12, gain: 0.05, slide: 220, pan: pan });
          tone({ type: 'sawtooth', freq: 261.63, dur: 0.2, gain: 0.05, delay: 0.1, slide: 130, pan: pan });
          break;
        case 'miss':
          noise({ dur: 0.22, gain: 0.13, freq: 320, q: 0.7, pow: 1.6, pan: pan });
          tone({ type: 'sine', freq: 150, slide: 80, dur: 0.26, gain: 0.09, pan: pan });
          break;
        case 'fever':
          [660, 880, 1100, 1320].forEach(function (f, i) {
            tone({ type: 'square', freq: f, dur: 0.1, gain: 0.038, delay: i * 0.06 });
          });
          break;
        case 'bossHit':
          /* 모선 에너지 실드에 탄환이 꿇히는 소리 */
          noise({ dur: 0.16, gain: 0.13, freq: 2600, q: 1.8 });
          tone({ type: 'square', freq: 320, slide: 120, dur: 0.2, gain: 0.05 });
          tone({ type: 'sine', freq: 1500, slide: 500, dur: 0.12, gain: 0.02 });
          break;
        case 'bossBreak':
          noise({ dur: 0.7, gain: 0.22, freq: 700, q: 0.5, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 160, slide: 40, dur: 0.7, gain: 0.1 });
          break;
        case 'bossWin':
          [523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.32, gain: 0.06, delay: i * 0.11 });
          });
          break;
        case 'supply':
          tone({ type: 'sine', freq: 880, dur: 0.1, gain: 0.05, pan: pan });
          tone({ type: 'sine', freq: 1174.66, dur: 0.18, gain: 0.05, delay: 0.09, pan: pan });
          break;
        case 'combo':
          tone({ type: 'triangle', freq: 700 + (opt.n || 0) * 60, dur: 0.08, gain: 0.04 });
          break;
        case 'hurt':
          noise({ dur: 0.18, gain: 0.09, freq: 700, q: 0.7 });
          tone({ type: 'sawtooth', freq: 260, slide: 90, dur: 0.2, gain: 0.045 });
          break;
        case 'clear':
          [392, 523, 659, 784, 1046].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.34, gain: 0.055, delay: i * 0.1 });
          });
          break;
        case 'gateHit': {
          /* 장벽에 총알이 박히는 유리 틱.
             E(10x r4): 장벽이 깎일수록(k 0→1) 음이 올라가 파쇄가
             가까워짐이 귀로도 들리고, 맞은 레인 쪽에서 울린다.
             종전에는 첫 발과 마지막 발이 같은 소리였다 */
          var gk = Math.max(0, Math.min(1, opt.k || 0));
          var gf = 1 + gk * 0.45;
          tone({ type: 'triangle', freq: 2200 * gf, slide: 1500 * gf, dur: 0.045, gain: 0.030 * dg, pan: pan });
          noise({ dur: 0.05, gain: 0.05 * dg, freq: 4600 * gf * (1 - 0.3 * dist), q: 1.6, pow: 2.6, pan: pan });
          tone({ type: 'square', freq: 320 * gf, slide: 220 * gf, dur: 0.05, gain: 0.02 * dg, pan: pan });
          break;
        }
        case 'shatter':
          /* 와장창 — 유리 파쇄 */
          noise({ dur: 0.07, gain: 0.20, freq: 5200, q: 0.7, pow: 2.0, pan: pan });
          noise({ dur: 0.26, gain: 0.17, freq: 3400, q: 0.5, pow: 1.6, delay: 0.02, pan: pan });
          noise({ dur: 0.5, gain: 0.10, freq: 1500, q: 0.4, pow: 1.2, delay: 0.04, pan: pan });
          [2600, 3400, 2100, 2900, 1700].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, slide: f * 0.55, dur: 0.09, gain: 0.022, delay: 0.012 * i, pan: pan });
          });
          tone({ type: 'sine', freq: 140, slide: 52, dur: 0.28, gain: 0.10, pan: pan });
          break;
        case 'thud':
          /* 둔탁한 쾅 — 나쁜 게이트에 들이받을 때 */
          tone({ type: 'sine', freq: 120, slide: 42, dur: 0.36, gain: 0.16, pan: pan });
          noise({ dur: 0.16, gain: 0.13, freq: 320, q: 0.6, pow: 1.5, pan: pan });
          tone({ type: 'square', freq: 74, slide: 40, dur: 0.3, gain: 0.06, delay: 0.01, pan: pan });
          break;
        case 'pop':
          /* 펑! 펑! — 팝콘 증원 */
          tone({ type: 'sine', freq: 520, slide: 1180, dur: 0.08, gain: 0.05, delay: opt.delay || 0 });
          tone({ type: 'triangle', freq: 900, slide: 1500, dur: 0.06, gain: 0.028, delay: (opt.delay || 0) + 0.03 });
          break;
        case 'itemGet': {
          /* 아이템 획득 — 밝은 아르페지오.
             E(10x r4): 종류마다 모티프 음정을 달리해 화면을 안 봐도
             무엇을 먹었는지 구분되고, 갱신(renewed)은 짧고 작게 울려
             신규 획득인 척하지 않는다(문구의 정직 표시와 같은 규칙).
             깨진 배럴 위치에서 울린다 */
          var MOTIF = { rapid: [880, 1174, 1568], spread: [740, 988, 1244],
                        shield: [659, 880, 1046], drone: [784, 1046, 1318],
                        rocket: [587, 784, 1046] };
          var notes = MOTIF[opt.kind] || MOTIF.drone;
          var ig = opt.renewed ? 0.55 : 1;
          notes.forEach(function (f, i) {
            if (opt.renewed && i === 2) return;  /* 갱신은 두 음으로 짧게 */
            tone({ type: 'triangle', freq: f, dur: 0.14, gain: 0.05 * ig, delay: i * 0.055, pan: pan });
          });
          noise({ dur: 0.2, gain: 0.05 * ig, freq: 5200, q: 1.6, pow: 2.6, pan: pan });
          break;
        }
        case 'item': {
          /* E(10x r4): 등장 예고도 종류 음정+레인 팬 — 예고 알약과 같은 쪽 */
          var IF = { shield: 659, drone: 784, rocket: 587 }[opt.kind] || 660;
          tone({ type: 'sine', freq: IF, slide: IF * 1.5, dur: 0.07, gain: 0.04, pan: pan });
          noise({ dur: 0.09, gain: 0.05, freq: 2600, q: 1.2, pan: pan });
          break;
        }
        case 'barrierWarn':
          tone({ type: 'square', freq: 220, dur: 0.1, gain: 0.05 });
          tone({ type: 'square', freq: 220, dur: 0.1, gain: 0.05, delay: 0.16 });
          break;
        case 'barrierBreak':
          noise({ dur: 0.45, gain: 0.2, freq: 900, q: 0.5, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 220, slide: 60, dur: 0.4, gain: 0.09 });
          [880, 1320, 1760].forEach(function (f, i) {
            tone({ type: 'triangle', freq: f, dur: 0.12, gain: 0.035, delay: 0.05 * i });
          });
          break;
        case 'crack':
          /* E(10x r4): 방벽도 깎일수록 금 가는 소리가 높아지고 맞은 쪽에서 울린다 */
          noise({ dur: 0.05, gain: 0.06 * dg, freq: 3000 * (1 + Math.max(0, Math.min(1, opt.k || 0)) * 0.5) * (1 - 0.3 * dist), q: 1.4, pow: 3, pan: pan });
          break;
        case 'shieldBreak':
          [1320, 990, 660, 440].forEach(function (f, i) {
            tone({ type: 'sine', freq: f, dur: 0.14, gain: 0.04, delay: 0.05 * i });
          });
          noise({ dur: 0.24, gain: 0.07, freq: 4200, q: 1.1, pow: 2 });
          break;
        case 'tick':
          tone({ type: 'square', freq: 1000, dur: 0.03, gain: 0.03 });
          break;
        case 'gatePwr':
          /* 장벽을 쏘아 게이트 숫자가 +1 올라갈 때 — 짧게 차오르는 틱 */
          var gp = Math.max(1, Math.min(9, opt.n || 1));
          tone({ type: 'triangle', freq: 480 + gp * 78, dur: 0.07, gain: 0.042, pan: pan });
          tone({ type: 'sine', freq: 760 + gp * 120, dur: 0.11, gain: 0.028, delay: 0.035, pan: pan });
          noise({ dur: 0.05, gain: 0.028, freq: 3800, q: 1.6, pow: 2.8, pan: pan });
          break;
        case 'popChain':
          /* 팝!팝!팝! — 증원 병력이 연달아 튀어오르는 팝콘 소리 */
          var pc = Math.max(2, Math.min(7, opt.n || 3));
          /* E(10x r4): 팝 간격을 실제 합류 개체의 시차 총량에 맞춘다
             (opt.step — 종전 고정 0.085는 16기 시차 0.63초와 어긋나
             소리가 먼저 끝나고 몸만 계속 들어왔다). muted(오답인데
             증가)는 낮고 작게 — 청록 연출과 같은 톤 */
          var pstep = Math.max(0.03, Math.min(0.11, opt.step || 0.085));
          var pf = opt.muted ? 0.82 : 1, pg = opt.muted ? 0.62 : 1;
          for (var pi = 0; pi < pc; pi++) {
            var pdl = pi * pstep;
            tone({ type: 'sine', freq: (470 + pi * 92) * pf, slide: (980 + pi * 130) * pf, dur: 0.075, gain: 0.052 * pg, delay: pdl, pan: pan });
            tone({ type: 'triangle', freq: (840 + pi * 130) * pf, slide: 1440 * pf, dur: 0.05, gain: 0.026 * pg, delay: pdl + 0.028, pan: pan });
          }
          noise({ dur: 0.16, gain: 0.05 * pg, freq: 5400, q: 1.2, pow: 2.4, delay: 0.02, pan: pan });
          break;
        case 'trapWarn': {
          /* B(심층2-2): 방향 팬 + 긴급(도착 1초 전 위협 레인) 2연타 —
             스폰 경고와 임박 경고를 귀로 구분한다 */
          var twPan = Math.max(-1, Math.min(1, opt.pan || 0));
          var twG = opt.urgent ? 1.5 : 1;
          tone({ type: 'square', freq: opt.urgent ? 880 : 700, dur: 0.06, gain: 0.028 * twG, pan: twPan });
          tone({ type: 'square', freq: opt.urgent ? 1180 : 940, dur: 0.07, gain: 0.026 * twG, delay: 0.11, pan: twPan });
          if (opt.urgent) tone({ type: 'square', freq: 1180, dur: 0.07, gain: 0.026, delay: 0.22, pan: twPan });
          break;
        }
        case 'contactWarn': {
          /* C(10x r3): 적 접촉 임박 경고 — 함정 경고(상승 2연타)와 귀로
             구분되는 하강 2연타. 적이 있는 쪽으로 팬을 걸어 어느 쪽에서
             닿는지 소리만으로도 읽히게 한다 */
          var cwPan = Math.max(-1, Math.min(1, opt.pan || 0));
          tone({ type: 'square', freq: 980, dur: 0.05, gain: 0.024, pan: cwPan });
          tone({ type: 'square', freq: 740, dur: 0.07, gain: 0.024, delay: 0.09, pan: cwPan });
          break;
        }
        case 'dodge':
          /* B(심층2-2): 아슬아슬 회피 — 가벼운 바람 스윕 */
          noise({ dur: 0.16, gain: 0.05, freq: 1800, q: 0.8, pow: 1.6 });
          tone({ type: 'sine', freq: 520, slide: 880, dur: 0.12, gain: 0.03 });
          break;
        case 'cageWarn': {
          /* D(10x r4): 구조 캡슐 등장 — 방벽 경고(낮은 2연타)와 반대인 밝은
             상승 차임. 캡슐이 있는 쪽으로 팬을 걸어 방향까지 알린다 */
          var cwPan2 = Math.max(-1, Math.min(1, opt.pan || 0));
          tone({ type: 'triangle', freq: 880, slide: 1320, dur: 0.12, gain: 0.04, pan: cwPan2 });
          tone({ type: 'sine', freq: 1760, dur: 0.14, gain: 0.028, delay: 0.09, pan: cwPan2 });
          break;
        }
        case 'cageHit': {
          /* B(심층2-2): 구조 캡슐 유리 피격 — 깨질수록(k 0→1) 음이 올라간다 */
          var ck2 = Math.max(0, Math.min(1, opt.k || 0));
          tone({ type: 'triangle', freq: 1150 + ck2 * 750, slide: 820 + ck2 * 500, dur: 0.05, gain: 0.032, pan: opt.pan || 0 });
          noise({ dur: 0.045, gain: 0.03, freq: 4600, q: 1.8, pow: 2.6, pan: pan });
          break;
        }
        case 'pulse':
          /* B(심층2-2): 광역 펄스 전용음 — 전기 방전 스윕 + 낮은 파면.
             종전 범용 boom은 바주카·배럴과 구분이 안 됐다 */
          tone({ type: 'sawtooth', freq: 240, slide: 1500, dur: 0.16, gain: 0.035 });
          tone({ type: 'square', freq: 1500, slide: 300, dur: 0.22, gain: 0.028, delay: 0.05 });
          noise({ dur: 0.34, gain: 0.11, freq: 900, q: 0.7, pow: 1.3, delay: 0.03 });
          tone({ type: 'sine', freq: 130, slide: 46, dur: 0.36, gain: 0.1, delay: 0.03 });
          break;
        case 'trap':
          /* 톱니·전기 가시에 밟혔다 — 쇠 긁힘 + 감전 */
          noise({ dur: 0.14, gain: 0.11, freq: 2400, q: 2.4, pow: 1.5 });
          tone({ type: 'sawtooth', freq: 950, slide: 280, dur: 0.18, gain: 0.05 });
          tone({ type: 'sine', freq: 160, slide: 58, dur: 0.24, gain: 0.075, delay: 0.02 });
          noise({ dur: 0.2, gain: 0.06, freq: 5200, q: 1.8, pow: 2.2, delay: 0.05 });
          break;
        case 'rocketLaunch':
          noise({ dur: 0.26, gain: 0.085, freq: 1100, q: 0.6, pow: 1.2 });
          tone({ type: 'sawtooth', freq: 200, slide: 640, dur: 0.22, gain: 0.045 });
          break;
        case 'boom':
          noise({ dur: 0.5, gain: 0.19, freq: 420, q: 0.5, pow: 1.1 });
          tone({ type: 'sine', freq: 140, slide: 42, dur: 0.42, gain: 0.13 });
          tone({ type: 'square', freq: 92, slide: 44, dur: 0.3, gain: 0.05, delay: 0.02 });
          break;
        case 'bossVolley':
          /* 정답 일제 포격 — 레이저·미사일 합창 */
          for (var vi = 0; vi < 5; vi++) {
            tone({ type: 'square', freq: 1560 - vi * 130, slide: 420, dur: 0.14, gain: 0.03, delay: vi * 0.028 });
          }
          noise({ dur: 0.32, gain: 0.1, freq: 2600, q: 0.9, pow: 1.4 });
          tone({ type: 'sawtooth', freq: 170, slide: 58, dur: 0.34, gain: 0.06, delay: 0.06 });
          break;
        case 'bossChip':
          /* 모선 실드에 직접 사격이 박히는 작은 틱 — E(타격 동기화): 전탄
             동시 착탄에 한 번, 착탄 수(n)만큼만 살짝 굵게 */
          var cg = Math.min(1.8, 0.9 + 0.1 * (opt.n || 1));
          tone({ type: 'triangle', freq: 1500, slide: 880, dur: 0.04, gain: 0.018 * cg });
          noise({ dur: 0.03, gain: 0.012 * cg, freq: 3800, q: 1.6, pow: 2.6 });
          break;
        case 'lane':
          /* 레인 선택 — 고른 쪽으로 팬이 실린 짧은 스윕 (왼쪽은 내려가고 오른쪽은 올라간다) */
          var ld = (opt.dir || 1) < 0 ? -1 : 1;
          tone({ type: 'triangle', freq: ld < 0 ? 840 : 520, slide: ld < 0 ? 520 : 840, dur: 0.09, gain: 0.034, pan: ld * 0.55 });
          tone({ type: 'sine', freq: ld < 0 ? 1260 : 780, slide: ld < 0 ? 780 : 1260, dur: 0.07, gain: 0.016, delay: 0.02, pan: ld * 0.55 });
          break;
        case 'expire':
          /* 아이템·피버가 자연히 끝날 때 — 거슬리지 않는 낮은 두 음 */
          tone({ type: 'triangle', freq: 659.25, slide: 587.33, dur: 0.12, gain: 0.03 });
          tone({ type: 'triangle', freq: 440, dur: 0.17, gain: 0.026, delay: 0.07 });
          break;
        case 'hitTick':
          /* E(4차): 비킬 피격 — 탄이 박히는 짧은 틱. 큰 적·실드 적은 낮고
             둔하게, 맞은 쪽으로 팬을 실어 레인을 귀로 구분한다.
             발사음(shot)보다 확실히 작게 둬 연사 중에도 뭉개지지 않는다 */
          tone({ type: 'triangle', freq: opt.heavy ? 640 : 1180,
                 slide: opt.heavy ? 380 : 720, dur: 0.04,
                 gain: (opt.heavy ? 0.026 : 0.016) * dg, pan: pan });
          /* E(10x r4): 먼 명중은 노이즈 고역이 죽어 둔하게 — 거리 단서 */
          noise({ dur: 0.03, gain: 0.014 * dg, freq: (opt.heavy ? 1800 : 3400) * (1 - 0.4 * dist), q: 1.6, pow: 2.6, pan: pan });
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
