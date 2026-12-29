/* ==========================================================================
   engine.js — EP06 진행 엔진 (1초의 방)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(대각선 연결/부채꼴 다이얼/자외선/숫자·다단계)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep06.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, items: {}, pzStep: {}, endingSeen: false };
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
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], replay: false };
  let endingShown = false;
  let saveDisabled = false; /* 진행 기록을 지운 직후에는 다시 쓰지 않는다 */
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  let briefLockTimer = null; /* 세 번 연속 오답 뒤 1.4초 뒤에 뜨는 잠금 예약 — 퍼즐을 닫거나 맞히면 취소한다 */
  let briefLockTick = null;
  const tr = { timers: [], busy: false };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* ── 입력 방식 감지 — 가상 키보드 자동 초점 차단 ──
     손가락만 있는 기기(touchPrimary)에서 글자 입력칸에 초점이 저절로 잡히면 가상 키보드가
     올라와 문제 지문·피드백을 가린다. 키보드로 조작 중(kbMode)일 때만 글자 입력칸으로 초점을 보낸다. */
  let kbMode = false;
  document.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  const touchPrimary = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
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
    if (saveDisabled) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveOk = true; } catch (e) { if (saveOk) { saveOk = false; saveNote(); } }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      if (d.progress && typeof d.progress !== "object") return null;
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
     시작 시각만 저장하면 이어하기·다른 탭에 다녀온 시간까지 경과 시간에 더해진다.
     구간이 끝날 때(탭을 떠날 때·엔딩·타이틀 복귀) 그 구간만 elapsed에 적립하고 시계를 새로 건다. */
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
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    /* 모바일에서 알림이 화면을 덮지 않게 최근 3개만 남긴다 */
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, ms);
  }
  let modalOpener = null;
  function openModal(id) {
    const m = $(id);
    if (!m) return;
    /* 시트를 열 때 남아 있던 알림은 지운다 — 모바일에서 시트 머리·지문을 덮는다 */
    const tbox = $("toasts");
    if (tbox) tbox.innerHTML = "";
    /* 같은 DOM을 다시 쓰는 모달 — 이전에 열었을 때 내려 둔 스크롤이 남지 않게 맨 위부터 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    if (!anyModalOpen()) {
      const act = document.activeElement;
      modalOpener = (act && act !== document.body && act !== document.documentElement) ? act : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 초점은 주 동작부터 — 표시된 버튼(data-autofocus)이 없거나 눌 수 없으면 첫 입력·버튼으로 */
    const pref = m.querySelector("[data-autofocus]");
    let focusable = (pref && !pref.disabled)
      ? pref
      : m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문·피드백을 가린다. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    const explicitFocus = !!(pref && !pref.disabled);
    if (!explicitFocus && touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat(Array.prototype.slice.call(m.querySelectorAll("button:not(.close-x):not([disabled])")))
        .filter((b) => b && !b.hidden && b.getClientRects().length > 0)[0];
      if (alt) focusable = alt;
    }
    m.scrollTop = 0;
    if (focusable) {
      /* 시트가 열리는 전환(visibility)이 끝나기 전에는 focus()가 먹지 않을 수 있다 —
         초점이 실제로 잡힐 때까지 몇 번 더 시도한다. 사용자가 시트 안 다른 곳을 누르면 그대로 둔다. */
      let tries = 0;
      const putFocus = () => {
        if (!m.classList.contains("open")) return; /* 도중에 닫힘 */
        if (m.contains(document.activeElement) && document.activeElement !== focusable) return;
        if (document.activeElement !== focusable) {
          if (!tries) { m.scrollTop = 0; if (card) card.scrollTop = 0; }
          try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) { /* noop */ } }
        }
        if (document.activeElement === focusable) return;
        if (tries++ < 8) setTimeout(putFocus, 70);
      };
      setTimeout(putFocus, 70);
    }
  }
  /* ‘한 번 더 누르면 지워짐’ 예약 상태를 풀어 둔다 (설정 창을 닫을 때) */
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
    /* 설정을 닫으면 ‘진행 기록 지우기’ 예약도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal") disarmReset();
    if (el.id === "restartModal") restartHandlers = null;
    if (el.id === "puzzleModal") cancelBriefLock();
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
    if (fromClick) Sound.sfx.water();
    /* 인트로 버튼은 숨었으므로 초점을 타이틀 첫 동작으로 옮긴다 */
    setTimeout(() => {
      const sb = $("startBtn");
      if (sb && $("screen-title").classList.contains("active")) {
        try { sb.focus({ preventScroll: true }); } catch (e) { /* noop */ }
      }
    }, 120);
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
    tr.busy = true; /* 전환이 끝날 때까지 구역 이동·장치 열기를 받지 않는다 */
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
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
      tr.busy = false;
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
    /* 암호는 data.js 한 곳에서만 — 정적 표기가 낡아도 화면은 실제 값으로 맞춘다 */
    ["passwordCode", "showCodeBtn"].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = GAME.meta.password;
    });
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 접힌 도시'
      : '<span class="lock-mini">▸</span> 2단계 입장 · 암호';
  }

  function hasProgress(n) {
    const p = prog(n);
    return Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
  }
  function refreshContinue() {
    /* 엔딩을 본 뒤 타이틀로 돌아오면 2단계 버튼 라벨도 함께 갱신한다 */
    syncTitleControls();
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
    note.textContent = `${state.name || "최도경"} · 자물쇠 ${solvedCount(target)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2); /* 끝낸 2단계를 타이틀에서 다시 시작하는지 */
      state.progress[n] = blankProgress();
      state.elapsed = 0;
      /* 함정 회고는 이번 여정 기준 — 1단계 새로 시작과 끝낸 2단계 재시작 때 비운다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) { state.traps = []; dialogueState.log = []; }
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
    enterRoom(idx, {
      transition: true,
      label: opts.label || `${DIFF_LABEL[n]} · ${stageData(n).start.name}`,
      forceIntro: !opts.resume,
    });
  }
  function continueGame() {
    const saved = loadSave();
    if (saved) Object.assign(state, hydrateState(saved));
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      if (hasProgress(n) && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    startClock(); /* 자리를 비운 시간은 경과 시간에 넣지 않는다 */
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
        $("puzzleFabText").textContent = `단서 ${g.total - g.missing.length}/${g.total}`;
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
      /* 낮은 가로 화면(높이 460px 이하)은 대사창도 낮게 압축되므로 예약 높이도 줄인다 */
      const shortLand = window.innerHeight <= 460 && window.innerWidth > window.innerHeight;
      const min = shortLand ? 100 : window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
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
      /* 세로로 긴 화면에서는 장면을 HUD와 대사창 사이에 가운데로 둔다
         (위에 붙이면 아래가 크게 비어 보인다) */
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

    const tagObs = obsT.slice();

    /* 1단계 — 핫스팟 버튼 자리를 먼저 모두 잡는다 (UI·앞선 버튼과 겹치지 않게) */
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
      let cx = limX(ir.x + px / 100 * ir.w);
      let cy = limY(ir.y + py / 100 * ir.h);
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
      /* 밀기가 먼 구석으로 튀어 '겹침 0'이 된 경우(예: 568×320에서 오른쪽 위 버튼이 왼쪽 위 구석으로) —
         원래 자리 주변을 조밀하게 훑어 겹침 0이면서 더 가까운 자리가 있으면 그 자리를 쓴다.
         라벨이 들어갈 자리까지 넓혀 두는 효과가 있다 */
      if (best.a === 0) {
        const d0 = Math.abs(best.x - cx) + Math.abs(best.y - cy);
        if (d0 > 80) {
          const x0 = w / 2 + 8, x1 = W - w / 2 - 8, y0 = h / 2 + 8, y1 = H - h / 2 - 8;
          let pick = null;
          for (let ty = Math.max(y0, cy - 240); ty <= Math.min(y1, cy + 240); ty += 12) {
            for (let tx = Math.max(x0, cx - 240); tx <= Math.min(x1, cx + 240); tx += 12) {
              if (areaAt(tx, ty) > 0) continue;
              const d = Math.abs(tx - cx) + Math.abs(ty - cy);
              if (!pick || d < pick.d) pick = { x: tx, y: ty, a: 0, d };
            }
          }
          if (pick && pick.d < d0) best = pick;
        }
      }
      /* 장애물이 빽빽한 화면(휴대폰 가로·초소형)에서는 네 방향 밀기만으로 빈 자리를 못 찾는다 —
         주변을 12px 간격으로 조밀하게 훑어 가장 덜 겹치는 자리를 고른다 */
      if (best.a > 0) {
        const x0 = w / 2 + 8, x1 = W - w / 2 - 8, y0 = h / 2 + 8, y1 = H - h / 2 - 8;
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
      placed.push({ btn, tag, tagW, tagH, nx, ny, w, h });
    });

    /* 2단계 — 라벨은 버튼을 모두 놓은 뒤에 배치한다. 다른 핫스팟 버튼과 앞서 놓은 라벨도 장애물로 본다
       자리 후보는 아래·위·좌·우의 가운데와 모서리 맞춤 12곳에서 시작해, 겹치면 각 후보를
       가로·세로·대각으로 ±120px까지 3px 간격으로 밀어 겹침 0인 자리를 찾는다.
       라벨이 다른 물건 버튼 위에 얹히면 그 라벨을 누를 때 엉뚱한 물건이 열린다. */
    const PAD = 3;
    const padR = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + PAD * 2, h: r.h + PAD * 2 });
    placed.forEach((p) => tagObs.push(padR({ x: p.nx - p.w / 2, y: p.ny - p.h / 2, w: p.w, h: p.h })));
    placed.forEach((p) => {
      const { btn, tag, tagW, tagH, nx, ny, w, h } = p;
      "tag-up tag-right tag-left".split(" ").forEach((c) => btn.classList.remove(c));
      if (!tag || !(tagW && tagH)) return;
      const bx = nx - w / 2 + (btn.clientLeft || 0);
      const by = ny - h / 2 + (btn.clientTop || 0);
      const iw = btn.clientWidth || Math.max(0, w - 2);
      const ih = btn.clientHeight || Math.max(0, h - 2);
      const GAP = 8;
      const inView = (r) => r.x >= 1 && r.x + r.w <= W - 1 && r.y >= 1 && r.y + r.h <= H - 1;
      const clampX = (x) => Math.max(1, Math.min(Math.max(1, W - 1 - tagW), x));
      const clampY = (y) => Math.max(1, Math.min(Math.max(1, H - 1 - tagH), y));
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
      const offs = [
        [iw / 2 - tagW / 2, ih + GAP],            /* 아래 가운데 */
        [iw / 2 - tagW / 2, -GAP - tagH],         /* 위 가운데 */
        [iw + GAP, ih / 2 - tagH / 2],            /* 오른쪽 가운데 */
        [-GAP - tagW, ih / 2 - tagH / 2],         /* 왼쪽 가운데 */
        [0, ih + GAP],                            /* 아래 왼쪽 맞춤 */
        [iw - tagW, ih + GAP],                    /* 아래 오른쪽 맞춤 */
        [0, -GAP - tagH],                         /* 위 왼쪽 맞춤 */
        [iw - tagW, -GAP - tagH],                 /* 위 오른쪽 맞춤 */
        [-GAP - tagW, 0],                         /* 왼쪽 위 맞춤 */
        [-GAP - tagW, ih - tagH],                 /* 왼쪽 아래 맞춤 */
        [iw + GAP, 0],                            /* 오른쪽 위 맞춤 */
        [iw + GAP, ih - tagH]                     /* 오른쪽 아래 맞춤 */
      ];
      let pick = null;
      const consider = (lx, ly, d) => {
        const r = { x: bx + lx, y: by + ly, w: tagW, h: tagH };
        if (!inView(r)) return;
        const a = area(r);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { lx, ly, r, a, d };
      };
      /* 12자리 — 화면 밖으로 나가는 후보는 안쪽으로 맞춰 본다(아래·위는 가로, 좌·우는 세로) */
      offs.forEach(([olx, oly]) => {
        let lx = olx, ly = oly;
        const rx = bx + lx, ry = by + ly;
        if (rx < 1 || rx + tagW > W - 1) lx = clampX(rx) - bx;
        if (ry < 1 || ry + tagH > H - 1) ly = clampY(ry) - by;
        consider(lx, ly, Math.abs(lx - olx) + Math.abs(ly - oly) + 1);
      });
      /* 겹침 0인 자리가 없으면 각 후보를 축으로 ±120px(3px 간격) 밀어 본다 */
      if (!pick || pick.a > 0) {
        for (let s = 3; s <= 120 && (!pick || pick.a > 0); s += 3) {
          offs.forEach(([olx, oly]) => {
            consider(olx + s, oly, s + 1);
            consider(olx - s, oly, s + 1);
            consider(olx, oly + s, s + 1);
            consider(olx, oly - s, s + 1);
          });
        }
      }
      /* 축으로도 빈 자리가 없으면 대각(±120px)으로도 밀어 본다 */
      if (!pick || pick.a > 0) {
        for (let s = 3; s <= 120 && (!pick || pick.a > 0); s += 3) {
          offs.forEach(([olx, oly]) => {
            consider(olx + s, oly + s, 2 * s + 1);
            consider(olx + s, oly - s, 2 * s + 1);
            consider(olx - s, oly + s, 2 * s + 1);
            consider(olx - s, oly - s, 2 * s + 1);
          });
        }
      }
      if (!pick) pick = { lx: 0, ly: ih + GAP, r: { x: bx, y: by + ih + GAP, w: tagW, h: tagH }, a: Infinity, d: 0 };
      tag.style.left = pick.lx + "px";
      tag.style.top = pick.ly + "px";
      tag.style.transform = "none";
      if (inView(pick.r)) tagObs.push(padR(pick.r));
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
    if (dialogueOpen()) return; /* 대사 중에는 소지품을 손에 들지 않는다 */
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    /* 소지품 설명을 보여 줄 자리(inv-desc)가 숨는 화면 — 좁은 화면·세로 프레임·짧은 가로 — 에서는
       손에 들 때 이름·설명·사용 안내를 알림으로 보여 준다 */
    const descEl = $("invDesc");
    const descShown = descEl && getComputedStyle(descEl).display !== "none";
    if (state.heldItem === id && !descShown) {
      const d = itemDef(id);
      toast(`${objParticle(d.name)} 손에 들었습니다 · ${d.desc} 방 안의 빛나는 곳을 눌러 쓰세요`, "", 4600);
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
      /* 이미 사용해 연 곳은 다시 '사용 가능'으로 빛나지 않는다 */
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
        : [{ who: "soyul", text: "지금은 열리지 않아요. 다른 것부터 찾아봐요." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    const fresh = !progressFound(h.id);
    if (h.need) {
      if (fresh) useItemFx(h.need);
      /* 쓴 도구는 손에서 내려놓는다 — 이미 연 곳이 계속 빛나거나 사용 알림이 반복되지 않게 */
      if (state.heldItem === h.need) { state.heldItem = null; renderInventory(); }
    }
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

    /* 열쇠 조각 6 — 이 화의 보상은 조각 하나. 1단계를 끝내면 얻는다. */
    const fragTotal = 1;
    const fragNow = stageComplete(1) ? 1 : 0;
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${Math.min(fragNow, fragTotal)}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", `열쇠 조각 6 · ${Math.min(fragNow, fragTotal)}/${fragTotal}`);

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
    if (tr.busy) return; /* 방 전환 중 이동 요청은 무시 (연타·방향키로 방을 건너뛰지 않게) */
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
  /* 반신 그림은 한 장에 0.2~0.7MB다. 대사가 빨리 넘어갈 때 화면 쪽 img 요청이 중간에
     취소되어(ERR_ABORTED) 같은 그림을 다시 받는 일이 없게, 인물별 로더를 붙들어 둔다. */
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
      /* 바로 src를 바꾸면 앞 인물 그림 요청이 취소된다(ERR_ABORTED) —
         미리 받아 둔 뒤에만 건다 */
      loadBust(ch.bust, key, () => { if (img.dataset.who === key) img.src = ch.bust; });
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
  /* 대사에 쓰인 이름(최도경)을 플레이어가 정한 이름으로 바꿔 보여 준다 — 로그에도 같은 문장이 쌓이게 */
  function displayLineText(line) {
    let txt = (line && line.text) || "";
    if (state.name && state.name !== "최도경") txt = txt.split("최도경").join(state.name);
    return txt;
  }
  function renderDialogueLog() {
    const list = $("dlgLogList"); if (!list) return;
    list.innerHTML = "";
    dialogueState.log.forEach((it) => {
      const d = document.createElement("div"); d.className = "dlg-log-item";
      const n = document.createElement("span"); n.className = "dlg-log-name"; n.textContent = it.name;
      const t = document.createElement("span"); t.className = "dlg-log-text"; t.textContent = it.text;
      d.append(n, t); list.appendChild(d);
    });
    list.scrollTop = list.scrollHeight;
  }
  function setDialogueLogOpen(open) {
    const p = $("dlgLog"), btn = $("dlgLogBtn");
    if (!p) return;
    if (open) renderDialogueLog();
    p.hidden = !open;
    if (btn) { btn.setAttribute("aria-expanded", String(!!open)); btn.classList.toggle("on", !!open); }
    if (open) {
      const c = $("dlgLogClose");
      if (c) { try { c.focus({ preventScroll: true }); } catch (e) { try { c.focus(); } catch (e2) { /* noop */ } } }
    } else if (p.contains(document.activeElement) && btn) {
      /* 로그를 닫으면 초점을 대화 도구의 '로그' 버튼으로 돌려놓는다 */
      try { btn.focus({ preventScroll: true }); } catch (e) { try { btn.focus(); } catch (e2) { /* noop */ } }
    }
  }
  function setupDlgTools() {
    const tools = $("dlgTools"); if (!tools || tools.children.length) return;
    const mk = (id, label, fn) => { const b=document.createElement("button"); b.type="button"; b.id=id; b.className="dlg-tool-btn"; b.textContent=label;
      b.addEventListener("click",(e)=>{e.stopPropagation();fn();}); tools.appendChild(b); return b; };
    const logBtn = mk("dlgLogBtn","로그",()=>{ setDialogueLogOpen($("dlgLog").hidden); });
    logBtn.setAttribute("aria-expanded", "false");
    logBtn.setAttribute("aria-controls", "dlgLog");
    logBtn.setAttribute("aria-haspopup", "dialog");
    mk("dlgSkipBtn","건너뛰기",()=>{
      /* 남은 대사를 로그에 쌓고(건너뛴 줄도 기록), 대화를 끝낸다 — 해설·엔딩으로 잇는 예약 동작은 그대로 실행된다 */
      dialogueState.queue.forEach((l)=>dialogueState.log.push({name:nameFor(l),text:displayLineText(l)}));
      if (dialogueState.log.length > 200) dialogueState.log.splice(0, dialogueState.log.length - 200);
      dialogueState.queue=[]; clearInterval(dialogueState.timer); dialogueState.typing=false; finishDialogue(); });
    const close = $("dlgLogClose");
    if (close) close.addEventListener("click", (e) => { e.stopPropagation(); setDialogueLogOpen(false); });
  }
  function showDialogueBox() {
    setupDlgTools();
    const stg=$("stage"); if(stg) stg.classList.add("dlg-locked");
    $("dialogue").classList.remove("hidden");
    $("guideFab").classList.remove("on");
    relayout();
  }
  function hideDialogue() {
    /* 대화창이 닫히면 대화 로그 패널도 함께 닫는다 — 장면 위에 로그가 홀로 남지 않게 */
    setDialogueLogOpen(false);
    const stg=$("stage"); if(stg) stg.classList.remove("dlg-locked");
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
    const shownText = displayLineText(line);
    if (!dialogueState.replay) {
      dialogueState.log.push({ name: nameFor(line), text: shownText });
      if (dialogueState.log.length > 200) dialogueState.log.shift();
    }
    /* 로그 패널이 열려 있으면 대사가 넘어갈 때마다 목록도 바로 따라 갱신한다 */
    const logPanel = $("dlgLog");
    if (logPanel && !logPanel.hidden) renderDialogueLog();
    $("dlgName").textContent = nameFor(line);
    $("dlgRole").textContent = roleFor(line);
    $("dialogue").className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    typeLine(shownText);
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

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  /* 대사와 같은 기준으로 화자를 이름 붙인다 — 플레이어(you)의 함정 오답이 "작도의 성"이나 빈칸으로 보이지 않게 */
  function speakerInfo(who) {
    if (who === "you") {
      const hero = GAME.characters[GAME.meta.hero || "dogyeong"] || {};
      return { name: state.name || GAME.meta.heroName || hero.name || "나", img: hero.img || null };
    }
    const ch = GAME.characters[who];
    return { name: ch ? ch.name : "작도의 성", img: ch && ch.img ? ch.img : null };
  }
  function speakerName(who) { return speakerInfo(who).name; }
  function feedbackBlock(who, text) {
    const sp = speakerInfo(who);
    const name = sp.name;
    const img = sp.img
      ? `<span class="fb-portrait" style="background-image:url('${sp.img}')"></span>`
      : `<span class="fb-mono" aria-hidden="true">${esc((name || "?").slice(0, 1))}</span>`;
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(":scope > .fb");
    if (el) el.remove();
    container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
    /* 낮은 가로 화면에서는 검산 줄이 시트 아래에 붙어 있어, 피드백은 그 위로 올려 보여 준다 */
    if (container.id === "puzzleBody") {
      const fb = container.querySelector(":scope > .fb");
      const bar = container.querySelector(":scope > .puzzle-actions");
      if (fb && bar && (bar.compareDocumentPosition(fb) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        container.insertBefore(fb, bar);
      }
    }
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
      clearTimeout(briefLockTimer);
      briefLockTimer = setTimeout(() => { briefLockTimer = null; lockBriefly($("puzzleBody")); }, 1400);
    }
  }
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
  }
  /* 예약·진행 중인 연속 오답 잠금을 버린다 — 퍼즐을 닫거나 맞혔을 때 새로 연 퍼즐이 잠기지 않게 */
  function cancelBriefLock() {
    clearTimeout(briefLockTimer); briefLockTimer = null;
    clearInterval(briefLockTick); briefLockTick = null;
    const bodyEl = $("puzzleBody");
    if (!bodyEl) return;
    const el = bodyEl.querySelector(".pz-lock");
    if (el) el.remove();
    bodyEl.classList.remove("locked");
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
    const em = wrap.querySelector("em");
    let left = 4;
    const t = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) { clearInterval(t); if (briefLockTick === t) briefLockTick = null; wrap.remove(); bodyEl.classList.remove("locked"); }
    }, 1000);
    briefLockTick = t;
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
    if (tr.busy) return;
    if (dialogueOpen()) return; /* 대사 중에는 장치를 열지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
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
        : [{ who: "soyul", text: "아직 주변을 다 살펴보지 않았어요. 단서부터 확인해요." }]);
      updateFab(room);
      return;
    }
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "ARCHIVE DEVICE";
    $("puzzleIcon").textContent = pz.icon || "◈";
    const body = $("puzzleBody");
    cancelBriefLock(); /* 앞선 방에서 예약된 연속 오답 잠금이 새 퍼즐에 걸리지 않게 */
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    /* 현장에서 확인한 핵심 단서를 장치 앞에서 다시 볼 수 있게 모아 두기 */
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      /* 단서 보드는 접이식 — 작은 화면에서는 접힌 채로 열려 지문·그림을 밀어내지 않는다 */
      const board = document.createElement("details");
      board.className = "clue-board";
      board.open = !(window.innerWidth <= 720 || window.innerHeight <= 760);
      board.innerHTML = `<summary class="cb-head">현장에서 확인한 단서<span>${foundClues.length}</span><i class="cb-arrow">▾</i></summary>`
        + `<div class="cb-body">${foundClues.map((h) => `<div class="cb-item"><b>${esc(h.label)}</b><span>${esc(h.found || "")}</span></div>`).join("")}</div>`;
      body.appendChild(board);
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
      diagonal: renderDiagonal,
      sector: renderSector,
      uv: renderUV,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 장치는 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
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
          b.classList.add("bad");
          b.querySelector(".opt-mark").textContent = "×";
          bad(room, opt.who, opt.feedback, body);
          setTimeout(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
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
      input.maxLength = (f.width || 6) + 3; /* 분수(1/2, 12/5)까지 들어가게 여유 */
      input.placeholder = f.ph || "숫자만";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        input.value = cleanNumText(input.value, true); /* 소수점은 어느 칸에서나 받아 둔다 — 360.0도 읽는다 */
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
    guide.textContent = "숫자만 적으세요 · 단위(도·cm·개)를 붙여도 숫자만 읽습니다 · 분수는 1/2처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각 숫자·유니코드 빼기표를 일반 숫자로 바꾸고, 숫자·소수점·앞자리 - · 슬래시(분수)만 남긴다 */
  function cleanNumText(raw, decimalAllowed) {
    let v = String(raw == null ? "" : raw)
      .replace(/[−–—]/g, "-")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．]/g, ".");
    v = v.replace(decimalAllowed ? /[^0-9.\-\/]/g : /[^0-9\-\/]/g, "");
    const neg = v.trim().startsWith("-");
    v = v.replace(/-/g, "");
    const parts = v.split("/");
    if (parts.length > 2) v = parts[0] + "/" + parts.slice(1).join("");
    return (neg ? "-" : "") + v;
  }
  /* 적힌 값을 수로 읽는다 — "12", "-3", "1/2"(=0.5), "12/5"(=2.4) */
  function parseNum(v) {
    if (v == null) return NaN;
    const s = String(v).trim()
      .replace(/[−–—]/g, "-")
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
      let v = i.value.trim().replace(/[−–—]/g, "-");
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
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = fieldInputs(container).find((i) => i.dataset.key === f.key);
    if (!inp) return;
    /* 손가락으로 조작했을 때는 틀린 칸에 초점을 다시 잡지 않는다 — 가상 키보드가 올라와
       바로 아래 피드백을 가린다 (키보드·마우스 조작 때는 그대로 돌려준다) */
    if (touchPrimary() && !kbMode) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  function focusEmptyField(container) {
    const inps = fieldInputs(container);
    if (!inps.length) return;
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    if (touchPrimary() && !kbMode) return;
    try { empty.focus({ preventScroll: true }); empty.select(); } catch (e) { try { empty.focus(); } catch (e2) {} }
  }
  function renderFields(body, pz, room, done) {
    if (pz.dataNote) {
      const n = document.createElement("div");
      n.className = "data-note";
      n.textContent = pz.dataNote;
      body.appendChild(n);
    }
    buildFields(body, pz.fields);
    const fbBox = feedbackHost(body); /* 피드백은 검산 줄 위에 — 낮은 화면에서 붙박이 줄에 가리지 않게 */
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "dogyeong", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }


  /* ══════════════════ 퍼즐: diagonal — 다각형에 대각선을 직접 잇는다 ══════════════════ */
  function polyPoints(n, cx, cy, r, rotDeg) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (rotDeg + i * 360 / n) * Math.PI / 180;
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    return pts;
  }
  function renderDiagonal(body, pz, room, done) {
    const n = pz.sides || 5;
    const target = pz.target || (n * (n - 3) / 2);
    const W = 340, H = 300, cx = 170, cy = 154, R = 116;
    const pts = polyPoints(n, cx, cy, R, -90);
    const labels = "ABCDEFGHIJ".slice(0, n).split("");
    const pairKey = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
    const adjacent = (a, b) => Math.abs(a - b) === 1 || Math.abs(a - b) === n - 1;
    const drawn = new Map();
    let selected = null;

    const wrap = document.createElement("div");
    wrap.className = "diag-wrap";
    body.appendChild(wrap);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "diag-svg", role: "img", "aria-label": `정${n}각형 대각선 그리기` });
    svg.appendChild(svgEl("circle", { cx, cy, r: R + 16, class: "diag-halo" }));
    svg.appendChild(svgEl("polygon", {
      points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      class: "diag-poly",
    }));
    const lineLayer = svgEl("g", { class: "diag-lines" });
    const vLayer = svgEl("g", { class: "diag-vertices" });
    svg.appendChild(lineLayer);
    svg.appendChild(vLayer);
    wrap.appendChild(svg);

    const status = document.createElement("div");
    status.className = "diag-status";
    status.innerHTML = `${esc(pz.counterLabel || "그은 대각선")} <b>0</b> / ${target}`;
    wrap.appendChild(status);
    const counter = status.querySelector("b");

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);

    const vNodes = [];
    pts.forEach((p, i) => {
      const g = svgEl("g", { class: "diag-v", tabindex: "0", role: "button", "aria-label": `꼭짓점 ${labels[i]}` });
      g.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 28, class: "diag-vhit" }));
      g.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 6.5, class: "diag-dot" }));
      const t = svgEl("text", { x: p.x, y: p.y - 20, class: "diag-label" });
      t.textContent = labels[i];
      g.appendChild(t);
      const act = () => onVertex(i);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      vLayer.appendChild(g);
      vNodes.push(g);
    });
    /* 꼭짓점 하나만 겨냥해 누르게 하지 않는다 — 그림 어디를 눌러도 '가장 가까운 꼭짓점'이 잡힌다.
       (가로 화면처럼 그림이 줄어드는 해상도에서도 손가락으로 이을 수 있게) */
    const nearRadius = R * 0.58;
    svg.addEventListener("click", (e) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const loc = pt.matrixTransform(ctm.inverse());
      let best = -1, bd = Infinity;
      pts.forEach((q, i) => {
        const d = Math.hypot(q.x - loc.x, q.y - loc.y);
        if (d < bd) { bd = d; best = i; }
      });
      if (best < 0 || bd > nearRadius) return;
      onVertex(best);
    });

    function refresh() {
      counter.textContent = String(drawn.size);
      vNodes.forEach((g, i) => {
        g.classList.toggle("sel", selected === i);
        g.classList.toggle("used", Array.from(drawn.keys()).some((k) => k.split("-").map(Number).includes(i)));
      });
      wrap.classList.toggle("done", drawn.size >= target);
    }
    function onVertex(i) {
      clearFeedback();
      if (selected === null) { selected = i; refresh(); Sound.sfx.tick(); return; }
      if (selected === i) { selected = null; refresh(); return; }
      const a = selected, b = i;
      selected = null;
      if (adjacent(a, b)) {
        bad(room, "soyul", "이웃한 두 꼭짓점을 이은 선은 변이에요. 대각선은 이웃하지 않은 점끼리 이어야 해요.", fbBox);
        refresh();
        return;
      }
      const key = pairKey(a, b);
      if (drawn.has(key)) {
        drawn.get(key).remove();
        drawn.delete(key);
        Sound.sfx.tick();
      } else {
        const l = svgEl("line", {
          x1: pts[a].x, y1: pts[a].y, x2: pts[b].x, y2: pts[b].y, class: "diag-line",
        });
        lineLayer.appendChild(l);
        drawn.set(key, l);
        Sound.sfx.click();
      }
      refresh();
      if (drawn.size >= target) {
        toast("대각선 " + target + "개를 모두 그었다", "ok");
        if (!fieldBox.children.length) buildFields(fieldBox, pz.fields);
      }
    }

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (drawn.size < target) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", `아직 대각선이 ${target - drawn.size}개 남았어요. 꼭짓점 두 개를 차례로 눌러 이어 보세요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요. 대각선의 개수를 적어야 해요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "개수를 다시 세어 보세요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
    refresh();
  }

  /* ══════════════════ 퍼즐: sector — 부채꼴 중심각 다이얼·겹치기 ══════════════════ */
  function renderSector(body, pz, room, done) {
    const W = 340, H = 300, cx = 170, cy = 152, R = 108;
    const min = pz.min || 10, max = pz.max || 180, step = pz.step || 5;
    const target = pz.target || 60;
    const d2r = Math.PI / 180;

    const wrap = document.createElement("div");
    wrap.className = "sector-wrap";
    body.appendChild(wrap);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "sector-svg", role: "img", "aria-label": "부채꼴 회전문 다이얼" });
    svg.appendChild(svgEl("circle", { cx, cy, r: R, class: "sec-rim" }));
    for (let d = 0; d < 360; d += 30) {
      const a = (d - 90) * d2r;
      const r1 = R + (d % 90 === 0 ? 4 : 8), r2 = R + 15;
      svg.appendChild(svgEl("line", {
        x1: cx + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a),
        x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a), class: "sec-tick",
      }));
    }
    const slotLayer = svgEl("g", { class: "sec-slots" });
    const bladeLayer = svgEl("g", { class: "sec-blades" });
    svg.appendChild(slotLayer);
    svg.appendChild(bladeLayer);
    svg.appendChild(svgEl("circle", { cx, cy, r: 7, class: "sec-hub" }));
    const centerLabel = svgEl("text", { x: cx, y: cy + 30, class: "sec-center" });
    centerLabel.textContent = `r = ${pz.r || 6} cm`;
    svg.appendChild(centerLabel);
    wrap.appendChild(svg);

    function wedgePath(from, to, cls) {
      const a1 = (from - 90) * d2r, a2 = (from + to - 90) * d2r;
      const large = to > 180 ? 1 : 0;
      const p1 = { x: cx + R * Math.cos(a1), y: cy + R * Math.sin(a1) };
      const p2 = { x: cx + R * Math.cos(a2), y: cy + R * Math.sin(a2) };
      return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
    }
    [0, 120, 240].forEach((b) => {
      slotLayer.appendChild(svgEl("path", { d: wedgePath(b, target), class: "sec-slot" }));
    });
    const blades = [0, 120, 240].map(() => {
      const p = svgEl("path", { class: "sec-blade" });
      bladeLayer.appendChild(p);
      return p;
    });

    const row = document.createElement("div");
    row.className = "sector-row";
    row.innerHTML = `<label class="sector-dial"><span>${esc(pz.dialLabel || "중심각")}</span><b class="sec-val">90°</b></label>`
      + `<div class="sector-hint">${esc(pz.unit === "도" ? "다이얼을 움직여 세 날을 문틀에 겹치세요." : "")}</div>`;
    const range = document.createElement("input");
    range.type = "range";
    range.min = String(min); range.max = String(max); range.step = String(step);
    range.value = "90";
    range.setAttribute("aria-label", pz.dialLabel || "중심각");
    row.appendChild(range);
    wrap.appendChild(row);
    const valEl = row.querySelector(".sec-val");

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);
    let angle = 90;

    function paint() {
      valEl.textContent = angle + "°";
      blades.forEach((p, i) => {
        p.setAttribute("d", wedgePath([0, 120, 240][i], angle));
      });
      const aligned = angle === target;
      wrap.classList.toggle("aligned", aligned);
      if (aligned && !fieldBox.children.length) {
        buildFields(fieldBox, pz.fields);
        toast("세 날이 문틀에 겹쳤다", "ok");
      }
    }
    range.addEventListener("input", () => {
      angle = Number(range.value);
      clearFeedback();
      Sound.sfx.tick();
      paint();
    });
    paint();

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (angle !== target) {
        Sound.sfx.wrong();
        /* 오답이면 다이얼로 커서를 돌려준다 — 방향키로 바로 고칠 수 있게 */
        try { range.focus({ preventScroll: true }); } catch (e) {}
        const t = (pz.angleTraps && pz.angleTraps[String(angle)]);
        if (t) bad(room, t.who, t.text, fbBox);
        else setFeedback(fbBox, "soyul", `지금 ${angle}도예요. 문틀은 ${target}도예요. 세 날이 겹쳐야 문이 돌아가요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요. 호의 길이와 넓이, 세 호의 합을 적어야 해요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "부채꼴은 원의 일부예요. 다시 계산해 봐요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ══════════════════ 퍼즐: uv — 자외선 등으로 숨은 표시를 드러낸다 ══════════════════ */
  function renderUV(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "uv-wrap";
    body.appendChild(wrap);

    const stage = document.createElement("div");
    stage.className = "uv-stage";
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", pz.lampLabel || "자외선 등으로 벽 비추기");
    wrap.appendChild(stage);

    const paper = document.createElement("div");
    paper.className = "uv-paper";
    stage.appendChild(paper);

    const lamp = document.createElement("div");
    lamp.className = "uv-lamp";
    stage.appendChild(lamp);

    const marks = (pz.marks || []).map((m, i) => {
      const el = document.createElement("span");
      el.className = "uv-mark";
      el.style.left = m.x + "%";
      el.style.top = m.y + "%";
      el.textContent = m.text;
      el.dataset.i = String(i); el.setAttribute("aria-hidden","true");
      stage.appendChild(el);
      return { el, done: false };
    });
    const need = Math.min(pz.need || marks.length, marks.length);

    const status = document.createElement("div");
    status.className = "uv-status";
    status.innerHTML = `드러난 표시 <b>0</b> / ${need}`;
    wrap.appendChild(status);
    const counter = status.querySelector("b");
    const tip = document.createElement("div");
    tip.className = "uv-tip";
    tip.textContent = "등을 벽 위로 끌어 보세요. 키보드는 방향키로 움직일 수 있어요.";
    wrap.appendChild(tip);

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);

    let revealed = 0;
    function moveLamp(clientX, clientY) {
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      const x = clientX - r.left, y = clientY - r.top;
      lamp.style.left = x + "px";
      lamp.style.top = y + "px";
      lamp.classList.add("on");
      marks.forEach((m) => {
        if (m.done) return;
        const mr = m.el.getBoundingClientRect();
        const mx = mr.left + mr.width / 2, my = mr.top + mr.height / 2;
        if (Math.hypot(mx - clientX, my - clientY) < Math.max(62, mr.width * 0.55)) {
          m.done = true;
          m.el.classList.add("revealed"); m.el.removeAttribute("aria-hidden");
          revealed++;
          Sound.sfx.tick();
          counter.textContent = String(revealed);
          if (revealed >= need && !fieldBox.children.length) {
            buildFields(fieldBox, pz.fields);
            toast("숨은 표시를 모두 찾았다", "ok");
          }
        }
      });
    }
    /* 등을 처음부터 가운데에 세워 둔다 — 빈 판처럼 보이지 않게. 드러내기는 실제로 움직였을 때만 */
    (function placeLampAtCenter() {
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      lamp.style.left = (r.width / 2) + "px";
      lamp.style.top = (r.height / 2) + "px";
      lamp.classList.add("on");
    })();
    stage.tabIndex = 0;
    stage.setAttribute("aria-label", (pz.lampLabel || "자외선 등으로 벽 비추기") + " — 방향키로 등 이동");
    let lampPos = null;
    stage.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 60 : 24; const r = stage.getBoundingClientRect(); if (!r.width) return;
      if (!lampPos) lampPos = { x: r.left + r.width/2, y: r.top + r.height/2 };
      const k = e.key;
      if (k==="ArrowLeft") lampPos.x-=step; else if (k==="ArrowRight") lampPos.x+=step;
      else if (k==="ArrowUp") lampPos.y-=step; else if (k==="ArrowDown") lampPos.y+=step; else return;
      e.preventDefault();
      lampPos.x=Math.max(r.left,Math.min(r.right,lampPos.x)); lampPos.y=Math.max(r.top,Math.min(r.bottom,lampPos.y));
      moveLamp(lampPos.x, lampPos.y);
    });
    stage.addEventListener("pointermove", (e) => moveLamp(e.clientX, e.clientY));
    stage.addEventListener("pointerdown", (e) => { e.preventDefault(); moveLamp(e.clientX, e.clientY); });

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (revealed < need) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", `아직 표시가 ${need - revealed}개 남았어요. 벽 전체를 비춰 보세요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "벽의 표시를 다시 읽어 봐요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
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

    /* 창을 닫거나 Esc로 나갔다 와도 검산한 단계는 남는다 — 다단계 진행이 통째로 사라지지 않게 */
    prog().pzStep = prog().pzStep || {};
    let idx = Math.min(prog().pzStep[room.id] || 0, pz.steps.length - 1);
    let keyboardAdvance = false; /* Enter로 정답을 넘겼으면 다음 단계 첫 칸에 바로 초점을 준다 */
    const saveStep = () => { prog().pzStep[room.id] = idx; save(); };
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    function renderStep() {
      const step = pz.steps[idx];
      clearFeedback();
      if (!step) {
        prog().pzStep[room.id] = 0;
        save();
        done();
        return;
      }
      counter.textContent = `검산 ${idx + 1} / ${pz.steps.length}`;
      /* 창을 닫았다 다시 열어도 앞서 통과한 단계의 체크 표시가 남는다 */
      bar.querySelectorAll(".step-dot").forEach((d, i) => { d.classList.toggle("now", i === idx); d.classList.toggle("ok", i < idx); });
      stepWrap.innerHTML = "";
      const lead = document.createElement("p");
      lead.className = "puzzle-lead small";
      lead.textContent = step.lead;
      stepWrap.appendChild(lead);

      if (step.type === "fields") {
        buildFields(stepWrap, step.fields, true);
        stepWrap.querySelectorAll("input[data-key]").forEach((inp) => {
          inp.addEventListener("keydown", (e) => { if (e.key === "Enter") keyboardAdvance = true; });
        });
        if (keyboardAdvance) {
          keyboardAdvance = false;
          const first = stepWrap.querySelector("input[data-key]");
          if (first) { try { first.focus({ preventScroll: true }); } catch (e) { /* 구형 브라우저 */ } }
        }
        const btn = submitButton("검산하기");
        const row = document.createElement("div");
        row.className = "puzzle-actions";
        row.appendChild(btn);
        stepWrap.appendChild(row);
        /* 정답 뒤 380ms 사이에 두 번 누르면 같은 단계를 두 번 통과해 다음 단계를 건너뛴다 — 한 번만 받는다 */
        let advancing = false;
        btn.addEventListener("click", () => {
          if (advancing) return;
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "dogyeong", "빈칸을 채워.");
            focusEmptyField(document); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            focusWrongField(document, step.fields, vals); return;
          }
          advancing = true;
          btn.disabled = true;
          good();
          resetStreak(room);
          markStep(idx, true);
          idx++;
          saveStep();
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
            if (opt.ok) {
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              good();
              markStep(idx, true);
              idx++;
              saveStep();
              setTimeout(renderStep, 420);
            } else {
              bad(room, opt.who, opt.feedback, fbBox);
            }
          });
          list.appendChild(b);
        });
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
          setFeedback(fbBox, "dogyeong", "빈 칸이 있어. 타일을 다 놓아야 해.");
          return;
        }
        if (placed.join("|") === r.answer.join("|")) {
          btn.disabled = true;
          resetBtn.disabled = true;
          good();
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
          bad(room, "dogyeong", side.num % 2 !== 0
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
          bad(room, "dogyeong", `…그쪽에는 ${k}을 뺄 수가 없어. 있는 만큼만 뺄 수 있어.`, fbBox);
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
        setFeedback(fbBox, "dogyeong", "양변에 할 조작을 적어. 예: -3, ÷2");
        return;
      }
      for (const tok of raw) {
        if (/^[÷/]2$/.test(tok)) {
          if (left.x % 2 || left.num % 2 || right.num % 2) {
            setFeedback(fbBox, "dogyeong", "…지금 나누면 수가 깨져. 먼저 3을 양쪽에서 빼.");
            return;
          }
          left.x /= 2; left.num /= 2; right.num /= 2;
          leftOps.push("÷2"); rightOps.push("÷2");
        } else if (/^-\d+$/.test(tok)) {
          const k = Number(tok.slice(1));
          if (left.num < k || right.num < k) {
            setFeedback(fbBox, "dogyeong", `…양쪽에 ${k}이 있어야 뺄 수 있어.`);
            return;
          }
          left.num -= k; right.num -= k;
          leftOps.push("−" + k); rightOps.push("−" + k);
        } else {
          setFeedback(fbBox, "dogyeong", "‘-3’이나 ‘÷2’처럼 적어. 양변에 같은 조작만 할 수 있어.");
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
          setFeedback(fbBox, "dogyeong", "x의 값을 적어 줘.");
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
          setFeedback(fbBox, "dogyeong", "관계를 먼저 골라. 셋 중 하나야.");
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
        setFeedback(fbBox, "dogyeong", "값부터. 두 칸을 다 채워.");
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
        setFeedback(fbBox, "dogyeong", "마지막 글자를 아직 고르지 않았어.");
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
          setFeedback(fbBox, "dogyeong", "격자 위의 점을 하나 골라. 두 항로가 만나는 점.");
          return;
        }
        const d = pz.dots[pickIdx];
        if (d.ok) {
          const hit = dots[pickIdx];
          hit.dot.classList.add("ok");
          hit.dot.classList.remove("sel");
          moveBoat(d);
          good();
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
        setFeedback(fbBox, "dogyeong", "찍을 자리를 격자에서 고르거나 x, y를 적어.");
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
        bad(room, "dogyeong", `그 자리는 ${other.label}이야. 지금 찍을 곳은 ${target.label}.`, fbBox);
        return;
      }
      const hint = pz.emptyHint || { who: "dogyeong", text: "그 자리에는 섬이 없어. 좌표를 다시 읽어." };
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
          setFeedback(fbBox, "dogyeong", "이야기 카드를 먼저 골라. 어떤 항해인지 알아야 짝을 찾지.");
          return;
        }
        if (pz.pairs[sel.id] === gr.id) {
          b.classList.add("ok");
          storyEls[sel.id].classList.add("ok");
          const s = sel;
          sel = null;
          matched += 1;
          good();
          clearFeedback();
          if (matched === pz.stories.length) showFields();
          else setFeedback(fbBox, "dogyeong", `‘${s.text}’ — 맞아. ${matched}/4.`);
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
          setFeedback(fbBox, "dogyeong", "두 칸을 다 채워야 검산할 수 있어.");
          return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, "dogyeong", "그래프의 점을 다시 읽어. 세로 값이 거리야.", fbBox);
          return;
        }
        btn.disabled = true;
        good();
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
        setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, "dogyeong", "손잡이를 움직여 점의 세로 값을 다시 읽어 봐.", fbBox);
        return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ═══════════════════════════ 거울·작도·합동 기믹 (다른 화 공용) ═══════════════════════════ */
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
    /* 들어온 빛 */
    const in0 = gmPoint(Rc, 180 - incoming, 150);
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
      const back = gmPoint(Rc, v + 180, 44);
      mirror.setAttribute("x1", Rc.x); mirror.setAttribute("y1", Rc.y);
      mirror.setAttribute("x2", back.x.toFixed(1)); mirror.setAttribute("y2", back.y.toFixed(1));
      const e = gmPoint(Rc, v, ring);
      beam.setAttribute("x1", Rc.x); beam.setAttribute("y1", Rc.y);
      beam.setAttribute("x2", e.x.toFixed(1)); beam.setAttribute("y2", e.y.toFixed(1));
      endDot.setAttribute("cx", e.x.toFixed(1)); endDot.setAttribute("cy", e.y.toFixed(1));
      angleMark.setAttribute("d", gmArc(Rc, 46, 0, v));
      const hit = Math.abs(v - target) < 0.001;
      stage.classList.toggle("hit", hit);
      beam.classList.toggle("hit", hit);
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
    dial.minus.addEventListener("click", () => setValue(value - step));
    dial.plus.addEventListener("click", () => setValue(value + step));
    dial.row.querySelector(".gm-range").setAttribute("aria-valuetext", value + "도");
    paint();

    const fbBox = feedbackHost(body);
    let solvedMirror = false;
    const btn = submitButton("거울 세우기");
    actionsRow(body, btn);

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
    }

    btn.addEventListener("click", () => {
      if (!solvedMirror) {
        if (Math.abs(value - target) > 0.001) {
          const trap = pz.traps && pz.traps[String(value)];
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
          bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          return;
        }
        solvedMirror = true;
        good();
        showFields();
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "값부터. 빈칸을 다 채워.");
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
    }

    btn.addEventListener("click", () => {
      if (fieldBox) {
        const vals = readFields(body);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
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
        done();
        return;
      }
      if (uiDone) { showFields(); return; }
      Sound.sfx.wrong();
      setFeedback(fbBox, pz.wrong.who, pz.wrong.text);
    });

    if (mode === "perp") return buildPerp();
    return buildBisector();

    /* ── 수직이등분선 ── */
    function buildPerp() {
      const ab = pz.ab || 8;
      const A = { x: 70, y: 214 }, B = { x: 330, y: 214 };
      const scale = (B.x - A.x) / ab;
      const mid = { x: (A.x + B.x) / 2, y: 214 };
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
        + '<input type="range" class="gm-range" min="0" max="' + (pz.maxOffset || 6) + '" step="1" value="0" aria-label="중점에서 기둥까지 거리">'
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
            bad(room, "yerin", msg, fbBox);
            return;
          }
          arcs = true;
          [[A, "A"], [B, "B"]].forEach(([p]) => {
            circG.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: (r * scale).toFixed(1), class: "gm-arc" }));
          });
          const dy = Math.sqrt(Math.pow(r * scale, 2) - Math.pow((B.x - A.x) / 2, 2));
          [-1, 1].forEach((sgn) => {
            const cy = A.y + sgn * dy;
            const dot = svgEl("circle", { cx: mid.x, cy: cy, r: 7, class: "gm-pick", tabindex: "0", role: "button", "aria-label": "두 원의 교점" });
            const hit = () => {
              if (!arcs || lineDrawn) return;
              lineDrawn = true;
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: Math.min(A.y - dy, A.y), x2: mid.x, y2: Math.max(A.y + dy, A.y), class: "gm-bisector" }));
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: A.y - 12, x2: mid.x, y2: A.y + 12, class: "gm-squaremark" }));
              offsetRow.classList.remove("hidden");
              Sound.sfx.pen();
              uiDone = true;
              toast("수직이등분선을 그었다 · 이 선 위의 점은 A, B에서 같은 거리", "good");
            };
            dot.addEventListener("click", hit);
            dot.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(); } });
            circG.appendChild(dot);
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
        t.textContent = "기둥 · AP = " + (Math.round(ap * 10) / 10) + " m";
        pillarG.appendChild(t);
      }
      range.addEventListener("input", () => { paintPillar(Number(range.value)); Sound.sfx.tick(); });
      place.addEventListener("click", () => {
        if (!lineDrawn) { Sound.sfx.wrong(); setFeedback(fbBox, "dogyeong", "먼저 수직이등분선을 그어."); return; }
        const d = Number(range.value);
        if (d !== (pz.targetOffset || 3)) {
          const ap = Math.round(Math.sqrt(Math.pow(ab / 2, 2) + d * d) * 10) / 10;
          bad(room, "dogyeong", "그 자리면 AP가 " + ap + "미터야. 기둥은 AP = BP = 5미터가 되는 자리에 서야 해.", fbBox);
          return;
        }
        pillar = d;
        good();
        showFields();
      });
      paintPillar(0);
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
      [[O, "O"], [P, "P"], [Q, "Q"], [R2, "R"]].forEach(([p, key]) => {
        const c = svgEl("circle", { cx: p.x, cy: p.y, r: 8, class: "gm-pick", tabindex: "0", role: "button", "aria-label": names[key] });
        c.style.cursor = "pointer";
        const lb = svgEl("text", { x: p.x + 12, y: p.y - 8, class: "gm-nodelabel" });
        lb.textContent = key;
        const act = () => {
          if (key === order[idx]) {
            marks[key] = true;
            c.classList.add("on");
            Sound.sfx.click();
            if (key === "P" || key === "Q") {
              g.appendChild(svgEl("circle", { cx: O.x, cy: O.y, r: Math.abs(O.y - P.y), class: "gm-arc thin" }));
            }
            if (key === "R") {
              g.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: R2.x, y2: R2.y, class: "gm-bisector" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 46, 0, 45), class: "gm-anglearc on" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 52, 45, 90), class: "gm-anglearc on" }));
              uiDone = true;
              toast("각의 이등분선 · 45° + 45°", "good");
            }
            idx += 1;
            if (idx < order.length && hint[order[idx]]) {
              const q = body.querySelector(".construct-stage + .gm-hint");
              if (q) q.textContent = "다음 · " + hint[order[idx]];
            }
          } else {
            Sound.sfx.wrong();
            bad(room, "dogyeong", "순서가 달라. " + hint[order[idx]] + ".", fbBox);
          }
        };
        c.addEventListener("click", act);
        c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
        svg.appendChild(c);
        svg.appendChild(lb);
      });
      const hintEl = document.createElement("p");
      hintEl.className = "gm-hint";
      hintEl.textContent = "다음 · " + hint.O;
      body.insertBefore(hintEl, fbBox);
      btn.textContent = "45° 확인";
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
    let rot = 38;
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
    actionsRow(body, btn);
    let state = "verdict";  /* verdict → fields → done */

    function triPoints(sides) {
      const [a, b, c] = sides;
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(Math.max(0.01, b * b - x * x));
      const k = 92 / Math.max(c, y);
      return {
        A: { x: 0, y: 0 }, B: { x: c * k, y: 0 }, C: { x: x * k, y: -y * k }, w: c * k,
      };
    }
    function polyPoints(p, ox, oy, rotDeg) {
      const pts = [p.A, p.B, p.C];
      const cx0 = (pts[0].x + pts[1].x + pts[2].x) / 3;
      const cy0 = (pts[0].y + pts[1].y + pts[2].y) / 3;
      const r = rotDeg * D2R;
      const cos = Math.cos(r), sin = Math.sin(r);
      return pts.map((q) => {
        const dx = q.x - cx0, dy = q.y - cy0;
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
      svg.appendChild(svgEl("polygon", { points: polyPoints(s1, 292, 132, rot), class: "gm-tri piece" + (aligned ? (pair.fits ? " fit" : " off") : "") }));
      const t1 = svgEl("text", { x: 100, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t1.textContent = "문의 조각";
      const t2 = svgEl("text", { x: 292, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t2.textContent = "돌리는 조각";
      svg.appendChild(t1); svg.appendChild(t2);
      if (aligned) {
        const res = svgEl("text", { x: 200, y: 24, class: "gm-result " + (pair.fits ? "ok" : "no"), "text-anchor": "middle" });
        res.textContent = pair.fits ? "완전히 겹쳤다" : "돌려도 자투리가 남는다";
        svg.appendChild(res);
      }
      dial.label.innerHTML = "회전 <b>" + rot + "°</b>";
      dial.range.value = rot;
      dial.num.value = rot;
      givenEl.innerHTML = `<b>${esc(pair.id)}쌍</b> · ${esc(pair.given)} <span class="dim">— ${esc(pair.note || "")}</span>`;
      progRow.innerHTML = pairs.map((p, i) => `<span class="gm-chip ${i < idx ? "done" : ""} ${i === idx ? "on" : ""}">${esc(p.id)}</span>`).join("")
        + `<span class="gm-chip-label">${idx + 1} / ${pairs.length}</span>`;
    }
    function judge(val) {
      const pair = pairs[idx];
      if (!pair) return;
      if (val === pair.fits) {
        good();
        aligned = true;
        paint();
        idx += 1;
        rot = 38;
        aligned = false;
        Sound.sfx.pickup();
        if (idx >= pairs.length) {
          state = "fields";
          showFields();
          return;
        }
        paint();
        return;
      }
      const who = pair.fits ? "dogyeong" : "yerin";
      const text = pair.fits
        ? "회전해서 완전히 겹쳤어. 포개지면 합동이야."
        : "낀 각이 아닌 각이면 삼각형이 두 가지로 그려져. 아무리 돌려도 자투리가 남아.";
      bad(room, who, text, fbBox);
    }
    dial.range.addEventListener("input", () => { rot = Number(dial.range.value); aligned = rotAligned(); paint(); Sound.sfx.tick(); });
    dial.num.addEventListener("input", () => { const v = Number(dial.num.value); if (isFinite(v)) { rot = Math.max(0, Math.min(355, Math.round(v / 5) * 5)); aligned = rotAligned(); paint(); } });
    dial.minus.addEventListener("click", () => { rot = (rot + 355) % 360; aligned = rotAligned(); paint(); });
    dial.plus.addEventListener("click", () => { rot = (rot + 5) % 360; aligned = rotAligned(); paint(); });

    pz.verdicts.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gm-verdict" + (v.ok ? " yes" : " no");
      b.textContent = v.text;
      b.addEventListener("click", () => { if (state === "verdict") judge(v.ok); else toast("판정은 끝났다 · 검산하기를 눌러", "warn"); });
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
      dial.row.classList.add("hidden");
      verdictRow.classList.add("hidden");
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (state !== "fields") {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "네 쌍을 다 판정해야 문이 열려. " + (idx + 1) + "번째부터.");
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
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
        { kicker: "FINALE · 06:29", name: "접힌 밑그림", topic: "일반 엔딩 · 열쇠 조각 6" },
        "조각 6",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 06:45", name: "접힌 자국", topic: "진엔딩 · 접힌 도시", trueStage: true },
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
    if (dialogueOpen()) return; /* 대사 중에는 단서 시트를 겹쳐 열지 않는다 */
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
    openModal("hintModal");
  }
  function revealHint() {
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    if (used >= room.hints.length) return;
    /* 빠른 두 번 누르기로 단서가 한 번에 두 개 열리지 않게 — 0.45초 안의 겹침은 무시한다 */
    const now = Date.now();
    if (now - revealHint.lastAt < 450) return;
    revealHint.lastAt = now;
    prog().hints[room.id] = used + 1;
    save();
    Sound.sfx.paper();
    openHints();
    /* 방금 연 단서가 모바일에서 붙박이 버튼 그늘에 가려지지 않게 그 칸까지 올려 준다 */
    const listEl = $("hintList");
    const fresh = listEl ? listEl.querySelectorAll(".hint-item")[used] : null;
    if (fresh) setTimeout(() => {
      try { fresh.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { /* 구형 브라우저 */ }
    }, 140);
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
    /* 컷신 소리는 사용자가 정한 음량을 그대로 따른다(0이면 0). BGM을 껐거나 음량이 0이면 음소거 */
    v.volume = Math.max(0, Math.min(1, state.vol));
    v.muted = state.vol <= 0 || (!state.sfx && !state.bgm);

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
    const score = Math.max(0, 420 - hints * 2 - wrong * 4 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "건축가")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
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
    tnote.innerHTML = `<div class="tn-kicker">이면 · 접힌 도시</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(speakerName(t.who))} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">각도는 언제나 검산에서 이깁니다.</span></div>`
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
      if (askStage2Restart()) return;
      startStage(2, { label: "2단계 · 접힌 도시" });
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
  /* 기록이 남은 단계를 처음부터 다시 시작할 때는 한 번 더 확인한다 — 잘못 눌러 지워지지 않게 */
  let restartHandlers = null;
  function askRestart({ lead, safeLabel, okLabel, onSafe, onOk }) {
    $("restartLead").textContent = lead;
    $("restartSafeBtn").textContent = safeLabel;
    $("restartOkBtn").textContent = okLabel;
    restartHandlers = { onSafe: onSafe || null, onOk: onOk || null };
    openModal("restartModal");
  }
  /* 2단계 기록이 남아 있을 때 확인 — 진행 중이면 '이어하기'를 먼저 권하고,
     끝까지 마친 기록이면 '2단계 다시 시작'과 '취소'를 묻는다. 확인 창을 띄웠으면 true */
  function askStage2Restart() {
    if (!stage2HasProgress()) return false;
    if (!stageComplete(2)) {
      const sd2 = stageData(2);
      const r2 = sd2.rooms[Math.min(prog(2).room || 0, sd2.rooms.length - 1)];
      askRestart({
        lead: `이어서 할 2단계 기록이 있습니다 · ${state.name || "최도경"} · 자물쇠 ${solvedCount(2)}/${sd2.rooms.length}${r2 ? " (" + r2.name + ")" : ""}. 처음부터 다시 시작하면 2단계의 자물쇠·단서 기록이 지워집니다.`,
        safeLabel: "이어하기",
        okLabel: "2단계 처음부터",
        onSafe: () => continueGame(),
        onOk: () => startStage(2, { label: "2단계 · 접힌 도시" }),
      });
      return true;
    }
    askRestart({
      lead: "2단계를 끝까지 마친 기록이 있습니다. '2단계 · 접힌 도시'를 다시 시작하면 2단계의 자물쇠·단서 기록이 지워지고 첫 구역(접힌 도시)부터 다시 시작합니다.",
      safeLabel: "취소",
      okLabel: "2단계 다시 시작",
      onOk: () => startStage(2, { label: "2단계 · 접힌 도시" }),
    });
    return true;
  }
  function openStage2() {
    if (state.unlocked) {
      if (askStage2Restart()) return;
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · 접힌 도시" });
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
      if (state.sfx) Sound.sfx.click(); /* 끄기 직전에 확인음 */
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      if (state.sfx) Sound.sfx.click();
      save();
    });
    const beginNewStage1 = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "최도경";
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      /* 1단계 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      const p1 = prog(1);
      const hasStage1 = Object.keys(p1.solved).length > 0 || p1.room > 0 || Object.keys(p1.found).length > 0;
      if (!hasStage1) { beginNewStage1(); return; }
      const sd1 = GAME.stages[1];
      const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
      if (!stageComplete(1)) {
        askRestart({
          lead: `이어서 할 1단계 기록이 있습니다 · ${state.name || "최도경"} · 자물쇠 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 자물쇠·단서 기록이 지워집니다.`,
          safeLabel: "이어하기",
          okLabel: "새로 시작",
          onSafe: () => continueGame(),
          onOk: () => beginNewStage1(),
        });
        return;
      }
      askRestart({
        lead: "1단계를 끝까지 마친 기록이 있습니다. 처음부터 다시 하면 1단계의 자물쇠·단서 기록이 지워집니다(2단계 입장 암호와 2단계 기록은 그대로).",
        safeLabel: "취소",
        okLabel: "1단계 처음부터",
        onOk: () => beginNewStage1(),
      });
    });
    $("restartSafeBtn").addEventListener("click", () => {
      const h = restartHandlers; restartHandlers = null;
      closeModal("restartModal");
      if (h && h.onSafe) h.onSafe();
    });
    $("restartOkBtn").addEventListener("click", () => {
      const h = restartHandlers; restartHandlers = null;
      closeModal("restartModal");
      if (h && h.onOk) h.onOk();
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

    $("menuBtn").addEventListener("click", () => { if (dialogueOpen()) return; syncTitleControls(); openModal("settingsModal"); });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      Sound.setBgm(state.bgm);
      syncTitleControls();
      save();
    });
    $("setSfx").addEventListener("click", () => {
      if (state.sfx) Sound.sfx.click(); /* 끄기 직전에 확인음 */
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      if (state.sfx) Sound.sfx.click();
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
      accrueClock(false);   /* 타이틀로 나가면 시계를 멈춘다 — 돌아올 때 새 구간 */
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
      saveDisabled = true; /* pagehide 저장이 지운 기록을 되살리지 않게 */
      clearSave();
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
    $("hotspots").addEventListener("click", (e) => {
      if (!e.detail) return; /* 키보드 활성화(detail 0)는 그대로 둔다 */
      const btn = e.target && e.target.closest ? e.target.closest(".hotspot") : null;
      if (!btn) return;
      const near = hotspotNearest($("hotspots"), e.clientX, e.clientY);
      const onTag = !!(e.target.closest && e.target.closest(".tag"));
      let pick = near;
      if (onTag) {
        /* 터치 화면에서는 라벨 자체를 눌러 그 물건을 열 수 있다. 라벨을 눌렀어도
           그 자리가 다른 핫스팟의 원 안이면 그 원이 우선이다(원 한가운데를 라벨이 가로채지 않게) */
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

    /* 틀린 문구가 상태 변경 뒤에 남지 않게 — 퍼즐을 조작하면 피드백을 지운다 */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
      /* 3연속 오답 잠금(4초) 동안에는 클릭·키 활성화를 받지 않는다 — 포커스된 입력칸에서 Enter를 눌러
         프로그램 클릭(b.click())으로 pointer-events를 우회해 답이 제출되던 경로를 캡처 단계에서 막는다 */
      pbody.addEventListener("click", (e) => {
        if (pbody.classList.contains("locked")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      pbody.addEventListener("keydown", (e) => {
        if (pbody.classList.contains("locked") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      pbody.addEventListener("pointerdown", (e) => {
        if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
        clearPuzzleFeedback();
      }, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      /* 문서 핸들러까지 올라가 한 번에 두 줄이 넘어가지 않게 여기서 멈춘다.
         단, 대화 도구(로그·건너뛰기) 버튼에 초점이 있으면 그 버튼이 Enter/Space를 받게 둔다 */
      if (e.key === " " || e.key === "Enter") {
        const t = e.target;
        if (t && t.closest && t.closest("#dlgTools button, #dlgTools a, #dlgTools input")) return;
        e.preventDefault(); e.stopPropagation(); advanceDialogue();
      }
    });
    $("guideFab").addEventListener("click", () => { if (dialogueOpen()) return; if (dialogueState.last.length) say(dialogueState.last, { replay: true }); });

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
        /* 퍼즐·해설 시트는 바깥을 잘못 눌러도 닫지 않는다 — 적은 값·단계 진행이 날아가지 않게. 닫기는 ×·Esc·버튼으로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
        if (e.target.closest("[data-close]")) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신이 떠 있으면 Esc로 건너뛴다 */
        const cinema = $("endCinema");
        if (cinema && !cinema.hidden) { if (endFilm.finish) endFilm.finish(); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 대화 로그가 열려 있으면 Esc는 먼저 그 패널만 닫는다(대사를 건너뛰지 않게) */
        const logPanel = $("dlgLog");
        if (logPanel && !logPanel.hidden) { setDialogueLogOpen(false); return; }
        if (!$("dialogue").classList.contains("hidden")) {
          /* Esc = 대사 건너뛰기. 뒤에 이어질 동작(해설·엔딩 전환)이 있으면
             클릭으로 끝까지 넘긴 것과 같게 그 동작을 이어 준다 */
          clearInterval(dialogueState.timer);
          dialogueState.typing = false;
          if (dialogueState.onDone) {
            dialogueState.queue = [];
            finishDialogue();
          } else hideDialogue();
        }
        return;
      }
      /* 모달 안에서 Tab이 배경(핫스팟·본문)으로 새지 않게 초점을 모달 안에 가둔다 */
      if (e.key === "Tab" && anyModalOpen()) {
        const open = document.querySelector(".modal.open");
        const list = Array.prototype.slice.call(open.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"])'
        )).filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden");
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        const act = document.activeElement;
        if (!open.contains(act)) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
        if (e.shiftKey && act === first) { e.preventDefault(); last.focus({ preventScroll: true }); return; }
        if (!e.shiftKey && act === last) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        /* 대사가 떠 있는 동안에는 좌우 화살표로 구역을 옮기지 않는다 — 해제 대사 중 건너뛰면 해설이 빠진다 */
        if (!dlgOpen) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
        if ((e.key === " " || e.key === "Enter") && dlgOpen) {
          const tag = document.activeElement.tagName;
          /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다.
             단, 대화 도구(로그·건너뛰기)·로그 패널 안의 버튼에서 누른 Enter/Space는 그 버튼이 받게 둔다. */
          const inTools = e.target && e.target.closest && e.target.closest("#dlgTools, #dlgLog");
          if (!inTools && tag !== "INPUT" && tag !== "TEXTAREA") {
            e.preventDefault();
            advanceDialogue();
          }
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    const saved = loadSave();
    if (saved) {
      Object.assign(state, hydrateState(saved));
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
      if (state.heldItem === undefined) state.heldItem = null;
      [1, 2].forEach((n) => {
        if (!state.progress[n].items) state.progress[n].items = {};
        if (!state.progress[n].wrongStreak) state.progress[n].wrongStreak = {};
      });
      /* 저장된 시작 시각은 지난 구간의 시각이다 — 다시 열었으니 지금부터 새로 잰다.
         (그대로 두면 앱을 닫아 둔 시간이 기록 시간에 더해진다) */
      state.stageStartedAt = 0;
    }
    buildMotes();
    buildAmbient();
    /* 엔딩 진입 순간에 그림이 비지 않도록 미리 받아 둔다 */
    [1, 2].forEach((n) => {
      const bg = GAME.stages[n] && GAME.stages[n].ending && GAME.stages[n].ending.bg;
      if (bg) { const im = new Image(); im.decoding = "async"; im.src = bg; }
    });
    bind();
    $("playerName").value = state.name && state.name !== "최도경" ? state.name : "";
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
    refreshContinue();
    showScreen("screen-title");
    /* 저장이 막힌 환경(시크릿 모드·저장 차단)에서는 처음부터 사실대로 알린다 */
    try { localStorage.setItem(SAVE_KEY + ".probe", "1"); localStorage.removeItem(SAVE_KEY + ".probe"); }
    catch (e) { saveOk = false; }
    saveNote();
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
    /* 웹폰트가 늦게 도착해 글자 폭이 바뀌면 라벨 자리도 다시 잡는다 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

})();
