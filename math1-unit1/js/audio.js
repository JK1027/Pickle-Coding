/* ==========================================================================
   audio.js — Web Audio 효과음 + BGM 제어
   효과음은 모두 합성(외부 파일 없음), BGM은 assets/audio/bgm.mp3 (121초 루프)
   ========================================================================== */

const Sound = (() => {
  let ctx = null;
  let sfxOn = true;
  let bgmOn = true;
  let bgmVolume = 0.42;
  let bgm = null;
  let bgmReady = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function resume() {
    const c = ensureCtx();
    if (c && c.state === "suspended") c.resume();
  }

  /* 기본 톤 */
  function tone(freq, start, dur, opts = {}) {
    if (!ctx || !sfxOn) return;
    const {
      type = "sine",
      gain = 0.12,
      attack = 0.008,
      release = 0.18,
      detune = 0,
      filter = null,
    } = opts;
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
    g.connect(ctx.destination);
    const t0 = ctx.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur + release);
    osc.start(t0);
    osc.stop(t0 + attack + dur + release + 0.03);
  }

  function noise(start, dur, gain = 0.06, freq = 900) {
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
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(ctx.currentTime + start);
  }

  const sfx = {
    click() { resume(); noise(0, 0.05, 0.035, 2200); tone(880, 0, 0.03, { type: "triangle", gain: 0.05 }); },
    hover() { resume(); tone(1320, 0, 0.02, { type: "sine", gain: 0.025 }); },
    open() {
      resume();
      tone(320, 0, 0.06, { type: "sine", gain: 0.07 });
      tone(480, 0.05, 0.08, { type: "sine", gain: 0.05 });
      noise(0.02, 0.18, 0.03, 700);
    },
    close() { resume(); tone(400, 0, 0.05, { type: "sine", gain: 0.05 }); noise(0, 0.1, 0.02, 500); },
    pickup() {
      resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, i * 0.075, 0.14, { type: "triangle", gain: 0.075 }));
    },
    wrong() {
      resume();
      tone(146.8, 0, 0.16, { type: "sawtooth", gain: 0.06, filter: { type: "lowpass", freq: 500 } });
      tone(138.6, 0.03, 0.22, { type: "sawtooth", gain: 0.05, filter: { type: "lowpass", freq: 420 } });
      noise(0, 0.2, 0.03, 260);
    },
    unlock() {
      resume();
      noise(0, 0.09, 0.07, 1800);
      tone(98, 0.06, 0.2, { type: "square", gain: 0.05, filter: { type: "lowpass", freq: 600 } });
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, 0.16 + i * 0.06, 0.5, { type: "sine", gain: 0.055 }));
    },
    /* 긴장을 끌어올리는 저음 */
    riser() {
      resume();
      if (!ctx || !sfxOn) return;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(78, t0);
      osc.frequency.exponentialRampToValueAtTime(300, t0 + 1.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.04, t0 + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.45);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + 1.5);
    },

    success() {
      resume();
      [261.63, 329.63, 392, 523.25].forEach((f, i) =>
        tone(f, i * 0.11, 0.7, { type: "triangle", gain: 0.055 }));
      [523.25, 659.25, 783.99].forEach((f, i) =>
        tone(f, 0.5 + i * 0.05, 1.3, { type: "sine", gain: 0.04 }));
    },
    tick() { resume(); noise(0, 0.012, 0.012, 3200); },

    /* 복도 발소리 — 전환 연출용 */
    footsteps(steps = 4, gap = 0.42, start = 0.03) {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < steps; i++) {
        const t = start + i * gap;
        noise(t, 0.10, 0.055, 190);
        tone(58, t, 0.09, { type: "sine", gain: 0.055 });
        tone(104, t + 0.012, 0.05, { type: "sine", gain: 0.02 });
      }
    },

    /* 낡은 문이 열리는 소리 */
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
      f.type = "bandpass"; f.frequency.value = 720; f.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.0);
      osc.connect(f); f.connect(g); g.connect(ctx.destination);
      osc.start(t0); lfo.start(t0);
      osc.stop(t0 + 1.05); lfo.stop(t0 + 1.05);
      noise(0.03, 0.45, 0.022, 340);
    },

    /* 자물쇠가 풀리는 짧은 금속음 */
    lockClick() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.05, 0.10, 2800);
      tone(1240, 0.015, 0.03, { type: "square", gain: 0.03 });
      tone(176, 0.06, 0.13, { type: "sine", gain: 0.07 });
    },
  };

  /* BGM */
  function initBgm() {
    if (bgm) return;
    bgm = new Audio("./assets/audio/bgm.mp3");
    bgm.loop = true;
    bgm.volume = 0;
    bgm.preload = "auto";
    bgm.oncanplaythrough = () => { bgmReady = true; };
    bgm.load();
  }

  function fadeBgm(target, ms = 1200) {
    if (!bgm) return;
    const from = bgm.volume;
    const t0 = performance.now();
    function step(t) {
      const k = Math.min(1, (t - t0) / ms);
      bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) requestAnimationFrame(step);
      else if (target === 0) bgm.pause();
    }
    requestAnimationFrame(step);
  }

  function playBgm() {
    initBgm();
    if (!bgmOn) return;
    const p = bgm.play();
    if (p && p.catch) p.catch(() => {/* 자동재생 차단 — 다음 사용자 제스처에서 재시도 */});
    fadeBgm(bgmVolume, 1600);
  }

  function stopBgm() { if (bgm) fadeBgm(0, 800); }

  return {
    sfx,
    unlockAudio() { resume(); },
    initBgm,
    playBgm,
    stopBgm,
    get bgmOn() { return bgmOn; },
    setBgm(on) {
      bgmOn = !!on;
      if (bgmOn) playBgm(); else stopBgm();
    },
    setSfx(on) { sfxOn = !!on; },
    setVolume(v) {
      bgmVolume = Math.max(0, Math.min(1, v));
      if (bgm && bgmOn) fadeBgm(bgmVolume, 300);
    },
    get state() { return { bgmOn, sfxOn, bgmVolume }; },
  };
})();

if (typeof window !== "undefined") window.Sound = Sound;
