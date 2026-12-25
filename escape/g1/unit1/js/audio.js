/* ==========================================================================
   audio.js — Web Audio 효과음 + BGM + 보이스 + 환경음 (PRO upgrade)
   효과음은 모두 합성(파일 없음). BGM은 세계관 정본의 EP01 테마
   「새벽 1시의 교실」 = assets/audio/bgm.mp3 (2:00 루프, 68 BPM).
   보이스는 assets/audio/voice-*.mp3 (인트로·엔딩·라디오).
   밸런스 규격 — BGM 기본 −6.9dB(0.45) · 등장 1.8초 페이드 · 정지 0.9초 페이드
   · 자물쇠 해제·방 전환 덕킹 −5.2dB(×0.55, 0.18초 내림 → 0.6초 복귀).
   PRO upgrade — 효과음을 여러 겹(금속 클릭 + 저역 울림 + 잔향)으로 쌓고,
   마스터 컴프레서로 겹쳐도 찢어지지 않게 묶는다. 방마다 환경음(ambient)을
   깔고, 보이스는 음량 슬라이더·보이스 토글·음소거에 그대로 연동한다.
   ========================================================================== */

const Sound = (() => {
  let ctx = null;
  let sfxOn = true;
  let bgmOn = true;
  let voiceOn = true;
  let bgmVolume = 0.45;
  let bgm = null;
  let unlocked = false;

  /* 효과음·환경음 버스 — 컴프레서를 한 번만 거쳐 겹친 소리가 찢어지지 않는다.
     버스 게인은 설정 음량을 그대로 따른다(0% = 무음, 45% 기준 예전 크기 유지) */
  let bus = null;
  let master = null;
  let sfxVol = 0.45;
  const SFX_BASE = 0.45;                    /* 45%에서 지금 크기가 유지되도록 기준을 잡는다 */
  const SFX_REF = 0.75 + 0.35 * SFX_BASE;   /* 예전 45% 때의 버스 게인 */
  function sfxBusGain() { return SFX_REF * Math.max(0, Math.min(1, sfxVol / SFX_BASE)); }
  function ensureBus() {
    if (!ctx) return null;
    if (bus) return bus;
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -16;
    master.knee.value = 18;
    master.ratio.value = 5;
    master.attack.value = 0.004;
    master.release.value = 0.16;
    master.connect(ctx.destination);
    bus = ctx.createGain();
    bus.gain.value = sfxBusGain();
    bus.connect(master);
    return bus;
  }

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  function resume() {
    const c = ensureCtx();
    if (c && c.state === "suspended") { const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
    unlocked = true;
  }

  /* ─── 기본 발생기 ─── */
  function tone(freq, start, dur, opts = {}) {
    if (!ctx || !sfxOn) return;
    const { type = "sine", gain = 0.12, attack = 0.008, release = 0.18, detune = 0, filter = null, glideTo = null } = opts;
    const out = ensureBus();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const t0 = ctx.currentTime + start;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), t0 + dur);
    if (detune) osc.detune.setValueAtTime(detune, t0);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.value = filter.freq || 1200;
      f.Q.value = filter.q || 0.7;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(out);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur + release);
    osc.start(t0);
    osc.stop(t0 + attack + dur + release + 0.04);
  }

  function noise(start, dur, gain = 0.06, freq = 900, q = 0.8, opts = {}) {
    if (!ctx || !sfxOn) return;
    const { type = "bandpass", attack = 0.002, decay = true, sweepTo = null } = opts;
    const out = ensureBus();
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const k = i / len;
      data[i] = (Math.random() * 2 - 1) * (decay ? Math.pow(1 - k, 1.6) : 1);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    const t0 = ctx.currentTime + start;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, sweepTo), t0 + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t0);
  }

  function sweep(start, dur, from, to, gain = 0.05, opts = {}) {
    if (!ctx || !sfxOn) return;
    const { type = "sine", attack = 0.03, release = 0.05 } = opts;
    const out = ensureBus();
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release);
    osc.connect(g); g.connect(out);
    osc.start(t0); osc.stop(t0 + dur + release + 0.05);
  }

  /* 금속 타격 한 겹 — 이음쇠·자물쇠·다이얼의 '딸깍'을 만든다 */
  function metalHit(start, gain = 0.05, base = 2300, body = 180) {
    noise(start, 0.03, gain, base, 2.4, { type: "bandpass" });
    noise(start + 0.004, 0.055, gain * 0.6, base * 0.45, 1.4);
    tone(body, start, 0.05, { type: "sine", gain: gain * 0.9, attack: 0.002, release: 0.09 });
    tone(base * 0.72, start + 0.002, 0.02, { type: "square", gain: gain * 0.22, filter: { type: "highpass", freq: 900 } });
  }

  /* ─── 효과음 ─── */
  const sfx = {
    click() {
      resume();
      metalHit(0, 0.035, 2400, 210);
      tone(880, 0, 0.025, { type: "triangle", gain: 0.04 });
    },
    hover() { resume(); tone(1320, 0, 0.018, { type: "sine", gain: 0.016 }); },
    open() {
      resume();
      noise(0, 0.16, 0.035, 1100, 0.6);
      tone(300, 0, 0.06, { type: "sine", gain: 0.05 });
      tone(450, 0.05, 0.09, { type: "sine", gain: 0.035 });
      metalHit(0.02, 0.02, 1800, 160);
    },
    close() {
      resume();
      noise(0, 0.09, 0.022, 700);
      tone(380, 0, 0.05, { type: "sine", gain: 0.04 });
      metalHit(0.01, 0.02, 1500, 130);
    },
    pickup() {
      resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.07, 0.13, { type: "triangle", gain: 0.06 }));
      noise(0.02, 0.08, 0.03, 3200, 1.2); /* 반짝임 */
    },
    wrong() {
      resume();
      tone(146.8, 0, 0.14, { type: "sawtooth", gain: 0.05, filter: { type: "lowpass", freq: 520 } });
      tone(138.6, 0.03, 0.2, { type: "sawtooth", gain: 0.042, filter: { type: "lowpass", freq: 430 } });
      noise(0, 0.18, 0.025, 260);
      sweep(0.02, 0.22, 130, 70, 0.04, { type: "square" });
    },
    unlock() {
      resume();
      /* 1) 빗장이 풀리는 금속 이음 — 2) 텅 — 3) 놋쇠 울림 */
      noise(0, 0.08, 0.06, 1900);
      tone(98, 0.05, 0.18, { type: "square", gain: 0.045, filter: { type: "lowpass", freq: 620 } });
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.15 + i * 0.055, 0.45, { type: "sine", gain: 0.05 }));
      noise(0.0, 0.4, 0.03, 3600, 2.4);
    },
    riser() {
      resume();
      if (!ctx || !sfxOn) return;
      sweep(0, 1.25, 78, 300, 0.035);
      noise(0, 1.25, 0.022, 420, 0.7, { type: "bandpass", sweepTo: 1600, attack: 0.6, decay: false });
    },
    success() {
      resume();
      [261.63, 329.63, 392, 523.25].forEach((f, i) => tone(f, i * 0.1, 0.65, { type: "triangle", gain: 0.05 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.45 + i * 0.05, 1.2, { type: "sine", gain: 0.035 }));
    },
    tick() { resume(); noise(0, 0.011, 0.009, 3400); },
    /* 다이얼·드럼 한 칸 — 짧은 톱니 걸림 */
    dialTick() {
      resume();
      noise(0, 0.018, 0.05, 2800, 3.2);
      tone(1500, 0, 0.012, { type: "triangle", gain: 0.022 });
      tone(190, 0, 0.03, { type: "sine", gain: 0.035, release: 0.05 });
    },
    dialSnap() {
      resume();
      metalHit(0, 0.055, 1900, 150);
      noise(0.01, 0.09, 0.025, 900, 2.0);
    },
    /* 약수 블록 떼기 — 나무토막이 칸에서 빠지는 소리 */
    blockPop() {
      resume();
      noise(0, 0.035, 0.055, 1200, 1.2);
      tone(420, 0, 0.05, { type: "triangle", gain: 0.05, glideTo: 260, release: 0.08 });
      tone(760, 0.01, 0.03, { type: "sine", gain: 0.03 });
    },
    blockReject() {
      resume();
      tone(150, 0, 0.09, { type: "square", gain: 0.04, filter: { type: "lowpass", freq: 420 } });
      noise(0, 0.07, 0.035, 380, 1.0);
    },
    /* 회로 스위치 — 철컥 + 스프링 */
    leverClack(on = true) {
      resume();
      const y = on ? 1 : 0.82;
      metalHit(0, 0.07 * y, 2100, 120);
      noise(0.03, 0.06, 0.05 * y, 620, 2.4);
      tone(84, 0.02, 0.09, { type: "square", gain: 0.045 * y, filter: { type: "lowpass", freq: 340 } });
      if (on) noise(0.05, 0.16, 0.022, 5200, 3.0, { type: "bandpass" });
    },
    spark() {
      resume();
      for (let i = 0; i < 4; i++) noise(i * 0.018, 0.03, 0.035, 3800 + Math.random() * 2600, 3.0);
      tone(3200, 0, 0.02, { type: "square", gain: 0.018 });
    },
    powerUp() {
      resume();
      sweep(0, 0.9, 46, 118, 0.06, { type: "sawtooth", attack: 0.25, release: 0.25 });
      sweep(0.05, 0.8, 92, 236, 0.03, { type: "sine", attack: 0.3, release: 0.2 });
      noise(0.1, 1.0, 0.02, 120, 0.8, { type: "lowpass", attack: 0.4, decay: false });
    },
    /* 무거운 금고 문 — 빗장 풀림 + 철문 울림 + 공기 빠지는 소리 */
    safeOpen() {
      resume();
      if (!sfxOn) return;
      metalHit(0, 0.09, 1700, 90);
      tone(52, 0.02, 0.55, { type: "sawtooth", gain: 0.07, filter: { type: "lowpass", freq: 220 }, attack: 0.05, release: 0.4 });
      sweep(0.08, 1.0, 70, 42, 0.08, { type: "sine", attack: 0.2, release: 0.5 });
      noise(0.15, 1.3, 0.035, 240, 0.7, { type: "bandpass", attack: 0.2, decay: false, sweepTo: 720 });
      noise(0.5, 0.6, 0.03, 4200, 0.8, { type: "highpass", attack: 0.15 });
      metalHit(0.55, 0.06, 1300, 74);
      [196, 293.66, 392].forEach((f, i) => tone(f, 0.62 + i * 0.07, 0.9, { type: "sine", gain: 0.03 }));
    },
    doorCreak() {
      resume();
      if (!ctx || !sfxOn) return;
      const out = ensureBus();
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
      osc.connect(f); f.connect(g); g.connect(out);
      osc.start(t0); lfo.start(t0);
      osc.stop(t0 + 1.05); lfo.stop(t0 + 1.05);
      noise(0.03, 0.45, 0.02, 340);
      /* 경첩이 마지막에 툭 떨어지는 소리 */
      metalHit(0.72, 0.045, 1500, 110);
    },
    doorOpen() {
      resume();
      if (!sfxOn) return;
      metalHit(0, 0.06, 1900, 130);
      noise(0.02, 0.5, 0.035, 300, 0.7, { type: "bandpass", sweepTo: 900, decay: false });
      sweep(0.05, 0.6, 60, 180, 0.04, { type: "sine", attack: 0.2 });
      noise(0.2, 1.4, 0.028, 2600, 0.6, { type: "highpass", attack: 0.5, decay: false });
    },
    lockClick() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.05, 0.09, 2800);
      tone(1240, 0.015, 0.03, { type: "square", gain: 0.028 });
      tone(176, 0.06, 0.12, { type: "sine", gain: 0.06 });
      metalHit(0.01, 0.04, 2400, 140);
    },
    /* 종이 넘김 — 방 전환·책장 */
    paper() {
      resume();
      if (!sfxOn) return;
      noise(0, 0.22, 0.05, 1600, 0.5);
      noise(0.06, 0.18, 0.035, 2600, 0.7);
      noise(0.02, 0.1, 0.02, 3800, 1.2);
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
      const out = ensureBus();
      const t0 = ctx.currentTime + 0.1;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 62;
      osc.connect(g); g.connect(out);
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
      tone(1046.5, 0.0, 0.8, { type: "sine", gain: 0.014 });
      tone(1318.5, 0.12, 0.6, { type: "sine", gain: 0.01 });
    },
    /* 거울 깨짐 */
    mirror() {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < 6; i++) noise(i * 0.035, 0.12, 0.035, 2500 + Math.random() * 3500, 2.2);
      [1568, 2093, 2637].forEach((f, i) => tone(f, 0.05 + i * 0.04, 0.25, { type: "triangle", gain: 0.018 }));
      sweep(0.1, 0.7, 140, 60, 0.03);
    },
    /* 카메라 줌·화면 흔들림 */
    zoom() {
      resume();
      sweep(0, 0.45, 70, 42, 0.05, { type: "sine", attack: 0.12 });
      noise(0, 0.5, 0.03, 320, 0.6, { type: "bandpass", sweepTo: 1400, attack: 0.15, decay: false });
    },
    whoosh() {
      resume();
      noise(0, 0.45, 0.045, 480, 0.6, { type: "bandpass", sweepTo: 2200, attack: 0.12, decay: false });
    },
    /* 새벽 화음 — 엔딩 */
    dawn() {
      resume();
      [130.81, 196, 261.63, 329.63, 392].forEach((f, i) => tone(f, i * 0.18, 2.4, { type: "sine", gain: 0.032 }));
      noise(0, 2.2, 0.02, 5200, 0.5, { type: "highpass", attack: 0.8, decay: false });
    },
    footsteps(steps = 4, gap = 0.4, start = 0.03) {
      resume();
      if (!sfxOn) return;
      for (let i = 0; i < steps; i++) {
        const t = start + i * gap;
        noise(t, 0.09, 0.045, 190);
        tone(58, t, 0.08, { type: "sine", gain: 0.045 });
        noise(t + 0.01, 0.05, 0.02, 1400 + i * 120, 1.0); /* 신발 바닥 */
      }
    },
  };

  /* ─── 환경음 — 방마다 깔리는 낮은 배경 (효과음 토글·음량에 연동) ─── */
  const ambient = { kind: "off", nodes: [], gain: null, fade: 0 };
  const AMBIENT_LEVEL = { classroom: 0.016, corridor: 0.024, club: 0.018, broadcast: 0.02, office: 0.016, tower: 0.026, repair: 0.014 };
  function stopAmbientNodes() {
    ambient.nodes.forEach((n) => { try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch (e) {} });
    ambient.nodes = [];
    ambient.gain = null;
  }
  function setAmbient(kind) {
    if (kind === ambient.kind && !(kind === "off")) return;
    ambient.kind = kind;
    const c = ensureCtx();
    if (!c) return;
    const prev = ambient.gain;
    /* 이전 환경음 노드는 따로 담아 0.5초 페이드아웃 뒤에 정지한다 — 새로 시작한 ambient.nodes 를 끊지 않게 */
    const oldNodes = ambient.nodes.slice();
    ambient.nodes = [];
    ambient.gain = null;
    if (prev) {
      try {
        const t = c.currentTime;
        prev.gain.cancelScheduledValues(t);
        prev.gain.setValueAtTime(prev.gain.value, t);
        prev.gain.linearRampToValueAtTime(0.0001, t + 0.5);
      } catch (e) {}
    }
    if (oldNodes.length) {
      setTimeout(() => {
        oldNodes.forEach((n) => { try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch (e) {} });
      }, 520);
    }
    if (kind === "off" || !AMBIENT_LEVEL[kind]) return;
    const out = ensureBus();
    if (!out) return;
    const g = c.createGain();
    const lvl = AMBIENT_LEVEL[kind] * (sfxOn ? 1 : 0);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, lvl), c.currentTime + 1.2);
    g.connect(out);
    ambient.gain = g;
    ambient.nodes.push(g);
    /* 낮은 방 울림 (두 개의 저음) */
    const base = { classroom: 55, corridor: 50, club: 62, broadcast: 58, office: 52, tower: 44, repair: 60 }[kind] || 55;
    [1, 1.5].forEach((mul, i) => {
      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = i ? "triangle" : "sine";
      osc.frequency.value = base * mul;
      og.gain.value = i ? 0.28 : 0.55;
      osc.connect(og); og.connect(g);
      osc.start();
      ambient.nodes.push(osc, og);
    });
    /* 공기 흐르는 소리 — 필터를 아주 느리게 흔든다 */
    const len = Math.floor(c.sampleRate * 4);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    const src = c.createBufferSource();
    src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = { classroom: 320, corridor: 240, club: 520, broadcast: 780, office: 300, tower: 420, repair: 600 }[kind] || 320;
    f.Q.value = 0.5;
    const ng = c.createGain();
    ng.gain.value = 0.5;
    src.connect(f); f.connect(ng); ng.connect(g);
    src.start();
    ambient.nodes.push(src, f, ng);
    /* 복도 형광등·방송실 전류는 120Hz 버즈를 살짝 얹는다 */
    if (kind === "corridor" || kind === "broadcast" || kind === "club") {
      const buzz = c.createOscillator();
      const bg = c.createGain();
      buzz.type = "sawtooth";
      buzz.frequency.value = kind === "broadcast" ? 90 : 120;
      const bf = c.createBiquadFilter();
      bf.type = "bandpass"; bf.frequency.value = kind === "broadcast" ? 760 : 480; bf.Q.value = 2.5;
      bg.gain.value = 0.08;
      buzz.connect(bf); bf.connect(bg); bg.connect(g);
      buzz.start();
      ambient.nodes.push(buzz, bf, bg);
    }
  }
  function refreshAmbientGain() {
    if (!ambient.gain || !ctx) return;
    const lvl = (AMBIENT_LEVEL[ambient.kind] || 0) * (sfxOn ? 1 : 0);
    try {
      const t = ctx.currentTime;
      ambient.gain.gain.cancelScheduledValues(t);
      ambient.gain.gain.setValueAtTime(ambient.gain.gain.value, t);
      ambient.gain.gain.linearRampToValueAtTime(Math.max(0.0001, lvl), t + 0.25);
    } catch (e) {}
  }

  /* ─── BGM ─── */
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

  /* ─── 보이스 — 인트로·엔딩·라디오. 음량·보이스 토글에 그대로 연동 ─── */
  const voice = { el: null, url: "", onEnd: null, playing: false };
  function applyVoiceVolume() {
    if (!voice.el) return;
    const v = Math.max(0, Math.min(1, Number(bgmVolume) || 0));
    voice.el.volume = Math.max(0, Math.min(1, v * 0.95));
    voice.el.muted = !voiceOn || v <= 0.001;
  }
  function stopVoice() {
    if (voice.el) {
      try { voice.el.pause(); voice.el.currentTime = 0; } catch (e) {}
      try { voice.el.onended = null; } catch (e) {}
    }
    voice.el = null; voice.url = ""; voice.playing = false;
  }
  function playVoice(url, opts = {}) {
    stopVoice();
    if (!voiceOn) return false;
    const v = Math.max(0, Math.min(1, Number(bgmVolume) || 0));
    if (v <= 0.001) return false;
    try {
      const a = new Audio(url);
      a.preload = "auto";
      a._url = url;
      voice.el = a; voice.url = url; voice.playing = true;
      voice.onEnd = typeof opts.onEnd === "function" ? opts.onEnd : null;
      applyVoiceVolume();
      a.onended = () => {
        if (voice.el === a) { voice.playing = false; }
        const cb = voice.onEnd;
        voice.onEnd = null;
        if (cb) { try { cb(); } catch (e) {} }
      };
      a.onerror = () => { if (voice.el === a) voice.playing = false; };
      const p = a.play();
      if (p && p.catch) p.catch(() => { if (voice.el === a) voice.playing = false; });
      return true;
    } catch (e) { voice.playing = false; return false; }
  }
  function toggleVoicePlay(url, opts = {}) {
    if (voice.playing && voice.url === url) { stopVoice(); return false; }
    return playVoice(url, opts);
  }

  return {
    sfx,
    duck,
    haptic(pattern) {
      try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
    },
    pauseForBackground, resumeFromBackground,
    get hiddenPaused() { return bgPausedByHidden; },
    get bgmPaused() { return bgm ? bgm.paused : null; },
    unlockAudio() { resume(); if (bgmOn) playBgm(); },
    restoreBgm() { clearTimeout(duckTimer); if (bgm && bgmOn) fadeBgm(bgmVolume, 600); },
    initBgm, playBgm, stopBgm,
    setAmbient, stopAmbient: () => setAmbient("off"),
    playVoice, stopVoice, toggleVoicePlay,
    /* 검수용 — 지금 BGM 볼륨(페이드·덕킹 검증에 쓴다) */
    get bgmNow() { return bgm ? bgm.volume : -1; },
    get bgmTarget() { return bgmVolume; },
    get bgmOn() { return bgmOn; },
    get voiceOn() { return voiceOn; },
    get voicePlaying() { return !!voice.playing; },
    get voiceUrl() { return voice.url; },
    get voiceVolume() { return voice.el ? voice.el.volume : -1; },
    get voiceMuted() { return voice.el ? voice.el.muted : null; },
    get ambientKind() { return ambient.kind; },
    get unlocked() { return unlocked; },
    setBgm(on) { bgmOn = !!on; if (bgmOn) playBgm(); else { clearDuck(); stopBgm(); } },
    setSfx(on) { sfxOn = !!on; refreshAmbientGain(); },
    setVoice(on) {
      voiceOn = !!on;
      if (!voiceOn) stopVoice();
      else applyVoiceVolume();
    },
    setVolume(v) {
      bgmVolume = Math.max(0, Math.min(1, v));
      sfxVol = bgmVolume;
      if (bgm && bgmOn) fadeBgm(bgmVolume, 300);
      if (bus && ctx) { try { bus.gain.setTargetAtTime(sfxBusGain(), ctx.currentTime, 0.05); } catch (e) {} }
      applyVoiceVolume();
      refreshAmbientGain();
    },
    /* 검수용 — 지금 효과음·환경음 공통 버스 게인 */
    get sfxNow() { return bus ? bus.gain.value : -1; },
    get state() { return { bgmOn, sfxOn, voiceOn, bgmVolume }; },
  };
})();

if (typeof window !== "undefined") window.Sound = Sound;
