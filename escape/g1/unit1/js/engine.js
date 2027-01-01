/* ==========================================================================
   engine.js — EP01 「소수 씨앗 항아리」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 영상 · 방 이동 · 대화
   · 퍼즐(소수 카드 다이얼 / 양분관 밸브 / 약수 블록 / 검산 입력 / 쌍둥이 종의 문 / 부러진 톱니)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "seventhDoor.ep01.v2"; /* 이름은 바꾸지 않는다 — 저장된 진행 기록이 사라진다 */
  const DEFAULT_NAME = "다온";
  const ANON_NAMES = [DEFAULT_NAME, "탐정", "이름 없는 견습생"];
  const isAnonName = (n) => !n || ANON_NAMES.includes(n);
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, repairs: {}, items: {}, combined: {}, sieveDone: false, tapeFound: false, endingSeen: false };
  }
  const state = {
    name: "",
    stage: 1,
    bgm: true,
    sfx: true,
    voice: true,
    vol: 0.45,
    bright: 0.9,
    unlocked: false,
    normalSeen: false,   /* 최초 클리어 기록 — 저장해 두고 지우지 않는다 */
    trueSeen: false,
    runNormalSeen: false, /* 이번 판에서 엔딩을 다시 봤는지 — 새 판마다 초기화 */
    runTrueSeen: false,
    progress: { 1: blankProgress(), 2: blankProgress() },
    traps: [],
    heldItem: null,
    stageStartedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [] };
  let puzzleCtx = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  let modalReturnFocus = null; /* 모달을 열기 전 초점이 있던 자리 — 닫을 때 그 버튼으로 돌려놓는다 */
  /* '한 번 더 누르면 지워짐' 예약 상태를 풀어 둔다 (설정 창을 닫거나 9초가 지나면) */
  function disarmReset() {
    clearInterval(resetTick);
    clearTimeout(resetTimer);
    resetTick = null;
    resetTimer = null;
    resetArmed = false;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  let saveDisabled = false;
  /* 3연속 오답 — 3초 쉬었다가 다시 (P님 검토 기준: 짧은 대기) */
  const COOL_SECONDS = 3;
  let wrongStreak = 0;
  let coolUntil = 0;
  let coolTimer = null;
  let lastHotspot = null; /* 검수용 — 마지막으로 연 핫스팟 id */
  const tr = { timers: [], active: false };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 장치를 열거나 틀렸을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
     올라오지 않게 하고, 키보드로 푼 단계가 넘어갈 때 초점을 이어 주는 데만 쓴다. */
  let kbMode = false;
  const touchPrimary = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  document.addEventListener("keydown", (e) => {
    const k = String(e.key || "");
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  const isTextEntry = (el) => !!el && el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|hidden)$/i.test(el.type || "text");

  /* ───────────────────────── 저장 ───────────────────────── */
  let saveOk = true; /* 저장이 막힌 환경(시크릿 모드·저장 차단)에서는 사실대로 알린다 */
  function saveNote() {
    const el = $("saveStateNote");
    if (!el) return;
    el.textContent = saveOk
      ? "진행 상황은 자동 저장됩니다."
      : "이 브라우저에서는 진행이 저장되지 않습니다. 창을 닫으면 처음부터 시작합니다.";
  }
  function save() {
    if (saveDisabled) return; /* 진행 기록 지우기 직후 — 다시 쓰지 않는다 */
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveOk = true; } catch (e) { if (saveOk) { saveOk = false; saveNote(); } }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      const cleanProg = (x) => {
        const base = blankProgress();
        if (!x || typeof x !== "object") return base;
        for (const k of ["solved","found","visited","hints","wrong","repairs","items","combined"]) {
          if (x[k] && typeof x[k] === "object" && !Array.isArray(x[k])) base[k] = x[k];
        }
        base.room = Math.max(0, Math.min(9, Math.floor(Number(x.room) || 0)));
        base.sieveDone = !!x.sieveDone; base.tapeFound = !!x.tapeFound; base.endingSeen = !!x.endingSeen;
        return base;
      };
      d.progress = { 1: cleanProg(d.progress && d.progress[1]), 2: cleanProg(d.progress && d.progress[2]) };
      d.stage = d.stage === 2 ? 2 : 1;
      d.name = typeof d.name === "string" ? d.name.slice(0, 14) : "";
      d.traps = Array.isArray(d.traps) ? d.traps.filter((t) => t && typeof t.text === "string").slice(-50) : [];
      d.elapsed = Math.max(0, Math.min(86400000, Number(d.elapsed) || 0));
      d.vol = Math.max(0, Math.min(1, Number(d.vol)));
      if (!Number.isFinite(d.vol)) d.vol = 0.45;
      d.bright = [0.66, 0.9, 1.08].includes(Number(d.bright)) ? Number(d.bright) : 0.9;
      return d;
    } catch (e) { return null; }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ─── 기록 시간 ───
     stageStartedAt = 지금 화면을 보고 있는 구간의 시작, elapsed = 지난 구간들의 합.
     탭을 떠나 있던 시간(자리를 비웠거나 다음 날 이어하기)은 빼고, 실제로 플레이한
     시간만 센다. 예전에는 시작 시각만 저장해 두고 엔딩에서 빼서, 하루 뒤에
     이어하기만 해도 '기록 시간 24:00:00'처럼 부풀었다. */
  /* 지금 구간을 정산하고 시계를 멈춘다(0) — 탭을 떠난 동안의 시간은 세지 않는다.
     게임 화면으로 돌아오면 그때부터 새 구간을 잰다(visibilitychange·showScreen). */
  function clockAccrue() {
    if (!state.stageStartedAt) return;
    const seg = Date.now() - state.stageStartedAt;
    if (seg > 0) state.elapsed = (Number(state.elapsed) || 0) + seg;
    state.stageStartedAt = 0;
    save();
  }
  function clockTotal() {
    const seg = state.stageStartedAt ? Math.max(0, Date.now() - state.stageStartedAt) : 0;
    return (Number(state.elapsed) || 0) + seg;
  }

  /* ───────────────────────── 유틸 ───────────────────────── */
  function fmtTime(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  function toast(text, kind = "") {
    const box = $("toasts");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  /* 모달 안에서 Tab으로 이동할 수 있는 보이는 칸들 (초점 잠금·순환에 쓴다) */
  function modalFocusables(m) {
    return [...m.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
    );
  }
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 초점이 있던 버튼(단서·설정·자물쇠 등)을 기억해 둔다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      modalReturnFocus = ae && ae !== document.body && !m.contains(ae) ? ae : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 열 때마다 맨 위(제목·안내)부터 보이게 하고, 첫 칸 초점은 스크롤 없이 옮긴다.
       예전에는 초점이 본문 아래 칸으로 가면서 모바일에서 모달 제목이 화면 밖으로 밀렸다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    /* 시트마다 첫 초점을 따로 정할 수 있다(단서 시트는 '단서 열기', 새로 시작 확인은 '이어하기') — 없으면 첫 입력칸·버튼 */
    let focusable = focusOverride || m.querySelector("input, button:not(.close-x)");
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문을 가리지 않게. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    if (!focusOverride && touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const visible = (b) => b && !b.hidden && !b.disabled && b.getClientRects().length > 0;
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat([...m.querySelectorAll("button:not(.close-x):not([disabled])")])
        .find(visible);
      if (alt) focusable = alt;
      else if (card) {
        if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
        focusable = card;
      }
    }
    if (focusable) setTimeout(() => { try { focusable.focus({ preventScroll: true }); } catch (e) { focusable.focus(); } }, 90);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    /* 퍼즐을 닫으면 진행 중이던 연속 오답 대기 타이머도 거둔다 */
    if (el.id === "puzzleModal") endCooldown();
    /* 설정을 닫으면 '한 번 더 누르면 지워짐' 예약 상태도 풀어 둔다 — 다시 열었을 때 예약 상태로 남지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    if (el.id === "explainModal") afterExplanationClosed();
    /* 닫은 뒤에는 열기 전 초점 자리(단서·설정·자물쇠 버튼 등)로 되돌린다. 그 자리가 사라졌거나
       화면에 없으면(다른 화면으로 넘어갔으면) 초점을 옮기지 않는다 */
    if (modalReturnFocus) {
      const back = modalReturnFocus;
      modalReturnFocus = null;
      if (document.contains(back) && back.getClientRects().length) {
        try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
      }
    }
  }
  function anyModalOpen() { return !!document.querySelector(".modal.open"); }

  /* ───────────────────── PRO: 보이스 · 진동 · 방 상태 연출 ───────────────────── */
  const VOICE = {
    intro: "./assets/audio/voice-intro.mp3",
    radio: "./assets/audio/voice-radio.mp3",
    "ending-normal": "./assets/audio/voice-ending-normal.mp3",
    "ending-true": "./assets/audio/voice-ending-true.mp3?v=2",
  };
  function voiceAllowed() { return state.voice !== false && Number(state.vol) > 0.001; }
  function playVoiceKey(key, opts) {
    const url = VOICE[key];
    if (!url || !voiceAllowed()) return false;
    Sound.unlockAudio();
    return Sound.playVoice(url, opts || {});
  }
  function haptic(p) { try { if (Sound.haptic) Sound.haptic(p); } catch (e) {} }
  function pointIn(ev, el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  }

  /* 방 상태 변화 — 장치를 풀면 방의 조명·문·금고가 실제로 바뀐다.
     좌표(%)는 배경 그림(1600×900) 기준. #roomFx 는 sceneImageRect 에 맞춰 놓인다. */
  const ROOM_FX = {
    s1r1: `<div class="fxl s1r1-locker"><i class="inner"></i><i class="door"></i></div>
           <div class="fx-sparks"><b></b><b></b><b></b><b></b><b></b></div>`,
    s1r2: `<div class="s1r2-wash"></div>
           <div class="s1r2-tube" style="left:49%;top:14%;width:10%"></div>
           <div class="s1r2-tube" style="left:48.5%;top:23.5%;width:8%"></div>
           <div class="s1r2-tube" style="left:50%;top:29%;width:6%"></div>
           <div class="s1r2-pool" style="left:30%;top:52%;width:44%;height:40%"></div>`,
    s1r3: `<div class="fxl s1r3-desk"></div>
           <div class="fxl s1r3-monitor"><i class="screen"></i></div>
           <div class="fxl s1r3-drawer"></div>`,
    s1r4: `<div class="s1r4-wash"></div>
           <div class="s1r4-beacon"></div>
           <div class="s1r4-faders"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`,
    s1r5: `<div class="fxl s1r5-safe"><i class="inside"></i><i class="door"></i></div>
           <div class="s1r5-exit"></div>
           <div class="s1r5-shaft"></div>`,
    s2r1: `<div class="fxl s2r1-clock"></div>
           <div class="fxl s2r1-locker"></div>`,
    s2r2: `<div class="s2r2-warm"></div>
           <div class="fxl s2r2-book"></div>
           <div class="fx-sparks warm"><b></b><b></b><b></b><b></b></div>`,
    s2r3: `<div class="s2r3-wash"></div>
           <div class="s2r3-dawn"></div>
           <div class="fxl s2r3-face"></div>
           <div class="fxl s2r3-gear"></div>`,
  };
  let fxRoom = null;
  function layoutRoomFx() {
    const box = $("roomFx");
    if (!box || !box.innerHTML) return;
    const ir = sceneImageRect();
    if (!ir) return;
    box.style.left = ir.x + "px";
    box.style.top = ir.y + "px";
    box.style.width = ir.w + "px";
    box.style.height = ir.h + "px";
  }
  function renderRoomFx(room) {
    const box = $("roomFx");
    if (!box || !room) return;
    if (fxRoom !== room.id) {
      fxRoom = room.id;
      box.className = "room-fx fx-" + room.id;
      box.innerHTML = ROOM_FX[room.id] || "";
    }
    layoutRoomFx();
    const solved = roomSolved(room);
    if (solved && !box.classList.contains("on")) {
      requestAnimationFrame(() => { box.classList.add("on"); layoutRoomFx(); });
    } else if (!solved) {
      box.classList.remove("on");
    }
  }
  function cameraPunch() {
    const st = $("stage");
    if (!st) return;
    st.classList.remove("cam-punch");
    void st.offsetWidth;
    st.classList.add("cam-punch");
    if (Sound.sfx.zoom) Sound.sfx.zoom();
    setTimeout(() => st.classList.remove("cam-punch"), 1250);
  }
  let doorFxActive = false;
  function playDoorFx(h, cb) {
    const fx = $("doorFx"), st = $("stage");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fx || !st || reduce) { if (cb) cb(); return; }
    doorFxActive = true;
    const ir = sceneImageRect();
    let dx = "50%", dy = "50%", ox = "50%", oy = "45%";
    if (ir) {
      const x = ir.x + h.x / 100 * ir.w, y = ir.y + h.y / 100 * ir.h;
      dx = x + "px"; dy = y + "px";
      const stRect = st.getBoundingClientRect();
      ox = ((x - stRect.left) / stRect.width * 100).toFixed(1) + "%";
      oy = ((y - stRect.top) / stRect.height * 100).toFixed(1) + "%";
    }
    fx.style.setProperty("--dx", dx);
    fx.style.setProperty("--dy", dy);
    st.style.setProperty("--zoom-ox", ox);
    st.style.setProperty("--zoom-oy", oy);
    fx.className = "door-fx";
    void fx.offsetWidth;
    fx.className = "door-fx run";
    st.classList.remove("door-zoom");
    void st.offsetWidth;
    st.classList.add("door-zoom");
    if (Sound.sfx.doorOpen) Sound.sfx.doorOpen();
    Sound.duck && Sound.duck(1500, 0.55);
    haptic(30);
    setTimeout(() => { if (cb) cb(); }, 820);
    setTimeout(() => {
      fx.className = "door-fx";
      st.classList.remove("door-zoom");
      doorFxActive = false;
    }, 1350);
  }
  /* 라디오 주파수 잡음 — 보이스가 흐르는 동안 옅게 깔아 '88.5' 질감을 준다 */
  let radioToneTimer = 0;
  function startRadioTone(room, ms) {
    clearTimeout(radioToneTimer);
    const el = $("radioTone");
    if (!el) return;
    el.classList.add("on");
    radioToneTimer = setTimeout(() => el.classList.remove("on"), ms);
  }
  function stopRadioTone() {
    clearTimeout(radioToneTimer);
    const el = $("radioTone");
    if (el) el.classList.remove("on");
  }
  /* 첫 시작에 반신 컷아웃과 보이스를 미리 받아 둔다 — 인물 교체가 끊기지 않고, 엔딩 보이스가 바로 시작된다 */
  let assetsWarmed = false;
  function warmAssets() {
    if (assetsWarmed) return;
    assetsWarmed = true;
    try {
      Object.values(GAME.characters || {}).forEach((c) => { if (c.bust) { const im = new Image(); im.src = c.bust; } });
      Object.values(GAME.stages || {}).forEach((st) => (st.rooms || []).forEach((r) => { if (r.bg) { const im = new Image(); im.loading = "lazy"; im.src = r.bg; } }));
    } catch (e) {}
    try {
      ["ending-normal", "ending-true", "radio"].forEach((k) => {
        if (!VOICE[k]) return;
        const a = new Audio();
        a.preload = "auto";
        a.src = VOICE[k];
      });
    } catch (e) {}
  }
  function roomAmbient(id) {
    const map = { s1r1: "classroom", s1r2: "corridor", s1r3: "club", s1r4: "broadcast", s1r5: "office", s2r1: "classroom", s2r2: "repair", s2r3: "tower" };
    Sound.setAmbient && Sound.setAmbient(map[id] || "off");
  }
  function stageData(n = state.stage) { return GAME.stages[n]; }
  function prog(n = state.stage) {
    if (!state.progress[n]) state.progress[n] = blankProgress();
    const p = state.progress[n];
    if (!p.items || typeof p.items !== "object") p.items = {};
    if (!p.found) p.found = {};
    if (!p.solved) p.solved = {};
    if (!p.visited) p.visited = {};
    if (!p.combined || typeof p.combined !== "object") p.combined = {};
    return p;
  }
  function solvedCount(n = state.stage) {
    const sd = stageData(n);
    return sd.rooms.filter((r) => prog(n).solved[r.id]).length;
  }
  function stageComplete(n = state.stage) {
    return solvedCount(n) === stageData(n).rooms.length;
  }
  function roomById(id) {
    for (const k of [1, 2]) {
      const r = GAME.stages[k].rooms.find((x) => x.id === id);
      if (r) return r;
    }
    return null;
  }

  /* ───────────────────────── 타이틀 · 인트로 ───────────────────────── */
  function buildMotes() {
    const box = $("motes");
    if (!box) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 24; i++) {
      const d = document.createElement("span");
      d.className = "mote";
      d.style.left = Math.random() * 100 + "%";
      d.style.top = 40 + Math.random() * 60 + "%";
      d.style.animationDuration = 10 + Math.random() * 15 + "s";
      d.style.animationDelay = -Math.random() * 20 + "s";
      d.style.opacity = 0.2 + Math.random() * 0.55;
      if (Math.random() > 0.7) { d.style.width = "3px"; d.style.height = "3px"; }
      frag.appendChild(d);
    }
    box.appendChild(frag);
  }
  function buildAmbient() {
    const box = $("ambient");
    if (!box) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 14; i++) {
      const d = document.createElement("span");
      d.className = "mote";
      d.style.left = Math.random() * 100 + "%";
      d.style.top = Math.random() * 100 + "%";
      d.style.animationDuration = 15 + Math.random() * 18 + "s";
      d.style.animationDelay = -Math.random() * 24 + "s";
      d.style.opacity = 0.15 + Math.random() * 0.35;
      frag.appendChild(d);
    }
    box.appendChild(frag);
  }

  /* 인트로 — 7초 영상(intro.mp4). 자동 재생이 막히면 포스터에서 8초 뒤 넘어간다. */
  const intro = { active: false, timer: null, sound: false };
  const introVideo = () => $("introVideo");
  /* 이어하기 세이브가 있으면 인트로를 다시 보여 주지 않는다 */
  function savedHasProgress(d) {
    if (!d) return false;
    if (d.unlocked || d.normalSeen || d.trueSeen) return true;
    const pr = d.progress || {};
    return [1, 2].some((n) => {
      const p = pr[n] || {};
      return Object.keys(p.solved || {}).length > 0 || (p.room || 0) > 0 || Object.keys(p.found || {}).length > 0;
    });
  }
  function initIntro(skipNow) {
    const v = introVideo();
    if (v) {
      v.addEventListener("ended", () => endIntro(false));
      v.addEventListener("error", () => { if (intro.active) setTimeout(() => endIntro(false), 900); });
      v.addEventListener("timeupdate", () => {
        if (!intro.active || !v.duration) return;
        $("introProgress").style.width = Math.min(100, (v.currentTime / v.duration) * 100) + "%";
      });
    }
    if ($("introSkip")) $("introSkip").addEventListener("click", () => endIntro(true));
    if ($("introSound")) $("introSound").addEventListener("click", toggleIntroSound);
    if ($("introReplay")) $("introReplay").addEventListener("click", showIntro);
    if (skipNow) {
      /* 첫 화면부터 타이틀을 바로 쓸 수 있게 — '인트로' 버튼으로 언제든 다시 본다 */
      intro.active = false;
      const el = $("introLayer");
      if (el) { el.classList.add("off"); }
      return;
    }
    showIntro();
  }

  function showIntro() {
    const el = $("introLayer");
    if (!el) return;
    const v = introVideo();
    Sound.stopVoice && Sound.stopVoice();
    intro.active = true;
    intro.sound = false;
    el.classList.remove("off");
    $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    $("introProgress").style.width = "0%";
    Sound.stopBgm();
    clearInterval(intro.timer);
    if (v) {
      try {
        v.muted = true;
        v.currentTime = 0;
        const pr = v.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) {}
    }
    const t0 = Date.now();
    const fallback = 9000;
    intro.timer = setInterval(() => {
      if (!intro.active) { clearInterval(intro.timer); return; }
      if (v && v.duration && !v.paused) return;
      if (Date.now() - t0 >= fallback) { clearInterval(intro.timer); endIntro(false); }
    }, 200);
  }

  function toggleIntroSound() {
    intro.sound = !intro.sound;
    Sound.unlockAudio();
    const v = introVideo();
    if (v) {
      v.muted = !intro.sound;
      if (intro.sound) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    }
    state.bgm = intro.sound;
    Sound.setBgm(state.bgm);
    syncTitleControls();
    save();
    if (intro.sound) {
      Sound.sfx.chime();
      playVoiceKey("intro");
      $("introSound").innerHTML = '<span class="ico">🔊</span><span>소리 끄기</span>';
    } else {
      Sound.stopVoice && Sound.stopVoice();
      $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    }
  }

  function endIntro(fromClick) {
    if (!intro.active) return;
    intro.active = false;
    clearInterval(intro.timer);
    const v = introVideo();
    if (v) { try { v.pause(); v.muted = true; } catch (e) {} }
    $("introLayer").classList.add("off");
    if (state.bgm && (fromClick || intro.sound || Sound.unlocked)) Sound.playBgm();
    /* 인트로 보이스가 아직 읽는 중이면 타이틀 BGM을 낮춰 목소리가 끝까지 들리게 한다 */
    if (Sound.voicePlaying && Sound.voiceUrl && Sound.voiceUrl.indexOf("voice-intro") >= 0) Sound.duck && Sound.duck(12000, 0.35);
    syncTitleControls();
    refreshContinue();
    if (fromClick) Sound.sfx.paper();
  }

  /* ───────────────────────── 방 전환 ───────────────────────── */
  function playTransition(target, label, onSwap, onDone) {
    const o = $("trOverlay");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!o || reduce) {
      if (onSwap) onSwap();
      if (onDone) onDone();
      return;
    }
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    tr.active = true;
    o.classList.remove("running", "on", "true");
    if (target && target.trueStage) o.classList.add("true");
    o.classList.add("on");
    $("trKicker").textContent = target.kicker || "";
    $("trTitle").textContent = target.name || "";
    $("trSub").textContent = target.topic || "";
    $("trSteps").textContent = label || "";
    buildTransitionPapers();
    Sound.sfx.paper();
    /* 방을 넘는 2.1초 동안 BGM을 살짝 내려 종이·문·발소리가 묻히지 않게 한다 */
    Sound.duck && Sound.duck(1700, 0.6);
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    tr.timers.push(setTimeout(() => Sound.sfx.doorCreak(), 780));
    tr.timers.push(setTimeout(() => { if (onSwap) onSwap(); }, 560));
    void o.offsetWidth;
    o.classList.add("running");
    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on", "true");
      tr.active = false;
      if (onDone) onDone();
    }, 2100));
  }
  function buildTransitionPapers() {
    const box = $("trPapers");
    if (!box) return;
    box.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      const p = document.createElement("span");
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDelay = (Math.random() * 0.7).toFixed(2) + "s";
      p.style.animationDuration = (1.1 + Math.random() * 0.8).toFixed(2) + "s";
      p.style.transform = `rotate(${Math.random() * 40 - 20}deg)`;
      box.appendChild(p);
    }
  }

  function flashBurst() {
    const box = document.createElement("div");
    box.className = "burst";
    for (let i = 0; i < 20; i++) {
      const s = document.createElement("span");
      const a = (Math.PI * 2 * i) / 20 + Math.random() * 0.3;
      const d = 70 + Math.random() * 170;
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d + "px");
      s.style.animationDelay = Math.random() * 0.06 + "s";
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1300);
  }

  /* ───────────────────────── 화면 · 설정 ───────────────────────── */
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    /* 기록 시간은 게임 화면에 있는 동안만 흐른다 — 타이틀·엔딩으로 나가면 정산하고 멈춘다 */
    if (id === "screen-game") {
      if (!state.stageStartedAt) state.stageStartedAt = Date.now();
    } else if (state.stageStartedAt) {
      clockAccrue();
    }
  }
  function applyBright() {
    document.documentElement.style.setProperty("--bright", state.bright.toFixed(2));
  }
  function applySound() {
    Sound.setBgm(state.bgm);
    Sound.setSfx(state.sfx);
    Sound.setVoice(state.voice !== false);
    Sound.setVolume(state.vol);
  }
  function syncTitleControls() {
    $("tgBgm").classList.toggle("on", state.bgm);
    $("tgBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
    $("tgSfx").classList.toggle("on", state.sfx);
    $("tgSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
    if ($("tgVoice")) {
      $("tgVoice").classList.toggle("on", state.voice !== false);
      $("tgVoice").setAttribute("aria-pressed", state.voice !== false ? "true" : "false");
      $("tgVoice").textContent = state.voice !== false ? "🎙 보이스" : "🎙 보이스 꺼짐";
    }
    document.querySelectorAll("[data-bright]").forEach((b) => {
      const on = Math.abs(parseFloat(b.dataset.bright) - state.bright) < 0.01;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if ($("setBgm")) {
      $("setBgm").classList.toggle("on", state.bgm);
      $("setBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      $("setSfx").classList.toggle("on", state.sfx);
      $("setSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      if ($("setVoice")) {
        $("setVoice").classList.toggle("on", state.voice !== false);
        $("setVoice").setAttribute("aria-pressed", state.voice !== false ? "true" : "false");
        $("setVoice").textContent = state.voice !== false ? "켜짐" : "꺼짐";
      }
      $("setVol").value = Math.round(state.vol * 100);
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    /* 암호는 잠금이 풀린 뒤에만 DOM에 채운다 — 소스·초기 화면에 평문으로 두지 않는다 */
    if (state.unlocked && $("showCodeBtn")) $("showCodeBtn").textContent = GAME.meta.password;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 속봉인'
      : '<span class="lock-mini">▸</span> 2단계 입장 · 암호';
  }

  function refreshContinue() {
    const btn = $("continueBtn");
    const note = $("continueNote");
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      const p = prog(n);
      const hasProgress = Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
      if (hasProgress && !stageComplete(n)) { target = { stage: n, p }; break; }
    }
    const titleEl = $("screen-title");
    if (!target) {
      btn.hidden = true; note.hidden = true;
      if (titleEl) titleEl.classList.remove("has-continue");
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 풋터와 겹치지 않게 한다 */
    if (titleEl) titleEl.classList.add("has-continue");
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || DEFAULT_NAME} · ${target.stage === 1 ? "겉봉인" : "속봉인"} ${solvedCount(target.stage)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function resetStageProgress(n) {
    state.progress[n] = blankProgress();
  }
  function startStage(n, opts = {}) {
    const switchingStage = state.stage !== n;
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);
      resetStageProgress(n);
      state.stageStartedAt = Date.now();
      if (n === 1 || replayDone2) state.elapsed = 0; /* 1→2단계는 기록 시간을 이어 센다 */
      /* 함정 회고는 이번 여정 기준 — 1단계를 새로 시작하거나, 끝낸 2단계를 타이틀에서 다시 시작할 때 비운다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) state.traps = [];
    } else {
      /* 이어하기 — 끊긴 동안의 시간은 세지 않고 지금부터 다시 센다.
         다른 단계로 옴기면 그 단계의 기록 시간을 새로 센다. */
      if (switchingStage) state.elapsed = 0;
      state.stageStartedAt = Date.now();
    }
    endingShown = false;
    state.lastEnding = null;
    /* 새 판 — 이번 판에서 엔딩을 다시 볼 수 있게 한다(최초 클리어 기록 normalSeen/trueSeen 은 보존) */
    state.runNormalSeen = false;
    state.runTrueSeen = false;
    Sound.unlockAudio();
    applySound();
    applyBright();
    save();
    showScreen("screen-game");
    const idx = opts.resume ? Math.min(prog(n).room || 0, stageData(n).rooms.length - 1) : 0;
    enterRoom(idx, { transition: true, label: opts.label || `${DIFF_LABEL[n]} · ${stageData(n).start.name}`, forceIntro: !opts.resume });
  }
  function continueGame() {
    warmAssets();
    const saved = loadSave();
    if (saved) Object.assign(state, saved);
    /* 이어하기 — 저장된 "지금 구간 시작"은 지난 세션의 값이다. 떠나 있던 시간을
       기록 시간에 더하지 않도록 지금부터 새 구간으로 센다(지난 구간 몫은 elapsed). */
    state.elapsed = Number(state.elapsed) || 0;
    state.stageStartedAt = Date.now();
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      const p = prog(n);
      const hasProgress = Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
      if (hasProgress && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    Sound.unlockAudio();
    applyBright();
    applySound();
    showScreen("screen-game");
    const p = prog(target);
    enterRoom(Math.min(p.room || 0, stageData(target).rooms.length - 1), { transition: true, label: "이어서 · " + (stageData(target).rooms[p.room || 0] || {}).name, resume: true });
    toast("이어서 진행합니다");
  }

  /* ───────────────────────── 방 ───────────────────────── */
  function currentRoom() { return stageData().rooms[prog().room]; }
  function roomSolved(room) { return !!prog().solved[room.id]; }
  function setBg(url) {
    const cur = $("bg" + bgFront);
    const next = $("bg" + (bgFront === "A" ? "B" : "A"));
    next.style.backgroundImage = `url("${url}")`;
    const amb = $("bgAmbient");
    if (amb) amb.style.backgroundImage = `url("${url}")`;
    requestAnimationFrame(() => {
      next.classList.add("show");
      cur.classList.remove("show");
      bgFront = bgFront === "A" ? "B" : "A";
    });
  }

  function enterRoom(index, opts = {}) {
    const sd = stageData();
    const room = sd.rooms[index];
    if (!room) return;
    prog().room = index;
    applyBright();
    if (opts.transition) {
      playTransition(
        { kicker: `${DIFF_LABEL[state.stage]} · ${room.clock}`, name: room.name, topic: room.topic, trueStage: state.stage === 2 },
        opts.label || "",
        () => {
          cancelDialogue();
          Sound.stopVoice && Sound.stopVoice();
          stopRadioTone();
          roomAmbient(room.id);
          setBg(room.bg);
          fxRoom = null;
          renderHotspots(room);
          updateHud(room);
          updateNav();
          save();
        },
        () => {
          if (opts.resume) {
            if (room.enter[0]) say([room.enter[0]]);
          } else if (!prog().visited[room.id] || opts.forceIntro) {
            prog().visited[room.id] = true;
            save();
            say(room.enter);
          }
        }
      );
      return;
    }
    Sound.stopVoice && Sound.stopVoice();
    stopRadioTone();
    roomAmbient(room.id);
    setBg(room.bg);
    fxRoom = null;
    renderHotspots(room);
    updateHud(room);
    updateNav();
    save();
    if (!(opts.forceIntro || !prog().visited[room.id])) cancelDialogue();
    if (opts.forceIntro || !prog().visited[room.id]) {
      prog().visited[room.id] = true;
      save();
      say(room.enter);
    }
  }

  /* 탭 지점에서 가장 가까운 핫스팟 — 겹쳐 있어도 의도한 자리를 집게 한다 */
  function hotspotNearest(box, x, y) {
    let best = null, bd = Infinity;
    Array.prototype.forEach.call(box.querySelectorAll(".hotspot"), (btn) => {
      const r = btn.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bd) { bd = d; best = btn; }
    });
    return best;
  }

  function renderHotspots(room) {
    const box = $("hotspots");
    box.innerHTML = "";
    const need = nudgeRoomId === room.id ? missingClues(room) : [];
    uiMetrics();
    layoutScene();
    const ir = sceneImageRect();
    room.hotspots.forEach((h) => {
      if (h.ifSolved && !roomSolved(room)) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const locked = hotspotLocked(h);
      const usable = hotspotUsable(h);
      btn.className = "hotspot" + (progressFound(h.id) ? " done" : "") + (need.includes(h.id) ? " need" : "")
        + (locked ? " locked" : "") + (usable ? " usable" : "");
      btn.style.left = (ir ? ir.x + h.x / 100 * ir.w : h.x / 100 * box.clientWidth) + "px";
      btn.style.top = (ir ? ir.y + h.y / 100 * ir.h : h.y / 100 * box.clientHeight) + "px";
      btn.dataset.px = h.x;
      btn.dataset.py = h.y;
      btn.dataset.id = h.id;
      btn.setAttribute("aria-label", h.label);
      btn.innerHTML = `<span class="ico">${h.icon}</span><span class="tag">${esc(h.label)}</span>`;
      btn.addEventListener("mouseenter", () => Sound.sfx.hover());
      btn.addEventListener("click", () => onHotspot(room, h, btn));
      box.appendChild(btn);
    });
    box.classList.add("reveal");
    clearTimeout(box._revealTimer);
    box._revealTimer = setTimeout(() => box.classList.remove("reveal"), 3600);
    relayout();
  }
  let layoutRaf = 0;
  function relayout() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; layoutHotspots(); });
  }

  /* ───────────── 핫스팟 안전 배치 ─────────────
     방 배경 위 좌표(%)를 기본으로 두되, 대사창·HUD·소지품·FAB·방 이동 화살표가
     덮는 영역만큼만 최소로 밀어낸다. 그래서 어느 화면 크기에서도
     버튼과 라벨이 반신 스탠딩이나 UI에 가려지지 않는다. */
  function uiMetrics() {
    const root = document.documentElement;
    const hud = document.querySelector(".hud");
    if (hud) root.style.setProperty("--hud-h", Math.round(hud.offsetHeight) + "px");
    const dlg = $("dialogue");
    if (dlg) {
      const min = window.innerWidth <= 720 ? (window.innerHeight <= 340 ? 114 : 132) : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
    }
  }
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ───────────── 장면 프레임 ─────────────
     방 배경은 16:9인데 화면은 그렇지 않다. 넓은 화면에서는 지금처럼 화면을 꽉 채우고
     (cover, 잘린 만큼 좌표를 보정), 세로로 긴 화면(휴대폰·태블릿 세로)에서는
     배경을 잘라내지 않고 한 장면으로 보여 주는 '장면 프레임'에 담는다.
     핫스팟 좌표는 언제나 배경 그림이 실제로 그려진 사각형(sceneImageRect)을 기준으로
     계산하므로, 화면 비율이 무엇이든 버튼이 제 물건 위에 놓인다. */
  const BG_W = 1600, BG_H = 900;
  let sceneRect = null;

  /* 이 방에서 화면에 담아야 하는 배경의 가로 범위(%) — 핫스팟이 전부 들어오게 */
  function sceneSpanX() {
    const room = currentRoom();
    const list = (room && room.hotspots) || [];
    if (!list.length) return { lo: 0, hi: 100 };
    let lo = 100, hi = 0;
    list.forEach((h) => { lo = Math.min(lo, h.x); hi = Math.max(hi, h.x); });
    return { lo, hi };
  }

  function layoutScene() {
    const stage = $("stage"), frame = $("bgFrame");
    if (!stage || !frame) return null;
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return null;
    const fit = W / H < 1.26;
    stage.classList.toggle("scene-fit", fit);
    let rect;
    if (!fit) {
      rect = { x: 0, y: 0, w: W, h: H };
    } else {
      const root = getComputedStyle(document.documentElement);
      const dlgH = parseFloat(root.getPropertyValue("--dlg-h")) || 132;
      const hud = document.querySelector(".hud");
      let top = hud ? hud.getBoundingClientRect().bottom : 0;
      [$("inventory"), $("puzzleFab")].forEach((el) => {
        if (!el || el.hidden) return;
        if (getComputedStyle(el).display === "none") return;
        const r = el.getBoundingClientRect();
        if (r.height > 4) top = Math.max(top, r.bottom);
      });
      const stageTop = stage.getBoundingClientRect().top;
      top = top - stageTop + 6;
      const bottom = H - dlgH - 8;
      const avail = Math.max(120, bottom - top);
      const side = Math.round(Math.min(14, W * 0.032));
      const fw = W - side * 2;
      const span = sceneSpanX();
      /* 핫스팟이 모두 보이는 가장 좁은 가로 창 — 여백은 6%만 둔다.
         창을 방의 물건 무리 중심으로 옮겨(background-position-x) 세로 화면에서도
         장면을 최대한 크게 쓸 수 있게 한다. */
      const need = Math.max(0.34, Math.min(1, (span.hi - span.lo + 6) / 100));
      const fitH = fw / (16 / 9);                                /* 하나도 안 잘리는 높이 */
      let h = Math.min(avail, fitH / need);                      /* 잘라서 물건을 크게 */
      h = Math.max(h, Math.min(avail, fitH));
      h = Math.round(h);
      const px = Math.max(0, Math.min(1, (span.lo + span.hi) / 200));
      rect = { x: side, y: Math.round(top), w: fw, h, px };
    }
    sceneRect = rect;
    frame.style.left = rect.x + "px";
    frame.style.top = rect.y + "px";
    frame.style.width = rect.w + "px";
    frame.style.height = rect.h + "px";
    if (fit) {
      stage.style.setProperty("--scene-top", rect.y + "px");
      stage.style.setProperty("--scene-bottom", (rect.y + rect.h) + "px");
      stage.style.setProperty("--scene-px", Math.round((rect.px == null ? 0.5 : rect.px) * 1000) / 10 + "%");
    }
    return rect;
  }

  /* 배경 그림이 실제로 그려진 사각형 (background-size: cover) */
  function sceneImageRect() {
    const rect = sceneRect || layoutScene();
    if (!rect) return null;
    const stage = $("stage");
    const fit = !!(stage && stage.classList.contains("scene-fit"));
    const k = fit ? 1 : 1.02; /* 넓은 화면에서는 .bg-layer 가 scale(1.02) */
    const scale = Math.max(rect.w / BG_W, rect.h / BG_H) * k;
    const w = BG_W * scale, h = BG_H * scale;
    const p = fit ? (rect.px == null ? 0.5 : rect.px) : 0.5;
    /* background-position: p% 이면 그림의 p% 지점이 상자의 p% 지점에 온다 */
    return { x: rect.x + (rect.w - w) * p, y: rect.y + (rect.h - h) * 0.5, w, h };
  }
  function layoutHotspots() {
    const box = $("hotspots");
    if (!box || !box.children.length) { uiMetrics(); layoutScene(); layoutRoomFx(); return; }
    uiMetrics();
    layoutScene();
    layoutRoomFx();
    const ir = sceneImageRect();
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H || !ir) return;
    const base = box.getBoundingClientRect();
    const root = getComputedStyle(document.documentElement);
    const dlgH = parseFloat(root.getPropertyValue("--dlg-h")) || 160;
    const obs = [];
    const obsT = [];
    const addObs = (el, gap, force) => {
      if (!el || (el.hidden && !force)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (getComputedStyle(el).display === "none") return;
      const r0 = { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
      obsT.push(r0);
      obs.push({ x: r0.x - gap, y: r0.y - gap, w: r0.w + gap * 2, h: r0.h + gap * 2 });
    };
    /* 대사창은 자리만큼 항상 비워 둔다(열리고 닫혀도 같은 자리 유지) */
    const dlg = $("dialogue");
    let dlgBand = null;
    if (dlg) {
      const r = dlg.getBoundingClientRect();
      const bt = parseFloat(getComputedStyle(dlg).bottom) || 0;
      dlgBand = { x: r.left - base.left, y: H - bt - dlgH, w: r.width, h: dlgH + bt + 6 };
      if (H - bt - dlgH > 0) {
        obsT.push({ x: dlgBand.x, y: dlgBand.y, w: dlgBand.w, h: dlgBand.h });
        obs.push({ x: dlgBand.x - 8, y: dlgBand.y - 8, w: dlgBand.w + 16, h: dlgBand.h + 8 });
      }
    }
    addObs(document.querySelector(".hud"), 4);
    addObs($("inventory"), 6);
    addObs($("puzzleFab"), 8);
    addObs($("navPrev"), 4);
    addObs($("navNext"), 4);
    addObs($("guideFab"), 4);

    const baseObs = obs.slice();
    const baseTagObs = obsT.slice();
    const tagObs = [];
    const placed = [];
    const labelAreas = []; /* 라벨마다 최종 겹침 넓이 — 0이면 안 겹친다 */

    /* 원(1단계)과 라벨(2단계) 배치를 한 번에 — nudge(핫스팟별 px 이동)로 원의 기본 자리를 조금 옮길 수 있다.
       844×390 같은 좁은 가로 화면에서는 라벨이 이웃 핫스팟과 살짝 겹치면, 원 자체를 몇 px 옮겨
       라벨이 들어갈 자리를 만들어 준다. */
    function placeAll(nudge) {
      obs.length = 0; baseObs.forEach((o) => obs.push(o));
      tagObs.length = 0; baseTagObs.forEach((o) => tagObs.push(o));
      placed.length = 0; labelAreas.length = 0;

      /* 1단계 — 버튼(원) 자리. 앞서 놓인 핫스팟도 장애물로 두어 포개지지 않게 한다. */
      Array.prototype.forEach.call(box.children, (btn) => {
        const h = btn.offsetHeight || 44, w = btn.offsetWidth || 44;
        const tag = btn.querySelector(".tag");
        const tagW = tag ? tag.offsetWidth : 0;
        const tagH = tag ? tag.offsetHeight : 24;
        const px = parseFloat(btn.dataset.px) || 50;
        const py = parseFloat(btn.dataset.py) || 50;
        const nd = (nudge && nudge[btn.dataset.id]) || null;
        const mx = nd ? nd.dx : 0, my = nd ? nd.dy : 0;
        const limX = (cx) => Math.min(Math.max(cx, w / 2 + 8), W - w / 2 - 8);
        const limY = (cy) => Math.min(Math.max(cy, h / 2 + 8), H - h / 2 - 8);
        let cx = limX(ir.x + px / 100 * ir.w + mx);
        let cy = limY(ir.y + py / 100 * ir.h + my);
        if (tagW) { cx = Math.min(Math.max(cx, 10 + tagW / 2), W - 10 - tagW / 2); cx = limX(cx); }
        const areaAt = (tx, ty) => {
          const r = { x: tx - w / 2, y: ty - h / 2, w, h };
          let sum = 0;
          for (let i = 0; i < obs.length; i++) {
            const o = obs[i];
            const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
            const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
            if (ox > 0 && oy > 0) sum += ox * oy;
          }
          return sum;
        };
        /* 지금 위치가 막혔으면, 닿아 있는 장애물 마다 상/하/좌/우 후보를 만들고
           "가장 빨리 벗어나면서 가장 적게 움직이는" 자리를 고른다. */
        let best = { x: cx, y: cy, a: areaAt(cx, cy) };
        for (let step = 0; step < 4 && best.a > 0; step++) {
          const r = { x: best.x - w / 2, y: best.y - h / 2, w, h };
          const cands = [];
          const push = (tx, ty) => {
            const x = limX(tx), y = limY(ty);
            cands.push({ x, y, a: areaAt(x, y), d: Math.abs(x - best.x) + Math.abs(y - best.y) * 1.2 });
          };
          obs.forEach((o) => {
            if (!rectsOverlap(r, o)) return;
            push(best.x, o.y - h / 2 - 2);
            push(best.x, o.y + o.h + h / 2 + 2);
            push(o.x - w / 2 - 2, best.y);
            push(o.x + o.w + w / 2 + 2, best.y);
            /* 장애물 아래로 내려가되 가로로도 조금 비켜 보는 후보 */
            push(o.x - w / 2 - 2, o.y + o.h + h / 2 + 2);
            push(o.x + o.w + w / 2 + 2, o.y + o.h + h / 2 + 2);
          });
          if (!cands.length) break;
          cands.sort((a, b) => (a.a - b.a) || (a.d - b.d));
          if (cands[0].a >= best.a) break;
          best = cands[0];
        }
        const nx = Math.round(best.x), ny = Math.round(best.y);
        btn.style.left = nx + "px";
        btn.style.top = ny + "px";
        /* 이미 놓인 핫스팟도 장애물로 — 좁은 화면에서 두 버튼이 포개지지 않게 비켜난다 */
        obs.push({ x: nx - w / 2, y: ny - h / 2, w, h });
        tagObs.push({ x: nx - w / 2 - 8, y: ny - h / 2 - 8, w: w + 16, h: h + 16 });
        /* 라벨은 모든 원이 놓인 뒤 2단계에서 */
        placed.push({ btn, nx, ny, w, h, tagW, tagH });
      });

      /* 2단계 — 라벨. 원들이 다 자리 잡은 뒤에 놓아, 라벨이 다른 핫스팟을 덮지 않게 한다. */
      placed.forEach(({ btn, nx, ny, w, h, tagW, tagH }) => {
        /* 라벨 위치 — 아래·위·오른쪽·왼쪽 중 UI·다른 라벨에 가리지 않는 자리 */
        if (tagW && tagH) {
          const marks = ["tag-up", "tag-right", "tag-left"];
          const inView = (r) => r.x >= 0 && r.x + r.w <= W && r.y >= 0 && r.y + r.h <= H;
          const area = (r) => {
            let sum = 0;
            for (let i = 0; i < tagObs.length; i++) {
              const o = tagObs[i];
              const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
              const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
              if (ox > 0 && oy > 0) sum += ox * oy;
            }
            return sum;
          };
          const cands = [
            { cls: "", r: { x: nx - tagW / 2, y: ny + h / 2 + 8, w: tagW, h: tagH } },
            { cls: "tag-up", r: { x: nx - tagW / 2, y: ny - h / 2 - 8 - tagH, w: tagW, h: tagH } },
            { cls: "tag-right", r: { x: nx + w / 2 + 8, y: ny - tagH / 2, w: tagW, h: tagH } },
            { cls: "tag-left", r: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2, w: tagW, h: tagH } }
          ].map((c) => ({ cls: c.cls, r: c.r, a: inView(c.r) ? area(c.r) : Infinity }));
          let pick = null;
          for (let i = 0; i < cands.length; i++) if (cands[i].a === 0) { pick = cands[i]; break; }
          if (pick === null) {
            let bestA = Infinity;
            cands.forEach((c) => { if (c.a < bestA) { bestA = c.a; pick = c; } });
          }
          marks.forEach((m) => btn.classList.toggle(m, m === pick.cls));
          if (pick) tagObs.push(pick.r);
          labelAreas.push({ btn, a: pick ? pick.a : 0 });
        } else {
          btn.classList.remove("tag-up", "tag-right", "tag-left");
        }
      });
    }
    const totalOverlap = () => labelAreas.reduce((s, l) => s + (l.a === Infinity ? 1e9 : l.a), 0);

    placeAll(null);
    let worst = totalOverlap();
    if (worst > 0) {
      /* 라벨이 조금이라도 겹치면, 그 주인 핫스팟의 원을 가까운 거리부터 비켜 놓아 본다.
         라벨 겹침이 0이 되거나 줄어드는 자리를 찾으면 그 자리를 쓰고, 없으면 원래 자리 그대로. */
      const steps = [];
      [12, 20, 28, 36, 44, 52].forEach((d) => steps.push([-d, 0], [d, 0], [0, -d], [0, d]));
      steps.push([-20, -12], [20, -12], [-20, 12], [20, 12], [-36, -16], [36, -16], [-36, 16], [36, 16]);
      let nudge = null;
      const owners = [...new Set(labelAreas.filter((l) => l.a > 0).map((l) => l.btn.dataset.id))];
      for (const id of owners) {
        let best = { a: worst, n: nudge };
        for (const [dx, dy] of steps) {
          const trial = Object.assign({}, nudge || {});
          trial[id] = { dx, dy };
          placeAll(trial);
          const a = totalOverlap();
          if (a < best.a) best = { a, n: trial };
          if (a === 0) break;
        }
        if (best.n && best.a < worst) { worst = best.a; nudge = best.n; }
        if (worst === 0) break;
      }
      placeAll(nudge);
    }
  }
  function progressFound(id) { return !!prog().found[id]; }

  /* ─────────────────────── 소지품 — 방에서 찾은 도구를 손에 쥔다 ─────────────────────── */
  function itemDef(id) {
    const it = (GAME.items && GAME.items[id]) || null;
    return it || { name: id, short: id, icon: "◆", desc: "" };
  }
  /* 받침에 따라 조사를 고른다 — "열쇠를" / "거름망을" / "회원증이"
     『 』 같은 닫는 괄호가 붙어 있으면 괄호 앞 글자로 받침을 본다 — "『작은 열쇠』가" */
  function josa(word, withBatchim, without) {
    const s = String(word || "");
    const t = s.replace(/[\s』」\]\)]+$/, "");
    const c = t.charCodeAt(t.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return s + withBatchim;
    return s + ((c - 0xac00) % 28 ? withBatchim : without);
  }
  function objParticle(word) { return josa(word, "을", "를"); }
  function subjParticle(word) { return josa(word, "이", "가"); }
  function hasItem(id) { return !!(id && prog().items[id]); }
  /* 잠김·사용 가능 표시는 이미 쓴 곳(done)에는 다시 붙이지 않는다 —
     열쇠로 연 서랍이 손에 열쇠를 쥐고 있는 동안 계속 "사용 가능"으로 빛나던 문제 방지 */
  function hotspotLocked(h) { return !!(h.need && !hasItem(h.need) && !progressFound(h.id)); }
  function hotspotUsable(h) {
    return !!(state.heldItem && hasItem(state.heldItem) && !progressFound(h.id)
      && (h.need === state.heldItem || h.openTool === state.heldItem));
  }
  function giveItem(id) {
    if (!id || hasItem(id)) return false;
    prog().items[id] = true;
    state.heldItem = id; /* 얻은 물건은 바로 손에 든다 */
    save();
    renderInventory(id);
    toast("소지품 · " + itemDef(id).name, "good");
    Sound.sfx.pickup();
    return true;
  }
  function selectItem(id) {
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    /* 좁은 화면에서는 소지품 설명 칸(inv-desc)이 숨겨져 있어 — 손에 들 때 설명을 알림으로도 보여 준다 */
    if (state.heldItem === id && window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
      const d = itemDef(id);
      toast(`${d.name} — ${d.desc} 방 안의 물건을 눌러 쓰세요`, "");
    }
  }
  /* 소지품을 방 안 물건으로 직접 끌어다 쓴다 — 손가락·마우스 모두 pointer 이벤트 하나로.
     끌지 않고 누르면 예전처럼 '손에 들기' 토글(대상을 눌러 쓰는 경로도 그대로 남는다). */
  function startItemDrag(e, id, slot) {
    if (e.button != null && e.button !== 0) return;
    const pid = e.pointerId;
    const sx = e.clientX, sy = e.clientY;
    let ghost = null, moved = false, hover = null;
    const move = (ev) => {
      if (ev.pointerId !== pid) return;
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      if (!moved) {
        moved = true;
        const d = itemDef(id);
        ghost = document.createElement("div");
        ghost.className = "item-ghost";
        ghost.innerHTML = `<span>${d.icon}</span>`;
        document.body.appendChild(ghost);
        state.heldItem = id;
        renderInventory();
        Sound.sfx.hover();
        haptic(8);
      }
      if (ghost) { ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px"; }
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const hs = el && el.closest ? el.closest(".hotspot") : null;
      if (hover && hover !== hs) hover.classList.remove("drop-hover");
      hover = hs;
      if (hs) hs.classList.add("drop-hover");
    };
    const cleanup = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
      if (ghost) ghost.remove();
      if (hover) hover.classList.remove("drop-hover");
    };
    const up = (ev) => {
      if (ev.pointerId !== pid) return;
      cleanup();
      if (!moved) { selectItem(id); return; }
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const hs = el && el.closest ? el.closest(".hotspot") : null;
      const room = currentRoom();
      if (hs && room) {
        const h = room.hotspots.find((x) => x.id === hs.dataset.id);
        if (h) {
          if (h.need === id || h.openTool === id || (!h.need && !h.openTool)) {
            haptic(14);
            onHotspot(room, h, hs);
          } else if (h.need) {
            toast(`${objParticle(itemDef(id).name)} 여기엔 쓸 수 없다`, "warn");
            Sound.sfx.blockReject && Sound.sfx.blockReject();
            haptic([10, 30, 10]);
            hs.classList.add("drop-reject");
            setTimeout(() => hs.classList.remove("drop-reject"), 480);
          } else {
            onHotspot(room, h, hs);
          }
        }
      } else {
        toast(`${objParticle(itemDef(id).name)} 손에 들었다 — 쓸 곳에 끌어다 놓거나 눌러서 사용`, "");
      }
      renderInventory();
    };
    const cancel = (ev) => { if (ev.pointerId === pid) { cleanup(); renderInventory(); } };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
  }

  function renderInventory(pulseId) {
    const box = $("inventory");
    const slots = $("invSlots");
    if (!box || !slots) return;
    const ids = Object.keys(prog().items).filter((k) => prog().items[k]);
    box.hidden = ids.length === 0;
    slots.innerHTML = "";
    ids.forEach((id) => {
      const d = itemDef(id);
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.item = id;
      b.className = "inv-slot" + (state.heldItem === id ? " held" : "") + (pulseId === id ? " pulse" : "");
      b.innerHTML = `<span class="ic">${d.icon}</span><span class="nm">${esc(d.short || d.name)}</span>`;
      b.setAttribute("aria-label", d.name + (state.heldItem === id ? " · 손에 듦" : " · 손에 들기 · 방 안 물건으로 끌어다 쓰기"));
      b.addEventListener("pointerdown", (e) => startItemDrag(e, id, b));
      b.addEventListener("click", (e) => { if (e.detail === 0) selectItem(id); });
      b.addEventListener("mouseenter", () => { const el = $("invDesc"); if (el) el.textContent = d.desc || ""; });
      slots.appendChild(b);
    });
    if ($("invCount")) $("invCount").textContent = ids.length;
    if ($("invDesc")) $("invDesc").textContent = state.heldItem
      ? (itemDef(state.heldItem).desc || "") + " 방 안의 물건으로 끌어다 놓거나, 대상을 눌러 쓰세요."
      : "";
    updateHeldTargets(ids);
    relayout();
  }
  function updateHeldTargets(ids) {
    const list = ids || Object.keys(prog().items);
    if (state.heldItem && !list.includes(state.heldItem)) state.heldItem = null;
    const room = currentRoom();
    document.querySelectorAll(".hotspot").forEach((el) => {
      const h = room && room.hotspots.find((x) => x.id === el.dataset.id);
      if (!h) return;
      /* 물건을 얻은 직후에도 잠김 표시를 바로 푼다 */
      el.classList.toggle("locked", hotspotLocked(h));
      el.classList.toggle("usable", hotspotUsable(h));
    });
  }
  function useItemFx(itemId) {
    const d = itemDef(itemId);
    const chip = document.querySelector(`.inv-slot[data-item="${itemId}"]`);
    if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
    toast(`${objParticle(d.name)} 쓴다`, "");
    Sound.sfx.lockClick();
  }

  /* 방의 핵심 단서 — 자물쇠를 열기 전에 반드시 확인해야 하는 물건들 */
  function clueIds(room) {
    const ids = Array.isArray(room.clues) ? room.clues : [];
    return ids.filter((id) => room.hotspots.some((h) => h.id === id));
  }
  function clueHotspots(room) {
    return clueIds(room).map((id) => room.hotspots.find((h) => h.id === id)).filter(Boolean);
  }
  function missingClues(room) {
    return clueIds(room).filter((id) => !progressFound(id));
  }
  /* 단서를 모두 찾은 순간 — 강조(need)를 거두고 자물쇠를 열 수 있다고 알린다.
     관찰 모달(거름망)처럼 onHotspot 바깥에서 단서가 기록되는 경우에도 부른다. */
  function refreshNudge(room) {
    if (nudgeRoomId !== room.id) return;
    if (missingClues(room).length) return;
    nudgeRoomId = null;
    renderHotspots(room);
    toast("단서를 모두 찾았다 · 봉인을 열 수 있어");
    Sound.sfx.unlock();
  }

  function onHotspot(room, h, btn) {
    if (tr.active || doorFxActive) return; /* 방 전환·문 열림 연출 중 연속 탭 — 같은 방 문을 두 번 여는 것을 막는다 */
    if (!$("dialogue").classList.contains("hidden")) { advanceDialogue(); return; } /* 대사 중 장면 탭은 대사 넘기기 */
    lastHotspot = h.id;
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 것들 — 보유만으로는 자동 사용되지 않는다 */
    const fresh = !progressFound(h.id);
    const needId = h.need || h.openTool;
    if (needId && hasItem(needId) && state.heldItem !== needId && fresh) {
      toast(`소지품에서 ${objParticle(itemDef(needId).name)} 먼저 손에 들어 주세요`, "warn");
      renderInventory(needId);
      return;
    }
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "soyul", text: "지금은 안 열려. 다른 것부터 찾아보자." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    if (h.openTool) {
      if (!hasItem(h.openTool)) {
        prog().visited[h.id] = true;
        save();
        say(h.lines || [{ who: "soyul", text: "직접 볼 수는 없을 것 같다." }]);
        toast(`${objParticle(`『${itemDef(h.openTool).name}』`)} 대 볼 수 있을 것 같다`, "warn");
        return;
      }
      if (!prog().visited[h.id] && !prog().sieveDone && h.lines && h.lines.length) {
        prog().visited[h.id] = true;
        save();
        say(h.lines, { onDone: () => openToolView(room, h) });
        return;
      }
      openToolView(room, h);
      return;
    }
    if (h.need && fresh) {
      /* 쓴 도구는 손에서 내려놓는다 — 손에 쥔 채 남아 이미 연 곳이 계속 빛나지 않게.
         다만 그 도구로 여는 자물쇠(pz.need)가 같은 도구를 요구하면, 자물쇠를 풀 때까지 손에 들고 있어야 한다
         (배전함을 연 놋쇠 열쇠를 내려놓는 순간 자물쇠가 "먼저 손에 들어 달라"며 다시 막히던 문제). */
      const used = h.need;
      useItemFx(used);
      const stillNeeded = !!(h.openPuzzle && room.puzzle && room.puzzle.need === used);
      if (state.heldItem === used && !stillNeeded) { state.heldItem = null; renderInventory(used); save(); }
    }

    /* 문 — 장면을 밀고 나간다 (빛 번짐 + 줌인 연출 뒤에) */
    if (h.goto) {
      const target = h.goto;
      prog().found[h.id] = true;
      save();
      if (btn) btn.classList.add("done");
      say(h.lines || [], { onDone: () => playDoorFx(h, () => enterRoomById(target, h.gotoLabel)) });
      return;
    }

    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      toast("단서 기록 · " + h.found);
      Sound.sfx.pen();
    }
    if (fresh && h.give) giveItem(h.give);
    if (h.openPuzzle) {
      /* 첫 진입에만 연출 대사를 보여 주고, 그 뒤에는 장치를 바로 연다 */
      if (fresh) say(h.lines || [], { onDone: () => openPuzzle(room) });
      else openPuzzle(room);
      return;
    }
    if (nudgeRoomId === room.id) {
      refreshNudge(room);
    }
    if (h.voice === "radio") {
      const ok = playVoiceKey("radio", { onEnd: () => { if (Sound.restoreBgm) Sound.restoreBgm(); if (Sound.stopAmbient) {} } });
      if (ok) {
        Sound.duck && Sound.duck(17500, 0.42);
        startRadioTone(room, 17500);
      }
    }
    say(h.lines);
  }

  function enterRoomById(id, label) {
    const sd = stageData();
    const idx = sd.rooms.findIndex((r) => r.id === id);
    if (idx < 0) return;
    enterRoom(idx, { transition: true, label: label || "문을 지나" });
  }

  function updateHud(room) {
    document.body.classList.toggle("stage2", state.stage === 2);
    const stEl = $("stage");
    if (stEl) {
      stEl.dataset.room = room.id;
      stEl.classList.toggle("room-solved", roomSolved(room));
    }
    renderRoomFx(room);
    $("stageChip").textContent = DIFF_LABEL[state.stage];
    $("roomKicker").textContent = `ROOM ${room.no} / ${pad(stageData().rooms.length)}`;
    $("roomTitle").textContent = room.name;
    $("roomTopic").textContent = room.topic;
    $("clockChip").textContent = room.clock;
    const total = stageData().rooms.length;
    const n = solvedCount();
    $("progressLabel").textContent = `진행 ${n} / ${total}`;
    $("progressFill").style.width = (n / total * 100) + "%";

    const fragTotal = stageData().rooms.length;
    const fragNow = Math.min(fragTotal, n);
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${fragNow}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", state.stage === 1 ? "톱니 조각" : "속봉인 기록");

    const fab = $("puzzleFab");
    if (roomSolved(room)) {
      fab.classList.add("solved");
      $("puzzleFabText").textContent = "해설 다시 보기";
    } else {
      fab.classList.remove("solved");
      $("puzzleFabText").textContent = room.fabLabel || (state.stage === 1 ? "겉봉인 열기" : "속봉인 열기");
    }
    fab.hidden = false;
    renderInventory();
  }

  function updateNav() {
    const idx = prog().room;
    const room = currentRoom();
    const prev = $("navPrev");
    const next = $("navNext");
    prev.disabled = idx === 0;
    const nextRoom = stageData().rooms[idx + 1];
    const doorOnly = !!room.exitHotspot;
    const canGo = !!(nextRoom && roomSolved(room) && !doorOnly);
    next.hidden = !nextRoom || doorOnly;
    next.disabled = !canGo;
    next.classList.toggle("ready", canGo);
    const tip = $("navTip");
    if (canGo && !prog().tipShownOnce) {
      prog().tipShownOnce = true;
      tip.classList.add("on");
      setTimeout(() => tip.classList.remove("on"), 4600);
    } else tip.classList.remove("on");
  }

  function goRoom(delta) {
    if (tr.active || doorFxActive) return;
    if (!$("dialogue").classList.contains("hidden")) { advanceDialogue(); return; }
    const idx = prog().room;
    const target = idx + delta;
    if (target < 0 || target >= stageData().rooms.length) return;
    if (delta > 0 && !roomSolved(currentRoom())) {
      Sound.sfx.wrong();
      toast("아직 이 방의 봉인이 열리지 않았다.", "warn");
      return;
    }
    enterRoom(target, { transition: true, label: delta > 0 ? "다음 방으로" : "이전 방으로" });
  }

  /* ───────────────────────── 대화 ───────────────────────── */
  /* ─────────── 반신 스탠딩 — 말하는 사람이 대사창 위로 올라온다 ─────────── */
  function portraitFor(who) {
    const wrap = $("standing");
    const img = $("standingImg");
    if (!wrap || !img) return;
    const ch = GAME.characters[who];
    if (!ch || !ch.bust) return;   /* 나레이션 동안에는 마지막 인물을 그대로 둔다 */
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.src = ch.bust;
      img.alt = ch.name + " 반신";
    }
    wrap.classList.add("on");
    wrap.dataset.who = who;
  }
  function nameFor(line) {
    if (line.who === "you") return state.name || "나";
    if (line.who === "narr") return "나레이션";
    const ch = GAME.characters[line.who];
    return ch ? ch.name : "나레이션";
  }
  function roleFor(line) {
    const ch = GAME.characters[line.who];
    return line.tag || (ch ? ch.role : "");
  }
  function showDialogueBox() {
    document.body.classList.add("dialogue-open");
    const dlg = $("dialogue");
    dlg.classList.remove("hidden");
    $("guideFab").classList.remove("on");
    /* 대사창이 열리면 포커스를 옮긴다 — 핫스팟 버튼에 초점이 남아
       Enter/Space가 그 버튼을 다시 눌러 대사가 처음부터 재시작되는 것을 막는다.
       클릭 기본 동작(초점 정리)이 끝난 뒤에 옮긴다 — 0ms 에서는 브라우저가 도로 버린다. */
    setTimeout(() => { try { dlg.focus({ preventScroll: true }); } catch (e) { dlg.focus(); } }, 60);
    relayout();
  }
  function hideDialogue() {
    document.body.classList.remove("dialogue-open");
    $("dialogue").classList.add("hidden");
    $("dlgCue").classList.remove("on");
    const st = $("standing");
    if (st) st.classList.remove("on");
    if (dialogueState.last.length) $("guideFab").classList.add("on");
    relayout();
  }
  function cancelDialogue() {
    clearInterval(dialogueState.timer);
    dialogueState.queue = [];
    dialogueState.onDone = null;
    dialogueState.typing = false;
    dialogueState.last = [];
    $("guideFab").classList.remove("on");
    hideDialogue();
    $("guideFab").classList.remove("on");
  }
  function say(lines, opts = {}) {
    const arr = (Array.isArray(lines) ? lines : [lines]).filter((l) => l && l.text);
    if (!arr.length) { if (opts.onDone) opts.onDone(); return; }
    dialogueState.queue = arr.slice();
    dialogueState.onDone = opts.onDone || null;
    dialogueState.last = arr;
    showDialogueBox();
    nextLine();
  }
  function nextLine() {
    if (!dialogueState.queue.length) { finishDialogue(); return; }
    const line = dialogueState.queue.shift();
    dialogueState.log.push({ who: line.who, text: line.text });
    if (dialogueState.log.length > 300) dialogueState.log.shift();
    $("dlgName").textContent = nameFor(line);
    const roleEl = $("dlgRole");
    if (roleEl) roleEl.textContent = roleFor(line);
    const box = $("dialogue");
    box.className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    typeLine(line.text || "");
  }
  function typeLine(text) {
    clearInterval(dialogueState.timer);
    dialogueState.currentText = text;
    const el = $("dlgText");
    el.textContent = "";
    $("dlgCue").classList.remove("on");
    let i = 0;
    dialogueState.typing = true;
    dialogueState.timer = setInterval(() => {
      i += 2;
      el.textContent = text.slice(0, i);
      if (i % 6 === 0) Sound.sfx.tick();
      if (i >= text.length) {
        clearInterval(dialogueState.timer);
        dialogueState.typing = false;
        $("dlgCue").classList.add("on");
        $("dlgCue").textContent = dialogueState.queue.length ? "클릭하여 계속 ▼" : "클릭하여 닫기 ▶";
        relayout();
      }
    }, 18);
  }
  function advanceDialogue() {
    if (dialogueState.typing) {
      clearInterval(dialogueState.timer);
      dialogueState.typing = false;
      $("dlgText").textContent = dialogueState.currentText || "";
      $("dlgCue").classList.add("on");
      $("dlgCue").textContent = dialogueState.queue.length ? "클릭하여 계속 ▼" : "클릭하여 닫기 ▶";
      return;
    }
    nextLine();
  }
  function finishDialogue() {
    hideDialogue();
    const cb = dialogueState.onDone;
    dialogueState.onDone = null;
    if (cb) setTimeout(cb, 280);
  }

  function skipDialogue() {
    if ($("dialogue").classList.contains("hidden")) return;
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    dialogueState.queue = [];
    finishDialogue();
  }
  function openDialogueLog() {
    const list = $("logList");
    if (!list) return;
    list.innerHTML = dialogueState.log.length
      ? dialogueState.log.map((l) => `<div class="log-item"><b>${esc(nameFor(l))}</b>${esc(l.text)}</div>`).join("")
      : '<div class="log-item">아직 기록된 대사가 없습니다.</div>';
    openModal("logModal");
    list.scrollTop = list.scrollHeight;
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = ch ? ch.name : "룬의 목소리";
    const img = ch ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(".fb");
    if (!el) {
      container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
      el = container.querySelector(".fb:last-child");
    } else {
      el.outerHTML = feedbackBlock(who, text);
    }
    const fb = container.querySelector(".fb");
    if (fb) fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function shakeCard() {
    const card = $("puzzleModal").querySelector(".modal-card");
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
  }
  function recordTrap(room, who, text) {
    if (!who || !text) return;
    if (state.traps.some((t) => t.room === room.id && t.text === text)) return;
    state.traps.push({ stage: state.stage, room: room.id, who, text, at: Date.now() });
    save();
  }
  function markWrong(room, opts) {
    if (opts && opts.count === false) return; /* 탐색 조작은 오답으로 세지 않는다 */
    prog().wrong[room.id] = (prog().wrong[room.id] || 0) + 1;
    save();
    wrongStreak += 1;
    if (wrongStreak >= 3) { wrongStreak = 0; startCooldown(); }
  }
  /* ─── 3연속 오답 — 3초 대기 ───
     정답을 하나라도 맞히면 연속 기록은 끊긴다. 대기 중에는 자물쇠 안의 어떤 누름도
     받지 않고(캡처 단계에서 막는다), 남은 초를 화면에 보여 준다. */
  function endCooldown() {
    coolUntil = 0;
    if (coolTimer) { clearInterval(coolTimer); coolTimer = null; }
    const body = $("puzzleBody");
    if (body) body.classList.remove("cooling");
    const n = $("coolNote");
    if (n) n.remove();
  }
  function startCooldown() {
    const body = $("puzzleBody");
    if (!body) return;
    coolUntil = Date.now() + COOL_SECONDS * 1000;
    body.classList.add("cooling");
    let note = $("coolNote");
    if (!note) {
      note = document.createElement("div");
      note.id = "coolNote";
      note.className = "cool-note";
      body.appendChild(note);
    }
    const paint = () => {
      const left = Math.max(0, Math.ceil((coolUntil - Date.now()) / 1000));
      note.textContent = left > 0 ? `봉인이 스스로 잠겼다 · ${left}초 뒤에 다시` : "";
    };
    paint();
    if (coolTimer) clearInterval(coolTimer);
    coolTimer = setInterval(() => {
      if (Date.now() >= coolUntil) endCooldown();
      else paint();
    }, 200);
  }
  function resetWrongStreak() {
    wrongStreak = 0;
    endCooldown();
  }

  /* ───────── 단서 조합 — 화면 위에서 두 단서를 서로 끌어다 겹치면 조합 단서가 완성된다 ───────── */
  function setupClueCombine(board, room, pz, foundClues, body) {
    const cfg = pz.combine;
    if (!cfg || !Array.isArray(cfg.pair) || foundClues.length < 2) return;
    const items = [...board.querySelectorAll(".cb-item")].filter((el) => cfg.pair.includes(el.dataset.clue));
    if (items.length < 2) return;
    const comboBox = document.createElement("div");
    comboBox.className = "clue-combo";
    comboBox.id = "clueCombo";
    function paintResult(animate) {
      comboBox.innerHTML = `<div class="cc-head"><span class="cc-kicker">✦ 조합 단서</span><b>${esc(cfg.title)}</b></div><p>${esc(cfg.text)}</p>`;
      comboBox.classList.add("on");
      if (animate) { comboBox.classList.remove("flash"); void comboBox.offsetWidth; comboBox.classList.add("flash"); }
    }
    const already = !!(prog().combined && prog().combined[room.id]);
    const hint = document.createElement("div");
    hint.className = "cb-combine-hint";
    const hintAsk = `<span class="cbh-ic">✦</span><span class="cbh-tx">단서 두 개를 서로 끌어다 겹치거나, 하나를 누른 뒤 다른 하나를 누르면 <b>조합 단서</b>가 완성됩니다.</span>`;
    const hintDone = `<span class="cbh-ic">✦</span><span class="cbh-tx"><b>조합 단서</b>가 완성됐습니다 · 두 단서를 한 장으로 맞춰 읽었습니다.</span>`;
    function markHintDone() { hint.innerHTML = hintDone; hint.classList.add("done"); }
    if (already) {
      items.forEach((el) => el.classList.add("combined"));
      paintResult(false);
      markHintDone();
    } else {
      hint.innerHTML = hintAsk;
    }
    board.appendChild(hint);
    body.appendChild(comboBox);

    let picked = null;
    const clearPick = () => { items.forEach((el) => el.classList.remove("picked-clue")); picked = null; };
    function attempt(aEl, bEl) {
      if (!aEl || !bEl || aEl === bEl) { clearPick(); return; }
      const a = aEl.dataset.clue, b = bEl.dataset.clue;
      const p1 = cfg.pair[0], p2 = cfg.pair[1];
      if ((a === p1 && b === p2) || (a === p2 && b === p1)) {
        if (prog().combined && prog().combined[room.id]) { clearPick(); return; }
        prog().combined = prog().combined || {};
        prog().combined[room.id] = true;
        save();
        clearPick();
        items.forEach((el) => el.classList.add("combined"));
        paintResult(true);
        markHintDone();
        if (Sound.sfx.dialSnap) Sound.sfx.dialSnap();
        Sound.sfx.pickup();
        Sound.duck && Sound.duck(700, 0.6);
        haptic([12, 30, 18]);
        toast("단서를 조합했다 · " + cfg.title, "good");
      } else {
        clearPick();
        items.forEach((el) => { el.classList.remove("nope"); void el.offsetWidth; el.classList.add("nope"); });
        if (Sound.sfx.blockReject) Sound.sfx.blockReject();
        toast("이 두 단서는 아직 겹치지 않는다", "warn");
      }
    }
    items.forEach((el) => {
      el.classList.add("comb");
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      const label = (el.querySelector("b") || {}).textContent || "단서";
      el.setAttribute("aria-label", label + " — 조합할 단서로 고르기");
      el.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        const pid = e.pointerId, sx = e.clientX, sy = e.clientY;
        let ghost = null, moved = false, over = null;
        const move = (ev) => {
          if (ev.pointerId !== pid) return;
          if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
          if (!moved) {
            moved = true;
            ghost = document.createElement("div");
            ghost.className = "clue-ghost";
            ghost.textContent = label;
            document.body.appendChild(ghost);
            el.classList.add("dragging");
            haptic(8);
          }
          ghost.style.left = ev.clientX + "px";
          ghost.style.top = ev.clientY + "px";
          const t = document.elementFromPoint(ev.clientX, ev.clientY);
          const tgt = t && t.closest ? t.closest(".cb-item") : null;
          if (over && over !== tgt) over.classList.remove("drop-hover");
          over = tgt && tgt !== el ? tgt : null;
          if (over) over.classList.add("drop-hover");
        };
        const up = (ev) => {
          if (ev.pointerId !== pid) return;
          document.removeEventListener("pointermove", move);
          document.removeEventListener("pointerup", up);
          document.removeEventListener("pointercancel", cancel);
          if (ghost) ghost.remove();
          el.classList.remove("dragging");
          if (over) over.classList.remove("drop-hover");
          if (moved && over) { attempt(el, over); return; }
          if (moved) return;
          if (picked && picked !== el) { attempt(picked, el); return; }
          if (picked === el) { clearPick(); return; }
          picked = el;
          el.classList.add("picked-clue");
          Sound.sfx.dialTick && Sound.sfx.dialTick();
        };
        const cancel = () => {
          document.removeEventListener("pointermove", move);
          document.removeEventListener("pointerup", up);
          if (ghost) ghost.remove();
          el.classList.remove("dragging");
          if (over) over.classList.remove("drop-hover");
        };
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
        document.addEventListener("pointercancel", cancel);
      });
      el.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (picked && picked !== el) attempt(picked, el);
        else if (picked === el) clearPick();
        else { picked = el; el.classList.add("picked-clue"); }
      });
    });
  }

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (roomSolved(room)) { showExplanation(room); return; }
    const pz = room.puzzle;
    if (!pz) return;
    resetWrongStreak();
    if (pz.requireBefore && !prog()[pz.requireBefore.flag]) {
      Sound.sfx.lockClick();
      say(pz.requireBefore.lines || []);
      return;
    }
    const alreadyUnlocked = !!(pz.need && (room.hotspots || []).some((h) => h.openPuzzle && h.need === pz.need && progressFound(h.id)));
    if (pz.need && hasItem(pz.need) && state.heldItem !== pz.need && !alreadyUnlocked) {
      toast(`소지품에서 ${objParticle(itemDef(pz.need).name)} 먼저 손에 들어 주세요`, "warn");
      renderInventory(pz.need);
      return;
    }
    if (pz.need && !hasItem(pz.need)) {
      Sound.sfx.lockClick();
      say(pz.needLines || [{ who: "soyul", text: "아직 열 수 없어. 열쇠가 필요해." }]);
      toast(`${subjParticle(`『${itemDef(pz.need).name}』`)} 필요하다`, "warn");
      return;
    }
    const missing = missingClues(room);
    if (missing.length) { nudgeRoomClues(room, missing); return; }
    if (nudgeRoomId === room.id) { nudgeRoomId = null; renderHotspots(room); }
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "LOCK DEVICE";
    $("puzzleIcon").textContent = pz.icon || "▣";
    const body = $("puzzleBody");
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    /* 발견한 단서를 자물쇠 앞에서 다시 볼 수 있게 모아 두기 */
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      const board = document.createElement("div");
      board.className = "clue-board";
      board.innerHTML = `<div class="cb-head">발견한 단서<span>${foundClues.length}</span></div>`
        + foundClues.map((h) => `<div class="cb-item" data-clue="${esc(h.id)}"><b>${esc(h.label)}</b><span>${esc(h.found || "")}</span></div>`).join("");
      body.appendChild(board);
      setupClueCombine(board, room, pz, foundClues, body);
    }

    const render = {
      fields: renderFields,
      final: renderFinal,
      primeDial: renderPrimeDial,
      divisorBlocks: renderDivisorBlocks,
      clockFinal: renderClockFinal,
      levers: renderLevers,
    }[pz.type];
    if (!render) { body.innerHTML += "<p>이 봉인은 아직 준비 중입니다.</p>"; return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }
  /* 단서를 다 보지 않고 자물쇠를 열려 할 때 — 방 안을 먼저 살피게 한다 */
  function nudgeRoomClues(room, missing) {
    nudgeRoomId = room.id;
    Sound.sfx.lockClick();
    renderHotspots(room);
    toast(`아직 단서가 ${missing.length}개 남았다 · 방 안을 먼저 살펴보자`, "warn");
    const left = missing.length;
    say([
      { who: "soyul", text: "잠깐. 이 봉인, 아직 열면 안 되겠어." },
      { who: "harin", text: `아직 확인 안 한 단서가 ${left}개 남았어. 이 방 안의 물건부터 보고 오자.` },
    ]);
  }

  function completePuzzle(room) {
    if (roomSolved(room)) return; /* 같은 자물쇠를 두 번 처리하지 않는다 — 대사·해설·해제음이 겹치지 않게 */
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    resetWrongStreak();
    /* 자물쇠를 연 도구는 이제 손에서 내려놓는다 — 연 곳이 계속 "사용 가능"으로 빛나지 않게 */
    if (room.puzzle.need && state.heldItem === room.puzzle.need) { state.heldItem = null; renderInventory(room.puzzle.need); }
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
    Sound.sfx.unlock();
    Sound.sfx.lockClick();
    /* 장치마다 다른 묵직한 해제음 — 회로는 전원이 올라가고, 금고는 철문이 열리고, 시계탑은 종이 울린다 */
    const extra = { s1r2: "powerUp", s1r5: "safeOpen", s2r3: "chime", s1r4: "whoosh" }[room.id];
    if (extra && Sound.sfx[extra]) setTimeout(() => Sound.sfx[extra](), 140);
    haptic([22, 40, 55]);
    /* 해제음·파티클·flash가 한꺼번에 터지는 순간 — BGM을 눌러 효과음을 들리게 한다 */
    Sound.duck && Sound.duck(1100, 0.55);
    flashBurst();
    const ok = document.createElement("div");
    ok.className = "ok-flash";
    ok.textContent = "봉인이 열렸다";
    $("puzzleBody").appendChild(ok);
    if (room.puzzle.reward) giveItem(room.puzzle.reward);
    setTimeout(() => {
      closeModal("puzzleModal");
      cameraPunch();
      renderHotspots(room);
      updateHud(room);
      renderRoomFx(room);
      updateNav();
      const lines = room.puzzle.solveLines || [];
      say(lines, { onDone: () => showExplanation(room) });
    }, 900);
  }

  function submitButton(label = "검산하기") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-primary";
    b.textContent = label;
    return b;
  }

  /* ───────────────────────── 퍼즐: choice ───────────────────────── */
  function attachDrum(host, input, cfg) {
    const min = Number.isFinite(cfg.min) ? cfg.min : 0;
    const max = Number.isFinite(cfg.max) ? cfg.max : 15;
    const clampNum = (n) => { if (!Number.isFinite(n)) n = min; return Math.max(min, Math.min(max, n)); };
    const drum = document.createElement("div");
    drum.className = "drum";
    drum.tabIndex = 0;
    drum.dataset.drum = input.dataset.key || "";
    drum.setAttribute("role", "slider");
    drum.setAttribute("aria-label", (cfg.label || "숫자 다이얼") + " — 위아래로 끌어 맞추기");
    drum.setAttribute("aria-valuemin", min);
    drum.setAttribute("aria-valuemax", max);
    const reel = document.createElement("div");
    reel.className = "drum-reel";
    for (let n = min; n <= max; n++) { const sp = document.createElement("span"); sp.textContent = n; reel.appendChild(sp); }
    drum.appendChild(reel);
    drum.insertAdjacentHTML("beforeend", '<i class="drum-shade top" aria-hidden="true"></i><i class="drum-shade bot" aria-hidden="true"></i><i class="drum-arrows" aria-hidden="true">▲<br>▼</i><i class="drum-mark" aria-hidden="true"></i>');
    host.appendChild(drum);
    let val = clampNum(parseInt(String(input.value).replace(/[^0-9-]/g, ""), 10));
    function paint(anim) {
      reel.style.transition = anim === false ? "none" : "";
      reel.style.transform = `translateY(${6 - (val - min) * 34}px)`;
      drum.setAttribute("aria-valuenow", val);
    }
    function syncFromInput() {
      const n = parseInt(String(input.value).replace(/[^0-9-]/g, ""), 10);
      if (Number.isFinite(n)) { val = clampNum(n); paint(); }
    }
    function setVal(next, opts) {
      const nv = clampNum(next);
      const changed = nv !== val;
      val = nv;
      paint();
      input.value = val;
      if (changed) {
        if (opts && opts.snap) { if (Sound.sfx.dialSnap) Sound.sfx.dialSnap(); haptic(14); }
        else { if (Sound.sfx.dialTick) Sound.sfx.dialTick(); haptic(5); }
        try { input.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      }
      return changed;
    }
    paint(false);
    input.addEventListener("input", syncFromInput);
    input.addEventListener("change", syncFromInput);
    drum.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      const pid = e.pointerId, sy = e.clientY, sval = val;
      let moved = false;
      try { drum.setPointerCapture && drum.setPointerCapture(pid); } catch (err) {}
      const move = (ev) => {
        if (ev.pointerId !== pid) return;
        const dy = ev.clientY - sy;
        if (!moved && Math.abs(dy) < 5) return;
        moved = true;
        drum.classList.add("dragging");
        setVal(sval + Math.round(-dy / 18));
      };
      const up = (ev) => {
        if (ev.pointerId !== pid) return;
        drum.removeEventListener("pointermove", move);
        drum.removeEventListener("pointerup", up);
        drum.removeEventListener("pointercancel", up);
        drum.classList.remove("dragging");
        if (moved) { if (Sound.sfx.dialSnap) Sound.sfx.dialSnap(); haptic(12); }
        else {
          const r = drum.getBoundingClientRect();
          const dir = ev.clientY < r.top + r.height / 2 ? -1 : 1;
          setVal(val + dir, { snap: true });
        }
      };
      drum.addEventListener("pointermove", move);
      drum.addEventListener("pointerup", up);
      drum.addEventListener("pointercancel", up);
    });
    drum.addEventListener("wheel", (e) => {
      e.preventDefault();
      setVal(val + (e.deltaY < 0 ? 1 : -1), { snap: false });
    }, { passive: false });
    drum.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); setVal(val + 1, { snap: true }); }
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); setVal(val - 1, { snap: true }); }
      else if (e.key === "PageUp") { e.preventDefault(); setVal(val + 5, { snap: true }); }
      else if (e.key === "PageDown") { e.preventDefault(); setVal(val - 5, { snap: true }); }
      else if (e.key === "Home") { e.preventDefault(); setVal(min, { snap: true }); }
      else if (e.key === "End") { e.preventDefault(); setVal(max, { snap: true }); }
    });
    return drum;
  }

  function buildFields(container, fields, decimalAllowed = true) {
    const grid = document.createElement("div");
    grid.className = "field-grid";
    fields.forEach((f) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span>${esc(f.label)}</span>`;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = f.decimal || decimalAllowed ? "decimal" : "numeric";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = Math.max(f.width || 6, f.drum ? String(f.drum.max != null ? f.drum.max : 99).length : 0);
      input.placeholder = "?".repeat(Math.min(4, f.width || 3));
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        input.value = normalizeNumber(input.value, !!f.decimal);
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); const b = container.querySelector(".btn-primary"); if (b) b.click(); }
      });
      if (f.drum) {
        const row = document.createElement("div");
        row.className = "drum-row";
        wrap.appendChild(row);
        attachDrum(row, input, Object.assign({ label: f.label, answer: f.answer }, f.drum));
        input.classList.add("drum-input");
        row.appendChild(input);
      } else {
        wrap.appendChild(input);
      }
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    /* 입력 형식 안내 — 답 칸이 처음 나올 때 한 번 */
    if (container.id === "puzzleBody" && !container.querySelector(".field-note")) {
      const help = document.createElement("div");
      help.className = "field-note";
      help.textContent = "칸에는 숫자만 적으면 됩니다. 단위(개·명·초·번)를 붙여도 숫자만 읽어요.";
      container.appendChild(help);
    }
    return grid;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  /* 입력 정규화 — 전각 숫자·긴 줄표·쉼표·띄어쓰기를 막고, 단위가 붙어 들어와도 숫자만 남긴다.
     "8개", " 12 ", "１２", "−3" 처럼 써도 같은 수로 읽는다. */
  function normalizeNumber(raw, decimal) {
    let s = String(raw == null ? "" : raw)
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/[−–—－]/g, "-")
      .replace(/[＋]/g, "+")
      .replace(/[．]/g, ".")
      .replace(/\s|,/g, "");
    s = decimal ? s.replace(/[^0-9.\-]/g, "") : s.replace(/[^0-9\-]/g, "");
    /* 맨 앞의 한 개만 부호로 남긴다 */
    s = s.replace(/(?!^)-/g, "");
    return s;
  }
  function numEq(a, b) {
    if (a === "" || a == null) return false;
    const x = Number(a), y = Number(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-9;
  }
  function findTrap(fields, values) {
    for (const f of fields) {
      if (numEq(values[f.key], f.answer)) continue;
      if (!f.traps) continue;
      for (const k of Object.keys(f.traps)) {
        if (numEq(values[f.key], k)) return f.traps[k];
      }
    }
    return null;
  }
  /* 짚은 칸을 바로 잡아 준다 — 오답 뒤에 입력칸을 찾아 헤매지 않고, 한 번 치면 덮어써진다 */
  function focusWrongField(body, fields, values) {
    if (!fields || !fields.length) return;
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = body.querySelector(`input[data-key="${f.key}"]`);
    selectInput(inp);
  }
  function selectInput(inp) {
    if (!inp) return;
    /* 손가락으로 풀던 사람에게 가상 키보드를 저절로 띄우지 않는다 — 키보드로 친 뒤(Enter)에는 그대로 복귀 */
    if (touchPrimary() && !kbMode && isTextEntry(inp)) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  function renderFields(body, pz, room, done) {
    if (pz.dataNote) {
      const n = document.createElement("div");
      n.className = "data-note";
      n.textContent = pz.dataNote;
      body.appendChild(n);
    }
    buildFields(body, pz.fields);
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("검산하기");
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "soyul", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong(); focusWrongField(body, pz.fields, vals); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      const allRight = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "soyul", text: "…잠깐. 다시 세 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      btn.disabled = true;
      Sound.sfx.pickup();
      done();
    });
  }

  /* ───────────────────────── 퍼즐: histogram ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    buildFields(body, pz.fields);
    let list = null;
    let picked = null;
    if (pz.line) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.line.prompt;
      body.appendChild(q);
      list = document.createElement("div");
      list.className = "opt-list compact";
      body.appendChild(list);
      shuffled(pz.line.options).forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
          b.classList.add("picked"); picked = opt; Sound.sfx.click();
        });
        list.appendChild(b);
      });
    }
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("마지막 문 열기");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "soyul", "빈칸이 있어. 봉인은 모든 칸이 맞아야 열려.");
        Sound.sfx.wrong(); focusWrongField(body, pz.fields, vals); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        markWrong(room); const w = pz.wrong;
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        focusWrongField(body, pz.fields, vals); return;
      }
      if (pz.line && !picked) {
        setFeedback(body, "harin", "마지막 줄을 아직 고르지 않았어. 빈 각인판은, 문장을 새겨야 깨어나.");
        Sound.sfx.wrong(); return;
      }
      if (pz.line && !picked.ok) {
        markWrong(room); recordTrap(room, picked.who, picked.feedback);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, picked.who, picked.feedback);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null; return;
      }
      btn.disabled = true; Sound.sfx.pickup(); done();
    });
  }

  /* ───────────────────────── 퍼즐: 소수 카드 다이얼 ───────────────────────── */
  function supNum(n) {
    const map = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    return String(n).split("").map((d) => map[d] || d).join("");
  }
  function divisorsOf(n) {
    const out = [];
    for (let i = 1; i <= n; i++) if (n % i === 0) out.push(i);
    return out;
  }
  /* 직접 입력한 소인수분해 식을 읽는다 — "12=2²×3"과 "2²×3=12"를 모두 받는다.
     2026-12-24 엔진 정리에서 이 함수가 빠지면서 다이얼 직접 입력·약수 블록이 멈추던 것을 되살렸다. */
  function parseFactorization(raw, target, primes) {
    let s = String(raw || "").toLowerCase().replace(/\s+/g, "");
    s = s.replace(/[×xX·⋅∙✕]/g, "*").replace(/\*\*/g, "^");
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => {
      return { "⁰": "^0", "¹": "^1", "²": "^2", "³": "^3", "⁴": "^4", "⁵": "^5", "⁶": "^6", "⁷": "^7", "⁸": "^8", "⁹": "^9" }[c] || "";
    });
    if (!s) return null;
    const parseSide = (str) => {
      if (!str) return null;
      const map = {};
      const parts = str.split("*").filter(Boolean);
      if (!parts.length) return null;
      for (const part of parts) {
        const m = part.match(/^([0-9]+)(?:\^([0-9]+))?$/);
        if (!m) return null;
        const base = Number(m[1]);
        const exp = m[2] ? Number(m[2]) : 1;
        if (base === 1 || !primes.includes(base)) return { forbidden: base };
        map[base] = (map[base] || 0) + exp;
      }
      let prod = 1;
      Object.keys(map).forEach((k) => { prod *= Math.pow(Number(k), map[k]); });
      if (prod !== target) return { product: prod };
      return { map };
    };
    const sides = s.includes("=") ? s.split("=").filter(Boolean) : [s];
    let fallback = null;
    for (const side of sides) {
      const res = parseSide(side);
      if (!res) continue;
      if (res.map) return res;
      const looksLikeProduct = /[*^]/.test(side);
      if (!fallback || (looksLikeProduct && !fallback.looksLikeProduct)) {
        fallback = Object.assign({ looksLikeProduct }, res);
      }
    }
    if (fallback) { delete fallback.looksLikeProduct; return fallback; }
    return null;
  }

  function renderPrimeDial(body, pz, room, done) {
    if (pz.first) {
      if (!pz.first.prompt) {
        const note = document.createElement("div");
        note.className = "dial-note";
        note.textContent = "첫 칸 · 다이얼의 첫 번째 숫자";
        body.appendChild(note);
      }
      buildFields(body, [{ key: "first", label: pz.first.prompt, answer: pz.first.answer, width: pz.first.width || 2, drum: { min: 0, max: 15 } }]);
    }

    const wrap = document.createElement("div");
    wrap.className = "dial";
    wrap.innerHTML = `<div class="dial-head"><span class="dial-kicker">TARGET</span><span class="dial-target">${pz.target}</span><span class="dial-now">곱은 검산할 때 확인</span></div>`;
    body.appendChild(wrap);

    const cards = document.createElement("div");
    cards.className = "dial-cards";
    wrap.appendChild(cards);

    const stateMap = {};
    pz.primes.forEach((p) => { stateMap[p] = 0; });

    const exprLine = document.createElement("div");
    exprLine.className = "dial-expr";
    exprLine.innerHTML = "카드를 꽂으세요";

    function renderProduct() {
      const parts = [];
      let prod = 1;
      pz.primes.forEach((p) => {
        const e = stateMap[p];
        if (e > 0) { parts.push(`${p}${e > 1 ? supNum(e) : ""}`); prod *= Math.pow(p, e); }
      });
      exprLine.innerHTML = parts.length ? parts.join(" × ") : "카드를 꽂으세요";
    }

    pz.primes.forEach((p) => {
      const isForbidden = pz.forbidden === p;
      const card = document.createElement("div");
      card.className = "pcard" + (isForbidden ? " forbid" : "");
      card.tabIndex = 0;
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", `${p} 카드 지수 — 위아래로 끌거나 − + 버튼`);
      card.innerHTML = `<div class="pcard-head"><span class="pcard-no">${isForbidden ? "!" : "◈"}</span><span class="pcard-prime">${p}</span></div>
        <div class="pcard-exp"><button type="button" class="exp-btn" data-d="-1" aria-label="${p} 카드 지수 줄이기">−</button>
        <span class="exp-ring" aria-hidden="true"></span><span class="exp-val">0</span><button type="button" class="exp-btn" data-d="1" aria-label="${p} 카드 지수 늘리기">+</button></div>
        <div class="pcard-note">끌어서 조절</div>`;
      const val = card.querySelector(".exp-val");
      const ring = card.querySelector(".exp-ring");
      const maxE = pz.maxExp || 4;
      card._setExp = function (next, opts) {
        const nv = Math.max(0, Math.min(maxE, next));
        if (nv === stateMap[p]) return;
        stateMap[p] = nv;
        val.textContent = nv;
        if (ring) ring.style.transform = `rotate(${nv * 45}deg)`;
        card.classList.toggle("on", nv > 0);
        card.classList.remove("bump");
        void card.offsetWidth;
        card.classList.add("bump");
        /* 금지 카드를 다시 0으로 빼면 '걸린' 표시도 같이 풀린다 */
        if (!(pz.forbidden && stateMap[pz.forbidden] > 0)) wrap.classList.remove("stuck");
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
        if (opts && opts.snap) { if (Sound.sfx.dialSnap) Sound.sfx.dialSnap(); haptic(12); }
        else { if (Sound.sfx.dialTick) Sound.sfx.dialTick(); else Sound.sfx.click(); haptic(5); }
        renderProduct();
      };
      card.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp" || e.key === "+") { e.preventDefault(); card._setExp(stateMap[p] + 1, { snap: true }); }
        if (e.key === "ArrowDown" || e.key === "-") { e.preventDefault(); card._setExp(stateMap[p] - 1, { snap: true }); }
      });
      card.querySelectorAll(".exp-btn").forEach((b) => b.addEventListener("click", () => {
        card._setExp(stateMap[p] + Number(b.dataset.d), { snap: true });
      }));
      /* 카드 자체를 위아래로 끌어 지수를 돌린다 — 손맛으로 카드에 걸리는 톱니 */
      card.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        if (e.target.closest && e.target.closest(".exp-btn")) return;
        if (e.target.closest && e.target.closest("input")) return;
        const pid = e.pointerId, sy = e.clientY, sval = stateMap[p];
        let moved = false;
        try { card.setPointerCapture && card.setPointerCapture(pid); } catch (err) {}
        const move = (ev) => {
          if (ev.pointerId !== pid) return;
          const dy = ev.clientY - sy;
          if (!moved && Math.abs(dy) < 6) return;
          moved = true;
          card.classList.add("dragging");
          const steps = Math.round(-dy / 20);
          card._setExp(sval + steps);
        };
        const up = (ev) => {
          if (ev.pointerId !== pid) return;
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerup", up);
          card.removeEventListener("pointercancel", up);
          card.classList.remove("dragging");
          if (moved) { if (Sound.sfx.dialSnap) Sound.sfx.dialSnap(); haptic(12); }
        };
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerup", up);
        card.addEventListener("pointercancel", up);
      });
      cards.appendChild(card);
    });

    wrap.appendChild(exprLine);

    const fb = document.createElement("div");
    fb.className = "dial-fallback";
    fb.innerHTML = `<label class="inline-num">식을 직접 입력 <input type="text" inputmode="text" maxlength="20" placeholder="소수×소수×소수" aria-label="소인수분해 식"></label>`;
    wrap.appendChild(fb);
    const fbInput = fb.querySelector("input");

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("다이얼 돌리기");
    actions.appendChild(btn);
    body.appendChild(actions);

    function fail(who, text) {
      markWrong(room); recordTrap(room, who, text);
      Sound.sfx.wrong(); shakeCard(); setFeedback(body, who, text);
    }

    function applyMap(map) {
      pz.primes.forEach((p) => {
        stateMap[p] = map[p] || 0;
        const card = cards.children[pz.primes.indexOf(p)];
        if (card) {
          card.querySelector(".exp-val").textContent = stateMap[p];
          card.classList.toggle("on", stateMap[p] > 0);
          const rg = card.querySelector(".exp-ring");
          if (rg) rg.style.transform = `rotate(${stateMap[p] * 45}deg)`;
        }
      });
      if (!(pz.forbidden && stateMap[pz.forbidden] > 0)) wrap.classList.remove("stuck");
      renderProduct();
    }

    function focusFirst() {
      const inp = body.querySelector('input[data-key="first"]');
      if (!inp) return;
      selectInput(inp);
    }
    function submit() {
      /* Enter가 이 함수를 바로 부른다 — 대기 잠금(3연속 오답)과 정답 처리 중 재제출을 여기서도 막는다 */
      if (btn.disabled) return;
      if (Date.now() < coolUntil) {
        const n = $("coolNote");
        if (n) { n.classList.remove("pulse"); void n.offsetWidth; n.classList.add("pulse"); }
        return;
      }
      if (pz.first) {
        const vals = readFields(body);
        if (vals.first === "") { setFeedback(body, "harin", "첫 칸이 비어 있어. 소수 씨앗의 개수부터."); Sound.sfx.wrong(); focusFirst(); return; }
        if (!numEq(vals.first, pz.first.answer)) {
          const t = findFirstTrap(pz.first, vals.first);
          if (t) { fail(t.who, t.text); focusFirst(); return; }
          fail("soyul", "첫 칸이 틀렸어. 소수를 처음부터 다시 세자.");
          focusFirst();
          return;
        }
      }
      /* 식을 직접 입력한 경우 — Enter뿐 아니라 '다이얼 돌리기' 버튼으로도 같은 식을 읽는다 */
      if (fbInput.value.trim() !== "") {
        const res = parseFactorization(fbInput.value, pz.target, pz.primes);
        if (!res) {
          setFeedback(body, "soyul", "식을 읽을 수 없어. 2×2×3처럼 소수만의 곱으로 적어 줘.");
          Sound.sfx.wrong();
          selectInput(fbInput);
          return;
        }
        if (res.forbidden != null) {
          const lastDigit = Math.abs(Math.trunc(res.forbidden)) % 10;
          const particle = [0, 1, 3, 6, 7, 8].includes(lastDigit) ? "은" : "는";
          fail("soyul", `${res.forbidden}${particle} 소수가 아니야. 소수 카드만 꽂을 수 있어.`);
          selectInput(fbInput);
          return;
        }
        if (res.product != null) {
          const t = pz.productTraps && pz.productTraps[String(res.product)];
          if (t) { fail(t.who, t.text); return; }
          fail(pz.wrong.who, pz.wrong.text);
          return;
        }
        applyMap(res.map);
        fbInput.value = "";
      }
      if (pz.forbidden && stateMap[pz.forbidden] > 0) {
        wrap.classList.add("stuck");
        Sound.sfx.lockClick();
        const msg = pz.forbiddenMsg || { who: "soyul", text: "1은 약수가 1개뿐이라 소수도, 합성수도 아니야. 카드에서 빼자." };
        fail(msg.who, msg.text);
        return;
      }
      let prod = 1;
      pz.primes.forEach((p) => { if (stateMap[p] > 0) prod *= Math.pow(p, stateMap[p]); });
      if (prod !== pz.target) {
        const t = pz.productTraps && pz.productTraps[String(prod)];
        if (t) { fail(t.who, t.text); return; }
        fail(pz.wrong.who, pz.wrong.text);
        return;
      }
      btn.disabled = true;
      Sound.sfx.pickup();
      done();
    }

    function findFirstTrap(cfg, value) {
      if (!cfg || !cfg.traps) return null;
      for (const k of Object.keys(cfg.traps)) if (numEq(value, k)) return cfg.traps[k];
      return null;
    }

    btn.addEventListener("click", submit);
    fbInput.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      submit();
    });

    renderProduct();
  }

  /* ───────────────────────── 퍼즐: 약수 블록 ───────────────────────── */
  function renderDivisorBlocks(body, pz, room, done) {
    const all = divisorsOf(pz.target);
    const wrap = document.createElement("div");
    wrap.className = "blocks";
    wrap.innerHTML = `<div class="blocks-head"><span class="dial-kicker">TILE</span><span class="tile-num">${pz.target}</span><span class="blocks-count">떼어 낸 블록 <b>0</b></span></div>`;
    body.appendChild(wrap);

    const grid = document.createElement("div");
    grid.className = "tile-grid";
    wrap.appendChild(grid);
    const tray = document.createElement("div");
    tray.className = "block-tray";
    wrap.appendChild(tray);

    const picked = new Set(pz.preset || []);
    const countEl = wrap.querySelector(".blocks-count b");

    function isComplete() { return all.every((d) => picked.has(d)); }
    function paint() {
      countEl.textContent = picked.size;
      grid.querySelectorAll(".tile").forEach((t) => {
        const n = Number(t.dataset.n);
        t.classList.toggle("gone", picked.has(n));
        t.disabled = false;
      });
      tray.innerHTML = "";
      [...picked].sort((a, b) => a - b).forEach((n) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "block-chip";
        chip.dataset.n = n;
        chip.innerHTML = `<span class="chip-num">${n}</span><span class="chip-x">×</span>`;
        chip.setAttribute("aria-label", `${n} 블록 되돌리기`);
        chip.addEventListener("click", () => {
          picked.delete(n);
          Sound.sfx.click();
          haptic(5);
          paint();
        });
        tray.appendChild(chip);
      });
      if (isComplete()) revealCount();
    }

    const countWrap = document.createElement("div");
    countWrap.className = "block-count-wrap";
    body.appendChild(countWrap);
    const afterWrap = document.createElement("div");
    afterWrap.className = "after-wrap";
    body.appendChild(afterWrap);

    for (let n = 1; n <= pz.range; n++) {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "tile";
      t.dataset.n = n;
      t.textContent = n;
      t.setAttribute("aria-label", `${n} 블록 — 눌러서 떼거나 트레이로 끌어 놓기`);
      function activate() {
        if (picked.has(n)) return;
        if (pz.target % n !== 0) {
          setFeedback(body, "soyul", "이 블록은 맞지 않아. 약수의 정의로 다시 따져 보자.");
          if (Sound.sfx.blockReject) Sound.sfx.blockReject(); else Sound.sfx.wrong();
          haptic([10, 30, 10]);
          shakeCard();
          markWrong(room, { count: false });
          t.classList.remove("reject");
          void t.offsetWidth;
          t.classList.add("reject");
          setTimeout(() => t.classList.remove("reject"), 520);
          return;
        }
        picked.add(n);
        if (Sound.sfx.blockPop) Sound.sfx.blockPop(); else Sound.sfx.pickup();
        haptic(12);
        paint();
      }
      /* 키보드(Enter/Space)는 click(detail 0)으로, 포인터는 pointerup에서 한 번만 처리 */
      t.addEventListener("click", (e) => { if (e.detail === 0) activate(); });
      t.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        if (picked.has(n)) return;
        const pid = e.pointerId, sx = e.clientX, sy = e.clientY;
        let ghost = null, moved = false;
        try { t.setPointerCapture && t.setPointerCapture(pid); } catch (err) {}
        const move = (ev) => {
          if (ev.pointerId !== pid) return;
          if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 9) return;
          if (!moved) {
            moved = true;
            ghost = document.createElement("div");
            ghost.className = "tile-ghost";
            ghost.textContent = n;
            document.body.appendChild(ghost);
            t.classList.add("lifting");
            tray.classList.add("drop-target");
            haptic(6);
          }
          ghost.style.left = ev.clientX + "px";
          ghost.style.top = ev.clientY + "px";
          tray.classList.toggle("drop-hot", pointIn(ev, tray));
        };
        const cleanup = () => {
          t.removeEventListener("pointermove", move);
          t.removeEventListener("pointerup", up);
          t.removeEventListener("pointercancel", cancel);
          if (ghost) ghost.remove();
          t.classList.remove("lifting");
          tray.classList.remove("drop-target", "drop-hot");
        };
        const up = (ev) => {
          if (ev.pointerId !== pid) return;
          cleanup();
          activate();
        };
        const cancel = (ev) => { if (ev.pointerId === pid) cleanup(); };
        t.addEventListener("pointermove", move);
        t.addEventListener("pointerup", up);
        t.addEventListener("pointercancel", cancel);
      });
      grid.appendChild(t);
    }

    let countReady = false;
    function revealCount() {
      if (countReady) return;
      countReady = true;
      Sound.sfx.pickup();
      countWrap.innerHTML = "";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = "남김없이 떼었다. 약수의 개수를 기록하세요.";
      countWrap.appendChild(q);
      buildFields(countWrap, [{ key: "count", label: pz.countLabel, answer: pz.answer, width: pz.width || 2 }]);
      /* 블록을 다 떼면 개수 칸이 시트 아래로 밀려 있다 — 손으로 찾지 않게 보이는 자리로 */
      setTimeout(() => {
        const inp = countWrap.querySelector("input");
        if (!inp) return;
        const card = countWrap.closest(".modal-card");
        if (!card) { inp.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
        const ir = inp.getBoundingClientRect(), cr = card.getBoundingClientRect();
        if (ir.bottom > cr.bottom - 12 || ir.top < cr.top + 12) {
          card.scrollTo({ top: card.scrollTop + (ir.top - cr.top) - 24, behavior: "smooth" });
        }
      }, 120);
      /* 키보드로 블록을 떼었다면 새로 열린 개수 칸으로 초점을 이어 준다 — 옛 타일 버튼에 초점이 남아
         이어 치는 숫자가 어디에도 들어가지 않던 것 */
      if (kbMode) setTimeout(() => { const inp = countWrap.querySelector("input"); if (inp) try { inp.focus({ preventScroll: true }); } catch (e) {} }, 140);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const b = submitButton("기록하기");
      actions.appendChild(b);
      countWrap.appendChild(actions);
      b.addEventListener("click", () => {
        const vals = readFields(countWrap);
        const inp = countWrap.querySelector("input");
        if (vals.count === "") { setFeedback(body, "harin", "개수가 비어 있어. 하나씩 세어 보자."); Sound.sfx.wrong(); selectInput(inp); return; }
        if (!numEq(vals.count, pz.answer)) {
          let t = null;
          for (const k of Object.keys(pz.countTraps || {})) if (numEq(vals.count, k)) t = pz.countTraps[k];
          if (t) { markWrong(room); recordTrap(room, t.who, t.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, t.who, t.text); selectInput(inp); return; }
          markWrong(room); Sound.sfx.wrong(); shakeCard();
          setFeedback(body, "soyul", "떼어 낸 블록을 하나씩 다시 세어 보자.");
          selectInput(inp);
          return;
        }
        b.disabled = true;
        Sound.sfx.pickup();
        resetWrongStreak();
        if (pz.after && pz.after.fields) showAfter();
        else done();
      });
    }

    function showAfter() {
      if (afterWrap.dataset.open) return;
      afterWrap.dataset.open = "1";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.after.prompt;
      afterWrap.appendChild(q);
      buildFields(afterWrap, pz.after.fields);
      /* 키보드로 개수 칸을 맞춘 사람은 다음 단계(거듭제곱) 칸으로 초점을 이어 준다 */
      if (kbMode) setTimeout(() => { const inp = afterWrap.querySelector("input"); if (inp) try { inp.focus({ preventScroll: true }); } catch (e) {} }, 140);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const b = submitButton("각인판 채우기");
      actions.appendChild(b);
      afterWrap.appendChild(actions);
      /* 새로 열린 칸을 모달 아래 sticky 버튼 뒤에 묻히지 않게 보이는 자리로 */
      setTimeout(() => {
        const inp = afterWrap.querySelector("input");
        if (!inp) return;
        const card = afterWrap.closest(".modal-card");
        if (!card) { inp.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
        const ir = inp.getBoundingClientRect(), cr = card.getBoundingClientRect();
        if (ir.bottom > cr.bottom - 72 || ir.top < cr.top + 12) {
          card.scrollTo({ top: card.scrollTop + (ir.top - cr.top) - 24, behavior: "smooth" });
        }
      }, 140);
      b.addEventListener("click", () => {
        const vals = readFields(afterWrap);
        if (pz.after.fields.some((f) => vals[f.key] === "")) { setFeedback(body, "soyul", "빈칸을 채워."); Sound.sfx.wrong(); focusWrongField(afterWrap, pz.after.fields, vals); return; }
        const t = findTrap(pz.after.fields, vals);
        if (t) { markWrong(room); recordTrap(room, t.who, t.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, t.who, t.text); focusWrongField(afterWrap, pz.after.fields, vals); return; }
        if (!pz.after.fields.every((f) => numEq(vals[f.key], f.answer))) {
          markWrong(room); Sound.sfx.wrong(); shakeCard(); setFeedback(body, "soyul", "거듭제곱을 다시 계산해."); focusWrongField(afterWrap, pz.after.fields, vals); return;
        }
        b.disabled = true; Sound.sfx.pickup(); resetWrongStreak(); done();
      });
    }

    paint();
  }

  /* ───────────────────────── 관찰 모달 — 소수 거름망 ───────────────────────── */
  const SIEVE_NUMS = Array.from({ length: 20 }, (_, i) => i + 1);
  const SIEVE_PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19]);

  function openToolView(room, h) {
    if (h.openTool !== "sieve") return;
    $("toolTitle").textContent = `${room.name} · 분류판`;
    $("toolSub").textContent = "PRIME SIEVE · CLUE";
    $("toolIcon").textContent = "◫";
    const body = $("toolBody");
    body.innerHTML = "";

    const lead = document.createElement("p");
    lead.className = "tool-lead";
    lead.innerHTML = "분류판에 1부터 20까지 소수 씨앗의 수가 격자로 적혀 있다. 소지품의 <b>소수 거름망</b>을 얹어 보자.";
    body.appendChild(lead);

    const wrap = document.createElement("div");
    wrap.className = "sieve-wrap";
    wrap.innerHTML = `<div class="board-plate" id="boardPlate">
        <div class="plate-grid" id="plateGrid"></div>
        <div class="sieve-card" id="sieveCard" aria-hidden="true"></div>
      </div>
      <div class="sieve-tray">
        <button type="button" class="sieve-mini" id="sieveMini" aria-label="소수 거름망을 분류판 위로 끌어다 놓기"></button>
        <span class="sieve-hint" id="sieveHint">거름망을 분류판 위로 끌거나, 눌러서 얹으세요.</span>
      </div>
      <div class="sieve-caption" id="sieveCaption"></div>`;
    body.appendChild(wrap);

    const grid = wrap.querySelector("#plateGrid");
    const card = wrap.querySelector("#sieveCard");
    const mini = wrap.querySelector("#sieveMini");
    SIEVE_NUMS.forEach((n) => {
      const c = document.createElement("div");
      const mult = n === 1 ? "" : (n % 2 === 0 ? " m2" : n % 3 === 0 ? " m3" : n % 5 === 0 ? " m5" : n % 7 === 0 ? " m7" : " m0");
      c.className = "plate-cell" + (n === 1 ? " one" : "") + (SIEVE_PRIMES.has(n) ? " prime" : "") + mult;
      c.textContent = n;
      grid.appendChild(c);
      const sc = document.createElement("div");
      sc.className = "sc-cell " + (SIEVE_PRIMES.has(n) ? "hole" : "film");
      card.appendChild(sc);
      const mc = document.createElement("span");
      mc.className = "mc" + (SIEVE_PRIMES.has(n) ? " h" : "");
      mini.appendChild(mc);
    });

    const plate = wrap.querySelector("#boardPlate");
    let placed = false;

    function placeSieve() {
      if (placed) return;
      placed = true;
      card.classList.add("on");
      mini.classList.add("grabbed");
      wrap.querySelector("#sieveHint").textContent = "거름망이 분류판에 딱 맞았다.";
      Sound.sfx.paper();
      if (Sound.sfx.dialSnap) Sound.sfx.dialSnap();
      haptic(18);
      setTimeout(() => {
        plate.classList.add("sifted");
        Sound.sfx.pickup();
        const cap = wrap.querySelector("#sieveCaption");
        cap.innerHTML = "구멍으로 남은 수만 세어 보세요.<br>"
          + "<b>1</b>은 약수가 하나뿐이라 소수도 합성수도 아니에요. 그래서 남지 않습니다.";
        cap.classList.add("on");
        finish();
      }, 520);
    }

    /* 끌어놓기 — 마우스와 터치 둘 다 */
    let drag = null;
    mini.addEventListener("pointerdown", (e) => {
      if (placed) return;
      const rect = plate.getBoundingClientRect();
      drag = { ghost: null, rect, moved: false, sx: e.clientX, sy: e.clientY };
      mini.setPointerCapture && mini.setPointerCapture(e.pointerId);
    });
    mini.addEventListener("pointermove", (e) => {
      if (!drag || placed) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        const g = document.createElement("div");
        g.className = "sieve-ghost";
        const size = Math.min(drag.rect.width, 340);
        g.style.width = size + "px";
        g.style.setProperty("--tilt", (e.movementY || 0) * 0.6 + "deg");
        SIEVE_NUMS.forEach((n) => {
          const gc = document.createElement("span");
          gc.className = "gc" + (SIEVE_PRIMES.has(n) ? " h" : "");
          g.appendChild(gc);
        });
        document.body.appendChild(g);
        drag.ghost = g;
      }
      if (drag.ghost) {
        drag.ghost.style.left = (e.clientX - 90) + "px";
        drag.ghost.style.top = (e.clientY - 40) + "px";
      }
    });
    mini.addEventListener("pointerup", (e) => {
      if (!drag) return;
      const r = drag.rect;
      const inside = e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20;
      if (drag.ghost) drag.ghost.remove();
      const moved = drag.moved;
      drag = null;
      if (placed) return;
      if (inside || !moved) placeSieve();
      else {
        mini.classList.remove("grabbed");
        wrap.querySelector("#sieveHint").textContent = "분류판 위에 놓아야 해요. 다시 끌어 보세요.";
      }
    });
    mini.addEventListener("pointercancel", () => {
      if (drag && drag.ghost) drag.ghost.remove();
      drag = null;
    });
    mini.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); placeSieve(); }
    });

    const actions = document.createElement("div");
    actions.className = "sieve-actions";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "btn-primary";
    close.textContent = "기록하고 닫기";
    close.addEventListener("click", () => { Sound.sfx.click(); closeModal("toolModal"); });
    actions.appendChild(close);
    body.appendChild(actions);

    function finish() {
      prog().sieveDone = true;
      prog().found.board = true;
      save();
      toast("단서 기록 · 거름망으로 걸렀다", "good");
      Sound.sfx.pen();
      if (roomSolved(room)) return;
      const btn = document.querySelector(".hotspot[data-id='board']");
      if (btn) btn.classList.add("done");
      refreshNudge(room);
    }

    openModal("toolModal");
  }

  /* ───────────────────────── 퍼즐: 배전함 소수 회로 ───────────────────────── */
  function renderLevers(body, pz, room, done) {
    if (pz.note) {
      const note = document.createElement("div");
      note.className = "dial-note";
      note.textContent = pz.note;
      body.appendChild(note);
    }
    const panel = document.createElement("div");
    panel.className = "fuse-panel";
    body.appendChild(panel);

    const on = new Set();
    function setLever(n, onOff, opts) {
      const b = panel.querySelector(`.lever[data-n="${n}"]`);
      const changed = !!(b && b.classList.contains("on") !== !!onOff);
      if (onOff) on.add(n); else on.delete(n);
      if (b) {
        b.classList.toggle("on", !!onOff);
        b.setAttribute("aria-pressed", onOff ? "true" : "false");
        if (changed && !(opts && opts.silent)) {
          b.classList.remove("clack");
          void b.offsetWidth;
          b.classList.add("clack");
        }
      }
      if (changed && !(opts && opts.silent)) {
        if (Sound.sfx.leverClack) Sound.sfx.leverClack(!!onOff); else Sound.sfx.click();
        if (onOff) {
          if (Sound.sfx.spark && Math.random() < 0.45) setTimeout(() => Sound.sfx.spark(), 45);
          haptic(12);
        } else haptic(5);
      }
      paint();
    }
    for (let n = 1; n <= pz.count; n++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lever";
      b.dataset.n = n;
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-label", `${n}번 양분관 밸브 — 눌러서 열거나, 위아래로 끌기`);
      b.innerHTML = `<span class="lv-no">${n}</span><span class="lv-lamp"></span><span class="lv-body"><span class="lv-knob"></span></span>`;
      b.addEventListener("click", (e) => { if (e.detail === 0) setLever(n, !on.has(n)); });
      /* 위로 끌면 올리고, 아래로 끌면 내린다 — 손가락으로 차단기를 직접 올리는 느낌 */
      b.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        const pid = e.pointerId, sy = e.clientY, sval = on.has(n);
        let moved = false;
        try { b.setPointerCapture && b.setPointerCapture(pid); } catch (err) {}
        const move = (ev) => {
          if (ev.pointerId !== pid) return;
          const dy = ev.clientY - sy;
          if (!moved && Math.abs(dy) < 10) return;
          moved = true;
          b.classList.add("dragging");
          const want = dy < 0;
          if (want !== on.has(n)) setLever(n, want);
        };
        const cleanup = () => {
          b.removeEventListener("pointermove", move);
          b.removeEventListener("pointerup", up);
          b.removeEventListener("pointercancel", cancel);
          b.classList.remove("dragging");
        };
        const up = (ev) => {
          if (ev.pointerId !== pid) return;
          cleanup();
          if (!moved) setLever(n, !sval);
        };
        const cancel = (ev) => { if (ev.pointerId === pid) cleanup(); };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerup", up);
        b.addEventListener("pointercancel", cancel);
      });
      panel.appendChild(b);
    }

    const meter = document.createElement("div");
    meter.className = "fuse-meter";
    meter.innerHTML = `<div class="fm-note"><span class="fm-led"></span><span>연 밸브 <b id="leverCount">0</b> / ${pz.count}</span></div><div>양분 · <b id="leverPower">OFF</b></div>`;
    body.appendChild(meter);
    const countEl = meter.querySelector("#leverCount");

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("양분 흘려보내기");
    actions.appendChild(btn);
    body.appendChild(actions);

    function paint() {
      countEl.textContent = on.size;
    }

    btn.addEventListener("click", () => {
      if (!on.size) { setFeedback(body, "soyul", "아직 아무 밸브도 열지 않았어."); Sound.sfx.wrong(); return; }
      const bad = [...on].find((n) => !pz.answer.includes(n));
      if (bad != null) {
        markWrong(room);
        const t = (pz.traps || {})[bad];
        Sound.sfx.wrong(); shakeCard();
        if (t) { recordTrap(room, t.who, t.text); setFeedback(body, t.who, t.text); }
        else { setFeedback(body, pz.wrong.who, pz.wrong.text); }
        const lever = panel.querySelector(`.lever[data-n="${bad}"]`);
        if (lever) {
          setLever(bad, false);
          lever.classList.add("reject");
          setTimeout(() => lever.classList.remove("reject"), 650);
          try { lever.focus({ preventScroll: true }); } catch (e) {}
        }
        return;
      }
      if (on.size !== pz.answer.length) {
        markWrong(room);
        Sound.sfx.wrong(); shakeCard();
        setFeedback(body, pz.missing.who, pz.missing.text);
        return;
      }
      btn.disabled = true;
      panel.classList.add("all-on");
      const pw = meter.querySelector("#leverPower");
      if (pw) pw.textContent = "ON";
      Sound.sfx.pickup();
      done();
    });

    paint();
  }

  /* ───────────────────────── 퍼즐: 멈춘 시계 (진엔딩) ───────────────────────── */
  function renderClockFinal(body, pz, room, done) {
    buildFields(body, pz.fields);

    const ticks = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = i * 6 * Math.PI / 180; /* 초침 1초 = 6도 */
      const x1 = 60 + Math.sin(a) * 42, y1 = 60 - Math.cos(a) * 42;
      const x2 = 60 + Math.sin(a) * 50, y2 = 60 - Math.cos(a) * 50;
      const tx = 60 + Math.sin(a) * 33, ty = 60 - Math.cos(a) * 33;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="cd-tick"/><text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" class="cd-num">${i}</text>`;
    }).join("");
    const [clockH = "—", clockM = "—"] = String(room.clock || "—:—").split(":");
    const clock = document.createElement("div");
    clock.className = "clock-ui";
    clock.innerHTML = `<div class="clock-top">
      <div class="clock-face"><span class="cf-hour">${esc(clockH)}</span><span class="cf-colon">:</span><span class="cf-min">${esc(clockM)}</span><span class="cf-colon">:</span><span class="cf-sec">01</span></div>
      <div class="clock-dial" id="clockDial" role="slider" tabindex="0" aria-label="톱니 다이얼 — 끌어 돌려 눈금을 맞추기" aria-valuemin="${pz.clock.min}" aria-valuemax="${pz.clock.max}" aria-valuenow="${pz.clock.start}">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" class="cd-ring"/>
          ${ticks}
          <circle cx="60" cy="60" r="6" class="cd-hub"/>
          <line id="clockHand" x1="60" y1="60" x2="60" y2="20" class="cd-hand"/>
        </svg>
        <span class="cd-label">톱니 눈금 · 끌어서 회전</span>
      </div>
      </div>
      <div class="clock-prompt">${esc(pz.clock.prompt)}</div>
      <div class="clock-controls"><button type="button" class="ax-btn" data-d="-1">한 칸 빼기</button><span class="clock-offset">눈금 <b>01</b>칸</span><button type="button" class="ax-btn" data-d="1">한 칸 더하기</button></div>`;
    body.appendChild(clock);

    let offset = pz.clock.start;
    const secEl = clock.querySelector(".cf-sec");
    const offEl = clock.querySelector(".clock-offset b");
    const handEl = clock.querySelector("#clockHand");
    const dial = clock.querySelector("#clockDial");
    function paintClock(opts) {
      secEl.textContent = String(((offset % 60) + 60) % 60).padStart(2, "0");
      offEl.textContent = String(offset).padStart(2, "0");
      if (handEl) handEl.style.transform = `rotate(${offset * 6}deg)`;
      if (dial) dial.setAttribute("aria-valuenow", offset);
      /* 정답 여부는 제출할 때만 판정한다 */
    }
    clock.querySelectorAll(".ax-btn").forEach((b) => b.addEventListener("click", () => {
      if (Sound.sfx.dialTick) Sound.sfx.dialTick(); else Sound.sfx.tick();
      haptic(8);
      offset = Math.max(pz.clock.min, Math.min(pz.clock.max, offset + Number(b.dataset.d)));
      paintClock();
    }));
    /* 초침 다이얼 — 1초에 6도씩 직접 집어 돌린다 */
    if (dial) {
      let dragging = false;
      const fromPointer = (e, snap) => {
        const r = dial.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const ang = Math.atan2(e.clientX - cx, cy - e.clientY) * 180 / Math.PI;
        let idx = Math.round(ang / 6);
        idx = Math.max(pz.clock.min, Math.min(pz.clock.max, idx));
        if (idx !== offset) {
          offset = idx;
          if (snap) { if (Sound.sfx.dialSnap) Sound.sfx.dialSnap(); haptic(14); }
          else { if (Sound.sfx.dialTick) Sound.sfx.dialTick(); haptic(6); }
          paintClock({ quiet: !snap });
        }
      };
      dial.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        try { dial.setPointerCapture && dial.setPointerCapture(e.pointerId); } catch (err) {}
        dial.classList.add("dragging");
        fromPointer(e, false);
      });
      dial.addEventListener("pointermove", (e) => { if (dragging) fromPointer(e, false); });
      const endDial = () => {
        if (!dragging) return;
        dragging = false;
        dial.classList.remove("dragging");
        paintClock(false);
        if (Sound.sfx.dialSnap) Sound.sfx.dialSnap();
        haptic(12);
      };
      dial.addEventListener("pointerup", endDial);
      dial.addEventListener("pointercancel", endDial);
      dial.addEventListener("keydown", (e) => {
        let d = 0;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") d = 1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = -1;
        else if (e.key === "Home") { offset = pz.clock.min; paintClock(false); return; }
        else if (e.key === "End") { offset = pz.clock.max; paintClock(false); return; }
        if (!d) return;
        e.preventDefault();
        offset = Math.max(pz.clock.min, Math.min(pz.clock.max, offset + d));
        if (Sound.sfx.dialTick) Sound.sfx.dialTick();
        haptic(8);
        paintClock(false);
      });
    }

    const q = document.createElement("div");
    q.className = "puzzle-question small";
    q.textContent = pz.line.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    shuffled(pz.line.options).forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt line-opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        b.classList.add("picked");
        picked = opt;
        Sound.sfx.click();
      });
      list.appendChild(b);
    });

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("톱니를 제자리로");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) { setFeedback(body, "soyul", "두 종의 박자부터. 빈칸이 있어."); Sound.sfx.wrong(); focusWrongField(body, pz.fields, vals); return; }
      const t = findTrap(pz.fields, vals);
      if (t) { markWrong(room); recordTrap(room, t.who, t.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, t.who, t.text); focusWrongField(body, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        markWrong(room); recordTrap(room, pz.wrong.who, pz.wrong.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, pz.wrong.who, pz.wrong.text); focusWrongField(body, pz.fields, vals); return;
      }
      if (offset !== pz.clock.target) {
        markWrong(room);
        Sound.sfx.wrong(); shakeCard();
        clock.classList.add("reject");
        setTimeout(() => clock.classList.remove("reject"), 600);
        const clockTrap = (pz.clock.traps || {})[offset];
        if (clockTrap) {
          recordTrap(room, clockTrap.who, clockTrap.text);
          setFeedback(body, clockTrap.who, clockTrap.text);
        } else {
          const msg = offset === pz.clock.start
            ? "초침이 아직 1 눈금에 걸려 있어. 0으로 되돌려야 해."
            : offset > pz.clock.start
              ? "초침이 1 눈금보다 더 앞에 있어. 더 가면 각인이 깊어지니 0으로 되돌려야 해."
              : "초침을 0 눈금에 맞춰야 톱니가 제자리에 들어가.";
          recordTrap(room, "harin", msg);
          setFeedback(body, "harin", msg);
        }
        const fix = clock.querySelector(offset > pz.clock.target ? '.ax-btn[data-d="-1"]' : '.ax-btn[data-d="1"]');
        if (fix) try { fix.focus({ preventScroll: true }); } catch (e) {}
        return;
      }
      if (!picked) { setFeedback(body, "harin", "마지막 줄을 아직 고르지 않았어. 빈 각인판은, 문장을 새겨야 깨어나."); Sound.sfx.wrong(); const firstOpt = list.querySelector(".opt"); if (firstOpt) try { firstOpt.focus({ preventScroll: true }); } catch (e) {} return; }
      if (!picked.ok) {
        markWrong(room); recordTrap(room, picked.who, picked.feedback);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, picked.who, picked.feedback);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null; return;
      }
      btn.disabled = true; Sound.sfx.pickup(); done();
    });

    paintClock();
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.name + " · 해설";
    $("explainBody").innerHTML = room.puzzle.explanation || "";
    openModal("explainModal");
  }
  function afterExplanationClosed() {
    if (state.stage === 1 && stageComplete(1) && !state.runNormalSeen && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "FINALE · 겉봉인 다섯 고리", name: "룬 온실 제단", topic: "속봉인이 드러난다 · 반쯤 녹은 봄" },
        "첫 번째 겉봉인",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !state.runTrueSeen && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "대종의 첫 번째 톱니", topic: "봄이 돌아오다", trueStage: true },
        "진엔딩",
        null,
        () => showEnding("true")
      );
      return;
    }
    if (!stageComplete() && stageData().rooms[prog().room + 1]) {
      const here = currentRoom();
      if (here && here.exitHotspot) {
        const door = here.hotspots.find((h) => h.id === here.exitHotspot);
        toast(`문이 열렸다 · ${door ? door.label : "문"}으로 가자`);
      } else {
        toast("오른쪽 화살표 → 다음 방으로");
      }
      updateNav();
    }
  }

  /* ───────────────────────── 단서 ───────────────────────── */
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서 */
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 단서";
    const list = $("hintList");
    list.innerHTML = "";
    const foundHere = room.hotspots.filter((h) => progressFound(h.id) && h.found);
    if (foundHere.length) {
      const box = document.createElement("div");
      box.className = "clue-list";
      box.innerHTML = `<div class="cl-head">이 방에서 찾은 단서 <b>${foundHere.length}</b></div>`
        + foundHere.map((h) => `<div class="cl-item"><b>${esc(h.label)}</b><span>${esc(h.found)}</span></div>`).join("");
      list.appendChild(box);
    }
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      const stepName = HINT_STEPS[i] || `HINT ${i + 1}`;
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">${i + 1} · ${stepName}</span>${esc(text)}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1} · ${stepName} — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < room.hints.length;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `단서 열기 (${used + 1}/${room.hints.length})` : "단서를 모두 열었습니다";
    btn.disabled = !canOpen;
    /* '단서 열기'가 이 시트의 주 동작 — 열 때도, 단서를 더 열 때도 초점을 여기에 둔다.
       (예전에는 첫 버튼인 '닫기'로 초점이 가, 단서 창을 연 채 Enter를 누르면 닫혀 버렸다.)
       다 열어 버리면 버튼이 잠기므로 닫기로 옮긴다. */
    const hintClose = $("hintModal").querySelector(".modal-actions .btn-ghost");
    openModal("hintModal", canOpen ? btn : hintClose);
  }
  function revealHint() {
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    if (used >= room.hints.length) return;
    prog().hints[room.id] = used + 1;
    save();
    Sound.sfx.paper();
    openHints();
  }

  /* ───────────────────────── 엔딩 ───────────────────────── */
  function totalCounts(kind) {
    let hints = 0, wrong = 0;
    for (const n of (kind === "true" ? [1, 2] : [1])) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
    }
    return { hints, wrong };
  }

  /* ─────────── 엔딩 보이스 — 마루 교수의 과제 쪽지 / 빈 각인판에 새겨진 마지막 한 줄을 목소리로 ─────────── */
  const endVoiceTimer = { id: 0 };
  function endingVoiceUrl(kind) { return kind === "true" ? VOICE["ending-true"] : VOICE["ending-normal"]; }
  function updateEndVoiceBtn() {
    const btn = $("endVoiceBtn");
    if (!btn) return;
    const kind = state.lastEnding === "true" ? "true" : "normal";
    const url = endingVoiceUrl(kind);
    const playing = !!(Sound.voicePlaying && Sound.voiceUrl === url);
    btn.classList.toggle("playing", playing);
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    const tx = btn.querySelector(".vb-tx"), ic = btn.querySelector(".vb-ic");
    if (ic) ic.textContent = playing ? "■" : "▶";
    if (!voiceAllowed()) {
      btn.classList.add("muted");
      if (tx) tx.textContent = "보이스 꺼짐";
    } else {
      btn.classList.remove("muted");
      if (tx) tx.textContent = playing ? "목소리 정지" : "목소리로 듣기";
    }
    const meter = $("endVoiceMeter");
    if (meter) meter.hidden = !playing;
  }
  function startEndingVoice(kind) {
    const url = endingVoiceUrl(kind || "normal");
    if (!voiceAllowed()) { updateEndVoiceBtn(); return false; }
    const ok = Sound.playVoice(url, {
      onEnd: () => {
        updateEndVoiceBtn();
        if (Sound.restoreBgm) Sound.restoreBgm();
        clearTimeout(endVoiceTimer.id);
      }
    });
    if (ok) Sound.duck && Sound.duck(60000, 0.3);
    updateEndVoiceBtn();
    return ok;
  }
  function scheduleEndingVoice(kind) {
    clearTimeout(endVoiceTimer.id);
    endVoiceTimer.id = setTimeout(() => {
      if (!endingShown || state.lastEnding !== kind) return;
      if ($("screen-ending").classList.contains("active")) startEndingVoice(kind);
    }, 1500);
  }

  /* ─────────── 엔딩 컷신 — 배경 첫 프레임과 이어지는 짧은 영상 ─────────── */
  const endFilm = { timer: null, finish: null };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    clearTimeout(endVoiceTimer.id);
    if (Sound.stopVoice) Sound.stopVoice();
    const wrap = $("endCinema");
    const v = $("endVideo");
    if (v) { try { v.pause(); } catch (e) {} }
    if (wrap) { wrap.hidden = true; wrap.classList.remove("off"); }
    endFilm.finish = null;
  }
  function playEndingFilm(kind) {
    const wrap = $("endCinema");
    const v = $("endVideo");
    const sfx = () => { Sound.sfx.dawn(); setTimeout(() => Sound.sfx.success(), 900); };
    if (!wrap || !v) { sfx(); return; }
    stopEndingFilm();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { sfx(); return; }

    const src = kind === "true" ? "./assets/video/ending-true.mp4" : "./assets/video/ending-normal.mp4";
    let done = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    v.src = src;
    v.load();
    v.currentTime = 0;
    /* 엔딩 컷신의 소리도 사용자가 고른 음량을 따른다 — 예전에는 0으로 내려도 0.15가 나왔다.
       배경 음악을 끄면 컷신 소리도 끈다(컷신은 배경 음악에 붙어 있는 소리다). */
    v.volume = Math.max(0, Math.min(1, Number(state.vol) || 0));
    v.muted = !state.bgm || !state.sfx || v.volume <= 0.001;

    function finish() {
      if (done) return;
      done = true;
      clearTimeout(endFilm.timer);
      wrap.classList.add("off");
      setTimeout(() => {
        try { v.pause(); } catch (e) {}
        wrap.hidden = true;
      }, 900);
      sfx();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1400);
      scheduleEndingVoice(kind);
    }
    endFilm.finish = finish;
    v.onended = finish;
    v.onerror = finish;
    $("endSkip").onclick = () => { Sound.sfx.click(); finish(); };

    const pr = v.play();
    if (pr && pr.catch) {
      pr.catch(() => {
        v.muted = true;
        const pr2 = v.play();
        if (pr2 && pr2.catch) pr2.catch(() => finish());
      });
    }
    /* 영상이 끝나지 않아도 6초 뒤에는 엔딩 화면으로 */
    endFilm.timer = setTimeout(finish, 6000);
  }

  function showEnding(kind) {
    endingShown = true;
    state.lastEnding = kind;
    const sd = stageData(kind === "true" ? 2 : 1);
    const end = sd.ending;
    state.elapsed = clockTotal();
    state.stageStartedAt = 0;
    if (kind === "normal") {
      state.normalSeen = true;
      state.runNormalSeen = true;
      state.unlocked = true;
      prog(1).endingSeen = true;
    } else {
      state.trueSeen = true;
      state.runTrueSeen = true;
      state.unlocked = true;
      prog(2).endingSeen = true;
    }
    save();

    const { hints, wrong } = totalCounts(kind);
    const bonus = kind === "true" ? 20 : 0;
    const score = Math.max(0, 420 - hints * 3 - wrong * 6 + bonus); /* 단서는 오답보다 가볍게 — 찍기보다 힌트가 유리하게 */
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || DEFAULT_NAME)}</b> · ${esc(GAME.meta.title)} EP01 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">기록 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = end.letter.join("\n");
    $("endOutro").textContent = end.outro;

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 진실</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">기록은 언제나 검산에서 이깁니다.</span></div>`
    }`;

    const note = $("endingNote");
    note.hidden = kind !== "normal";
    note.innerHTML = `<div class="en-kicker">찜찜한 것</div><p>${esc(end.note)}</p>`;

    const recap = $("recapGrid");
    recap.innerHTML = "";
    sd.recap.forEach((r) => {
      const row = document.createElement("div");
      row.className = "recap-row";
      row.innerHTML = `<div class="t">${esc(r.title)}</div><div class="b">${esc(r.body)}</div>`;
      recap.appendChild(row);
    });

    $("againBtn").textContent = kind === "true" ? "1단계부터 다시" : "1단계 다시 하기";
    $("againBtn").onclick = () => { stopEndingFilm(); startStage(1); };
    $("endTitleBtn").onclick = () => {
      stopEndingFilm();
      Sound.stopAmbient && Sound.stopAmbient();
      showScreen("screen-title");
      syncTitleControls();
      refreshContinue();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      stopEndingFilm();
      closeAllModals();
      startStage(2, { resume: stage2HasProgress() && !stageComplete(2), label: "2단계 · 속봉인" });
    };

    updateEndVoiceBtn();
    Sound.stopAmbient && Sound.stopAmbient();
    showScreen("screen-ending");
    const scroll = document.querySelector(".end-scroll");
    if (scroll) scroll.scrollTop = 0;
    playEndingFilm(kind);
    save();
  }

  function closeAllModals() {
    document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open"));
  }

  function copyPassword() {
    const text = GAME.meta.password;
    const done = () => toast("암호를 복사했습니다 · " + text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("암호: " + text); }
      ta.remove();
    }
  }

  /* ───────────────────────── 암호 ───────────────────────── */
  function stage2HasProgress() {
    const p = prog(2);
    return Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
  }
  function openStage2() {
    if (state.unlocked) {
      startStage(2, { resume: stage2HasProgress() && !stageComplete(2), label: "2단계 · 속봉인" });
    } else {
      openPassword();
    }
  }
  function openPassword() {
    $("passwordInput").value = "";
    $("passwordMsg").textContent = "";
    $("passwordMsg").classList.remove("ok");
    openModal("passwordModal");
  }
  function submitPassword() {
    if ($("passwordMsg").classList.contains("ok")) return; /* 620ms 대기 중 중복 제출·2단계 중복 시작을 막는다 */
    const raw = ($("passwordInput").value || "").trim().toUpperCase().replace(/\s+/g, "");
    const ok = /^DOOR1[-–]?12$/.test(raw);
    const msg = $("passwordMsg");
    if (!ok) {
      msg.textContent = "그 문은 아직 안 열렸어.";
      msg.classList.remove("ok");
      Sound.sfx.wrong();
      const card = $("passwordModal").querySelector(".modal-card");
      card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      return;
    }
    msg.textContent = "문이 열린다.";
    msg.classList.add("ok");
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      closeModal("passwordModal");
      Sound.playBgm();
      const has = Object.keys(prog(2).solved).length > 0 || prog(2).room > 0;
      startStage(2, { resume: has, label: "2단계 · 암호로 입장" });
    }, 620);
  }

  /* ───────────────────────── 이벤트 연결 ───────────────────────── */
  function bind() {
    $("tgBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      Sound.setBgm(state.bgm);
      syncTitleControls(); save(); Sound.sfx.click();
    });
    $("tgSfx").addEventListener("click", () => {
      const next = !state.sfx;
      if (!next) Sound.sfx.click(); /* 끄기 직전에 한 번 들려준다 */
      state.sfx = next;
      Sound.setSfx(state.sfx);
      if (next) Sound.sfx.click();
      syncTitleControls(); save();
    });
    if ($("tgVoice")) $("tgVoice").addEventListener("click", () => {
      const next = state.voice === false;
      state.voice = next;
      Sound.setVoice(next);
      if (next) playVoiceKey("intro") && setTimeout(() => Sound.stopVoice && Sound.stopVoice(), 900);
      syncTitleControls(); save(); Sound.sfx.click();
    });
    const beginNewStage1 = () => {
      warmAssets();
      const name = ($("playerName").value || "").trim();
      state.name = name || DEFAULT_NAME;
      Sound.stopVoice && Sound.stopVoice();
      if (Sound.restoreBgm) Sound.restoreBgm();
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      if (tr.active) return;
      /* 1단계 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      const p1 = prog(1);
      const hasStage1 = Object.keys(p1.solved).length > 0 || p1.room > 0 || Object.keys(p1.found).length > 0;
      if (hasStage1 && !stageComplete(1)) {
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열자마자 Enter가 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        return;
      }
      beginNewStage1();
    });
    if ($("restartContinueBtn")) $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    if ($("restartNewBtn")) $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginNewStage1(); });
    $("continueBtn").addEventListener("click", continueGame);
    $("stage2Btn").addEventListener("click", openStage2);
    $("playerName").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); $("startBtn").click(); }
    });

    document.querySelectorAll("[data-bright]").forEach((b) => {
      b.addEventListener("click", () => {
        state.bright = parseFloat(b.dataset.bright);
        applyBright(); syncTitleControls(); save(); Sound.sfx.click();
      });
    });

    $("menuBtn").addEventListener("click", () => { if (document.body.classList.contains("dialogue-open")) return; syncTitleControls(); openModal("settingsModal"); });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm; Sound.setBgm(state.bgm); syncTitleControls(); save();
    });
    $("setSfx").addEventListener("click", () => {
      const next = !state.sfx;
      if (!next) Sound.sfx.click();
      state.sfx = next;
      Sound.setSfx(state.sfx);
      if (next) Sound.sfx.click();
      syncTitleControls(); save();
    });
    if ($("setVoice")) $("setVoice").addEventListener("click", () => {
      const next = state.voice === false;
      state.voice = next;
      Sound.setVoice(next);
      syncTitleControls(); save();
      Sound.sfx.click();
      toast(next ? "보이스 켜짐 · 음량은 아래 슬라이더를 따릅니다" : "보이스 꺼짐", "");
    });
    if ($("endVoiceBtn")) $("endVoiceBtn").addEventListener("click", () => {
      const kind = state.lastEnding === "true" ? "true" : "normal";
      const url = endingVoiceUrl(kind);
      if (Sound.voicePlaying && Sound.voiceUrl === url) {
        Sound.stopVoice();
        if (Sound.restoreBgm) Sound.restoreBgm();
        updateEndVoiceBtn();
        return;
      }
      if (Number(state.vol) <= 0.001) { toast("음량이 0이에요 · 설정(⚙)에서 음량을 올려 주세요", "warn"); return; }
      const wasOff = state.voice === false;
      if (wasOff) {
        /* 엔딩 화면에는 설정 버튼이 없으니, 버튼을 누르면 보이스를 켜고 바로 읽어 준다 */
        state.voice = true;
        Sound.setVoice(true);
        syncTitleControls();
        save();
      }
      clearTimeout(endVoiceTimer.id);
      if (startEndingVoice(kind)) toast(wasOff ? "보이스를 켜고 목소리로 읽습니다" : "목소리로 읽습니다", "");
      updateEndVoiceBtn();
    });
    if ($("soundTest")) $("soundTest").addEventListener("click", () => {
      Sound.unlockAudio();
      if (!state.sfx) { toast("효과음이 꺼져 있어요 · 효과음을 먼저 켜세요", "warn"); return; }
      Sound.sfx.chime();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100; Sound.setVolume(state.vol); save();
    });
    $("showCodeBtn").addEventListener("click", () => { copyPassword(); });
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      save();
      Sound.stopVoice && Sound.stopVoice();
      Sound.stopAmbient && Sound.stopAmbient();
      showScreen("screen-title");
      syncTitleControls();
      refreshContinue();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 500);
    });
    $("resetBtn").addEventListener("click", () => {
      if (!resetArmed) {
        resetArmed = true;
        const wait = 9;
        let left = wait;
        Sound.sfx.wrong();
        clearTimeout(resetTimer);
        clearInterval(resetTick);
        const paint = () => { $("resetBtn").textContent = `정말 지울까요? ${left}초 안에 한 번 더 누르면 초기화`; };
        paint();
        resetTick = setInterval(() => {
          left -= 1;
          if (left <= 0) { clearInterval(resetTick); resetArmed = false; $("resetBtn").textContent = "진행 기록 지우기"; return; }
          paint();
        }, 1000);
        resetTimer = setTimeout(() => { clearInterval(resetTick); }, wait * 1000);
        return;
      }
      clearInterval(resetTick);
      saveDisabled = true;
      clearSave();
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    $("hintBtn").addEventListener("click", () => { if (document.body.classList.contains("dialogue-open")) return; openHints(); });
    $("hintNext").addEventListener("click", revealHint);
    $("navPrev").addEventListener("click", () => goRoom(-1));
    $("navNext").addEventListener("click", () => goRoom(1));
    $("puzzleFab").addEventListener("click", () => {
      if (tr.active || doorFxActive) return;
      if (!$("dialogue").classList.contains("hidden")) { advanceDialogue(); return; }
      openPuzzle(currentRoom());
    });

    /* 겹친 핫스팟 — 누른 자리에서 가장 가까운 것 하나만 연다 (좌표는 그대로).
       터치 화면에서는 이름표(라벨)도 눌린다 — 이름표를 눌렀는데 옆 물건이 열리던 문제를 막고,
       이름표의 물건을 연다. (이름표가 다른 핫스팟 원 위에 걸친 자리만 그 원을 따른다) */
    $("hotspots").addEventListener("click", (e) => {
      if (!e.detail) return; /* 키보드 활성화(detail 0)는 그대로 둔다 */
      const btn = e.target && e.target.closest ? e.target.closest(".hotspot") : null;
      if (!btn) return;
      const near = hotspotNearest($("hotspots"), e.clientX, e.clientY);
      const onTag = !!(e.target.closest && e.target.closest(".tag"));
      let pick = near;
      if (onTag) {
        /* 라벨을 눌렀어도, 그 자리가 다른 핫스팟의 원 안이면 그 원이 우선이다
           (원의 한가운데를 라벨이 가로채면 물건을 못 누른다). 그 밖의 자리는 라벨의 물건 */
        pick = btn;
        if (near && near !== btn) {
          const r = near.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) pick = near;
        }
      }
      if (!pick || pick === btn) return;
      e.preventDefault(); e.stopPropagation();
      const room = currentRoom();
      const h = room && room.hotspots.find((x) => x.id === pick.dataset.id);
      if (h) onHotspot(room, h, pick);
    }, true);

    /* 피드백은 어떤 상태 변경이든 즉시 지운다 — 틀린 문구가 남지 않게 */
    const pbody = $("puzzleBody");
    const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
    /* 피드백은 지우되, 누르는 순간(pointerdown)에는 지우지 않는다.
       .fb 가 사라지면 카드 높이가 줄어 가운데 정렬이 다시 잡히고, 그 순간 버튼이
       손가락 밑에서 움직여 pointerup 이 다른 곳에 닿는다 → 클릭이 통째로 씹혔다.
       같은 피드백 노드가 남아 있을 때만 조금 뒤에 지운다(새 피드백은 건드리지 않는다). */
    const scheduleFeedbackClear = () => {
      const fb = pbody.querySelector(".fb");
      if (!fb) return;
      setTimeout(() => { if (fb.parentNode === pbody) fb.remove(); }, 320);
    };
    pbody.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
      scheduleFeedbackClear();
    }, true);
    pbody.addEventListener("input", clearPuzzleFeedback, true);
    /* 3연속 오답 대기 — 대기 중의 누름은 자물쇠 안에서 막고 남은 초를 보여 준다 */
    pbody.addEventListener("click", (e) => {
      if (Date.now() >= coolUntil) return;
      e.preventDefault();
      e.stopPropagation();
      const n = $("coolNote");
      if (n) { n.classList.remove("pulse"); void n.offsetWidth; n.classList.add("pulse"); }
    }, true);
    /* 대기 중 입력칸 Enter/Space가 제출 함수를 바로 불러 잠금을 우회하지 못하게 캡처 단계에서 막는다 */
    pbody.addEventListener("keydown", (e) => {
      if (Date.now() >= coolUntil) return;
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      const n = $("coolNote");
      if (n) { n.classList.remove("pulse"); void n.offsetWidth; n.classList.add("pulse"); }
    }, true);

    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); advanceDialogue(); }
    });
    $("guideFab").addEventListener("click", openDialogueLog);
    if ($("dlgSkipBtn")) $("dlgSkipBtn").addEventListener("click", (e) => { e.stopPropagation(); skipDialogue(); });
    if ($("dlgLogBtn")) $("dlgLogBtn").addEventListener("click", (e) => { e.stopPropagation(); openDialogueLog(); });

    $("copyCode").addEventListener("click", copyPassword);
    $("passwordSubmit").addEventListener("click", submitPassword);
    $("passwordInput").addEventListener("input", () => {
      $("passwordMsg").textContent = "";
      $("passwordMsg").classList.remove("ok");
    });
    $("passwordInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); submitPassword(); }
    });

    document.querySelectorAll(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        /* 퍼즐 시트는 바탕(어두운 배경)을 잘못 누르더라도 닫지 않는다 — 적은 값·고른 카드·카드 지수가
           통째로 사라지지 않게. 닫기는 X 버튼·Esc로만 */
        if (e.target === m) { if (m.id !== "puzzleModal") closeModal(m); return; }
        const c = e.target.closest("[data-close]");
        if (c) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점을 모달 안에서만 돌게 한다 — 가려진 핫스팟·HUD 버튼으로
         빠져나가 Enter로 눌리던 문제를 막는다. 모달 밖에 초점이 있으면 안쪽 첫 칸으로 들인다 */
      if (e.key === "Tab") {
        const open = document.querySelector(".modal.open");
        if (open) {
          const list = modalFocusables(open);
          if (list.length) {
            const first = list[0], last = list[list.length - 1];
            const cur = document.activeElement;
            if (!open.contains(cur)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
            if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
            else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
          }
        }
        return;
      }
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 엔딩 컷신 재생 중 Esc = 건너뛰기 */
        if ($("screen-ending").classList.contains("active") && endFilm.finish) { Sound.sfx.click(); endFilm.finish(); return; }
        if (!$("dialogue").classList.contains("hidden")) {
          /* Esc = 대사 건너뛰기. 뒤에 이어질 동작(자물쇠 열기·문 열기·해설)이 있으면
             클릭으로 끝까지 넘긴 것과 같게 그 동작을 이어 준다 — 해설·엔딩이 빠지지 않게 */
          if (dialogueState.onDone) {
            clearInterval(dialogueState.timer);
            dialogueState.typing = false;
            dialogueState.queue = [];
            finishDialogue();
          } else hideDialogue();
        }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        if (e.key === "ArrowRight") goRoom(1);
        if (e.key === "ArrowLeft") goRoom(-1);
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        /* 대사창이 열려 있으면, 핫스팟에 초점이 있어도 대사를 넘긴다 */
        if (dlgOpen && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault(); advanceDialogue();
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    const saved = loadSave();
    if (saved) {
      Object.assign(state, saved);
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
      if (state.heldItem === undefined) state.heldItem = null;
      if (state.voice === undefined) state.voice = true;
      if (typeof state.progress[1].sieveDone !== "boolean") state.progress[1].sieveDone = false;
    }
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = isAnonName(state.name) ? "" : state.name;
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    /* 저장된 BGM 꺼짐을 첫 화면부터 적용한다 — 예전에는 사운드 엔진 기본값이 켜짐이라
       시작 버튼을 누를 때 잠깐 소리가 났다. (켜짐은 첫 터치 뒤 kick 이 처리한다) */
    if (!state.bgm) Sound.setBgm(false);
    /* 기록 시간 — 첫 화면(타이틀)에서는 시계를 멈춰 둔다. 게임 화면에 들어갈 때(시작·이어하기)부터 잰다.
       지난 세션 몫은 elapsed 에 쌓여 있다 */
    state.stageStartedAt = 0;
    if (state.bgm) {
      const kick = () => {
        Sound.unlockAudio();
        if (!intro.active) Sound.playBgm();
        document.removeEventListener("pointerdown", kick);
        document.removeEventListener("keydown", kick);
      };
      document.addEventListener("pointerdown", kick, { once: true });
      document.addEventListener("keydown", kick, { once: true });
    }
    syncTitleControls();
    refreshContinue();
    showScreen("screen-title");
    /* 저장이 막힌 환경(시크릿 모드·저장 차단)에서는 처음부터 사실대로 알린다 */
    try { localStorage.setItem(SAVE_KEY + ".probe", "1"); localStorage.removeItem(SAVE_KEY + ".probe"); }
    catch (e) { saveOk = false; }
    saveNote();
    initIntro(savedHasProgress(saved));
    let rzTimer = 0;
    const onResize = () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(relayout, 90);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(relayout, 240));
    /* 탭을 떠날 때 그때까지의 플레이 시간을 정산하고 멈추며, 게임 화면으로 돌아오면 그때부터 새로 잰다 */
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        if (state.stageStartedAt) clockAccrue();
      } else if (!state.stageStartedAt && $("screen-game").classList.contains("active")) {
        state.stageStartedAt = Date.now();
        save();
      }
    });
    /* 백그라운드 탭·화면 잠금 — 나던 소리를 멈추고, 돌아오면 이어서 트는다 */
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") Sound.pauseForBackground && Sound.pauseForBackground();
      else Sound.resumeFromBackground && Sound.resumeFromBackground();
    });
    window.addEventListener("pagehide", () => { if (state.stageStartedAt) clockAccrue(); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

})();
