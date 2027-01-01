/* ==========================================================================
   engine.js — EP16 「운명의 주사위」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 검산 장치(운명판 주사위 합 표 · 주머니 · 다이얼)
   · 단서 · 저장 · 두 엔딩(컷신) · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "blankPage.ep08.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, repairs: {}, tapeFound: false, endingSeen: false };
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
    stageStartedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
  let puzzleCtx = null;
  let gadgetStore = null;   /* 지금 열린 기믹의 저장칸(방별 진행) */
  let lastFocus = null;     /* 모달을 열기 전 초점 — 닫을 때 돌려준다 */
  let lockTimer = 0;        /* 3연속 오답 뒤 1.5초 뒤에 걸리는 예약 잠금 */
  let lockInterval = 0;     /* 지금 걸린 잠금의 3초 카운트 */
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  const tr = { timers: [], busy: false };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 퍼즐·암호를 열었을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
     올라오지 않게, 초점을 옮기는 규칙에서 이 둘을 함께 본다. */
  let kbMode = false;
  const touchPrimary = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  document.addEventListener("keydown", (e) => {
    const k = String(e.key || "");
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  const isTextEntry = (el) => !!el && el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|hidden)$/i.test(el.type || "text");

  /* ───────────────────────── 저장 ───────────────────────── */
  let saveOk = true;
  let saveBlocked = false;   /* 진행 기록을 지운 직후 — 새로고침(pagehide)이 옛 상태를 다시 쓰지 않는다 */
  function saveNote() {
    const el = $("saveStateNote");
    if (!el) return;
    el.textContent = saveOk
      ? "진행 상황은 자동 저장됩니다."
      : "이 브라우저에서는 진행이 저장되지 않습니다. 창을 닫으면 처음부터 시작합니다.";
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
  function toast(text, kind = "") {
    const box = $("toasts");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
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
  /* 모달 안에서 Tab으로 이동할 수 있는 보이는 칸들 */
  function modalFocusables(m) {
    return [...m.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
    );
  }
  /* 모달 첫 초점 — 시트가 나타나는 transition(visibility .28s) 동안에는 focus()가 조용히 실패할 수 있어
     실제로 보이게 될 때까지 몇 번 다시 시도한다. 탭을 떠났다 돌아왔을 때 초점이 모달 밖으로 풀리면
     (휴대폰 앱 전환 등) 다시 들이도록 이 함수를 모달에 남겨 둔다 — visibilitychange에서 쓴다. */
  function focusModalEl(el) {
    if (!el) return;
    const m = el.closest && el.closest(".modal");
    const tryFocus = (tries = 0) => {
      if (!el.isConnected || el.disabled) return;
      if (m && !m.classList.contains("open")) return;
      if (document.activeElement === el) return;
      if (m && m.contains(document.activeElement)) return;   /* 이미 모달 안 다른 칸에 있으면 그대로 둔다 */
      const ready = el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
      if (ready) { try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} } }
      if (document.activeElement !== el && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    if (m) m._tryFocus = tryFocus;
    requestAnimationFrame(() => tryFocus(0));
    setTimeout(() => tryFocus(0), 90);
  }
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 초점이 있던 버튼(단서·설정·장치 등)을 기억해 둔다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      lastFocus = ae && ae !== document.body && !(ae.closest && ae.closest(".modal")) ? ae : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 퍼즐 시트를 다시 열 때 지난 스크롤이 남아 제목·머리를 가리지 않게 맨 위부터 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    let focusable;
    if (focusOverride === false) focusable = null;
    else if (focusOverride && focusOverride.focus) focusable = focusOverride;
    else if (m.id === "puzzleModal") {
      /* 장치는 입력 칸이 있으면 그 칸, 없으면 카드에 초점을 둔다 — 첫 선택지(정답 보기)에
         초점이 가 Enter 한 번에 보기가 골라지지 않게.
         손가락 기기(touchPrimary)에서는 글자 입력칸 대신 카드에 둔다 — 장치를 열자마자
         가상 키보드가 올라와 문제 지문을 가리지 않게(키보드로 조작 중이면 입력칸 그대로). */
      focusable = (!touchPrimary() || kbMode) ? m.querySelector("input:not([disabled])") : null;
      if (!focusable && card) {
        if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
        focusable = card;
      }
    } else {
      focusable = m.querySelector("input, button:not(.close-x):not([disabled])");
      /* 손가락 기기에서는 암호 칸 같은 글자 입력칸에 초점을 잡지 않는다 — 열자마자
         가상 키보드가 올라오지 않게 버튼으로 대신한다(키보드로 조작 중이면 입력칸). */
      if (focusable && touchPrimary() && !kbMode && isTextEntry(focusable)) {
        focusable = m.querySelector("button.btn-primary:not(.close-x):not([disabled])")
          || m.querySelector("button:not(.close-x):not([disabled])")
          || modalFocusables(m)[0] || focusable;
      }
    }
    focusModalEl(focusable);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    el._tryFocus = null;
    /* 퍼즐을 닫으면 예약 잠금·걸린 잠금을 함께 푼다 (다시 열었을 때 남아 있지 않게) */
    if (el.id === "puzzleModal") stopLockdown();
    /* 설정을 닫으면 ‘진행 기록 지우기’ 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    Sound.sfx.close();
    if (el.id === "explainModal") afterExplanationClosed();
    /* 모달을 닫으면 열기 전 초점 자리로 되돌린다 — 그 자리가 사라졌거나 다른 화면이면 옮기지 않는다 */
    if (!anyModalOpen() && lastFocus) {
      const back = lastFocus;
      lastFocus = null;
      setTimeout(() => {
        if (anyModalOpen()) return;
        const sc = back.closest && back.closest(".screen");
        if (sc && !sc.classList.contains("active")) return;
        if (back.isConnected && !back.disabled && back.getClientRects().length && getComputedStyle(back).visibility !== "hidden") {
          try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
        }
      }, 0);
    } else if (!anyModalOpen()) {
      lastFocus = null;
    }
  }
  function anyModalOpen() { return !!document.querySelector(".modal.open"); }
  function stageData(n = state.stage) { return GAME.stages[n]; }
  function prog(n = state.stage) {
    if (!state.progress[n]) state.progress[n] = blankProgress();
    return state.progress[n];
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
      if (onSwap) onSwap();
      if (onDone) onDone();
      return;
    }
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    /* 방 전환 중에는 방을 넘기거나 장치·단서를 열지 않는다 — 포커스된 버튼에 Enter가 남아
       전환이 끊기거나 다음 방을 건너뛰던 일을 막는다 */
    tr.busy = true;
    o.classList.remove("running", "on", "true");
    if (target && target.trueStage) o.classList.add("true");
    o.classList.add("on");
    $("trKicker").textContent = target.kicker || "";
    $("trTitle").textContent = target.name || "";
    $("trSub").textContent = target.topic || "";
    $("trSteps").textContent = label || "";
    buildTransitionPapers();
    Sound.sfx.paper();
    /* 방을 넘는 2.1초 동안 BGM을 눌러 종이·문·발소리가 묻히지 않게 한다 */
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
    $("tgBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
    $("tgSfx").classList.toggle("on", state.sfx);
    $("tgSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
    document.querySelectorAll("[data-bright]").forEach((b) => {
      const on = Math.abs(parseFloat(b.dataset.bright) - state.bright) < 0.01;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if ($("introSound")) $("introSound").setAttribute("aria-pressed", state.bgm ? "true" : "false");
    if ($("setBgm")) {
      $("setBgm").classList.toggle("on", state.bgm);
      $("setBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      $("setSfx").classList.toggle("on", state.sfx);
      $("setSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      $("setVol").value = Math.round(state.vol * 100);
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    const codeBtn = $("showCodeBtn");
    /* 해금 전에는 암호를 버튼에도 적지 않는다 (설정 줄이 숨겨져 있어도 글자가 남지 않게) */
    if (codeBtn) codeBtn.textContent = state.unlocked && GAME.meta.password ? GAME.meta.password : "암호 보기";
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? `<span class="lock-mini">▸</span> 2단계 · ${stageData(2).shortName}`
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
    /* 이어하기가 함께 서는 3버튼 타이틀인지 표시 — 1280×800처럼 카드가 푸터에 아슬아슬하게
       닿는 높이에서만 여백을 줄이는 CSS 선택자로 쓴다 */
    const titleScreen = $("screen-title");
    if (titleScreen) titleScreen.classList.toggle("has-continue", !!target);
    if (!target) {
      btn.hidden = true; note.hidden = true;
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || "다온"} · ${target.stage === 1 ? "겉봉인" : "속봉인"} ${solvedCount(target.stage)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function resetStageProgress(n) {
    state.progress[n] = blankProgress();
  }
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    if (!opts.resume) {
      const finished = n === 2 && stageComplete(2);
      resetStageProgress(n);
      state.elapsed = 0;
      /* 새 여정 — 지난 판에서 밟은 함정을 이번 여정 집계에 이어 쓰지 않는다.
         2단계는 끝낸 뒤 처음부터 다시 시작할 때만 비운다(1단계→2단계 이어 가는 집계는 유지) */
      if (n === 1 || finished) state.traps = [];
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

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 자물쇠가 열리지 않는다 */
  function clueIds(room) {
    const ids = (room.gate && room.gate.clues) || [];
    return ids.filter((id) => room.hotspots.some((h) => h.id === id));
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
        const sealLabel = state.stage === 1 ? "겉봉인 열기" : "속봉인 열기";
        $("puzzleFabText").textContent = sealLabel;
        fab.setAttribute("aria-label", sealLabel);
      } else {
        $("puzzleFabText").textContent = `단서 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `현장 단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 봉인을 열려면 남은 곳을 살펴보세요`);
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
  /* 이웃 방 배경을 미리 받아 둔다 — 방을 넘길 때 빈 화면이 보이지 않게 */
  const preloaded = {};
  function preloadNeighbors() {
    const sd = stageData();
    const i = prog().room;
    [i - 1, i + 1].forEach((k) => {
      const r = sd.rooms[k];
      if (!r || !r.bg || preloaded[r.bg]) return;
      preloaded[r.bg] = true;
      const img = new Image();
      img.decoding = "async";
      img.src = r.bg;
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
          preloadNeighbors();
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
    preloadNeighbors();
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
    const dlg = $("dialogue");
    if (dlg) {
      const min = window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
    }
    /* 알림은 HUD와 위쪽에 붙은 장치 버튼을 덮지 않는 자리에 띄운다.
       (덮으면 방금 얻은 단서를 읽기도 전에 '겉봉인 열기' 단추가 가려진다) */
    const fab = $("puzzleFab");
    let top = hud ? hud.getBoundingClientRect().bottom + 10 : 86;
    if (fab && !fab.hidden) {
      const r = fab.getBoundingClientRect();
      if (r.height > 4 && r.top < window.innerHeight * 0.5) top = Math.max(top, r.bottom + 8);
    }
    root.style.setProperty("--toast-top", Math.round(top) + "px");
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
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = 0;
      /* .stage는 overflow: clip(구형 브라우저는 hidden) — 혹시 스크롤됐으면 되돌린다 */
      const stg = $("stage");
      if (stg && (stg.scrollLeft || stg.scrollTop)) { stg.scrollLeft = 0; stg.scrollTop = 0; }
      layoutHotspots();
    });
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
    /* 반신 스탠딩은 버튼·핫스팟을 가리지 않는다 */
    if ($("standing") && $("standing").classList.contains("on")) addObs($("standing"), 6);

    /* 비활성 방 화살표(투명도 .16, 눌리지 않음)는 라벨 자리에서만 장애물에서 뺀다 —
       좁은 화면에서 라벨 자리가 없어 1~2px 걸치던 것(360×640 s1r0 · 640×360 s2r1 등).
       버튼 배치(obs)에는 그대로 남긴다. */
    const disabledArrows = [];
    [$("navPrev"), $("navNext")].forEach((el) => {
      if (!el || !el.disabled) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      disabledArrows.push({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    });
    const tagObs = obsT.filter((t) => !disabledArrows.some((d) => Math.abs(d.x - t.x) < 1 && Math.abs(d.y - t.y) < 1 && Math.abs(d.w - t.w) < 1));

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

    /* 2단계 — 라벨. 버튼을 다 놓은 뒤에 정한다. 라벨이 다른 물건의 버튼을 덮으면,
       그 라벨을 누를 때 그 아래 물건이 열려 엉뚱한 단서가 나온다.
       기준 여덟 자리(아래·위·오른쪽·왼쪽 + 모서리 정렬 넷)가 UI·다른 핫스팟·먼저 놓인 라벨과
       겹치면, 그 자리를 가로·세로·대각으로 ±120px 밀어(--tag-dx/--tag-dy, CSS translate) 겹침 0인
       곳을 찾고, 그래도 없으면 화면 안을 4px 간격으로 훑는다. */
    const TAG_PAD = 2;
    const padR = (r) => ({ x: r.x - TAG_PAD, y: r.y - TAG_PAD, w: r.w + TAG_PAD * 2, h: r.h + TAG_PAD * 2 });
    const baseObs = tagObs.map(padR);
    const placedRects = placed.map((p) => ({ x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }));
    const SHIFTS = [];
    for (let s = 3; s <= 120; s += 3) { SHIFTS.push(s); SHIFTS.push(-s); }
    const inView = (r) => r.x >= 1 && r.x + r.w <= W - 1 && r.y >= 1 && r.y + r.h <= H - 1;
    const MARKS = ["tag-up", "tag-right", "tag-left", "tag-bl", "tag-br", "tag-ul", "tag-ur"];
    placed.forEach(({ btn, x: nx, y: ny, w, h, tagW, tagH }, idx) => {
      if (!tagW || !tagH) {
        MARKS.forEach((m) => btn.classList.remove(m));
        btn.style.removeProperty("--tag-dx"); btn.style.removeProperty("--tag-dy");
        return;
      }
      /* 제 버튼도 장애물이다 — 밀어 놓은 라벨이 제 물건 동그라미를 덮지 않게 */
      const avoid = baseObs.concat(placedRects.filter((_, j) => j !== idx).map(padR), [padR(placedRects[idx])]);
      const area = (r) => {
        let sum = 0;
        for (let i = 0; i < avoid.length; i++) {
          const o = avoid[i];
          const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
          const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
          if (ox > 0 && oy > 0) sum += ox * oy;
        }
        return sum;
      };
      /* 기준 자리 — CSS 배치를 그대로 계산한다(가장자리 1px 안쪽 42px + 8px = 가장자리 밖 7px,
         보일 때 아래·위는 ±2px, 오른쪽·왼쪽은 ±2px 더 밀린다). */
      const GAP = 7, half = h / 2, halfW = w / 2;
      /* ax: 화면 안으로 당겨 놓을 수 있는 축 — left:50%(아래·위 자리)는 x, top:50%(오른쪽·왼쪽 자리)는 y.
         모서리 정렬 자리는 가장자리에 붙어 있어(clamp 불가) 밀기 탐색으로만 피한다. */
      const raw = [
        { cls: "",          x: nx - tagW / 2,           y: ny + half + GAP,        sx: 0, sy: 2, ax: "x" },
        { cls: "tag-up",    x: nx - tagW / 2,           y: ny - half - GAP - tagH, sx: 0, sy: -2, ax: "x" },
        { cls: "tag-right", x: nx + halfW + GAP,        y: ny - tagH / 2,          sx: 2, sy: 0, ax: "y" },
        { cls: "tag-left",  x: nx - halfW - GAP - tagW, y: ny - tagH / 2,          sx: -2, sy: 0, ax: "y" },
        { cls: "tag-bl",    x: nx - halfW + 1,          y: ny + half + GAP,        sx: 0, sy: 2 },
        { cls: "tag-br",    x: nx + halfW - 1 - tagW,   y: ny + half + GAP,        sx: 0, sy: 2 },
        { cls: "tag-ul",    x: nx - halfW + 1,          y: ny - half - GAP - tagH, sx: 0, sy: -2 },
        { cls: "tag-ur",    x: nx + halfW - 1 - tagW,   y: ny - half - GAP - tagH, sx: 0, sy: -2 }
      ];
      const clampX = (x) => Math.max(1, Math.min(W - 1 - tagW, x));
      const clampY = (y) => Math.max(1, Math.min(H - 1 - tagH, y));
      const cands = raw.map((c) => ({
        cls: c.cls, sx: c.sx, sy: c.sy,
        bx: c.ax === "x" ? clampX(c.x) : c.x,
        by: c.ax === "y" ? clampY(c.y) : c.y
      }));
      let pick = null;
      const consider = (c, dx, dy) => {
        const r = { x: c.bx + dx + c.sx, y: c.by + dy + c.sy, w: tagW, h: tagH };
        if (!inView(r)) return;
        const a = area(r);
        const d = Math.abs(dx) + Math.abs(dy) * 1.2;
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { c, dx, dy, r, a, d };
      };
      cands.forEach((c) => consider(c, 0, 0));
      if (!pick || pick.a > 0) {
        cands.forEach((c) => SHIFTS.forEach((s) => { consider(c, s, 0); consider(c, 0, s); }));
        if (!pick || pick.a > 0) {
          cands.forEach((c) => SHIFTS.forEach((sx) => SHIFTS.forEach((sy) => {
            if (Math.abs(sx) === Math.abs(sy)) consider(c, sx, sy);
          })));
        }
      }
      /* 그래도 겹치면(방 안이 좁아 여덟 자리 어디에도 빈 곳이 없을 때) —
         화면 안을 4px 간격으로 훑어 겹침 0인 자리 중 버튼에 가장 가까운 곳을 고른다. */
      if (!pick || pick.a > 0) {
        let fb = null;
        for (let ty = 2; ty <= H - tagH - 2; ty += 4) {
          for (let tx = 2; tx <= W - tagW - 2; tx += 4) {
            const r = { x: tx, y: ty, w: tagW, h: tagH };
            if (area(r) !== 0) continue;
            const d = Math.abs(tx + tagW / 2 - nx) + Math.abs(ty + tagH / 2 - ny);
            if (!fb || d < fb.d) fb = { x: tx, y: ty, d };
          }
        }
        if (fb) {
          const c = cands[0];
          pick = { c, dx: fb.x - c.sx - c.bx, dy: fb.y - c.sy - c.by,
                   r: { x: fb.x, y: fb.y, w: tagW, h: tagH }, a: 0, d: fb.d };
        }
      }
      if (!pick) return;
      MARKS.forEach((m) => btn.classList.toggle(m, pick.c.cls === m));
      const tdx = Math.round(pick.dx), tdy = Math.round(pick.dy);
      if (tdx) btn.style.setProperty("--tag-dx", tdx + "px"); else btn.style.removeProperty("--tag-dx");
      if (tdy) btn.style.setProperty("--tag-dy", tdy + "px"); else btn.style.removeProperty("--tag-dy");
      /* 놓은 라벨도 다음 라벨의 장애물로 남긴다 — 좁은 화면에서 글자가 겹치지 않게 */
      baseObs.push(padR(pick.r));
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
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot" + (progressFound(h.id) ? " done" : "") + (need.includes(h.id) ? " need" : "");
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

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표·단서/설정 버튼·대화 다시 보기를 받지 않는다 —
     대사가 다른 대사로 교체되거나 단서 기록이 바뀌고, 모달이 대사 위로 겹쳐 열리지 않게.
     포인터는 CSS(.stage.dlg-locked)가 막고, 키보드·보조기기 경로는 이 가드가 막는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (tr.busy) return;   /* 전환 중에는 이전 방의 물건을 열지 않는다 (키보드 활성화 포함) */
    if (dialogueOpen()) return;   /* 대사 중 입력 잠금 — 탭은 대사를 넘기는 데 쓴다 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();
    const fresh = !progressFound(h.id);
    const key = clueIds(room).includes(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      toast((key ? "핵심 단서 확인 · " : "단서 확인 · ") + h.found, key ? "clue" : "");
      Sound.sfx.pen();
    }
    updateFab(room);
    if (nudgeRoomId === room.id) {
      if (missingClues(room).length) {
        if (btn) btn.classList.remove("need");
      } else {
        nudgeRoomId = null;
        renderHotspots(room);
        toast("단서를 모두 찾았다 · 봉인이 열린다");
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

    const fragTotal = stageData().rooms.length + (state.stage === 1 ? 2 : 0);
    const fragNow = Math.min(fragTotal, n + (prog().endingSeen ? 1 : 0));
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${fragNow}/${fragTotal}`;
    const fragName = state.stage === 1 ? "겉봉인 조각" : "속봉인 조각";
    $("fragChip").setAttribute("aria-label", `${fragName} ${fragNow}/${fragTotal}`);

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
    const ch = GAME.characters[who];
    if (ch && ch.img) {
      p.classList.remove("off");
      p.style.backgroundImage = `url("${ch.img}")`;
    } else {
      p.classList.add("off");
      p.style.backgroundImage = "none";
    }
    showStanding(who);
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
    if (!ch || !ch.bust) { if (ch && ch.noStand) wrap.classList.remove("on"); return; }   /* 초상 없는 인물은 빈 자리로, 나레이션은 마지막 인물 유지 */
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.alt = ch.name + " 반신";
      loadBust(ch.bust, () => {
        if (img.dataset.who === who) img.src = ch.bust;
      });
    }
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    const wasOn = wrap.classList.contains("on");
    wrap.classList.add("on");
    wrap.dataset.who = who;
    if (!wasOn) relayout();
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
    $("guideFab").classList.remove("on");
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
    const stg = $("stage");
    if (stg) stg.classList.remove("dlg-locked");
    $("dlgCue").classList.remove("on");
    const st = $("standing");
    if (st && st.classList.contains("on")) { st.classList.remove("on"); relayout(); }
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

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = ch ? ch.name : "목소리";
    const img = ch && ch.img ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(".fb");
    if (!el) {
      /* 검산 줄(.puzzle-actions) 바로 위에 붙인다 — 붙박이 줄이 피드백을 덮지 않게.
         기믹 상자(표·주머니) 안쪽 검산 줄이면 격자 배치를 깨지 않도록 기믹 상자 앞에 붙인다. */
      const html = feedbackBlock(who, text);
      const bar = container.querySelector(".puzzle-actions");
      const holder = bar ? bar.parentElement : null;
      if (bar && holder === container) {
        bar.insertAdjacentHTML("beforebegin", html);
      } else if (holder && holder.parentElement) {
        const tmp = document.createElement("div");
        tmp.innerHTML = html;
        holder.parentElement.insertBefore(tmp.firstElementChild, holder);
      } else {
        container.insertAdjacentHTML("beforeend", html);
      }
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
  /* 오답 한 번 = 기록 한 번. 같은 방에서 세 번 연속 틀리면 4초 잠근다.
     (무작위로 답을 넣어 넘어가는 것을 막는다. 잠금은 다시 풀린다.) */
  function markWrong(room) {
    const p = prog();
    p.wrong[room.id] = (p.wrong[room.id] || 0) + 1;
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = (p.wrongStreak[room.id] || 0) + 1;
    const hot = p.wrongStreak[room.id] >= 3;
    if (hot) p.wrongStreak[room.id] = 0;
    save();
    if (hot) {
      cancelPendingLock();
      lockTimer = setTimeout(() => {
        lockTimer = 0;
        /* 그 사이 정답을 냈거나 퍼즐을 닫았으면 잠그지 않는다 */
        if (roomSolved(room)) return;
        if (!($("puzzleModal").classList.contains("open"))) return;
        lockBriefly($("puzzleBody"));
      }, 1500);
    }
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return;
    if (dialogueOpen()) return;   /* 대사 중에는 장치를 열지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
    stopLockdown();   /* 앞선 잠금·예약 잠금이 남아 새 퍼즐을 가리지 않게 */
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
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "LOCK";
    $("puzzleIcon").textContent = pz.icon || "▣";
    const body = $("puzzleBody");
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    const render = {
      choice: renderChoice,
      fields: renderFields,
      histogram: renderHistogram,
      doors: renderDoors,
      table: renderTable,
      tape: renderTape,
      axis: renderAxis,
      final: renderFinal,
      multi: renderGadget,
      gadget: renderGadget,
    }[pz.type];
    if (!render) { body.innerHTML += "<p>이 봉인을 이 화면에서는 열 수 없습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</p>"; return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    stopLockdown();   /* 정답을 내면 예약 잠금도 함께 취소 */
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    if (prog().pz) delete prog().pz[room.id];   /* 기믹 진행 저장칸은 열리면 비운다 */
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
    Sound.sfx.unlock();
    Sound.sfx.lockClick();
    /* 해제음·파티클·flash가 한꺼번에 터지는 순간 — BGM을 눌러 '열렸다' 소리를 살린다 */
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
        Sound.sfx.click();
        if (opt.ok) {
          answered = true;
          cancelPendingLock();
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
          markWrong(room);
          recordTrap(room, opt.who, opt.feedback);
          setFeedback(body, opt.who, opt.feedback);
          setTimeout(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
        }
      });
      list.appendChild(b);
    });
  }

  /* ───────────────────────── 퍼즐: fields ───────────────────────── */
  /* 전각 숫자·전각 마침표·전각 빗금·유니코드 빼기표를 보통 문자로 바꾼다.
     (전각으로 친 숫자가 입력 규칙에 걸려 조용히 지워지던 문제) */
  function toHalfWidth(v) {
    return String(v == null ? "" : v)
      .replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[－−–—‒﹣]/g, "-")
      .replace(/[．。]/g, ".")
      .replace(/[／⁄]/g, "/")
      .replace(/\u3000/g, " ");
  }
  /* 입력 형식 안내 — placeholder는 입력을 시작하면 사라지므로 칸 아래에 따로 남긴다 */
  function inputGuide(fields) {
    const el = document.createElement("div");
    el.className = "input-guide";
    const list = fields || [];
    if (list.some((f) => f.fraction)) {
      el.innerHTML = "<b>숫자만</b> 적으세요 (가지·명 같은 단위는 빼고) · 분수는 <b>1/6</b>처럼 빗금으로, 소수(0.5)·퍼센트(37.5%)도 같은 값이면 됩니다 (1/6을 0.17로 적어도 같은 값) · 띄어쓰기·전각 숫자도 그대로 읽습니다";
    } else {
      el.innerHTML = "<b>숫자만</b> 적으세요 (가지·명 같은 단위는 빼고) · 띄어쓰기·전각 숫자도 그대로 읽습니다";
    }
    return el;
  }
  function buildFields(container, fields, decimalAllowed = true) {
    container.__fields = fields;
    const grid = document.createElement("div");
    grid.className = "field-grid";
    fields.forEach((f) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span>${esc(f.label)}</span>`;
      const input = document.createElement("input");
      input.type = "text";
      /* 분수 칸은 빗금을 칠 수 있는 자판이 필요하다 (숫자 자판에는 / 가 없다) */
      input.inputMode = f.fraction ? "text" : (f.decimal || decimalAllowed ? "decimal" : "numeric");
      input.autocomplete = "off";
      input.spellcheck = false;
      /* 칸 폭만 막으면 같은 값의 다른 표기(36×1·18×2 등)가 잘려 들어가므로 비분수 칸도 6자까지 받는다.
         판정은 toNum이 값으로 바꿔서 한다. */
      input.maxLength = f.fraction ? Math.max(10, f.width || 6) : Math.max(6, f.width || 6);
      input.placeholder = f.example || "?".repeat(Math.min(4, f.width || 3));
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        const half = toHalfWidth(input.value);
        const clean = f.fraction
          ? half.replace(/[^0-9/.\-%×x*]/g, "")
          : half.replace(f.decimal ? /[^0-9.\-×x*]/g : /[^0-9×x*]/g, "");
        input.value = clean;
        /*글자·한글을 적어 지워진 경우를 기억한다 — "빈칸"이 아니라 무엇이 문제인지 알려 준다 */
        if (clean !== half && half.trim()) input.dataset.stripped = "1";
        else delete input.dataset.stripped;
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); const b = container.querySelector(".btn-primary"); if (b) b.click(); }
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    if (fields.length && !container.querySelector(".input-guide")) container.appendChild(inputGuide(fields));
    return grid;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  /* 오답 뒤 틀린 칸으로 커서를 돌려준다 — 입력칸을 손으로 다시 찾지 않게, 한 번 치면 덮어써진다 */
  function fieldsHost(scope) {
    if (scope && scope.__fields && scope.querySelector("input[data-key]")) return scope;
    const body = $("puzzleBody");
    if (!body) return null;
    if (body.__fields && body.querySelector("input[data-key]")) return body;
    const all = Array.prototype.slice.call(body.querySelectorAll("*"));
    for (let i = all.length - 1; i >= 0; i--) {
      if (all[i].__fields && all[i].querySelector("input[data-key]")) return all[i];
    }
    return null;
  }
  function pickInput(host, f) {
    if (!host) return null;
    /* 손가락으로 적었을 때는 틀린 칸에 다시 초점을 잡지 않는다 — 가상 키보드가 다시 올라온다 */
    if (touchPrimary() && !kbMode) return null;
    const inp = host.querySelector(`input[data-key="${f.key}"]`);
    if (!inp || inp.disabled) return null;
    try { inp.focus({ preventScroll: true }); inp.select(); }
    catch (e) { try { inp.focus(); } catch (e2) {} }
    return inp;
  }
  function focusWrongField(scope) {
    const host = fieldsHost(scope);
    if (!host) return;
    const fields = host.__fields || [];
    if (!fields.length) return;
    const vals = readFields(host);
    const f = fields.find((x) => !numEq(vals[x.key], x.answer)) || fields[0];
    pickInput(host, f);
  }
  function focusEmptyField(scope) {
    const host = fieldsHost(scope);
    if (!host) return;
    const vals = readFields(host);
    const f = (host.__fields || []).find((x) => String(vals[x.key] == null ? "" : vals[x.key]).trim() === "");
    if (f) pickInput(host, f);
  }
  /* 숫자·분수·소수를 모두 받아 값으로 바꾼다. "1/6" "0.1666" "3 / 8" 을 같은 수로 본다. */
  function toNum(v) {
    if (v == null || v === "") return NaN;
    let s = toHalfWidth(v).trim();
    if (!s) return NaN;
    /* 퍼센트로 적어도 같은 값으로 읽는다 (37.5% = 0.375) */
    const pct = /%|퍼센트/.test(s);
    /* 단위·괄호·쉼표·대략 표시는 값에 영향을 주지 않으므로 걷어낸다 */
    s = s.replace(/가지|개|명|장|칸|번|퍼센트|%/g, "")
      .replace(/[()\[\]{}]/g, "")
      .replace(/\s+/g, "")
      .replace(/,/g, "")
      .replace(/^(?=\.)/, "0")
      .replace(/\.$/, "");
    const scale = pct ? 0.01 : 1;
    /* 6×6 처럼 곱셈으로 적어도 값으로 읽는다 (×·x·* 모두) */
    if (/^\d+(?:[×x*]\d+)+$/.test(s)) {
      return s.split(/[×x*]/).reduce((a, b) => a * Number(b), 1) * scale;
    }
    if (/^-?\d+\/\d+$/.test(s)) {
      const [p, q] = s.split("/");
      const den = Number(q);
      if (!den) return NaN;
      return (Number(p) / den) * scale;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s) * scale;
    return NaN;
  }
  /* 소수·퍼센트로 적은 값은 적은 자릿수만큼 반올림·버림한 것으로 본다.
     1/6을 0.17 · 0.16666 · 16.7%로 적어도 같은 값이다. 분수(1/6)와 정수는 그대로 엄격하게 본다.
     자릿수가 한 자리면 반올림 폭이 너무 넓어(0.2 = 1/6?) 인정하지 않고, 두 자리부터 0.005까지만 허용한다. */
  function typedTolerance(v) {
    let s = toHalfWidth(v).trim();
    if (!s) return 0;
    const pct = /%|퍼센트/.test(s);
    s = s.replace(/가지|개|명|장|칸|번|퍼센트|%/g, "")
      .replace(/[()\[\]{}]/g, "").replace(/\s+/g, "").replace(/,/g, "");
    if (!/^\d+(?:\.\d+)?$/.test(s)) return 0;      /* 분수·곱셈 표기는 엄격 */
    const dec = (s.split(".")[1] || "").length;
    const places = dec + (pct ? 2 : 0);
    if (places < 2) return 0;
    return Math.min(Math.pow(10, -places), 0.005);
  }
  function numEq(a, b) {
    const x = toNum(a), y = toNum(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    const d = Math.abs(x - y);
    if (d < 1e-9) return true;
    const tol = typedTolerance(a);
    return tol > 0 && d <= tol;
  }
  function findTrap(fields, values) {
    for (const f of fields) {
      if (numEq(values[f.key], f.answer)) continue;
      if (!f.traps) continue;
      /* 함정은 {값: 문구} 표나, [{v, who, text}] 목록 둘 다 받는다 */
      if (Array.isArray(f.traps)) {
        const hit = f.traps.find((t) => numEq(values[f.key], t.v));
        if (hit) return hit;
        continue;
      }
      for (const k of Object.keys(f.traps)) {
        if (numEq(values[f.key], k)) return f.traps[k];
      }
    }
    return null;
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
        const stripped = !!body.querySelector('input[data-stripped="1"]');
        setFeedback(body, "soyul", stripped
          ? "숫자만 적을 수 있어요. 한글·글자는 칸에 남지 않아요. 분수는 1/6처럼 빗금으로 적어요."
          : "빈칸이 있어요. 모든 칸을 채워야 검산할 수 있어요.");
        Sound.sfx.wrong(); focusEmptyField(body); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(body);
        return;
      }
      const allRight = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "soyul", text: "…잠깐. 다시 세 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        focusWrongField(body);
        return;
      }
      btn.disabled = true;
      cancelPendingLock();
      Sound.sfx.pickup();
      done();
    });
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
        setFeedback(body, "hangyeol", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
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
        const w = pz.wrong || { who: "soyul", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "soyul", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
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
        setFeedback(body, "soyul", "세 문 모두 답을 넣어야 해. 하나씩.");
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
        const w = pz.wrong || { who: "soyul", text: "…잠깐. 문마다 묻는 게 달라." };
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
        setFeedback(body, "soyul", "1번부터 6번까지야. 시간대 순서대로야.");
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
        audit.innerHTML = `<b>${esc(r.label)}</b> · 이 기록 띠의 시각은 <b>${esc(r.stamp)}</b>. 상자 라벨(05:00)과 다르다.`;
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
      input.focus();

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
          if (!fb) fb = { who: "soyul", text: "190 ÷ 1,000이 0.09가 되려면, 도수는 90이어야 해." };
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
    boxBtn.textContent = "05:00 상자 열기 · 기록 띠 10개";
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
          setFeedback(body, "hangyeol", "세 칸을 다 채워. 04:00, 05:00, 그리고 그 비율.");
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
          const w = pz.wrong || { who: "hangyeol", text: "다시 세." };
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
        chip.setAttribute("aria-label", `${t.no}번 기록 띠`);
        chip.addEventListener("click", () => {
          Sound.sfx.click();
          grid.querySelectorAll(".tape-chip").forEach((x) => x.classList.remove("on"));
          chip.classList.add("on");
          audit.innerHTML = `#${t.no} · 기록 띠에 찍힌 시각 <b>${esc(t.stamp)}</b>${t.odd ? " — 상자 라벨과 다르다." : ""}`;
          if (t.odd) {
            chip.classList.add("odd");
            found.odd = true;
            prog().tapeFound = true;
            prog().tapeFoundNo = t.no;
            save();
            Sound.sfx.pickup();
            setFeedback(body, "hangyeol", "찾았어. 7번. 04:00:01. …상자 라벨은 상자의 것이지, 기록 띠의 것이 아니야.");
            showFields();
          }
        });
        grid.appendChild(chip);
      });
      tapeWrap.appendChild(grid);
      const fallback = document.createElement("div");
      fallback.className = "tape-fallback";
      fallback.innerHTML = `<label class="inline-num">기록 띠 번호 <input type="text" inputmode="numeric" maxlength="2" aria-label="기록 띠 번호"></label>`;
      const fb = document.createElement("button");
      fb.type = "button"; fb.className = "btn-ghost small"; fb.textContent = "찾기";
      fallback.appendChild(fb);
      tapeWrap.appendChild(fallback);
      const inp = fallback.querySelector("input");
      fb.addEventListener("click", () => {
        const n = Number(inp.value.trim());
        if (!n) return;
        const t = pz.tapes.find((x) => x.no === n);
        if (!t) { setFeedback(body, "hangyeol", "1번부터 10번까지야."); return; }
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
        setFeedback(body, "soyul", "0과 0에 가까운 수는 달라. 1은 0이 아니야.");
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
        setFeedback(body, "soyul", "평균부터. 2, 4, 6, 8을 전부 더해.");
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
      q.textContent = "이 각인을 새긴 이는?";
      writerWrap.appendChild(q);
      const wl = document.createElement("div");
      wl.className = "opt-list compact writer-list";
      writerWrap.appendChild(wl);
      const writers = [
        { text: "별하", who: "harin", feedback: "…이번엔, 내가 이름을 부를 차례야." },
        { text: "초대 교장", ok: true },
        { text: "이름을 남기지 않는다", who: "hangyeol", feedback: "이름 없는 각인은 다시 잊힌다. 새긴 이를 남겨라." },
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

  /* ───────────────────────── 퍼즐: gadget — 손으로 만지는 검산 단계 ─────────────────────────
     한 장치 안의 검산을 순서대로 넘긴다. 모든 조작은 손으로 만지는 방식(수직선에 칠하기,
     저울에 올리기, 판 뒤집기)이고, 기호를 적는 칸은 동치 표현을 받아들인다.
     연속 3회 오답이면 4초 동안 장치를 잠가 무작위 대입을 막는다. */

  function canonOp(op) {
    return String(op == null ? "" : op)
      .replace(/\s+/g, "")
      .replace(/[≤≦]/g, "<=").replace(/[≥≧]/g, ">=");
  }
  /* "x>2" "x >= 2" "2<x" "X＜2" 처럼 적어도 같은 뜻이면 통과시킨다 */
  function parseIneq(raw) {
    const t = String(raw == null ? "" : raw).toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[−–—]/g, "-")
      .replace(/[＜〈《]/g, "<").replace(/[＞〉》]/g, ">")
      .replace(/[≤≦]/g, "<=").replace(/[≥≧]/g, ">=");
    let m = t.match(/^x(<=|>=|<|>)(-?\d+(?:\.\d+)?)$/);
    if (m) return { op: m[1], v: parseFloat(m[2]) };
    m = t.match(/^(-?\d+(?:\.\d+)?)(<=|>=|<|>)(?:x)$/);
    if (m) {
      const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
      return { op: flip[m[2]], v: parseFloat(m[1]) };
    }
    return null;
  }
  function ineqText(op, v) {
    const o = canonOp(op) === "<=" ? "≤" : canonOp(op) === ">=" ? "≥" : op;
    return `x ${o} ${numText(v)}`;
  }
  function numText(v) {
    const n = Number(v);
    if (!isFinite(n)) return String(v);
    return (n < 0 ? "−" : "") + String(Math.abs(n));
  }
  function signed(v) {
    const n = Number(v);
    return (n < 0 ? "−" : "") + String(Math.abs(n));
  }

  /* ─────────── 종이 도형 도우미 — 접기·쟁반 기믹 ─────────── */
  const SVGNS = "http://www.w3.org/2000/svg";
  function svgNode(name, attrs) {
    const el = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    return el;
  }
  function d2(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }
  /* 세 꼭짓점에서 같은 거리인 점 (외심) */
  function circumcenter(A, B, C) {
    const d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
    if (!d) return [50, 50];
    const sa = A[0] * A[0] + A[1] * A[1], sb = B[0] * B[0] + B[1] * B[1], sc = C[0] * C[0] + C[1] * C[1];
    return [
      (sa * (B[1] - C[1]) + sb * (C[1] - A[1]) + sc * (A[1] - B[1])) / d,
      (sa * (C[0] - B[0]) + sb * (A[0] - C[0]) + sc * (B[0] - A[0])) / d,
    ];
  }
  /* 세 변에서 같은 거리인 점 (내심) */
  function incenter(A, B, C) {
    const a = d2(B, C), b = d2(A, C), c = d2(A, B), s = a + b + c || 1;
    return [(a * A[0] + b * B[0] + c * C[0]) / s, (a * A[1] + b * B[1] + c * C[1]) / s];
  }
  /* 점에서 변(직선)까지의 거리 */
  function lineDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / L;
  }
  /* 두 점을 겹쳐 접었을 때 생기는 접힌 선(수직이등분선)을 종이 끝까지 늘린 두 점 */
  function perpBisector(a, b) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const ux = -dy / L, uy = dx / L;
    return [[mx - ux * 160, my - uy * 160], [mx + ux * 160, my + uy * 160]];
  }
  function angAt(V, P, Q) {
    const u = [P[0] - V[0], P[1] - V[1]], w = [Q[0] - V[0], Q[1] - V[1]];
    const lu = Math.hypot(u[0], u[1]) || 1, lw = Math.hypot(w[0], w[1]) || 1;
    const c = Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / (lu * lw)));
    return Math.acos(c) * 180 / Math.PI;
  }
  /* 꼭짓점 V에서 첫 변까지 각도 t(도)만큼 돌아간 방향 단위벡터 */
  function dirAt(V, P, Q, t) {
    const a0 = Math.atan2(P[1] - V[1], P[0] - V[0]);
    const a1 = Math.atan2(Q[1] - V[1], Q[0] - V[0]);
    let diff = a1 - a0;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const a = a0 + diff * (t / (angAt(V, P, Q) || 1));
    return [Math.cos(a), Math.sin(a)];
  }

  /* 연속 오답 잠금 */
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
  }
  function cancelPendingLock() {
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = 0; }
  }
  function stopLockdown() {
    cancelPendingLock();
    if (lockInterval) { clearInterval(lockInterval); lockInterval = 0; }
    const body = $("puzzleBody");
    if (!body) return;
    const old = body.querySelector(".pz-lock");
    if (old) old.remove();
    body.classList.remove("locked");
  }
  function lockBriefly(bodyEl) {
    if (!bodyEl) return;
    if (lockInterval) { clearInterval(lockInterval); lockInterval = 0; }
    const old = bodyEl.querySelector(".pz-lock");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = `<div class="pz-lock-box"><b>자물쇠가 스스로 걸렸다</b>
      <span>같은 자리에서 세 번 틀렸다. <em>3</em>초 뒤에 다시 열린다.</span></div>`;
    bodyEl.appendChild(wrap);
    bodyEl.classList.add("locked");
    const em = wrap.querySelector("em");
    let left = 3;
    lockInterval = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) { clearInterval(lockInterval); lockInterval = 0; wrap.remove(); bodyEl.classList.remove("locked"); }
    }, 1000);
  }

  function renderGadget(body, pz, room, done) {
    const steps = pz.steps || [];
    /* 기믹 도중에 창을 닫아도(Esc·바깥 누르기·한 번 더 누르기) 하던 일이 남도록
       방별 기믹 진행을 저장한다. 표에서 누른 칸, 주머니에 넣은 구슬, 다이얼에 적은 수까지. */
    prog().pz = prog().pz || {};
    const store = prog().pz[room.id] || (prog().pz[room.id] = { step: 0, data: {} });
    store.data = store.data || {};
    gadgetStore = store;
    const bar = document.createElement("div");
    bar.className = "step-bar";
    const counter = document.createElement("div");
    counter.className = "sub";
    if (steps.length > 1) {
      steps.forEach((s, i) => {
        const d = document.createElement("span");
        d.className = "step-dot";
        d.dataset.i = i;
        d.textContent = i + 1;
        bar.appendChild(d);
      });
      body.appendChild(bar);
      body.appendChild(counter);
    }
    const stepWrap = document.createElement("div");
    stepWrap.className = "gadget-steps";
    body.appendChild(stepWrap);

    let idx = Math.min(store.step || 0, Math.max(0, steps.length - 1));
    let stepShown = false;
    /* 다음 단계로 넘어갈 때 키보드로 조작 중이었으면 새 단계의 첫 조작 칸으로 초점을 넘긴다 —
       앞 단계 버튼이 사라지며 초점이 body로 튀어, Tab을 처음부터 다시 돌거나 아무것도 못 적게 되던 것.
       마우스·손가락으로 눌렀을 때는 건드리지 않는다(가상 키보드가 저절로 올라오지 않게). */
    function focusStepEntry() {
      const cands = [
        () => stepWrap.querySelector("input[data-key]"),
        () => stepWrap.querySelector(".opt:not([disabled])"),
        () => stepWrap.querySelector(".dice-cell"),
        () => stepWrap.querySelector(".pr-btn"),
        () => stepWrap.querySelector(".dg-key"),
        () => stepWrap.querySelector(".puzzle-actions .btn-primary:not([disabled])"),
      ];
      let el = null;
      for (const f of cands) { el = f(); if (el) break; }
      if (!el) return;
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    }
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) { d.classList.remove("now"); d.classList.add(ok ? "ok" : "now"); }
    }
    function fail(w) {
      /* 선택지의 오답 문구는 feedback, 함정 표의 문구는 text 에 있다 */
      const msgText = w && (w.feedback || w.text);
      const msg = msgText ? { who: (w.who || "soyul"), text: msgText }
        : (pz.wrong || { who: "soyul", text: "…잠깐. 다시 세 볼게요." });
      recordTrap(room, msg.who, msg.text);
      Sound.sfx.wrong();
      shakeCard();
      setFeedback(body, msg.who, msg.text);
      markWrong(room);
    }
    function next(ms) {
      cancelPendingLock();
      markStep(idx, true);
      resetStreak(room);
      idx += 1;
      store.step = idx;
      store.data = {};
      save();
      setTimeout(renderStep, ms || 420);
    }
    function renderStep() {
      const step = steps[idx];
      const stale = body.querySelector(".fb");
      if (stale) stale.remove();
      stepWrap.innerHTML = "";
      if (!step) { done(); return; }
      if (steps.length > 1) {
        counter.textContent = `검산 ${idx + 1} / ${steps.length}`;
        bar.querySelectorAll(".step-dot").forEach((d, i) => {
          d.classList.toggle("now", i === idx);
          d.classList.toggle("ok", i < idx);
        });
      }
      if (step.lead) {
        const lead = document.createElement("p");
        lead.className = "puzzle-lead small";
        lead.textContent = step.lead;
        stepWrap.appendChild(lead);
      }
      const fn = {
        choice: stepChoice,
        fields: stepFields,
        typeIneq: stepTypeIneq,
        setIneq: stepSetIneq,
        paintNat: stepPaintNat,
        scale: stepScale,
        flip: stepFlip,
        line: stepLine,
        foldBisect: stepFoldBisect,
        foldAngle: stepFoldAngle,
        tray: stepTray,
        dial: stepDial,
        diceTable: stepDiceTable,
        pouch: stepPouch,
      }[step.type];
      if (!fn) { stepWrap.innerHTML = "<p>이 검산은 아직 준비되지 않았습니다.</p>"; return; }
      fn(step);
      if (stepShown && kbMode) setTimeout(focusStepEntry, 30);
      stepShown = true;
    }

    /* ── 선택 ── */
    function optList(container, options, onOk) {
      const list = document.createElement("div");
      list.className = "opt-list compact";
      container.appendChild(list);
      options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          Sound.sfx.click();
          if (opt.ok) {
            cancelPendingLock();
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup();
            onOk();
          } else {
            b.classList.add("bad");
            setTimeout(() => { b.classList.remove("bad"); }, 1200);
            fail(opt);
          }
        });
        list.appendChild(b);
      });
      return list;
    }
    function stepChoice(step) {
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        stepWrap.appendChild(q);
      }
      optList(stepWrap, step.options, () => next(520));
    }

    /* ── 숫자 입력 ── */
    function stepFields(step) {
      buildFields(stepWrap, step.fields);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      stepWrap.appendChild(actions);
      btn.addEventListener("click", () => {
        const vals = readFields(stepWrap);
        if (step.fields.some((f) => vals[f.key] === "")) {
          const stripped = !!stepWrap.querySelector('input[data-stripped="1"]');
          setFeedback(body, "soyul", stripped
            ? "숫자만 적을 수 있어요. 한글·글자는 칸에 남지 않아요. 분수는 1/6처럼 빗금으로 적어요."
            : "빈칸이 있어요. 모든 칸을 채워야 검산할 수 있어요.");
          Sound.sfx.wrong();
          focusEmptyField(stepWrap);
          return;
        }
        const trap = findTrap(step.fields, vals);
        if (trap) { fail(trap); focusWrongField(stepWrap); return; }
        if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) { fail(step.wrong); focusWrongField(stepWrap); return; }
        btn.disabled = true;
        cancelPendingLock();
        Sound.sfx.pickup();
        next(360);
      });
    }

    /* ── 부등식 직접 입력 (동치 표현 허용) ── */
    function stepTypeIneq(step) {
      const ans = document.createElement("div");
      ans.className = "type-answer";
      ans.innerHTML = `<div class="type-expr">${esc(step.lead || "")}</div>
        <div class="type-note">${esc(step.prompt || "x의 범위를 적으세요.")} · 띄어쓰기와 기호는 자유롭게 (예: x&gt;1, x &gt;= 1, 1&lt;x)</div>`;
      stepWrap.appendChild(ans);
      const row = document.createElement("div");
      row.className = "type-row";
      row.innerHTML = `<input type="text" inputmode="text" autocomplete="off" spellcheck="false"
        maxlength="12" placeholder="예: x>1" aria-label="부등식의 해">
        <button type="button" class="btn-primary small">검산</button>`;
      stepWrap.appendChild(row);
      const input = row.querySelector("input");
      const btn = row.querySelector("button");
      const submit = () => {
        const raw = input.value.trim();
        if (!raw) { setFeedback(body, "soyul", "x와 부등호를 함께 적어라. 예: x>1."); Sound.sfx.wrong(); return; }
        const got = parseIneq(raw);
        if (!got) {
          setFeedback(body, "soyul", "그 형태는 읽을 수 없다. 'x'와 부등호, 수를 함께 적어라. 예: x>1.");
          Sound.sfx.wrong();
          return;
        }
        const want = { op: canonOp(step.answer.op), v: step.answer.v };
        if (got.op === want.op && numEq(got.v, want.v)) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(420);
          return;
        }
        const t = (step.traps || []).find((x) => canonOp(x.op) === got.op && numEq(x.v, got.v));
        fail(t);
      };
      btn.addEventListener("click", () => {
        input.blur();
        submit();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); submit(); }
      });
      input.addEventListener("input", () => { const fb = body.querySelector(".fb"); if (fb) fb.remove(); });
    }

    /* ── 수직선에 해 칠하기 (경계·방향·포함) ── */
    function numberLine(container, min, max, opts) {
      const box = document.createElement("div");
      box.className = "nline" + (opts.vertical ? " vertical" : "");
      const ticks = document.createElement("div");
      ticks.className = "nl-ticks";
      const shade = document.createElement("div");
      shade.className = "nl-shade";
      const cells = [];
      for (let v = min; v <= max; v++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "nl-tick";
        b.dataset.v = String(v);
        b.setAttribute("aria-label", String(v));
        b.innerHTML = `<span class="nl-dot"></span><span class="nl-lab">${signed(v)}</span>`;
        b.addEventListener("click", () => { Sound.sfx.click(); opts.onTick(v, b, cells); });
        ticks.appendChild(b);
        cells.push(b);
      }
      ticks.appendChild(shade);
      box.appendChild(ticks);
      container.appendChild(box);
      return { box, cells, shade };
    }
    function paintShade(nl, min, max, fromV, dir, filled) {
      const n = max - min;
      if (n <= 0) return;
      const idx = fromV - min;
      const startPct = (idx / n) * 100;
      const wPct = (1 / n) * 100;
      nl.shade.style.opacity = "1";
      if (dir === "right") {
        nl.shade.style.left = (startPct + (filled ? (wPct / 2) : wPct)) + "%";
        nl.shade.style.width = (100 - (startPct + (filled ? (wPct / 2) : wPct))) + "%";
      } else {
        nl.shade.style.left = "0%";
        nl.shade.style.width = (startPct + (filled ? (wPct / 2) : 0)) + "%";
      }
    }

    function stepSetIneq(step) {
      const min = step.min != null ? step.min : -6;
      const max = step.max != null ? step.max : 6;
      const st = { v: Math.round((min + max) / 2), dir: "right", filled: false };
      const wrap = document.createElement("div");
      wrap.className = "setineq";
      stepWrap.appendChild(wrap);
      const read = document.createElement("div");
      read.className = "si-read";
      wrap.appendChild(read);
      const nl = numberLine(wrap, min, max, {
        onTick: (v) => { setBound(v); },
      });
      const ctl = document.createElement("div");
      ctl.className = "si-ctl";
      ctl.innerHTML = `
        <div class="si-group">
          <button type="button" class="si-btn" data-act="minus" aria-label="경계 한 칸 왼쪽">◀</button>
          <span class="si-cap">경계</span>
          <button type="button" class="si-btn" data-act="plus" aria-label="경계 한 칸 오른쪽">▶</button>
        </div>
        <div class="si-group">
          <button type="button" class="si-btn wide" data-act="dot" aria-label="경계 포함 여부"></button>
        </div>
        <div class="si-group">
          <button type="button" class="si-btn wide" data-act="dir" aria-label="해의 방향"></button>
        </div>`;
      wrap.appendChild(ctl);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      function op() {
        if (st.dir === "right") return st.filled ? ">=" : ">";
        return st.filled ? "<=" : "<";
      }
      function paint() {
        read.innerHTML = `<span class="si-op">${esc(ineqText(op(), st.v))}</span>`;
        ctl.querySelector('[data-act="dot"]').innerHTML = st.filled ? "● 포함" : "○ 미포함";
        ctl.querySelector('[data-act="dir"]').innerHTML = st.dir === "right" ? "오른쪽 ▶" : "◀ 왼쪽";
        nl.cells.forEach((c) => c.classList.toggle("on", Number(c.dataset.v) === st.v));
        const onBtn = nl.cells.find((c) => Number(c.dataset.v) === st.v);
        if (onBtn) onBtn.classList.toggle("filled", st.filled);
        paintShade(nl, min, max, st.v, st.dir, st.filled);
      }
      function setBound(v) {
        st.v = Math.max(min, Math.min(max, Math.round(v)));
        paint();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      }
      ctl.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        Sound.sfx.click();
        const act = b.dataset.act;
        if (act === "minus") setBound(st.v - 1);
        if (act === "plus") setBound(st.v + 1);
        if (act === "dot") { st.filled = !st.filled; paint(); }
        if (act === "dir") { st.dir = st.dir === "right" ? "left" : "right"; paint(); }
      });
      btn.addEventListener("click", () => {
        const want = { op: canonOp(step.answer.op), v: step.answer.v };
        if (op() === want.op && numEq(st.v, want.v)) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(420);
          return;
        }
        const wantDir = want.op.indexOf("<") === 0 ? "left" : "right";
        const wantFilled = want.op.length > 1;
        if (numEq(st.v, want.v) && st.dir === wantDir && st.filled !== wantFilled) {
          fail({ who: "soyul", text: wantFilled
            ? "경계를 포함해야 한다. '크거나 같다', '작거나 같다'면 채운 점이다."
            : "경계를 포함하지 않는다. '크다', '작다'면 빈 점이다." });
          return;
        }
        if (numEq(st.v, want.v) && st.dir !== wantDir) {
          fail({ who: "soyul", text: "방향이 반대다. 3보다 큰 수가 해인가, 작은 수가 해인가." });
          return;
        }
        fail(step.wrong);
      });
      paint();
    }

    /* ── 자연수 칠하기 ── */
    function stepPaintNat(step) {
      const min = step.min != null ? step.min : -2;
      const max = step.max != null ? step.max : 8;
      const picked = new Set();
      const wrap = document.createElement("div");
      wrap.className = "paintnat";
      stepWrap.appendChild(wrap);
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const read = document.createElement("div");
      read.className = "pn-read";
      const nl = numberLine(wrap, min, max, {
        onTick: (v, btn) => {
          if (picked.has(v)) picked.delete(v); else picked.add(v);
          btn.classList.toggle("on", picked.has(v));
          btn.classList.toggle("painted", picked.has(v));
          paint();
        },
      });
      wrap.appendChild(read);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("칠한 수 확인");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      function paint() {
        const list = [...picked].sort((a, b) => a - b);
        read.textContent = list.length ? `칠한 수 — ${list.map(signed).join(", ")} (${list.length}개)` : "수직선의 수를 눌러 칠하세요.";
      }
      btn.addEventListener("click", () => {
        if (!picked.size) {
          setFeedback(body, "soyul", "아직 아무것도 칠하지 않았다.");
          Sound.sfx.wrong();
          return;
        }
        const targets = (step.targets || []).slice().sort((a, b) => a - b);
        const same = targets.length === picked.size && targets.every((v) => picked.has(v));
        if (same) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(460);
          return;
        }
        if (picked.has(0)) { fail({ who: "hangyeol", text: "0은 자연수가 아니에요. 자연수는 1부터예요." }); return; }
        const top = targets[targets.length - 1];
        if (!picked.has(top)) { fail({ who: "soyul", text: `경계 ${top}을 포함해야 한다. ${top}을 넣으면 참이다.` }); return; }
        const over = [...picked].find((v) => v > top);
        if (over != null) { fail({ who: "soyul", text: `${over}는 해가 아니다. 식에 넣어 보면 넘는다.` }); return; }
        const miss = targets.find((v) => !picked.has(v));
        if (miss != null) { fail({ who: "soyul", text: `${miss}가 빠졌다. ${miss}도 해다.` }); return; }
        fail(step.wrong);
      });
      paint();
    }

    /* ── 적재 저울 ── */
    function stepScale(step) {
      const cw = (step.child && step.child.w) || 50;
      const cn = (step.child && step.child.n) || 4;
      const aw = (step.adult && step.adult.w) || 80;
      const amax = (step.adult && step.adult.max) || 7;
      const limit = step.limit || 600;
      const base = cw * cn;
      const wrap = document.createElement("div");
      wrap.className = "scale-gadget";
      stepWrap.appendChild(wrap);
      const top = limit * 1.25;
      wrap.innerHTML = `
        <div class="sc-shade"></div>
        <div class="sc-deck">
          <div class="sc-limit" style="left:${(limit / top) * 100}%" aria-hidden="true"></div>
          <div class="sc-fill"><span class="sc-fill-label"></span></div>
        </div>
        <div class="sc-children">${Array.from({ length: cn }, () => `<span class="sc-chip child">아이 ${cw}</span>`).join("")}</div>
        <div class="sc-adults"></div>
        <div class="sc-read"></div>
        <div class="sc-ctl">
          <button type="button" class="si-btn" data-act="minus" aria-label="어른 한 명 내리기">−</button>
          <span class="sc-count"><b>0</b>명</span>
          <button type="button" class="si-btn" data-act="plus" aria-label="어른 한 명 올리기">+</button>
          <label class="sc-num"><span>직접</span><input type="text" inputmode="numeric" maxlength="2" aria-label="어른 수 직접 입력"></label>
        </div>`;
      const fill = wrap.querySelector(".sc-fill");
      const fillLabel = wrap.querySelector(".sc-fill-label");
      const read = wrap.querySelector(".sc-read");
      const adults = wrap.querySelector(".sc-adults");
      const countEl = wrap.querySelector(".sc-count b");
      const numInput = wrap.querySelector(".sc-num input");
      const deck = wrap.querySelector(".sc-deck");
      let n = 0;
      function total() { return base + aw * n; }
      function paint() {
        const t = total();
        const over = t > limit;
        fill.style.width = Math.min(100, (t / top) * 100) + "%";
        fillLabel.textContent = t;
        countEl.textContent = String(n);
        deck.classList.toggle("over", over);
        wrap.classList.toggle("over", over);
        adults.innerHTML = Array.from({ length: n }, () => `<span class="sc-chip adult">어른 ${aw}</span>`).join("");
        read.innerHTML = `<span class="sc-eq">${aw} × ${n} + ${base} = <b>${t}</b></span>
          <span class="sc-state">${over ? `한계를 ${t - limit} 넘었다` : t === limit ? "한계와 딱 맞다" : `${limit - t} 남았다`}</span>`;
        if (numInput.value !== String(n) && document.activeElement !== numInput) numInput.value = String(n);
      }
      function setN(v) {
        n = Math.max(0, Math.min(amax, Math.round(v)));
        paint();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      }
      wrap.querySelector(".sc-ctl").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        Sound.sfx.click();
        if (b.dataset.act === "minus") setN(n - 1);
        if (b.dataset.act === "plus") { setN(n + 1); if (total() > limit) Sound.sfx.doorCreak(); }
      });
      numInput.addEventListener("input", () => { numInput.value = numInput.value.replace(/[^0-9]/g, ""); });
      numInput.addEventListener("change", () => { if (numInput.value !== "") setN(Number(numInput.value)); });
      numInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); if (numInput.value !== "") { setN(Number(numInput.value)); numInput.blur(); } }
      });
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.prompt || "몇 명까지 실을 수 있는가?";
      wrap.appendChild(q);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("무게 확인");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      btn.addEventListener("click", () => {
        if (total() > limit) { fail(step.over || { who: "hangyeol", text: "넘었습니다. 다시 계산해요." }); return; }
        if (n === step.answer) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(460);
          return;
        }
        if (step.under) { fail(step.under); return; }
        fail(step.wrong);
      });
      paint();
    }

    /* ── 뒤집힘 판 ── */
    function stepFlip(step) {
      const st = { a: step.start.a, op: canonOp(step.start.op), b: step.start.b, tilted: false };
      const wrap = document.createElement("div");
      wrap.className = "flip-gadget";
      stepWrap.appendChild(wrap);
      const board = document.createElement("div");
      board.className = "fl-board";
      board.innerHTML = `<div class="fl-plate"><span class="fl-expr"></span></div>
        <div class="fl-post"></div>`;
      wrap.appendChild(board);
      const ctl = document.createElement("div");
      ctl.className = "fl-ctl";
      wrap.appendChild(ctl);
      const read = document.createElement("div");
      read.className = "fl-read";
      wrap.appendChild(read);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("판 확정");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      function expr() {
        const co = st.a === 1 ? "x" : st.a === -1 ? "−x" : signed(st.a) + "x";
        const o = st.op === "<=" ? "≤" : st.op === ">=" ? "≥" : st.op;
        return `${co} ${o} ${signed(st.b)}`;
      }
      function paint() {
        board.querySelector(".fl-expr").textContent = expr();
        board.classList.toggle("tilt", st.tilted);
        const k = Math.abs(st.a);
        const canDiv = k > 1 && Math.abs(st.b % k) < 1e-9;
        ctl.innerHTML = `
          ${canDiv ? `<button type="button" class="fl-btn" data-act="div">양변을 ${k}로 나눈다</button>` : ""}
          <button type="button" class="fl-btn tilt" data-act="flip">양변에 −1을 곱한다 <span class="fl-sub">판을 뒤집는다</span></button>`;
        read.innerHTML = st.a === 1
          ? `<b>${esc(expr())}</b> · x만 남았다. 방향을 확인해라.`
          : `<b>${esc(expr())}</b> · 아직 x의 계수가 1이 아니다.`;
      }
      ctl.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        Sound.sfx.click();
        if (b.dataset.act === "div") {
          const k = Math.abs(st.a);
          st.a = st.a / k;
          st.b = st.b / k;
          Sound.sfx.pen();
        }
        if (b.dataset.act === "flip") {
          st.a = -st.a;
          st.b = -st.b;
          st.op = st.op === "<" ? ">" : st.op === ">" ? "<" : st.op === "<=" ? ">=" : "<=";
          st.tilted = !st.tilted;
          Sound.sfx.lockClick();
        }
        paint();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      });
      btn.addEventListener("click", () => {
        const want = { a: step.answer.a, op: canonOp(step.answer.op), b: step.answer.b };
        if (st.a === want.a && st.op === want.op && numEq(st.b, want.b)) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(460);
          return;
        }
        if (st.a !== 1) { fail({ who: "soyul", text: "x의 계수가 아직 1이 아니다. 나누거나 뒤집어서 1로 만들어라." }); return; }
        if (st.op === want.op && !numEq(st.b, want.b)) { fail({ who: "soyul", text: "부호가 틀렸다. 양변의 부호를 함께 바꿔라." }); return; }
        fail(step.wrong);
      });
      paint();
    }

    /* ── 마지막 줄 고르기 ── */
    function stepLine(step) {
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        stepWrap.appendChild(q);
      }
      const note = document.createElement("div");
      note.className = "line-note";
      optList(stepWrap, step.options, () => {
        if (step.note) {
          note.textContent = step.note;
          stepWrap.appendChild(note);
          Sound.sfx.chime();
          setTimeout(() => next(600), 1500);
        } else {
          next(600);
        }
      });
    }

    /* ── 종이 접기: 수직이등분선 (꼭짓점 겹치기 + 못 박기) ── */
    function notify(w) {
      /* 손동작 안내문 — 오답 집계에 넣지 않는다 */
      const msgText = w && (w.feedback || w.text);
      if (!msgText) return;
      Sound.sfx.click();
      setFeedback(body, (w.who || "soyul"), msgText);
    }
    function paperBase(step, label) {
      const tri = step.tri || [[22, 26], [78, 20], [52, 82]];
      const labels = step.labels || ["A", "B", "C"];
      const wrap = document.createElement("div");
      wrap.className = "paper-gadget";
      stepWrap.appendChild(wrap);
      const read = document.createElement("div");
      read.className = "pg-read";
      read.textContent = step.foldPrompt || "종이를 눌러 조작하세요.";
      wrap.appendChild(read);
      const svg = svgNode("svg", { viewBox: "0 0 100 100", class: "paper-svg", role: "img",
        "aria-label": label || "종이 도형" });
      svg.dataset.tri = JSON.stringify(tri);
      svg.dataset.labels = labels.join(",");
      wrap.appendChild(svg);
      svg.appendChild(svgNode("polygon", {
        points: tri.map((p) => p.join(",")).join(" "), class: "pg-paper" }));
      const gCrease = svgNode("g", { class: "pg-creases" });
      const gMark = svgNode("g", { class: "pg-marks" });
      svg.appendChild(gCrease);
      svg.appendChild(gMark);
      return { tri, labels, wrap, read, svg, gCrease, gMark };
    }
    function svgPt(svg, evt) {
      const pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      const m = svg.getScreenCTM();
      if (!m) return [0, 0];
      const q = pt.matrixTransform(m.inverse());
      return [q.x, q.y];
    }
    function vertexButtons(base, onTap) {
      const { tri, labels, gMark } = base;
      const btns = tri.map((p, i) => {
        const g = svgNode("g", { class: "pg-v", "data-v": String(i), tabindex: "0", role: "button",
          "aria-label": labels[i] + " 꼭짓점" });
        g.appendChild(svgNode("circle", { cx: p[0], cy: p[1], r: 9, class: "pg-vhit" }));
        g.appendChild(svgNode("circle", { cx: p[0], cy: p[1], r: 2.6, class: "pg-vdot" }));
        const t = svgNode("text", { x: p[0], y: p[1] - 5.4, class: "pg-vlab", "text-anchor": "middle" });
        t.textContent = labels[i];
        g.appendChild(t);
        g.addEventListener("click", () => onTap(i));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(i); } });
        gMark.appendChild(g);
        return g;
      });
      return btns;
    }

    function stepFoldBisect(step) {
      const base = paperBase(step, "꼭짓점을 겹쳐 접는 종이");
      const { tri, labels, read, svg, gCrease } = base;
      const SIDES = [[0, 1], [1, 2], [0, 2]];
      const need = step.folds || 3;
      const folded = new Set();
      let pick = -1;
      let stakeMode = false;
      let finished = false;
      const center = circumcenter(tri[0], tri[1], tri[2]);
      const tol = step.tol || 4;

      const btns = vertexButtons(base, (i) => {
        if (stakeMode || finished) return;
        if (pick === -1) {
          pick = i;
          btns.forEach((b, k) => b.classList.toggle("on", k === i));
          read.textContent = labels[i] + "를 잡았다. 겹칠 다른 꼭짓점을 누르세요.";
          Sound.sfx.click();
          return;
        }
        if (pick === i) {
          pick = -1;
          btns.forEach((b) => b.classList.remove("on"));
          read.textContent = step.foldPrompt || "접을 꼭짓점 두 개를 누르세요.";
          return;
        }
        const a = Math.min(pick, i), b = Math.max(pick, i);
        const key = a + "-" + b;
        pick = -1;
        btns.forEach((x) => x.classList.remove("on"));
        const side = SIDES.find((s) => (s[0] === a && s[1] === b) || (s[0] === b && s[1] === a));
        if (!side) { notify(step.sameV); return; }
        if (folded.has(key)) { notify(step.again); return; }
        folded.add(key);
        const [p, q] = side;
        const ln = perpBisector(tri[p], tri[q]);
        const line = svgNode("line", { x1: ln[0][0], y1: ln[0][1], x2: ln[1][0], y2: ln[1][1], class: "pg-crease" });
        gCrease.appendChild(line);
        const mid = [(tri[p][0] + tri[q][0]) / 2, (tri[p][1] + tri[q][1]) / 2];
        gCrease.appendChild(svgNode("circle", { cx: mid[0], cy: mid[1], r: 1.1, class: "pg-mid" }));
        btns[p].classList.add("done"); btns[q].classList.add("done");
        Sound.sfx.paper();
        read.textContent = labels[p] + "와 " + labels[q] + "를 겹쳐 접었다. 접힌 선은 두 점에서 같은 거리다. ("
          + folded.size + "/" + need + ")";
        if (folded.size >= need) {
          stakeMode = true;
          btns.forEach((x) => x.classList.add("dim"));
          read.textContent = step.stakePrompt || "세 접힌 선이 만나는 자리에 못을 박으세요.";
          Sound.sfx.chime();
        }
      });

      function stakeAt(pt) {
        if (finished) return;
        const miss = d2(pt, center);
        if (miss <= tol) {
          finished = true;
          const g = svgNode("g", { class: "pg-stake" });
          g.appendChild(svgNode("circle", { cx: center[0], cy: center[1], r: 1.8, class: "pg-nail" }));
          [0, 90].forEach((deg) => {
            const r = deg * Math.PI / 180;
            g.appendChild(svgNode("line", {
              x1: center[0] - Math.cos(r) * 2.6, y1: center[1] - Math.sin(r) * 2.6,
              x2: center[0] + Math.cos(r) * 2.6, y2: center[1] + Math.sin(r) * 2.6, class: "pg-nailcut" }));
          });
          g.appendChild(svgNode("circle", { cx: center[0], cy: center[1],
            r: d2(center, tri[0]), class: "pg-circle" }));
          tri.forEach((p) => g.appendChild(svgNode("line", {
            x1: center[0], y1: center[1], x2: p[0], y2: p[1], class: "pg-radius" })));
          svg.appendChild(g);
          const dd = (d2(center, tri[0]) * 0.1).toFixed(1);
          read.textContent = "세 꼭짓점까지 " + dd + " · " + dd + " · " + dd + " — 같다. 못을 박았다.";
          Sound.sfx.unlock();
          setTimeout(() => next(700), 700);
          return;
        }
        const dn = tri.map((p, i) => labels[i] + "까지 " + (d2(pt, p) * 0.1).toFixed(1)).join(" · ");
        const x = svgNode("g", { class: "pg-miss" });
        x.appendChild(svgNode("circle", { cx: pt[0], cy: pt[1], r: 2.2, class: "pg-missdot" }));
        svg.appendChild(x);
        setTimeout(() => x.remove(), 1300);
        const w = step.stakeMiss || { who: "soyul", text: "세 선이 만나는 자리가 아니다." };
        fail({ who: w.who, text: (w.text || w.feedback || "") + " " + dn + "." });
      }
      svg.addEventListener("click", (e) => {
        if (!stakeMode || finished) return;
        if (e.target.closest && e.target.closest(".pg-v")) return;
        stakeAt(svgPt(svg, e));
      });
      if (!step.stake) {
        /* 못 없이 접기만 하는 단계 */
        const t = setInterval(() => {
          if (folded.size >= need && !finished) { finished = true; clearInterval(t); setTimeout(() => next(600), 500); }
        }, 300);
        tr.timers.push(t);
      }
    }

    /* ── 각 접기: 각의 이등분선 ── */
    function stepFoldAngle(step) {
      const base = paperBase(step, "세 각을 접는 종이");
      const { tri, labels, read, svg, gCrease, wrap } = base;
      const N = 3;
      const angs = tri.map((V, i) => angAt(V, tri[(i + 2) % 3], tri[(i + 1) % 3]));
      const state = tri.map((V, i) => ({ t: angs[i] * 0.18, done: false }));
      const creases = [];
      const rows = [];

      function paintCrease(i) {
        const V = tri[i];
        const P = tri[(i + 2) % 3], Q = tri[(i + 1) % 3];
        const st = state[i];
        const u = dirAt(V, P, Q, st.t);
        let ln = creases[i];
        if (!ln) {
          ln = svgNode("line", { class: "pg-crease angle" });
          gCrease.appendChild(ln);
          creases[i] = ln;
        }
        const len = 46;
        ln.setAttribute("x1", V[0]);
        ln.setAttribute("y1", V[1]);
        ln.setAttribute("x2", V[0] + u[0] * len);
        ln.setAttribute("y2", V[1] + u[1] * len);
        ln.classList.toggle("on", st.done);
      }

      tri.forEach((V, i) => {
        const ang = angs[i];
        const row = document.createElement("div");
        row.className = "pg-row";
        row.innerHTML = `<span class="pg-v">${esc(labels[i])}</span>
          <input type="range" min="0" max="${ang.toFixed(1)}" step="0.5" value="${state[i].t.toFixed(1)}"
            aria-label="${esc(labels[i])} 각을 접는 양">
          <span class="pg-num"></span>`;
        wrap.insertBefore(row, svg);
        const input = row.querySelector("input");
        const num = row.querySelector(".pg-num");
        rows.push(row);
        paintCrease(i);
        function show() {
          const a = state[i].t, b = ang - state[i].t;
          num.textContent = Math.round(a) + "° / " + Math.round(b) + "°";
          num.classList.toggle("same", Math.abs(a - b) <= 1.01);
        }
        show();
        input.addEventListener("input", () => {
          if (state[i].done) return;
          state[i].t = Number(input.value);
          paintCrease(i);
          show();
          /* 두 반쪽 각이 같아지면 그 자리에 접힌다 */
          if (Math.abs(state[i].t - ang / 2) <= 1.01) {
            state[i].done = true;
            input.disabled = true;
            input.classList.add("done");
            row.classList.add("done");
            paintCrease(i);
            Sound.sfx.paper();
            read.textContent = labels[i] + "의 각이 반으로 접혔다. 두 반쪽이 " + Math.round(ang / 2) + "°씩 같다.";
            if (state.every((s) => s.done)) {
              Sound.sfx.chime();
              read.textContent = "세 각이 다 반으로 접혔다. 접힌 선 세 개가 한 점에서 만난다.";
              setTimeout(() => next(800), 800);
            }
          }
        });
      });
    }

    /* ── 쟁반 밀어 넣기 (내심) ── */
    function stepTray(step) {
      const base = paperBase(step, "쟁반을 밀어 넣는 종이");
      const { tri, labels, read, svg, gCrease, wrap } = base;
      const I = incenter(tri[0], tri[1], tri[2]);
      const inr = lineDist(I, tri[0], tri[1]);
      const tol = step.tol || 3;
      const SIDES = [[0, 1], [1, 2], [2, 0]];
      SIDES.forEach(([a, b]) => {
        const ln = perpBisector(tri[a], tri[b]);
        gCrease.appendChild(svgNode("line", { x1: ln[0][0], y1: ln[0][1], x2: ln[1][0], y2: ln[1][1], class: "pg-crease ghost" }));
      });
      const tray = svgNode("g", { class: "pg-tray" });
      const circ = svgNode("circle", { r: inr, class: "pg-trayc" });
      const dot = svgNode("circle", { r: 1.1, class: "pg-traydot" });
      tray.appendChild(circ);
      tray.appendChild(dot);
      svg.appendChild(tray);
      const feet = svgNode("g", { class: "pg-feet" });
      svg.appendChild(feet);
      let pos = [14, 50];
      let finished = false;
      const readDist = document.createElement("div");
      readDist.className = "pg-dist";
      wrap.insertBefore(readDist, svg);
      read.textContent = "종이를 눌러 쟁반을 옮기세요. 쟁반이 세 변에 다 닿아야 합니다.";

      function place(p) {
        pos = p;
        tray.setAttribute("transform", `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})`);
        feet.innerHTML = "";
        const ds = SIDES.map(([a, b]) => lineDist(p, tri[a], tri[b]));
        const near = ds.every((d) => Math.abs(d - inr) <= 2.4);
        circ.classList.toggle("touch", near);
        readDist.innerHTML = `세 변까지 <span class="${near ? "ok" : ""}">${ds.map((d) => (d * 0.1).toFixed(1)).join(" · ")}</span>`;
        SIDES.forEach(([a, b], k) => {
          /* 변에 내린 수선의 발 */
          const A = tri[a], B = tri[b];
          const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
          let t = ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2;
          t = Math.max(0, Math.min(1, t));
          const f = [A[0] + dx * t, A[1] + dy * t];
          feet.appendChild(svgNode("line", { x1: p[0], y1: p[1], x2: f[0], y2: f[1], class: "pg-footline" }));
        });
      }
      place(pos);
      let dragging = false;
      svg.addEventListener("pointerdown", (e) => { if (finished) return; dragging = true; place(svgPt(svg, e)); });
      svg.addEventListener("pointermove", (e) => { if (!dragging || finished) return; place(svgPt(svg, e)); });
      svg.addEventListener("pointerup", () => { dragging = false; });
      svg.addEventListener("pointercancel", () => { dragging = false; });
      svg.addEventListener("touchmove", (e) => { if (dragging) e.preventDefault(); }, { passive: false });

      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("쟁반 확정");
      actions.appendChild(btn);
      stepWrap.appendChild(actions);
      btn.addEventListener("click", () => {
        if (finished) return;
        if (d2(pos, I) <= tol) {
          finished = true;
          const xs = SIDES.map(([a, b]) => (lineDist(I, tri[a], tri[b]) * 0.1).toFixed(1));
          read.textContent = "세 변까지 " + xs.join(" · ") + " — 같다. 쟁반이 세 변에 다 닿았다.";
          readDist.innerHTML = `세 변까지 <span class="ok">${xs.join(" · ")}</span>`;
          Sound.sfx.unlock();
          setTimeout(() => next(700), 700);
          return;
        }
        const ds = SIDES.map(([a, b]) => (lineDist(pos, tri[a], tri[b]) * 0.1).toFixed(1));
        const w = step.miss || step.wrong || { who: "soyul", text: "세 변까지의 거리가 같지 않다." };
        fail({ who: w.who, text: (w.text || w.feedback || "") + " 지금 " + ds.join(" · ") + "이다." });
      });
    }

    /* ── 다이얼 (마지막 봉인) ── */
    function stepDial(step) {
      const max = step.digits || 2;
      const dmemo = (gadgetStore.data.dial = gadgetStore.data.dial || { val: "" });
      let val = String(dmemo.val || "").slice(0, max);
      const wrap = document.createElement("div");
      wrap.className = "dial-gadget";
      stepWrap.appendChild(wrap);
      const face = document.createElement("div");
      face.className = "dg-face";
      face.innerHTML = `<span class="dg-k">${esc(step.prompt || "번호를 맞추세요")}</span>
        <span class="dg-num"></span>`;
      wrap.appendChild(face);
      const numEl = face.querySelector(".dg-num");
      const pad = document.createElement("div");
      pad.className = "dg-pad";
      wrap.appendChild(pad);
      const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
      keys.forEach((k) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "dg-key"; b.textContent = k;
        b.addEventListener("click", () => {
          if (val.length >= max) return;
          val += k;
          dmemo.val = val; save();
          Sound.sfx.tick();
          paint();
        });
        pad.appendChild(b);
      });
      const del = document.createElement("button");
      del.type = "button"; del.className = "dg-key wide"; del.textContent = "지우기";
      del.addEventListener("click", () => { val = val.slice(0, -1); dmemo.val = val; save(); Sound.sfx.click(); paint(); });
      pad.appendChild(del);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("다이얼 돌리기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      function paint() {
        let out = "";
        for (let i = 0; i < max; i++) out += (val[i] == null ? "_".repeat(1) : val[i]) + (i < max - 1 ? " " : "");
        numEl.textContent = out;
        numEl.classList.toggle("ready", val.length >= max);
      }
      paint();
      btn.addEventListener("click", () => {
        if (val.length < max) {
          setFeedback(body, "soyul", "아직 자리가 비었어요. " + max + "자리를 다 채워야 다이얼이 돌아가요.");
          Sound.sfx.wrong(); return;
        }
        const n = Number(val);
        if (numEq(n, step.answer)) {
          btn.disabled = true;
          cancelPendingLock();
          face.classList.add("open");
          Sound.sfx.pickup();
          next(560);
          return;
        }
        const hit = (step.traps || []).find((t) => numEq(n, t.v));
        fail(hit || step.wrong);
        val = "";
        dmemo.val = ""; save();
        paint();
      });
    }

    /* ── 6×6 표: 두 주사위의 서른여섯 칸 ── */
    function stepDiceTable(step) {
      const sums = (step.sums && step.sums.length ? step.sums : [7]).map(Number);
      const wants = (s) => sums.includes(s);
      const face = (n) => String(n);
      const wrap = document.createElement("div");
      wrap.className = "dice-gadget";
      stepWrap.appendChild(wrap);
      const read = document.createElement("div");
      read.className = "dice-read";
      read.textContent = step.prompt || "합이 7인 칸을 모두 누르세요.";
      wrap.appendChild(read);

      const grid = document.createElement("div");
      grid.className = "dice-grid";
      grid.setAttribute("role", "group");
      grid.setAttribute("aria-label", "주사위 두 개의 합 표");
      wrap.appendChild(grid);
      const corner = document.createElement("div");
      corner.className = "dice-corner";
      corner.innerHTML = "<span>+</span>";
      grid.appendChild(corner);
      for (let c = 1; c <= 6; c++) {
        const h = document.createElement("div");
        h.className = "dice-head";
        h.textContent = face(c);
        h.setAttribute("aria-hidden", "true");
        grid.appendChild(h);
      }
      let target = 0;
      for (let r = 1; r <= 6; r++) for (let c = 1; c <= 6; c++) if (wants(r + c)) target += 1;
      let hits = 0, opened = 0, done = false;
      const cells = [];
      const memo = (gadgetStore.data.dice = gadgetStore.data.dice || { opened: [] });
      /* 칠한 칸을 되살릴 때도 같은 함수를 쓴다 (소리·피드백은 새로 누를 때만) */
      function paintCell(b, ci, quiet) {
        if (done || b.classList.contains("open")) return;
        const s = Number(b.dataset.sum);
        b.classList.add("open");
        b.querySelector(".dc-mark").textContent = String(s);
        opened += 1;
        if (!quiet) { memo.opened.push(ci); gadgetStore.data.dice = memo; save(); }
        if (wants(s)) {
          b.classList.add("hit");
          hits += 1;
          read.textContent = `합 ${s} — 찾았다. ${hits} / ${target}`;
          if (!quiet) Sound.sfx.tick();
          if (hits === target) {
            done = true;
            wrap.classList.add("full");
            read.textContent = `합 ${sums.join(" 또는 ")}인 칸 ${target}개를 모두 찾았다.`;
            if (!quiet) {
              if (step.found) setFeedback(body, step.found.who, step.found.text);
              Sound.sfx.chime();
              setTimeout(() => next(760), 900);
            }
          }
        } else {
          b.classList.add("miss");
          if (!quiet) read.textContent = sums.length > 1
            ? `합 ${s} — ${sums.join("도 ")}도 아니다. (${opened}칸 확인)`
            : `합 ${s} — ${sums[0]}이 아니다. (${opened}칸 확인)`;
        }
      }
      for (let r = 1; r <= 6; r++) {
        const rowHead = document.createElement("div");
        rowHead.className = "dice-head row";
        rowHead.textContent = face(r);
        rowHead.setAttribute("aria-hidden", "true");
        grid.appendChild(rowHead);
        for (let c = 1; c <= 6; c++) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "dice-cell";
          b.dataset.sum = String(r + c);
          b.setAttribute("aria-label", `${r}와 ${c}, 합 ${r + c}`);
          b.innerHTML = `<span class="dc-mark">?</span>`;
          b.addEventListener("click", () => {
            if (done || b.classList.contains("open")) return;
            Sound.sfx.pen();
            paintCell(b, Number(b.dataset.ci), false);
          });
          b.dataset.ci = String(cells.length);
          cells.push(b);
          grid.appendChild(b);
        }
      }
      /* 접근성·폴백: 표를 키보드로도 훑을 수 있게 안내를 덧붙인다 */
      const foot = document.createElement("div");
      foot.className = "dice-foot";
      foot.textContent = `칸을 누르면 합이 적힌다. 찾아야 하는 칸: ${target}개 · 채운 칸 0 / 36`;
      wrap.appendChild(foot);
      const paint = () => { foot.textContent = `찾아야 하는 칸: ${target}개 · 찾은 칸 ${hits} · 채운 칸 ${opened} / 36`; };
      grid.addEventListener("click", paint);
      /* 창을 닫았다 다시 열었을 때 — 전에 누른 칸을 그대로 살린다 */
      memo.opened.slice().forEach((ci) => { const b = cells[ci]; if (b) paintCell(b, ci, true); });
      paint();
    }

    /* ── 주머니 시뮬레이터: 넣고, 흔들고, 뽑는다 ── */
    function stepPouch(step) {
      const bagCfg = (step.bag || []).map((b) => ({ ...b, need: Number(b.need) || 0 }));
      const total = bagCfg.reduce((s, b) => s + b.need, 0);
      const counts = {};
      bagCfg.forEach((b) => { counts[b.key] = 0; });
      const pmemo = (gadgetStore.data.pouch = gadgetStore.data.pouch || {});
      bagCfg.forEach((b) => { if (Number.isFinite(pmemo[b.key])) counts[b.key] = Math.max(0, Math.min(total, pmemo[b.key])); });
      const draws = Number(step.draws) || 40;
      const wrap = document.createElement("div");
      wrap.className = "pouch-gadget";
      stepWrap.appendChild(wrap);
      const read = document.createElement("div");
      read.className = "pouch-read";
      read.textContent = step.lead || "구슬을 넣고 주머니를 흔드세요.";
      wrap.appendChild(read);

      const stage = document.createElement("div");
      stage.className = "pouch-stage";
      stage.innerHTML = `<div class="pouch-bag"><span class="pb-count">0</span><span class="pb-label">주머니</span></div>
        <div class="pouch-load"></div>`;
      wrap.appendChild(stage);
      const bagEl = stage.querySelector(".pouch-bag");
      const countEl = stage.querySelector(".pb-count");
      const loadEl = stage.querySelector(".pouch-load");

      const controls = document.createElement("div");
      controls.className = "pouch-controls";
      wrap.appendChild(controls);
      bagCfg.forEach((b) => {
        const row = document.createElement("div");
        row.className = "pouch-row";
        row.innerHTML = `<span class="pr-sw" style="background:${b.color}"></span>
          <span class="pr-name">${esc(b.label)}</span>
          <button type="button" class="pr-btn" data-k="${b.key}" data-d="-1" aria-label="${esc(b.label)} 하나 빼기">−</button>
          <span class="pr-num" data-k="${b.key}">0</span>
          <button type="button" class="pr-btn" data-k="${b.key}" data-d="1" aria-label="${esc(b.label)} 하나 넣기">+</button>
          <span class="pr-need">/ ${b.need}</span>`;
        controls.appendChild(row);
      });

      const result = document.createElement("div");
      result.className = "pouch-result";
      result.innerHTML = `<div class="pr-dots" aria-hidden="true"></div><div class="pr-stat">아직 뽑지 않았다.</div>`;
      wrap.appendChild(result);
      const dotsEl = result.querySelector(".pr-dots");
      const statEl = result.querySelector(".pr-stat");

      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(`주머니 흔들기 · ${draws}번 뽑기`);
      actions.appendChild(btn);
      wrap.appendChild(actions);

      let drawing = false, drawn = false;
      function paint() {
        const sum = bagCfg.reduce((s, b) => s + counts[b.key], 0);
        countEl.textContent = String(sum);
        bagEl.classList.toggle("ready", sum === total);
        bagCfg.forEach((b) => {
          const n = controls.querySelector(`.pr-num[data-k="${b.key}"]`);
          if (n) n.textContent = String(counts[b.key]);
          const row = n && n.closest(".pouch-row");
          if (row) row.classList.toggle("full", counts[b.key] === b.need);
        });
        loadEl.innerHTML = "";
        bagCfg.forEach((b) => {
          for (let i = 0; i < counts[b.key]; i++) {
            const m = document.createElement("span");
            m.className = "pm";
            m.style.background = b.color;
            loadEl.appendChild(m);
          }
        });
        /* 뽑기 전에는 숫자가 바뀔 때마다 안내를 새로 적는다 (마지막 하나를 넣었을 때 8/8로) */
        if (!drawn) {
          read.textContent = sum === total
            ? "여덟 개가 다 들어갔다. 이제 흔들어서 뽑는다."
            : `${step.prompt || "구슬"} — ${sum} / ${total}개`;
        }
      }
      controls.addEventListener("click", (e) => {
        const t = e.target.closest(".pr-btn");
        if (!t || drawing) return;
        const k = t.dataset.k, d = Number(t.dataset.d);
        const cfg = bagCfg.find((b) => b.key === k);
        if (!cfg) return;
        const nextV = counts[k] + d;
        const sum = bagCfg.reduce((s, b) => s + counts[b.key], 0);
        if (nextV < 0) return;
        if (d > 0 && sum >= total) {
          setFeedback(body, step.hint && step.hint.who || "soyul", "구슬은 여덟 개예요. 더 넣으면 세는 수가 달라져요.");
          Sound.sfx.wrong();
          return;
        }
        counts[k] = nextV;
        pmemo[k] = nextV;
        save();
        Sound.sfx.click();
        paint();
      });

      btn.addEventListener("click", () => {
        if (drawing || drawn) return;
        const ready = bagCfg.every((b) => counts[b.key] === b.need);
        if (!ready) {
          const sum = bagCfg.reduce((s, b) => s + counts[b.key], 0);
          const w = sum === 0 ? (step.empty || step.hint || step.wrong) : (step.hint || step.wrong);
          notify(w);
          return;
        }
        drawing = true;
        btn.disabled = true;
        controls.classList.add("locked");
        const pool = [];
        bagCfg.forEach((b) => { for (let i = 0; i < counts[b.key]; i++) pool.push(b); });
        let i = 0;
        const got = {};
        bagCfg.forEach((b) => { got[b.key] = 0; });
        dotsEl.innerHTML = "";
        read.textContent = "주머니를 흔든다…";
        Sound.sfx.paper();
        const tick = setInterval(() => {
          for (let k = 0; k < 2 && i < draws; k++) {
            const pick = pool[Math.floor(Math.random() * pool.length)];
            got[pick.key] += 1;
            const dot = document.createElement("span");
            dot.className = "pr-dot";
            dot.style.background = pick.color;
            dotsEl.appendChild(dot);
            i += 1;
          }
          const lead = bagCfg[0];
          const n = got[lead.key];
          statEl.innerHTML = i < draws
            ? `뽑은 ${i}번 · ${esc(lead.label)} ${n} <span class="dim">(${n}/${i})</span>`
            : `${esc(lead.label)} ${n} / ${draws} · 이론값 ${esc(lead.label)} ${lead.need} / ${total}`;
          if (i >= draws) {
            clearInterval(tick);
            drawing = false;
            drawn = true;
            const rate = (lead.need / total).toFixed(3);
            statEl.innerHTML = `<b>${esc(lead.label)} ${n} / ${draws}</b> · 뽑은 비율 ${(n / draws).toFixed(3)} · 이론 ${esc(lead.label)} ${lead.need}/${total} = ${rate}`;
            read.textContent = "많이 뽑을수록 이론값에 가까워진다. 확률은 경우의 수로 정해진다.";
            wrap.classList.add("done");
            Sound.sfx.chime();
            resetStreak(room);
            setTimeout(() => next(700), 1400);
          }
        }, 70);
        tr.timers.push(tick);
      });
      paint();
    }

    renderStep();
  }

  /* 이전 이름 (자료 호환) */
  const renderMulti = renderGadget;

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
        Object.assign({}, stageData(1).finale),
        "마지막 봉인",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        Object.assign({ trueStage: true }, stageData(2).finale),
        "진엔딩",
        null,
        () => showEnding("true")
      );
      return;
    }
    if (!stageComplete() && stageData().rooms[prog().room + 1]) {
      toast("오른쪽 화살표 → 다음 방으로");
      updateNav();
    }
  }

  /* ───────────────────────── 단서 ───────────────────────── */
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서(접근 → 식 → 단서) */
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
    if (tr.busy) return;
    if (dialogueOpen()) return;   /* 대사 중에는 단서 시트를 겹쳐 열지 않는다 */
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 단서";
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      const stepName = HINT_STEPS[i] || `단서 ${i + 1}`;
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
    openModal("hintModal", false);
    /* '단서 열기'가 이 시트의 주 동작 — 열 때도 초점을 여기에 둔다(다 열었으면 닫기로).
       예전에는 첫 버튼인 '닫기'로 초점이 가, 단서 창을 연 채 Enter를 누르면 닫혀 버렸다. */
    const hintClose = $("hintModal").querySelector(".modal-actions .btn-ghost");
    focusModalEl(!btn.disabled ? btn : hintClose);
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

  /* ─────────── 엔딩 컷신 — 컷마다 한 줄 자막, 진엔딩은 영상이 먼저 ─────────── */
  const endFilm = { timer: null, finish: null };
  const ENDING_VIDEO = { true: "./assets/video/ending-true.mp4?v=1" };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    const wrap = $("endCinema");
    const v = $("endVideo");
    if (v) { try { v.pause(); } catch (e) {} }
    if (wrap) { wrap.hidden = true; wrap.classList.remove("off", "video"); }
    endFilm.finish = null;
    const old = $("endSkip");
    if (old) old.onclick = null;
  }
  function playEndingCuts(kind) {
    const wrap = $("endCinema");
    const img = $("endCutImg");
    const cap = $("endCutCap");
    const sd = stageData(kind === "true" ? 2 : 1);
    const cuts = (sd.ending && sd.ending.cuts) || [];
    const sfx = () => { Sound.sfx.dawn(); setTimeout(() => Sound.sfx.success(), 900); };
    if (!wrap || !img || !cuts.length) { sfx(); return; }
    stopEndingFilm();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { sfx(); return; }
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    let i = 0;
    let done = false;
    function show() {
      const c = cuts[i];
      if (!c) { finish(); return; }
      img.style.backgroundImage = `url("${c.bg}")`;
      img.classList.remove("in");
      void img.offsetWidth;
      img.classList.add("in");
      cap.textContent = c.caption || "";
      cap.classList.remove("in");
      void cap.offsetWidth;
      cap.classList.add("in");
      Sound.sfx.paper();
      i += 1;
      endFilm.timer = setTimeout(show, i < cuts.length ? 2900 : 3200);
    }
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(endFilm.timer);
      wrap.classList.add("off");
      setTimeout(() => { wrap.hidden = true; }, 900);
      sfx();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1400);
    }
    endFilm.finish = finish;
    $("endSkip").onclick = () => { Sound.sfx.click(); finish(); };
    show();
  }
  /* 진엔딩 영상 — 첫 프레임은 새 해피엔딩 정지컷(ending-true-happy.jpg).
     자동재생이 막히면 음소거로 한 번 더, 그래도 안 되거나 영상이 없으면 정지컷 컷신으로 넘어간다. */
  function playEndingVideo(kind) {
    const wrap = $("endCinema");
    const v = $("endVideo");
    const src = ENDING_VIDEO[kind];
    const sfx = () => { Sound.sfx.dawn(); setTimeout(() => Sound.sfx.success(), 900); };
    if (!wrap || !v || !src) { playEndingCuts(kind); return; }
    stopEndingFilm();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { sfx(); return; }
    let settled = false;
    let fellBack = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    wrap.classList.add("video");
    v.src = src;
    try { v.load(); v.currentTime = 0; } catch (e) {}
    /* 사용자가 정한 음량을 그대로 쓴다 — 효과음을 끄면 영상도 음소거 */
    v.volume = Math.min(1, Math.max(0, state.vol));
    v.muted = !state.sfx || state.vol <= 0;
    function finish() {
      if (settled) return;
      settled = true;
      clearTimeout(endFilm.timer);
      wrap.classList.add("off");
      setTimeout(() => { try { v.pause(); } catch (e) {} wrap.hidden = true; wrap.classList.remove("video"); }, 900);
      sfx();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1400);
    }
    function fallback() {
      if (settled || fellBack) return;
      fellBack = true;
      clearTimeout(endFilm.timer);
      try { v.pause(); } catch (e) {}
      endFilm.finish = null;
      wrap.classList.remove("video");
      playEndingCuts(kind);
    }
    endFilm.finish = finish;
    v.onended = finish;
    v.onerror = fallback;
    $("endSkip").onclick = () => { Sound.sfx.click(); finish(); };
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
    if (ENDING_VIDEO[kind] && $("endVideo")) { playEndingVideo(kind); return; }
    playEndingCuts(kind);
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
    $("endName").innerHTML = `<b>${esc(state.name || "다온")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">기록 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = end.letter.join("\n");
    $("letterBody").className = kind === "true" ? "hand" : "";
    $("endOutro").textContent = end.outro;

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">${esc(end.noteKicker || "이면")}</div><p>${esc(end.note)}</p>${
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
      startStage(2, { label: "2단계 · " + stageData(2).start.name });
    };

    showScreen("screen-ending");
    const scroll = document.querySelector(".end-scroll");
    if (scroll) scroll.scrollTop = 0;
    playEndingFilm(kind);
    save();
  }

  function closeAllModals() {
    document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open"));
    lastFocus = null;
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
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · " + stageData(2).start.name });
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
    /* 정답 암호는 data.js에서 디코딩해 온다. 소스에 평문으로 두지 않는다. */
    const wantCode = String(GAME.meta.password || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const norm = (s) => s.replace(/[^A-Z0-9]/g, "").replace(/D00R/g, "DOOR");
    const ok = !!wantCode && norm(raw) === norm(wantCode);
    const msg = $("passwordMsg");
    if (!ok) {
      msg.textContent = "그 봉인은 아직 얼어 있다.";
      msg.classList.remove("ok");
      Sound.sfx.wrong();
      const card = $("passwordModal").querySelector(".modal-card");
      card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      return;
    }
    msg.textContent = "속봉인이 풀린다.";
    msg.classList.add("ok");
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      closeModal("passwordModal");
      Sound.playBgm();
      const has = Object.keys(prog(2).solved).length > 0 || prog(2).room > 0;
      startStage(2, { resume: has, label: "2단계 · 암호 입장" });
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
    const beginNewStage1 = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "이름 없는 견습생";
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      /* 1단계 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      const p1 = prog(1);
      const hasStage1 = Object.keys(p1.solved).length > 0 || p1.room > 0 || Object.keys(p1.found).length > 0;
      if (hasStage1 && !stageComplete(1)) {
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        $("restartLead").textContent = `이어서 할 실습이 있습니다 · ${state.name || "다온"} · 겉봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 겉봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열리자마자 Enter·키 반복이 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        try { $("startBtn").blur(); } catch (e) {}
        $("restartContinueBtn").focus({ preventScroll: true });
        return;
      }
      beginNewStage1();
    });
    $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginNewStage1(); });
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
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); Sound.sfx.click(); save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100; Sound.setVolume(state.vol); save();
    });
    $("showCodeBtn").addEventListener("click", () => { copyPassword(); });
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
        /* 9초가 지나면 예약을 확실히 푼다 — 인터벌만 멈추고 armed·문구가 남아
           한참 뒤 한 번 누를 때 기록이 지워지는 경합을 막는다 */
        resetTimer = setTimeout(() => { disarmReset(); }, wait * 1000);
        return;
      }
      clearInterval(resetTick);
      saveBlocked = true;   /* 새로고침 직전 pagehide 저장이 지운 기록을 되살리지 않게 */
      clearSave();
      resetArmed = false;
      location.reload();
    });

    /* 초기화 버튼에 초점을 둔 채 Enter·Space를 누르고 있으면 키 반복으로 확인 클릭까지
       들어가 진행 기록이 지워질 수 있다 — 반복 키 입력은 막고, 손으로 다시 누를 때만 확인한다 */
    $("resetBtn").addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.repeat) e.preventDefault();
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
      if (tr.busy) { e.preventDefault(); e.stopPropagation(); return; }   /* 전환 중에는 물건을 열지 않는다 */
      /* 대사가 떠 있으면 핫스팟을 새로 열지 않고 그 대사를 넘긴다 */
      if (!$("dialogue").classList.contains("hidden")) {
        e.preventDefault(); e.stopPropagation();
        advanceDialogue();
        return;
      }
      const btn = e.target && e.target.closest ? e.target.closest(".hotspot") : null;
      if (!btn) return;
      /* 보이는 라벨(.tag)을 누른 것은 그 물건을 연다 — 라벨은 버튼 밖에 있어
         가까운 다른 핫스팟으로 돌아가면 엉뚱한 단서가 열린다 */
      if (e.target.closest && e.target.closest(".tag")) return;
      const near = hotspotNearest($("hotspots"), e.clientX, e.clientY);
      if (!near || near === btn) return;
      e.preventDefault(); e.stopPropagation();
      const room = currentRoom();
      const h = room && room.hotspots.find((x) => x.id === near.dataset.id);
      if (h) onHotspot(room, h, near);
    }, true);

    /* 대사가 떠 있는 동안 장면(빈 곳·반신)을 누르면 그 대사를 넘긴다 */
    $("stage").addEventListener("click", (e) => {
      if (anyModalOpen() || tr.busy) return;
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("#dialogue, .hud, button, a, input, .modal")) return;
      if ($("dialogue").classList.contains("hidden")) return;
      advanceDialogue();
    });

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
      /* 연속 오답 잠금 중에는 클릭·키 활성화를 받지 않는다 — 포커스된 보기·입력칸에서 Enter를 눌러
         잠금을 우회해 답이 제출되던 경로를 캡처 단계에서 막는다 */
      pbody.addEventListener("click", (e) => {
        if (pbody.classList.contains("locked")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      pbody.addEventListener("keydown", (e) => {
        if (pbody.classList.contains("locked") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); }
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
    $("guideFab").addEventListener("click", () => { if (dialogueOpen()) return; if (dialogueState.last.length) say(dialogueState.last); });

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
        /* 퍼즐·해설 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 적은 값·고른 보기·읽던 해설이
           통째로 사라지지 않게. 닫기는 X 버튼·Esc·버튼으로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
        const c = e.target.closest("[data-close]");
        if (c) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달 안에서 Tab이 밖으로 새지 않게 */
      if (e.key === "Tab" && anyModalOpen()) {
        const m = document.querySelector(".modal.open");
        const list = modalFocusables(m);
        if (list.length) {
          const first = list[0], last = list[list.length - 1];
          const cur = document.activeElement;
          if (!list.includes(cur)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
          else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
        }
      }
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* Esc로 대사창을 닫아도 onDone(해설·봉인 열기)을 잃지 않게 마무리 경로로 닫는다 */
        if (!$("dialogue").classList.contains("hidden")) finishDialogue();
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active") && $("dialogue").classList.contains("hidden")) {
        if (e.key === "ArrowRight") goRoom(1);
        if (e.key === "ArrowLeft") goRoom(-1);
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
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
      /* 이전에 저장된 진행 시각은 복원하지 않는다 — 앱이 그냥 꺼졌을 때
         비운 시간이 기록 시간에 붙지 않게 */
      state.stageStartedAt = 0;
    }
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = state.name && state.name !== "이름 없는 견습생" ? state.name : "";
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
    /* 저장이 막힌 환경(시크릿 모드·저장 차단)에서는 처음부터 사실대로 알린다 */
    try { localStorage.setItem(SAVE_KEY + ".probe", "1"); localStorage.removeItem(SAVE_KEY + ".probe"); }
    catch (e) { saveOk = false; }
    saveNote();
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
      else {
        if ($("screen-game").classList.contains("active") && !state.stageStartedAt) startClock();
        /* 탭으로 돌아왔을 때 열려 있는 모달 밖으로 초점이 풀렸으면 모달 안으로 다시 들인다 */
        const open = document.querySelector(".modal.open");
        if (open && open._tryFocus && !open.contains(document.activeElement)) setTimeout(() => open._tryFocus(0), 60);
      }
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
    /* overflow: hidden만 받는 구형 브라우저에서 .stage가 밀리면(초점·scrollIntoView) 바로 제자리로 */
    const stageEl = $("stage");
    if (stageEl) stageEl.addEventListener("scroll", () => { stageEl.scrollLeft = 0; stageEl.scrollTop = 0; }, { passive: true });
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨이 겹칠 수 있다 — 글꼴을 다 받은 뒤 다시 배치 */
    if (document.fonts) {
      /* 타이틀·엔딩 화면에서는 배치할 핫스팟이 없다 — 게임 화면일 때만 다시 잰다 */
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 검수용 상태 훅 — 화면 조작 없이 방·단계를 열어 확인할 때만 쓴다 */
  window.__ep3 = { state, GAME, startStage, showEnding, enterRoom, relayout, save };
})();
