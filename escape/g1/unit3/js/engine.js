/* ==========================================================================
   engine.js — EP03 진행 엔진 (이름 잃은 룬 조각 · 마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(문장 조각/검산/양팔저울/마지막)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep03.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, items: {}, endingSeen: false };
  }
  const state = {
    name: "",
    stage: 1,
    bgm: true,
    sfx: true,
    vol: 0.42,
    bright: 0.92,
    unlocked: false,
    normalSeen: false,
    trueSeen: false,
    progress: { 1: blankProgress(), 2: blankProgress() },
    traps: [],
    heldItem: null,
    stageStartedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let saveDisabled = false; /* 진행 기록 지우기 직후 — 다시 쓰지 않는다 */
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], replay: false };
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  /* '한 번 더 누르면 지워짐' 예약 상태를 풀어 둔다 (설정 창을 닫을 때) */
  function disarmReset() {
    clearInterval(resetTick);
    clearTimeout(resetTimer);
    resetTick = null;
    resetTimer = null;
    resetArmed = false;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  let lockPending = 0;
  let lockTicker = 0;
  const tr = { timers: [], running: false };

  /* 마지막 조작이 키보드였는지 — 키보드로 풀 때만 다음 조작 칸으로 초점을 넘긴다.
     (마우스·터치로 풀 때는 입력칸이 저절로 잡히거나 모바일 키보드가 올라오지 않게) */
  let kbMode = false;
  document.addEventListener("keydown", (e) => {
    const k = String(e.key || "");
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  /* 손가락만 있는 기기인지 — 이런 기기에서 글자 입력칸에 초점이 저절로 잡히면 가상 키보드가
     올라와 문제 지문·피드백을 가린다. 초점을 옮기는 규칙에서 kbMode와 함께 본다. */
  const touchPrimary = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  const isTextEntry = (el) => !!el && el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|hidden)$/i.test(el.type || "text");

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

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
    if (saveDisabled) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveOk = true; } catch (e) { if (saveOk) { saveOk = false; saveNote(); } }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && typeof d === "object" && !Array.isArray(d) ? d : null;
    } catch (e) { return null; }
  }
  /* 예전·부분 저장·손상된 값도 기본 꼴로 맞춘다 — hints/wrongStreak 따위가 빠져도 크래시하지 않게 */
  function normalizeProgress(p) {
    const b = blankProgress();
    if (!p || typeof p !== "object") return b;
    const out = Object.assign(b, p);
    ["solved", "found", "visited", "hints", "wrong", "wrongStreak", "items"].forEach((k) => {
      out[k] = p[k] && typeof p[k] === "object" && !Array.isArray(p[k]) ? p[k] : {};
    });
    out.endingSeen = !!p.endingSeen;
    return out;
  }
  function hydrateState(saved) {
    if (!saved || typeof saved !== "object") return;
    Object.assign(state, saved);
    state.name = typeof state.name === "string" ? state.name : "";
    state.stage = state.stage === 2 ? 2 : 1;
    const vol = Number(state.vol);
    state.vol = isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.42;
    const br = Number(state.bright);
    state.bright = isFinite(br) ? br : 0.92;
    state.bgm = state.bgm !== false;
    state.sfx = state.sfx !== false;
    state.traps = Array.isArray(state.traps) ? state.traps.filter((t) => t && typeof t === "object") : [];
    const el = Number(state.elapsed);
    state.elapsed = isFinite(el) && el > 0 ? el : 0;
    state.unlocked = !!state.unlocked;
    state.normalSeen = !!state.normalSeen;
    state.trueSeen = !!state.trueSeen;
    state.progress = state.progress && typeof state.progress === "object" ? state.progress : {};
    state.progress[1] = normalizeProgress(state.progress[1]);
    state.progress[2] = normalizeProgress(state.progress[2]);
    [1, 2].forEach((n) => {
      const p = state.progress[n];
      const len = GAME.stages[n].rooms.length;
      const idx = Number(p.room);
      p.room = Number.isInteger(idx) && idx >= 0 && idx < len ? idx : 0;
    });
    if (state.heldItem && !state.progress[state.stage].items[state.heldItem]) state.heldItem = null;
    /* 저장된 시작 시각은 지난 구간의 시각이다 — 다시 열었으니 지금부터 새로 잰다. */
    state.stageStartedAt = 0;
  }
  function clearSave() {
    saveDisabled = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ─── 기록 시간 ───
     stageStartedAt = 지금 화면을 보고 있는 구간의 시작, elapsed = 지난 구간들의 합.
     탭을 떠나 있던 시간(다른 화면에 있던 시간, 앱을 닫아 둔 시간)은 빼고 실제로
     플레이한 구간만 더한다. */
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
  function clockOnGame(running) {
    if (running) {
      if (!state.stageStartedAt) state.stageStartedAt = Date.now();
    } else if (state.stageStartedAt) {
      clockAccrue();
    }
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
    /* 모바일에서 알림이 화면을 덮지 않게 최근 3개만 남긴다 */
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  let modalReturnFocus = null;
  function focusModalEl(el) {
    if (!el) return;
    setTimeout(() => {
      if (!el.isConnected || el.disabled) return;
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    }, 90);
  }
  function openModal(id, focusSel) {
    const m = $(id);
    if (!m) return;
    /* 시트를 열 때 남아 있던 알림은 지운다 — 모바일에서 시트 머리를 덮는다 */
    const tbox = $("toasts");
    if (tbox) tbox.innerHTML = "";
    /* 시트를 닫았을 때 초점을 돌려줄 곳 — 시트 밖에서 마지막으로 누른 요소 하나만 기억한다 */
    const cur = document.activeElement;
    if (cur && cur !== document.body && !(cur.closest && cur.closest(".modal"))) modalReturnFocus = cur;
    /* 같은 DOM을 다시 쓰는 모달 — 이전에 열었을 때 내려 둔 스크롤이 남으면
       다음 퍼즐·단서가 제목과 지문을 지나친 채로 열린다. 열 때마다 맨 위부터 보여 준다 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    m.classList.add("open");
    Sound.sfx.open();
    /* 첫 초점: 누를 수 있는 입력·버튼만 고른다(비활성 칸에 focus()를 걸면 초점이 시트 밖에 그대로 남는다).
       focusSel === false 면 부르는 쪽이 직접 초점을 잡는다. */
    let focusable;
    if (focusSel === false) focusable = null;
    else if (typeof focusSel === "string") focusable = m.querySelector(focusSel);
    else if (focusSel && focusSel.focus) focusable = focusSel;
    else focusable = m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문을 가리지 않게. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    const explicitFocus = typeof focusSel === "string" || (focusSel && focusSel.focus);
    if (!explicitFocus && touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat([...m.querySelectorAll("button:not(.close-x):not([disabled])")])
        .find((b) => b && !b.hidden && b.getClientRects().length > 0);
      if (alt) focusable = alt;
    }
    focusModalEl(focusable);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    if (el.id === "puzzleModal") cancelBriefLock();
    /* 설정을 닫으면 '한 번 더 누르면 지워짐' 예약 상태도 풀어 둔다 — 다시 열었을 때 예약 상태로 남지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    if (el.id === "explainModal") afterExplanationClosed();
    /* 시트를 닫으면 그 시트를 연 요소로 초점을 돌려준다 — 키보드로 놀 때 길을 잃지 않게.
       닫는 순간 이어지는 화면 전환(시작·타이틀로·엔딩)이 끝난 뒤에 확인한다 */
    if (!document.querySelector(".modal.open") && modalReturnFocus) {
      const back = modalReturnFocus;
      modalReturnFocus = null;
      setTimeout(() => {
        if (document.querySelector(".modal.open")) return;
        const sc = back.closest && back.closest(".screen");
        if (sc && !sc.classList.contains("active")) return;
        if (back.isConnected && !back.disabled && back.offsetParent !== null && getComputedStyle(back).visibility !== "hidden") {
          try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
        }
      }, 0);
    }
  }
  function anyModalOpen() { return !!document.querySelector(".modal.open"); }
  function stageData(n = state.stage) { return GAME.stages[n]; }
  function prog(n = state.stage) {
    if (!state.progress[n]) state.progress[n] = blankProgress();
    return state.progress[n];
  }
  function solvedCount(n = state.stage) {
    return stageData(n).rooms.filter((r) => prog(n).solved[r.id]).length;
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

  /* ───────────────────────── 소리·화면 ───────────────────────── */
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

  const intro = { active: false, timer: null, beatTimer: null, idx: 0, sound: false };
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
    $("introSkip").addEventListener("click", () => endIntro(true));
    $("introSound").addEventListener("click", toggleIntroSound);
    $("introReplay").addEventListener("click", showIntro);
    if (skipNow) {
      /* 첫 화면부터 타이틀을 바로 쓸 수 있게 — '인트로' 버튼으로 언제든 다시 본다 */
      intro.active = false;
      const el = $("introLayer");
      if (el) el.classList.add("off");
      return;
    }
    showIntro();
  }
  function showIntro() {
    const el = $("introLayer");
    if (!el) return;
    intro.active = true;
    intro.idx = 0;
    intro.sound = false;
    el.classList.remove("off");
    $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    $("introProgress").style.width = "0%";
    Sound.stopBgm();
    renderBeat();
    clearInterval(intro.timer);
    const total = GAME.intro.beats.length;
    let t = 0;
    intro.timer = setInterval(() => {
      t += 100;
      $("introProgress").style.width = Math.min(100, (t / (total * 2500)) * 100) + "%";
      if (t >= total * 2500) { clearInterval(intro.timer); endIntro(false); }
    }, 100);
    clearTimeout(intro.beatTimer);
    const next = () => {
      if (!intro.active) return;
      intro.idx += 1;
      if (intro.idx >= total) return;
      renderBeat();
      intro.beatTimer = setTimeout(next, 2500);
    };
    intro.beatTimer = setTimeout(next, 2500);
  }
  function renderBeat() {
    const b = GAME.intro.beats[intro.idx];
    if (!b) return;
    const line = $("introLine");
    $("introKicker").textContent = b.kicker;
    line.style.animation = "none";
    void line.offsetWidth;
    line.textContent = b.line;
    line.style.animation = "";
  }
  function toggleIntroSound() {
    intro.sound = !intro.sound;
    state.bgm = intro.sound;
    if (intro.sound) {
      Sound.unlockAudio();
      Sound.setBgm(true);
      Sound.sfx.chime();
      $("introSound").innerHTML = '<span class="ico">🔊</span><span>소리 끄기</span>';
    } else {
      Sound.setBgm(false);
      $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    }
    syncTitleControls();
    save();
  }
  function endIntro(fromClick) {
    if (!intro.active) return;
    intro.active = false;
    clearInterval(intro.timer);
    clearTimeout(intro.beatTimer);
    $("introLayer").classList.add("off");
    if (state.bgm && (fromClick || intro.sound || Sound.unlocked)) Sound.playBgm();
    syncTitleControls();
    refreshContinue();
    if (fromClick) Sound.sfx.water();
  }

  /* ───────────────────────── 방 전환 ───────────────────────── */
  function playTransition(target, label, onSwap, onDone) {
    const o = $("trOverlay");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!o || reduce) {
      tr.running = false;
      if (onSwap) onSwap();
      if (onDone) onDone();
      return;
    }
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    tr.running = true;
    o.classList.remove("running", "on", "true");
    if (target && target.trueStage) o.classList.add("true");
    o.classList.add("on");
    $("trKicker").textContent = target.kicker || "";
    $("trTitle").textContent = target.name || "";
    $("trSub").textContent = target.topic || "";
    $("trSteps").textContent = label || "";
    buildTransitionDrops();
    Sound.sfx.water();
    /* 구역을 넘는 2.1초 동안 BGM을 살짝 내려 물소리·문·발소리가 묻히지 않게 한다 */
    Sound.duck && Sound.duck(1700, 0.6);
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    tr.timers.push(setTimeout(() => Sound.sfx.doorCreak(), 780));
    tr.timers.push(setTimeout(() => { if (onSwap) onSwap(); }, 560));
    void o.offsetWidth;
    o.classList.add("running");
    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on", "true");
      tr.running = false;
      if (onDone) onDone();
    }, 2100));
  }
  function buildTransitionDrops() {
    const box = $("trPapers");
    if (!box) return;
    box.innerHTML = "";
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("span");
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDelay = (Math.random() * 0.7).toFixed(2) + "s";
      p.style.animationDuration = (1.1 + Math.random() * 0.8).toFixed(2) + "s";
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

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    document.body.classList.toggle("in-game", id === "screen-game");
    /* 기록 시간은 게임 화면을 보고 있는 동안만 간다 */
    clockOnGame(id === "screen-game");
  }
  function applyBright() {
    document.documentElement.style.setProperty("--bright", state.bright.toFixed(2));
  }
  function applySound() {
    Sound.setBgm(state.bgm);
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
  }
  function syncTitleControls() {
    /* 켜짐/꺼짐은 색·클래스만이 아니라 aria-pressed로도 알린다 — 스크린리더가 상태를 읽을 수 있게 */
    const press = (el, on) => { el.classList.toggle("on", on); el.setAttribute("aria-pressed", on ? "true" : "false"); };
    press($("tgBgm"), state.bgm);
    press($("tgSfx"), state.sfx);
    document.querySelectorAll("[data-bright]").forEach((b) => {
      press(b, Math.abs(parseFloat(b.dataset.bright) - state.bright) < 0.01);
    });
    if ($("setBgm")) {
      press($("setBgm"), state.bgm);
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      press($("setSfx"), state.sfx);
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      $("setVol").value = Math.round(state.vol * 100);
      if ($("setVolVal")) $("setVolVal").textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? `<span class="lock-mini">▸</span> 2단계${state.trueSeen ? " 다시 하기" : ""} · 속봉인`
      : '<span class="lock-mini">▸</span> 2단계 입장 · 암호';
  }

  function hasProgress(n) {
    const p = prog(n);
    return Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
  }
  function refreshContinue() {
    const btn = $("continueBtn");
    const note = $("continueNote");
    const titleEl = $("screen-title");
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      if (hasProgress(n) && !stageComplete(n)) { target = n; break; }
    }
    /* 끝까지 끝낸 단계가 있으면 엔딩 화면(2단계 암호)을 다시 열 수 있게 한다 */
    const eb = $("endingBtn");
    if (!target) {
      const trueDone = hasProgress(2) && stageComplete(2);
      const normalDone = hasProgress(1) && stageComplete(1);
      if (eb) {
        eb.hidden = !(trueDone || normalDone);
        if (!eb.hidden) eb.textContent = `엔딩 다시 보기 · ${trueDone ? "진엔딩" : "일반 엔딩"}`;
      }
      btn.hidden = true;
      note.hidden = true;
      /* 엔딩 다시 보기가 함께 서는 3버튼 타이틀도 이어하기와 같은 자리 규칙(has-continue)을 쓴다 */
      if (titleEl) titleEl.classList.toggle("has-continue", !!(eb && !eb.hidden));
      syncTitleControls();
      return;
    }
    if (eb) eb.hidden = true;
    if (titleEl) titleEl.classList.add("has-continue");
    const p = prog(target);
    const sd = stageData(target);
    const room = sd.rooms[Math.min(p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false;
    note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || "견습생"} · 봉인 ${solvedCount(target)}/${sd.rooms.length}`;
    syncTitleControls();
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      state.progress[n] = blankProgress();
      state.stageStartedAt = 0;
      /* 시간도 힌트·오답과 같은 기준으로 누적한다 — 새 여정(1단계 시작/재시작)에서만 초기화 */
      if (n === 1 || opts.newJourney) state.elapsed = 0;
      /* 새 여정 — 1단계를 처음부터 다시 시작하거나('다시 하기'·'1단계' 버튼),
         진엔딩 뒤 2단계만 다시 고를 때는 지난 판의 함정 기록도 비운다.
         (1단계를 끝내고 이어서 2단계로 들어올 때는 이번 여정의 함정을 그대로 둔다) */
      if (n === 1 || opts.newJourney) { state.traps = []; dialogueState.log = []; }
    }
    endingShown = false;
    state.lastEnding = null;
    Sound.unlockAudio();
    applySound();
    applyBright();
    save();
    showScreen("screen-game");
    const idx = opts.resume ? Math.min(prog(n).room || 0, stageData(n).rooms.length - 1) : 0;
    enterRoom(idx, {
      transition: true,
      label: opts.label || `${DIFF_LABEL[n]} · ${stageData(n).start.name}`,
      forceIntro: !opts.resume,
    });
  }
  function continueGame() {
    const saved = loadSave();
    if (saved) hydrateState(saved);
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      if (hasProgress(n) && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    Sound.unlockAudio();
    applyBright();
    applySound();
    showScreen("screen-game");
    const p = prog(target);
    const idx = Math.min(p.room || 0, stageData(target).rooms.length - 1);
    enterRoom(idx, { transition: true, label: "이어서 · " + stageData(target).rooms[idx].name, resume: true });
    toast("이어서 진행합니다");
  }

  /* ───────────────────────── 방 ───────────────────────── */
  function currentRoom() { return stageData().rooms[prog().room]; }
  function roomSolved(room) { return !!prog().solved[room.id]; }

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 장치가 열리지 않는다 */
  function gateState(room) {
    const clues = (room.gate && room.gate.clues) || [];
    const missing = clues.filter((id) => !prog().found[id]);
    return { total: clues.length, missing, ready: missing.length === 0 };
  }
  function updateFab(room) {
    const fab = $("puzzleFab");
    if (!fab || !room) return;
    if (roomSolved(room)) {
      fab.classList.add("solved");
      fab.classList.remove("locked");
      $("puzzleFabText").textContent = "해설 다시 보기";
      fab.setAttribute("aria-label", room.name + " 해설 다시 보기");
    } else {
      fab.classList.remove("solved");
      const g = gateState(room);
      fab.classList.toggle("locked", !g.ready);
      if (g.ready) {
        $("puzzleFabText").textContent = "장치 열기";
        fab.setAttribute("aria-label", "장치 열기");
      } else {
        $("puzzleFabText").textContent = `조사 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `현장 단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 장치를 열려면 남은 곳을 살펴보세요`);
      }
    }
    fab.hidden = false;
  }
  function setBg(url) {
    const cur = $("bg" + bgFront);
    const next = $("bg" + (bgFront === "A" ? "B" : "A"));
    next.style.backgroundImage = `url("${url}")`;
    const amb = $("bgAmbient");
    if (amb) amb.style.backgroundImage = `url("${url}")`;
    relayout();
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
          setBg(room.bg);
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
    setBg(room.bg);
    renderHotspots(room);
    updateHud(room);
    updateNav();
    save();
    if (opts.forceIntro || !prog().visited[room.id]) {
      prog().visited[room.id] = true;
      save();
      say(room.enter);
    } else {
      cancelDialogue();
    }
  }

  function renderHotspots(room) {
    const box = $("hotspots");
    box.innerHTML = "";
    uiMetrics();
    layoutScene();
    const ir = sceneImageRect();
    const need = nudgeRoomId === room.id ? missingClues(room) : [];
    room.hotspots.forEach((h) => {
      if (h.ifSolved && !roomSolved(room)) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const locked = !!(h.need && !hasItem(h.need));
      /* 이미 써서 살펴본 곳은 다시 쓸 곳으로 맥박 치지 않는다 */
      const usable = !!(h.need && state.heldItem === h.need && hasItem(h.need) && !prog().found[h.id]);
      btn.className = "hotspot" + (prog().found[h.id] ? " done" : "") + (need.includes(h.id) ? " need" : "")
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
  /* 탭 지점에서 가장 가까운 핫스팟 — 겹쳐 있어도 엉뚱한 물건이 열리지 않게 */
  function hotspotNearest(box, x, y) {
    let best = null, bd = Infinity;
    Array.prototype.forEach.call(box.querySelectorAll(".hotspot"), (btn) => {
      const r = btn.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bd) { bd = d; best = btn; }
    });
    return best;
  }
  function relayout() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; layoutHotspots(); });
  }

  /* ───────────── 핫스팟 안전 배치 ─────────────
     방 배경 위 좌표(%)를 기본으로 두되, 대사창·HUD·소지품·장치 버튼·구역 화살표가
     덮는 영역만큼만 최소로 밀어낸다. 그래서 어느 화면 크기에서도
     버튼과 라벨이 반신 스탠딩이나 UI에 가려지지 않는다. */
  function uiMetrics() {
    const root = document.documentElement;
    const hud = document.querySelector(".hud");
    if (hud) root.style.setProperty("--hud-h", Math.round(hud.offsetHeight) + "px");
    const dlg = $("dialogue");
    if (dlg) {
      const min = window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
    }
  }
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  /* ───────────── 장면 프레임 ─────────────
     배경 그림은 .bg-frame 안에서 background-size: cover 로 그려진다.
     세로로 긴 화면(모바일 390×844 등)에서는 잘라내지 않은 한 장면을 HUD와 대사창 사이에
     가운데로 넣고, 그 사각형 밖은 흐린 배경으로 채운다. 핫스팟 좌표는 언제나
     배경 그림이 실제로 그려진 사각형(sceneImageRect)을 기준으로 계산하므로,
     화면 비율이 무엇이든 버튼이 제 물건 위에 놓인다. */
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
      const need = Math.min(1, (span.hi - span.lo + 14) / 100); /* 핫스팟 + 여백이 다 보이는 가로 비율 */
      const fitH = fw / (16 / 9);                                /* 하나도 안 잘리는 높이 */
      let h = Math.min(avail, fitH / need);                      /* 조금 잘라서 물건을 크게 */
      h = Math.max(h, Math.min(avail, fitH));
      h = Math.round(h);
      /* 세로로 긴 화면에서는 장면을 HUD와 대사창 사이에 가운데로 둔다 */
      const yMid = Math.round(top + Math.max(0, avail - h) / 2);
      rect = { x: side, y: yMid, w: fw, h };
    }
    sceneRect = rect;
    frame.style.left = rect.x + "px";
    frame.style.top = rect.y + "px";
    frame.style.width = rect.w + "px";
    frame.style.height = rect.h + "px";
    if (fit) {
      stage.style.setProperty("--scene-top", rect.y + "px");
      stage.style.setProperty("--scene-bottom", (rect.y + rect.h) + "px");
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
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  function layoutHotspots() {
    const box = $("hotspots");
    if (!box || !box.children.length) { uiMetrics(); layoutScene(); return; }
    uiMetrics();
    layoutScene();
    const ir = sceneImageRect();
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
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
    if (dlg) {
      const r = dlg.getBoundingClientRect();
      const bt = parseFloat(getComputedStyle(dlg).bottom) || 0;
      const band = { x: r.left - base.left, y: H - bt - dlgH, w: r.width, h: dlgH + bt + 6 };
      if (H - bt - dlgH > 0) {
        obsT.push(band);
        obs.push({ x: band.x - 8, y: band.y - 8, w: band.w + 16, h: band.h + 8 });
      }
    }
    addObs(document.querySelector(".hud"), 4);
    addObs($("inventory"), 6);
    addObs($("puzzleFab"), 8);
    addObs($("navPrev"), 4);
    addObs($("navNext"), 4);
    addObs($("guideFab"), 4);

    const placed = [];

    Array.prototype.forEach.call(box.children, (btn) => {
      const h = btn.offsetHeight || 44, w = btn.offsetWidth || 44;
      const tag = btn.querySelector(".tag");
      /* 라벨 상자는 offsetWidth(정수 반올림)가 아니라 실제 rect 폭·높이로 잰다 —
         0.5px 차이가 1px 슬리버(라벨↔장치 버튼·화살표)로 남던 것. */
      const tagRect = tag ? tag.getBoundingClientRect() : null;
      const tagW = tagRect ? tagRect.width : 0;
      const tagH = tagRect ? tagRect.height : 24;
      const px = parseFloat(btn.dataset.px) || 50;
      const py = parseFloat(btn.dataset.py) || 50;
      const limX = (cx) => Math.min(Math.max(cx, w / 2 + 8), W - w / 2 - 8);
      const limY = (cy) => Math.min(Math.max(cy, h / 2 + 8), H - h / 2 - 8);
      let cx = limX(ir ? ir.x + px / 100 * ir.w : px / 100 * W);
      let cy = limY(ir ? ir.y + py / 100 * ir.h : py / 100 * H);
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
      /* 지금 위치가 막혔으면, 닿아 있는 장애물마다 상/하/좌/우 후보를 만들고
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
      placed.push({ btn, nx, ny, w, h, tagW, tagH });
    });

    /* 버튼을 놓은 자리가 UI(장치 버튼·소지품·화살표)를 얼마나 덮는지 — 겹침을 밀어낼 방향을 고를 때 쓴다 */
    const uiAreaAt = (tx, ty, w, h) => {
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
    /* 버튼끼리 겹칠 때 — 낮은 가로 화면에서는 두 물건의 자리가 같은 높이로 밀려
       한 버튼이 다른 버튼 아래에 깔린다. 뒤에 놓인 버튼을 좌우로만 밀어 살린다. */
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i], b = placed[j];
        const ra = { x: a.nx - a.w / 2, y: a.ny - a.h / 2, w: a.w, h: a.h };
        const rb = { x: b.nx - b.w / 2, y: b.ny - b.h / 2, w: b.w, h: b.h };
        if (!rectsOverlap(ra, rb)) continue;
        /* 두 버튼을 좌우로 완전히 떼어 놓는 자리 — 중심 거리가 (반지름 합 + 6) 이상이어야 한다.
           예전에는 가로 겹침(ox)만큼만 밀어서, 세로로 1px 걸친 두 버튼이 옆으로는 오히려 더 겹쳤고
           (360×640 분류대 '빈 이름표 걸이'·'이름 잃은 조각'), 오른쪽만 먼저 보다 '12년 전 정리 일지'가
           '대화 다시 보기' 버튼 밑으로 들어가 눌리지 않았다. */
        const sep = (a.w + b.w) / 2 + 6;
        const clampX = (x) => Math.round(Math.min(Math.max(x, b.w / 2 + 8), W - b.w / 2 - 8));
        const sides = [a.nx - sep, a.nx + sep].filter((x) => x >= b.w / 2 + 8 && x <= W - b.w / 2 - 8);
        let nx;
        if (sides.length) {
          /* UI 장애물을 덜 덮는 쪽 → 원래 있던 자리에 가까운 쪽 순으로 고른다 */
          sides.sort((x1, x2) =>
            (uiAreaAt(x1, b.ny, b.w, b.h) - uiAreaAt(x2, b.ny, b.w, b.h))
            || (Math.abs(x1 - b.nx) - Math.abs(x2 - b.nx)));
          nx = clampX(sides[0]);
        } else {
          nx = clampX(b.nx + (b.nx >= a.nx ? sep : -sep));
        }
        b.nx = nx;
        b.btn.style.left = nx + "px";
      }
    }

    /* 라벨 위치 — 아래·위·오른쪽·왼쪽 중 UI·다른 핫스팟 버튼·앞서 놓은 라벨에 가리지 않는 자리.
       버튼을 모두 놓은 뒤에 계산해야 라벨이 이웃 버튼을 덮지 않는다. */
    /* 라벨 배치·측정 동안은 장면 공개(reveal)·호버 연출의 ±2px 이동과 transform 전환을 끈다 —
       그 연출이 켜진 순간의 rect 를 실제 자리로 재면 2px 밀려 슬리버가 남는다. */
    box.classList.add("laying-out");
    const tagObs = obsT.slice();
    placed.forEach((p) => tagObs.push({ x: p.nx - p.w / 2 - 5, y: p.ny - p.h / 2 - 5, w: p.w + 10, h: p.h + 10 }));
    placed.forEach((p, pi) => {
      const { btn, nx, ny, w, h, tagW, tagH } = p;
      const tagEl = btn.querySelector(".tag");
      if (tagEl) { tagEl.style.removeProperty("--tdx"); tagEl.style.removeProperty("--tdy"); } /* 지난 배치의 밀어내기 초기화 */
      if (!(tagW && tagH)) {
        btn.classList.remove("tag-up", "tag-right", "tag-left");
        p.side = ""; p.rect = null;
        return;
      }
      const marks = ["tag-up", "tag-right", "tag-left"];
      const inView = (r) => r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2;
      const ownIdx = obsT.length + pi;
      const area = (r) => {
        let sum = 0;
        for (let i = 0; i < tagObs.length; i++) {
          if (i === ownIdx) continue;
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
      p.side = pick ? pick.cls : "";
      p.rect = pick ? pick.r : null;
      p.candRects = cands.filter((c) => c.a < Infinity).map((c) => ({ cls: c.cls, r: c.r }));
    });

    /* 2차 보정 — 웹폰트 폭·줄 높이 소수점 때문에 라벨이 몇 px 겹치는 곳이 남으면,
       실제 DOM 자리를 기준으로 가로·세로·대각으로 밀어(또는 다른 쪽 라벨 자리로 바꿔) 겹침 0인 자리를 찾는다. */
    const clearObstacles = obsT.concat(placed.map((p) => ({ x: p.nx - p.w / 2 - 5, y: p.ny - p.h / 2 - 5, w: p.w + 10, h: p.h + 10 })));
    /* 라벨의 실제 자리(표시 상태)로 겹침을 잰다 — 계산식(p.rect)보다 DOM rect 가 정확하다.
       (글자 줄 높이의 소수점 때문에 계산식이 1px 어긋나면 '겹침 0'으로 판단한 자리에 1px 슬리버가 남았다) */
    const tagBase = base; /* .hotspots 좌표계 */
    /* 라벨 transform 은 .2s 전환된다 — 방금 바꾼 라벨 자리의 DOM rect 를 읽을 때 전환이 걸려 있으면
       이전 자리(중간값)를 재게 된다. 읽는 동안만 전환을 끄고, 다 읽은 뒤 되돌린다. */
    placed.forEach((p) => { const el = p.btn.querySelector(".tag"); if (el) el.style.transition = "none"; });
    const shown = placed.map((p) => {
      if (!p.rect) return null;
      const el = p.btn.querySelector(".tag");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left - tagBase.left, y: r.top - tagBase.top, w: r.width, h: r.height };
    });
    placed.forEach((p) => { const el = p.btn.querySelector(".tag"); if (el) el.style.transition = ""; });
    const hit = (r, skip) => {
      let sum = 0;
      const add = (o) => {
        const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
        const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
        if (ox > 0 && oy > 0) sum += ox * oy;
      };
      for (let i = 0; i < clearObstacles.length; i++) add(clearObstacles[i]);
      for (let i = 0; i < shown.length; i++) if (i !== skip && shown[i]) add(shown[i]);
      return sum;
    };
    const marks = ["tag-up", "tag-right", "tag-left"];
    /* 라벨 밀어내기 오프셋 — 가로·세로·대각(±96px 안, 맨해튼 거리 순) */
    const offs = [0];
    for (let v = 1; v <= 96; v += 1) { offs.push(v); offs.push(-v); }
    const steps = [];
    for (const dx of offs) for (const dy of offs) {
      if (!dx && !dy) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d <= 96) steps.push({ dx, dy, d });
    }
    steps.sort((a, b) => a.d - b.d);
    const searchFrom = (baseR, pi) => {
      const a0 = hit(baseR, pi);
      let best = { a: a0, dx: 0, dy: 0 };
      if (a0 <= 0) return best;
      for (const c of steps) {
        const r = { x: baseR.x + c.dx, y: baseR.y + c.dy, w: baseR.w, h: baseR.h };
        if (!(r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2)) continue;
        const a = hit(r, pi);
        if (a === 0) return { a: 0, dx: c.dx, dy: c.dy };
        if (a < best.a) best = { a, dx: c.dx, dy: c.dy };
      }
      return best;
    };
    placed.forEach((p, pi) => {
      const r0 = shown[pi];
      if (!r0) return;
      const cur = hit(r0, pi);
      if (cur <= 0) return;
      const tagEl = p.btn.querySelector(".tag");
      if (!tagEl) return;
      const baseCls = marks.find((m) => p.btn.classList.contains(m)) || "";
      let best = searchFrom(r0, pi);
      let usedBase = r0;
      let usedCls = baseCls;
      /* 고른 자리에서 아무리 밀어도 안 비면 다른 쪽 라벨 자리(위/오른쪽/왼쪽)로 바꿔 본다 —
         640×360 '미상 카드'처럼 위·아래가 모두 장치 버튼과 도움 버튼에 막힌 모서리 대비. */
      if (best.a > 0 && p.candRects && p.candRects.length > 1) {
        try { tagEl.style.transition = "none"; } catch (e) {}
        for (const c of p.candRects) {
          if (c.cls === baseCls) continue;
          marks.forEach((m) => p.btn.classList.toggle(m, m === c.cls));
          const rr = tagEl.getBoundingClientRect();
          const b2 = { x: rr.left - tagBase.left, y: rr.top - tagBase.top, w: rr.width, h: rr.height };
          const s2 = searchFrom(b2, pi);
          if (s2.a < best.a) { best = s2; usedBase = b2; usedCls = c.cls; }
          if (best.a === 0) break;
        }
        marks.forEach((m) => p.btn.classList.toggle(m, m === usedCls));
        try { tagEl.style.transition = ""; } catch (e) {}
      }
      if ((best.dx || best.dy) && best.a < cur) {
        /* margin 이 아니라 transform 성분(--tdx/--tdy)으로 민다 — 위·아래 라벨(bottom 기준)과
           좌·우 라벨(right 기준)에서도 두 축이 모두 먹는다. */
        if (best.dx) tagEl.style.setProperty("--tdx", best.dx + "px");
        if (best.dy) tagEl.style.setProperty("--tdy", best.dy + "px");
        shown[pi] = { x: usedBase.x + best.dx, y: usedBase.y + best.dy, w: usedBase.w, h: usedBase.h };
      }
    });
    box.classList.remove("laying-out");
  }
  function progressFound(id) { return !!prog().found[id]; }

  /* ─────────────────────── 소지품 — 방에서 찾은 도구를 손에 쥔다 ─────────────────────── */
  function itemDef(id) {
    const it = (GAME.items && GAME.items[id]) || null;
    return it || { name: id, short: id, icon: "◆", desc: "" };
  }
  /* 받침에 따라 조사를 고른다 — "등잔을" / "카드를" / "책갈피가" */
  function josa(word, withBatchim, without) {
    const s = String(word || "");
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return s + withBatchim;
    return s + ((c - 0xac00) % 28 ? withBatchim : without);
  }
  function objParticle(word) { return josa(word, "을", "를"); }
  function subjParticle(word) { return josa(word, "이", "가"); }
  function hasItem(id) { return !!(id && prog().items[id]); }
  function giveItem(id) {
    if (!id || hasItem(id)) return false;
    prog().items[id] = true;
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
    /* 좁은 화면에서는 소지품 설명 칸이 숨겨져 있어 — 손에 들 때 무슨 도구인지 알림으로도 보여 준다 */
    if (state.heldItem === id && window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
      const d = itemDef(id);
      toast(`${d.name} — ${d.desc} 방 안의 물건을 눌러 쓰세요`, "");
    }
  }
  function renderInventory(pulseId) {
    const box = $("inventory");
    const slots = $("invSlots");
    if (!box || !slots) return;
    const ids = Object.keys(prog().items || {}).filter((k) => prog().items[k]);
    box.hidden = ids.length === 0;
    slots.innerHTML = "";
    ids.forEach((id) => {
      const d = itemDef(id);
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.item = id;
      b.className = "inv-slot" + (state.heldItem === id ? " held" : "") + (pulseId === id ? " pulse" : "");
      b.innerHTML = `<span class="ic">${d.icon}</span><span class="nm">${esc(d.short || d.name)}</span>`;
      b.setAttribute("aria-label", d.name + (state.heldItem === id ? " · 손에 듦" : " · 손에 들기"));
      b.addEventListener("click", () => selectItem(id));
      b.addEventListener("mouseenter", () => { const el = $("invDesc"); if (el) el.textContent = d.desc || ""; });
      slots.appendChild(b);
    });
    if ($("invCount")) $("invCount").textContent = ids.length;
    if ($("invDesc")) $("invDesc").textContent = state.heldItem ? itemDef(state.heldItem).desc || "" : "";
    updateHeldTargets(ids);
    relayout();
  }
  function updateHeldTargets(ids) {
    document.querySelectorAll(".hotspot.usable").forEach((el) => el.classList.remove("usable"));
    if (!state.heldItem) return;
    const list = ids || Object.keys(prog().items || {});
    if (!list.includes(state.heldItem)) { state.heldItem = null; return; }
    const room = currentRoom();
    if (!room || !room.hotspots) return;
    document.querySelectorAll(".hotspot").forEach((el) => {
      const h = room.hotspots.find((x) => x.id === el.dataset.id);
      /* 이미 써서 살펴본 곳은 다시 쓸 곳으로 맥박 치지 않는다 */
      if (h && h.need === state.heldItem && !progressFound(h.id)) el.classList.add("usable");
    });
  }
  function useItemFx(itemId) {
    const d = itemDef(itemId);
    const chip = document.querySelector(`.inv-slot[data-item="${itemId}"]`);
    if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
    toast(`${objParticle(d.name)} 쓴다`, "");
    Sound.sfx.lockClick();
  }

  /* 구역의 핵심 단서 — 장치를 열기 전에 반드시 살펴봐야 하는 곳 */
  function clueIds(room) {
    const ids = (room.gate && room.gate.clues) || [];
    return ids.filter((id) => room.hotspots.some((h) => h.id === id));
  }
  function clueHotspots(room) {
    return clueIds(room).map((id) => room.hotspots.find((h) => h.id === id)).filter(Boolean);
  }
  function missingClues(room) {
    return clueIds(room).filter((id) => !progressFound(id));
  }

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표를 받지 않는다 —
     대사가 겹쳐 교체되거나, 해설로 이어지는 onDone(장치 해제 뒤 해설 모달)이 사라지지 않게. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 탭은 대사를 넘기는 데 쓴다 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 곳 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "minjun", text: "지금은 열리지 않아. 다른 것부터 찾아보자." }];
      say(lines);
      const needName = itemDef(h.need).name;
      const needPart = subjParticle(needName).slice(needName.length);
      toast(`『${needName}』${needPart} 필요하다`, "warn");
      return;
    }
    if (h.need) useItemFx(h.need);

    const fresh = !progressFound(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      const key = clueIds(room).includes(h.id);
      toast((key ? "핵심 단서 기록 · " : "단서 기록 · ") + h.found, key ? "clue" : "");
      Sound.sfx.pen();
    }
    if (fresh && h.give) giveItem(h.give);
    if (h.openPuzzle) {
      updateFab(room);
      say(h.lines || [], { onDone: () => openPuzzle(room) });
      return;
    }
    updateFab(room);
    if (nudgeRoomId === room.id) {
      const left = missingClues(room);
      if (left.length) {
        if (btn) btn.classList.remove("need");
      } else {
        nudgeRoomId = null;
        renderHotspots(room);
        toast("단서를 모두 찾았다 · 장치를 열 수 있어");
        Sound.sfx.unlock();
      }
    }
    say(h.lines);
  }

  function updateHud(room) {
    document.body.classList.toggle("stage2", state.stage === 2);
    $("stageChip").textContent = DIFF_LABEL[state.stage];
    $("roomKicker").textContent = `ROOM ${room.no} / ${pad(stageData().rooms.length)}`;
    $("roomTitle").textContent = room.name;
    $("roomTopic").textContent = room.topic;
    $("clockChip").textContent = room.clock;
    const total = stageData().rooms.length;
    const n = solvedCount();
    $("progressLabel").textContent = `진행 ${n} / ${total}`;
    $("progressFill").style.width = (n / total * 100) + "%";

    /* 톱니 조각 3 — 1단계를 끝내면 2, 속봉인까지 끝내면 3 */
    const fragTotal = 3;
    const fragNow = state.stage === 1
      ? (n >= total ? 1 : 0) + (prog(1).endingSeen ? 1 : 0)
      : (prog(2).endingSeen ? 3 : 2);
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${Math.min(fragNow, fragTotal)}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", `톱니 조각 ${Math.min(fragNow, fragTotal)}/${fragTotal}`);

    updateFab(room);
    renderInventory();
  }

  function updateNav() {
    const idx = prog().room;
    const room = currentRoom();
    const prev = $("navPrev");
    const next = $("navNext");
    prev.disabled = idx === 0;
    const nextRoom = stageData().rooms[idx + 1];
    const canGo = !!(nextRoom && roomSolved(room));
    next.hidden = !nextRoom;
    next.disabled = !canGo;
    next.classList.toggle("ready", canGo);
    const tip = $("navTip");
    if (canGo && !prog().tipShownOnce) {
      prog().tipShownOnce = true;
      tip.classList.add("on");
      setTimeout(() => tip.classList.remove("on"), 4600);
    } else {
      tip.classList.remove("on");
    }
  }
  function goRoom(delta) {
    if (tr.running) return;
    if (dialogueOpen()) return; /* 대사 중 이동 잠금 — 말이 끝나기 전에 방이 바뀌면 대사·해설이 잘린다 */
    const idx = prog().room;
    const target = idx + delta;
    if (target < 0 || target >= stageData().rooms.length) return;
    if (delta > 0 && !roomSolved(currentRoom())) {
      Sound.sfx.wrong();
      toast("아직 이 방의 장치가 열리지 않았다.", "warn");
      return;
    }
    enterRoom(target, { transition: true, label: delta > 0 ? "다음 구역으로" : "이전 구역으로" });
  }

  /* ───────────────────────── 대화 ───────────────────────── */
  /* ─────────── 반신 스탠딩 — 말하는 사람이 대사창 위로 올라온다 ─────────── */
  /* 반신 그림은 한 장에 0.2~0.7MB다. 대사가 빨리 넘어갈 때 화면 쪽 img 요청이 중간에 취소되어
     (ERR_ABORTED) 같은 그림을 다시 받는 일이 없게, 인물별 로더를 붙들어 두고 다 받은 뒤 건다. */
  const bustLoaders = {};
  function loadBust(url, who, apply) {
    let e = bustLoaders[who];
    if (!e) {
      const el = new Image();
      e = bustLoaders[who] = { el, ready: false, apply: null };
      el.onload = () => { e.ready = true; if (e.apply) e.apply(); };
      el.onerror = () => { e.ready = true; if (e.apply) e.apply(); };
      el.src = url;
    }
    e.apply = apply;
    if (e.ready) apply();
  }
  function portraitFor(who) {
    const wrap = $("standing");
    const img = $("standingImg");
    if (!wrap || !img) return;
    const ch = GAME.characters[who];
    if (!ch || !ch.bust) return;   /* 나레이션 동안에는 마지막 인물을 그대로 둔다 */
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.alt = ch.name + " 반신";
      /* 바로 src 를 바꾸면 앞 인물 그림 요청이 취소된다 — 미리 받아 둔 뒤에만 건다 */
      loadBust(ch.bust, who, () => { if (img.dataset.who === who) img.src = ch.bust; });
    }
    /* 얼굴 크기가 인물마다 달라서, 상반신 클로즈업은 조금 줄여 세운다 */
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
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
    $("dialogue").classList.remove("hidden");
    const stage = $("stage"); if (stage) stage.classList.add("dlg-locked");
    const tools = $("dlgTools"); if (tools) tools.hidden = false;
    $("guideFab").classList.remove("on");
    relayout();
  }
  /* 대화 로그 패널 — 대사창이 닫히면 함께 닫고(대사 위에 떠 있던 판이 남지 않게),
     대사가 넘어가는 동안 열려 있으면 목록도 바로 따라 갱신한다. */
  function renderDialogueLog() {
    const list = $("dlgLogList"); if (!list) return;
    list.innerHTML = dialogueState.log.map((l) =>
      `<li class="dlg-log-item"><span class="dlg-log-name">${esc(l.name)}</span><span class="dlg-log-text">${esc(l.text)}</span></li>`).join("");
    const empty = $("dlgLogEmpty"); if (empty) empty.hidden = dialogueState.log.length > 0;
    list.scrollTop = list.scrollHeight;
  }
  function setDialogueLogOpen(open) {
    const panel = $("dlgLogPanel"), btn = $("dlgLogBtn");
    if (!panel) return;
    if (open) renderDialogueLog();
    panel.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", String(!!open));
    /* 닫을 때 초점이 패널 안에 있었으면 대화 도구의 '로그' 버튼으로 돌려놓는다 */
    if (!open && panel.contains(document.activeElement) && btn && !$("dlgTools").hidden) btn.focus();
  }
  function hideDialogue() {
    setDialogueLogOpen(false);
    $("dialogue").classList.add("hidden");
    const stage = $("stage"); if (stage) stage.classList.remove("dlg-locked");
    const tools = $("dlgTools"); if (tools) tools.hidden = true;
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
    hideDialogue();
    $("guideFab").classList.remove("on");
  }
  function say(lines, opts = {}) {
    const arr = (Array.isArray(lines) ? lines : [lines]).filter((l) => l && l.text);
    if (!arr.length) { if (opts.onDone) opts.onDone(); return; }
    dialogueState.queue = arr.slice();
    dialogueState.onDone = opts.onDone || null;
    dialogueState.last = arr;
    dialogueState.replay = !!opts.replay; /* '대화 다시 보기'는 로그에 다시 쌓지 않는다 */
    showDialogueBox();
    nextLine();
  }
  function nextLine() {
    if (!dialogueState.queue.length) { finishDialogue(); return; }
    const line = dialogueState.queue.shift();
    if (!dialogueState.replay) {
      dialogueState.log.push({ name: nameFor(line), text: line.text || "" });
      if (dialogueState.log.length > 200) dialogueState.log.shift();
    }
    const logPanel = $("dlgLogPanel");
    if (logPanel && !logPanel.hidden) renderDialogueLog();
    $("dlgName").textContent = nameFor(line);
    $("dlgRole").textContent = roleFor(line);
    $("dialogue").className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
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
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    dialogueState.queue = [];
    hideDialogue();
    const cb = dialogueState.onDone;
    dialogueState.onDone = null;
    if (cb) setTimeout(cb, 280);
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = ch ? ch.name : "룬의 목소리";
    const img = ch ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(":scope > .fb");
    if (el) el.remove();
    container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
    const fb = container.querySelector(":scope > .fb");
    if (fb) fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /* 시트가 길어 입력 칸이 화면 밖으로 밀렸을 때, 그 칸이 보이는 자리로 카드를 스크롤한다 */
  function revealPuzzleInputs(root) {
    if (!root || !root.querySelectorAll) return;
    const inps = Array.prototype.slice.call(root.querySelectorAll("input[data-key]"));
    if (!inps.length) return;
    const card = inps[0].closest(".modal-card");
    if (!card) { inps[0].scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    const cr = card.getBoundingClientRect();
    /* 아직 보이지 않는 첫 입력 칸을 기준으로 스크롤한다 */
    const inp = inps.find((i) => {
      const r = i.getBoundingClientRect();
      return r.bottom > cr.bottom - 12 || r.top < cr.top + 12;
    });
    if (!inp) return;
    const ir = inp.getBoundingClientRect();
    card.scrollTo({ top: card.scrollTop + (ir.top - cr.top) - 24, behavior: "smooth" });
  }
  function clearFeedback() {
    document.querySelectorAll("#puzzleBody .fb").forEach((x) => x.remove());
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
  function markWrong(room) {
    const p = prog();
    p.wrong[room.id] = (p.wrong[room.id] || 0) + 1;
    /* 같은 방에서 세 번 연속 틀리면 잠깐 잠근다 — 아무 수나 넣어 넘기는 것을 막되, 길게 잠기지는 않게 */
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = (p.wrongStreak[room.id] || 0) + 1;
    const hot = p.wrongStreak[room.id] >= 3;
    if (hot) p.wrongStreak[room.id] = 0;
    save();
    if (hot) {
      clearTimeout(lockPending);
      lockPending = setTimeout(() => { lockPending = 0; lockBriefly($("puzzleBody")); }, 1400);
    }
  }
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    /* 세 번째 오답 뒤 잠금이 걸리기 전에 맞혔으면, 예약된 잠금도 취소한다 */
    clearTimeout(lockPending);
    lockPending = 0;
  }
  /* 연속 오답 잠금 — 잠긴 4초 동안은 마우스·키보드 입력을 모두 막고, 퍼즐을 닫거나 풀면 바로 걷어 낸다 */
  function cancelBriefLock() {
    clearTimeout(lockPending);
    lockPending = 0;
    clearInterval(lockTicker);
    lockTicker = 0;
    const bodyEl = $("puzzleBody");
    if (!bodyEl) return;
    bodyEl.classList.remove("locked");
    const old = bodyEl.querySelector(".pz-lock");
    if (old) old.remove();
  }
  function lockBriefly(bodyEl) {
    if (!bodyEl || !$("puzzleModal").classList.contains("open")) return;
    const old = bodyEl.querySelector(".pz-lock");
    if (old) old.remove();
    clearInterval(lockTicker);
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = '<div class="pz-lock-box"><b>잠깐 멈춘다</b>'
      + '<span>같은 자리에서 세 번 틀렸다. <em>4</em>초 뒤에 다시 열린다.</span></div>';
    bodyEl.appendChild(wrap);
    bodyEl.classList.add("locked");
    const em = wrap.querySelector("em");
    let left = 4;
    lockTicker = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) cancelBriefLock();
    }, 1000);
  }
  function bad(room, who, text, body) {
    markWrong(room);
    recordTrap(room, who, text);
    Sound.sfx.wrong();
    shakeCard();
    if (body) setFeedback(body, who, text);
  }
  function good() {
    Sound.sfx.pickup();
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (dialogueOpen()) return; /* 대사 중에는 장치를 열지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
    cancelBriefLock();
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    if (roomSolved(room)) { showExplanation(room); return; }
    const pz = room.puzzle;
    if (!pz) return;
    const gate = gateState(room);
    if (!gate.ready) {
      Sound.sfx.wrong();
      toast(`아직 살펴보지 않은 곳 · ${gate.missing.length}곳`, "warn");
      nudgeRoomId = room.id;
      renderHotspots(room);
      say(room.gate && room.gate.nudge && room.gate.nudge.length
        ? room.gate.nudge
        : [{ who: "minjun", text: "아직 주변을 다 살펴보지 않았어. 단서부터 확인하자." }]);
      updateFab(room);
      return;
    }
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "ARCHIVE DEVICE";
    $("puzzleIcon").textContent = pz.icon || "◈";
    const body = $("puzzleBody");
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    /* 현장에서 확인한 핵심 단서를 장치 앞에서 다시 볼 수 있게 모아 두기 */
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      const board = document.createElement("div");
      board.className = "clue-board";
      board.innerHTML = `<div class="cb-head">현장에서 확인한 단서<span>${foundClues.length}</span></div>`
        + foundClues.map((h) => `<div class="cb-item"><b>${esc(h.label)}</b><span>${esc(h.found || "")}</span></div>`).join("");
      body.appendChild(board);
    }

    const render = {
      choice: renderChoice,
      fields: renderFields,
      multi: renderMulti,
      cards: renderCards,
      panbalance: renderPanBalance,
      final: renderFinal,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 장치는 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    cancelBriefLock();
    clearFeedback();
    resetStreak(room);
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
    Sound.sfx.unlock();
    /* 해제음·파티클·flash가 한꺼번에 터지는 순간 — BGM을 눌러 효과음을 들리게 한다 */
    Sound.duck && Sound.duck(1100, 0.55);
    flashBurst();
    const ok = document.createElement("div");
    ok.className = "ok-flash";
    ok.textContent = "장치가 열렸다";
    $("puzzleBody").appendChild(ok);
    setTimeout(() => {
      closeModal("puzzleModal");
      renderHotspots(room);
      updateHud(room);
      updateNav();
      say(room.puzzle.solveLines || [], { onDone: () => showExplanation(room) });
    }, 900);
  }

  function submitButton(label = "검산하기") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-primary";
    b.textContent = label;
    return b;
  }
  function actionsRow(body, btn) {
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    actions.appendChild(btn);
    body.appendChild(actions);
    return actions;
  }
  function ghostButton(label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-ghost small";
    b.textContent = label;
    return b;
  }
  function feedbackHost(body) {
    const box = document.createElement("div");
    box.className = "fb-host";
    body.appendChild(box);
    return box;
  }

  /* ───────────────────────── 퍼즐: choice ───────────────────────── */
  function renderChoice(body, pz, room, done) {
    const q = document.createElement("div");
    q.className = "puzzle-question";
    q.textContent = pz.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list";
    body.appendChild(list);
    let answered = false;
    let wrongBusy = false;
    pz.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        if (answered) return;
        if (opt.ok) {
          answered = true;
          b.classList.add("correct");
          b.querySelector(".opt-mark").textContent = "◆";
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          good();
          setTimeout(done, 520);
        } else {
          if (wrongBusy) return;
          wrongBusy = true;
          b.classList.add("bad");
          b.querySelector(".opt-mark").textContent = "×";
          bad(room, opt.who, opt.feedback, body);
          setTimeout(() => { wrongBusy = false; b.classList.remove("bad"); const m = b.querySelector(".opt-mark"); if (m && !b.disabled) m.textContent = "◇"; }, 1400);
        }
      });
      list.appendChild(b);
    });
  }

  /* ───────────────────────── 퍼즐: fields ───────────────────────── */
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
      input.maxLength = (f.width || 6) + 3; /* 분수(12/5)까지 들어가게 여유 */
      input.placeholder = f.ph || "숫자만";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        input.value = cleanNumText(input.value, !!f.decimal);
        clearFeedback();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const b = container.querySelector(".puzzle-actions .btn-primary");
          if (b) b.click();
        }
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    /* 입력 형식 안내 — 무엇을 어떻게 적는지 칸 옆에서 바로 보이게 */
    const guide = document.createElement("div");
    guide.className = "input-guide";
    guide.textContent = "숫자만 적으세요 · 단위(년·개·cm)는 빼고 · 분수는 3/4처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각 숫자·유니코드 빼기표를 일반 숫자로 바꾸고, 숫자·소수점·앞자리 - ·분수 / 만 남긴다 */
  function cleanNumText(raw, decimalAllowed) {
    let v = String(raw == null ? "" : raw)
      .replace(/[−–—－]/g, "-")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．]/g, ".")
      .replace(/[／⁄]/g, "/");
    v = v.replace(decimalAllowed ? /[^0-9.\-\/]/g : /[^0-9\-\/]/g, "");
    const neg = v.trim().startsWith("-");
    v = v.replace(/-/g, "");
    const parts = v.split("/");
    if (parts.length > 2) v = parts[0] + "/" + parts.slice(1).join("");
    return (neg ? "-" : "") + v;
  }
  /* 적힌 값을 수로 읽는다 — "12", "-3", "3/4"(=0.75), "6/2"(=3) */
  function parseNum(v) {
    if (v == null) return NaN;
    const s = String(v).trim()
      .replace(/[−–—－]/g, "-")
      .replace(/[／⁄]/g, "/")
      .replace(/[,\s]/g, "")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    if (!s) return NaN;
    const m = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (m) {
      const den = Number(m[2]);
      if (!den) return NaN;
      return Number(m[1]) / den;
    }
    if (!/^-?\d+(?:\.\d+)?$/.test(s)) return NaN;
    const n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => {
      let v = i.value.trim().replace(/[−–—－]/g, "-").replace(/[／⁄]/g, "/");
      if (/^\d+\.?\d*-$/.test(v)) v = "-" + v.slice(0, -1);
      out[i.dataset.key] = v;
    });
    return out;
  }
  function numEq(a, b) {
    if (a === "" || a == null) return false;
    const x = parseNum(a);
    const y = parseNum(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-6;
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
  function flashField(inp) {
    if (!inp) return;
    inp.classList.remove("wrong-flash");
    void inp.offsetWidth;
    inp.classList.add("wrong-flash");
    setTimeout(() => inp.classList.remove("wrong-flash"), 750);
  }
  /* 짚은 칸을 바로 잡아 준다 — 오답 뒤에 입력칸을 찾아 헤매지 않고, 한 번 치면 덮어써진다 */
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = container.querySelector(`input[data-key="${f.key}"]`);
    if (!inp) return;
    flashField(inp);
    /* 손가락으로 조작했을 때는 틀린 칸에 초점을 다시 잡지 않는다 — 가상 키보드가 올라와
       바로 아래 피드백을 가린다 (키보드·마우스 조작 때는 그대로 돌려준다) */
    if (touchPrimary() && !kbMode) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  /* 값이 비어 있는 칸으로 커서를 옮긴다 — 어느 칸이 비었는지 찾아 헤매지 않게 */
  function focusEmptyField(container) {
    const inps = [...container.querySelectorAll("input[data-key]")];
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    if (!empty) return;
    flashField(empty);
    if (touchPrimary() && !kbMode) return;
    try { empty.focus({ preventScroll: true }); empty.select(); } catch (e) { try { empty.focus(); } catch (e2) {} }
  }
  /* 글로만 알려 주면 놓치는 선택 항목에 짧은 시각 신호를 준다 */
  function flashAttention(el) {
    if (!el) return;
    el.classList.remove("attn");
    void el.offsetWidth;
    el.classList.add("attn");
    setTimeout(() => el.classList.remove("attn"), 1000);
  }
  function renderFields(body, pz, room, done) {
    if (pz.dataNote) {
      const n = document.createElement("div");
      n.className = "data-note";
      n.textContent = pz.dataNote;
      body.appendChild(n);
    }
    buildFields(body, pz.fields);
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(body, "pilju", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        focusEmptyField(body);
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, body); focusWrongField(body, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "pilju", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, body);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ───────────────────────── 퍼즐: multi ───────────────────────── */
  function renderMulti(body, pz, room, done) {
    const bar = document.createElement("div");
    bar.className = "step-bar";
    pz.steps.forEach((s, i) => {
      const d = document.createElement("span");
      d.className = "step-dot";
      d.dataset.i = i;
      d.textContent = i + 1;
      bar.appendChild(d);
    });
    body.appendChild(bar);
    const counter = document.createElement("div");
    counter.className = "sub";
    body.appendChild(counter);
    const stepWrap = document.createElement("div");
    stepWrap.className = "multi-steps";
    body.appendChild(stepWrap);
    const fbBox = feedbackHost(body);

    let idx = 0;
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    function renderStep(focusNew) {
      const step = pz.steps[idx];
      clearFeedback();
      if (!step) { done(); return; }
      counter.textContent = `검산 ${idx + 1} / ${pz.steps.length}`;
      bar.querySelectorAll(".step-dot").forEach((d, i) => d.classList.toggle("now", i === idx));
      stepWrap.innerHTML = "";
      const lead = document.createElement("p");
      lead.className = "puzzle-lead small";
      lead.textContent = step.lead;
      stepWrap.appendChild(lead);

      if (step.type === "fields") {
        buildFields(stepWrap, step.fields, true);
        const btn = submitButton("검산하기");
        const row = document.createElement("div");
        row.className = "puzzle-actions";
        row.appendChild(btn);
        stepWrap.appendChild(row);
        btn.addEventListener("click", () => {
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "pilju", "빈칸을 채워.");
            focusEmptyField(stepWrap);
            return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(stepWrap, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            focusWrongField(stepWrap, step.fields, vals);
            return;
          }
          btn.disabled = true;
          good();
          resetStreak(room);
          markStep(idx, true);
          idx++;
          setTimeout(() => renderStep(true), 380);
        });
        /* 키보드로 답했으면 다음 문제의 첫 입력칸으로 초점을 넘긴다 */
        if (focusNew && kbMode) focusModalEl(stepWrap.querySelector("input[data-key]"));
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        let wrongBusy = false;
        step.options.forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            if (opt.ok) {
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              good();
              resetStreak(room);
              markStep(idx, true);
              idx++;
              setTimeout(() => renderStep(true), 420);
            } else {
              if (wrongBusy) return;
              wrongBusy = true;
              b.classList.add("bad");
              b.querySelector(".opt-mark").textContent = "×";
              bad(room, opt.who, opt.feedback, fbBox);
              setTimeout(() => { wrongBusy = false; b.classList.remove("bad"); const m=b.querySelector(".opt-mark"); if (m && b.isConnected && !b.disabled) m.textContent = "◇"; }, 1400);
            }
          });
          list.appendChild(b);
        });
        /* 키보드로 골랐으면 다음 문제의 첫 선택지로 초점을 넘긴다 */
        if (focusNew && kbMode) focusModalEl(list.querySelector(".opt"));
      }
    }
    renderStep(false);
  }

    /* ───────────────────────── 퍼즐: cards (문장 카드 조립) ───────────────────────── */
  /* 타일 순서가 달라도 같은 식이면 통과시킨다.
     (x×2+3 = 2×x+3, (x−5)×3 = 3×(x−5) — 둘 다 맞는 식이다) */
  const CARD_PREC = { "+": 1, "-": 1, "×": 2, "÷": 2 };
  function evalCards(tokens, xv) {
    const out = [];
    const ops = [];
    for (const raw of tokens) {
      const t = raw === "−" ? "-" : raw;
      if (/^\d+(?:\.\d+)?$/.test(t)) out.push(Number(t));
      else if (t === "x") out.push(xv);
      else if (t === "(") ops.push(t);
      else if (t === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") out.push(ops.pop());
        if (!ops.length) return NaN;
        ops.pop();
      } else if (CARD_PREC[t]) {
        while (ops.length && (CARD_PREC[ops[ops.length - 1]] || 0) >= CARD_PREC[t]) out.push(ops.pop());
        ops.push(t);
      } else return NaN;
    }
    while (ops.length) { const o = ops.pop(); if (o === "(") return NaN; out.push(o); }
    const st = [];
    for (const tok of out) {
      if (typeof tok === "number") { st.push(tok); continue; }
      const b = st.pop();
      const a = st.pop();
      if (a === undefined || b === undefined) return NaN;
      if (tok === "+") st.push(a + b);
      else if (tok === "-") st.push(a - b);
      else if (tok === "×") st.push(a * b);
      else if (tok === "÷") { if (!b) return NaN; st.push(a / b); }
      else return NaN;
    }
    return st.length === 1 ? st[0] : NaN;
  }
  function cardEquals(placed, r) {
    if (placed.join("|") === r.answer.join("|")) return true;
    for (const xv of [2, 5, 7.5]) {
      const a = evalCards(r.answer, xv);
      const b = evalCards(placed, xv);
      if (!isFinite(a) || !isFinite(b)) return false;
      if (Math.abs(a - b) > 1e-9) return false;
    }
    return true;
  }
  function renderCards(body, pz, room, done) {
    const dots = document.createElement("div");
    dots.className = "order-dots";
    pz.rounds.forEach((r, i) => {
      const d = document.createElement("span");
      d.className = "order-dot";
      d.dataset.i = i;
      d.textContent = i + 1;
      dots.appendChild(d);
    });
    body.appendChild(dots);

    const stageBox = document.createElement("div");
    stageBox.className = "wc-stage";
    body.appendChild(stageBox);
    const fbBox = feedbackHost(body);

    let idx = 0;

    function paintDots() {
      dots.querySelectorAll(".order-dot").forEach((d, i) => {
        d.classList.toggle("now", i === idx);
        d.classList.toggle("ok", i < idx);
      });
    }

    function renderRound(focusNew) {
      const r = pz.rounds[idx];
      clearFeedback();
      if (!r) { done(); return; }
      paintDots();
      stageBox.innerHTML = "";
      const placed = new Array(r.answer.length).fill(null);
      const trayList = r.tiles.slice();

      const sent = document.createElement("div");
      sent.className = "wc-sentence";
      sent.textContent = "‘" + r.sentence + "’";
      stageBox.appendChild(sent);

      const cards = document.createElement("div");
      cards.className = "wc-cards";
      r.phrases.forEach((text, i) => {
        const c = document.createElement("span");
        c.className = "wc-card " + (i === 0 ? "a" : "b");
        c.textContent = text;
        cards.appendChild(c);
      });
      stageBox.appendChild(cards);

      const slots = document.createElement("div");
      slots.className = "wc-slots";
      stageBox.appendChild(slots);

      const tray = document.createElement("div");
      tray.className = "wc-tray";
      stageBox.appendChild(tray);
      const help = document.createElement("div");
      help.className = "wc-help";
      help.textContent = "놓은 타일을 누르면 타일로 되돌아옵니다.";
      stageBox.appendChild(help);

      const eq = document.createElement("div");
      eq.className = "wc-preview";
      stageBox.appendChild(eq);

      /* 키보드로 타일을 놓거나 되돌린 뒤에도 초점이 판 안에 머물게 — 다시 그린 판에서
         같은 자리(놓은 타일이면 그 다음 타일, 되돌린 칸이면 돌아간 타일)로 초점을 옮긴다. */
      function paint(keepFocus) {
        const ae = keepFocus ? document.activeElement : null;
        const fromSlot = ae && slots.contains(ae) ? Array.prototype.indexOf.call(slots.children, ae) : -1;
        const fromTile = ae && tray.contains(ae) ? Array.prototype.indexOf.call(tray.children, ae) : -1;
        slots.innerHTML = "";
        placed.forEach((t, i) => {
          const s = document.createElement("button");
          s.type = "button";
          s.className = "wc-slot" + (t ? " filled" : "");
          s.textContent = t || "?";
          s.disabled = !t;
          s.setAttribute("aria-label", `${i + 1}번째 칸${t ? " · " + t + " 빼기" : " · 비어 있음"}`);
          s.addEventListener("click", () => {
            if (!placed[i]) return;
            trayList.push(placed[i]);
            placed[i] = null;
            Sound.sfx.click();
            paint(true);
          });
          slots.appendChild(s);
        });
        tray.innerHTML = "";
        trayList.forEach((t, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "wc-tile";
          b.textContent = t;
          b.setAttribute("aria-label", `타일 ${t} 놓기`);
          b.addEventListener("click", () => {
            const empty = placed.indexOf(null);
            if (empty < 0) return;
            placed[empty] = t;
            trayList.splice(i, 1);
            Sound.sfx.click();
            paint(true);
          });
          tray.appendChild(b);
        });
        const built = placed.filter(Boolean).join(" ");
        eq.innerHTML = built
          ? `<span class="wc-eq">${esc(built)}</span>`
          : '<span class="wc-eq dim">아직 아무것도 놓지 않았습니다</span>';
        if (kbMode && (fromSlot >= 0 || fromTile >= 0)) {
          let target = null;
          if (fromSlot >= 0) {
            const s = slots.children[fromSlot];
            target = (s && !s.disabled) ? s : (tray.children[tray.children.length - 1] || tray.children[0] || null);
          } else {
            target = tray.children[Math.min(fromTile, tray.children.length - 1)] || slots.querySelector(".filled");
          }
          if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
        }
      }
      paint(true);

      const controls = document.createElement("div");
      controls.className = "puzzle-controls";
      const resetBtn = ghostButton("처음부터");
      const btn = submitButton("식 세우기");
      controls.appendChild(resetBtn);
      controls.appendChild(btn);
      stageBox.appendChild(controls);

      resetBtn.addEventListener("click", () => { Sound.sfx.click(); renderRound(true); });
      btn.addEventListener("click", () => {
        if (placed.some((t) => !t)) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "pilju", "빈 칸이 있어. 타일을 다 놓아야 해.");
          return;
        }
        if (cardEquals(placed, r)) {
          btn.disabled = true;
          resetBtn.disabled = true;
          good();
          resetStreak(room);
          idx++;
          setTimeout(() => renderRound(true), 620);
          return;
        }
        let trap = r.wrongAll || pz.wrong;
        if (r.answer.indexOf("(") >= 0 && placed.indexOf("(") < 0 && r.wrongNoParen) trap = r.wrongNoParen;
        else if (r.wrongOrder && placed[0] !== r.answer[0]) trap = r.wrongOrder;
        bad(room, trap.who, trap.text, fbBox);
      });
      /* 키보드로 맞혔거나 '처음부터'를 눌렀으면 새 라운드의 첫 타일로 초점을 옮긴다 */
      if (focusNew && kbMode) focusModalEl(tray.querySelector(".wc-tile") || btn);
    }
    renderRound(false);
  }

  /* ───────────────────────── 퍼즐: panbalance (양팔저울 · 등식의 성질) ───────────────────────── */
  function sideLabel(side) {
    const out = [];
    if (side.x > 0) out.push(side.x === 1 ? "x" : side.x + "x");
    if (side.num !== 0) {
      const sign = side.num < 0 ? " − " : (out.length ? " + " : "");
      out.push(sign + Math.abs(side.num));
    }
    return out.length ? out.join("") : "0";
  }
  function renderPanBalance(body, pz, room, done) {
    const stage = document.createElement("div");
    stage.className = "pb-stage";
    body.appendChild(stage);
    const fbBox = feedbackHost(body);

    const left = { x: pz.left.x, num: pz.left.num };
    const right = { x: pz.right.x, num: pz.right.num };
    let leftOps = [];
    let rightOps = [];
    let solved = false;
    /* 각 접시에 실제로 가한 변환 — (처음값 + b) / d 로 표현된다.
       같은 양을 나눠 빼더라도 횟수가 다를 수 있으므로(3 = 1+1+1) 조작 이름이 아니라
       변환 자체를 비교해야 저울이 바로 선다. */
    const leftT = { b: 0, d: 1 };
    const rightT = { b: 0, d: 1 };

    function isLevel() {
      return Math.abs(leftT.b - rightT.b) < 1e-9 && Math.abs(leftT.d - rightT.d) < 1e-9;
    }
    function tilt() {
      if (isLevel()) return 0;
      /* 추를 덜어 낸 쪽이 가벼워져 위로 뜬다 — 양쪽 값을 x의 참값(target)에서 견주어 무거운 쪽이 내려간다.
         (rotate(+)는 오른쪽이, rotate(-)는 왼쪽이 내려간다) */
      const lv = left.x * pz.target + left.num;
      const rv = right.x * pz.target + right.num;
      return lv > rv ? -7 : 7;
    }
    function chips(side) {
      let html = "";
      for (let i = 0; i < side.x; i++) html += '<span class="pb-chip x">x</span>';
      if (side.num !== 0) html += `<span class="pb-chip num">${side.num}</span>`;
      if (!html) html = '<span class="pb-chip empty">비어 있음</span>';
      return html;
    }
    function paint() {
      /* 키보드로 조작 버튼을 눌렀으면 다시 그린 판에서 같은 버튼으로 초점을 돌려준다 */
      const ae = document.activeElement;
      const focusOp = kbMode && ae && ae.classList && ae.classList.contains("pb-op")
        ? { side: ae.dataset.side, op: ae.dataset.op } : null;
      const a = tilt();
      const lv = isLevel();
      stage.innerHTML = `
        <div class="pb-beam${lv ? " level" : ""}" style="transform:rotate(${a}deg)">
          <span class="pb-stand"></span>
          <div class="pb-pan left" style="transform:rotate(${-a}deg)">
            <div class="pb-pan-head">왼쪽 접시</div>
            <div class="pb-chips">${chips(left)}</div>
            <div class="pb-acts">
              <button type="button" class="pb-op" data-side="left" data-op="-1">−1</button>
              <button type="button" class="pb-op" data-side="left" data-op="-3">−3</button>
              <button type="button" class="pb-op" data-side="left" data-op="÷2">÷2</button>
            </div>
          </div>
          <div class="pb-pan right" style="transform:rotate(${-a}deg)">
            <div class="pb-pan-head">오른쪽 접시</div>
            <div class="pb-chips">${chips(right)}</div>
            <div class="pb-acts">
              <button type="button" class="pb-op" data-side="right" data-op="-1">−1</button>
              <button type="button" class="pb-op" data-side="right" data-op="-3">−3</button>
              <button type="button" class="pb-op" data-side="right" data-op="÷2">÷2</button>
            </div>
          </div>
        </div>
        <div class="pb-eq${lv ? " on" : ""}"><b>${esc(sideLabel(left))}</b><span class="pb-eqsign">=</span><b>${esc(sideLabel(right))}</b></div>
        <p class="pb-note">양변에 한 조작을 살펴보세요. 같은 조작이었는지는 「저울 맞추기」로 확인합니다.</p>`;
      stage.querySelectorAll(".pb-op").forEach((b) => {
        b.disabled = solved;
        if (!solved) b.addEventListener("click", () => {
          Sound.sfx.click();
          applyOp(b.dataset.side, b.dataset.op, b);
        });
      });
      const after = stage.parentNode.querySelector(".pb-answer");
      if (after) after.hidden = !solved;
      if (!solved && isLevel() && left.x === 1 && left.num === 0 && right.x === 0) showAnswer();
      if (focusOp) {
        const again = stage.querySelector(`.pb-op[data-side="${focusOp.side}"][data-op="${focusOp.op}"]`);
        if (again && !again.disabled) { try { again.focus({ preventScroll: true }); } catch (e) { again.focus(); } }
      }
    }
    function applyOp(sideName, op, btn) {
      if (solved) return;
      const side = sideName === "left" ? left : right;
      const ops = sideName === "left" ? leftOps : rightOps;
      if (op === "÷2") {
        if (side.x % 2 !== 0 || side.num % 2 !== 0) {
          bad(room, "pilju", side.num % 2 !== 0
            ? "…지금 나누면 수가 깨져. 양변에 같은 조작으로 수를 먼저 정리해 봐."
            : "…x가 홀수라 나눌 수 없어. 양변에 같은 조작으로 먼저 정리해 봐.", fbBox);
          return;
        }
        side.x /= 2;
        side.num /= 2;
        ops.push("÷2");
        const T = sideName === "left" ? leftT : rightT;
        T.b /= 2;
        T.d *= 2;
      } else {
        const k = Number(String(op).replace(/[^0-9]/g, ""));
        if (side.num < k) {
          bad(room, "pilju", `…그쪽에는 ${k}을 뺄 수가 없어. 있는 만큼만 뺄 수 있어.`, fbBox);
          return;
        }
        side.num -= k;
        ops.push("−" + k);
        const T = sideName === "left" ? leftT : rightT;
        T.b -= k * T.d;
      }
      if (btn) Sound.sfx.step();
      clearFeedback();
      paint();
    }

    const controls = document.createElement("div");
    controls.className = "puzzle-controls";
    const resetBtn = ghostButton("처음부터");
    const btn = submitButton("저울 맞추기");
    controls.appendChild(resetBtn);
    controls.appendChild(btn);
    body.insertBefore(controls, fbBox);

    const fallback = document.createElement("div");
    fallback.className = "tape-fallback";
    fallback.innerHTML = '<label class="inline-num">양변 조작 <input type="text" inputmode="text" maxlength="16" placeholder="조작 입력" aria-label="양변에 할 조작"></label>';
    const fbBtn = ghostButton("양변에 그대로");
    fallback.appendChild(fbBtn);
    const fbInput = fallback.querySelector("input");
    if (fbInput) fbInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); fbBtn.click(); }
    });
    body.insertBefore(fallback, fbBox);

    const answerBox = document.createElement("div");
    answerBox.className = "pb-answer after-wrap";
    answerBox.hidden = true;
    body.insertBefore(answerBox, fbBox);

    resetBtn.addEventListener("click", () => {
      if (solved) return;
      Sound.sfx.click();
      left.x = pz.left.x; left.num = pz.left.num;
      right.x = pz.right.x; right.num = pz.right.num;
      leftOps = []; rightOps = [];
      leftT.b = 0; leftT.d = 1; rightT.b = 0; rightT.d = 1;
      clearFeedback();
      paint();
    });
    fbBtn.addEventListener("click", () => {
      if (solved) return;
      const inp = fallback.querySelector("input");
      const raw = (inp.value || "").replace(/−/g, "-").split(/[,\s]+/).filter(Boolean);
      if (!raw.length) {
        setFeedback(fbBox, "pilju", "양변에 할 조작을 적어. 빼기는 -수, 나누기는 ÷수 꼴로.");
        return;
      }
      for (const tok of raw) {
        if (/^[÷/]2$/.test(tok)) {
          if (left.x % 2 || left.num % 2 || right.num % 2) {
            setFeedback(fbBox, "pilju", "…지금 나누면 수가 깨져. 양변에 같은 조작으로 먼저 정리해 봐.");
            return;
          }
          left.x /= 2; left.num /= 2; right.num /= 2;
          leftOps.push("÷2"); rightOps.push("÷2");
          leftT.b /= 2; leftT.d *= 2; rightT.b /= 2; rightT.d *= 2;
        } else if (/^-\d+$/.test(tok)) {
          const k = Number(tok.slice(1));
          if (left.num < k || right.num < k) {
            setFeedback(fbBox, "pilju", `…양쪽에 ${k}이 있어야 뺄 수 있어.`);
            return;
          }
          left.num -= k; right.num -= k;
          leftOps.push("−" + k); rightOps.push("−" + k);
          leftT.b -= k * leftT.d; rightT.b -= k * rightT.d;
        } else {
          setFeedback(fbBox, "pilju", "빼기는 -수, 나누기는 ÷수 꼴로 적어. 양변에 같은 조작만 할 수 있어.");
          return;
        }
      }
      clearFeedback();
      paint();
    });

    btn.addEventListener("click", () => {
      if (solved) return;
      if (!isLevel()) { bad(room, pz.oneSided.who, pz.oneSided.text, fbBox); paint(); return; }
      if (left.num !== 0) { bad(room, pz.stillNum.who, pz.stillNum.text, fbBox); return; }
      if (left.x !== 1) { bad(room, pz.notDiv.who, pz.notDiv.text, fbBox); return; }
      showAnswer();
    });

    function showAnswer() {
      solved = true;
      paint();
      /* 수평을 맞춘 뒤에는 저울 조작과 양변 입력을 잠근다 — 정답 칸만 남긴다 */
      controls.querySelectorAll("button").forEach((b) => (b.disabled = true));
      fallback.querySelectorAll("button, input").forEach((b) => (b.disabled = true));
      answerBox.hidden = false;
      answerBox.innerHTML = "";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = "저울이 수평입니다. 이제 x의 값을 확인하세요.";
      answerBox.appendChild(q);
      const note = document.createElement("div");
      note.className = "data-note";
      note.textContent = `왼쪽 ${sideLabel(left)} · 오른쪽 ${sideLabel(right)} · 양변에 같은 조작`;
      answerBox.appendChild(note);
      buildFields(answerBox, [{ key: "x", label: "x의 값 (수)", answer: pz.target, width: 4 }]);
      const b2 = submitButton("x 확인");
      const row = document.createElement("div");
      row.className = "puzzle-actions";
      row.appendChild(b2);
      answerBox.appendChild(row);
      b2.addEventListener("click", () => {
        const vals = readFields(answerBox);
        if (vals.x === "") {
          Sound.sfx.wrong();
          setFeedback(fbBox, "pilju", "x의 값을 적어 줘.");
          return;
        }
        if (!numEq(vals.x, pz.target)) {
          bad(room, pz.wrongX.who, pz.wrongX.text, fbBox);
          focusWrongField(answerBox, [{ key: "x", answer: pz.target }], vals);
          return;
        }
        b2.disabled = true;
        controls.querySelectorAll("button").forEach((b) => (b.disabled = true));
        fallback.querySelectorAll("button").forEach((b) => (b.disabled = true));
        good();
        done();
      });
      answerBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
      /* 키보드로 저울을 맞췄으면 바로 x를 적을 수 있게 입력칸으로 초점을 옮긴다 */
      if (kbMode) focusModalEl(answerBox.querySelector("input[data-key]"));
    }

    paint();
  }


  /* ───────────────────────── 퍼즐: final ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    buildFields(body, pz.fields);
    const q = document.createElement("div");
    q.className = "puzzle-question small";
    q.textContent = pz.line.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    pz.line.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt line-opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        if (writerPicked) return;
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        b.classList.add("picked");
        picked = opt;
        Sound.sfx.click();
      });
      list.appendChild(b);
    });

    const writerWrap = document.createElement("div");
    writerWrap.className = "writer-wrap";
    body.appendChild(writerWrap);
    let writerPicked = null;

    const fbBox = feedbackHost(body);
    const btn = submitButton("마지막 줄 쓰기");
    const row = document.createElement("div");
    row.className = "puzzle-actions";
    row.appendChild(btn);
    body.appendChild(row);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "pilju", "값부터. 두 칸을 다 채워.");
        focusEmptyField(body);
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(body, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      if (!picked) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "pilju", "마지막 글자를 아직 고르지 않았어.");
        flashAttention(list);
        list.scrollIntoView({ block: "nearest", behavior: "smooth" });
        /* 키보드로 답했으면 이제 고를 차례 — 마지막 글자 선택지로 초점을 넘긴다 */
        if (kbMode) focusModalEl(list.querySelector(".opt"));
        return;
      }
      if (!picked.ok) {
        bad(room, picked.who, picked.feedback, fbBox);
        flashAttention(list);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null;
        if (kbMode) focusModalEl(list.querySelector(".opt"));
        return;
      }
      if (!writerPicked) {
        if (!writerWrap.querySelector(".writer-list")) {
          list.querySelectorAll(".opt").forEach((x) => (x.disabled = true));
          showWriter();
        } else {
          Sound.sfx.wrong();
          setFeedback(fbBox, "pilju", "마지막 줄을 쓸 사람을 아직 고르지 않았어.");
          flashAttention(writerWrap);
          writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
          if (kbMode) focusModalEl(writerWrap.querySelector(".opt"));
        }
        return;
      }
    });

    function showWriter() {
      writerWrap.innerHTML = "";
      const q2 = document.createElement("div");
      q2.className = "puzzle-question small";
      q2.textContent = pz.writer.prompt;
      writerWrap.appendChild(q2);
      const wl = document.createElement("div");
      wl.className = "opt-list compact writer-list";
      writerWrap.appendChild(wl);
      let wrongBusy = false;
      pz.writer.options.forEach((w) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(w.text)}</span>`;
        b.addEventListener("click", () => {
          if (writerPicked && writerPicked.ok) return;
          if (w.ok) {
            writerPicked = w;
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            wl.querySelectorAll("button").forEach((x) => (x.disabled = true));
            good();
            btn.disabled = true;
            setTimeout(done, 620);
          } else {
            if (wrongBusy) return;
            wrongBusy = true;
            b.classList.add("bad");
            b.querySelector(".opt-mark").textContent = "×";
            bad(room, w.who, w.feedback, fbBox);
            setTimeout(() => { wrongBusy = false; b.classList.remove("bad"); const m=b.querySelector(".opt-mark"); if (m && b.isConnected) m.textContent = "◇"; }, 1400);
          }
        });
        wl.appendChild(b);
      });
      writerWrap.scrollIntoView({ block: "center", behavior: "smooth" });
      /* 키보드로 마지막 줄을 골랐으면 적는 사람 선택지로 초점을 옮긴다 */
      if (kbMode) focusModalEl(wl.querySelector(".opt"));
    }
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.name + " · 해설";
    $("explainBody").innerHTML = room.puzzle.explanation || "";
    openModal("explainModal");
  }
  function afterExplanationClosed() {
    /* 이미 본 엔딩이라도, 이번 판에서 1단계를 끝까지 풀었다면 다시 보여 준다.
       (엔딩 화면의 2단계 암호를 다시 확인하러 오는 경우가 있다) */
    if (state.stage === 1 && stageComplete(1) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "FINALE · 겉봉인 여섯 고리", name: "이름 각인실 돌 단", topic: "속봉인이 드러난다 · 반쯤 녹은 정리실" },
        "세 번째 겉봉인",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "대종의 세 번째 톱니", topic: "이름이 돌아오다", trueStage: true },
        "진엔딩",
        null,
        () => showEnding("true")
      );
      return;
    }
    if (!stageComplete() && stageData().rooms[prog().room + 1]) {
      toast("오른쪽 화살표 → 다음 구역으로");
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
    const clueHead = $("clueHead");
    const clueList = $("clueList");
    if (clueHead && clueList) {
      const keyIds = (room.gate && room.gate.clues) || [];
      const found = room.hotspots.filter((h) => prog().found[h.id]);
      const keyFound = found.filter((h) => keyIds.indexOf(h.id) >= 0).length;
      clueHead.textContent = keyIds.length
        ? `현장에서 기록한 단서 · 핵심 ${keyFound}/${keyIds.length}`
        : `현장에서 기록한 단서 · ${found.length}곳`;
      clueList.innerHTML = found.length
        ? found.map((h) => `<div class="clue-item${keyIds.indexOf(h.id) >= 0 ? " key" : ""}"><span class="clue-ico">${esc(h.icon)}</span><span class="clue-txt">${esc(h.found || h.label)}</span></div>`).join("")
        : '<div class="clue-item dim">아직 기록한 단서가 없습니다. 구역의 빛나는 곳을 눌러 살펴보세요.</div>';
    }
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">${i + 1} · ${HINT_STEPS[i] || "HINT " + (i + 1)}</span>${esc(text)}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1} · ${HINT_STEPS[i] || "HINT " + (i + 1)} — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < room.hints.length;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `단서 열기 (${used + 1}/${room.hints.length})` : "단서를 모두 열었습니다";
    btn.disabled = !canOpen;
    openModal("hintModal", false);
    /* '단서 열기'가 이 시트의 주 동작 — 열 때도, 단서를 더 열 때도 초점을 여기에 둔다.
       (예전에는 시트를 다시 그리면서 초점이 '닫기'로 옮겨 가, Enter를 누르면 시트가 닫혔다.)
       다 열어 버리면 버튼이 잠기므로 닫기로 옮긴다. */
    const fallback = $("hintModal").querySelector(".modal-actions .btn-ghost");
    focusModalEl(!btn.disabled ? btn : fallback);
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
  function totalCounts(upto) {
    let hints = 0;
    let wrong = 0;
    for (const n of (upto === 1 ? [1] : [1, 2])) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
    }
    return { hints, wrong };
  }
  /* ─────────── 엔딩 컷신 — 엔딩 배경 첫 장면과 이어지는 짧은 영상 ─────────── */
  const endFilm = { timer: null, finish: null };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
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
    /* 음량 슬라이더를 0으로 내렸으면 엔딩 영상도 들리지 않아야 한다 */
    v.volume = Math.max(0, Math.min(1, Number(state.vol) || 0));
    v.muted = !state.sfx || v.volume <= 0.001;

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
    /* 처음 끝낸 판에서만 경과 시간을 잰다 — 엔딩 다시 보기에서 시간이 부풀지 않게 */
    if (!prog(kind === "true" ? 2 : 1).endingSeen) {
      state.elapsed = clockTotal();
    }
    state.stageStartedAt = 0; /* 엔딩 화면에서는 시간이 멈춘다 */
    if (kind === "normal") {
      state.normalSeen = true;
      state.unlocked = true;
      prog(1).endingSeen = true;
    } else {
      state.trueSeen = true;
      state.unlocked = true;
      prog(2).endingSeen = true;
    }
    save();

    const { hints, wrong } = totalCounts(kind === "true" ? 2 : 1);
    const bonus = kind === "true" ? 60 : 0;
    const score = Math.max(0, 420 - hints * 2 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "견습생")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">실습 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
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
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">정답은 언제나 검산에서 이깁니다.</span></div>`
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
      showScreen("screen-title");
      refreshContinue();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      stopEndingFilm();
      closeAllModals();
      /* 2단계를 진행하다 1단계를 다시 깨고 일반 엔딩에 온 경우, 진행 기록이 있으면 이어서 가야 한다.
         (예전에는 늘 새로 시작해서 방·봉인·단서 기록이 확인 없이 지워졌다) — 타이틀의 '2단계' 입장과 같은 규칙 */
      openStage2();
    };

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
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("암호: " + text); }
      ta.remove();
    }
  }

  /* ───────────────────────── 암호 ───────────────────────── */
  function stage2HasProgress() {
    return hasProgress(2);
  }
  function openStage2() {
    if (state.unlocked) {
      const resuming = stage2HasProgress() && !state.trueSeen;
      startStage(2, { resume: resuming, newJourney: !resuming && state.trueSeen, label: "2단계 · 속봉인" });
    } else {
      openPassword();
    }
  }
  function openPassword() {
    $("passwordInput").value = "";
    $("passwordInput").disabled = false;
    $("passwordSubmit").disabled = false;
    $("passwordMsg").textContent = "";
    $("passwordMsg").classList.remove("ok");
    openModal("passwordModal");
  }
  function submitPassword() {
    const raw = ($("passwordInput").value || "").trim().toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");
    const want = String(GAME.meta.password || "").toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");
    const ok = raw === want || raw === want.replace(/-/g, "");
    const msg = $("passwordMsg");
    if (!ok) {
      msg.textContent = "그 문은 아직 안 열렸어.";
      msg.classList.remove("ok");
      Sound.sfx.wrong();
      const card = $("passwordModal").querySelector(".modal-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      return;
    }
    if ($("passwordSubmit").disabled) return;
    $("passwordSubmit").disabled = true;
    $("passwordInput").disabled = true;
    msg.textContent = "문이 열린다.";
    msg.classList.add("ok");
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      closeModal("passwordModal");
      Sound.playBgm();
      const has = hasProgress(2);
      startStage(2, { resume: has, label: "2단계 · 암호로 입장" });
    }, 620);
  }

  /* ───────────────────────── 이벤트 연결 ───────────────────────── */
  function bind() {
    $("tgBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      Sound.setBgm(state.bgm);
      syncTitleControls();
      save();
      Sound.sfx.click();
    });
    $("tgSfx").addEventListener("click", () => {
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });
    const beginStage1 = (name) => {
      state.name = name || "견습생";
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      const name = ($("playerName").value || "").trim();
      /* 1단계 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      const p1 = prog(1);
      const hasStage1 = Object.keys(p1.solved).length > 0 || p1.room > 0 || Object.keys(p1.found).length > 0;
      if (hasStage1 && !stageComplete(1)) {
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || "견습생"} · 봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 봉인·단서 기록이 지워집니다.`;
        Sound.sfx.click();
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 둔다.
           openModal의 기본 첫 초점(90ms)은 '새로 시작'으로 잡혔다가 150ms에 옮겨졌는데,
           그 틈에 Enter를 한 번 더 누르면 진행 기록이 지워졌다 → 처음부터 '이어하기'로만 초점을 잡는다 */
        openModal("restartModal", "#restartContinueBtn");
        return;
      }
      beginStage1(name);
    });
    $("restartContinueBtn").addEventListener("click", () => {
      Sound.sfx.click();
      closeModal("restartModal");
      continueGame();
    });
    $("restartNewBtn").addEventListener("click", () => {
      Sound.sfx.click();
      closeModal("restartModal");
      beginStage1(($("playerName").value || "").trim());
    });
    $("continueBtn").addEventListener("click", continueGame);
    $("endingBtn").addEventListener("click", () => {
      Sound.sfx.click();
      showEnding(hasProgress(2) && stageComplete(2) ? "true" : "normal");
    });
    $("stage2Btn").addEventListener("click", openStage2);
    $("playerName").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); $("startBtn").click(); }
    });

    document.querySelectorAll("[data-bright]").forEach((b) => {
      b.addEventListener("click", () => {
        state.bright = parseFloat(b.dataset.bright);
        applyBright();
        syncTitleControls();
        save();
        Sound.sfx.click();
      });
    });

    $("menuBtn").addEventListener("click", () => {
      if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 탭은 대사를 넘기는 데 쓴다 */
      syncTitleControls(); openModal("settingsModal");
    });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      Sound.setBgm(state.bgm);
      syncTitleControls();
      save();
    });
    $("setSfx").addEventListener("click", () => {
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol);
      if ($("setVolVal")) $("setVolVal").textContent = Math.round(state.vol * 100) + "%";
      save();
    });
    $("showCodeBtn").addEventListener("click", copyPassword);
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      save();
      showScreen("screen-title");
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
      clearSave();
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    $("hintBtn").addEventListener("click", () => { if (dialogueOpen()) return; openHints(); });
    $("hintNext").addEventListener("click", revealHint);
    $("navPrev").addEventListener("click", () => goRoom(-1));
    $("navNext").addEventListener("click", () => goRoom(1));
    $("puzzleFab").addEventListener("click", () => openPuzzle(currentRoom()));

    /* 조작 뒤에 새로 나타난 입력 칸이 시트 아래로 밀려 있으면 보이는 자리로 올린다 */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody || !window.MutationObserver) return;
      const seen = new WeakSet();
      const obs = new MutationObserver((muts) => {
        /* 퍼즐을 처음 그릴 때는 건드리지 않는다 — 문제 지문부터 읽게 */
        if (Date.now() - Number(pbody.dataset.openedAt || 0) < 700) return;
        let target = null;
        muts.forEach((m) => {
          Array.prototype.forEach.call(m.addedNodes, (n) => {
            if (!n.querySelectorAll) return;
            const list = [];
            if (n.matches && n.matches("input[data-key]")) list.push(n);
            n.querySelectorAll("input[data-key]").forEach((i) => list.push(i));
            list.forEach((i) => { if (!seen.has(i)) { seen.add(i); target = i; } });
          });
        });
        if (target) setTimeout(() => revealPuzzleInputs(pbody), 140);
      });
      obs.observe(pbody, { childList: true, subtree: true });
    })();


    /* 겹친 핫스팟 — 누른 자리에서 가장 가까운 것 하나만 연다 (좌표는 그대로) */
    $("hotspots").addEventListener("click", (e) => {
      if (!e.detail) return; /* 키보드 활성화(detail 0)는 그대로 둔다 */
      const btn = e.target && e.target.closest ? e.target.closest(".hotspot") : null;
      if (!btn) return;
      const near = hotspotNearest($("hotspots"), e.clientX, e.clientY);
      if (!near || near === btn) return;
      e.preventDefault(); e.stopPropagation();
      const room = currentRoom();
      const h = room && room.hotspots.find((x) => x.id === near.dataset.id);
      if (h) onHotspot(room, h, near);
    }, true);

    /* 틀린 문구가 상태 변경 뒤에 남지 않게 — 퍼즐을 조작하면 피드백을 지운다 */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
      /* 잠긴 동안에는 마우스·키보드(Enter로 누른 버튼.click 포함) 모두 퍼즐 조작에 닿지 않게 막는다 */
      pbody.addEventListener("click", (e) => {
        if (pbody.classList.contains("locked")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      /* 피드백은 '누른 뒤'에 지운다. pointerdown에서 지우면 카드 높이가 줄어
         가운데 정렬된 시트가 움직이고, 손을 떼는 순간 다른 요소가 눌려 버튼이 먹히지 않는다. */
      pbody.addEventListener("click", (e) => {
        if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
        clearPuzzleFeedback();
      }, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      /* 문서 핸들러까지 올라가 한 번에 두 줄이 넘어가지 않게 여기서 멈춘다 */
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); advanceDialogue(); }
    });
    $("guideFab").addEventListener("click", () => {
      if (dialogueOpen()) return; /* 대사 중에는 지난 대사로 덮어쓰지 않는다 */
      if (dialogueState.last.length) say(dialogueState.last, { replay: true });
    });

    /* 기록 시간 — 탭을 떠나 있거나 창을 닫으면 그 구간을 정산하고, 돌아오면 새로 잰다.
       (새로고침·앱 전환에서 이미 플레이한 시간이 사라지지 않게) */
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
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
        const c = e.target.closest("[data-close]");
        if (c) { closeModal(m); return; }
        /* 퍼즐 시트는 바탕(어두운 배경)을 잘못 누르더라도 닫지 않는다 — 적은 값·고른 카드가
           통째로 사라지지 않게. 닫기는 X 버튼·Esc로만 */
        if (e.target === m && m.id !== "puzzleModal") closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점이 뒤 화면으로 새어 나가지 않게 가둔다 */
      if (e.key === "Tab") {
        const om = document.querySelector(".modal.open");
        if (om) {
          const f = Array.prototype.filter.call(
            om.querySelectorAll('button, input, textarea, select, [tabindex]:not([tabindex="-1"])'),
            (el) => !el.disabled && el.offsetParent !== null
          );
          if (f.length) {
            const first = f[0], last = f[f.length - 1];
            if (!om.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); return; }
            if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); return; }
          }
        }
      }
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신은 Esc로도 건너뛴다 */
        const cine = $("endCinema");
        if (cine && !cine.hidden && endFilm.finish) { endFilm.finish(); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 대화 로그가 열려 있으면 Esc는 먼저 그 패널만 닫는다(대사를 건너뛰지 않게) */
        const logPanel = $("dlgLogPanel");
        if (logPanel && !logPanel.hidden) { setDialogueLogOpen(false); return; }
        /* Esc로 대사창을 닫을 때도 onDone(해설·엔딩으로 잇기)을 그대로 실행한다 */
        if (!$("dialogue").classList.contains("hidden")) finishDialogue();
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사가 떠 있는 동안에는 화살표로 방을 넘기지 않는다 — 대사가 닫힌 뒤에만 이동 */
        const talkOpen = !$("dialogue").classList.contains("hidden");
        if (!talkOpen && e.key === "ArrowRight") goRoom(1);
        if (!talkOpen && e.key === "ArrowLeft") goRoom(-1);
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다.
           단, 대화 도구(로그·건너뛰기)·로그 패널 안의 버튼에서 누른 Enter/Space는 그 버튼이 받게 둔다. */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        const inTools = e.target && e.target.closest && e.target.closest("#dlgTools, #dlgLogPanel");
        if (dlgOpen && !inTools && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          advanceDialogue();
        }
      }
    });
  }

  function bindDialogueTools() {
    const skip = $("dlgSkipBtn"), logBtn = $("dlgLogBtn"), panel = $("dlgLogPanel");
    if (skip) skip.addEventListener("click", (e) => { e.stopPropagation(); finishDialogue(); });
    if (logBtn && panel) logBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setDialogueLogOpen(panel.hidden);
    });
    const close = $("dlgLogClose");
    if (close && panel) close.addEventListener("click", () => setDialogueLogOpen(false));
    if (panel) panel.addEventListener("click", (e) => e.stopPropagation());
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    const saved = loadSave();
    if (saved) hydrateState(saved);
    buildMotes();
    buildAmbient();
    bind();
    bindDialogueTools();
    /* 2단계 암호는 data.js 한 곳에만 — 정적 표기가 낡아도 화면은 실제 값으로 맞춘다 */
    ["passwordCode", "showCodeBtn"].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = GAME.meta.password;
    });
    $("playerName").value = state.name && state.name !== "견습생" ? state.name : "";
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    /* 저장된 ‘배경 음악 꺼짐’을 첫 화면부터 지킨다 — 켜 둔 채 시작 버튼에서 잠깐 흘리지 않게 */
    if (!state.bgm) Sound.setBgm(false);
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
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
    /* 웹폰트가 늦게 도착하면 라벨·장치 버튼 폭이 바뀐다 — 다 받은 뒤 한 번 더 배치한다 */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { relayout(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
