/* ==========================================================================
   engine.js — EP05 「각의 문, 평행의 복도」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(거울 각/컴퍼스 작도/합동 판정)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep05.v1";
  const DEFAULT_NAME = "다온";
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
    elapsedBase: 0,
    savedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const briefLock = { timer: 0, tick: 0, wrap: null };
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], replay: false };
  let endingShown = false;
  let saveDisabled = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  const tr = { timers: [] };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 마지막 조작이 키보드였는지 — 키보드로 기믹을 풀 때만 다음 초점 칸으로 넘긴다.
     (마우스·터치로 누를 때는 초점을 옮기지 않아 모바일에서 가상 키보드가 저절로 올라오지 않는다.) */
  let kbMode = false;
  document.addEventListener("keydown", (e) => {
    const k = String(e.key || "");
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  function touchPrimary() {
    return !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  }
  /* 터치 기기에서 키보드 조작 중이 아니면 글자 입력칸에 초점을 자동으로 옮기지 않는다 */
  function noAutoInputFocus() { return touchPrimary() && !kbMode; }
  /* 키보드로 기믹 단계를 마쳤을 때 새로 열린 첫 입력칸으로 초점을 이어 준다(마우스·터치는 옮기지 않음) */
  function focusFirstField(root) {
    if (!kbMode || !root) return;
    const f = root.querySelector && root.querySelector("input[data-key]");
    if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 40);
  }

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
    if (saveDisabled) return; /* 기록 지우기 뒤에는 되살리지 않는다 */
    state.savedAt = Date.now();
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
  /* ── 세이브 정규화 ──
     손상되었거나 옛 판에서 남은 세이브(키가 빠지고 값이 엉뚱한 세이브)로 화면이 깨지지 않게
     init 과 이어하기가 같은 규칙으로 값을 채운다. */
  function normalizeProgress(raw) {
    const blank = blankProgress();
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const out = Object.assign(blank, src);
    ["solved", "found", "visited", "hints", "wrong", "wrongStreak", "items"].forEach((k) => {
      const v = out[k];
      out[k] = v && typeof v === "object" && !Array.isArray(v) ? v : {};
    });
    out.endingSeen = !!out.endingSeen;
    return out;
  }
  function hydrateState(raw) {
    const s = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    if (s.stage !== 2) s.stage = 1;
    const src = s.progress && typeof s.progress === "object" ? s.progress : {};
    s.progress = { 1: normalizeProgress(src[1]), 2: normalizeProgress(src[2]) };
    [1, 2].forEach((n) => {
      const sd = GAME.stages[n];
      const p = s.progress[n];
      p.room = Math.max(0, Math.min(sd.rooms.length - 1, Math.floor(Number(p.room)) || 0));
      Object.keys(p.solved).forEach((id) => { if (!sd.rooms.some((r) => r.id === id) || !p.solved[id]) delete p.solved[id]; });
      Object.keys(p.found).forEach((id) => { if (!sd.rooms.some((r) => r.hotspots.some((h) => h.id === id))) delete p.found[id]; });
      Object.keys(p.items).forEach((id) => { if (!GAME.items[id] || !p.items[id]) delete p.items[id]; });
      Object.keys(p.hints).forEach((id) => {
        const r = sd.rooms.find((x) => x.id === id);
        if (!r) { delete p.hints[id]; return; }
        p.hints[id] = Math.max(0, Math.min(r.hints.length, Math.floor(Number(p.hints[id])) || 0));
      });
    });
    s.vol = isFinite(Number(s.vol)) ? Math.max(0, Math.min(1, Number(s.vol))) : 0.42;
    s.bright = isFinite(Number(s.bright)) ? Math.max(0.5, Math.min(1.3, Number(s.bright))) : 0.92;
    s.bgm = s.bgm !== false;
    s.sfx = s.sfx !== false;
    s.unlocked = !!s.unlocked;
    s.normalSeen = !!s.normalSeen;
    s.trueSeen = !!s.trueSeen;
    s.traps = Array.isArray(s.traps) ? s.traps.filter((t) => t && typeof t === "object") : [];
    s.heldItem = null;          /* 손에 든 도구는 새로 고를 때만 */
    s.elapsedBase = Math.max(0, Number(s.elapsedBase) || 0);
    s.stageStartedAt = 0;
    s.name = typeof s.name === "string" ? s.name.slice(0, 14) : "";
    return s;
  }
  function clearSave() {
    saveDisabled = true; /* 같은 창에서 뒤늦은 저장이 기록을 되살리지 않게 */
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ───────────────────────── 유틸 ───────────────────────── */
  function fmtTime(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  /* 장부 시간 — 이번 판에서 실제로 화면을 켜 둔 시간만 센다.
     탭을 닫아 둔 시간이나 ‘엔딩 다시 보기’로 다시 연 시간은 들어가지 않는다. */
  function sessionElapsed() {
    const base = state.elapsedBase || 0;
    return base + (state.stageStartedAt ? Math.max(0, Date.now() - state.stageStartedAt) : 0);
  }
  function resumeClock() {
    /* 마지막 저장 시점까지만 더한다. 저장 시각이 없는 옛 세이브는 멈춰 있던 시간을 모르므로
       지난 시간을 장부 시간에 넣지 않는다. */
    if (state.stageStartedAt) {
      const until = Math.min(Date.now(), state.savedAt || state.stageStartedAt);
      state.elapsedBase = (state.elapsedBase || 0) + Math.max(0, until - state.stageStartedAt);
    }
    state.stageStartedAt = Date.now();
  }
  /* 지금 구간을 정산하고 시계를 멈춘다(0) — 탭을 떠나 있던 동안의 시간은 세지 않는다.
     게임 화면으로 돌아오면 그때부터 새 구간을 잰다(visibilitychange·showScreen). */
  function clockAccrue() {
    if (!state.stageStartedAt) return;
    const seg = Date.now() - state.stageStartedAt;
    if (seg > 0) state.elapsedBase = (state.elapsedBase || 0) + seg;
    state.stageStartedAt = 0;
    save();
  }
  function toast(text, kind = "") {
    const box = $("toasts");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast " + kind;
    /* 단서를 연달아 모으면 알림이 화면을 덮는다 — 한 줄로 줄이고, 최근 3개만 남긴다 */
    const one = String(text || "").replace(/\s+/g, " ").trim();
    el.textContent = one.length > 48 ? one.slice(0, 47) + "…" : one;
    el.title = one;
    box.appendChild(el);
    while (box.children.length > 3) box.firstElementChild.remove();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2600);
  }
  let modalOpener = null;
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    if (!anyModalOpen()) {
      const act = document.activeElement;
      modalOpener = (act && act !== document.body && act !== document.documentElement) ? act : null;
    }
    /* 같은 DOM을 다시 쓰는 모달 — 지난번에 내려 둔 스크롤이 남으면 다음 퍼즐·단서가
       제목과 지문을 지나친 채로 열린다. 열 때마다 카드 맨 위부터 보여 준다 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    m.classList.add("open");
    Sound.sfx.open();
    /* 시트마다 첫 초점을 따로 정할 수 있다(단서 시트는 '단서 열기', 새로 시작 확인은 '이어하기')
       — 없으면 첫 입력칸·버튼 */
    let focusable = focusOverride || m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 터치 기기에서 시트를 열 때 첫 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
       지문·단서 칸을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다 */
    if (!(focusOverride && focusOverride.focus) && focusable && focusable.tagName === "INPUT" && noAutoInputFocus()) {
      focusable = m.querySelector(".modal-card");
      if (focusable && !focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    }
    m.scrollTop = 0;
    /* 시트 전환(.28s) 중 visibility:hidden이라 focus()가 조용히 실패할 수 있어 몇 번 다시 시도한다 */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) { m.scrollTop = 0; return; }
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); m.scrollTop = 0; } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    if (focusable) setTimeout(() => tryFocus(0), 90);
  }
  /* ‘진행 기록 지우기’ 한 번 더 누르기 예약 상태를 푼다 */
  function disarmReset() {
    if (!resetArmed) return;
    resetArmed = false;
    clearInterval(resetTick); resetTick = null;
    clearTimeout(resetTimer); resetTimer = null;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    if (el.id === "puzzleModal") cancelBriefLock();
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    if (el.id === "explainModal") afterExplanationClosed();
    /* 모달을 열었던 버튼으로 초점을 돌려준다(보이는 요소일 때만) */
    const op = modalOpener;
    modalOpener = null;
    if (op && document.contains(op) && getComputedStyle(op).visibility !== "hidden") {
      try { op.focus({ preventScroll: true }); } catch (e) { /* noop */ }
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
    /* 상태를 먼저 정하고, 켤 때만 오디오를 연다 — 끌 때 unlockAudio 가
       잠깐 BGM 을 울렸다 끄는 소리 새는 것을 막는다 */
    state.bgm = intro.sound;
    if (intro.sound) { Sound.unlockAudio(); Sound.setBgm(true); }
    else Sound.setBgm(false);
    syncTitleControls();
    save();
    if (intro.sound) {
      Sound.sfx.chime();
      $("introSound").innerHTML = '<span class="ico">🔊</span><span>소리 끄기</span>';
    } else {
      $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    }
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
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    /* 구역을 넘는 동안 BGM을 살짝 내려 문·발소리가 묻히지 않게 한다 */
    Sound.duck && Sound.duck(1700, 0.6);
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
    /* 기록 시간은 게임 화면에 있는 동안만 흐른다 — 타이틀·엔딩으로 나가면 정산하고 멈춘다 */
    if (id === "screen-game") {
      if (!state.stageStartedAt) state.stageStartedAt = Date.now();
    } else if (state.stageStartedAt) {
      clockAccrue();
    }
  }
  /* 2단계 입장 암호가 index.html 정적 표기에 남지 않게 — 화면은 언제나 data.js 값으로 맞춘다 */
  function syncPasswordText() {
    const pc = $("passwordCode");
    if (pc) pc.textContent = GAME.meta.password;
    /* 2단계 암호 행은 잠금 해제 전에는 숨겨 둔다 — 버튼 글자도 해제 뒤에만 실제 값으로 */
    const sb = $("showCodeBtn");
    if (sb && state.unlocked) sb.textContent = GAME.meta.password;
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
    $("tgBgm").classList.toggle("on", state.bgm);
    $("tgBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
    $("tgSfx").classList.toggle("on", state.sfx);
    $("tgSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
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
      $("setVol").value = Math.round(state.vol * 100);
      if ($("setVolVal")) $("setVolVal").textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    if (state.unlocked && $("showCodeBtn")) $("showCodeBtn").textContent = GAME.meta.password;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 속봉인'
      : '<span class="lock-mini">▸</span> 2단계 입장 · 암호';
  }

  function hasProgress(n) {
    const p = prog(n);
    return Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
  }
  function refreshContinue() {
    const btn = $("continueBtn");
    const note = $("continueNote");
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
      /* 이어하기가 서지 않는 평소 타이틀 — 3버튼 높이 보정을 해제한다.
         엔딩 다시 보기가 서는 완료 상태(시작·엔딩·2단계 3버튼)도 높이를 압축해야 푸터에 겹치지 않는다 */
      const titleOff = $("screen-title");
      if (titleOff) {
        titleOff.classList.remove("has-continue");
        titleOff.classList.toggle("has-ending", !!(eb && !eb.hidden));
      }
      return;
    }
    if (eb) eb.hidden = true;
    const p = prog(target);
    const sd = stageData(target);
    const room = sd.rooms[Math.min(p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false;
    note.hidden = false;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터·화면 밖으로 밀리지 않게 한다 */
    const titleOn = $("screen-title");
    if (titleOn) { titleOn.classList.add("has-continue"); titleOn.classList.remove("has-ending"); }
    btn.textContent = `이어하기 · ${DIFF_LABEL[target]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(target)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    closeAllModals();          /* 어떤 경로로 들어와도 앞선 모달이 게임 화면을 덮지 않게 */
    cancelDialogue();
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2); /* 끝낸 2단계를 다시 시작하는지 */
      state.progress[n] = blankProgress();
      state.stageStartedAt = Date.now();
      state.elapsedBase = 0;
      state.elapsed = 0;
      /* 새 여정 — 지난 판에서 밟은 함정과 대사 기록을 이번 여정 집계에 이어 쓰지 않는다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정·기록을 그대로 둔다 */
      if (n === 1 || replayDone2) { state.traps = []; dialogueState.log = []; }
    } else if (!state.stageStartedAt) {
      state.stageStartedAt = Date.now();
      state.elapsedBase = state.elapsedBase || 0;
    } else {
      resumeClock();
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
    /* 이어하기도 init 과 같은 규칙으로 값을 채운다 — 키가 빠진 세이브에서 크래시하지 않게 */
    if (saved) Object.assign(state, hydrateState(saved));
    state.elapsedBase = state.elapsedBase || 0;
    resumeClock();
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
        const sealLabel = state.stage === 1 ? "겉봉인 열기" : "속봉인 열기";
        $("puzzleFabText").textContent = sealLabel;
        fab.setAttribute("aria-label", sealLabel);
      } else {
        /* 상단 💡“단서”(힌트)와 이름이 겹치지 않게, 봉인 잠금 표기는 “조사”로 */
        $("puzzleFabText").textContent = `조사 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `현장 조사 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 봉인을 열려면 남은 곳을 살펴보세요`);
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
    const need = nudgeRoomId === room.id ? missingClues(room) : [];
    uiMetrics();
    layoutScene();
    const ir = sceneImageRect();
    room.hotspots.forEach((h) => {
      if (h.ifSolved && !roomSolved(room)) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const locked = !!(h.need && !hasItem(h.need));
      /* 이미 찾아 쓴 곳은 다시 쓸 곳으로 맥박 치지 않는다 */
      const usable = !!(h.need && !prog().found[h.id] && state.heldItem === h.need && hasItem(h.need));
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
      /* 아주 낮은 가로 화면(568×320)은 1~2줄 대사창 높이가 90px 안팎이라 예약 높이를 그만큼으로 잡는다 —
         132px를 예약하면 이름표가 HUD·화살표·대사창 사이에 들어갈 자리가 사라진다 */
      const narrow = window.innerWidth <= 760;
      const min = window.innerHeight <= 340 ? 100 : narrow ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
      /* 실제 대사창 높이 — 대화 도구(기록·건너뛰기)를 대사창 머리줄 오른쪽에 앉힐 때 쓴다 */
      root.style.setProperty("--dlg-real", Math.round(dlg.offsetHeight) + "px");
    }
  }
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  /* ───────────── 장면 프레임 ─────────────
     방 배경은 16:9인데 화면은 그렇지 않다. 넓은 화면에서는 화면을 꽉 채우고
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
      const need = Math.min(1, (span.hi - span.lo + 14) / 100); /* 핫스팟 + 여백이 다 보이는 가로 비율 */
      const fitH = fw / (16 / 9);                                /* 하나도 안 잘리는 높이 */
      let h = Math.min(avail, fitH / need);                      /* 조금 잘라서 물건을 크게 */
      h = Math.max(h, Math.min(avail, fitH));
      h = Math.round(h);
      rect = { x: side, y: Math.round(top), w: fw, h };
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

    /* 1패스 — 핫스팟 버튼 자리: HUD·대사창·소지품·장치 버튼·화살표가 덮는 영역만 피한다 */
    Array.prototype.forEach.call(box.children, (btn) => {
      const h = btn.offsetHeight || 44, w = btn.offsetWidth || 44;
      const tag = btn.querySelector(".tag");
      const tagW = tag ? tag.offsetWidth : 0;
      const tagH = tag ? tag.offsetHeight : 24;
      const px = parseFloat(btn.dataset.px) || 50;
      const py = parseFloat(btn.dataset.py) || 50;
      const limX = (cx) => Math.min(Math.max(cx, w / 2 + 8), W - w / 2 - 8);
      const limY = (cy) => Math.min(Math.max(cy, h / 2 + 8), H - h / 2 - 8);
      let cx = limX(ir.x + px / 100 * ir.w);
      let cy = limY(ir.y + py / 100 * ir.h);
      if (tagW) { cx = Math.min(Math.max(cx, 10 + tagW / 2), W - 10 - tagW / 2); cx = limX(cx); }
      const origX = cx, origY = cy;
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
      /* 장애물 가장자리 밀기가 먼 구석으로 튀어 '겹침 0'이 된 경우 — 원래 자리 주변을
         조밀하게 훑어 겹침 0이면서 더 가까운 자리가 있으면 그 자리를 쓴다. */
      if (best.a === 0) {
        const dOrig = Math.abs(best.x - origX) + Math.abs(best.y - origY);
        if (dOrig > 80) {
          const x0 = w / 2 + 8, x1 = W - w / 2 - 8;
          const y0 = h / 2 + 8, y1 = H - h / 2 - 8;
          let pick = null;
          for (let ty = Math.max(y0, origY - 240); ty <= Math.min(y1, origY + 240); ty += 12) {
            for (let tx = Math.max(x0, origX - 240); tx <= Math.min(x1, origX + 240); tx += 12) {
              if (areaAt(tx, ty) > 0) continue;
              const d = Math.abs(tx - origX) + Math.abs(ty - origY);
              if (!pick || d < pick.d) pick = { x: tx, y: ty, a: 0, d };
            }
          }
          if (pick && pick.d < dOrig) best = pick;
        }
      }
      /* 장애물 사이가 좁아 밀기만으로는 빈 자리를 못 찾는 화면(낮은 가로 휴대폰 등)에서는
         원래 자리에서 240px 안쪽을 조밀하게 훑어 가장 적게 겹치는 자리를 찾는다. */
      if (best.a > 0) {
        const x0 = w / 2 + 8, x1 = W - w / 2 - 8;
        const y0 = h / 2 + 8, y1 = H - h / 2 - 8;
        let pick = null;
        for (let ty = Math.max(y0, best.y - 240); ty <= Math.min(y1, best.y + 240); ty += 12) {
          for (let tx = Math.max(x0, best.x - 240); tx <= Math.min(x1, best.x + 240); tx += 12) {
            const a = areaAt(tx, ty);
            const d = Math.abs(tx - best.x) + Math.abs(ty - best.y) * 1.2;
            if (!pick || a < pick.a - 1 || (Math.abs(a - pick.a) <= 1 && d < pick.d)) pick = { x: tx, y: ty, a, d };
          }
        }
        if (pick && pick.a < best.a) best = pick;
      }
      const nx = Math.round(best.x), ny = Math.round(best.y);
      btn.style.left = nx + "px";
      btn.style.top = ny + "px";
      /* 이미 놓은 버튼은 다음 버튼의 장애물이다 — 좁은 화면에서 여러 단서가 포개지지 않게 */
      obs.push({ x: nx - w / 2 - 4, y: ny - h / 2 - 4, w: w + 8, h: h + 8 });
      placed.push({ btn, tag, tagW, tagH, x: nx, y: ny, w, h });
    });

    /* 2패스 — 라벨은 버튼을 모두 놓은 뒤에 정한다. 라벨이 다른 물건의 버튼을 덮으면,
       라벨을 누를 때 그 아래 물건이 열려 엉뚱한 단서가 나온다. 위치는 --tag-dx/--tag-dy로
       옮기고 CSS가 그 값을 모든 방향·hover 상태의 transform에 반영한다. */
    const tagObs = obsT.slice();
    const padR = (r) => ({ x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 });
    const marks = ["tag-up", "tag-right", "tag-left"];
    /* 라벨 좌표는 hotspots 상자 기준이지만 화면 밖 판단은 브라우저 창 기준이어야 한다 */
    const vx0 = -base.left + 2, vx1 = -base.left + (window.innerWidth || W) - 2;
    const vy0 = -base.top + 2, vy1 = -base.top + (window.innerHeight || H) - 2;
    placed.forEach((it) => {
      const { btn, tag, tagW, tagH, x: nx, y: ny, w, h } = it;
      const tagEl = tag;
      if (!tagEl) return;
      tagEl.style.marginLeft = ""; tagEl.style.marginTop = ""; tagEl.style.marginRight = ""; tagEl.style.marginBottom = ""; /* 지난 배치의 밀어내기 초기화 */
      if (!tagW || !tagH) {
        marks.forEach((m) => btn.classList.remove(m));
        btn.style.removeProperty("--tag-dx"); btn.style.removeProperty("--tag-dy");
        return;
      }
      const others = placed.filter((o) => o !== it).map((o) => ({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h }));
      const tagObsAll = tagObs.map(padR).concat(others.map(padR));
      const inView = (r) => r.x >= vx0 && r.x + r.w <= vx1 && r.y >= vy0 && r.y + r.h <= vy1;
      const clampX = (x) => Math.max(vx0, Math.min(Math.max(vx0, vx1 - tagW), x));
      const clampY = (y) => Math.max(vy0, Math.min(Math.max(vy0, vy1 - tagH), y));
      const area = (r) => {
        let sum = 0;
        for (let i = 0; i < tagObsAll.length; i++) {
          const o = tagObsAll[i];
          const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
          const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
          if (ox > 0 && oy > 0) sum += ox * oy;
        }
        return sum;
      };
      const raw = [
        { cls: "", base: { x: nx - tagW / 2, y: ny + h / 2 + 8 }, axis: "x" },
        /* 위쪽 라벨은 버튼 테두리 안쪽 기준(bottom: calc(100% + 8px))이라 보이는 자리가 1px 더 위다 */
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 9 - tagH }, axis: "x" },
        /* 좌우 라벨은 버튼 테두리(1px) 바깥이라 실제 보이는 자리가 계산값보다 1px 바깥이다 */
        { cls: "tag-right", base: { x: nx + w / 2 + 9, y: ny - tagH / 2 }, axis: "y" },
        { cls: "tag-left", base: { x: nx - w / 2 - 9 - tagW, y: ny - tagH / 2 }, axis: "y" }
      ];
      const cands = raw.map((c) => {
        const r = { x: c.base.x, y: c.base.y, w: tagW, h: tagH };
        if (c.axis === "x") r.x = clampX(r.x); else r.y = clampY(r.y);
        return { cls: c.cls, axis: c.axis, base: c.base, r };
      });
      let pick = null;
      const consider = (c, dx, dy) => {
        const r = { x: c.r.x + dx, y: c.r.y + dy, w: tagW, h: tagH };
        if (!inView(r)) return;
        const a = area({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 });
        const d = Math.abs(dx) + Math.abs(dy);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { cls: c.cls, base: c.base, r, a, d };
      };
      /* 네 자리 그대로가 가장 먼저 — 겹침 0 인 자리가 있으면 그 자리를 쓴다 */
      cands.forEach((c) => consider(c, 0, 0));
      /* 네 자리 모두 다른 UI·다른 라벨에 걸리면 각 자리를 가로·세로·대각으로
         최대 ±120px 밀어 겹침 0 인 자리를 찾는다(밀린 만큼 --tag-dx/--tag-dy로 반영). */
      if (!pick || pick.a > 0) {
        const shifts = [3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18, 21, -21, 24, -24, 27, -27, 30, -30, 33, -33, 36, -36, 39, -39, 42, -42, 45, -45, 48, -48, 51, -51, 54, -54, 57, -57, 60, -60, 63, -63, 66, -66, 69, -69, 72, -72, 75, -75, 78, -78, 81, -81, 84, -84, 87, -87, 90, -90, 93, -93, 96, -96, 99, -99, 102, -102, 105, -105, 108, -108, 111, -111, 114, -114, 117, -117, 120, -120];
        cands.forEach((c) => shifts.forEach((s) => { consider(c, s, 0); consider(c, 0, s); }));
        if (!pick || pick.a > 0) {
          cands.forEach((c) => shifts.forEach((sx) => shifts.forEach((sy) => {
            if (Math.abs(sx) === Math.abs(sy)) consider(c, sx, sy);
          })));
        }
      }
      marks.forEach((m) => btn.classList.toggle(m, m === pick.cls));
      const tdx = Math.round(pick.r.x - pick.base.x);
      const tdy = Math.round(pick.r.y - pick.base.y);
      if (tdx) btn.style.setProperty("--tag-dx", tdx + "px"); else btn.style.removeProperty("--tag-dx");
      if (tdy) btn.style.setProperty("--tag-dy", tdy + "px"); else btn.style.removeProperty("--tag-dy");
      /* 놓은 라벨도 다음 라벨의 장애물로 남긴다 — 좁은 화면에서 글자가 겹치지 않게 */
      tagObs.push(pick.r);
    });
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
    /* 좁은 화면에서는 소지품 설명 칸(inv-desc)이 숨겨져 있어 — 손에 들 때 설명을 알림으로도 보여 준다 */
    if (state.heldItem === id && window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
      const d = itemDef(id);
      toast(`${d.name} — ${d.desc || ""} 필요한 곳에서 자동으로 쓰입니다`, "");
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
      /* 이미 찾아 쓴 곳은 다시 쓸 곳으로 맥박 치지 않는다 */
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
        : [{ who: "jeongsik", text: "지금은 열리지 않아. 다른 것부터 찾아보자." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    if (h.need) useItemFx(h.need);

    const fresh = !progressFound(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) { btn.classList.add("done"); btn.classList.remove("usable"); }
    if (fresh && h.found) {
      const key = clueIds(room).includes(h.id);
      toast((key ? "핵심 단서 발견 · " : "단서 발견 · ") + h.found, key ? "clue" : "");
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
        toast("단서를 모두 찾았다 · 봉인을 열 수 있어");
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

    /* 각인 조각 5 — 1단계를 끝내면 1, 일반 엔딩에서 2, 2단계를 지나며 3·4, 진엔딩에서 5 */
    const fragTotal = 5;
    const fragNow = state.stage === 1
      ? (n >= total ? 1 : 0) + (prog(1).endingSeen ? 1 : 0)
      : 2 + Math.round(n / total * 2) + (prog(2).endingSeen ? 1 : 0);
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${Math.min(fragNow, fragTotal)}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", `각인 조각 · ${Math.min(fragNow, fragTotal)}/${fragTotal}`);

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
    const idx = prog().room;
    if (tr.running) return;   /* 구역 전환 연출 중 — 화살표 한 번에 두 구역을 건너지 않게 */
    if (dialogueOpen()) return; /* 대사 중 이동 잠금 — 말이 끝나기 전에 방이 바뀌면 대사·해설이 잘린다 */
    const target = idx + delta;
    if (target < 0 || target >= stageData().rooms.length) return;
    if (delta > 0 && !roomSolved(currentRoom())) {
      Sound.sfx.wrong();
      toast("아직 이 방의 봉인이 열리지 않았다.", "warn");
      return;
    }
    enterRoom(target, { transition: true, label: delta > 0 ? "다음 구역으로" : "이전 구역으로" });
  }

  /* ───────────────────────── 대화 ───────────────────────── */
  /* ─────────── 반신 스탠딩 — 말하는 사람이 대사창 위로 올라온다 ─────────── */
  /* 반신 그림은 한 장에 0.5~1MB다. 대사가 빨리 넘어가면 화면 쪽 img 의 요청이 중간에 취소되어
     (ERR_ABORTED) 다음 등장에서 또 받아야 한다. 인물별 로더를 붙들어 두고 다 받은 뒤 화면에 건다. */
  const bustLoaders = {};
  function loadBust(url, apply) {
    let e = bustLoaders[url];
    if (!e) {
      const el = new Image();
      e = bustLoaders[url] = { el, ready: false, apply: null };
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
    /* 플레이어(대사 who:"you")는 주인공 반신으로 선다 */
    const key = who === "you" ? (GAME.meta.hero || "you") : who;
    const ch = GAME.characters[key];
    if (!ch) return;   /* 나레이션 동안에는 마지막 인물을 그대로 둔다 */
    /* 반신 그림이 없는 인물은 앞사람을 남기지 않는다 — 빈 자리로 비운다 */
    if (!ch.bust) {
      if (ch.noStand) { wrap.classList.remove("on"); }
      return;
    }
    if (img.dataset.who !== key) {
      img.dataset.who = key;
      img.alt = ch.name + " 반신";
      /* 바로 src 를 바꾸면 앞 인물 그림 요청이 취소된다 — 미리 받아 둔 뒤에만 건다 */
      loadBust(ch.bust, () => { if (img.dataset.who === key) img.src = ch.bust; });
    }
    /* 얼굴 크기가 인물마다 달라서, 상반신 클로즈업은 조금 줄여 세운다 */
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    wrap.classList.add("on");
    wrap.dataset.who = key;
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
    const stg = $("stage");
    if (stg) stg.classList.add("dlg-locked"); /* 대사 중 — 장면의 핫스팟·버튼·화살표에 포인터가 닿지 않게 */
    const tools = $("dlgTools"); if (tools) tools.hidden = false;
    $("guideFab").classList.remove("on");
    relayout();
  }
  /* 대화 로그 패널 — 대사창이 닫히면 함께 닫고(대사 위에 떠 있던 판이 남지 않게),
     대사가 넘어가는 동안 열려 있으면 목록도 바로 따라 갱신한다. */
  function renderDialogueLog() {
    const list = $("dlgLogList"); if (!list) return;
    list.innerHTML = dialogueState.log.length
      ? dialogueState.log.map((l) => `<div class="dlg-log-item"><b>${esc(nameFor(l))}</b><span>${esc(l.text)}</span></div>`).join("")
      : '<div class="dlg-log-item dim">아직 기록이 없습니다.</div>';
    list.scrollTop = list.scrollHeight;
  }
  function setDialogueLogOpen(open) {
    const box = $("dlgLog"), btn = $("dlgLogBtn");
    if (!box) return;
    if (open) renderDialogueLog();
    box.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", String(!!open));
    /* 닫을 때 초점이 패널 안에 있었으면 대화 도구의 '기록' 버튼으로 돌려놓는다 */
    if (!open && box.contains(document.activeElement) && btn && $("dlgTools") && !$("dlgTools").hidden) btn.focus();
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
    const stg = $("stage");
    if (stg) stg.classList.remove("dlg-locked");
    const tools = $("dlgTools"); if (tools) tools.hidden = true;
    setDialogueLogOpen(false);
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
    /* 기록은 실제로 보여 준 대사만 — 말하기 전에 줄을 미리 쌓으면 로그가 다음 대사를 미리 보여 준다 */
    if (!dialogueState.replay) {
      dialogueState.log.push({ who: line.who, text: line.text || "" });
      if (dialogueState.log.length > 200) dialogueState.log.shift();
    }
    const logBox = $("dlgLog");
    if (logBox && !logBox.hidden) renderDialogueLog();
    $("dlgName").textContent = nameFor(line);
    const live = $("dlgLive"); if (live) live.textContent = nameFor(line) + ": " + (line.text || "");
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
    /* 대사와 같은 규칙 — 화자가 플레이어("you")면 세운 이름으로, 그림은 주인공 반신으로 */
    const key = who === "you" ? (GAME.meta.hero || "") : who;
    const ch = GAME.characters[key];
    const name = who === "you"
      ? (state.name || (ch ? ch.name : "나"))
      : (ch ? ch.name : "룬의 목소리");
    const img = ch && ch.img
      ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>`
      : `<span class="fb-mono" aria-hidden="true">${esc((name || "?").slice(0, 1))}</span>`;
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(":scope > .fb");
    if (el) el.remove();
    container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
    const fb = container.querySelector(":scope > .fb");
    /* 부드러운 스크롤로 시트가 흘러가면 그 사이 누른 클릭이 다른 곳에 떨어진다 — 바로 옮긴다 */
    if (fb) fb.scrollIntoView({ block: "nearest" });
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
    /* 지연 잠금은 예약만 해 두고, 그 사이에 맞히거나 퍼즐을 닫으면 취소한다 */
    if (hot) {
      cancelBriefLock();
      briefLock.timer = setTimeout(() => lockBriefly($("puzzleBody")), 1400);
    }
  }
  function resetStreak(room) {
    if (!room) return;
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    cancelBriefLock();
  }
  /* 예약된 잠금 취소 — 퍼즐 완료·모달 닫기·새 퍼즐 열기에서 부른다.
     취소하지 않으면 맞힌 뒤에 잠금이 뒤늦게 걸리거나, 다음 퍼즐의 #puzzleBody에
     .locked(pointer-events:none)가 남아 입력이 통째로 막힌다. */
  function cancelBriefLock() {
    clearTimeout(briefLock.timer);
    briefLock.timer = 0;
    clearInterval(briefLock.tick);
    briefLock.tick = 0;
    const body = $("puzzleBody");
    if (briefLock.wrap && briefLock.wrap.isConnected) briefLock.wrap.remove();
    briefLock.wrap = null;
    if (body) {
      body.classList.remove("locked");
      const w = body.querySelector(".pz-lock");
      if (w) w.remove();
    }
  }
  /* 연속 오답 잠금 — 4초 뒤에 스스로 풀린다 */
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (bodyEl.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = '<div class="pz-lock-box"><b>잠깐 멈춘다</b>'
      + '<span>같은 자리에서 세 번 틀렸다. <em>4</em>초 뒤에 다시 열린다.</span></div>';
    bodyEl.appendChild(wrap);
    bodyEl.classList.add("locked");
    briefLock.wrap = wrap;
    const em = wrap.querySelector("em");
    let left = 4;
    clearInterval(briefLock.tick);
    briefLock.tick = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) {
        clearInterval(briefLock.tick);
        briefLock.tick = 0;
        wrap.remove();
        bodyEl.classList.remove("locked");
        if (briefLock.wrap === wrap) briefLock.wrap = null;
      }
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
    const _pbody = $("puzzleBody");
    cancelBriefLock();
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
        : [{ who: "jeongsik", text: "아직 주변을 다 살펴보지 않았습니다. 단서부터 확인하죠." }]);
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

    /* 현장에서 확인한 핵심 단서를 장치 앞에서 다시 볼 수 있게 모아 두기.
       found 문장은 단서 이름으로 시작하는 경우가 많아(예: “거울 벽 — …”), 이름 칸과
       같은 말이 두 번 찍히지 않게 이름 부분을 덜어 내고 본문만 보여 준다. */
    const clueRest = (h) => {
      const f = String(h.found || "");
      if (!f) return "";
      const sep = f.search(/\s+[—–-]\s+/);
      const lead = sep >= 0 ? f.slice(0, sep) : f;
      const rest = sep >= 0 ? f.slice(sep).replace(/^\s+[—–-]\s+/, "") : "";
      const norm = (s) => String(s || "").replace(/°/g, "도").replace(/\s+/g, "");
      const lab = norm(h.label);
      const leadN = norm(lead);
      const tokens = lead.split(/\s+/).filter(Boolean);
      const dup = !!leadN && (lab.includes(leadN) || leadN.includes(lab)
        || (tokens.length > 1 && tokens.every((t) => lab.includes(norm(t)))));
      return dup && rest ? rest : f;
    };
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      const board = document.createElement("div");
      board.className = "clue-board";
      board.innerHTML = `<div class="cb-head">현장에서 확인한 단서<span>${foundClues.length}</span></div>`
        + foundClues.map((h) => `<div class="cb-item"><b>${esc(h.label)}</b><span>${esc(clueRest(h))}</span></div>`).join("");
      body.appendChild(board);
    }

    if (pz.type === "construct" && !hasItem("compass")) {
      body.insertAdjacentHTML("beforeend", "<p class=\"puzzle-question\">컴퍼스가 없어 작도를 시작할 수 없습니다. 빛줄기 복도에서 컴퍼스를 먼저 챙기세요.</p>");
      openModal("puzzleModal");
      return;
    }
    const render = {
      choice: renderChoice,
      fields: renderFields,
      multi: renderMulti,
      cards: renderCards,
      panbalance: renderPanBalance,
      coordgrid: renderCoordGrid,
      graphmatch: renderGraphMatch,
      graphread: renderGraphRead,
      mirror: renderMirror,
      construct: renderConstruct,
      congruence: renderCongruence,
      final: renderFinal,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 봉인은 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    clearFeedback();
    cancelBriefLock();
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
    ok.textContent = "봉인이 열렸다";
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
          resetStreak(room);
          setTimeout(done, 520);
        } else {
          /* 선택지 연타로 오답이 여러 번 쌓이지 않게 1.4초 쉼 */
          if (wrongBusy) return;
          wrongBusy = true;
          b.classList.add("bad");
          b.querySelector(".opt-mark").textContent = "×";
          bad(room, opt.who, opt.feedback, body);
          setTimeout(() => { wrongBusy = false; b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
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
      input.maxLength = (f.width || 6) + 3; /* 분수(1/2)까지 들어가게 여유 */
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
          /* 거울·작도·합동 기믹은 입력 칸 상자(.gm-fields)와 검산 버튼 줄이 형제라
             container 안에서만 찾으면 Enter가 아무 일도 하지 않는다 — 퍼즐 몸통까지 올려 찾는다 */
          const root = container.closest ? (container.closest("#puzzleBody") || container) : container;
          const b = container.querySelector(".puzzle-actions .btn-primary")
            || root.querySelector(".puzzle-actions .btn-primary");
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
    guide.textContent = "숫자만 적으세요 · 단위(m·도)는 빼고 · 분수는 1/2처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각 숫자·유니코드 빼기표를 일반 숫자로 바꾸고, 숫자·소수점·앞자리 - ·분수 / 만 남긴다 */
  function cleanNumText(raw, decimalAllowed) {
    let v = String(raw == null ? "" : raw)
      .replace(/[−–—－]/g, "-")
      .replace(/[／⁄]/g, "/")
      .replace(/[，]/g, ",")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．]/g, ".");
    v = v.replace(decimalAllowed ? /[^0-9.\-\/]/g : /[^0-9\-\/]/g, "");
    const neg = v.trim().startsWith("-");
    v = v.replace(/-/g, "");
    const parts = v.split("/");
    if (parts.length > 2) v = parts[0] + "/" + parts.slice(1).join("");
    return (neg ? "-" : "") + v;
  }
  /* 적힌 값을 수로 읽는다 — "8", "0.5", "1/2"(=0.5), "１２" */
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
  /* 짚은 칸을 바로잡아 준다 — 오답 뒤에 입력칸을 찾아 헤매지 않고, 한 번 치면 덮어써진다 */
  function fieldInputs(container) {
    const roots = [container, document.getElementById("puzzleBody"), document.querySelector("#puzzleModal.open"), document];
    for (const r of roots) {
      if (!r || !r.querySelectorAll) continue;
      const list = [...r.querySelectorAll("input[data-key]")].filter((i) => i.offsetParent !== null);
      if (list.length) return list;
    }
    return [];
  }
  /* 틀린 칸을 한 번 붉게 깜빡여 준다 — 글자만 바뀌어 어느 칸이 문제인지 헤매지 않게 */
  function flashField(inp) {
    if (!inp || !inp.classList) return;
    inp.classList.remove("wrong-flash");
    void inp.offsetWidth;
    inp.classList.add("wrong-flash");
    clearTimeout(inp._flashTimer);
    inp._flashTimer = setTimeout(() => inp.classList.remove("wrong-flash"), 950);
  }
  function flashAttn(el) {
    if (!el || !el.classList) return;
    el.classList.remove("attn");
    void el.offsetWidth;
    el.classList.add("attn");
    clearTimeout(el._attnTimer);
    el._attnTimer = setTimeout(() => el.classList.remove("attn"), 1100);
  }
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    if (noAutoInputFocus()) return; /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않는다 */
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = fieldInputs(container).find((i) => i.dataset.key === f.key);
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
    flashField(inp);
  }
  function focusEmptyField(container) {
    if (noAutoInputFocus()) return;
    const inps = fieldInputs(container);
    if (!inps.length) return;
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    try { empty.focus({ preventScroll: true }); empty.select(); } catch (e) { try { empty.focus(); } catch (e2) {} }
    flashField(empty);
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
        setFeedback(body, "jeongsik", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, body); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "jeongsik", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, body);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      resetStreak(room);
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
    let wrongBusy = false;
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    function renderStep() {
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
          if (btn.disabled) return;
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "jeongsik", "빈칸을 채워.");
            focusEmptyField(document); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            focusWrongField(document, step.fields, vals); return;
          }
          good();
          resetStreak(room);
          btn.disabled = true;   /* 연타로 두 단계를 건너뛰지 않게 */
          markStep(idx, true);
          idx++;
          setTimeout(renderStep, 380);
        });
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        step.options.forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            if (list.dataset.done === "1") return;
            if (opt.ok) {
              list.dataset.done = "1";
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              good();
              resetStreak(room);
              markStep(idx, true);
              idx++;
              setTimeout(renderStep, 420);
            } else {
              if (wrongBusy) return;
              wrongBusy = true;
              b.classList.add("bad");
              b.querySelector(".opt-mark").textContent = "×";
              setTimeout(() => {
                wrongBusy = false;
                b.classList.remove("bad");
                if (b.querySelector(".opt-mark")) b.querySelector(".opt-mark").textContent = "◇";
              }, 1400);
              bad(room, opt.who, opt.feedback, fbBox);
            }
          });
          list.appendChild(b);
        });
      }
      /* 키보드로 맞혀 다음 단계로 넘어갈 때 초점이 body로 튀지 않게 첫 조작 칸으로 이어 준다.
         마우스·터치 조작 때는 옮기지 않는다(모바일 가상 키보드가 저절로 올라오지 않게) */
      if (kbMode && $("puzzleModal").classList.contains("open")) {
        const nxt = stepWrap.querySelector('input[data-key]:not([disabled]), .opt:not([disabled])');
        if (nxt) setTimeout(() => { try { nxt.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 30);
      }
    }
    renderStep();
  }

    /* ───────────────────────── 퍼즐: cards (문장 카드 조립) ───────────────────────── */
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

    function renderRound() {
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

      const eq = document.createElement("div");
      eq.className = "wc-preview";
      stageBox.appendChild(eq);

      function paint() {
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
            paint();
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
            paint();
          });
          tray.appendChild(b);
        });
        const built = placed.filter(Boolean).join(" ");
        eq.innerHTML = built
          ? `<span class="wc-eq">${esc(built)}</span>`
          : '<span class="wc-eq dim">아직 아무것도 놓지 않았습니다</span>';
      }
      paint();

      const controls = document.createElement("div");
      controls.className = "puzzle-controls";
      const resetBtn = ghostButton("처음부터");
      const btn = submitButton("식 세우기");
      controls.appendChild(resetBtn);
      controls.appendChild(btn);
      stageBox.appendChild(controls);

      resetBtn.addEventListener("click", () => { Sound.sfx.click(); renderRound(); });
      btn.addEventListener("click", () => {
        if (placed.some((t) => !t)) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "빈 칸이 있어. 타일을 다 놓아야 해.");
          return;
        }
        if (placed.join("|") === r.answer.join("|")) {
          btn.disabled = true;
          resetBtn.disabled = true;
          good();
          resetStreak(room);
          idx++;
          setTimeout(renderRound, 620);
          return;
        }
        let trap = r.wrongAll || pz.wrong;
        if (r.answer.indexOf("(") >= 0 && placed.indexOf("(") < 0 && r.wrongNoParen) trap = r.wrongNoParen;
        else if (r.wrongOrder && placed[0] !== r.answer[0]) trap = r.wrongOrder;
        bad(room, trap.who, trap.text, fbBox);
      });
    }
    renderRound();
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

    function isLevel() { return leftOps.join("|") === rightOps.join("|"); }
    function tilt() {
      if (isLevel()) return 0;
      return leftOps.length > rightOps.length ? -7 : 7;
    }
    function chips(side) {
      let html = "";
      for (let i = 0; i < side.x; i++) html += '<span class="pb-chip x">x</span>';
      if (side.num !== 0) html += `<span class="pb-chip num">${side.num}</span>`;
      if (!html) html = '<span class="pb-chip empty">비어 있음</span>';
      return html;
    }
    function paint() {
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
        <p class="pb-note${lv ? " on" : ""}">${lv
          ? "저울이 수평입니다. 양변이 같습니다."
          : "저울이 기울었습니다. 양변에 같은 조작을 하지 않았습니다."}</p>`;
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
    }
    function applyOp(sideName, op, btn) {
      if (solved) return;
      const side = sideName === "left" ? left : right;
      const ops = sideName === "left" ? leftOps : rightOps;
      if (op === "÷2") {
        if (side.x % 2 !== 0 || side.num % 2 !== 0) {
          bad(room, "jeongsik", side.num % 2 !== 0
            ? "…지금 나누면 수가 깨져. 먼저 3을 덜어내."
            : "…x가 홀수라 나눌 수 없어. 양쪽에서 3을 먼저 빼.", fbBox);
          return;
        }
        side.x /= 2;
        side.num /= 2;
        ops.push("÷2");
      } else {
        const k = Number(String(op).replace(/[^0-9]/g, ""));
        if (side.num < k) {
          bad(room, "jeongsik", `…그쪽에는 ${k}을 뺄 수가 없어. 있는 만큼만 뺄 수 있어.`, fbBox);
          return;
        }
        side.num -= k;
        ops.push("−" + k);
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
    fallback.innerHTML = '<label class="inline-num">양변 조작 <input type="text" inputmode="text" maxlength="16" placeholder="예: -3, ÷2" aria-label="양변에 할 조작"></label>';
    const fbBtn = ghostButton("양변에 그대로");
    fallback.appendChild(fbBtn);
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
      clearFeedback();
      paint();
    });
    fbBtn.addEventListener("click", () => {
      if (solved) return;
      const inp = fallback.querySelector("input");
      const raw = (inp.value || "").replace(/−/g, "-").split(/[,\s]+/).filter(Boolean);
      if (!raw.length) {
        setFeedback(fbBox, "jeongsik", "양변에 할 조작을 적어. 예: -3, ÷2");
        return;
      }
      for (const tok of raw) {
        if (/^[÷/]2$/.test(tok)) {
          if (left.x % 2 || left.num % 2 || right.num % 2) {
            setFeedback(fbBox, "jeongsik", "…지금 나누면 수가 깨져. 먼저 3을 양쪽에서 빼.");
            return;
          }
          left.x /= 2; left.num /= 2; right.num /= 2;
          leftOps.push("÷2"); rightOps.push("÷2");
        } else if (/^-\d+$/.test(tok)) {
          const k = Number(tok.slice(1));
          if (left.num < k || right.num < k) {
            setFeedback(fbBox, "jeongsik", `…양쪽에 ${k}이 있어야 뺄 수 있어.`);
            return;
          }
          left.num -= k; right.num -= k;
          leftOps.push("−" + k); rightOps.push("−" + k);
        } else {
          setFeedback(fbBox, "jeongsik", "‘-3’이나 ‘÷2’처럼 적어. 양변에 같은 조작만 할 수 있어.");
          return;
        }
      }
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
          setFeedback(fbBox, "jeongsik", "x의 값을 적어 줘.");
          return;
        }
        if (!numEq(vals.x, pz.target)) {
          bad(room, pz.wrongX.who, pz.wrongX.text, fbBox);
          return;
        }
        b2.disabled = true;
        controls.querySelectorAll("button").forEach((b) => (b.disabled = true));
        fallback.querySelectorAll("button").forEach((b) => (b.disabled = true));
        good();
        resetStreak(room);
        done();
      });
      answerBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    paint();
  }


  /* ───────────────────────── 퍼즐: final ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    let relation = null;
    let relationList = null;
    if (pz.pick) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.pick.prompt;
      body.appendChild(q);
      relationList = document.createElement("div");
      relationList.className = "opt-list relation-list";
      body.appendChild(relationList);
      pz.pick.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt relation-opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span class="rel-text">${esc(opt.text)}</span>`;
        if (opt.draw) b.appendChild(miniGraph({ curve: opt.draw, xmax: 6, ymax: 12 }, 118, 80));
        b.addEventListener("click", () => {
          if (relation && relation.ok) return;
          relationList.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
          b.classList.add("picked");
          relation = opt;
          Sound.sfx.click();
        });
        relationList.appendChild(b);
      });
    }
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
      if (pz.pick) {
        if (!relation) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "관계를 먼저 골라. 셋 중 하나야.");
          return;
        }
        if (!relation.ok) {
          bad(room, relation.who, relation.feedback, fbBox);
          relationList.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
          relation = null;
          return;
        }
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "값부터. 두 칸을 다 채워.");
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      if (!picked) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "마지막 글자를 아직 고르지 않았어.");
        return;
      }
      if (!picked.ok) {
        bad(room, picked.who, picked.feedback, fbBox);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null;
        return;
      }
      if (!writerPicked) {
        list.querySelectorAll(".opt").forEach((x) => (x.disabled = true));
        showWriter();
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
            resetStreak(room);
            btn.disabled = true;
            setTimeout(done, 620);
          } else {
            bad(room, w.who, w.feedback, fbBox);
          }
        });
        wl.appendChild(b);
      });
      writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ═══════════════════════════ EP04 계열 격자·그래프 기믹(재사용) ═══════════════════════════ */
  const SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function fmtNum(v) {
    const r = Math.round(v * 100) / 100;
    return String(r);
  }
  function plotScale(cfg, W, H, pad) {
    const px = (x) => pad.l + ((x - cfg.xmin) / (cfg.xmax - cfg.xmin)) * (W - pad.l - pad.r);
    const py = (y) => H - pad.b - ((y - cfg.ymin) / (cfg.ymax - cfg.ymin)) * (H - pad.t - pad.b);
    return { px, py };
  }
  function drawAxes(svg, cfg, W, H, pad) {
    const { px, py } = plotScale(cfg, W, H, pad);
    const spanX = cfg.xmax - cfg.xmin;
    const step = spanX > 14 ? 2 : 1;
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 && x !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(x), y1: py(cfg.ymin), x2: px(x), y2: py(cfg.ymax), class: "cg-grid" + (x === 0 ? " axis" : "") }));
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % step !== 0 && y !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(cfg.xmin), y1: py(y), x2: px(cfg.xmax), y2: py(y), class: "cg-grid" + (y === 0 ? " axis" : "") }));
    }
    const yBase = cfg.ymin <= 0 && cfg.ymax >= 0 ? py(0) : py(cfg.ymin);
    const xBase = cfg.xmin <= 0 && cfg.xmax >= 0 ? px(0) : px(cfg.xmin);
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 || x === 0) continue;
      const t = svgEl("text", { x: px(x), y: Math.min(H - 6, yBase + 12), class: "cg-tick" });
      t.textContent = x;
      svg.appendChild(t);
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % step !== 0 || y === 0) continue;
      const t = svgEl("text", { x: Math.max(9, xBase - 6), y: py(y) + 3, class: "cg-tick", "text-anchor": "end" });
      t.textContent = y;
      svg.appendChild(t);
    }
    const o = svgEl("text", { x: xBase + 3, y: yBase + 11, class: "cg-tick origin" });
    o.textContent = "O";
    svg.appendChild(o);
  }
  function curvePoints(spec, xmin, xmax) {
    const pts = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const x = xmin + (xmax - xmin) * i / n;
      if (spec.kind === "hyperbola") {
        if (Math.abs(x) < 1e-6) continue;
        pts.push([x, spec.k / x]);
      } else {
        pts.push([x, spec.m * x + (spec.b || 0)]);
      }
    }
    return pts;
  }
  function curvePath(spec, cfg, px, py) {
    const pts = curvePoints(spec, cfg.xmin, cfg.xmax)
      .filter(([x, y]) => y >= cfg.ymin - 0.4 && y <= cfg.ymax + 0.4);
    let d = "";
    let pen = false;
    pts.forEach(([x, y]) => {
      d += (pen ? " L " : " M ") + px(x).toFixed(1) + " " + py(y).toFixed(1);
      pen = true;
    });
    return d.trim();
  }
  function miniGraph(spec, w, h) {
    const W = w || 150, H = h || 104, pad = { l: 12, r: 6, t: 8, b: 12 };
    const cfg = { xmin: 0, xmax: spec.xmax || 6, ymin: 0, ymax: spec.ymax || 6 };
    const { px, py } = plotScale(cfg, W, H, pad);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "mini-graph", "aria-hidden": "true" });
    svg.appendChild(svgEl("line", { x1: px(0), y1: py(0), x2: px(cfg.xmax), y2: py(0), class: "mg-axis" }));
    svg.appendChild(svgEl("line", { x1: px(0), y1: py(0), x2: px(0), y2: py(cfg.ymax), class: "mg-axis" }));
    let d = "";
    if (spec.points) {
      spec.points.forEach(([x, y], i) => { d += (i ? " L " : "M ") + px(x).toFixed(1) + " " + py(y).toFixed(1); });
    } else if (spec.curve) {
      d = curvePath(spec.curve, cfg, px, py);
    }
    if (d) svg.appendChild(svgEl("path", { d, class: "mg-line" }));
    if (spec.points) {
      spec.points.forEach(([x, y]) => svg.appendChild(svgEl("circle", { cx: px(x), cy: py(y), r: 2.3, class: "mg-dot" })));
    }
    return svg;
  }

  /* ───────────────────────── 퍼즐: coordgrid (격자 지도 클릭 · 항로 교점) ───────────────────────── */
  function renderCoordGrid(body, pz, room, done) {
    const g = pz.grid;
    const isPick = !!(pz.dots && pz.dots.length);
    const W = 380, H = 322, pad = { l: 30, r: 15, t: 14, b: 30 };
    const { px, py } = plotScale(g, W, H, pad);
    const stage = document.createElement("div");
    stage.className = "cg-stage";
    body.appendChild(stage);
    const fbBox = feedbackHost(body);

    if (!isPick && pz.targets) {
      const bar = document.createElement("div");
      bar.className = "cg-targets";
      pz.targets.forEach((t, i) => {
        const c = document.createElement("span");
        c.className = "cg-target";
        c.dataset.i = i;
        c.innerHTML = `<b>${esc(t.label)}</b><i>(${t.x}, ${t.y})</i>`;
        bar.appendChild(c);
      });
      stage.appendChild(bar);
    }
    if (isPick && pz.curves) {
      const legend = document.createElement("div");
      legend.className = "cg-legend";
      legend.innerHTML = pz.curves.map((c) => `<span><i class="cg-key ${c.kind}"></i>${esc(c.label || "")}</span>`).join("");
      stage.appendChild(legend);
    }

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "cg-svg", role: "img", "aria-label": "좌표평면 격자" });
    stage.appendChild(svg);
    drawAxes(svg, g, W, H, pad);
    (pz.curves || []).forEach((c) => {
      svg.appendChild(svgEl("path", { d: curvePath(c, g, px, py), class: "cg-curve " + c.kind }));
    });

    const placed = [];
    const marker = svgEl("g", { class: "cg-boat", visibility: "hidden" });
    marker.appendChild(svgEl("circle", { r: 9, class: "cg-boat-glow" }));
    marker.appendChild(svgEl("path", { d: "M -7 5 L 0 -8 L 7 5 Z", class: "cg-boat-hull" }));
    svg.appendChild(marker);

    const dots = [];
    if (isPick) {
      pz.dots.forEach((d, i) => {
        const hit = svgEl("circle", { cx: px(d.x), cy: py(d.y), r: 13, class: "cg-dot-hit", "data-i": i });
        const dot = svgEl("circle", { cx: px(d.x), cy: py(d.y), r: 5, class: "cg-dot" });
        svg.appendChild(hit);
        svg.appendChild(dot);
        dots.push({ d, hit, dot });
      });
    }

    let sel = null;
    let pickIdx = null;
    let cur = 0;
    let afterIdx = 0;
    let finished = false;

    const read = document.createElement("div");
    read.className = "cg-read";
    read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요</span>";
    stage.appendChild(read);

    const controls = document.createElement("div");
    controls.className = "cg-controls";
    const fallback = document.createElement("div");
    fallback.className = "cg-fallback";
    if (!isPick) {
      fallback.innerHTML = '<span class="dim">직접 입력</span><label>x <input type="text" inputmode="numeric" maxlength="3" aria-label="x 좌표"></label><label>y <input type="text" inputmode="numeric" maxlength="3" aria-label="y 좌표"></label>';
    }
    const btn = submitButton(isPick ? "이 점 찍기" : "이 좌표에 찍기");
    controls.appendChild(btn);
    stage.appendChild(controls);
    if (!isPick) stage.appendChild(fallback);

    function paintRead() {
      if (isPick) {
        if (pickIdx == null) { read.innerHTML = "<span class=\"dim\">점을 하나 고르세요</span>"; return; }
        const d = pz.dots[pickIdx];
        read.innerHTML = `고른 점 <b>(${d.x}, ${d.y})</b>`;
        return;
      }
      if (!sel) { read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요</span>"; return; }
      read.innerHTML = `찍을 자리 <b>(${sel.x}, ${sel.y})</b>`;
    }
    function paintTargets() {
      if (!pz.targets) return;
      stage.querySelectorAll(".cg-target").forEach((c, i) => {
        c.classList.toggle("done", i < cur);
        c.classList.toggle("now", i === cur && !finished);
      });
    }
    function nearest(cx, cy) {
      const x = Math.round(g.xmin + ((cx - pad.l) / (W - pad.l - pad.r)) * (g.xmax - g.xmin));
      const y = Math.round(g.ymin + ((H - pad.b - cy) / (H - pad.t - pad.b)) * (g.ymax - g.ymin));
      return { x: Math.max(g.xmin, Math.min(g.xmax, x)), y: Math.max(g.ymin, Math.min(g.ymax, y)) };
    }
    function moveBoat(pt) {
      marker.setAttribute("transform", `translate(${px(pt.x)},${py(pt.y)})`);
      marker.setAttribute("visibility", "visible");
    }
    svg.addEventListener("click", (e) => {
      if (finished) return;
      const hitDot = e.target.closest && e.target.closest(".cg-dot-hit");
      if (isPick && hitDot) {
        pickIdx = Number(hitDot.dataset.i);
        dots.forEach((o, i) => o.dot.classList.toggle("sel", i === pickIdx));
        Sound.sfx.click();
        clearFeedback();
        paintRead();
        return;
      }
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const p = svg.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      const loc = p.matrixTransform(ctm.inverse());
      sel = nearest(loc.x, loc.y);
      Sound.sfx.click();
      clearFeedback();
      moveBoat(sel);
      paintRead();
    });

    function placeTarget(t) {
      const c = svgEl("circle", { cx: px(t.x), cy: py(t.y), r: 5.5, class: "cg-placed" });
      svg.appendChild(c);
      const lab = svgEl("text", { x: px(t.x) + 8, y: py(t.y) - 7, class: "cg-placed-label" });
      lab.textContent = t.label;
      svg.appendChild(lab);
      placed.push(t);
      const chip = stage.querySelector(`.cg-target[data-i="${cur}"]`);
      if (chip) chip.classList.add("done");
      cur += 1;
      paintTargets();
    }
    function showAfterChoice() {
      const q = pz.afterChoices[afterIdx];
      if (!q) {
        finished = true;
        stage.querySelectorAll("button").forEach((b) => (b.disabled = true));
        good();
        resetStreak(room);
        done();
        return;
      }
      const qEl = document.createElement("div");
      qEl.className = "cg-after";
      qEl.innerHTML = `<div class="puzzle-question small">${esc(q.prompt)}</div>`;
      const list = document.createElement("div");
      list.className = "opt-list compact";
      qEl.appendChild(list);
      q.options.forEach((opt) => {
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
            afterIdx += 1;
            setTimeout(() => {
              qEl.remove();
              showAfterChoice();
            }, 420);
          } else {
            bad(room, opt.who, opt.feedback, fbBox);
          }
        });
        list.appendChild(b);
      });
      stage.appendChild(qEl);
      qEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (finished) return;
      if (isPick) {
        if (pickIdx == null) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "격자 위의 점을 하나 골라. 두 항로가 만나는 점.");
          return;
        }
        const d = pz.dots[pickIdx];
        if (d.ok) {
          const hit = dots[pickIdx];
          hit.dot.classList.add("ok");
          hit.dot.classList.remove("sel");
          moveBoat(d);
          good();
          resetStreak(room);
          showAfterChoice();
        } else {
          const fb = d.feedback || pz.pickHint;
          bad(room, fb.who, fb.text, fbBox);
          moveBoat(d);
        }
        return;
      }
      let pt = sel;
      const inputs = fallback.querySelectorAll("input");
      if (inputs[0] && inputs[1] && inputs[0].value.trim() !== "" && inputs[1].value.trim() !== "") {
        pt = { x: Number(inputs[0].value), y: Number(inputs[1].value) };
      }
      if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "찍을 자리를 격자에서 고르거나 x, y를 적어.");
        return;
      }
      sel = pt;
      moveBoat(pt);
      paintRead();
      const target = pz.targets[cur];
      if (!target) return;
      if (pt.x === target.x && pt.y === target.y) {
        placeTarget(target);
        Sound.sfx.pickup();
        clearFeedback();
        if (cur >= pz.targets.length) {
          if (pz.afterChoices && pz.afterChoices.length) {
            stage.querySelectorAll(".cg-controls, .cg-fallback").forEach((el) => (el.style.display = "none"));
            showAfterChoice();
          } else {
            finished = true;
            stage.querySelectorAll("button").forEach((b) => (b.disabled = true));
            done();
          }
        }
        return;
      }
      const swapped = pt.x === target.y && pt.y === target.x;
      if (swapped && pz.swapHint) {
        bad(room, pz.swapHint.who, pz.swapHint.text, fbBox);
        marker.classList.remove("spin");
        void marker.offsetWidth;
        marker.classList.add("spin");
        return;
      }
      const other = (pz.targets || []).find((t, i) => i !== cur && t.x === pt.x && t.y === pt.y);
      if (other) {
        bad(room, "jeongsik", `그 자리는 ${other.label}이야. 지금 찍을 곳은 ${target.label}.`, fbBox);
        return;
      }
      const hint = pz.emptyHint || { who: "jeongsik", text: "그 자리에는 섬이 없어. 좌표를 다시 읽어." };
      bad(room, hint.who, hint.text, fbBox);
      marker.classList.remove("spin");
      void marker.offsetWidth;
      marker.classList.add("spin");
    });

    paintTargets();
    paintRead();
  }

  /* ───────────────────────── 퍼즐: graphmatch (이야기 ↔ 그래프) ───────────────────────── */
  function renderGraphMatch(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "gm-wrap";
    body.appendChild(wrap);
    const left = document.createElement("div");
    left.className = "gm-col";
    const right = document.createElement("div");
    right.className = "gm-col";
    wrap.appendChild(left);
    wrap.appendChild(right);
    const h1 = document.createElement("div");
    h1.className = "gm-head";
    h1.textContent = "이야기 카드";
    left.appendChild(h1);
    const h2 = document.createElement("div");
    h2.className = "gm-head";
    h2.textContent = "항로 그래프 (가로 시간 · 세로 거리)";
    right.appendChild(h2);
    const fbBox = feedbackHost(body);

    let sel = null;
    let matched = 0;
    const storyEls = {};
    const graphEls = {};

    pz.stories.forEach((st, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gm-story";
      b.innerHTML = `<span class="gm-no">${i + 1}</span><span class="gm-text">${esc(st.text)}</span>`;
      b.addEventListener("click", () => {
        if (b.classList.contains("ok")) return;
        left.querySelectorAll(".gm-story").forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
        sel = st;
        Sound.sfx.click();
        clearFeedback();
      });
      storyEls[st.id] = b;
      left.appendChild(b);
    });
    pz.graphs.forEach((gr, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gm-graph";
      b.appendChild(miniGraph({ points: gr.points, xmax: 6, ymax: 6 }, 160, 112));
      b.addEventListener("click", () => {
        if (b.classList.contains("ok")) return;
        if (!sel) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "이야기 카드를 먼저 골라. 어떤 항해인지 알아야 짝을 찾지.");
          return;
        }
        if (pz.pairs[sel.id] === gr.id) {
          b.classList.add("ok");
          storyEls[sel.id].classList.add("ok");
          const s = sel;
          sel = null;
          matched += 1;
          good();
          resetStreak(room);
          clearFeedback();
          if (matched === pz.stories.length) showFields();
          else setFeedback(fbBox, "jeongsik", `‘${s.text}’ — 맞아. ${matched}/4.`);
        } else {
          const w = pz.wrong[sel.id] || pz.wrong.st1;
          bad(room, w.who, w.text, fbBox);
        }
      });
      graphEls[gr.id] = b;
      right.appendChild(b);
    });

    function showFields() {
      const note = document.createElement("div");
      note.className = "gm-solved";
      note.textContent = "네 항로를 모두 이었다. 이제 그래프에서 값을 읽어라.";
      body.appendChild(note);
      buildFields(body, pz.fields);
      const btn = submitButton("검산하기");
      actionsRow(body, btn);
      btn.addEventListener("click", () => {
        const vals = readFields(body);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "두 칸을 다 채워야 검산할 수 있어.");
          return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, "jeongsik", "그래프의 점을 다시 읽어. 세로 값이 거리야.", fbBox);
          return;
        }
        btn.disabled = true;
        good();
        resetStreak(room);
        done();
      });
      note.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ───────────────────────── 퍼즐: graphread (그래프 위 점 읽기) ───────────────────────── */
  function renderGraphRead(body, pz, room, done) {
    const W = 380, H = 300, pad = { l: 40, r: 16, t: 16, b: 34 };
    const cfg = { xmin: pz.xmin, xmax: pz.xmax, ymin: 0, ymax: pz.ymax };
    const { px, py } = plotScale(cfg, W, H, pad);
    const stage = document.createElement("div");
    stage.className = "gr-stage";
    body.appendChild(stage);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gr-svg", role: "img", "aria-label": "그래프" });
    stage.appendChild(svg);
    drawAxes(svg, cfg, W, H, pad);
    svg.appendChild(svgEl("path", { d: curvePath(pz.curve, cfg, px, py), class: "gr-curve" }));
    const xLab = svgEl("text", { x: W - 8, y: py(0) - 6, class: "gr-axis-label", "text-anchor": "end" });
    xLab.textContent = pz.axis.x;
    svg.appendChild(xLab);
    const yLab = svgEl("text", { x: px(cfg.xmin) + 4, y: 12, class: "gr-axis-label" });
    yLab.textContent = pz.axis.y;
    svg.appendChild(yLab);

    const marker = svgEl("g", { class: "gr-marker" });
    marker.appendChild(svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 0, class: "gr-guide" }));
    marker.appendChild(svgEl("circle", { r: 6, class: "gr-dot" }));
    svg.appendChild(marker);

    const ctrl = document.createElement("div");
    ctrl.className = "gr-ctrl";
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(pz.xmin);
    slider.max = String(pz.xmax);
    slider.step = String(pz.step || 1);
    slider.value = String(pz.xmin);
    slider.setAttribute("aria-label", "그래프 위의 x 값");
    const read = document.createElement("div");
    read.className = "gr-read";
    ctrl.appendChild(slider);
    ctrl.appendChild(read);
    stage.appendChild(ctrl);

    function fx(x) {
      return pz.curve.kind === "line" ? pz.curve.m * x + (pz.curve.b || 0) : pz.curve.k / x;
    }
    function paint() {
      const x = Number(slider.value);
      const y = fx(x);
      marker.setAttribute("transform", `translate(${px(x)},${py(y)})`);
      marker.firstChild.setAttribute("y2", String(py(0) - py(y)));
      read.innerHTML = `<b>x = ${fmtNum(x)}</b><span class="gr-arrow">→</span><b>y = ${fmtNum(y)}</b><span class="dim">${esc(pz.axis.y)}</span>`;
    }
    slider.addEventListener("input", () => { Sound.sfx.tick(); paint(); });
    paint();

    buildFields(body, pz.fields);
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    const fbBox = feedbackHost(body);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, "jeongsik", "손잡이를 움직여 점의 세로 값을 다시 읽어 봐.", fbBox);
        return;
      }
      btn.disabled = true;
      good();
      resetStreak(room);
      done();
    });
  }

  /* ═══════════════════════════ EP05 거울·작도·합동 기믹 ═══════════════════════════ */
  const D2R = Math.PI / 180;
  function gmPoint(c, deg, r) {
    return { x: c.x + Math.cos(deg * D2R) * r, y: c.y - Math.sin(deg * D2R) * r };
  }
  function gmArc(c, r, from, to) {
    const p1 = gmPoint(c, from, r);
    const p2 = gmPoint(c, to, r);
    const large = to - from > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  /* 손가락 화면에서도 누를 수 있게 — 보이는 점 위에 투명한 44px 원(gm-hit)을 겹쳐 둔다 */
  function gmPick(parent, x, y, r, label, onAct) {
    const g = svgEl("g", { class: "gm-pickgrp", tabindex: "0", role: "button", "aria-label": label });
    g.appendChild(svgEl("circle", { cx: x, cy: y, r: 25, class: "gm-hit" }));
    const dot = svgEl("circle", { cx: x, cy: y, r: r || 7.5, class: "gm-pick" });
    g.appendChild(dot);
    g.addEventListener("click", onAct);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onAct(); } });
    parent.appendChild(g);
    return { g, dot };
  }
  function gmStage(body, cls) {
    const el = document.createElement("div");
    el.className = "gm-stage " + (cls || "");
    body.appendChild(el);
    return el;
  }
  function gmDial(body, opts) {
    const row = document.createElement("div");
    row.className = "gm-dial";
    const label = document.createElement("span");
    label.className = "gm-val";
    row.appendChild(label);
    const minus = document.createElement("button");
    minus.type = "button"; minus.className = "gm-nudge"; minus.textContent = "−" + opts.step + "°";
    const range = document.createElement("input");
    range.type = "range";
    range.min = opts.min; range.max = opts.max; range.step = opts.step; range.value = opts.value;
    range.className = "gm-range";
    range.setAttribute("aria-label", opts.ariaLabel || "각도");
    const plus = document.createElement("button");
    plus.type = "button"; plus.className = "gm-nudge"; plus.textContent = "+" + opts.step + "°";
    const numWrap = document.createElement("label");
    numWrap.className = "gm-num";
    numWrap.innerHTML = '<span>직접 입력</span>';
    const num = document.createElement("input");
    num.type = "number";
    num.min = opts.min; num.max = opts.max; num.step = 1; num.value = opts.value;
    num.setAttribute("aria-label", (opts.ariaLabel || "각도") + " 직접 입력");
    numWrap.appendChild(num);
    row.appendChild(minus); row.appendChild(range); row.appendChild(plus); row.appendChild(numWrap);
    body.appendChild(row);
    return { row, label, range, num, minus, plus };
  }

  /* ───────────── 퍼즐: mirror (거울 각도) ───────────── */
  function renderMirror(body, pz, room, done) {
    const step = pz.step || 5;
    const min = pz.min == null ? 0 : pz.min;
    const max = pz.max == null ? 180 : pz.max;
    const target = pz.target;
    const incoming = pz.incoming == null ? target : pz.incoming;
    let value = Math.round((min + max) / 2);
    if (value === target) value = target + step <= max ? target + step : target - step;

    const W = 400, H = 268;
    const Rc = { x: 190, y: 168 };
    const ring = 108;
    const stage = gmStage(body, "mirror-stage");
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "두 평행선과 거울, 빛의 각도" });
    stage.appendChild(svg);

    [88, 168].forEach((y) => svg.appendChild(svgEl("line", { x1: 8, y1: y, x2: W - 8, y2: y, class: "gm-rail" })));
    svg.appendChild(svgEl("path", { d: gmArc(Rc, ring, 0, 180), class: "gm-ring" }));
    for (let a = 0; a <= 180; a += 5) {
      const long = a % 30 === 0;
      const p1 = gmPoint(Rc, a, ring - (long ? 10 : 5));
      const p2 = gmPoint(Rc, a, ring);
      svg.appendChild(svgEl("line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: "gm-tick" + (long ? " long" : "") }));
      if (long) {
        const t = gmPoint(Rc, a, ring - 22);
        const tx = svgEl("text", { x: t.x, y: t.y + 3, class: "gm-ticklabel", "text-anchor": "middle" });
        tx.textContent = a;
        svg.appendChild(tx);
      }
    }
    /* 들어온 빛 — 나가는 빛과 문을 사이에 두고 대칭이 되게 그린다.
       incoming 을 그대로 쓰면 보충각(35°/145°)일 때 들어온 빛과 문, 나가는 빛이
       한 방향에 겹쳐 보인다. */
    const inDeg = 180 - target;
    const in0 = gmPoint(Rc, inDeg, 150);
    svg.appendChild(svgEl("line", { x1: in0.x, y1: in0.y, x2: Rc.x, y2: Rc.y, class: "gm-beam in" }));
    const inLabel = document.createElement("div");
    inLabel.className = "gm-float in";
    inLabel.textContent = "들어온 각 " + incoming + (pz.unit || "도");
    inLabel.style.left = (in0.x / W * 100) + "%";
    inLabel.style.top = (Math.max(6, in0.y - 18) / H * 100) + "%";
    stage.appendChild(inLabel);

    /* 문 (목표 각) */
    const gateGroup = svgEl("g", { class: "gm-gate" });
    const dp = gmPoint(Rc, target, ring);
    const dq = gmPoint(Rc, target, ring + 16);
    gateGroup.appendChild(svgEl("line", { x1: dp.x, y1: dp.y, x2: dq.x, y2: dq.y, class: "gm-gate-line" }));
    gateGroup.appendChild(svgEl("circle", { cx: dq.x, cy: dq.y, r: 6.5, class: "gm-gate-dot" }));
    svg.appendChild(gateGroup);
    const gateLabel = document.createElement("div");
    gateLabel.className = "gm-float gate";
    gateLabel.textContent = "문";
    const gp = gmPoint(Rc, target, ring + 30);
    gateLabel.style.left = (gp.x / W * 100) + "%";
    gateLabel.style.top = (gp.y / H * 100) + "%";
    stage.appendChild(gateLabel);

    /* 거울 — 빛이 나가는 쪽 반대편에 세운다 */
    const mirror = svgEl("line", { class: "gm-mirror" });
    svg.appendChild(mirror);
    const beam = svgEl("line", { class: "gm-beam out" });
    svg.appendChild(beam);
    const endDot = svgEl("circle", { r: 3.4, class: "gm-beam-dot" });
    svg.appendChild(endDot);
    const angleMark = svgEl("path", { class: "gm-angmark" });
    svg.appendChild(angleMark);

    const dial = gmDial(body, { min, max, step: 1, value, ariaLabel: (pz.dialLabel || "거울 각도") });
    function paint() {
      const v = value;
      dial.label.innerHTML = `${esc(pz.dialLabel || "거울 각도")} <b>${v}${pz.unit || "도"}</b>`;
      dial.range.value = v;
      dial.num.value = v;
      /* 반사 법칙: 거울면은 들어온 빛 방향과 나가는 빛 방향의 이등분선(법선)에 수직이다.
         입사각과 반사각이 법선을 기준으로 같아지도록 거울면을 양쪽으로 그린다. */
      const surf = (inDeg + v) / 2 + 90;
      const m1 = gmPoint(Rc, surf, 46), m2 = gmPoint(Rc, surf + 180, 46);
      mirror.setAttribute("x1", m1.x.toFixed(1)); mirror.setAttribute("y1", m1.y.toFixed(1));
      mirror.setAttribute("x2", m2.x.toFixed(1)); mirror.setAttribute("y2", m2.y.toFixed(1));
      const e = gmPoint(Rc, v, ring);
      beam.setAttribute("x1", Rc.x); beam.setAttribute("y1", Rc.y);
      beam.setAttribute("x2", e.x.toFixed(1)); beam.setAttribute("y2", e.y.toFixed(1));
      endDot.setAttribute("cx", e.x.toFixed(1)); endDot.setAttribute("cy", e.y.toFixed(1));
      angleMark.setAttribute("d", gmArc(Rc, 46, 0, v));
      /* 정답 일치 표시는 제출 뒤에만 — 조작 중 실시간 판정으로 답이 새지 않게 한다 */
      dial.range.setAttribute("aria-valuetext", v + "도");
      svg.setAttribute("aria-label", `거울 ${v}도, 빛이 ${v}도 방향으로 나간다`);
    }
    function setValue(v) {
      /* 5° 눈금이지만 72°처럼 5의 배수가 아닌 각도도 맞출 수 있게 1° 단위로 움직인다 */
      value = Math.max(min, Math.min(max, Math.round(v)));
      paint();
      Sound.sfx.tick();
    }
    dial.range.addEventListener("input", () => setValue(Number(dial.range.value)));
    dial.num.addEventListener("input", () => {
      const v = Number(dial.num.value);
      if (isFinite(v)) { value = Math.max(min, Math.min(max, Math.round(v))); paint(); }
    });
    /* 버튼 라벨(−1°/+1°)과 실제 이동량을 맞춘다 — 72°처럼 5의 배수가 아닌 각도도 도달하게 */
    dial.minus.addEventListener("click", () => setValue(value - 1));
    dial.plus.addEventListener("click", () => setValue(value + 1));
    dial.row.querySelector(".gm-range").setAttribute("aria-valuetext", value + "도");
    paint();

    const fbBox = feedbackHost(body);
    let solvedMirror = false;
    const btn = submitButton("거울 세우기");
    actionsRow(body, btn);
    /* 각도를 직접 입력하고 Enter — 옆에 있는 '거울 세우기'를 누르지 않아도 제출 */
    dial.num.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); if (!btn.disabled) btn.click(); }
    });

    let fieldBox = null;
    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 500); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields.map((f) => Object.assign({}, f, { traps: f.traps })));
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      body.querySelectorAll(".gm-dial input, .gm-dial button").forEach((el) => (el.disabled = true));
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
      focusFirstField(fieldBox);
    }

    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      if (!solvedMirror) {
        if (Math.abs(value - target) > 0.001) {
          const trap = pz.traps && pz.traps[String(value)];
          if (trap) { bad(room, trap.who, trap.text, fbBox); }
          else bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          /* 거울 단계에는 아직 입력 칸이 없다 — 다이얼로 손을 돌려 보내 준다 */
          flashAttn(dial.row);
          if (!noAutoInputFocus()) { try { dial.num.focus({ preventScroll: true }); dial.num.select(); } catch (e) {} }
          return;
        }
        solvedMirror = true;
        good();
        resetStreak(room);
        btn.disabled = true;
        setTimeout(() => showFields(), 160);
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "값부터. 빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      btn.disabled = true;
      good();
      resetStreak(room);
      done();
    });
  }

  /* ───────────── 퍼즐: construct (컴퍼스·자 작도) ───────────── */
  function renderConstruct(body, pz, room, done) {
    const mode = pz.mode || "perp";
    const stage = gmStage(body, "construct-stage mode-" + mode);
    const W = 400, H = 280;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "컴퍼스 작도판" });
    stage.appendChild(svg);
    const fbBox = feedbackHost(body);
    const btn = submitButton(mode === "perp" ? "선 긋기" : "이등분선 긋기");
    actionsRow(body, btn);
    let uiDone = false;
    let fieldBox = null;

    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 520); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields);
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
      focusFirstField(fieldBox);
    }

    btn.addEventListener("click", () => {
      if (fieldBox) {
        const vals = readFields(body);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "빈칸을 다 채워.");
          focusEmptyField(document); return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          return;
        }
        btn.disabled = true;
        good();
        resetStreak(room);
        done();
        return;
      }
      if (uiDone) {
        /* 수직이등분선(perp)은 선을 그은 뒤에도 ③ 중점에서 기둥까지의 거리를 정해
           '기둥 세우기'를 눌러야 한다. 여기서 바로 칸을 열면 기둥 없이 "기둥이 섰다"로
           건너뛰게 되므로, 기둥 줄을 보여 주고 안내만 한다. */
        if (mode === "perp") {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongsik", "기둥을 아직 세우지 않았어. 중점에서 기둥까지의 거리를 정하고 ‘기둥 세우기’를 눌러.");
          const row = body.querySelector(".gm-dial");
          if (row) { try { row.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (err) {} }
          return;
        }
        showFields(); return;
      }
      Sound.sfx.wrong();
      setFeedback(fbBox, pz.wrong.who, pz.wrong.text);
    });

    if (mode === "perp") return buildPerp();
    return buildBisector();

    /* ── 수직이등분선 ── */
    function buildPerp() {
      const ab = pz.ab || 8;
      /* A·B를 조금 올려 두 원의 교점 두 개와 기둥이 그림 안에 모두 들어오게 한다 */
      const A = { x: 70, y: 170 }, B = { x: 330, y: 170 };
      const scale = (B.x - A.x) / ab;
      const mid = { x: (A.x + B.x) / 2, y: A.y };
      svg.appendChild(svgEl("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: "gm-base" }));
      svg.appendChild(svgEl("line", { x1: 18, y1: A.y, x2: W - 18, y2: A.y, class: "gm-ground" }));
      [[A, "A"], [B, "B"]].forEach(([p, t]) => {
        svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 5.5, class: "gm-node" }));
        const tx = svgEl("text", { x: p.x, y: p.y + 24, class: "gm-nodelabel", "text-anchor": "middle" });
        tx.textContent = t;
        svg.appendChild(tx);
      });
      const distLabel = svgEl("text", { x: mid.x, y: A.y - 10, class: "gm-nodelabel dim", "text-anchor": "middle" });
      distLabel.textContent = "AB = " + ab + " m";
      svg.appendChild(distLabel);

      const chips = document.createElement("div");
      chips.className = "gm-chips";
      chips.innerHTML = '<span class="gm-chip-label">컴퍼스 반지름</span>';
      body.insertBefore(chips, fbBox);
      const circG = svgEl("g", {});
      svg.appendChild(circG);
      const lineG = svgEl("g", {});
      svg.appendChild(lineG);
      const pillarG = svgEl("g", {});
      svg.appendChild(pillarG);

      const offsetRow = document.createElement("div");
      offsetRow.className = "gm-dial hidden";
      offsetRow.innerHTML = '<span class="gm-val">AB 중점에서 기둥까지 <b>0 m</b></span>'
        + '<input type="range" class="gm-range" min="0" max="' + (pz.maxOffset || 5) + '" step="1" value="0" aria-label="중점에서 기둥까지 거리">'
        + '<button type="button" class="gm-nudge gm-place">기둥 세우기</button>';
      body.insertBefore(offsetRow, fbBox);

      const radii = pz.radii || [3, 4, 5, 6];
      let chosen = null;
      let arcs = false;
      let lineDrawn = false;
      let pillar = null;
      radii.forEach((r) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "gm-chip";
        b.textContent = r + " m";
        b.addEventListener("click", () => {
          chosen = r;
          chips.querySelectorAll(".gm-chip").forEach((x) => x.classList.toggle("on", x === b));
          circG.innerHTML = "";
          lineG.innerHTML = "";
          pillarG.innerHTML = "";
          arcs = false; lineDrawn = false; pillar = null;
          offsetRow.classList.add("hidden");
          if (r * scale <= (B.x - A.x) / 2 + 0.001) {
            const msg = r * scale < (B.x - A.x) / 2
              ? "두 원이 만나지 않는다. 반지름이 AB의 절반(" + (ab / 2) + " m)보다 커야 해."
              : "두 원이 한 점에서만 스쳐. 교점이 하나면 선이 정해지지 않아.";
            Sound.sfx.wrong(); setFeedback(fbBox, "yerin", msg); /* 탐색 조작 — 오답 집계 제외 */
            return;
          }
          arcs = true;
          [[A, "A"], [B, "B"]].forEach(([p]) => {
            circG.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: (r * scale).toFixed(1), class: "gm-arc" }));
          });
          const dy = Math.sqrt(Math.pow(r * scale, 2) - Math.pow((B.x - A.x) / 2, 2));
          [-1, 1].forEach((sgn) => {
            const cy = A.y + sgn * dy;
            const hit = () => {
              if (!arcs || lineDrawn) return;
              lineDrawn = true;
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: Math.min(A.y - dy, A.y), x2: mid.x, y2: Math.max(A.y + dy, A.y), class: "gm-bisector" }));
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: A.y - 12, x2: mid.x, y2: A.y + 12, class: "gm-squaremark" }));
              offsetRow.classList.remove("hidden");
              /* 좁은 화면에서는 기둥 높이 줄의 '기둥 세우기' 버튼이 접혀 아래로 밀린다 — 새로 열린 줄을 보이게 끌어 올린다 */
              try { offsetRow.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
              Sound.sfx.pen();
              uiDone = true;
              toast("수직이등분선을 그었다 · 이 선 위의 점은 A, B에서 같은 거리", "good");
            };
            gmPick(circG, mid.x, cy, 7, "두 원의 교점", hit);
            const lb = svgEl("text", { x: mid.x + 12, y: cy - 8, class: "gm-nodelabel dim" });
            lb.textContent = "교점";
            circG.appendChild(lb);
          });
          Sound.sfx.pickup();
        });
        chips.appendChild(b);
      });

      const range = offsetRow.querySelector("input");
      const place = offsetRow.querySelector(".gm-place");
      const valLabel = offsetRow.querySelector(".gm-val");
      function paintPillar(d) {
        valLabel.innerHTML = "AB 중점에서 기둥까지 <b>" + d + " m</b>";
        pillarG.innerHTML = "";
        const py = A.y - d * scale;
        pillarG.appendChild(svgEl("line", { x1: A.x, y1: py, x2: B.x, y2: py, class: "gm-measure" }));
        pillarG.appendChild(svgEl("line", { x1: A.x, y1: A.y, x2: mid.x, y2: py, class: "gm-measure thin" }));
        pillarG.appendChild(svgEl("line", { x1: B.x, y1: B.y, x2: mid.x, y2: py, class: "gm-measure thin" }));
        pillarG.appendChild(svgEl("circle", { cx: mid.x, cy: py, r: 7.5, class: "gm-pillar" }));
        const t = svgEl("text", { x: mid.x + 14, y: py + 4, class: "gm-nodelabel" });
        const ap = Math.sqrt(Math.pow(ab / 2, 2) + d * d);
        t.textContent = "기둥"; /* AP 수치는 제출 전 누설이라 표시하지 않는다 */
        pillarG.appendChild(t);
      }
      range.addEventListener("input", () => { paintPillar(Number(range.value)); Sound.sfx.tick(); });
      place.addEventListener("click", () => {
        if (fieldBox) return;   /* 이미 기둥을 세웠다 — 두 번 눌러도 칸이 겹치지 않게 */
        if (!lineDrawn) { Sound.sfx.wrong(); setFeedback(fbBox, "jeongsik", "먼저 수직이등분선을 그어."); return; }
        const d = Number(range.value);
        if (d !== (pz.targetOffset || 3)) {
          const ap = Math.round(Math.sqrt(Math.pow(ab / 2, 2) + d * d) * 10) / 10;
          bad(room, "jeongsik", "그 자리는 아니야. AP와 BP가 같아지는 자리에 기둥이 서야 해. 직각삼각형의 두 변으로 검산해 봐.", fbBox);
          return;
        }
        pillar = d;
        good();
        resetStreak(room);
        showFields();
      });
      /* 반지름을 고르기 전에는 기둥을 그리지 않는다 (선 위에 엉뚱한 점이 미리 앉지 않게) */
    }

    /* ── 각의 이등분선 ── */
    function buildBisector() {
      const O = { x: 120, y: 220 };
      const P = { x: 120, y: 130 };
      const Q = { x: 210, y: 220 };
      const R2 = { x: 199, y: 141 };
      svg.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: O.x, y2: 70, class: "gm-base" }));
      svg.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: 330, y2: O.y, class: "gm-base" }));
      svg.appendChild(svgEl("path", { d: gmArc(O, 64, 0, 90), class: "gm-anglearc" }));
      const angLabel = svgEl("text", { x: O.x + 46, y: O.y - 46, class: "gm-nodelabel" });
      angLabel.textContent = (pz.angle || 90) + "°";
      svg.appendChild(angLabel);

      const order = ["O", "P", "Q", "R"];
      const names = { O: "꼭짓점 O", P: "P (윗변)", Q: "Q (오른변)", R: "교점 R" };
      const hint = { O: "꼭짓점 O에 컴퍼스를 둔다", P: "O를 중심으로 원을 그려 윗변과 만나는 점 P", Q: "같은 반지름으로 오른변과 만나는 점 Q", R: "P, Q를 중심으로 같은 반지름의 원을 그려 만나는 교점 R" };
      let idx = 0;
      const g = svgEl("g", {});
      svg.appendChild(g);
      const marks = {};
      const picks = {};
      [[O, "O"], [P, "P"], [Q, "Q"], [R2, "R"]].forEach(([p, key]) => {
        const lb = svgEl("text", { x: p.x + 12, y: p.y - 8, class: "gm-nodelabel" });
        lb.textContent = key;
        let c = null;
        const act = () => {
          if (idx >= order.length) {
            /* 이미 O→P→Q→R 순서를 다 지났다 — 헛클릭이 오답·함정으로 기록되지 않게 */
            toast("이미 작도를 마쳤다 · 검산하기를 눌러", "warn");
            return;
          }
          if (key === order[idx]) {
            marks[key] = true;
            if (c) c.classList.add("on");
            Sound.sfx.click();
            if (key === "P" || key === "Q") {
              g.appendChild(svgEl("circle", { cx: O.x, cy: O.y, r: Math.abs(O.y - P.y), class: "gm-arc thin" }));
            }
            if (key === "R") {
              g.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: R2.x, y2: R2.y, class: "gm-bisector" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 46, 0, 45), class: "gm-anglearc on" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 52, 45, 90), class: "gm-anglearc on" }));
              uiDone = true;
              toast("각의 이등분선을 그었다", "good");
            }
            idx += 1;
            if (hintEl) {
              hintEl.textContent = idx < order.length && hint[order[idx]]
                ? "다음 · " + hint[order[idx]]
                : "작도 완료 · 검산하기를 눌러 한 각을 확인합니다";
            }
          } else {
            Sound.sfx.wrong();
            setFeedback(fbBox, "jeongsik", "순서가 달라. " + hint[order[idx]] + "."); /* 탐색 조작 — 오답 집계 제외 */
          }
        };
        const pick = gmPick(svg, p.x, p.y, 8, names[key], act);
        c = pick.dot;
        picks[key] = pick;
        svg.appendChild(lb);
      });
      const hintEl = document.createElement("p");
      hintEl.className = "gm-hint";
      hintEl.textContent = "다음 · " + hint.O;
      body.insertBefore(hintEl, fbBox);
      btn.textContent = "검산하기";
    }
  }

  /* ───────────── 퍼즐: congruence (합동 판정 · 회전 포개기) ───────────── */
  function renderCongruence(body, pz, room, done) {
    const pairs = pz.pairs || [];
    let idx = 0;
    const W = 400, H = 232;
    const stage = gmStage(body, "congruence-stage");
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "두 삼각형과 회전 조각" });
    stage.appendChild(svg);
    const fbBox = feedbackHost(body);
    let rot = 40;   /* 5° 눈금에 맞춘 시작값 — 슬라이더와 숫자 표기가 어긋나지 않게 */
    let flipped = false; /* 뒤집기(반사)해도 합동 — 뒤집은 조각도 포개 볼 수 있다 */
    let judged = false;
    let aligned = false;
    let uiDone = false;
    let fieldBox = null;
    function rotAligned() { return rot <= 5 || rot >= 350; }

    const progRow = document.createElement("div");
    progRow.className = "gm-chips gm-pairbar";
    body.insertBefore(progRow, fbBox);

    const givenEl = document.createElement("p");
    givenEl.className = "gm-given";
    body.insertBefore(givenEl, fbBox);

    const dial = gmDial(body, { min: 0, max: 355, step: 5, value: rot, ariaLabel: "조각 회전" });
    dial.label.parentNode.querySelector(".gm-val");

    const verdictRow = document.createElement("div");
    verdictRow.className = "gm-verdicts";
    body.insertBefore(verdictRow, fbBox);
    body.insertBefore(dial.row, verdictRow);

    const btn = submitButton("검산하기");
    const actions = actionsRow(body, btn);
    /* 판정 단계에서는 검산 버튼을 숨긴다 — 판정 버튼을 가리지 않고 네 쌍 판정에 집중하게 */
    actions.style.display = "none";
    let state = "verdict";  /* verdict → fields → done */
    let verdictBusy = false;

    function triPoints(sides) {
      const [a, b, c] = sides;
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(Math.max(0.01, b * b - x * x));
      const k = 92 / Math.max(c, y);
      return {
        A: { x: 0, y: 0 }, B: { x: c * k, y: 0 }, C: { x: x * k, y: -y * k }, w: c * k,
      };
    }
    function polyPoints(p, ox, oy, rotDeg, flip) {
      const pts = [p.A, p.B, p.C];
      const cx0 = (pts[0].x + pts[1].x + pts[2].x) / 3;
      const cy0 = (pts[0].y + pts[1].y + pts[2].y) / 3;
      const r = rotDeg * D2R;
      const cos = Math.cos(r), sin = Math.sin(r);
      return pts.map((q) => {
        const dx = (q.x - cx0) * (flip ? -1 : 1), dy = q.y - cy0;
        return (ox + dx * cos - dy * sin).toFixed(1) + "," + (oy + dx * sin + dy * cos).toFixed(1);
      }).join(" ");
    }
    function paint() {
      const pair = pairs[idx];
      if (!pair) return;
      const s0 = triPoints(pair.sides);
      const pieceSides = pair.fits ? pair.sides : [pair.sides[0], pair.sides[1], pair.sides[2] + 1.6];
      const s1 = triPoints(pieceSides);
      svg.innerHTML = "";
      svg.appendChild(svgEl("polygon", { points: polyPoints(s0, 100, 132, 0), class: "gm-tri target" }));
      svg.appendChild(svgEl("polygon", { points: polyPoints(s1, 292, 132, rot, flipped), class: "gm-tri piece" + (judged && aligned ? (pair.fits ? " fit" : " off") : "") }));
      /* 돌려서 0도에 맞추면, 실제로 문의 조각 위에 포개 본 모습을 그려 준다 — 남는 자투리가 눈에 보이게 */
      if (aligned) {
        /* 판정 전에는 중립 색으로만 포개 보여 준다 — 맞는지는 스스로 판단하게 */
        svg.appendChild(svgEl("polygon", { points: polyPoints(s1, 100, 132, 0, flipped), class: "gm-tri " + (judged ? (pair.fits ? "fit" : "off") : "overlay") }));
      }
      const t1 = svgEl("text", { x: 100, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t1.textContent = "문의 조각";
      const t2 = svgEl("text", { x: 292, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t2.textContent = "돌리는 조각";
      svg.appendChild(t1); svg.appendChild(t2);
      if (aligned && judged) {
        const res = svgEl("text", { x: 200, y: 24, class: "gm-result " + (pair.fits ? "ok" : "no"), "text-anchor": "middle" });
        res.textContent = pair.fits ? "완전히 겹쳤다" : "돌려도 자투리가 남는다";
        svg.appendChild(res);
      }
      dial.label.innerHTML = "회전 <b>" + rot + "°</b>";
      dial.range.value = rot;
      dial.num.value = rot;
      givenEl.innerHTML = `<b>${esc(pair.id)}</b>번 · ${esc(pair.given)} <span class="dim">— ${esc(pair.note || "")}</span>`;
      progRow.innerHTML = pairs.map((p, i) => `<span class="gm-chip ${i < idx ? "done" : ""} ${i === idx ? "on" : ""}">${esc(p.id)}</span>`).join("")
        + `<span class="gm-chip-label">${idx + 1} / ${pairs.length}</span>`;
    }
    function judge(val, btnEl) {
      const pair = pairs[idx];
      if (!pair) return;
      if (verdictBusy) return;
      if (!rotAligned()) {
        /* 조각을 돌려 포개 보지 않고 바로 판정하면, 기믹을 건너뛰지 않게 한 번 짚어 준다 */
        toast("먼저 오른쪽 조각을 돌려 포개 보세요", "warn");
        Sound.sfx.wrong();
        return;
      }
      if (val === pair.fits) {
        verdictBusy = true;
        good();
        resetStreak(room);
        aligned = true;
        judged = true;
        paint();
        /* "완전히 겹쳤다 / 자투리가 남는다"를 한 호흡 보여 준 뒤 다음 쌍으로 */
        setTimeout(() => {
          idx += 1;
          rot = 40;   /* 5° 눈금에 맞춘 시작값 — 슬라이더·숫자·표기가 어긋나지 않게 */
          flipped = false;
          judged = false;
          aligned = false;
          verdictBusy = false;
          Sound.sfx.pickup();
          if (idx >= pairs.length) {
            state = "fields";
            showFields();
            return;
          }
          paint();
        }, 520);
        return;
      }
      const who = pair.fits ? "jeongsik" : "yerin";
      const text = pair.fits
        ? "돌리거나 뒤집어서 완전히 겹쳤어. 포개지면 합동이야. 뒤집어도 합동인 건 변하지 않아."
        : "낀 각이 아닌 각이면 삼각형이 두 가지로 그려져. 아무리 돌려도 자투리가 남아.";
      verdictBusy = true;
      if (btnEl) {
        btnEl.classList.add("bad");
        setTimeout(() => btnEl.classList.remove("bad"), 1400);
      }
      setTimeout(() => { verdictBusy = false; }, 1400);
      bad(room, who, text, fbBox);
    }
    dial.range.addEventListener("input", () => { rot = Number(dial.range.value); aligned = rotAligned(); paint(); Sound.sfx.tick(); });
    dial.num.addEventListener("input", () => { const v = Number(dial.num.value); if (isFinite(v)) { rot = Math.max(0, Math.min(355, Math.round(v / 5) * 5)); aligned = rotAligned(); paint(); } });
    dial.minus.addEventListener("click", () => { rot = (rot + 355) % 360; aligned = rotAligned(); paint(); });
    dial.plus.addEventListener("click", () => { rot = (rot + 5) % 360; aligned = rotAligned(); paint(); });

    const flipBtn = document.createElement("button");
    flipBtn.type = "button";
    flipBtn.className = "gm-verdict flip";
    flipBtn.textContent = "조각 뒤집기";
    flipBtn.addEventListener("click", () => { flipped = !flipped; paint(); Sound.sfx.click(); });
    verdictRow.appendChild(flipBtn);
    pz.verdicts.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gm-verdict" + (v.ok ? " yes" : " no");
      b.textContent = v.text;
      b.addEventListener("click", () => { if (state === "verdict") judge(v.ok, b); else toast("판정은 끝났다 · 검산하기를 눌러", "warn"); });
      verdictRow.appendChild(b);
    });

    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 520); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields);
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      actions.style.display = "";
      dial.row.classList.add("hidden");
      verdictRow.classList.add("hidden");
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
      focusFirstField(fieldBox);
    }

    btn.addEventListener("click", () => {
      if (state !== "fields") {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "네 쌍을 다 판정해야 문이 열려. " + (idx + 1) + "번째부터.");
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongsik", "빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      state = "done";
      btn.disabled = true;
      good();
      resetStreak(room);
      done();
    });

    paint();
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
        { kicker: "FINALE · 겉봉인 일곱 각", name: "반쯤 열린 각의 문", topic: "일반 엔딩 · 각인 조각" },
        "겉봉인 해제",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "틈이 연 문", topic: "진엔딩 · 각인 완성", trueStage: true },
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
  function totalCounts() {
    let hints = 0;
    let wrong = 0;
    for (const n of [1, 2]) {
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

    if (!GAME.meta.endingVideo) { sfx(); return; }
    const src = kind === "true" ? "./assets/video/ending-true.mp4" : "./assets/video/ending-normal.mp4";
    let done = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    v.src = src;
    v.load();
    v.currentTime = 0;
    /* 설정 음량을 그대로 — 0%·효과음 꺼짐이면 엔딩 영상도 들리지 않아야 한다 */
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

    /* 자동재생이 막히면 음소거로 한 번, 그래도 막히면 조금 뒤 한 번 더 시도하고,
       그래도 안 되면 영상 없이 엔딩 화면으로 넘어간다. */
    const tryPlay = (attempt) => {
      const pr = v.play();
      if (!pr || !pr.catch) return;
      pr.catch(() => {
        if (attempt === 0) { v.muted = true; tryPlay(1); return; }
        if (attempt === 1) { setTimeout(() => tryPlay(2), 420); return; }
        finish();
      });
    };
    tryPlay(0);
    /* 영상이 끝나지 않아도 6초 뒤에는 엔딩 화면으로 */
    endFilm.timer = setTimeout(finish, 6000);
  }

  function showEnding(kind) {
    endingShown = true;
    state.lastEnding = kind;
    const sd = stageData(kind === "true" ? 2 : 1);
    const end = sd.ending;
    /* 처음 끝낸 판에서만 시간을 잰다 — ‘엔딩 다시 보기’에서 장부 시간이 부풀지 않게 */
    if (!prog(kind === "true" ? 2 : 1).endingSeen) state.elapsed = sessionElapsed();
    state.elapsedBase = state.elapsed;
    state.stageStartedAt = Date.now();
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

    const { hints, wrong } = totalCounts();
    const bonus = kind === "true" ? 60 : 0;
    const score = Math.max(0, 420 - hints * 3 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || DEFAULT_NAME)}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">경과 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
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
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 각의 문의 이면</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">각은 언제나 검산에서 이깁니다.</span></div>`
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
      syncTitleControls();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      stopEndingFilm();
      closeAllModals();
      startStage(2, { label: "2단계 · 속봉인" });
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
  function copyPassword(btn) {
    const text = GAME.meta.password;
    const done = () => {
      toast("암호를 복사했습니다 · " + text);
      /* 설정 모달 안에서는 토스트가 모달(z60) 아래(z55)에 가려 보이지 않는다 — 누른 버튼 자체에 표시 */
      if (btn && btn.tagName === "BUTTON") {
        if (!btn.dataset.label) btn.dataset.label = btn.textContent;
        btn.textContent = "복사됨 ✓";
        btn.classList.add("copied");
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
          btn.textContent = btn.dataset.label;
          btn.classList.remove("copied");
        }, 1600);
      }
    };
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
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · 속봉인" });
    } else {
      openPassword();
    }
  }
  let passwordBusy = false;
  function openPassword() {
    passwordBusy = false;
    $("passwordSubmit").disabled = false;
    $("passwordInput").disabled = false;
    $("passwordInput").value = "";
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
    if (passwordBusy) return;
    passwordBusy = true;   /* 연타로 2단계가 두 번 시작되지 않게 */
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
      const has = hasProgress(2) && !stageComplete(2);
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
    const beginStage1 = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || DEFAULT_NAME;
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      /* 이어서 할 1단계 기록이 남아 있는데 확인 없이 덮어쓰지 않는다 */
      if (hasProgress(1) && !stageComplete(1)) {
        const p1 = prog(1);
        const room = GAME.stages[1].rooms[Math.min(p1.room || 0, GAME.stages[1].rooms.length - 1)];
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(1)}/${GAME.stages[1].rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열자마자 Enter가 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        return;
      }
      beginStage1();
    });
    $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginStage1(); });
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

    $("menuBtn").addEventListener("click", () => { if (dialogueOpen()) return; syncTitleControls(); openModal("settingsModal"); });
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
    $("showCodeBtn").addEventListener("click", () => copyPassword($("showCodeBtn")));
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      save();
      showScreen("screen-title");
      refreshContinue();
      syncTitleControls();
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
      clearInterval(resetTick); clearTimeout(resetTimer);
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

    /* 연속 오답 잠금 중에는 마우스·키보드·스크립트 click() 모두 퍼즐에 닿지 않게 한다
       (pointer-events:none 은 포인터만 막고 button.click() 은 통과시킨다) */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      pbody.addEventListener("click", (e) => {
        if (!pbody.classList.contains("locked")) return;
        e.preventDefault(); e.stopPropagation();
      }, true);
      pbody.addEventListener("keydown", (e) => {
        if (!pbody.classList.contains("locked")) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); }
      }, true);
    })();

    /* 틀린 문구가 상태 변경 뒤에 남지 않게 — 퍼즐을 조작하면 피드백을 지운다.
       pointerdown 에서 지우면 그 자리에서 시트가 다시 흘러내려, 그 클릭이 엉뚱한 곳에 떨어진다.
       클릭이 이미 정해진 뒤(click)에 지운다. */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
      pbody.addEventListener("click", (e) => {
        if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
        clearPuzzleFeedback();
      }, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      /* document 핸들러까지 같은 키가 올라가면 한 번에 두 줄이 넘어간다 */
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); advanceDialogue(); }
    });
    $("guideFab").addEventListener("click", () => { if (dialogueOpen()) return; if (dialogueState.last.length) say(dialogueState.last, { replay: true }); });
    const skipBtn = $("dlgSkipBtn");
    if (skipBtn) skipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      clearInterval(dialogueState.timer);
      dialogueState.typing = false;
      dialogueState.queue = [];
      finishDialogue();
    });
    const logBtn = $("dlgLogBtn"), logBox = $("dlgLog"), logList = $("dlgLogList"), logClose = $("dlgLogClose");
    if (logBtn && logBox && logList) {
      logBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setDialogueLogOpen(logBox.hidden);
      });
      logBox.addEventListener("click", (e) => e.stopPropagation());
      if (logClose) logClose.addEventListener("click", (e) => { e.stopPropagation(); setDialogueLogOpen(false); });
    }

    $("copyCode").addEventListener("click", () => copyPassword($("copyCode")));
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
        const c = e.target.closest ? e.target.closest("[data-close]") : null;
        if (c) { closeModal(m); return; }
        /* 퍼즐·해설 시트는 바탕(어두운 배경)을 잘못 누르더라도 닫지 않는다 — 적은 값·진행이
           통째로 사라지지 않게. 닫기는 X 버튼·Esc·버튼으로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점이 뒤 화면으로 새어 나가지 않게 가둔다 */
      if (e.key === "Tab" && anyModalOpen()) {
        const open = document.querySelector(".modal.open");
        const list = Array.prototype.slice.call(open.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )).filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden");
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        const act = document.activeElement;
        if (!open.contains(act)) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
        /* 터치에서 시트 카드(tabindex=-1)에 초점이 있을 때 Tab·Shift+Tab이 뒤 화면으로 새지 않게 안쪽 끝으로 */
        if (list.indexOf(act) === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
        if (e.shiftKey && act === first) { e.preventDefault(); last.focus({ preventScroll: true }); return; }
        if (!e.shiftKey && act === last) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
        return;
      }
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신은 Esc로도 건너뛴다 — 닫기 버튼·6초 타이머와 같은 경로 */
        const cine = $("endCinema");
        if ($("screen-ending").classList.contains("active") && cine && !cine.hidden && endFilm.finish) {
          Sound.sfx.click(); endFilm.finish(); return;
        }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 대화 로그가 열려 있으면 Esc는 먼저 그 패널만 닫는다(대사를 통째로 건너뛰지 않게) */
        const logBox = $("dlgLog");
        if (logBox && !logBox.hidden) { setDialogueLogOpen(false); return; }
        /* Esc로 대사창을 닫을 때도 onDone(해설·엔딩으로 잇기)을 그대로 실행한다 */
        if (!$("dialogue").classList.contains("hidden")) finishDialogue();
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사가 떠 있는 동안에는 화살표로 구역을 넘기지 않는다 — 이야기·해설이 끊기지 않게 */
        if ($("dialogue").classList.contains("hidden")) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다.
           단, 대화 도구(기록·건너뛰기)·로그 패널 안의 버튼에서 누른 Enter/Space는 그 버튼이 받게 둔다. */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        const inTools = e.target && e.target.closest && e.target.closest("#dlgTools, #dlgLog");
        if (dlgOpen && !inTools && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          const act = document.activeElement;
          advanceDialogue();
          /* Space 는 keyup 에서 버튼을 누른다 — 이 키로 대사가 닫히면 초점이 남은
             핫스팟·버튼이 keyup 에 잘못 열리지 않게 초점을 푼다 */
          if ($("dialogue").classList.contains("hidden") && act && act.blur && act !== document.body && !(act.closest && act.closest("#dlgTools, #dlgLog"))) {
            try { act.blur(); } catch (err) { /* noop */ }
          }
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    const saved = loadSave();
    if (saved) Object.assign(state, hydrateState(saved));
    buildMotes();
    buildAmbient();
    /* 엔딩 진입 순간에 그림이 비지 않도록 미리 받아 둔다 */
    [1, 2].forEach((n) => {
      const bg = GAME.stages[n] && GAME.stages[n].ending && GAME.stages[n].ending.bg;
      if (bg) { const im = new Image(); im.decoding = "async"; im.src = bg; }
    });
    bind();
    $("playerName").value = state.name && state.name !== DEFAULT_NAME ? state.name : "";
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    /* 저장된 ‘배경 음악 꺼짐’을 첫 화면부터 지킨다 (재생은 조작 뒤에) */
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
    syncPasswordText();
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
    /* 탭을 떠날 때 그때까지의 플레이 시간을 정산하고 시계를 멈추며, 게임 화면으로 돌아오면 그때부터 새로 잰다 */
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
    /* 웹폰트가 늦게 도착해 HUD·대사창 높이·라벨 폭이 바뀌면 단서 자리가 낡을 수 있다 — 한 번 더 앉힌다 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

})();
