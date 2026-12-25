/* ==========================================================================
   audio.js — Web Audio 효과음 + BGM
   효과음은 모두 합성. BGM은 세계관 정본의 EP08 테마(ep08-eighth-door.mp3).
   ========================================================================== */

const Sound = (() => {
  let ctx = null;
  let sfxOn = true;
  let bgmOn = true;
  let bgmVolume = 0.45;
  let bgm = null;
  let unlocked = false;
  /* 효과음도 사용자가 정한 음량을 따른다 — 음량 0이면 아무 소리도 나지 않아야 한다.
     기본 음량 45%에서 지금 크기가 유지되도록 1/0.45 를 곱해 두고, 1을 넘지 않게 자른다. */
  const SFX_UNIT = 0.45;
  let sfxVolume = 0.45;
  let master = null;
  function masterNode() {
    if (!ctx) return null;
    if (!master) {
      master = ctx.createGain();
      master.gain.value = Math.max(0, Math.min(1, sfxVolume / SFX_UNIT));
      master.connect(ctx.destination);
    }
    return master;
  }
  function sfxOut() { return masterNode() || ctx.destination; }

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    if (!ctx) return null;
    return ctx;
  }

  function resume() {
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
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    if (detune) osc.detune.setValueAtTime(detune, ctx.currentTime + start);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.value = filter.freq || 1200;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(sfxOut());
    const t0 = ctx.currentTime + start;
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
    src.connect(f); f.connect(g); g.connect(sfxOut());
    src.start(ctx.currentTime + start);
  }

  function sweep(start, dur, from, to, gain = 0.05) {
    if (!ctx || !sfxOn) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.08, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(sfxOut());
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  const sfx = {
    click() { resume(); noise(0, 0.045, 0.03, 2400); tone(880, 0, 0.025, { type: "triangle", gain: 0.045 }); },
    hover() { resume(); tone(1320, 0, 0.018, { type: "sine", gain: 0.018 }); },
    open() {
      resume();
      noise(0, 0.16, 0.035, 1100, 0.6);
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
    riser() {
      resume();
      if (!ctx || !sfxOn) return;
      sweep(0, 1.25, 78, 300, 0.035);
    },
    success() {
      resume();
      [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(f, i * 0.1, 0.65, { type: "triangle", gain: 0.05 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.45 + i * 0.05, 1.2, { type: "sine", gain: 0.035 }));
    },
    tick() { resume(); noise(0, 0.011, 0.009, 3400); },
    footsteps(steps = 4, gap = 0.4, start = 0.03) {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < steps; i++) {
        const t = start + i * gap;
        noise(t, 0.09, 0.045, 190);
        tone(58, t, 0.08, { type: "sine", gain: 0.045 });
      }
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
      lfo.type = "sine"; lfo.frequency.value = 12; lfoGain.gain.value = 22;
      lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass"; f.frequency.value = 720; f.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.0);
      osc.connect(f); f.connect(g); g.connect(sfxOut());
      osc.start(t0); lfo.start(t0);
      osc.stop(t0 + 1.05); lfo.stop(t0 + 1.05);
      noise(0.03, 0.45, 0.02, 340);
    },
    lockClick() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.05, 0.09, 2800);
      tone(1240, 0.015, 0.03, { type: "square", gain: 0.028 });
      tone(176, 0.06, 0.12, { type: "sine", gain: 0.06 });
    },
    /* 도장 쿵 — 이름 도장 */
    stamp() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.07, 0.06, 700, 0.7);
      tone(96, 0, 0.12, { type: "sine", gain: 0.07 });
      tone(180, 0.01, 0.05, { type: "square", gain: 0.02, filter: { type: "lowpass", freq: 600 } });
    },
    /* 지우개 사각사각 */
    erase() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.16, 0.03, 1800 + Math.random() * 900, 0.8);
      noise(0.05, 0.1, 0.02, 900, 0.6);
    },
    /* 종이 넘김 — 방 전환·책장 */
    paper() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.22, 0.05, 1600, 0.5);
      noise(0.06, 0.18, 0.035, 2600, 0.7);
      tone(520, 0.02, 0.04, { type: "triangle", gain: 0.02 });
    },
    /* 펜 긁기 — 검산 */
    pen() {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < 4; i++) noise(i * 0.045, 0.035, 0.028, 3200 + i * 400, 1.4);
    },
    /* 테이프 재생 — 딸깍 + 모터 */
    tape() {
      resume();
      if (!ctx || !sfxOn) return;
      noise(0, 0.04, 0.07, 2200);
      tone(120, 0.03, 0.12, { type: "square", gain: 0.03, filter: { type: "lowpass", freq: 500 } });
      const t0 = ctx.currentTime + 0.1;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 62;
      osc.connect(g); g.connect(sfxOut());
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.012, t0 + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      osc.start(t0); osc.stop(t0 + 1.45);
      noise(0.12, 1.2, 0.012, 800, 0.4);
    },
    /* 시계 종 */
    chime() {
      resume();
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.12, 1.6, { type: "sine", gain: 0.045 }));
      tone(261.63, 0.1, 2.0, { type: "sine", gain: 0.03 });
    },
    /* 거울 깨짐 */
    mirror() {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < 6; i++) noise(i * 0.035, 0.12, 0.035, 2500 + Math.random() * 3500, 2.2);
      [1568, 2093, 2637].forEach((f, i) => tone(f, 0.05 + i * 0.04, 0.25, { type: "triangle", gain: 0.018 }));
      sweep(0.1, 0.7, 140, 60, 0.03);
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

  /* 페이드 — 새 페이드가 시작되면 이전 페이드는 끊는다(두 곡선이 볼륨을 두고 싸우지 않게) */
  let fadeRaf = 0, duckTimer = 0;
  function fadeBgm(target, ms = 1200) {
    if (!bgm) return;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const from = bgm.volume;
    const t0 = performance.now();
    function step(t) {
      const k = Math.min(1, (t - t0) / ms);
      bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else {
        fadeRaf = 0;
        if (target === 0) bgm.pause();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  /* 덕킹 — 해제음·문소리 같은 효과음이 BGM에 묻히지 않게 잠깐 내렸다 올린다.
     자물쇠가 열리는 순간(효과음 4~5개가 겹친다)과 방을 넘는 순간(종이·문소리)에 쓴다. */
  function duck(holdMs = 900, factor = 0.55) {
    if (!bgm || !bgmOn || bgm.volume <= 0.01) return;
    const base = bgmVolume;
    clearTimeout(duckTimer);
    fadeBgm(base * factor, 180);
    duckTimer = setTimeout(() => { if (bgmOn) fadeBgm(base, 600); }, holdMs);
  }

  /* 덕킹 예약 취소 — BGM 을 끄면 되돌림 예약도 함께 지운다 */
  function clearDuck() { clearTimeout(duckTimer); duckTimer = 0; }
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
    pauseForBackground, resumeFromBackground,
    get hiddenPaused() { return bgPausedByHidden; },
    get bgmPaused() { return bgm ? bgm.paused : null; },
    unlockAudio() { resume(); if (bgmOn) playBgm(); },
    initBgm, playBgm, stopBgm,
    /* 검수용 — 지금 BGM 볼륨(페이드·덕킹 검증에 쓴다) */
    get bgmNow() { return bgm ? bgm.volume : -1; },
    get bgmOn() { return bgmOn; },
    get unlocked() { return unlocked; },
    setBgm(on) { bgmOn = !!on; if (bgmOn) playBgm(); else { clearDuck(); stopBgm(); } },
    setSfx(on) { sfxOn = !!on; },
    setVolume(v) {
      bgmVolume = Math.max(0, Math.min(1, v));
      sfxVolume = bgmVolume;
      if (master) master.gain.value = Math.max(0, Math.min(1, sfxVolume / SFX_UNIT));
      /* 음량을 0으로 내렸다가 올리면 BGM이 멈춘 채로 남는다 — 올릴 때 다시 튼다 */
      if (bgm && bgmOn) {
        if (bgmVolume > 0 && bgm.paused) playBgm();
        else fadeBgm(bgmVolume, 300);
      }
    },
    get state() { return { bgmOn, sfxOn, bgmVolume, sfxGain: master ? master.gain.value : -1 }; },
    get sfxVolume() { return sfxVolume; },
  };
})();

if (typeof window !== "undefined") window.Sound = Sound;
