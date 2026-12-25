/* ==========================================================================
   audio.js — Web Audio 효과음 + BGM
   효과음은 모두 합성. BGM은 세계관 정본의 EP03 테마(ep03-glyph-archive.mp3).
   ========================================================================== */

const Sound = (() => {
  let ctx = null;
  let sfxOn = true;
  let bgmOn = true;
  let bgmVolume = 0.42;
  let sfxVol = 0.42;
  let bgm = null;
  let unlocked = false;
  /* 효과음 공통 버스 — 설정 '음량'을 그대로 따른다(0% = 무음, 기본 42% 기준으로 예전 크기 유지).
     (예전에는 효과음이 ctx.destination에 곧바로 붙어 음량 슬라이더가 BGM·엔딩 영상에만 걸렸다) */
  let bus = null;
  const SFX_BASE = 0.42;
  function sfxBusGain() { return Math.max(0, Math.min(1, sfxVol / SFX_BASE)); }
  function out() { return bus || ctx.destination; }

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    if (!ctx) return null;
    bus = ctx.createGain();
    bus.gain.value = sfxBusGain();
    bus.connect(ctx.destination);
    return ctx;
  }
  function resume() {
    /* 첫 입력이 Esc(인트로 건너뛰기)처럼 브라우저가 '사용자 활성'으로 치지 않는 키일 때는
       AudioContext를 아직 만들지 않는다 — 자동재생 경고를 남기지 않고, 다음 클릭에서 만든다. */
    const ua = navigator.userActivation;
    if (ua && !ua.isActive && !unlocked) return;
    const c = ensureCtx();
    if (c && c.state === "suspended") { const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
    unlocked = true;
  }
  function tone(freq, start, dur, opts = {}) {
    if (!ctx || !sfxOn) return;
    const { type = "sine", gain = 0.12, attack = 0.008, release = 0.18, detune = 0, filter = null } = opts;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const t0 = ctx.currentTime + start;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.value = filter.freq || 1200;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(out());
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur + release);
    osc.start(t0);
    osc.stop(t0 + attack + dur + release + 0.03);
  }
  function noise(start, dur, gain = 0.06, freq = 900, q = 0.8) {
    if (!ctx || !sfxOn) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f);
    f.connect(g);
    g.connect(out());
    src.start(ctx.currentTime + start);
  }
  function sweep(start, dur, from, to, gain = 0.05, type = "sine") {
    if (!ctx || !sfxOn) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.08, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(out());
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const sfx = {
    click() { resume(); noise(0, 0.045, 0.03, 2400); tone(880, 0, 0.025, { type: "triangle", gain: 0.045 }); },
    hover() { resume(); tone(1320, 0, 0.018, { type: "sine", gain: 0.016 }); },
    open() {
      resume();
      noise(0, 0.16, 0.034, 1100, 0.6);
      tone(300, 0, 0.06, { type: "sine", gain: 0.05 });
      tone(450, 0.05, 0.09, { type: "sine", gain: 0.035 });
    },
    close() { resume(); noise(0, 0.09, 0.022, 700); tone(380, 0, 0.05, { type: "sine", gain: 0.04 }); },
    pickup() {
      resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.07, 0.13, { type: "triangle", gain: 0.06 }));
    },
    wrong() {
      resume();
      tone(146.8, 0, 0.14, { type: "sawtooth", gain: 0.05, filter: { type: "lowpass", freq: 520 } });
      tone(138.6, 0.03, 0.2, { type: "sawtooth", gain: 0.042, filter: { type: "lowpass", freq: 430 } });
      noise(0, 0.18, 0.025, 260);
    },
    unlock() {
      resume();
      noise(0, 0.08, 0.06, 1900);
      tone(98, 0.05, 0.18, { type: "square", gain: 0.045, filter: { type: "lowpass", freq: 620 } });
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.15 + i * 0.055, 0.45, { type: "sine", gain: 0.05 }));
    },
    success() {
      resume();
      [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(f, i * 0.1, 0.65, { type: "triangle", gain: 0.05 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.45 + i * 0.05, 1.2, { type: "sine", gain: 0.033 }));
    },
    tick() { resume(); noise(0, 0.011, 0.008, 3400); },
    footsteps(steps = 4, gap = 0.4, start = 0.03) {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < steps; i++) {
        const t = start + i * gap;
        noise(t, 0.09, 0.045, 190);
        tone(58, t, 0.08, { type: "sine", gain: 0.045 });
      }
    },
    /* 다리 판자 — 젖은 나무 */
    step() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.09, 0.05, 320, 1.1);
      tone(96, 0, 0.09, { type: "sine", gain: 0.055 });
      noise(0.03, 0.16, 0.02, 1500, 0.6);
    },
    doorCreak() {
      resume();
      if (!ctx || !sfxOn) return;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(430, t0);
      osc.frequency.exponentialRampToValueAtTime(148, t0 + 0.9);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 12;
      lfoGain.gain.value = 22;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 720;
      f.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.0);
      osc.connect(f);
      f.connect(g);
      g.connect(out());
      osc.start(t0);
      lfo.start(t0);
      osc.stop(t0 + 1.05);
      lfo.stop(t0 + 1.05);
      noise(0.03, 0.45, 0.02, 340);
    },
    lockClick() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.05, 0.09, 2800);
      tone(1240, 0.015, 0.03, { type: "square", gain: 0.028 });
      tone(176, 0.06, 0.12, { type: "sine", gain: 0.06 });
    },
    /* 물 — 조수 */
    water() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.34, 0.045, 520, 0.45);
      sweep(0.02, 0.32, 240, 90, 0.03);
      noise(0.12, 0.4, 0.026, 900, 0.5);
    },
    /* 유리병 — 잉크 */
    bottle() {
      resume();
      if (!sfxOn) return;
      tone(1180, 0, 0.09, { type: "sine", gain: 0.05 });
      tone(1760, 0.012, 0.07, { type: "sine", gain: 0.03 });
      noise(0.01, 0.08, 0.025, 2600, 1.6);
      sweep(0.05, 0.34, 300, 120, 0.02);
    },
    /* 종이 넘김 */
    paper() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.22, 0.05, 1600, 0.5);
      noise(0.06, 0.18, 0.035, 2600, 0.7);
      tone(520, 0.02, 0.04, { type: "triangle", gain: 0.02 });
    },
    /* 펜 긁기 */
    pen() {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < 4; i++) noise(i * 0.045, 0.035, 0.028, 3200 + i * 400, 1.4);
    },
    /* 종 — 장부의 시계 */
    chime() {
      resume();
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.12, 1.6, { type: "sine", gain: 0.045 }));
      tone(261.63, 0.1, 2.0, { type: "sine", gain: 0.03 });
    },
    /* 동전 — 입구 */
    coin() {
      resume();
      if (!sfxOn) return;
      tone(2489, 0, 0.09, { type: "triangle", gain: 0.035 });
      tone(3136, 0.03, 0.16, { type: "triangle", gain: 0.026 });
      noise(0, 0.06, 0.02, 4200, 2);
    },
    /* 도장 — 이름을 새길 때 */
    stamp() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.07, 0.1, 480, 0.9);
      tone(120, 0, 0.1, { type: "sine", gain: 0.06 });
      tone(2489, 0.02, 0.07, { type: "triangle", gain: 0.02 });
      noise(0.04, 0.14, 0.03, 1600, 0.6);
    },
    /* 새벽 화음 — 엔딩 */
    dawn() {
      resume();
      [130.81, 196, 261.63, 329.63, 392].forEach((f, i) => tone(f, i * 0.18, 2.4, { type: "sine", gain: 0.032 }));
    },
  };

  function initBgm() {
    if (bgm) return;
    bgm = new Audio("./assets/audio/bgm.mp3");
    bgm.loop = true;
    bgm.volume = 0;
    bgm.preload = "auto";
    bgm.addEventListener("error", () => {}); /* BGM 파일이 없거나 막혀도 콘솔 예외를 남기지 않는다 */
    bgm.load();
  }
  /* 페이드 세대 번호 — 끄기/켜기·음량 슬라이더·덕킹이 겹쳐도 마지막 페이드 하나만 남는다.
     (이전 코드는 두 rAF 루프가 volume을 서로 덮어쓰고, 먼저 끝난 루프가 bgm을 pause할 수 있었다) */
  let fadeGen = 0;
  function fadeBgm(target, ms = 1200) {
    if (!bgm) return;
    const gen = ++fadeGen;
    const from = bgm.volume;
    const t0 = performance.now();
    const dur = Math.max(1, ms);
    function step(t) {
      if (gen !== fadeGen) return;
      const k = Math.min(1, Math.max(0, (t - t0) / dur));
      bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) requestAnimationFrame(step);
      else if (target === 0) bgm.pause();
    }
    requestAnimationFrame(step);
  }
  /* 덕킹 — 해제음·물소리 같은 효과음이 BGM에 묻히지 않게 잠깐 내렸다 올린다.
     자물쇠가 열리는 순간과 구역을 넘는 순간에 쓴다. */
  let duckTimer = 0;
  function duck(holdMs = 900, factor = 0.55) {
    if (!bgm || !bgmOn || bgm.volume <= 0.01) return;
    const base = bgmVolume;
    clearTimeout(duckTimer);
    fadeBgm(base * factor, 180);
    duckTimer = setTimeout(() => { if (bgmOn) fadeBgm(base, 600); }, holdMs);
  }
  function clearDuck() {
    clearTimeout(duckTimer);
    duckTimer = 0;
  }

  /* 백그라운드 탭·화면 잠금 — 나던 소리를 멈추고, 돌아오면 이어서 트는 자리.
     (화면이 꺼져 있어도 BGM·효과음이 계속 도는 것을 막는다) */
  let bgPausedByHidden = false;
  let bgmWasPlaying = false;
  let voiceWasPlaying = false;
  function pauseForBackground() {
    if (bgPausedByHidden) return;
    bgPausedByHidden = true;
    try {
      bgmWasPlaying = !!(bgm && !bgm.paused);
      if (bgm && !bgm.paused) bgm.pause();
    } catch (e) {}
    try {
      if (typeof voice !== "undefined" && voice.el && !voice.el.paused) { voiceWasPlaying = true; voice.el.pause(); }
    } catch (e) {}
    try {
      if (ctx && ctx.state === "running" && ctx.suspend) { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
  }
  function resumeFromBackground() {
    if (!bgPausedByHidden) return;
    bgPausedByHidden = false;
    try {
      if (ctx && ctx.state === "suspended" && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
    if (bgmOn && bgm && bgmWasPlaying) {
      try { const p = bgm.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    bgmWasPlaying = false;
    try {
      if (typeof voice !== "undefined" && voiceWasPlaying && voice.el) { const p = voice.el.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) {}
    voiceWasPlaying = false;
  }

  function playBgm() {
    initBgm();
    if (!bgmOn) return;
    const p = bgm.play();
    if (p && p.catch) p.catch(() => {});
    fadeBgm(bgmVolume, 1800);
  }
  function stopBgm() { if (bgm) fadeBgm(0, 900); }

  return {
    sfx,
    duck,
    /* 검수용 — 지금 BGM 볼륨(페이드·덕킹 검증에 쓴다) */
    get bgmNow() { return bgm ? bgm.volume : -1; },
    get bgmTarget() { return bgmVolume; },
    pauseForBackground, resumeFromBackground,
    get hiddenPaused() { return bgPausedByHidden; },
    get bgmPaused() { return bgm ? bgm.paused : null; },
    unlockAudio() { resume(); if (bgmOn) playBgm(); },
    initBgm, playBgm, stopBgm,
    get bgmOn() { return bgmOn; },
    get unlocked() { return unlocked; },
    setBgm(on) {
      bgmOn = !!on;
      if (bgmOn) playBgm();
      else { clearDuck(); stopBgm(); }
    },
    setSfx(on) { sfxOn = !!on; },
    setVolume(v) {
      bgmVolume = Math.max(0, Math.min(1, v));
      sfxVol = bgmVolume;
      if (bgm && bgmOn) fadeBgm(bgmVolume, 300);
      if (bus && ctx) { try { bus.gain.setTargetAtTime(sfxBusGain(), ctx.currentTime, 0.03); } catch (e) { try { bus.gain.value = sfxBusGain(); } catch (e2) {} } }
    },
    /* 검수용 — 지금 효과음 공통 버스 게인(0%면 0) */
    get sfxNow() { return bus ? bus.gain.value : -1; },
    get state() { return { bgmOn, sfxOn, bgmVolume }; },
  };
})();

if (typeof window !== "undefined") window.Sound = Sound;
