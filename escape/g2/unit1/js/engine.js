/* ==========================================================================
   engine.js — 마법 아카데미 · 시간 미궁 EP09 「끝나지 않는 복도」 진행 엔진
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(분수 입력 / 연필 소묘 / 되풀이 물레 /
   9·99·90 접시 / 원판) · 단서 · 저장 · 두 엔딩 컷신 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "blankPage.ep01.v1"; /* 이름은 바꾸지 않는다 — 저장된 진행 기록이 사라진다 */
  const DEFAULT_NAME = "다온";
  const ANON_NAMES = [DEFAULT_NAME, "이름 없는 견습생", "기록자", "견습생"];
  const isAnonName = (n) => !n || ANON_NAMES.includes(n);
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, items: {}, pz: {}, endingSeen: false };
  }
  const state = {
    name: "",
    stage: 1,
    bgm: true,
    sfx: true,
    vol: 0.45,
    bright: 0.9,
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
  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
  let puzzleCtx = null;
  let puzzleCleanup = null;
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  const tr = { timers: [], busy: false };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 마지막 조작이 키보드였는지 — 키보드로 풀 때만 다음 조작 칸으로 초점을 넘긴다.
     (마우스·터치로 풀 때는 입력칸이 저절로 잡히거나 모바일 키보드가 올라오지 않게) */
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

  /* ───────────────────────── 저장 ───────────────────────── */
  let saveOk = true;
  let saveBlocked = false;   /* 진행 기록을 지운 직후 — 새로고침되는 동안 옛 상태를 다시 쓰지 않는다 */
  function saveNote() {
    const el = $("saveStateNote");
    if (!el) return;
    el.textContent = saveOk
      ? "진행 상황은 자동 저장됩니다."
      : "이 브라우저에서는 진행이 저장되지 않습니다. 창을 닫으면 처음부터 시작합니다.";
    const warn = $("saveWarn");
    if (warn) warn.hidden = saveOk;
  }
  function save() {
    if (saveBlocked) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveOk = true; }
    catch (e) { if (saveOk) { saveOk = false; saveNote(); } }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      return d;
    } catch (e) { return null; }
  }
  /* ── 세이브 정규화 — 손상된 저장본([]·null·범위 밖 값)으로 init()이 죽지 않게 한다 ── */
  function hydrateState(saved) {
    const s = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
    if (s.stage !== 2) s.stage = 1;
    const src = s.progress && typeof s.progress === "object" && !Array.isArray(s.progress) ? s.progress : {};
    const cleanProg = (p, n) => {
      const base = blankProgress();
      const q = p && typeof p === "object" && !Array.isArray(p) ? p : {};
      const rooms = (GAME.stages[n] && Array.isArray(GAME.stages[n].rooms)) ? GAME.stages[n].rooms : [];
      base.room = Math.max(0, Math.min(Math.max(0, rooms.length - 1), Math.floor(Number(q.room)) || 0));
      Object.keys(base).forEach((k) => {
        if (k === "room") return;
        const bv = base[k];
        if (typeof bv === "boolean") base[k] = !!q[k];
        else if (typeof bv === "number") { const v = Number(q[k]); base[k] = isFinite(v) ? Math.max(0, v) : bv; }
        else if (bv && typeof bv === "object") {
          const v = q[k];
          base[k] = v && typeof v === "object" && !Array.isArray(v) ? Object.assign({}, v) : {};
        }
      });
      return base;
    };
    s.progress = { 1: cleanProg(src[1], 1), 2: cleanProg(src[2], 2) };
    s.vol = isFinite(Number(s.vol)) ? Math.max(0, Math.min(1, Number(s.vol))) : 0.45;
    s.bright = isFinite(Number(s.bright)) ? Math.max(0.5, Math.min(1.3, Number(s.bright))) : 0.9;
    s.bgm = s.bgm !== false;
    s.sfx = s.sfx !== false;
    s.unlocked = !!s.unlocked;
    s.normalSeen = !!s.normalSeen;
    s.trueSeen = !!s.trueSeen;
    s.traps = Array.isArray(s.traps) ? s.traps.filter((t) => t && typeof t === "object") : [];
    s.stageStartedAt = 0;
    if (typeof s.name !== "string") delete s.name;
    else s.name = s.name.slice(0, 14);
    s.elapsed = Math.max(0, Number(s.elapsed) || 0);
    s.elapsedBase = Math.max(0, Number(s.elapsedBase) || 0);
    s.savedAt = Math.max(0, Number(s.savedAt) || 0);
    return s;
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ───────────────────────── 진행 시간 ─────────────────────────
     시작 시각만 저장하면 이어하기·탭을 비운 시간·엔딩 다시 보기까지
     기록 시간에 더해져 장부가 부풀어 오른다. 구간이 끝날 때(탭을 떠날 때·
     엔딩·타이틀 복귀) 그 구간만 elapsed에 적립하고 시계를 새로 건다. */
  function accrueClock(keepRunning) {
    if (!state.stageStartedAt) return;
    state.elapsed = (state.elapsed || 0) + Math.max(0, Date.now() - state.stageStartedAt);
    state.stageStartedAt = keepRunning ? Date.now() : 0;
  }
  function startClock() { state.stageStartedAt = Date.now(); }

  /* ───────────────────────── 유틸 ───────────────────────── */
  function fmtTime(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  function toast(text, kind = "", ms = 2800) {
    const box = $("toasts");
    /* 지금 화면의 HUD·자물쇠 버튼 아래로 알림을 내린다 (배치가 바뀐 뒤에도 겹치지 않게) */
    if (box) {
      const hud = document.querySelector(".hud");
      let top = hud ? hud.getBoundingClientRect().bottom : 0;
      const fab = $("puzzleFab");
      if (fab && !fab.hidden && getComputedStyle(fab).display !== "none") {
        const fr = fab.getBoundingClientRect();
        if (fr.height > 4 && fr.top < window.innerHeight * 0.45) top = Math.max(top, fr.bottom);
      }
      const inv = $("inventory");
      if (inv && !inv.hidden && getComputedStyle(inv).display !== "none") {
        const ir = inv.getBoundingClientRect();
        /* 위쪽에 눕힌 가로 소지품만 기준 — 세로 패널은 아래까지 길어 토스트를 대사창 위로 밀어낸다 */
        if (ir.height > 4 && ir.bottom < window.innerHeight * 0.62) top = Math.max(top, ir.bottom);
      }
      document.documentElement.style.setProperty("--toast-top", Math.round(top + 10) + "px");
    }
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, ms);
  }
  let modalOpener = null;
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 연 버튼을 기억해 두었다가 닫을 때 초점을 돌려준다. 모달이 이미 열린 뒤
       안쪽에서 다시 여는 경우(단서 열기)에는 처음 연 버튼을 그대로 둔다 — 안쪽 버튼을
       기억하면 닫힌 뒤 숨은 요소라 초점이 body로 튀었다. */
    if (!anyModalOpen()) {
      const act = document.activeElement;
      modalOpener = (act && act !== document.body && act !== document.documentElement) ? act : null;
    }
    /* 창을 다시 열면 늘 맨 위(제목)부터 — 지난 스크롤이 남으면 제목이 잘린 채 열린다.
       첫 입력칸에 바로 커서를 두되, 그 초점이 스크롤 가능한 카드를 끌어내리지 않게 한다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    m.classList.add("open");
    Sound.sfx.open();
    /* 초점은 창마다 지정한 곳(단서 시트는 '단서 열기')에 두고, 없으면 첫 입력칸 */
    let focusable = focusOverride || m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 터치 기기에서 퍼즐·암호 시트를 열 때 첫 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
       지문·단서 칸을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다 */
    if (!(focusOverride && focusOverride.focus) && focusable && focusable.tagName === "INPUT" && noAutoInputFocus()) {
      focusable = m.querySelector(".modal-card");
      if (focusable && !focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    }
    if (focusable) m.scrollTop = 0;
    if (!focusable) return;
    /* 창이 화면에 나타나기 전(visibility:hidden)에는 focus()가 조용히 실패한다 —
       실제로 초점이 옮겨갈 때까지 몇 번 더 시도한다(느린 첫 프레임·모바일 포함). */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) { m.scrollTop = 0; return; }
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); m.scrollTop = 0; } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    setTimeout(() => tryFocus(0), 90);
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
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    /* 모달을 열었던 버튼으로 초점을 돌려준다(보이는 요소일 때만) */
    const op = modalOpener;
    modalOpener = null;
    if (op && document.contains(op) && !anyModalOpen() && getComputedStyle(op).visibility !== "hidden") {
      try { op.focus({ preventScroll: true }); } catch (e) {}
    }
    Sound.sfx.close();
    if (el.id === "explainModal") afterExplanationClosed();
    if (el.id === "puzzleModal" && puzzleCleanup) { puzzleCleanup(); puzzleCleanup = null; }
    if (el.id === "puzzleModal") stopLockdown();
  }
  function anyModalOpen() { return !!document.querySelector(".modal.open"); }
  function stageData(n = state.stage) { return GAME.stages[n]; }
  function prog(n = state.stage) {
    if (!state.progress[n]) state.progress[n] = blankProgress();
    const p = state.progress[n];
    if (!p.items) p.items = {};
    if (!p.found) p.found = {};
    if (!p.solved) p.solved = {};
    if (!p.visited) p.visited = {};
    if (!p.pz) p.pz = {};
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
    if ($("introSkip")) $("introSkip").addEventListener("click", () => endIntro(true));
    if ($("introSound")) $("introSound").addEventListener("click", toggleIntroSound);
    if ($("introReplay")) $("introReplay").addEventListener("click", showIntro);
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
    const kicker = $("introKicker");
    kicker.textContent = b.kicker;
    line.style.animation = "none";
    void line.offsetWidth;
    line.textContent = b.line;
    line.style.animation = "";
  }

  function toggleIntroSound() {
    intro.sound = !intro.sound;
    Sound.unlockAudio();
    state.bgm = intro.sound;
    Sound.setBgm(state.bgm);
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
    if (fromClick) Sound.sfx.paper();
  }

  /* ───────────────────────── 방 전환 ───────────────────────── */
  function playTransition(target, label, onSwap, onDone) {
    const o = $("trOverlay");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!o || reduce) {
      tr.busy = true;
      if (onSwap) onSwap();
      tr.busy = false;
      if (onDone) onDone();
      return;
    }
    tr.busy = true;
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    o.classList.remove("running", "on", "true");
    if (target && target.trueStage) o.classList.add("true");
    o.classList.add("on");
    $("trKicker").textContent = target.kicker || "";
    $("trTitle").textContent = target.name || "";
    $("trSub").textContent = target.topic || "";
    $("trSteps").textContent = label || "";
    buildTransitionPapers();
    Sound.sfx.paper();
    /* 방을 넘는 동안 BGM을 살짝 내려 종이·문·발소리가 묻히지 않게 한다 */
    Sound.duck && Sound.duck(1700, 0.6);
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    tr.timers.push(setTimeout(() => Sound.sfx.doorCreak(), 780));
    tr.timers.push(setTimeout(() => { if (onSwap) onSwap(); }, 560));
    void o.offsetWidth;
    o.classList.add("running");
    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on", "true");
      tr.busy = false;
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
    $("tgSfx").classList.toggle("on", state.sfx);
    $("tgBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
    $("tgSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
    document.querySelectorAll("[data-bright]").forEach((b) => {
      const on = Math.abs(parseFloat(b.dataset.bright) - state.bright) < 0.01;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if ($("setBgm")) {
      $("setBgm").classList.toggle("on", state.bgm);
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      $("setBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
      $("setSfx").classList.toggle("on", state.sfx);
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      $("setSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
      $("setVol").value = Math.round(state.vol * 100);
      if ($("volVal")) $("volVal").textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    if ($("showCodeBtn")) $("showCodeBtn").textContent = state.unlocked ? GAME.meta.password : "암호 보기";
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · ' + (GAME.meta.stage2Name || "이면")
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
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터와 겹치지 않게 한다 */
    if (titleEl) titleEl.classList.add("has-continue");
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || DEFAULT_NAME} · ${target.stage === 1 ? "겉봉인" : "속봉인"} ${solvedCount(target.stage)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function resetStageProgress(n) {
    state.progress[n] = blankProgress();
  }
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      resetStageProgress(n);
      /* 기록 시간은 1단계에서 새로 시작하고, 2단계는 그 위에 이어서 쌓는다 */
      if (n === 1) { state.elapsed = 0; state.traps = []; }
      /* 2단계는 같은 밤을 다시 읽는 것 — 1단계에서 챙긴 도구를 그대로 이어 쓴다.
         암호로 바로 들어온 경우에도 기본 도구 셋은 주머니에 있다. */
      if (n === 2) {
        /* 같은 밤을 다시 읽는 것 — 1단계에서 쓴 도구를 그대로 이어 쓴다.
           암호로 바로 들어와도 1단계 도구(연필·지우개·돋보기·접는 자·점 찍개·접시)는 주머니에 있다. */
        prog(2).items = Object.assign(
          { pencil: true, eraser: true, loupe: true, ruler: true, punch: true, plateSet: true },
          prog(1).items || {}, prog(2).items || {});
      }
    }
    /* 이어하기·새 단계 모두 지금부터 새 구간을 센다 (비운 시간 제외) */
    startClock();
    endingShown = false;
    state.lastEnding = null;
    Sound.unlockAudio();
    applySound();
    applyBright();
    save();
    showScreen("screen-game");
    const idx = opts.resume ? Math.min(prog(n).room || 0, stageData(n).rooms.length - 1) : 0;
    enterRoom(idx, { transition: true, label: opts.label || `${DIFF_LABEL[n]} · ${stageData(n).start.name}`, forceIntro: !opts.resume });
  }
  function beginStage1Start() {
    const name = ($("playerName").value || "").trim();
    state.name = name || DEFAULT_NAME;
    Sound.unlockAudio();
    applySound();
    startStage(1);
  }
  function stage1Partial() {
    const p = prog(1);
    if (stageComplete(1)) return false;
    return Object.keys(p.solved).length > 0 || (p.room || 0) > 0 || Object.keys(p.found).length > 0;
  }
  function continueGame() {
    const saved = loadSave();
    if (saved) Object.assign(state, hydrateState(saved));
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      const p = prog(n);
      const hasProgress = Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
      if (hasProgress && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    startClock(); /* 자리를 비운 시간은 기록 시간에 넣지 않는다 */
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

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 기록 장치가 열리지 않는다 */
  function clueIds(room) {
    const ids = Array.isArray(room.clues) ? room.clues : ((room.gate && room.gate.clues) || []);
    return ids.filter((id) => room.hotspots.some((h) => h.id === id));
  }
  function clueHotspots(room) {
    return clueIds(room).map((id) => room.hotspots.find((h) => h.id === id)).filter(Boolean);
  }
  function missingClues(room) {
    return clueIds(room).filter((id) => !progressFound(id));
  }
  function gateState(room) {
    const clues = clueIds(room);
    const missing = missingClues(room);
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
        const sealLabel = room.fabLabel || (state.stage === 1 ? "겉봉인 열기" : "속봉인 열기");
        $("puzzleFabText").textContent = sealLabel;
        fab.setAttribute("aria-label", sealLabel);
      } else {
        $("puzzleFabText").textContent = `단서 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `방 안 단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 봉인을 열려면 남은 곳을 살펴보세요`);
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
    if (tr.busy && !opts.force) return;   /* 전환 연출 중 연타로 방을 건너뛰지 않게 */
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
          preloadNeighbourBg(sd, index);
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
    preloadNeighbourBg(sd, index);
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

  /* ───────────── 핫스팟 안전 배치 ─────────────
     방 배경 위 좌표(%)를 기본으로 두되, 대사창·HUD·장치 버튼·구역 화살표가
     덮는 영역만큼만 최소로 밀어낸다. 그래서 어느 화면 크기에서도
     버튼과 라벨이 배경 그림이나 UI에 가려지지 않는다. */
  function uiMetrics() {
    const root = document.documentElement;
    const hud = document.querySelector(".hud");
    if (hud) root.style.setProperty("--hud-h", Math.round(hud.offsetHeight) + "px");
    /* 알림은 HUD(그리고 위쪽에 붙은 자물쇠 버튼) 아래에서 시작한다 —
       HUD·버튼·대사창 어느 것도 덮지 않게 */
    const fabEl = $("puzzleFab");
    let toastTop = hud ? hud.getBoundingClientRect().bottom : 0;
    if (fabEl && !fabEl.hidden && getComputedStyle(fabEl).display !== "none") {
      const fr = fabEl.getBoundingClientRect();
      if (fr.height > 4 && fr.top < window.innerHeight * 0.45) toastTop = Math.max(toastTop, fr.bottom);
    }
    const invEl = $("inventory");
    if (invEl && !invEl.hidden && getComputedStyle(invEl).display !== "none") {
      const ir = invEl.getBoundingClientRect();
      if (ir.height > 4 && ir.bottom < window.innerHeight * 0.62) toastTop = Math.max(toastTop, ir.bottom);
    }
    root.style.setProperty("--toast-top", Math.round(toastTop + 10) + "px");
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
  let layoutRaf = 0;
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
      const need = Math.min(1, (span.hi - span.lo + 8) / 100); /* 핫스팟 + 여백이 다 보이는 가로 비율 */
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

    const tagObs = obsT.slice();

    const placed = [];
    Array.prototype.forEach.call(box.children, (btn) => {
      const h = btn.offsetHeight || 44, w = btn.offsetWidth || 44;
      const tag = btn.querySelector(".tag");
      const tagW = tag ? tag.offsetWidth : 0;
      const tagH = tag ? tag.offsetHeight : 24;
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
          /* 가장자리에 눌린 후보에는 큰 벌점 — 오른쪽 소지품 패널 옆으로 밀려나 라벨이
             가려질 바에는 안쪽의 빈 자리로 (여유 있게 벗어날 수 있을 때만) */
          const edge = (x <= w / 2 + 8.5 || x >= W - w / 2 - 8.5) ? 200 : 0;
          const edgeY = (y <= h / 2 + 8.5 || y >= H - h / 2 - 8.5) ? 200 : 0;
          cands.push({ x, y, a: areaAt(x, y), d: Math.abs(x - best.x) + Math.abs(y - best.y) * 1.2 + edge + edgeY });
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
      /* 장애물 사이가 좁아 여러 번 밀어도 빈 자리를 못 찾는 화면(휴대폰 가로 등)에서는
         빈 자리를 조밀하게 훑어 본다 — 대사창·화살표 위에 버튼이 남지 않게.
         물건에서 너무 멀어지지 않게 원래 자리에서 240px 안쪽만 본다. */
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
      /* 놓은 버튼도 다음 버튼에게는 장애물이다 — 낮은 가로 화면에서 두 물건이 포개지지 않게 */
      obs.push({ x: nx - w / 2 - 2, y: ny - h / 2 - 2, w: w + 4, h: h + 4 });
      placed.push({ btn, x: nx, y: ny, w, h, tag, tagW, tagH });
    });

    /* 라벨은 버튼을 다 놓은 뒤에 정한다. 라벨이 다른 물건의 버튼을 덮으면,
       라벨을 누를 때(라벨은 클릭을 통과시킨다) 그 아래 물건이 열려 엉뚱한 단서가 나온다. */
    placed.forEach((it) => {
      const { btn, x: nx, y: ny, w, h, tagW, tagH } = it;
      if (!tagW || !tagH) {
        btn.classList.remove("tag-up", "tag-right", "tag-left");
        btn.style.removeProperty("--tag-dx");
        btn.style.removeProperty("--tag-dy");
        return;
      }
      const others = [];
      placed.forEach((o) => {
        if (o === it) return;
        others.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h });
      });
      const tagObsAll = tagObs.concat(others);
      const marks = ["tag-up", "tag-right", "tag-left"];
      const inView = (r) => r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2;
      const clampX = (x) => Math.max(2, Math.min(Math.max(2, W - 2 - tagW), x));
      const clampY = (y) => Math.max(2, Math.min(Math.max(2, H - 2 - tagH), y));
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
      /* 화면 가장자리 라벨이 화면 밖으로 나가 통째로 버려지지 않게 위·아래 라벨은 좌우로,
         좌·우 라벨은 위아래로 화면 안에 밀어 두고(clamp) 견준다(--tag-dx/--tag-dy). */
      const raw = [
        { cls: "", r: { x: nx - tagW / 2, y: ny + h / 2 + 8, w: tagW, h: tagH }, axis: "x" },
        { cls: "tag-up", r: { x: nx - tagW / 2, y: ny - h / 2 - 8 - tagH, w: tagW, h: tagH }, axis: "x" },
        { cls: "tag-right", r: { x: nx + w / 2 + 8, y: ny - tagH / 2, w: tagW, h: tagH }, axis: "y" },
        { cls: "tag-left", r: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2, w: tagW, h: tagH }, axis: "y" }
      ];
      const cands = raw.map((c) => {
        const r = { x: c.r.x, y: c.r.y, w: tagW, h: tagH };
        if (c.axis === "x") r.x = clampX(c.r.x); else r.y = clampY(c.r.y);
        return { cls: c.cls, base: c.r, r, a: inView(r) ? area(r) : Infinity };
      });
      let pick = null;
      for (let i = 0; i < cands.length; i++) if (cands[i].a === 0) { pick = cands[i]; break; }
      if (pick === null) {
        let bestA = Infinity;
        cands.forEach((c) => { if (c.a < bestA) { bestA = c.a; pick = c; } });
      }
      /* 네 자리 모두 다른 UI(소지품 패널 등)에 걸리면 그 자리에서 조금씩 밀어
         겹침이 없는 첫 자리를 찾는다(최대 240px). */
      if (pick && pick.a > 0) {
        let br = null;
        const tryShift = (dx, dy) => {
          const rr = { x: pick.r.x + dx, y: pick.r.y + dy, w: tagW, h: tagH };
          if (!inView(rr) || area(rr) !== 0) return false;
          br = rr;
          return true;
        };
        /* 축을 따라 가까운 자리를 먼저 본다 — 위아래로만 밀 수 있으면 좌우로 멀리 가지 않는다 */
        for (let d = 8; d <= 240 && !br; d += 8) {
          if (tryShift(0, -d) || tryShift(0, d) || tryShift(-d, 0) || tryShift(d, 0)) break;
        }
        for (let d = 8; d <= 240 && !br; d += 8) {
          if (tryShift(-d, -d) || tryShift(d, -d) || tryShift(-d, d) || tryShift(d, d)) break;
        }
        if (br) pick.r = br;
      }
      marks.forEach((m) => btn.classList.toggle(m, m === pick.cls));
      const tdx = Math.round(pick.r.x - pick.base.x), tdy = Math.round(pick.r.y - pick.base.y);
      if (tdx) btn.style.setProperty("--tag-dx", tdx + "px"); else btn.style.removeProperty("--tag-dx");
      if (tdy) btn.style.setProperty("--tag-dy", tdy + "px"); else btn.style.removeProperty("--tag-dy");
      /* 이미 놓은 라벨도 다음 라벨이 피하도록 남긴다 */
      if (pick && area(pick.r) === 0) tagObs.push(pick.r);
    });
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
      const usable = !!(h.need && !progressFound(h.id) && state.heldItem === h.need && hasItem(h.need));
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
  function progressFound(id) { return !!prog().found[id]; }

  /* ─────────────────────── 소지품 — 방에서 찾은 도구를 손에 쥔다 ─────────────────────── */
  function engineItemDef(id) {
    const it = (GAME.items && GAME.items[id]) || null;
    return it || { name: id, short: id, icon: "◆", desc: "" };
  }
  /* 받침에 따라 조사를 고른다 — "연필을" / "돋보기를" / "접는 자가" */
  function josa(word, withBatchim, without) {
    const s = String(word || "");
    /* 『연필』·『돋보기』처럼 괄호로 닫힌 말은 안쪽 마지막 한글 글자로 받침을 본다 */
    let i = s.length - 1;
    while (i >= 0) {
      const code = s.charCodeAt(i);
      if (code >= 0xac00 && code <= 0xd7a3) break;
      i -= 1;
    }
    if (i < 0) return s + withBatchim;
    const c = s.charCodeAt(i);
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
    toast("소지품 · " + engineItemDef(id).name, "good");
    Sound.sfx.pickup();
    return true;
  }
  function selectItem(id) {
    if (dialogueOpen()) return; /* 대사 중에는 소지품을 손에 들지 않는다 */
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    /* 소지품 설명 칸(inv-desc)이 숨는 화면 — 좁은 화면·짧은 가로 — 에서는 손에 들 때 설명을 알림으로 보여 준다 */
    if (state.heldItem === id) {
      const d = engineItemDef(id);
      const descEl = $("invDesc");
      const descShown = !!(descEl && descEl.getClientRects().length && getComputedStyle(descEl).display !== "none");
      if (!descShown) toast(`${objParticle(d.name)} 손에 들었습니다 · ${d.desc}`, "", 4600);
    }
  }
  function renderInventory(pulseId) {
    const box = $("inventory");
    const slots = $("invSlots");
    if (!box || !slots) return;
    const ids = Object.keys(prog().items).filter((k) => prog().items[k]);
    box.hidden = ids.length === 0;
    slots.innerHTML = "";
    ids.forEach((id) => {
      const d = engineItemDef(id);
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.item = id;
      b.className = "inv-slot" + (state.heldItem === id ? " held" : "") + (pulseId === id ? " pulse" : "");
      b.innerHTML = `<span class="ic">${d.icon}</span><span class="nm">${esc(d.short || d.name)}</span>`;
      b.setAttribute("aria-label", d.name + (state.heldItem === id ? " · 손에 듦" : " · 손에 들기"));
      b.addEventListener("click", () => selectItem(id));
      const hoverDesc = () => { const el = $("invDesc"); if (el) el.textContent = d.desc || ""; };
      const heldDesc = () => { const el = $("invDesc"); if (el) el.textContent = state.heldItem ? engineItemDef(state.heldItem).desc || "" : ""; };
      b.addEventListener("mouseenter", hoverDesc);
      b.addEventListener("mouseleave", () => { if (state.heldItem !== id) heldDesc(); });
      slots.appendChild(b);
    });
    if ($("invCount")) $("invCount").textContent = ids.length;
    if ($("invDesc")) $("invDesc").textContent = state.heldItem ? engineItemDef(state.heldItem).desc || "" : "";
    updateHeldTargets(ids);
    relayout();
  }
  function updateHeldTargets(ids) {
    document.querySelectorAll(".hotspot.usable").forEach((el) => el.classList.remove("usable"));
    if (!state.heldItem) return;
    const list = ids || Object.keys(prog().items);
    if (!list.includes(state.heldItem)) { state.heldItem = null; return; }
    document.querySelectorAll(".hotspot").forEach((el) => {
      const room = currentRoom();
      const h = room && room.hotspots.find((x) => x.id === el.dataset.id);
      if (h && h.need === state.heldItem && !progressFound(h.id)) el.classList.add("usable");
    });
  }
  function useItemFx(itemId) {
    const d = engineItemDef(itemId);
    const chip = document.querySelector(`.inv-slot[data-item="${itemId}"]`);
    if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
    toast(`${objParticle(d.name)} 쓴다`, "");
    Sound.sfx.lockClick();
  }

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표·단서/설정 버튼을 받지 않는다 —
     대사가 겹쳐 교체되거나, 해설로 이어지는 onDone(장치 해제 뒤 해설 모달)이 사라지지 않게.
     포인터는 CSS(.stage.dlg-locked)가 막고, 키보드·보조기기 경로는 이 가드가 막는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 탭은 대사를 넘기는 데 쓴다 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 것들 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "chaewon", text: "지금은 안 열려. 다른 것부터 찾아보자." }];
      say(lines);
      toast(`${subjParticle(`『${engineItemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    if (h.need) useItemFx(h.need);

    /* 문 — 장면을 밀고 나간다 */
    if (h.goto) {
      const target = h.goto;
      prog().found[h.id] = true;
      save();
      say(h.lines || [], { onDone: () => enterRoomById(target, h.gotoLabel) });
      return;
    }

    const fresh = !progressFound(h.id);
    const key = clueIds(room).includes(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) { btn.classList.add("done"); btn.classList.remove("usable"); }
    if (fresh && h.found) {
      toast((key ? "핵심 단서 발견 · " : "단서 발견 · ") + h.found, key ? "clue" : "");
      Sound.sfx.pen();
    }
    if (fresh && h.giveAll) h.giveAll.forEach((id) => giveItem(id));
    else if (fresh && h.give) giveItem(h.give);
    if (h.openPuzzle) {
      if (fresh) say(h.lines || [], { onDone: () => openPuzzle(room) });
      else openPuzzle(room);
      return;
    }
    if (nudgeRoomId === room.id) {
      if (missingClues(room).length) {
        if (btn) btn.classList.remove("need");
      } else {
        nudgeRoomId = null;
        renderHotspots(room);
        toast("단서를 모두 찾았다 · 봉인을 열 수 있어");
        Sound.sfx.unlock();
      }
    }
    updateFab(room);
    say(h.lines);
  }

  /* 다음 방·이전 방 배경을 미리 받아 둔다 — 방을 넘을 때 그림이 비지 않게 */
  const bgPreload = {};
  function preloadNeighbourBg(sd, index) {
    [index + 1, index - 1].forEach((i) => {
      const r = sd && sd.rooms[i];
      if (!r || !r.bg || bgPreload[r.bg]) return;
      bgPreload[r.bg] = true;
      const im = new Image();
      im.src = r.bg;
    });
  }

  function enterRoomById(id, label) {
    const sd = stageData();
    const idx = sd.rooms.findIndex((r) => r.id === id);
    if (idx < 0) return;
    enterRoom(idx, { transition: true, label: label || "문을 지나" });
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
    const fragName = state.stage === 1 ? "겉봉인" : "속봉인";
    $("fragChip").setAttribute("aria-label", `${fragName} ${fragNow}/${fragTotal}`);

    renderInventory();
    updateFab(room);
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
    } else tip.classList.remove("on");
  }

  function goRoom(delta) {
    if (tr.busy) return;
    /* 대사가 떠 있는 동안에는 화살표로 방을 넘기지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
    if (dialogueOpen()) return;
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
  function portraitFor(who) {
    const p = $("portrait");
    /* 플레이어(대사 who:"you")는 주인공 반신으로 선다 */
    const key = who === "you" ? (GAME.meta.hero || "chaewon") : who;
    const ch = GAME.characters[key];
    if (ch && ch.img) {
      p.classList.remove("off");
      p.style.backgroundImage = `url("${ch.img}")`;
    } else {
      p.classList.add("off");
      p.style.backgroundImage = "none";
    }
    showStanding(key);
  }
  /* ─────────── 반신 스탠딩 — 말하는 사람이 대사창 위로 올라온다 ─────────── */
  /* 반신 그림은 한 장에 0.6~1MB다. 대사가 빨리 넘어가면 화면 쪽 img 의 요청이
     중간에 취소되어(ERR_ABORTED) 다음 등장에서 다시 받아야 한다.
     인물별 로더를 하나씩 붙들어 두고, 다 받은 뒤에 화면에 건다. */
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
  function showStanding(who) {
    const wrap = $("standing");
    const img = $("standingImg");
    if (!wrap || !img) return;
    const ch = GAME.characters[who];
    if (!ch) return;               /* 나레이션 동안에는 마지막 인물을 그대로 둔다 */
    if (!ch.bust) {                /* 반신 그림이 없는 인물(해든·별하·어른들)은 내린다 */
      wrap.classList.remove("on");
      return;
    }
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.alt = ch.name + " 반신";
      loadBust(ch.bust, () => {
        if (img.dataset.who === who) img.src = ch.bust;
      });
    }
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    wrap.classList.toggle("paper", !!ch.paper);
    wrap.classList.add("on");
    wrap.dataset.who = who;
  }
  function nameFor(line) {
    if (line.who === "you" || line.who === (GAME.meta.hero || "chaewon")) return state.name || DEFAULT_NAME;
    if (line.who === "narr") return "나레이션";
    const ch = GAME.characters[line.who];
    return ch ? ch.name : "나레이션";
  }
  function roleFor(line) {
    if (line.who === "you" || line.who === (GAME.meta.hero || "chaewon")) return line.tag || "2학년 견습생 · 손(각인)";
    const ch = GAME.characters[line.who];
    return line.tag || (ch ? ch.role : "");
  }
  function showDialogueBox() {
    $("dialogue").classList.remove("hidden");
    const stg = $("stage");
    if (stg) stg.classList.add("dlg-locked"); /* 대사 중 — 장면의 핫스팟·버튼·화살표·소지품에 포인터가 닿지 않게 */
    $("guideFab").classList.remove("on");
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
    const stg = $("stage");
    if (stg) stg.classList.remove("dlg-locked");
    $("dlgCue").classList.remove("on");
    const st = $("standing");
    if (st) st.classList.remove("on");
    if (dialogueState.last.length) $("guideFab").classList.add("on");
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

  /* ───────────────────────── 공용 피드백 ───────────────────────── */
  function speakerName(who) {
    const hero = GAME.meta.hero || "chaewon";
    if (who === "you" || who === hero) return state.name || DEFAULT_NAME;
    const c = GAME.characters[who];
    return c ? c.name : "되풀이의 회랑";
  }
  function feedbackBlock(who, text) {
    const key = who === "you" ? (GAME.meta.hero || "chaewon") : who;
    const ch = GAME.characters[key];
    const name = speakerName(who);
    const img = ch && ch.img
      ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>`
      : "";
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
    prog().wrong[room.id] = (prog().wrong[room.id] || 0) + 1;
    save();
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return;
    /* 방 입장·단서 대사가 떠 있으면 장치를 열지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
    if (dialogueOpen()) return;
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    if (roomSolved(room)) { showExplanation(room); return; }
    cancelDialogue();
    const pz = room.puzzle;
    if (!pz) return;
    if (pz.need && !hasItem(pz.need)) {
      Sound.sfx.lockClick();
      say(pz.needLines || [{ who: "chaewon", text: "아직 열 수 없어. 도구가 필요해." }]);
      toast(`${subjParticle(`『${engineItemDef(pz.need).name}』`)} 필요하다`, "warn");
      return;
    }
    const gate = gateState(room);
    if (!gate.ready) {
      Sound.sfx.lockClick();
      toast(`아직 보지 않은 단서 · ${gate.missing.length}곳`, "warn");
      nudgeRoomId = room.id;
      renderHotspots(room);
      say(room.gate && room.gate.nudge && room.gate.nudge.length
        ? room.gate.nudge
        : [
            { who: "chaewon", text: "잠깐. 이 봉인, 아직 열면 안 되겠어." },
            { who: "yeoreum", text: `확인하지 않은 단서가 ${gate.missing.length}개 남았어! 방 안의 물건부터 보고 오자.` },
          ]);
      updateFab(room);
      return;
    }
    wrongStreak = 0;
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "SEAL DEVICE";
    $("puzzleIcon").textContent = pz.icon || "▣";
    const body = $("puzzleBody");
    stopLockdown();
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    const render = {
      choice: renderChoice,
      fields: renderFields,
      rub: renderRub,
      divisionReel: renderDivisionReel,
      plates: renderPlates,
      vault: renderVault,
      histogram: renderHistogram,
      doors: renderDoors,
      table: renderTable,
      tape: renderTape,
      axis: renderAxis,
      final: renderFinal,
      multi: renderMulti,
    }[pz.type];
    if (!render) { body.innerHTML += "<p>이 봉인을 이 화면에서는 열 수 없습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</p>"; return; }
    try {
      render(body, pz, room, () => completePuzzle(room));
    } catch (err) {
      body.insertAdjacentHTML("beforeend",
        `<div class="device-error">이 봉인을 여는 중 문제가 생겼습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</div>`);
      if (window.console && console.error) console.error(err);
    }
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    if (puzzleCleanup) { puzzleCleanup(); puzzleCleanup = null; }
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    wrongStreak = 0;
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
    /* 장치가 건네는 도구 — 대사에서 받은 것처럼 소지품에 올린다 */
    if (room.puzzle && room.puzzle.reward) giveItem(room.puzzle.reward);
    Sound.sfx.unlock();
    Sound.sfx.lockClick();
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
      const lines = room.puzzle.solveLines || [];
      say(lines, { onDone: () => showExplanation(room) });
    }, 900);
  }

  /* ───────────────────────── 퍼즐: 공통 — 입력 정규화 ─────────────────────────
     주관식은 같은 값을 여러 꼴로 적을 수 있다. 띄어쓰기·전각 숫자·− 기호·분수(3/4)·
     소수(0.75)·끝의 마침표를 모두 같은 값으로 읽는다. */
  function normRaw(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[－−–—‒﹣]/g, "-")
      .replace(/[，,]/g, "")
      .replace(/\s+/g, "")
      .replace(/[。．]/g, ".")
      .replace(/[／⁄]/g, "/")
      .replace(/[…]/g, "")
      .trim();
  }
  function parseVal(raw) {
    let s = normRaw(raw);
    if (!s) return NaN;
    s = s.replace(/[^0-9./-]/g, "");
    if (!s || s === "-" || s === ".") return NaN;
    if (s.includes("/")) {
      const parts = s.split("/");
      if (parts.length !== 2) return NaN;
      const n = Number(parts[0]);
      const d = Number(parts[1]);
      if (!isFinite(n) || !isFinite(d) || d === 0) return NaN;
      return n / d;
    }
    const v = Number(s.replace(/\.+$/, ""));
    return isFinite(v) ? v : NaN;
  }
  function numEq(a, b) {
    const x = parseVal(a);
    const y = parseVal(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-9;
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }
  function isReduced(raw) {
    const s = normRaw(raw);
    if (!s.includes("/")) return true;
    const [a, b] = s.split("/");
    const n = Number(a), d = Number(b);
    if (!isFinite(n) || !isFinite(d) || d === 0) return true;
    return gcd(Math.round(n), Math.round(d)) === 1;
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

  /* 3연속 오답 — 잠깐 잠근다. 무작위로 넣어도 열리지 않게. */
  let wrongStreak = 0;
  function noteWrong(room, body) {
    markWrong(room);
    wrongStreak += 1;
    if (wrongStreak > 0 && wrongStreak % 3 === 0) lockdown(body, 4);
  }
  let lockdownTimer = null, lockdownVeil = null, lockdownControls = null, lockdownWas = null;
  /* 연속 오답 잠금 덮개·타이머·꺼 둔 입력을 함께 되돌린다 — 닫힘·재진입 때 옛 타이머가 새 화면을 건드리지 않게 */
  function stopLockdown() {
    if (lockdownTimer) { clearInterval(lockdownTimer); lockdownTimer = null; }
    if (lockdownVeil) { lockdownVeil.remove(); lockdownVeil = null; }
    if (lockdownControls) {
      lockdownControls.forEach((el, i) => { if (!lockdownWas[i] && el.isConnected) el.disabled = false; });
      lockdownControls = null; lockdownWas = null;
    }
  }
  function lockdown(body, sec) {
    if (!body || body.querySelector(".lockdown")) return;
    stopLockdown();
    const veil = document.createElement("div");
    veil.className = "lockdown";
    veil.innerHTML = `<div class="ld-card"><div class="ld-ring"></div>
      <div class="ld-title">잠시 기다려 주세요</div>
      <div class="ld-count">${sec}</div>
      <div class="ld-sub">연속으로 틀렸습니다. 단서를 다시 읽고 천천히 넣어 보세요.</div></div>`;
    body.appendChild(veil);
    const controls = Array.prototype.slice.call(body.querySelectorAll("input, button"));
    const was = controls.map((el) => el.disabled);
    controls.forEach((el) => { el.disabled = true; });
    lockdownVeil = veil; lockdownControls = controls; lockdownWas = was;
    let left = sec;
    lockdownTimer = setInterval(() => {
      left -= 1;
      const c = veil.querySelector(".ld-count");
      if (c) c.textContent = String(Math.max(0, left));
      if (left <= 0) stopLockdown();
    }, 1000);
  }

  function submitButton(label = "검산하기") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-primary";
    b.textContent = label;
    return b;
  }

  /* ───────────────────────── 퍼즐: choice ───────────────────────── */
  function renderChoice(body, pz, room, done) {
    const q = document.createElement("div");
    q.className = "puzzle-question";
    q.innerHTML = pz.prompt || "";
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list";
    body.appendChild(list);
    let answered = false;
    pz.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${opt.text}</span>`;
      b.addEventListener("click", () => {
        if (answered || body.querySelector(".lockdown")) return;
        Sound.sfx.click();
        if (opt.ok) {
          answered = true;
          wrongStreak = 0;
          b.classList.add("correct");
          b.querySelector(".opt-mark").textContent = "◆";
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          Sound.sfx.pickup();
          setTimeout(done, 520);
        } else {
          b.classList.add("bad");
          b.querySelector(".opt-mark").textContent = "×";
          Sound.sfx.wrong();
          shakeCard();
          recordTrap(room, opt.who, opt.feedback);
          setFeedback(body, opt.who, opt.feedback);
          noteWrong(room, body);
          setTimeout(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
        }
      });
      list.appendChild(b);
    });
  }

  /* ───────────────────────── 퍼즐: fields ───────────────────────── */
  function buildFields(container, fields, withGuide = true) {
    const grid = document.createElement("div");
    grid.className = "field-grid";
    fields.forEach((f) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span>${f.label}</span>`;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = f.width || 8;
      input.placeholder = f.example || "?";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        /* 전각 숫자·전각 마침표·유니코드 빼기표를 그 자리에서 일반 문자로 바꿔 둔다 */
        input.value = input.value
          .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
          .replace(/[－−–—‒﹣]/g, "-")
          .replace(/[．。]/g, ".")
          .replace(/[／⁄]/g, "/")
          .replace(/[^0-9./-]/g, "");
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          /* 검산 버튼이 입력칸 상자 바깥(.puzzle-actions)에 있는 퍼즐도 있다(접시대) —
             장치 창 전체에서 찾아 Enter 한 번으로 제출되게 한다 */
          const scope = container.closest("#puzzleBody") || container;
          const b = container.querySelector(".btn-primary") || scope.querySelector(".puzzle-actions .btn-primary");
          if (b && !b.disabled) b.click();
        }
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    if (withGuide) container.appendChild(inputGuide(fields));
    return grid;
  }
  /* 입력 형식 안내 — 칸 아래에 늘 남는 한 줄. placeholder는 지우면 사라지므로 따로 둔다. */
  function inputGuide(fields) {
    const el = document.createElement("div");
    el.className = "input-guide";
    const list = fields || [];
    /* 숫자만 받는 칸(숫자만·한 자리·1 또는 0)은 글자·단위를 칠 수 없다 — 입력칸이 숫자·./만 남기기 때문 */
    const numericOnly = list.length > 0 && list.every((f) => /숫자만|한 자리|1 또는 0|같으면 1|유한이면 1/.test(String(f.label || "")));
    const frac = list.some((f) => /[\/.]/.test(String(f.answer)));
    el.textContent = numericOnly
      ? "숫자·소수점·분수 기호(/)만 입력됩니다"
      : frac
        ? "소수 0.625, 분수 5/8 — 어느 꼴로 적어도 같은 값으로 읽습니다 · 단위를 붙여도 됩니다"
        : "숫자로 적으세요 · 단위를 붙여도 숫자만 읽습니다";
    return el;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  /* 오답 뒤 틀린 칸(없으면 첫 빈 칸)으로 커서를 돌려준다 — 손으로 다시 찾지 않게, 한 번 치면 덮어써진다 */
  function focusWrongField(container, fields, vals, key) {
    if (!fields || !fields.length) return;
    if (noAutoInputFocus()) return; /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않는다 */
    let f = key ? fields.find((x) => x.key === key) : null;
    if (!f && vals) f = fields.find((x) => vals[x.key] !== undefined && !numEq(vals[x.key], x.answer));
    if (!f && vals) f = fields.find((x) => !vals[x.key]);
    if (!f) f = fields[0];
    const inp = container.querySelector(`input[data-key="${f.key}"]`);
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  function fieldsForm(container, pz, room, done, label) {
    buildFields(container, pz.fields);
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton(label || "검산하기");
    actions.appendChild(btn);
    container.appendChild(actions);
    btn.addEventListener("click", () => {
      if (container.querySelector(".lockdown")) return;
      const vals = readFields(container);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(container, "chaewon", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong();
        focusWrongField(container, pz.fields, vals);
        return;
      }
      const notReduced = pz.fields.find((f) => f.reduced && !isReduced(vals[f.key]));
      if (notReduced) {
        const rm = notReduced.reducedMsg || { who: "chaewon", text: "기약분수로 접어. 분자와 분모를 같은 수로 나눠." };
        recordTrap(room, rm.who, rm.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, rm.who, rm.text);
        noteWrong(room, container);
        focusWrongField(container, pz.fields, vals);
        return;
      }
      if (pz.pairTraps && vals.num != null && vals.den != null) {
        /* 함정은 '쓴 꼴'로 견준다 — 12/99와 4/33은 값이 같아 숫자로 견주면 정답까지 잡힌다 */
        const pair = normRaw(`${vals.num}/${vals.den}`);
        const hitKey = Object.keys(pz.pairTraps).find((k) => normRaw(k) === pair);
        if (hitKey) {
          const pt = pz.pairTraps[hitKey];
          recordTrap(room, pt.who, pt.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(container, pt.who, pt.text);
          noteWrong(room, container);
          focusWrongField(container, pz.fields, vals);
          return;
        }
      }
      if (pz.requireReduced && pz.fields.some((f) => f.key === "num" || f.key === "den")) {
        const pair = `${vals.num || ""}/${vals.den || ""}`;
        if (!isReduced(pair)) {
          const rt = pz.reducedTrap || { who: "chaewon", text: "약분이 남았어. 분자와 분모를 같은 수로 나눠서 기약분수로 만들어." };
          recordTrap(room, rt.who, rt.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(container, rt.who, rt.text);
          noteWrong(room, container);
          focusWrongField(container, pz.fields, vals);
          return;
        }
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, trap.who, trap.text);
        noteWrong(room, container);
        focusWrongField(container, pz.fields, vals);
        return;
      }
      const allRight = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!allRight) {
        const w = pz.wrong || { who: "chaewon", text: "…잠깐. 다시 세어 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, w.who, w.text);
        noteWrong(room, container);
        focusWrongField(container, pz.fields, vals);
        return;
      }
      wrongStreak = 0;
      btn.disabled = true;
      Sound.sfx.pickup();
      done();
    });
    return btn;
  }
  function renderFields(body, pz, room, done) {
    if (pz.dataNote) {
      const n = document.createElement("div");
      n.className = "data-note";
      n.innerHTML = pz.dataNote;
      body.appendChild(n);
    }
    fieldsForm(body, pz, room, done);
  }

  /* ───────────────────────── 퍼즐: rub — 연필 소묘 / 지우개 ───────────────────────── */
  function renderRub(body, pz, room, done) {
    const COLS = 26, ROWS = 10;
    const stage = document.createElement("div");
    stage.className = "rub-stage" + (pz.tool === "eraser" ? " eraser" : "");
    const under = document.createElement("div");
    under.className = "rub-under";
    under.innerHTML = (pz.reveal && pz.reveal.hidden) || "";
    const cover = document.createElement("div");
    cover.className = "rub-cover";
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = document.createElement("span");
      c.className = "rc";
      cover.appendChild(c);
    }
    const tip = document.createElement("div");
    tip.className = "rub-tip";
    tip.textContent = (pz.reveal && pz.reveal.hint) || "문질러서 지우세요.";
    const meter = document.createElement("div");
    meter.className = "rub-meter";
    meter.innerHTML = "<span></span>";
    stage.appendChild(under);
    stage.appendChild(cover);
    stage.appendChild(tip);
    stage.appendChild(meter);
    body.appendChild(stage);

    const form = document.createElement("div");
    form.className = "rub-form off";
    body.appendChild(form);

    const cleared = new Set();
    /* 창을 닫아도 문지른 만큼은 남는다 — 손이 다시 처음부터 움직이지 않게 */
    const store = prog().pz[room.id] = prog().pz[room.id] || {};
    let revealed = false;
    let rubbing = false;
    let last = null;
    function persistRub() {
      store.rub = Array.from(cleared);
      save();
    }

    function clearAt(x, y) {
      const r = cover.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = Math.floor(((x - r.left) / r.width) * COLS);
      const cy = Math.floor(((y - r.top) / r.height) * ROWS);
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const row = cy + dr, col = cx + dc;
          if (row < 0 || row >= ROWS || col < 0 || col >= COLS) continue;
          const key = row * COLS + col;
          if (cleared.has(key)) continue;
          cleared.add(key);
          const el = cover.children[key];
          if (el) el.classList.add("gone");
        }
      }
      meter.firstChild.style.width = Math.min(100, (cleared.size / (COLS * ROWS)) * 100) + "%";
      if (!revealed && cleared.size / (COLS * ROWS) > 0.52) reveal();
    }
    function reveal() {
      if (revealed) return;
      revealed = true;
      cover.classList.add("done");
      stage.classList.add("done");
      tip.textContent = (pz.reveal && pz.reveal.after) || "드러났다.";
      const altBtn = stage.querySelector(".rub-alt");
      if (altBtn) altBtn.hidden = true;   /* 다 드러난 뒤에는 문지르기 버튼을 남기지 않는다 */
      Sound.sfx.paper();
      Sound.sfx.pickup();
      store.rub = [];
      save();
      form.classList.remove("off");
      fieldsForm(form, pz, room, done);
      const fb = form.querySelector(".field input");
      /* 손가락으로 문질렀을 때 입력칸이 저절로 잡혀 모바일 키보드가 올라오지 않게 —
         키보드 조작이거나 마우스가 있는 기기에서만 첫 칸으로 커서를 옮긴다 */
      if (fb && !noAutoInputFocus()) setTimeout(() => fb.focus({ preventScroll: true }), 120);
      relayout();
    }

    cover.addEventListener("pointerdown", (e) => {
      if (revealed) return;
      rubbing = true;
      last = { x: e.clientX, y: e.clientY };
      clearAt(e.clientX, e.clientY);
      if (cover.setPointerCapture) { try { cover.setPointerCapture(e.pointerId); } catch (err) {} }
      e.preventDefault();
    });
    cover.addEventListener("pointermove", (e) => {
      if (!rubbing || revealed) return;
      if (last) {
        const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        if (dist > 4) {
          const n = Math.min(40, Math.max(1, Math.floor(dist / 6)));
          for (let i = 1; i <= n; i++) {
            clearAt(last.x + ((e.clientX - last.x) * i) / n, last.y + ((e.clientY - last.y) * i) / n);
          }
          last = { x: e.clientX, y: e.clientY };
          const fb = body.querySelector(".fb");
          if (fb) fb.remove();
        }
      }
    });
    const stop = () => { rubbing = false; last = null; persistRub(); };
    cover.addEventListener("pointerup", stop);
    cover.addEventListener("pointercancel", stop);
    cover.addEventListener("pointerleave", stop);

    /* 손가락이 불편한 기기 — 같은 일을 버튼으로 */
    const alt = document.createElement("button");
    alt.type = "button";
    alt.className = "rub-alt";
    alt.textContent = pz.tool === "eraser" ? "지우개로 문지르기 (누르고 있기)" : "연필로 문지르기 (누르고 있기)";
    const hold = setInterval(() => {
      if (!alt.dataset.down || revealed) return;
      const r = cover.getBoundingClientRect();
      clearAt(r.left + Math.random() * r.width, r.top + Math.random() * r.height);
    }, 60);
    alt.addEventListener("pointerdown", () => { alt.dataset.down = "1"; });
    alt.addEventListener("pointerup", () => { delete alt.dataset.down; });
    alt.addEventListener("pointerleave", () => { delete alt.dataset.down; });
    alt.addEventListener("click", () => {
      if (revealed) return;
      setTimeout(persistRub, 0);
      const r = cover.getBoundingClientRect();
      /* 한 번 눌러도 손으로 문지른 만큼 — 5×5칸을 지운다 (드래그가 어려운 기기용) */
      const cx = r.left + (0.08 + Math.random() * 0.84) * r.width;
      const cy = r.top + (0.1 + Math.random() * 0.8) * r.height;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          clearAt(cx + (dx * r.width) / 26, cy + (dy * r.height) / 10);
        }
      }
    });
    stage.appendChild(alt);
    puzzleCleanup = () => { clearInterval(hold); persistRub(); };
    /* 지난번에 문지른 자국 복원 */
    const prevCells = Array.isArray(store.rub) ? store.rub : [];
    prevCells.forEach((k) => {
      const el = cover.children[k];
      if (el && !cleared.has(k)) { cleared.add(k); el.classList.add("gone"); }
    });
    if (cleared.size) {
      meter.firstChild.style.width = Math.min(100, (cleared.size / (COLS * ROWS)) * 100) + "%";
      if (cleared.size / (COLS * ROWS) > 0.52) reveal();
    }
  }

  /* ───────────────────────── 퍼즐: divisionReel — 나눗셈 릴 ───────────────────────── */
  function renderDivisionReel(body, pz, room, done) {
    /* 창을 닫거나 Esc로 나가도 닫은 수 띠는 기억한다 — 처음부터 다시 찍지 않게 */
    const store = prog().pz[room.id] = prog().pz[room.id] || {};
    let idx = Math.max(0, Math.min(store.reel || 0, pz.cases.length - 1));
    let sel = { start: null, end: null };
    const wrap = document.createElement("div");
    wrap.className = "reel-wrap";
    body.appendChild(wrap);

    function renderCase(focusNew) {
      const c = pz.cases[idx];
      if (!c) { done(); return; }
      sel = { start: null, end: null };
      wrap.innerHTML = "";

      const head = document.createElement("div");
      head.className = "reel-head";
      head.innerHTML = `<span class="rh-label">수 띠 ${idx + 1} · ${esc(c.label)}</span>
        <span class="rh-count">${idx + 1} / ${pz.cases.length}</span>`;
      wrap.appendChild(head);

      const tape = document.createElement("div");
      tape.className = "reel-tape";
      const digits = document.createElement("div");
      digits.className = "reel-digits";
      c.digits.forEach((d, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "reel-digit";
        b.dataset.i = String(i);
        b.innerHTML = `<span class="rd-step">${esc(c.steps[i] || "")}</span>
          <span class="rd-num">${esc(d)}</span>
          <span class="rd-rem">${c.remainders[i] != null ? "나머지 " + esc(c.remainders[i]) : ""}</span>`;
        b.setAttribute("aria-label", `${i + 1}번째 자리 ${d}, ${c.steps[i] || ""}`);
        b.addEventListener("click", () => pick(i));
        digits.appendChild(b);
      });
      tape.appendChild(digits);
      wrap.appendChild(tape);

      const note = document.createElement("div");
      note.className = "reel-note";
      note.textContent = c.note || "";
      wrap.appendChild(note);

      const prev = document.createElement("div");
      prev.className = "reel-prev";
      wrap.appendChild(prev);

      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const undo = document.createElement("button");
      undo.type = "button";
      undo.className = "btn-ghost small";
      undo.textContent = "다시 찍기";
      undo.addEventListener("click", () => { sel = { start: null, end: null }; paint(); });
      const close = submitButton("마디 닫기");
      actions.appendChild(undo);
      actions.appendChild(close);
      wrap.appendChild(actions);

      close.addEventListener("click", () => {
        if (wrap.querySelector(".lockdown")) return;
        if (sel.start === null) {
          setFeedback(wrap, "chaewon", "아직 점을 안 찍었어. 되풀이가 시작되는 숫자를 눌러.");
          Sound.sfx.wrong();
          return;
        }
        const s = Math.min(sel.start, sel.end === null ? sel.start : sel.end);
        const e = Math.max(sel.start, sel.end === null ? sel.start : sel.end);
        const picked = c.digits.slice(s, e + 1).join("");
        /* 마디를 여러 번 이어 찍어도(666, 1818) 같은 마디로 읽는다 */
        const rep = String(c.repetend || "");
        const okBlock = !!rep && picked.length >= rep.length && picked.length % rep.length === 0
          && picked === rep.repeat(picked.length / rep.length);
        if (!okBlock) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, pz.wrong.who, pz.wrong.text);
          recordTrap(room, pz.wrong.who, pz.wrong.text);
          noteWrong(room, wrap);
          sel = { start: null, end: null };
          paint();
          return;
        }
        wrongStreak = 0;
        punch(digits, s, e);
        digits.querySelectorAll("button").forEach((b) => (b.disabled = true));
        close.disabled = true;
        undo.disabled = true;
        Sound.sfx.punch();
        setFeedback(wrap, "yeoreum", `마디 ${rep || picked}. 닫혔어!`);
        idx += 1;
        store.reel = idx;
        save();
        setTimeout(() => renderCase(true), 820);
      });

      function pick(i) {
        if (wrap.querySelector(".lockdown")) return;
        Sound.sfx.click();
        if (sel.start === null) sel.start = i;
        else if (sel.end === null && i !== sel.start) sel.end = i;
        else { sel = { start: i, end: null }; }
        paint();
      }
      function paint() {
        const s = sel.start === null ? null : Math.min(sel.start, sel.end === null ? sel.start : sel.end);
        const e = sel.start === null ? null : Math.max(sel.start, sel.end === null ? sel.start : sel.end);
        digits.querySelectorAll(".reel-digit").forEach((b, i) => {
          b.classList.toggle("on", s !== null && i >= s && i <= e);
          b.classList.toggle("edge", s !== null && (i === s || i === e));
        });
        if (sel.start === null) {
          prev.innerHTML = "① 되풀이가 시작되는 숫자를 누르세요. ② 끝나는 숫자를 누르면 그 사이가 마디가 됩니다.";
        } else if (sel.end === null) {
          prev.innerHTML = `시작 <b>${esc(c.digits[sel.start])}</b> — 이제 끝나는 숫자를 누르세요. (한 자리 마디면 같은 자리를 한 번 더)`;
        } else {
          const txt = c.digits.slice(s, e + 1).join("");
          prev.innerHTML = `마디 <b class="mono">${esc(txt)}</b> · ${e - s + 1}자리`;
        }
      }
      paint();
      /* 키보드로 마디를 닫았으면 다음 수 띠의 첫 숫자 칸으로 초점을 넘긴다 */
      if (focusNew && kbMode) {
        const first = digits.querySelector(".reel-digit");
        if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) {} }, 60);
      }
    }
    function punch(digits, s, e) {
      digits.querySelectorAll(".reel-digit").forEach((b, i) => {
        if (i === s || i === e) b.classList.add("punched");
        b.classList.add("closed");
      });
      const mark = document.createElement("div");
      mark.className = "reel-punched";
      mark.textContent = "딱";
      wrap.appendChild(mark);
      setTimeout(() => mark.remove(), 700);
    }
    renderCase();
  }

  /* 접시 줄에서 틀린 컵의 입력칸으로 커서를 돌려준다 */
  function focusRowInput(rows, i) {
    const row = rows && rows[i];
    const inp = row && row.querySelector("input");
    if (!inp) return;
    /* 어느 줄이 틀렸는지 한눈에 — 잠깐 붉게 표시 */
    row.classList.add("bad");
    setTimeout(() => row.classList.remove("bad"), 1400);
    if (noAutoInputFocus()) return; /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않는다 */
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) {}
  }

  /* ───────────────────────── 퍼즐: plates — 9·99·90 접시 ───────────────────────── */
  function renderPlates(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "plates-wrap mode-" + (pz.mode || "pour");
    body.appendChild(wrap);

    if (pz.mode === "scale") {
      const cup = document.createElement("div");
      cup.className = "plate-cup";
      cup.innerHTML = `<div class="cup-dec">${pz.dec.prefix}${R(pz.dec.rep)}</div>
        <div class="cup-cap">되풀이가 첫 자리부터가 아니다</div>`;
      wrap.appendChild(cup);

      const pair = [];
      const scaleRow = document.createElement("div");
      scaleRow.className = "scale-row";
      const pairNote = document.createElement("div");
      pairNote.className = "scale-note";
      pz.scales.forEach((s) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "scale-chip";
        b.dataset.v = s;
        b.innerHTML = `<span class="sc-x">×</span>${esc(s)}`;
        b.addEventListener("click", () => {
          if (wrap.querySelector(".lockdown")) return;
          Sound.sfx.click();
          const at = pair.indexOf(s);
          if (at >= 0) pair.splice(at, 1);
          else { pair.push(s); if (pair.length > 2) pair.shift(); }
          scaleRow.querySelectorAll(".scale-chip").forEach((x) => x.classList.toggle("on", pair.includes(x.dataset.v)));
          pairNote.innerHTML = pair.length === 2
            ? `<b>${esc(pair[0])}배 · ${esc(pair[1])}배</b> → 남는 수 ${Math.abs(Number(pair[0]) - Number(pair[1]))}`
            : "곱할 수 두 개를 고르세요.";
        });
        scaleRow.appendChild(b);
      });
      wrap.appendChild(scaleRow);
      wrap.appendChild(pairNote);

      const box = document.createElement("div");
      box.className = "plate-fields";
      wrap.appendChild(box);
      buildFields(box, [pz.field]);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("겹쳐서 빼기");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      btn.addEventListener("click", () => {
        if (wrap.querySelector(".lockdown")) return;
        const vals = readFields(box);
        if (pair.length !== 2) {
          setFeedback(wrap, "yeoreum", "곱할 수를 두 개 골라야 해! 10배와 100배.");
          Sound.sfx.wrong();
          return;
        }
        if (vals[pz.field.key] === "") { setFeedback(wrap, "chaewon", "빈칸을 채워."); Sound.sfx.wrong(); return; }
        const okPair = [...pair].sort((a, b) => Number(a) - Number(b)).join(",") === [...pz.needPair].sort((a, b) => Number(a) - Number(b)).join(",");
        if (!okPair) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "yeoreum", "겹친 자리가 어긋났어! 되풀이가 시작되는 자리까지 옮기는 두 수를 골라야 해.");
          noteWrong(room, wrap);
          return;
        }
        const trap = findTrap([Object.assign({ traps: pz.traps }, pz.field)], vals);
        if (trap) {
          Sound.sfx.wrong(); shakeCard(); setFeedback(wrap, trap.who, trap.text);
          recordTrap(room, trap.who, trap.text);
          noteWrong(room, wrap);
          return;
        }
        if (!numEq(vals[pz.field.key], pz.field.answer)) {
          Sound.sfx.wrong(); shakeCard(); setFeedback(wrap, pz.wrong.who, pz.wrong.text);
          recordTrap(room, pz.wrong.who, pz.wrong.text);
          noteWrong(room, wrap);
          focusWrongField(wrap, [pz.field], vals, pz.field.key);
          return;
        }
        if (!isReduced(vals[pz.field.key])) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "chaewon", "값은 맞아. 다만 기약분수로 접어. 분자와 분모를 같은 수로 나눠.");
          focusWrongField(wrap, [pz.field], vals, pz.field.key);
          noteWrong(room, wrap);
          return;
        }
        wrongStreak = 0;
        btn.disabled = true;
        Sound.sfx.pickup();
        done();
      });
      return;
    }

    /* pour mode — 컵 세 개를 각각 접시에 붓는다 */
    /* 컵 세 개가 같은 형식으로 묻는다 — 안내는 맨 위에 한 번만 */
    wrap.appendChild(inputGuide(pz.cups.map((c) => ({ answer: c.frac }))));
    pz.cups.forEach((c, ci) => {
      const row = document.createElement("div");
      row.className = "plate-row";
      row.innerHTML = `<div class="plate-cup"><div class="cup-dec">${c.prefix}${R(esc(c.rep))}</div><div class="cup-cap">${ci + 1}번 컵</div></div>`;
      const plates = document.createElement("div");
      plates.className = "plate-picks";
      pz.plates.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "plate-chip";
        b.dataset.v = p;
        b.innerHTML = `<span class="pc-num">${esc(p)}</span><span class="pc-cap">접시</span>`;
        b.addEventListener("click", () => {
          if (wrap.querySelector(".lockdown")) return;
          Sound.sfx.click();
          row.dataset.pick = p;
          plates.querySelectorAll(".plate-chip").forEach((x) => x.classList.toggle("on", x.dataset.v === p));
        });
        plates.appendChild(b);
      });
      row.appendChild(plates);
      const box = document.createElement("div");
      box.className = "plate-frac";
      buildFields(box, [{ key: "f", label: "되돌아온 분수", answer: c.frac, width: 7, example: "예: 1/4" }], false);
      row.appendChild(box);
      wrap.appendChild(row);
    });

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("접시에 붓기");
    actions.appendChild(btn);
    wrap.appendChild(actions);

    btn.addEventListener("click", () => {
      if (wrap.querySelector(".lockdown")) return;
      const rows = Array.prototype.slice.call(wrap.querySelectorAll(".plate-row"));
      for (let i = 0; i < pz.cups.length; i++) {
        if (!rows[i].dataset.pick) {
          Sound.sfx.wrong();
          setFeedback(wrap, "yeoreum", `${i + 1}번 컵의 접시를 아직 안 골랐어!`);
          return;
        }
        const inp = rows[i].querySelector("input");
        if (!inp || !inp.value.trim()) {
          Sound.sfx.wrong();
          setFeedback(wrap, "chaewon", `${i + 1}번 컵의 분수를 적어.`);
          return;
        }
      }
      for (let i = 0; i < pz.cups.length; i++) {
        const c = pz.cups[i];
        const picked = rows[i].dataset.pick;
        const inp = rows[i].querySelector("input");
        if (picked !== c.plate) {
          Sound.sfx.wrong(); shakeCard();
          const msg = picked === "90"
            ? "90은 되풀이하지 않는 자리가 앞에 있을 때야. 이 컵은 첫 자리부터 되풀이해."
            : picked === "99"
              ? "99는 마디가 두 자리일 때야. 이 컵은 마디가 한 자리야."
              : "이 컵에 맞는 접시가 아니야. 마디가 몇 자리인지 봐.";
          setFeedback(wrap, "chaewon", msg);
          noteWrong(room, wrap);
          focusRowInput(rows, i);
          return;
        }
        const ft = c.traps && c.traps.frac;
        if (ft) {
          let hit = null;
          for (const k of Object.keys(ft)) { if (numEq(inp.value, k)) { hit = ft[k]; break; } }
          if (hit) {
            Sound.sfx.wrong(); shakeCard(); setFeedback(wrap, hit.who, hit.text);
            recordTrap(room, hit.who, hit.text);
            noteWrong(room, wrap);
            focusRowInput(rows, i);
            return;
          }
        }
        if (!numEq(inp.value, c.frac)) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "chaewon", `${i + 1}번 컵이 안 맞아. 10배 해서 빼고, 남은 수로 나눠 봐.`);
          noteWrong(room, wrap);
          focusRowInput(rows, i);
          return;
        }
      }
      wrongStreak = 0;
      btn.disabled = true;
      Sound.sfx.pickup();
      done();
    });
  }

  /* ───────────────────────── 퍼즐: vault — 금고 ───────────────────────── */
  function renderVault(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "vault-wrap";
    const dial = document.createElement("div");
    dial.className = "vault-dial";
    dial.innerHTML = `<div class="vd-ring"></div><div class="vd-dec">${pz.dec}</div><div class="vd-cap">${pz.mode === "frac" ? "분자 · 분모" : "기약분수의 분모"}</div>`;
    wrap.appendChild(dial);
    body.appendChild(wrap);

    const box = document.createElement("div");
    box.className = "vault-fields";
    wrap.appendChild(box);
    const dj = (pz.mode === "frac" || pz.fields)
      ? pz
      : Object.assign({}, pz, { fields: [Object.assign({ traps: pz.traps }, pz.field)] });
    fieldsForm(box, dj, room, () => {
      const snip = document.createElement("div");
      snip.className = "snip-line";
      snip.innerHTML = "<span>✂</span>";
      body.appendChild(snip);
      Sound.sfx.snip();
      setTimeout(done, 900);
    }, pz.mode === "frac" ? "원판 돌리기" : "문 열기");
  }

  /* ───────────────────────── 퍼즐: histogram ───────────────────────── */
  function renderHistogram(body, pz, room, done) {
    const note = document.createElement("div");
    note.className = "data-note";
    note.textContent = pz.dataNote || "";
    body.appendChild(note);

    const chart = document.createElement("div");
    chart.className = "histo";
    const max = Math.max(...pz.classes.map((c) => c.freq));
    pz.classes.forEach((c, i) => {
      const col = document.createElement("button");
      col.type = "button";
      col.className = "histo-col";
      col.setAttribute("aria-label", `${c.label}, 도수 ${c.freq}`);
      col.innerHTML = `<span class="histo-val">${c.freq}</span>
        <span class="histo-bar" style="height:${Math.max(8, (c.freq / max) * 100)}%"></span>
        <span class="histo-x">${esc(c.short)}</span>`;
      col.addEventListener("click", () => {
        Sound.sfx.pen();
        chart.querySelectorAll(".histo-col").forEach((x) => x.classList.remove("on"));
        col.classList.add("on");
        info.textContent = `${c.label} · 도수 ${c.freq}`;
      });
      chart.appendChild(col);
    });
    body.appendChild(chart);

    const info = document.createElement("div");
    info.className = "histo-info";
    info.textContent = "막대를 눌러 계급과 도수를 확인하세요.";
    body.appendChild(info);

    buildFields(body, pz.fields);
    const q = document.createElement("div");
    q.className = "puzzle-question small";
    q.textContent = pz.choice.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    pz.choice.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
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
    const btn = submitButton("세 가지 검산");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "harin", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
      }
      const fieldsOk = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!fieldsOk) {
        markWrong(room);
        const w = pz.wrong || { who: "chaewon", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "chaewon", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
        Sound.sfx.wrong(); return;
      }
      if (!picked.ok) {
        markWrong(room); recordTrap(room, picked.who, picked.feedback);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, picked.who, picked.feedback);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null; return;
      }
      btn.disabled = true; Sound.sfx.pickup(); done();
    });
  }

  /* ───────────────────────── 퍼즐: doors ───────────────────────── */
  function renderDoors(body, pz, room, done) {
    if (pz.dataNote) {
      const n = document.createElement("div");
      n.className = "data-note";
      n.textContent = pz.dataNote;
      body.appendChild(n);
    }
    const grid = document.createElement("div");
    grid.className = "doors";
    const inputs = [];
    pz.doors.forEach((d) => {
      const card = document.createElement("div");
      card.className = "door " + (d.tone || "") + (d.locked ? " locked" : "");
      card.innerHTML = `<div class="door-top"><span class="door-no">${d.locked ? "◌" : "◈"}</span><span class="door-name">${esc(d.name)}</span></div>
        <div class="door-plate">${d.locked ? esc(d.note || "잠김") : esc(d.question)}</div>`;
      if (!d.locked) {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.inputMode = "decimal";
        inp.autocomplete = "off";
        inp.maxLength = d.width || 4;
        inp.placeholder = "?";
        inp.setAttribute("aria-label", `${d.name}의 답`);
        inp.dataset.key = d.key;
        inp.addEventListener("input", () => {
          inp.value = inp.value.replace(/[^0-9.\-]/g, "");
          const fb = document.querySelector("#puzzleBody .fb");
          if (fb) fb.remove();
        });
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); const b = body.querySelector(".puzzle-actions .btn-primary"); if (b) b.click(); }
        });
        card.appendChild(inp);
        inputs.push({ d, inp });
      }
      grid.appendChild(card);
    });
    body.appendChild(grid);

    let followPicked = null;
    const followWrap = document.createElement("div");
    followWrap.className = "follow-wrap";
    body.appendChild(followWrap);

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton(pz.followUp ? "세 값을 검산" : "문 열기");
    actions.appendChild(btn);
    body.appendChild(actions);

    function showFollowUp() {
      followWrap.innerHTML = "";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.followUp.prompt;
      followWrap.appendChild(q);
      const list = document.createElement("div");
      list.className = "opt-list compact";
      followWrap.appendChild(list);
      pz.followUp.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          if (followPicked && followPicked.ok) return;
          Sound.sfx.click();
          if (opt.ok) {
            followPicked = opt;
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup();
            setTimeout(done, 520);
          } else {
            markWrong(room); recordTrap(room, opt.who, opt.feedback);
            Sound.sfx.wrong(); shakeCard(); setFeedback(body, opt.who, opt.feedback);
          }
        });
        list.appendChild(b);
      });
      followWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      const vals = {};
      inputs.forEach(({ d, inp }) => (vals[d.key] = inp.value.trim()));
      if (inputs.some(({ d }) => vals[d.key] === "")) {
        setFeedback(body, "yeoreum", "세 문 모두 답을 넣어야 해. 하나씩.");
        Sound.sfx.wrong(); return;
      }
      for (const { d } of inputs) {
        if (numEq(vals[d.key], d.answer)) continue;
        if (d.traps) {
          for (const k of Object.keys(d.traps)) {
            if (numEq(vals[d.key], k)) {
              const t = d.traps[k];
              markWrong(room); recordTrap(room, t.who, t.text);
              Sound.sfx.wrong(); shakeCard(); setFeedback(body, t.who, t.text); return;
            }
          }
        }
      }
      const allOk = inputs.every(({ d }) => numEq(vals[d.key], d.answer));
      if (!allOk) {
        markWrong(room);
        const w = pz.wrong || { who: "yeoreum", text: "…잠깐. 문마다 묻는 게 달라." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (pz.followUp && !followPicked) {
        btn.disabled = true;
        Sound.sfx.pickup();
        showFollowUp();
        return;
      }
      btn.disabled = true; Sound.sfx.pickup(); done();
    });
  }

  /* ───────────────────────── 퍼즐: table (위조 찾기) ───────────────────────── */
  function tableHTML(rows, total, unit, opts = {}) {
    let html = `<div class="table-wrap"><table class="data-table"><thead><tr><th>시간대</th><th>도수(${unit})</th><th>상대도수</th></tr></thead><tbody>`;
    rows.forEach((r, i) => {
      if (r.blank) {
        html += `<tr class="row blank" data-i="${i}"><td>${esc(r.label)}</td><td><button type="button" class="cell-btn blank-cell" data-i="${i}">—</button></td><td><button type="button" class="cell-btn blank-cell" data-i="${i}">—</button></td></tr>`;
      } else {
        html += `<tr class="row" data-i="${i}"><td>${esc(r.label)}</td>
          <td><button type="button" class="cell-btn" data-i="${i}" data-col="freq">${r.freq}</button></td>
          <td><button type="button" class="cell-btn" data-i="${i}" data-col="rel">${esc(r.rel)}</button></td></tr>`;
      }
    });
    html += `</tbody><tfoot><tr><th>합계</th><th>${total}</th><th>1.000</th></tr></tfoot></table></div>`;
    return html;
  }

  function renderTable(body, pz, room, done) {
    const repaired = !!prog().repairs[room.id];
    const rows = pz.rows.map((r) => ({ ...r }));
    if (repaired && pz.type === "table") {
      const bad = rows.find((r) => r.tamper);
      if (bad) { bad.freq = bad.trueFreq; bad.rel = bad.trueRel; bad.tamper = false; }
    }
    const wrap = document.createElement("div");
    wrap.className = "puzzle-table";
    body.appendChild(wrap);
    wrap.innerHTML = tableHTML(rows, pz.total, pz.unitLabel || "일");

    const audit = document.createElement("div");
    audit.className = "audit-line";
    audit.textContent = "칸을 눌러 검산하세요. 도수 ÷ 전체 = 상대도수.";
    wrap.appendChild(audit);

    const sumBtn = document.createElement("button");
    sumBtn.type = "button";
    sumBtn.className = "btn-ghost small sum-btn";
    sumBtn.textContent = "합계 검산";
    wrap.appendChild(sumBtn);

    const rowFallback = document.createElement("div");
    rowFallback.className = "tape-fallback";
    rowFallback.innerHTML = `<label class="inline-num">칸 번호 <input type="text" inputmode="numeric" maxlength="1" aria-label="칸 번호 (1~6)"></label>`;
    const rowFallbackBtn = document.createElement("button");
    rowFallbackBtn.type = "button"; rowFallbackBtn.className = "btn-ghost small"; rowFallbackBtn.textContent = "검산";
    rowFallback.appendChild(rowFallbackBtn);
    wrap.appendChild(rowFallback);
    const rowInput = rowFallback.querySelector("input");
    const runRowFallback = () => {
      const n = Number(rowInput.value.trim());
      if (!n || n < 1 || n > rows.length) {
        setFeedback(body, "yeoreum", "1번부터 6번까지야. 시간대 순서대로야.");
        return;
      }
      auditRow(n - 1);
      const tr = wrap.querySelector(`tr[data-i="${n - 1}"]`);
      if (tr) tr.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    rowFallbackBtn.addEventListener("click", () => { Sound.sfx.pen(); runRowFallback(); });
    rowInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); runRowFallback(); } });

    const repairWrap = document.createElement("div");
    repairWrap.className = "repair-wrap";
    body.appendChild(repairWrap);

    const afterWrap = document.createElement("div");
    afterWrap.className = "after-wrap";
    body.appendChild(afterWrap);

    function auditRow(i) {
      const r = rows[i];
      const tr = wrap.querySelector(`tr[data-i="${i}"]`);
      if (!r) return;
      Sound.sfx.pen();
      if (r.blank) {
        audit.innerHTML = `<b>${esc(r.label)}</b> · 기록 없음. 도수도 상대도수도 적혀 있지 않다.`;
        tr.classList.add("audited");
        return;
      }
      if (r.odd) {
        audit.innerHTML = `<b>${esc(r.label)}</b> · 이 띠의 기록은 <b>${esc(r.stamp)}</b>. 상자 라벨(05:00)과 다르다.`;
        tr.classList.add("audited", "bad");
        return;
      }
      if (pz.type === "tape") {
        audit.innerHTML = `<b>${esc(r.label)}</b> · ${r.freq} ÷ ${pz.total} = ${(r.freq / pz.total).toFixed(3)} → 표의 ${esc(r.rel)} ${Math.abs(r.freq / pz.total - Number(r.rel)) < 0.0015 ? "✓" : "✗"}`;
        tr.classList.add("audited");
        return;
      }
      const calc = r.freq / pz.total;
      const shown = Number(r.rel);
      const ok = Math.abs(calc - shown) < 0.0015;
      if (r.tamper) {
        audit.innerHTML = `<b>${esc(r.label)}</b> · ${r.freq} ÷ ${pz.total} = <b>${calc.toFixed(3)}</b>. 그런데 표에는 ${esc(r.rel)}. …맞지 않는다.`;
        tr.classList.add("audited", "bad");
        openRepair();
      } else {
        audit.innerHTML = `<b>${esc(r.label)}</b> · ${r.freq} ÷ ${pz.total} = ${calc.toFixed(3)} → 표의 ${esc(r.rel)} ✓`;
        tr.classList.add("audited");
      }
    }

    function openRepair() {
      if (repairWrap.dataset.open) return;
      repairWrap.dataset.open = "1";
      repairWrap.innerHTML = `<div class="repair"><div class="repair-q">${esc(pz.repairPrompt)}</div></div>`;
      const field = document.createElement("label");
      field.className = "field inline-field";
      field.innerHTML = "<span>실제 도수</span>";
      const input = document.createElement("input");
      input.type = "text"; input.inputMode = "numeric"; input.maxLength = 4; input.placeholder = "?";
      input.setAttribute("aria-label", "05:00의 실제 도수");
      input.addEventListener("input", () => { input.value = input.value.replace(/[^0-9]/g, ""); });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submitRepair(); } });
      field.appendChild(input);
      repairWrap.querySelector(".repair").appendChild(field);
      const rb = document.createElement("button");
      rb.type = "button"; rb.className = "btn-primary small"; rb.textContent = "표 고치기";
      repairWrap.querySelector(".repair").appendChild(rb);
      rb.addEventListener("click", submitRepair);
      if (!noAutoInputFocus()) input.focus();

      function submitRepair() {
        const v = input.value.trim();
        if (v === "") return;
        if (numEq(v, pz.repairAnswer)) {
          prog().repairs[room.id] = true;
          save();
          const stale = body.querySelector(".fb");
          if (stale) stale.remove();
          Sound.sfx.unlock();
          repairWrap.innerHTML = `<div class="repair-ok">표가 고쳐졌다. 05:00 = ${pz.repairAnswer}일. 합계 1,000일, 상대도수의 합 1.000.</div>`;
          const bad = rows.find((r) => r.tamper);
          if (bad) { bad.freq = bad.trueFreq; bad.rel = bad.trueRel; bad.tamper = false; }
          /* 표만 새로 그린다 — 검산 버튼·칸 번호 입력은 그대로 두고 다시 연결한다 */
          const tw = wrap.querySelector(".table-wrap");
          if (tw) tw.outerHTML = tableHTML(rows, pz.total, "일");
          bindCells();
          audit.innerHTML = "합계 검산 · 도수 합 1,000 ✓ · 상대도수 합 1.000 ✓";
          showAfter();
        } else {
          markWrong(room);
          let fb = pz.repairTraps && pz.repairTraps[String(v)];
          if (!fb) {
            for (const k of Object.keys(pz.repairTraps || {})) if (numEq(v, k)) fb = pz.repairTraps[k];
          }
          if (!fb) fb = { who: "yeoreum", text: "190 ÷ 1,000이 0.09가 되려면, 도수는 90이어야 해." };
          recordTrap(room, fb.who, fb.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(body, fb.who, fb.text);
        }
      }
    }

    function showAfter() {
      if (!pz.after || afterWrap.dataset.open) return;
      afterWrap.dataset.open = "1";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.after.prompt;
      afterWrap.appendChild(q);
      const list = document.createElement("div");
      list.className = "opt-list compact";
      afterWrap.appendChild(list);
      pz.after.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          Sound.sfx.click();
          if (opt.ok) {
            b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup();
            setTimeout(done, 520);
          } else {
            markWrong(room); recordTrap(room, opt.who, opt.feedback);
            Sound.sfx.wrong(); shakeCard(); setFeedback(body, opt.who, opt.feedback);
          }
        });
        list.appendChild(b);
      });
      afterWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    function bindCells() {
      wrap.querySelectorAll(".cell-btn").forEach((cell) => {
        cell.addEventListener("click", () => auditRow(Number(cell.dataset.i)));
      });
    }
    bindCells();
    sumBtn.addEventListener("click", () => {
      Sound.sfx.pen();
      const sumF = rows.reduce((s, r) => s + (r.blank ? 0 : r.freq), 0);
      const sumR = rows.reduce((s, r) => s + (r.blank ? 0 : Number(r.rel)), 0);
      audit.innerHTML = `합계 검산 · 도수 ${sumF} / ${pz.total} ${sumF === pz.total ? "✓" : "✗"} · 상대도수 ${sumR.toFixed(3)} / 1.000 ${Math.abs(sumR - 1) < 0.0015 ? "✓" : "✗"}`;
      if (sumF !== pz.total) audit.innerHTML += " — 합이 맞지 않는 칸이 있다.";
    });

    if (repaired && pz.after) {
      audit.innerHTML = "표는 이미 고쳐져 있다. 05:00 = 90일. 합계 1,000 ✓";
      showAfter();
    }
  }

  /* ───────────────────────── 퍼즐: tape (2단계) ───────────────────────── */
  function renderTape(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "puzzle-table";
    body.appendChild(wrap);
    wrap.innerHTML = tableHTML(pz.rows, pz.total, "일");
    const audit = document.createElement("div");
    audit.className = "audit-line";
    audit.textContent = "표는 겉으로 맞아 보인다. 04:00 칸만 0. …상자를 열어 확인하자.";
    wrap.appendChild(audit);

    const boxBtn = document.createElement("button");
    boxBtn.type = "button";
    boxBtn.className = "btn-ghost small sum-btn";
    boxBtn.textContent = "기록 상자 열기 · 띠 10개";
    wrap.appendChild(boxBtn);

    wrap.querySelectorAll(".cell-btn").forEach((cell) => {
      cell.addEventListener("click", () => {
        const r = pz.rows[Number(cell.dataset.i)];
        if (!r) return;
        Sound.sfx.pen();
        if (r.suspect) {
          audit.innerHTML = `<b>${esc(r.label)}</b> · 0으로 적혀 있다. …이 칸만, 다른 손이 적은 것 같다.`;
          const tr = cell.closest("tr"); if (tr) tr.classList.add("bad", "audited");
        } else {
          audit.innerHTML = `<b>${esc(r.label)}</b> · ${r.freq} ÷ ${pz.total} = ${(r.freq / pz.total).toFixed(3)} → 표의 ${esc(r.rel)} ✓`;
          const tr2 = cell.closest("tr"); if (tr2) tr2.classList.add("audited");
        }
      });
    });

    const tapeWrap = document.createElement("div");
    tapeWrap.className = "tape-box";
    body.appendChild(tapeWrap);

    const found = { odd: !!prog().tapeFound, no: prog().tapeFound ? prog().tapeFoundNo : null };
    const fieldWrap = document.createElement("div");
    fieldWrap.className = "tape-fields";
    body.appendChild(fieldWrap);

    function showFields() {
      if (fieldWrap.dataset.open) return;
      fieldWrap.dataset.open = "1";
      fieldWrap.innerHTML = "";
      buildFields(fieldWrap, pz.fields);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("기록 고치기");
      actions.appendChild(btn);
      fieldWrap.appendChild(actions);
      btn.addEventListener("click", () => {
        const vals = readFields(fieldWrap);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          setFeedback(body, "harin", "세 칸을 다 채워. 04:00, 05:00, 그리고 그 비율.");
          Sound.sfx.wrong(); return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) {
          markWrong(room); recordTrap(room, trap.who, trap.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
        }
        const allOk = pz.fields.every((f) => numEq(vals[f.key], f.answer));
        if (!allOk) {
          markWrong(room);
          const w = pz.wrong || { who: "harin", text: "다시 세." };
          recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
        }
        btn.disabled = true; Sound.sfx.pickup(); done();
      });
    }

    function openBox() {
      if (tapeWrap.dataset.open) return;
      tapeWrap.dataset.open = "1";
      Sound.sfx.tape();
      tapeWrap.insertAdjacentHTML("beforeend", `<div class="tape-box-label">${esc(pz.boxLabel)}</div>`);
      const grid = document.createElement("div");
      grid.className = "tape-grid";
      pz.tapes.forEach((t) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "tape-chip";
        chip.innerHTML = `<span class="reel"></span><span class="tape-no">#${t.no}</span>`;
        chip.setAttribute("aria-label", `${t.no}번 띠`);
        chip.addEventListener("click", () => {
          Sound.sfx.click();
          grid.querySelectorAll(".tape-chip").forEach((x) => x.classList.remove("on"));
          chip.classList.add("on");
          audit.innerHTML = `#${t.no} · 띠에 찍힌 기록 <b>${esc(t.stamp)}</b>${t.odd ? " — 상자 라벨과 다르다." : ""}`;
          if (t.odd) {
            chip.classList.add("odd");
            found.odd = true;
            prog().tapeFound = true;
            prog().tapeFoundNo = t.no;
            save();
            Sound.sfx.pickup();
            setFeedback(body, "harin", "찾았어. 7번. 04:00:01. …상자 라벨은 상자의 것이지, 띠의 것이 아니야.");
            showFields();
          }
        });
        grid.appendChild(chip);
      });
      tapeWrap.appendChild(grid);
      const fallback = document.createElement("div");
      fallback.className = "tape-fallback";
      fallback.innerHTML = `<label class="inline-num">띠 번호 <input type="text" inputmode="numeric" maxlength="2" aria-label="띠 번호"></label>`;
      const fb = document.createElement("button");
      fb.type = "button"; fb.className = "btn-ghost small"; fb.textContent = "찾기";
      fallback.appendChild(fb);
      tapeWrap.appendChild(fallback);
      const inp = fallback.querySelector("input");
      fb.addEventListener("click", () => {
        const n = Number(inp.value.trim());
        if (!n) return;
        const t = pz.tapes.find((x) => x.no === n);
        if (!t) { setFeedback(body, "harin", "1번부터 10번까지야."); return; }
        const chip = grid.querySelectorAll(".tape-chip")[n - 1];
        if (chip) chip.click();
      });
      if (prog().tapeFound) {
        const odd = pz.tapes.find((t) => t.odd);
        grid.querySelectorAll(".tape-chip").forEach((c) => {
          if (odd && c.querySelector(".tape-no").textContent === "#" + odd.no) c.classList.add("odd");
        });
        showFields();
      }
    }

    boxBtn.addEventListener("click", openBox);
    if (prog().tapeFound) openBox();
  }

  /* ───────────────────────── 퍼즐: axis ───────────────────────── */
  function renderAxis(body, pz, room, done) {
    const maxVal = 300;
    const chart = document.createElement("div");
    chart.className = "axis-chart";
    chart.innerHTML = `
      <div class="axis-y">
        <span class="y-top">${maxVal}</span>
        <span class="y-mid"></span>
        <span class="y-origin" id="axisOriginLabel">${pz.start}</span>
      </div>
      <div class="plot" id="axisPlot">
        <div class="grid-lines"><span></span><span></span><span></span><span></span></div>
        <div class="bar-row" id="axisBars">
          ${(pz.bars || []).map((b) => `<div class="axis-bar-wrap"><span class="axis-val">${b.value}</span><div class="axis-bar" data-v="${b.value}"><span class="axis-bar-label">${esc(b.label)}</span></div></div>`).join("")}
        </div>
      </div>`;
    body.appendChild(chart);

    const readout = document.createElement("div");
    readout.className = "axis-readout";
    body.appendChild(readout);

    const controls = document.createElement("div");
    controls.className = "axis-controls";
    controls.innerHTML = `
      <button type="button" class="ax-btn" data-d="-10">−10</button>
      <button type="button" class="ax-btn" data-d="-1">−1</button>
      <input type="range" id="axisRange" min="0" max="${pz.max || 240}" step="${pz.step || 10}" value="${pz.start}" aria-label="세로축 시작값">
      <button type="button" class="ax-btn" data-d="1">+1</button>
      <button type="button" class="ax-btn" data-d="10">+10</button>`;
    body.appendChild(controls);

    const numWrap = document.createElement("label");
    numWrap.className = "axis-num";
    numWrap.innerHTML = `<span>세로축 시작값</span><input type="text" inputmode="numeric" maxlength="3" value="${pz.start}" aria-label="세로축 시작값 직접 입력">`;
    body.appendChild(numWrap);

    const afterWrap = document.createElement("div");
    afterWrap.className = "after-wrap";
    body.appendChild(afterWrap);

    const range = $("axisRange");
    const numInput = numWrap.querySelector("input");
    const bars = [...$("axisBars").querySelectorAll(".axis-bar")];
    let origin = pz.start;
    let nearShown = false;

    function paint() {
      const label = $("axisOriginLabel");
      if (label) label.textContent = origin;
      const span = maxVal - origin;
      bars.forEach((bar) => {
        const v = Number(bar.dataset.v);
        const h = span > 0 ? Math.max(1.5, Math.min(100, ((v - origin) / span) * 100)) : 100;
        bar.style.height = h + "%";
      });
      const factor = origin < maxVal ? (maxVal - origin) / Math.max(1, 250 - origin) : 0;
      readout.innerHTML = `세로축 ${origin}부터 · 300일 막대와 250일 막대의 높이 차이 <b>×${factor.toFixed(1)}</b>${origin === 0 ? " (원래 차이)" : origin <= 5 ? " (아직 0이 아님)" : " (과장)"}`;
      chart.classList.toggle("clear", origin === 0);
      if (range && Number(range.value) !== origin) range.value = origin;
      if (numInput && numInput.value !== String(origin)) numInput.value = String(origin);
    }

    function setOrigin(v, fromUser = true) {
      const max = pz.max || 240;
      origin = Math.max(0, Math.min(max, Math.round(v)));
      paint();
      if (origin === pz.target) {
        const stale = document.querySelector("#puzzleBody .fb");
        if (stale) stale.remove();
        if (fromUser) { Sound.sfx.chime(); Sound.sfx.mirror(); }
        showAfter();
      } else if (pz.nearTrap && origin > 0 && origin <= pz.nearTrap && !nearShown) {
        nearShown = true;
        setFeedback(body, "chaewon", "0과 0에 가까운 수는 달라. 1은 0이 아니야.");
      }
    }

    range.addEventListener("input", () => setOrigin(Number(range.value)));
    controls.querySelectorAll(".ax-btn").forEach((b) => b.addEventListener("click", () => {
      Sound.sfx.click();
      setOrigin(origin + Number(b.dataset.d));
    }));
    numInput.addEventListener("input", () => { numInput.value = numInput.value.replace(/[^0-9]/g, ""); });
    numInput.addEventListener("change", () => { if (numInput.value !== "") setOrigin(Number(numInput.value)); });
    numInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); if (numInput.value !== "") setOrigin(Number(numInput.value)); }
    });

    function showAfter() {
      if (afterWrap.dataset.open) return;
      afterWrap.dataset.open = "1";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.after.prompt;
      afterWrap.appendChild(q);

      if (pz.after.type === "final-line") {
        renderFinalLine(afterWrap, pz.after, room, done);
        return;
      }
      const list = document.createElement("div");
      list.className = "opt-list compact";
      afterWrap.appendChild(list);
      pz.after.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          Sound.sfx.click();
          if (opt.ok) {
            b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup(); setTimeout(done, 520);
          } else {
            markWrong(room); recordTrap(room, opt.who, opt.feedback);
            Sound.sfx.wrong(); shakeCard(); setFeedback(body, opt.who, opt.feedback);
          }
        });
        list.appendChild(b);
      });
      afterWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    paint();
    if (origin === pz.target) showAfter();
  }

  /* ───────────────────────── 퍼즐: final (1단계 마지막) ───────────────────────── */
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
      b.type = "button"; b.className = "opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        b.classList.add("picked"); picked = opt; Sound.sfx.click();
      });
      list.appendChild(b);
    });
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("마지막 문 열기");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "yeoreum", "평균부터. 2, 4, 6, 8을 전부 더해.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
      }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        markWrong(room); const w = pz.wrong;
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "harin", "마지막 줄을 아직 고르지 않았어요. 이 문은, 적어야 닫혀요.");
        Sound.sfx.wrong(); return;
      }
      if (!picked.ok) {
        markWrong(room); recordTrap(room, picked.who, picked.feedback);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, picked.who, picked.feedback);
        list.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
        picked = null; return;
      }
      btn.disabled = true; Sound.sfx.pickup(); done();
    });
  }

  function renderFinalLine(container, cfg, room, done) {
    const list = document.createElement("div");
    list.className = "opt-list compact";
    container.appendChild(list);
    const writerWrap = document.createElement("div");
    writerWrap.className = "writer-wrap";
    container.appendChild(writerWrap);

    cfg.lineOptions.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "opt line-opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        if (writerWrap.dataset.open) return;
        Sound.sfx.click();
        if (opt.ok) {
          b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          Sound.sfx.pickup();
          showWriter();
        } else {
          markWrong(room); recordTrap(room, opt.who, opt.feedback);
          Sound.sfx.wrong(); shakeCard(); setFeedback(container.closest(".puzzle-body") || container, opt.who, opt.feedback);
        }
      });
      list.appendChild(b);
    });

    function showWriter() {
      if (writerWrap.dataset.open) return;
      const stale = document.querySelector("#puzzleBody .fb");
      if (stale) stale.remove();
      writerWrap.dataset.open = "1";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = "이 줄을 쓴 사람은?";
      writerWrap.appendChild(q);
      const wl = document.createElement("div");
      wl.className = "opt-list compact writer-list";
      writerWrap.appendChild(wl);
      const writers = [
        { text: "해든", who: "harin", feedback: "그 줄은 내가 쓴 게 아니야. 다시 읽어 봐." },
        { text: "별하", ok: true },
        { text: "이름을 남기지 않는다", who: "maru", feedback: "이름을 남기지 않으면 기록도 남지 않는다." },
      ];
      writers.forEach((w) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(w.text)}</span>`;
        b.addEventListener("click", () => {
          Sound.sfx.click();
          if (w.ok) {
            b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
            wl.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup();
            setTimeout(done, 600);
          } else {
            markWrong(room); recordTrap(room, w.who, w.feedback);
            Sound.sfx.wrong(); shakeCard(); setFeedback(container.closest(".puzzle-body") || container, w.who, w.feedback);
          }
        });
        wl.appendChild(b);
      });
      writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ───────────────────────── 퍼즐: multi (2단계 기록고) ───────────────────────── */
  function renderMulti(body, pz, room, done) {
    const stepWrap = document.createElement("div");
    stepWrap.className = "multi-steps";
    body.appendChild(stepWrap);
    const bar = document.createElement("div");
    bar.className = "step-bar";
    pz.steps.forEach((s, i) => {
      const d = document.createElement("span");
      d.className = "step-dot";
      d.dataset.i = i;
      d.textContent = i + 1;
      bar.appendChild(d);
    });
    body.insertBefore(bar, stepWrap);
    const stepCounter = document.createElement("div");
    stepCounter.className = "sub";
    body.insertBefore(stepCounter, stepWrap);

    let idx = 0;
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    function renderStep() {
      const step = pz.steps[idx];
      const stale = document.querySelector("#puzzleBody .fb");
      if (stale) stale.remove();
      if (!step) { done(); return; }
      stepCounter.textContent = `검산 ${idx + 1} / ${pz.steps.length}`;
      bar.querySelectorAll(".step-dot").forEach((d, i) => d.classList.toggle("now", i === idx));
      stepWrap.innerHTML = "";
      const lead = document.createElement("p");
      lead.className = "puzzle-lead small";
      lead.textContent = step.lead;
      stepWrap.appendChild(lead);

      if (step.table) {
        let html = `<div class="table-wrap"><table class="data-table compare"><thead><tr><th></th><th>이상 발생</th><th>전체</th><th>상대도수</th></tr></thead><tbody>`;
        step.table.forEach((r) => {
          html += `<tr><td>${esc(r.label)}</td><td>${r.freq}</td><td>${r.total}</td><td>?</td></tr>`;
        });
        html += `</tbody></table></div>`;
        stepWrap.insertAdjacentHTML("beforeend", html);
      }
      if (step.classes) {
        const strip = document.createElement("div");
        strip.className = "class-strip";
        step.classes.forEach((c) => {
          const el = document.createElement("span");
          el.className = "class-chip";
          el.textContent = c.label;
          strip.appendChild(el);
        });
        stepWrap.appendChild(strip);
      }

      if (step.type === "fields") {
        buildFields(stepWrap, step.fields, true);
        const actions = document.createElement("div");
        actions.className = "puzzle-actions";
        const btn = submitButton("검산하기");
        actions.appendChild(btn); stepWrap.appendChild(actions);
        btn.addEventListener("click", () => {
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            setFeedback(body, "yeoreum", "빈칸을 채워."); Sound.sfx.wrong(); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) {
            markWrong(room); recordTrap(room, trap.who, trap.text);
            Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
          }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            markWrong(room);
            const w = step.wrong || pz.wrong;
            recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
          }
          Sound.sfx.pickup(); markStep(idx, true); idx++; setTimeout(renderStep, 380);
        });
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        step.options.forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            Sound.sfx.click();
            if (opt.ok) {
              b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              Sound.sfx.pickup(); markStep(idx, true); idx++; setTimeout(renderStep, 420);
            } else {
              markWrong(room); recordTrap(room, opt.who, opt.feedback);
              Sound.sfx.wrong(); shakeCard(); setFeedback(body, opt.who, opt.feedback);
            }
          });
          list.appendChild(b);
        });
      }
    }
    renderStep();
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.name + " · 해설";
    $("explainBody").innerHTML = room.puzzle.explanation || "";
    openModal("explainModal");
  }
  function afterExplanationClosed() {
    if (state.stage === 1 && stageComplete(1) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "FINALE · 겉봉인 다섯 겹", name: "반쯤 멈춘 회랑", topic: "겉봉인이 풀린다 · 회랑의 문" },
        "반쯤 멈춘 회랑",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 세 겹", name: "되풀이가 멈추는 자리", topic: "진엔딩 · 회랑의 끝 문", trueStage: true },
        "진엔딩",
        null,
        () => showEnding("true")
      );
      return;
    }
    if (!stageComplete() && stageData().rooms[prog().room + 1]) {
      toast("다음 방의 문이 열렸다 →");
      updateNav();
    }
  }

  /* ───────────────────────── 단서 ───────────────────────── */
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서 */
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
    if (dialogueOpen()) return; /* 대사 중에는 단서 시트를 겹쳐 열지 않는다 */
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 단서";
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">${i + 1} · ${HINT_STEPS[i] || "힌트"}</span>${esc(text)}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1} · ${HINT_STEPS[i] || "힌트"} — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < room.hints.length;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `단서 열기 (${used + 1}/${room.hints.length})` : "단서를 모두 열었습니다";
    btn.disabled = !canOpen;
    /* 첫 초점은 '닫기'가 아니라 '단서 열기' — 다 열었으면 '닫기'로 */
    openModal("hintModal", canOpen ? btn : $("hintModal").querySelector(".modal-actions [data-close]"));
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
    let hints = 0, wrong = 0;
    for (const n of [1, 2]) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
    }
    return { hints, wrong };
  }

  /* ─────────── 엔딩 컷신 — 진엔딩은 영상이 먼저, 실패하면 정지컷 컷신으로 ─────────── */
  const endFilm = { timer: null, finish: null };
  const ENDING_VIDEO = { true: "./assets/video/ending-true.mp4?v=1" };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    const wrap = $("endCinema");
    const v = $("endVideo");
    if (v) { try { v.pause(); } catch (e) {} }
    if (wrap) { wrap.hidden = true; wrap.classList.remove("on", "video"); }
    endFilm.finish = null;
  }
  function playEndingCuts(wrap, cuts, sfx) {
    let done = false;
    let idx = 0;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("video");
    wrap.classList.add("on");
    const img = $("endCutImg");
    const cap = $("endCutCap");
    const bar = $("endCutBar");
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(endFilm.timer);
      wrap.classList.remove("on");
      setTimeout(() => { wrap.hidden = true; }, 620);
      sfx();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1400);
    }
    function step() {
      if (idx >= cuts.length) { finish(); return; }
      const c = cuts[idx];
      if (img) img.src = c.img;
      if (cap) cap.textContent = c.cap || "";
      if (bar) {
        bar.style.transition = "none";
        bar.style.width = "0%";
        requestAnimationFrame(() => {
          bar.style.transition = "width 2.6s linear";
          bar.style.width = "100%";
        });
      }
      Sound.sfx.paper();
      endFilm.timer = setTimeout(() => { idx += 1; step(); }, 2700);
    }
    endFilm.finish = finish;
    const skip = $("endSkip");
    if (skip) skip.onclick = () => { Sound.sfx.click(); finish(); };
    step();
  }
  /* 진엔딩 영상 — 첫 프레임은 엔딩 배경(ending-true.jpg)과 같은 장면.
     자동재생이 막히면 음소거로 한 번 더, 그래도 안 되거나 영상이 없으면 정지컷 컷신으로 넘어간다. */
  function playEndingVideo(wrap, v, src, cuts, sfx) {
    let settled = false;
    let fellBack = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.add("on", "video");
    v.src = src;
    try { v.load(); v.currentTime = 0; } catch (e) {}
    /* 사용자가 정한 음량을 그대로 쓴다 — 효과음을 끄면 영상도 음소거 */
    v.volume = Math.min(1, Math.max(0, state.vol));
    v.muted = !state.sfx || state.vol <= 0;
    function finish() {
      if (settled) return;
      settled = true;
      clearTimeout(endFilm.timer);
      wrap.classList.remove("on");
      setTimeout(() => { try { v.pause(); } catch (e) {} wrap.hidden = true; wrap.classList.remove("video"); }, 620);
      sfx();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1400);
    }
    function fallback() {
      if (settled || fellBack) return;
      fellBack = true;
      clearTimeout(endFilm.timer);
      try { v.pause(); } catch (e) {}
      endFilm.finish = null;
      playEndingCuts(wrap, cuts, sfx);
    }
    endFilm.finish = finish;
    v.onended = finish;
    v.onerror = fallback;
    const skip = $("endSkip");
    if (skip) skip.onclick = () => { Sound.sfx.click(); finish(); };
    const tryPlay = (attempt) => {
      const pr = v.play();
      if (!pr || !pr.catch) return;
      pr.catch(() => {
        if (settled || fellBack) return;
        if (attempt === 0) { v.muted = true; tryPlay(1); return; }
        fallback();
      });
    };
    tryPlay(0);
    /* 영상이 끝나지 않아도 6.2초 뒤에는 엔딩 화면으로 */
    endFilm.timer = setTimeout(finish, 6200);
  }
  function playEndingFilm(kind) {
    const wrap = $("endCinema");
    const sd = stageData(kind === "true" ? 2 : 1);
    const cuts = (sd.ending && sd.ending.cuts) || [];
    const sfx = () => { Sound.sfx.dawn(); setTimeout(() => Sound.sfx.success(), 900); };
    if (!wrap || !cuts.length) { sfx(); return; }
    stopEndingFilm();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cuts.forEach((c) => { const im = new Image(); im.src = c.img; });
    if (reduce) { sfx(); return; }

    const v = $("endVideo");
    const src = ENDING_VIDEO[kind];
    if (src && v) { playEndingVideo(wrap, v, src, cuts, sfx); return; }
    playEndingCuts(wrap, cuts, sfx);
  }

  function showEnding(kind) {
    endingShown = true;
    state.lastEnding = kind;
    const sd = stageData(kind === "true" ? 2 : 1);
    const end = sd.ending;
    /* 이번 구간까지 적립하고 시계를 멈춘다 — 엔딩 다시 보기에서 시간이 부풀지 않게 */
    accrueClock(false);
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
    const score = Math.max(0, 420 - hints * 8 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || DEFAULT_NAME)}</b> · ${esc(GAME.meta.title)} ${esc(GAME.meta.episode)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">실습 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = end.letter.join("\n");
    const hand = $("handLine");
    if (hand) {
      hand.hidden = !(kind === "true" && end.handLine);
      hand.textContent = end.handLine || "";
    }
    $("endOutro").textContent = end.outro;

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 되풀이의 회랑</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(speakerName(t.who))} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">되풀이를 묶으면, 끝이 보입니다.</span></div>`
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
      accrueClock(false);
      save();
      syncTitleControls();
      showScreen("screen-title");
      refreshContinue();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      stopEndingFilm();
      closeAllModals();
      startStage(2, { label: "2단계 · " + (GAME.meta.stage2Name || "이면") });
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
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · " + (GAME.meta.stage2Name || "이면") });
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
  /* 암호는 데이터에서 읽어 비교한다 — 화면 소스에 평문으로 두지 않는다 */
  function pwTest(raw) {
    const squash = (t) => String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const want = squash(GAME.meta.password);
    return !!want && squash(raw) === want;
  }
  function submitPassword() {
    if ($("passwordMsg").classList.contains("ok")) return; /* 620ms 대기 중 중복 제출·2단계 중복 시작을 막는다 */
    const raw = ($("passwordInput").value || "").trim().toUpperCase().replace(/\s+/g, "");
    const ok = pwTest(raw);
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
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls(); Sound.sfx.click(); save();
    });
    $("startBtn").addEventListener("click", () => {
      /* 1단계를 하다 만 기록이 있으면 확인 창 — 한 번 잘못 눌러도 기록이 사라지지 않게 */
      if (stage1Partial()) {
        const p1 = prog(1);
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        const typed = ($("playerName").value || "").trim() || state.name || DEFAULT_NAME;
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${typed} · 겉봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 겉봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기' — Enter 한 번에 기록이 지워지지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        return;
      }
      beginStage1Start();
    });
    $("restartContinueBtn").addEventListener("click", () => {
      closeModal("restartModal");
      continueGame();
    });
    $("restartNewBtn").addEventListener("click", () => {
      closeModal("restartModal");
      beginStage1Start();
    });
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

    $("menuBtn").addEventListener("click", () => { if (dialogueOpen()) return; syncTitleControls(); openModal("settingsModal"); });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm; Sound.setBgm(state.bgm); syncTitleControls(); save();
    });
    $("setSfx").addEventListener("click", () => {
      /* 끄는 순간에도 눌렸다는 것이 들리게 — 끄기 직전에 확인음을 낸다 */
      if (state.sfx) Sound.sfx.click();
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); save();
      if (state.sfx) Sound.sfx.click();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol);
      if ($("volVal")) $("volVal").textContent = Math.round(state.vol * 100) + "%";
      save();
    });
    $("showCodeBtn").addEventListener("click", () => {
      if (!state.unlocked) {   /* 1단계를 끝내기 전에는 암호를 꺼내 주지 않는다 */
        toast("2단계 암호는 1단계 엔딩에서 받습니다.", "warn");
        return;
      }
      copyPassword();
    });
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      accrueClock(false);   /* 타이틀로 나가면 시계를 멈춘다 — 돌아올 때 새 구간 */
      save();
      syncTitleControls();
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
      saveBlocked = true;      /* 새로고침(pagehide)에서 옛 진행이 다시 저장되지 않게 */
      state.stageStartedAt = 0;
      state.elapsed = 0;
      state.traps = [];
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    $("hintBtn").addEventListener("click", openHints);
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
    /* 대사가 떠 있는 동안 장면을 누르면 그 대사를 넘긴다 — 엉뚱한 물건이 열리거나
       문 대사(전환 예약)가 사라지지 않게 */
    $("stage").addEventListener("click", (e) => {
      if (anyModalOpen()) return;
      if (e.target.closest && e.target.closest("#dialogue")) return;
      if ($("dialogue").classList.contains("hidden")) return;
      if (e.target.closest && e.target.closest(".hotspot")) return; /* 아래 캡처 핸들러가 처리 */
      advanceDialogue();
    });

    $("hotspots").addEventListener("click", (e) => {
      if (!e.detail) return; /* 키보드 활성화(detail 0)는 그대로 둔다 */
      if (!$("dialogue").classList.contains("hidden")) {
        e.preventDefault(); e.stopPropagation();
        advanceDialogue();
        return;
      }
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
      /* 피드백은 '누른 뒤'에 지운다. pointerdown에서 지우면 그 순간 시트 높이가 줄어
         (가운데·아래 정렬된 카드가 움직여) 손가락을 떼기 전에 보기가 밀리고,
         그 탭이 통째로 먹힌다. */
      pbody.addEventListener("pointerup", clearPuzzleFeedback, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    /* 3연속 오답 잠금 중에는 마우스·키보드·스크립트 click() 모두 퍼즐에 닿지 않게 한다
       (pointer-events:none·disabled 단추만으로는 입력칸 Enter 가 제출 함수를 바로 부를 수 있다) */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const locked = () => { return !!pbody.querySelector(".lockdown"); };
      pbody.addEventListener("click", (e) => {
        if (!locked()) return;
        e.preventDefault(); e.stopPropagation();
      }, true);
      pbody.addEventListener("keydown", (e) => {
        if (!locked()) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); }
      }, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation(); /* document 핸들러가 같은 키로 또 넘기지 않게 */
        advanceDialogue();
      }
    });
    $("guideFab").addEventListener("click", () => {
      /* 대사가 떠 있는 동안에는 다시 보기를 눌러도 대사를 처음부터 되감지 않는다 — 탭은 넘기기로만 */
      if (dialogueOpen()) return;
      if (dialogueState.last.length) say(dialogueState.last);
    });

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
        const c = e.target.closest ? e.target.closest("[data-close]") : null;
        if (c) { closeModal(m); return; }
        /* 퍼즐·해설 시트는 바탕(어두운 배경)을 잘못 누르더라도 닫지 않는다 — 적은 값·진행이
           통째로 사라지지 않게. 닫기는 X 버튼·Esc·버튼으로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
      });
    });

    /* 모달 안에서 Tab이 배경으로 빠져나가지 않게 */
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const m = document.querySelector(".modal.open");
      if (!m) return;
      const f = Array.prototype.slice.call(m.querySelectorAll("button, input, select, textarea, a[href]"))
        .filter((el) => !el.disabled && el.getClientRects().length);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      const act = document.activeElement;
      if (!m.contains(act)) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
      /* 터치에서 시트 카드(tabindex=-1)에 초점이 있을 때 Tab·Shift+Tab이 뒤 화면으로 새지 않게 안쪽 끝으로 */
      if (f.indexOf(act) === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
      if (e.shiftKey && act === first) { e.preventDefault(); last.focus({ preventScroll: true }); return; }
      if (!e.shiftKey && act === last) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
      return;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신은 Esc로도 건너뛴다 — 닫기 버튼·타이머와 같은 경로 */
        const cine = $("endCinema");
        if ($("screen-ending").classList.contains("active") && cine && !cine.hidden && endFilm.finish) {
          Sound.sfx.click(); endFilm.finish(); return;
        }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        if (!$("dialogue").classList.contains("hidden")) {
          /* 문·전환 대사는 Esc로 끊으면 예약된 이동이 사라진다 — 넘기기로 처리 */
          if (dialogueState.onDone) advanceDialogue();
          else hideDialogue();
        }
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
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다 */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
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
      Object.assign(state, hydrateState(saved));
      /* 저장된 시작 시각은 되살리지 않는다 — 자리를 비운 시간이 기록 시간에 붙지 않도록
         이번 구간은 실제로 시작하는 순간(startStage·continue)에 새로 건다. */
      state.stageStartedAt = 0;
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
      if (state.heldItem === undefined) state.heldItem = null;
      [1, 2].forEach((k) => {
        const pr = state.progress[k];
        if (!pr.items) pr.items = {};
        if (!pr.found) pr.found = {};
        if (!pr.solved) pr.solved = {};
        if (!pr.visited) pr.visited = {};
      });
    }
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = isAnonName(state.name) ? "" : state.name;
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    /* 저장된 ‘배경 음악 꺼짐’을 첫 화면부터 지킨다 (재생은 첫 조작 뒤에) */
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
    /* 저장이 막힌 환경(사생할 모드·저장 차단)에서는 처음부터 사실대로 알린다 */
    try { localStorage.setItem(SAVE_KEY + ".probe", "1"); localStorage.removeItem(SAVE_KEY + ".probe"); }
    catch (e) { saveOk = false; }
    saveNote();
    if (!saveOk && $("saveWarn")) $("saveWarn").hidden = false;
    refreshContinue();
    showScreen("screen-title");
    initIntro(savedHasProgress(saved));
    /* 탭을 떠날 때 현재 구간을 적립해 두고 저장한다 (닫아도 시간이 부풀지 않게).
       진행 중인 구간이 없으면(타이틀·엔딩) 저장하지 않아 다른 창의 최신 세이브를 덮지 않는다. */
    const leave = () => {
      if (!state.stageStartedAt) return;
      accrueClock(false);
      save();
    };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") leave();
      else if ($("screen-game").classList.contains("active") && !state.stageStartedAt) startClock();
    });
    /* 백그라운드 탭·화면 잠금 — 나던 소리를 멈추고, 돌아오면 이어서 트는다 */
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") Sound.pauseForBackground && Sound.pauseForBackground();
      else Sound.resumeFromBackground && Sound.resumeFromBackground();
    });
    let rzTimer = 0;
    const onResize = () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(relayout, 90);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(relayout, 240));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
    /* 소지품 칸은 화면 모드(세로·가로)가 바뀔 때 크기가 부드럽게 변한다(transition .18s).
       변하는 도중의 작은 크기로 핫스팟을 놓으면 다 커진 뒤 소지품에 가리므로,
       크기 변화가 끝나면 다시 배치해 둔다. */
    document.addEventListener("transitionend", (e) => {
      if (e.target && e.target.closest && e.target.closest("#inventory")) relayout();
    }, true);
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨이 겹칠 수 있다 — 글꼴을 다 받은 뒤 다시 배치 */
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(() => relayout());
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => relayout());
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__ep1 = { state, GAME, startStage, showEnding, currentRoom, openPuzzle };
})();
