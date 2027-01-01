/* ==========================================================================
   engine.js — EP23 「대종의 마지막 시험」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 검산 장치(수 입력 · 부호 있는 편차 · 근호 표기 ·
   울림의 저울대 · 접힌 겹 · 스물세 칸 서가 · 얼음 점 구름 판 · 대종의 계기판 다이얼) · 단서 · 힌트 · 저장 · 두 엔딩(컷신) · 2단계 암호
   설정집: docs/math3/ep07.md
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "ninthChapter.ep07.v1";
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
    stats: { steps: 0, first: 0 },   /* 등급 — 검산 단계 수와 첫 시도 정답 수 */
    stageStartedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
  let puzzleCtx = null;
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  const tr = { timers: [], busy: false };   /* busy: 방 전환(2.1초) 중에는 이동·장치 열기를 잠근다 */
  let pendingLockTimer = null;   /* 세 번 연속 오답 뒤 잠시 뒤에 뜨는 잠금 예약 — 정답·닫기 때 취소한다 */
  let lockTimer = null;
  let lockFrozen = [];           /* 잠금 덮개가 잠시 꺼 둔 입력 — 풀거나 덮개를 거둘 때 되돌린다 */
  let modalReturnFocus = null;   /* 모달을 열기 전 초점이 있던 버튼 — 닫을 때 그 자리로 되돌린다 */
  /* 검산 시트 안에서만 사는 타이머 — 시트를 닫으면(Esc·닫기) 함께 지운다.
     남겨 두면 닫힌 시트의 setTimeout이 뒤늦게 다음 단계를 그리고 판을 저절로 끝내 버린다. */
  let pzTimers = [];
  function pzLater(fn, ms) {
    const t = setTimeout(fn, ms);
    pzTimers.push(t);
    return t;
  }
  function pzEvery(fn, ms) {
    const t = setInterval(fn, ms);
    pzTimers.push(t);
    return t;
  }
  function clearPzTimers() {
    pzTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    pzTimers = [];
  }

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 장치·암호를 열거나 틀렸을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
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
  /* 모달 안에서 Tab으로 이동할 수 있는 보이는 칸들 (초점 잠금·순환에 쓴다) */
  function modalFocusables(m) {
    return [...m.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
    );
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
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 보던 버튼(설정·힌트·장치 열기 등)을 기억한다 — 닫을 때 그 자리로 초점을 돌려준다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      modalReturnFocus = ae && ae !== document.body && !m.contains(ae) && ae.getClientRects().length > 0 ? ae : null;
    }
    /* 같은 DOM을 다시 쓰는 모달 — 이전에 열었을 때 내려 둔 스크롤이 남지 않게 맨 위부터 보여 준다 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    m.classList.add("open");
    Sound.sfx.open();
    /* 시트마다 첫 초점을 따로 정할 수 있다(힌트 시트는 '힌트 열기').
       장치(퍼즐) 시트는 보기·선택지에 초점을 두지 않는다 — 열자마자 Enter 한 번에 답이 골라지면 안 된다.
       입력 칸이 있으면 그 칸, 없으면 카드 자체에 초점을 둔다. */
    let focusable;
    if (focusOverride === false) focusable = null;
    else if (focusOverride && focusOverride.focus) focusable = focusOverride;
    else if (m.id === "puzzleModal") {
      focusable = m.querySelector("input:not([disabled])");
      if (!focusable) {
        focusable = card;
        if (card && !card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
      }
    } else {
      focusable = m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    }
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문을 가리지 않게. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    if (touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const visible = (b) => b && !b.hidden && b.getClientRects().length > 0;
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat([...m.querySelectorAll("button:not(.close-x):not([disabled])")])
        .find(visible);
      if (alt) focusable = alt;
      else if (card) {
        if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
        focusable = card;
      }
    }
    /* 시트가 나타나는 transition 동안에는 focus()가 조용히 실패할 수 있어
       실제로 보이게 될 때까지 몇 번 다시 시도한다 */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) return;
      /* 이미 모달 안 다른 칸에 있으면 그대로 둔다 */
      if (m.contains(document.activeElement)) return;
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (!m.contains(document.activeElement) && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    /* 탭을 떠났다 돌아왔을 때 초점이 모달 밖으로 풀리면 다시 들이도록 이 함수를 모달에 남겨 둔다 */
    if (focusable) { m._tryFocus = tryFocus; setTimeout(() => tryFocus(0), 90); }
    else m._tryFocus = null;
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    el._tryFocus = null;
    if (el.id === "puzzleModal") {
      /* 퍼즐을 닫았으면 예약된 연속 오답 잠금·단계 타이머도 취소한다 —
         닫은 사이에 잠금이 뒤늦게 뜨거나 닫힌 판이 저절로 끝나지 않게 */
      clearTimeout(pendingLockTimer); pendingLockTimer = null;
      stopLock();
      clearPzTimers();
    }
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    Sound.sfx.close();
    /* 열기 전에 보던 자리로 초점을 돌려준다 — 키보드로 조작하던 사람이 길을 잃지 않게 */
    const back = modalReturnFocus;
    modalReturnFocus = null;
    if (back && back.isConnected && back.getClientRects().length > 0 && !anyModalOpen()) {
      try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
    }
    if (el.id === "explainModal") afterExplanationClosed();
  }
  /* 연속 오답 잠금 덮개·카운트다운·꺼 둔 입력을 함께 되돌린다 */
  function stopLock() {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    const old = document.querySelector(".pz-lock");
    if (old) old.remove();
    const pb = $("puzzleBody");
    if (pb) pb.classList.remove("locked");
    lockFrozen.forEach((el) => { try { el.disabled = false; } catch (e) {} });
    lockFrozen = [];
  }
  function anyModalOpen() { return !!document.querySelector(".modal.open"); }
  function stageData(n = state.stage) { return GAME.stages[n]; }
  function prog(n = state.stage) {
    if (!state.progress[n]) state.progress[n] = blankProgress();
    return state.progress[n];
  }
  function lockRooms(n = state.stage) {
    return stageData(n).rooms.filter((r) => !!r.puzzle);   /* 입구 방(ROOM 0)은 자물쇠가 없다 */
  }
  function solvedCount(n = state.stage) {
    const sd = stageData(n);
    return sd.rooms.filter((r) => r.puzzle && prog(n).solved[r.id]).length;
  }
  function stageComplete(n = state.stage) {
    return solvedCount(n) === lockRooms(n).length;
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
    /* 전환 중에는 다음 방 화살표·포커스된 버튼·핫스팟을 눌러도 먹히지 않게 잠근다.
       (전환을 끊고 방을 되돌리거나 건너뛰고, 바뀌기 전 방의 물건을 열던 것) */
    tr.busy = true;
    o.classList.remove("running", "on", "true");
    if (target && target.trueStage) o.classList.add("true");
    o.classList.add("on");
    $("trKicker").textContent = target.kicker || "";
    $("trTitle").textContent = target.name || "";
    $("trSub").textContent = target.topic || "";
    $("trSteps").textContent = label || "";
    buildTransitionPapers();
    if (Sound.duck) Sound.duck(1700, 0.6);
    Sound.sfx.paper();
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    tr.timers.push(setTimeout(() => Sound.sfx.doorCreak(), 780));
    tr.timers.push(setTimeout(() => { if (onSwap) onSwap(); }, 560));
    void o.offsetWidth;
    o.classList.add("running");
    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on", "true");
      tr.busy = false;
      /* 전환 시트가 화면 밖까지 뻗어 생긴 가로 스크롤을 되돌린다 —
         그대로 두면 HUD가 화면 밖으로 밀린 채 남는다. */
      try { window.scrollTo(0, 0); } catch (e) {}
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
    if (!target) {
      btn.hidden = true; note.hidden = true;
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    const locks = sd.rooms.filter((r) => !!r.puzzle).length;   /* 입구 방은 자물쇠 수에서 뺀다 */
    note.textContent = `${state.name || "다온"} · ${target.stage === 1 ? "겉봉인" : "속봉인"} ${solvedCount(target.stage)}/${locks}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function resetStageProgress(n) {
    state.progress[n] = blankProgress();
  }
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);   /* 끝낸 2단계를 타이틀에서 다시 읽는지 */
      resetStageProgress(n);
      state.elapsed = 0;
      /* 새 여정 — 지난 판에서 밟은 함정과 등급 집계를 이번 여정에 이어 쓰지 않는다.
         끝낸 2단계를 다시 읽을 때도 비운다. 1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) { state.traps = []; state.stats = { steps: 0, first: 0 }; }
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
    if (!room.puzzle) { fab.hidden = true; return; }   /* 입구 방 — 열 장치가 없다 */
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
    /* 전환 없이 방을 바로 그릴 때는 돌고 있던 전환 타이머가 뒤늦게 이 방을 덮지 않게 거둔다 */
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    tr.busy = false;
    const _trO = $("trOverlay");
    if (_trO) _trO.classList.remove("running", "on", "true");
    setBg(room.bg);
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

    /* 라벨은 버튼을 다 놓은 뒤에 정한다. 라벨이 다른 물건의 버튼을 덮으면,
       라벨을 누를 때 그 아래 물건이 열려 엉뚱한 단서가 나온다. */
    placed.forEach((it) => {
      const { btn, x: nx, y: ny, w, h, tagW, tagH } = it;
      if (!tagW || !tagH) {
        btn.classList.remove("tag-up", "tag-right", "tag-left");
        btn.style.removeProperty("--tag-dx"); btn.style.removeProperty("--tag-dy");
        return;
      }
      const others = [];
      placed.forEach((o) => {
        if (o === it) return;
        others.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h });
      });
      /* 라벨은 보이는 순간 아래로 2px 내려가 그려지므로(transform translateY(2px))
         장애물 경계에 정확히 닿는 자리는 실제 화면에서 2px 파고든다 — 네 자리를 견줄 때
         4px 여유를 두고 재고, 여유까지 겹치면 그 자리를 피한다 */
      const PAD = 4;
      const padR = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + PAD * 2, h: r.h + PAD * 2 });
      const tagObsAll = tagObs.map(padR).concat(others.map(padR));
      const marks = ["tag-up", "tag-right", "tag-left"];
      /* 라벨 좌표는 hotspots 상자 기준이지만 화면 밖 판단은 브라우저 창 기준이어야 한다 —
         장면 상자가 창보다 큰·치우친 화면에서 가장자리 라벨이 잘리지 않게 상쇄값을 더한다 */
      const vx0 = -base.left + 2, vx1 = -base.left + (window.innerWidth || W) - 2;
      const vy0 = -base.top + 2, vy1 = -base.top + (window.innerHeight || H) - 2;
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
      /* 화면 가장자리 라벨이 화면 밖으로 나가 잘리지 않게 위·아래 라벨은 좌우로,
         좌·우 라벨은 위아래로 화면 안에 밀어 두고 견준다(--tag-dx/--tag-dy). */
      const raw = [
        { cls: "", base: { x: nx - tagW / 2, y: ny + h / 2 + 8 }, axis: "x" },
        /* 위쪽 라벨은 버튼 가장자리 안쪽 기준(bottom: calc(100% + 8px))이라 보이는 자리가 1px 더 위다 */
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 9 - tagH }, axis: "x" },
        /* 좌우 라벨은 버튼 가장자리(1px) 바깥이라 실제 보이는 자리가 계산값보다 1px 바깥이다 —
           그 1px을 반영하지 않으면 버튼·화살표와 1px 걸친 자리를 0으로 잘못 재어 고르는 일이 생긴다 */
        { cls: "tag-right", base: { x: nx + w / 2 + 9, y: ny - tagH / 2 }, axis: "y" },
        { cls: "tag-left", base: { x: nx - w / 2 - 9 - tagW, y: ny - tagH / 2 }, axis: "y" }
      ];
      const cands = raw.map((c) => {
        const r = { x: c.base.x, y: c.base.y, w: tagW, h: tagH };
        if (c.axis === "x") r.x = clampX(r.x); else r.y = clampY(r.y);
        return { cls: c.cls, axis: c.axis, base: c.base, r, a: inView(r) ? area(r) : Infinity };
      });
      let pick = null;
      const consider = (c, dx, dy) => {
        const r = { x: c.r.x + dx, y: c.r.y + dy, w: tagW, h: tagH };
        if (!inView(r)) return;
        /* 라벨이 보이는 동안(입장 직후 reveal·hover)에는 CSS가 1~2px 밀어 주므로 그만큼 1px 여유를 두고 잰다 —
           맞대어 놓은 두 라벨이 reveal 때 1px 겹치던 것 방지 */
        const a = area({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 });
        const d = Math.abs(dx) + Math.abs(dy);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { cls: c.cls, axis: c.axis, base: c.base, r, a, d };
      };
      /* 네 자리 그대로가 가장 먼저 — 겹침 0 인 자리가 있으면 그 자리를 쓴다 */
      cands.forEach((c) => consider(c, 0, 0));
      /* 네 자리 모두 다른 UI(‘다시 보기’·장치 버튼·화살표·다른 라벨 등)에 걸리면
         네 자리 각각을 가로·세로·대각으로 조금씩 밀어(±60px) 겹침 0 인 자리를 찾는다 —
         한 자리만 밀던 이전 방식은 다른 자리가 더 나은 자리를 놓쳤고, 좁은 가로 화면에서
         라벨끼리·다른 버튼과 겹쳐 남았다. */
      if (pick.a > 0) {
        const shifts = [3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18, 21, -21, 24, -24, 27, -27, 30, -30, 33, -33, 36, -36, 39, -39, 42, -42, 45, -45, 48, -48, 51, -51, 54, -54, 57, -57, 60, -60];
        cands.forEach((c) => shifts.forEach((s) => { consider(c, s, 0); consider(c, 0, s); }));
        if (pick.a > 0) {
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
      if (pick) tagObs.push(pick.r);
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

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표·힌트/설정 버튼·대화 다시 보기를 받지 않는다 —
     대사가 겹쳐 교체되거나 해설로 이어지는 onDone이 사라지지 않게. 탭은 대사창·빈 장면이 대사 넘기기를 맡는다.
     포인터는 CSS(.stage.dlg-locked)가 막고, 키보드·보조기기·프로그램 클릭 경로는 이 가드가 막는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (tr.busy) return;   /* 전환 중에는 바뀌기 전 방의 물건을 열지 않는다 (키보드 활성화 포함) */
    /* 대사 중 입력 잠금 — 탭은 대사창에서 넘긴다 */
    if (dialogueOpen()) return;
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
    say(roomSolved(room) && h.linesAfter ? h.linesAfter : h.lines);
  }

  function updateHud(room) {
    document.body.classList.toggle("stage2", state.stage === 2);
    $("stageChip").textContent = DIFF_LABEL[state.stage];
    $("roomKicker").textContent = `ROOM ${room.no} / ${pad(stageData().rooms.length)}`;
    $("roomTitle").textContent = room.name;
    $("roomTopic").textContent = room.topic;
    $("clockChip").textContent = room.clock;
    const total = lockRooms().length;
    const n = solvedCount();
    $("progressLabel").textContent = `진행 ${n} / ${total}`;
    $("progressFill").style.width = (n / total * 100) + "%";

    const fragTotal = total;
    const fragNow = n;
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
    const canGo = !!(nextRoom && (roomSolved(room) || !room.puzzle));
    next.hidden = !nextRoom;
    /* 잠긴 다음 방은 disabled로 막지 않고 눌리게 두어 이유를 토스트로 알려 준다
       (누를 수 없는 화살표는 왜 안 열리는지 말해 주지 못한다) */
    next.disabled = false;
    next.classList.toggle("locked", !canGo);
    next.setAttribute("aria-disabled", canGo ? "false" : "true");
    next.classList.toggle("ready", canGo);
    const tip = $("navTip");
    if (canGo && !prog().tipShownOnce) {
      prog().tipShownOnce = true;
      tip.classList.add("on");
      setTimeout(() => tip.classList.remove("on"), 4600);
    } else tip.classList.remove("on");
  }

  function goRoom(delta) {
    if (tr.busy) return;   /* 전환 중에는 방을 넘기지 않는다 — 전환이 끊기고 방을 되돌리던 것 */
    /* 대사가 떠 있는 동안에는 방을 넘기지도, 대사를 넘기지도 않는다 */
    if (dialogueOpen()) return;
    const idx = prog().room;
    const target = idx + delta;
    if (target < 0 || target >= stageData().rooms.length) return;
    if (delta > 0 && currentRoom().puzzle && !roomSolved(currentRoom())) {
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
    if (ch) {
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
    if (!ch || !ch.bust) return;   /* 나레이션 동안에는 마지막 인물을 그대로 둔다 */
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
    if (stg) stg.classList.add("dlg-locked"); /* 대사 중 — 핫스팟·버튼·화살표에 포인터가 닿지 않게 */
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
    /* 머리말(.modal-head)이 카드 위에 sticky로 고정돼 있으면 그 높이만큼은 가리지 않게 더 내린다 */
    const head = card.querySelector(".modal-head");
    const headH = head ? Math.round(head.getBoundingClientRect().height) : 0;
    /* 아직 보이지 않는 첫 입력 칸을 기준으로 스크롤한다 */
    const inp = inps.find((i) => {
      const r = i.getBoundingClientRect();
      return r.bottom > cr.bottom - 12 || r.top < cr.top + headH + 8;
    });
    if (!inp) return;
    const ir = inp.getBoundingClientRect();
    card.scrollTo({ top: card.scrollTop + (ir.top - cr.top) - Math.max(24, headH + 12), behavior: "smooth" });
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
  /* 오답 한 번 = 기록 한 번. 같은 방에서 세 번 연속 틀리면 3초 잠근다.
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
      clearTimeout(pendingLockTimer);
      pendingLockTimer = setTimeout(() => {
        pendingLockTimer = null;
        if (!$("puzzleModal").classList.contains("open")) return;   /* 그사이 퍼즐을 닫았으면 잠그지 않는다 */
        lockBriefly($("puzzleBody"));
      }, 260);
    }
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return;   /* 전환 중에는 장치를 열지 않는다 */
    /* 방 입장·단서·풀이 대사가 떠 있으면 장치를 열지 않는다 */
    if (dialogueOpen()) return;
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    /* 앞선 퍼즐에서 남은 예약 잠금·단계 타이머를 거둔다 — 새 퍼즐을 막거나 대신 풀지 않게 */
    clearTimeout(pendingLockTimer); pendingLockTimer = null;
    stopLock();
    clearPzTimers();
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
    clearTimeout(pendingLockTimer); pendingLockTimer = null;
    stopLock();
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
    if (Sound.duck) Sound.duck(1100, 0.55);
    Sound.sfx.unlock();
    Sound.sfx.lockClick();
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
      el.innerHTML = "<b>숫자만</b> 적으세요 (가지·명 같은 단위는 빼고) · 분수는 <b>1/6</b>처럼 빗금으로, 소수(0.5)·퍼센트(37.5%)도 같은 값이면 됩니다 · 띄어쓰기·전각 숫자도 그대로 읽습니다";
    } else {
      el.innerHTML = "<b>숫자만</b> 적으세요 (가지·명 같은 단위는 빼고) · 띄어쓰기·전각 숫자도 그대로 읽습니다";
    }
    return el;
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
      /* 분수 칸은 빗금을 칠 수 있는 자판이 필요하다 (숫자 자판에는 / 가 없다) */
      input.inputMode = f.fraction ? "text" : (f.decimal || decimalAllowed ? "decimal" : "numeric");
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = f.fraction ? Math.max(7, f.width || 6) : (f.width || 6);
      input.placeholder = f.example || "?".repeat(Math.min(4, f.width || 3));
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        const half = toHalfWidth(input.value);
        input.value = f.fraction
          ? half.replace(/[^0-9/.\-%×x*]/g, "")
          : half.replace(f.decimal ? /[^0-9.\-×x*]/g : /[^0-9×x*]/g, "");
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
  function numEq(a, b) {
    const x = toNum(a), y = toNum(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-9;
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
  /* ───────────────── 이차방정식 두 해 — 동치 표기 파서 ─────────────────
     "1, 4" · "1과 4" · "4 1" · "±√5" · "√5" · "1±√3" · "(-3±√5)/2" ·
     "(-3+√5)/2, (-3-√5)/2" · "2루트3" · "3±2√2" 를 모두 읽는다.
     값은 (p + k√r)/c 의 정수 네 쌍으로 정규화해 집합으로 견준다. */
  function gcd3(a, b, c) {
    const g = (x, y) => { while (y) { const t = x % y; x = y; y = t; } return x; };
    return g(g(a || 0, b || 0), c || 1) || 1;
  }
  function canonRoot(v) {
    let { p, k, r, c } = v;
    if (![p, k, r, c].every((n) => Number.isFinite(n))) return null;
    if (c === 0) return null;
    if (c < 0) { p = -p; k = -k; c = -c; }
    p = Math.round(p); k = Math.round(k); r = Math.round(r); c = Math.round(c);
    if (r < 0) return null;
    if (r === 0) { k = 0; r = 1; }
    if (r > 1) {
      let s = 1;
      for (let i = 2; i * i <= r; i++) {
        while (r % (i * i) === 0) { r = r / (i * i); s *= i; }
      }
      k *= s;
    }
    if (r === 1) { p += k; k = 0; }
    const g = gcd3(Math.abs(p), Math.abs(k), c);
    if (g > 1) { p /= g; k /= g; c /= g; }
    return { p, k, r, c };
  }
  function rootKey(v) { const c = canonRoot(v); return c ? `${c.p}:${c.k}:${c.r}:${c.c}` : "?"; }
  function rootText(v) {
    const c = canonRoot(v);
    if (!c) return "?";
    if (!c.k) return c.c === 1 ? String(c.p) : `${c.p}/${c.c}`;
    const surd = `${c.k === 1 ? "" : c.k === -1 ? "-" : c.k}√${c.r}`;
    const top = c.p === 0 ? surd : `${c.p}${c.k > 0 ? "+" : "−"}${Math.abs(c.k) === 1 ? "" : Math.abs(c.k)}√${c.r}`;
    return c.c === 1 ? top : `(${top})/${c.c}`;
  }
  function parseSurdPart(s) {
    const m = String(s).match(/^([+-]?)(\d*)√(\d+)$/);
    if (!m) return null;
    const sign = m[1] === "-" ? -1 : 1;
    const k = (m[2] === "" ? 1 : Number(m[2])) * sign;
    const r = Number(m[3]);
    if (!isFinite(r)) return null;
    return { k, r };
  }
  /* 한 개의 값(또는 ± 두 값)을 읽는다. 실패하면 null */
  function parseSingleRoot(raw) {
    let s = toHalfWidth(raw == null ? "" : raw).replace(/\s+/g, "").trim();
    if (!s) return null;
    s = s.replace(/[()]/g, "");
    let c = 1;
    const dm = s.match(/^(.*)\/(\d+)$/);
    if (dm) { s = dm[1].replace(/[()]/g, ""); c = Number(dm[2]); }
    if (!s || !c) return null;
    const pm = s.indexOf("±");
    if (pm >= 0) {
      const left = s.slice(0, pm).replace(/[+-]$/, "");
      const right = s.slice(pm + 1);
      const p = left === "" || left === "+" ? 0 : Number(left);
      const sp = parseSurdPart(right);
      if (!isFinite(p) || !sp) return null;
      const a = canonRoot({ p, k: sp.k, r: sp.r, c });
      const b = canonRoot({ p, k: -sp.k, r: sp.r, c });
      return a && b ? [a, b] : null;
    }
    if (s.indexOf("√") >= 0) {
      let m = s.match(/^([+-]?\d+)([+-])(\d*)√(\d+)$/);
      if (m) {
        const p = Number(m[1]);
        const sign = m[2] === "-" ? -1 : 1;
        const k = (m[3] === "" ? 1 : Number(m[3])) * sign;
        const v = canonRoot({ p, k, r: Number(m[4]), c });
        return v ? [v] : null;
      }
      m = s.match(/^([+-]?)(\d*)√(\d+)$/);
      if (m) {
        const sign = m[1] === "-" ? -1 : 1;
        const k = (m[2] === "" ? 1 : Number(m[2])) * sign;
        const v = canonRoot({ p: 0, k, r: Number(m[3]), c });
        return v ? [v] : null;
      }
      return null;
    }
    if (/^[+-]?\d+$/.test(s)) {
      const v = canonRoot({ p: Number(s), k: 0, r: 1, c });
      return v ? [v] : null;
    }
    return null;
  }
  function parseRootSet(raw) {
    let t = toHalfWidth(raw == null ? "" : raw);
    t = t.replace(/루트/g, "√").replace(/sqrt|root/gi, "√");
    t = t.replace(/[，、]/g, ",").replace(/\s*과\s*/g, ",").replace(/\s*와\s*/g, ",");
    t = t.replace(/중근/g, "");
    let parts = t.split(",").map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return null;
    if (parts.length === 1 && /\s/.test(parts[0])) {
      const sub = parts[0].split(/\s+/).filter(Boolean);
      if (sub.length > 1 && sub.every((x) => /^[+-]?\d+$/.test(x))) parts = sub;
    }
    const vals = [];
    for (const part of parts) {
      const one = parseSingleRoot(part);
      if (!one) return null;
      vals.push(...one);
    }
    return vals.length ? vals : null;
  }
  function rootSetKey(vals) { return (vals || []).map(rootKey).sort().join("|"); }
  function parseAnswerSet(list) {
    const out = [];
    (list || []).forEach((s) => { const v = parseSingleRoot(s); if (v) out.push(...v); });
    return out;
  }
  /* 함정 값은 "−1, −2"처럼 한 문자열에 두 근을 적을 수 있다 — 집합으로 읽는다 */
  function parseExprSet(v) {
    if (Array.isArray(v)) return parseAnswerSet(v);
    return parseRootSet(String(v)) || [];
  }
  /* 근의 개수 — "1", "1개", "한 개", "없음", "0개" */
  function parseCountValue(raw) {
    let s = toHalfWidth(raw == null ? "" : raw).replace(/\s+/g, "");
    s = s.replace(/개|가지|근|입니다|이에요|예요|요/g, "");
    const ko = { "없음": 0, "없다": 0, "없어": 0, "영": 0, "한": 1, "하나": 1, "두": 2, "둘": 2, "세": 3, "셋": 3 };
    if (Object.prototype.hasOwnProperty.call(ko, s)) return ko[s];
    if (/^\d+$/.test(s)) return Number(s);
    return null;
  }
  const ROOT_GUIDE = "해가 두 개면 <b>1, 4</b>처럼 쉼표로 · 제곱근은 <b>±√5</b>, <b>1±√3</b> · 분수·근호는 <b>(-3±√5)/2</b> 또는 <b>(-3+√5)/2, (-3-√5)/2</b> · 두 근의 순서는 상관없어요";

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
        setFeedback(body, "harin", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        return;
      }
      const allRight = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "harin", text: "…잠깐. 다시 세 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        return;
      }
      btn.disabled = true;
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
        setFeedback(body, "taeo", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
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
        const w = pz.wrong || { who: "harin", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "harin", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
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
        setFeedback(body, "harin", "세 문 모두 답을 넣어야 해. 하나씩.");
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
        const w = pz.wrong || { who: "harin", text: "…잠깐. 문마다 묻는 게 달라." };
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
        setFeedback(body, "harin", "1번부터 6번까지야. 시간대 순서대로야.");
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
          if (!fb) fb = { who: "harin", text: "190 ÷ 1,000이 0.09가 되려면, 도수는 90이어야 해." };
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
          setFeedback(body, "taeo", "세 칸을 다 채워. 04:00, 05:00, 그리고 그 비율.");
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
          const w = pz.wrong || { who: "taeo", text: "다시 세." };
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
            setFeedback(body, "taeo", "찾았어. 7번. 04:00:01. …상자 라벨은 상자의 것이지, 기록 띠의 것이 아니야.");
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
        if (!t) { setFeedback(body, "taeo", "1번부터 10번까지야."); return; }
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
        setFeedback(body, "harin", "0과 0에 가까운 수는 달라. 1은 0이 아니야.");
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
        setFeedback(body, "harin", "평균부터. 2, 4, 6, 8을 전부 더해.");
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
        { text: "이름을 남기지 않는다", who: "soyul", feedback: "이름 없는 각인은 다시 잊힌다. 새긴 이를 남겨라." },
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
     연속 3회 오답이면 3초 동안 장치를 잠가 무작위 대입을 막는다. */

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
    /* 정답을 낸 뒤에는 예약된 연속 오답 잠금을 취소한다 — 풀이를 마친 순간 잠금 덮개가 뜨지 않게 */
    clearTimeout(pendingLockTimer); pendingLockTimer = null;
  }
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (!$("puzzleModal").classList.contains("open")) return;   /* 닫힌 시트에는 잠금판을 남기지 않는다 */
    if (document.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = `<div class="pz-lock-box"><b>빨간 동그라미 셋</b>
      <span>같은 자리에서 세 번 틀렸어. <em>3</em>초 뒤에 다시 풀린다.</span></div>`;
    bodyEl.appendChild(wrap);
    bodyEl.classList.add("locked");
    /* 손가락(pointer-events)뿐 아니라 키보드 Enter로도 지나가지 못하게 조작을 잠근다 */
    lockFrozen = [];
    bodyEl.querySelectorAll("button, input, textarea").forEach((el) => {
      if (el.disabled) return;
      el.disabled = true;
      lockFrozen.push(el);
    });
    const em = wrap.querySelector("em");
    let left = 3;
    lockTimer = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) stopLock();
    }, 1000);
  }

  function renderGadget(body, pz, room, done) {
    const steps = pz.steps || [];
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

    let idx = 0;
    /* 등급 계산용 — 검산 단계마다 첫 시도에 맞혔는지 한 번만 센다 (설정집 9.6) */
    let stepCounted = false;
    let stepHadWrong = false;
    function countStep(firstTryOk) {
      if (stepCounted) return;
      stepCounted = true;
      state.stats = state.stats || { steps: 0, first: 0 };
      state.stats.steps += 1;
      if (firstTryOk) state.stats.first += 1;
      save();
    }
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) { d.classList.remove("now"); d.classList.add(ok ? "ok" : "now"); }
    }
    function fail(w) {
      /* 선택지의 오답 문구는 feedback, 함정 표의 문구는 text 에 있다 */
      const msgText = w && (w.feedback || w.text);
      const msg = msgText ? { who: (w.who || "harin"), text: msgText }
        : (pz.wrong || { who: "harin", text: "…잠깐. 다시 세 볼게요." });
      recordTrap(room, msg.who, msg.text);
      Sound.sfx.wrong();
      shakeCard();
      setFeedback(body, msg.who, msg.text);
      stepHadWrong = true;
      countStep(false);
      markWrong(room);
    }
    /* 오답 뒤에는 그 칸으로 커서를 돌려준다 — 손으로 다시 찾지 않게 (완성도 기준표 3축) */
    function focusWrong(el) {
      if (!el) return;
      /* 손가락으로 풀던 사람에게 가상 키보드를 저절로 띄우지 않는다 — 키보드로 친 뒤에는 그대로 복귀 */
      if (touchPrimary() && !kbMode && isTextEntry(el)) return;
      setTimeout(() => {
        try { el.focus({ preventScroll: true }); if (el.select) el.select(); } catch (e) {}
      }, 40);
    }
    function next(ms) {
      countStep(!stepHadWrong);
      markStep(idx, true);
      resetStreak(room);
      idx += 1;
      pzLater(renderStep, ms || 420);
    }
    function renderStep() {
      const step = steps[idx];
      stepCounted = false;
      stepHadWrong = false;
      const stale = body.querySelector(".fb");
      if (stale) stale.remove();
      stepWrap.innerHTML = "";
      if (!step) { done(); return; }
      if (steps.length > 1) {
        counter.textContent = `검산 ${idx + 1} / ${steps.length}`;
        bar.querySelectorAll(".step-dot").forEach((d, i) => {
          d.classList.toggle("now", i === idx);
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
        roots: stepRoots,
        count: stepCount,
        bookshelf: stepBookshelf,
        well: stepWell,
        trig: stepTrig,
        angle: stepAngle,
        length: stepLength,
        shadow: stepShadow,
        plumb: stepPlumb,
        stat: stepStat,
        fold: stepFold,
        stitch: stepStitch,
        scatter: stepScatter,
      }[step.type];
      if (!fn) { stepWrap.innerHTML = "<p>이 검산은 아직 준비되지 않았습니다.</p>"; return; }
      fn(step);
      /* 다음 단계로 넘어가면 초점을 새 단계의 첫 조작 자리로 이어 준다 — 키보드에서 Enter로
         단계를 맞히면 앞 단계 칸이 사라져 초점이 body로 튀고 Tab이 닫기 ×로 가던 것 방지.
         kbMode(마지막 조작이 키보드)일 때만 — 손가락·마우스 조작 때는 자동 초점을 잡지 않는다 */
      if (idx > 0 && kbMode) focusStepStart(step);
    }

    /* 새 단계에서 키보드 초점을 받을 자리 — 단계 종류마다 첫 조작 칸 하나 */
    function focusStepStart(step) {
      const sel = {
        choice: ".opt-list .opt:not([disabled])",
        scatter: ".scatter-gadget .overlay-btn, .scatter-gadget .opt-list .opt:not([disabled])",
        dial: ".dg-key",
        fold: ".fold-ctrl .fold-btn:not([disabled])",
        stitch: ".stitch-tray .stitch-card:not([disabled])",
        scale: ".scale-ctrl input[data-scale-range], .scale-ctrl .scl-step",
        stat: "input[data-key]",
      }[step.type] || "";
      const el = (sel && stepWrap.querySelector(sel)) || stepWrap.querySelector("input:not([disabled]), button:not([disabled])");
      if (!el || el.disabled) return;
      setTimeout(() => { try { el.focus({ preventScroll: true }); } catch (e) {} }, 40);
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
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            Sound.sfx.pickup();
            onOk();
          } else {
            b.classList.add("bad");
            pzLater(() => { b.classList.remove("bad"); }, 1200);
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
          setFeedback(body, "harin", "빈칸이 있어요. 모든 칸을 채워야 검산할 수 있어요.");
          Sound.sfx.wrong();
          return;
        }
        const trap = findTrap(step.fields, vals);
        if (trap) { fail(trap); return; }
        if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) { fail(step.wrong); return; }
        btn.disabled = true;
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
        if (!raw) { setFeedback(body, "harin", "x와 부등호를 함께 적어라. 예: x>1."); Sound.sfx.wrong(); return; }
        const got = parseIneq(raw);
        if (!got) {
          setFeedback(body, "harin", "그 형태는 읽을 수 없다. 'x'와 부등호, 수를 함께 적어라. 예: x>1.");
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
          fail({ who: "harin", text: wantFilled
            ? "경계를 포함해야 한다. '크거나 같다', '작거나 같다'면 채운 점이다."
            : "경계를 포함하지 않는다. '크다', '작다'면 빈 점이다." });
          return;
        }
        if (numEq(st.v, want.v) && st.dir !== wantDir) {
          fail({ who: "harin", text: "방향이 반대다. 3보다 큰 수가 해인가, 작은 수가 해인가." });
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
          setFeedback(body, "harin", "아직 아무것도 칠하지 않았다.");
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
        if (picked.has(0)) { fail({ who: "noeul", text: "0은 자연수가 아니에요. 자연수는 1부터예요." }); return; }
        const top = targets[targets.length - 1];
        if (!picked.has(top)) { fail({ who: "harin", text: `경계 ${top}을 포함해야 한다. ${top}을 넣으면 참이다.` }); return; }
        const over = [...picked].find((v) => v > top);
        if (over != null) { fail({ who: "harin", text: `${over}는 해가 아니다. 식에 넣어 보면 넘는다.` }); return; }
        const miss = targets.find((v) => !picked.has(v));
        if (miss != null) { fail({ who: "harin", text: `${miss}가 빠졌다. ${miss}도 해다.` }); return; }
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
        if (total() > limit) { fail(step.over || { who: "noeul", text: "넘었습니다. 다시 계산해요." }); return; }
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
        if (st.a !== 1) { fail({ who: "harin", text: "x의 계수가 아직 1이 아니다. 나누거나 뒤집어서 1로 만들어라." }); return; }
        if (st.op === want.op && !numEq(st.b, want.b)) { fail({ who: "harin", text: "부호가 틀렸다. 양변의 부호를 함께 바꿔라." }); return; }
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
          pzLater(() => next(600), 1500);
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
      setFeedback(body, (w.who || "harin"), msgText);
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
          pzLater(() => next(700), 700);
          return;
        }
        const dn = tri.map((p, i) => labels[i] + "까지 " + (d2(pt, p) * 0.1).toFixed(1)).join(" · ");
        const x = svgNode("g", { class: "pg-miss" });
        x.appendChild(svgNode("circle", { cx: pt[0], cy: pt[1], r: 2.2, class: "pg-missdot" }));
        svg.appendChild(x);
        pzLater(() => x.remove(), 1300);
        const w = step.stakeMiss || { who: "harin", text: "세 선이 만나는 자리가 아니다." };
        fail({ who: w.who, text: (w.text || w.feedback || "") + " " + dn + "." });
      }
      svg.addEventListener("click", (e) => {
        if (!stakeMode || finished) return;
        if (e.target.closest && e.target.closest(".pg-v")) return;
        stakeAt(svgPt(svg, e));
      });
      if (!step.stake) {
        /* 못 없이 접기만 하는 단계 */
        const t = pzEvery(() => {
          if (folded.size >= need && !finished) { finished = true; clearInterval(t); pzLater(() => next(600), 500); }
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
              pzLater(() => next(800), 800);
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
          pzLater(() => next(700), 700);
          return;
        }
        const ds = SIDES.map(([a, b]) => (lineDist(pos, tri[a], tri[b]) * 0.1).toFixed(1));
        const w = step.miss || step.wrong || { who: "harin", text: "세 변까지의 거리가 같지 않다." };
        fail({ who: w.who, text: (w.text || w.feedback || "") + " 지금 " + ds.join(" · ") + "이다." });
      });
    }

    /* ── 다이얼 (마지막 자물쇠) ── */
    function stepDial(step) {
      const max = step.digits || 2;
      let val = "";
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
          Sound.sfx.tick();
          paint();
        });
        pad.appendChild(b);
      });
      const del = document.createElement("button");
      del.type = "button"; del.className = "dg-key wide"; del.textContent = "지우기";
      del.addEventListener("click", () => { val = val.slice(0, -1); Sound.sfx.click(); paint(); });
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
          setFeedback(body, "harin", "아직 자리가 비었어요. " + max + "자리를 다 채워야 다이얼이 돌아가요.");
          Sound.sfx.wrong(); return;
        }
        const n = Number(val);
        if (numEq(n, step.answer)) {
          btn.disabled = true;
          face.classList.add("open");
          Sound.sfx.pickup();
          next(560);
          return;
        }
        const hit = (step.traps || []).find((t) => numEq(n, t.v));
        fail(hit || step.wrong);
        val = "";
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
            if (done) return;
            const s = r + c;
            if (b.classList.contains("open")) return;
            b.classList.add("open");
            b.querySelector(".dc-mark").textContent = String(s);
            opened += 1;
            Sound.sfx.pen();
            if (wants(s)) {
              b.classList.add("hit");
              hits += 1;
              read.textContent = `합 ${s} — 찾았다. ${hits} / ${target}`;
              Sound.sfx.tick();
              if (hits === target) {
                done = true;
                wrap.classList.add("full");
                read.textContent = `합 ${sums.join(" 또는 ")}인 칸 ${target}개를 모두 찾았다.`;
                if (step.found) setFeedback(body, step.found.who, step.found.text);
                Sound.sfx.chime();
                pzLater(() => next(760), 900);
              }
            } else {
              b.classList.add("miss");
              read.textContent = sums.length > 1
                ? `합 ${s} — ${sums.join("도 ")}도 아니다. (${opened}칸 확인)`
                : `합 ${s} — ${sums[0]}이 아니다. (${opened}칸 확인)`;
            }
          });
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
      paint();
    }

    /* ── 주머니 시뮬레이터: 넣고, 흔들고, 뽑는다 ── */
    function stepPouch(step) {
      const bagCfg = (step.bag || []).map((b) => ({ ...b, need: Number(b.need) || 0 }));
      const total = bagCfg.reduce((s, b) => s + b.need, 0);
      const counts = {};
      bagCfg.forEach((b) => { counts[b.key] = 0; });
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
          setFeedback(body, step.hint && step.hint.who || "harin", "구슬은 여덟 개예요. 더 넣으면 세는 수가 달라져요.");
          Sound.sfx.wrong();
          return;
        }
        counts[k] = nextV;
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
            pzLater(() => next(700), 1400);
          }
        }, 70);
        tr.timers.push(tick);
      });
      paint();
    }

    /* ── 두 해 입력 — 인수분해 · 제곱근 · 근의 공식 ── */
    function stepRoots(step) {
      const wrap = document.createElement("div");
      wrap.className = "roots-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const field = document.createElement("label");
      field.className = "field wide-field";
      field.innerHTML = `<span>${esc(step.label || "두 해")}</span>`;
      const inp = document.createElement("input");
      inp.type = "text";
      inp.inputMode = "text";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.maxLength = 32;
      inp.placeholder = step.example || "예: 1, 4  ·  ±√5  ·  (-3±√5)/2";
      inp.setAttribute("aria-label", step.label || "두 해");
      field.appendChild(inp);
      wrap.appendChild(field);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || ROOT_GUIDE;
      wrap.appendChild(guide);
      const read = document.createElement("div");
      read.className = "roots-read";
      wrap.appendChild(read);
      function paint() {
        const raw = inp.value.trim();
        if (!raw) { read.textContent = ""; return; }
        const vals = parseRootSet(raw);
        if (!vals) { read.innerHTML = `<span class="dim">형식을 알아보지 못했어요 — 두 근을 쉼표로 적거나 ±로 적어 보세요.</span>`; return; }
        read.innerHTML = `<b>읽은 값</b> — ${vals.map((v) => esc(rootText(v))).join("  ·  ")}`;
      }
      inp.addEventListener("input", paint);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); const b = wrap.querySelector(".btn-primary"); if (b) b.click(); }
      });
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "검산하기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      paint();
      btn.addEventListener("click", () => {
        const raw = inp.value.trim();
        if (!raw) {
          setFeedback(body, "harin", "칸이 비어 있어. 해를 적어야 검산할 수 있어.");
          Sound.sfx.wrong(); return;
        }
        const vals = parseRootSet(raw);
        if (!vals) {
          setFeedback(body, "harin", "식을 읽지 못했어. 두 근을 쉼표로 적거나, ±를 붙여서 적어 봐.");
          Sound.sfx.wrong(); return;
        }
        const key = rootSetKey(vals);
        const hit = (step.traps || []).find((t) => rootSetKey(parseExprSet(t.v)) === key);
        if (hit) { fail(hit); return; }
        const want = rootSetKey(parseAnswerSet(step.answers));
        if (key === want) {
          btn.disabled = true;
          read.innerHTML = `<b>검산 통과</b> — ${vals.map((v) => esc(rootText(v))).join("  ·  ")}`;
          Sound.sfx.pickup();
          next(420);
          return;
        }
        fail(step.wrong || { who: "harin", text: "다시 대입해 봐. 두 근을 모두 적었는지도 봐." });
      });
    }

    /* ── 근의 개수 한 칸 ── */
    function stepCount(step) {
      const wrap = document.createElement("div");
      wrap.className = "roots-gadget count-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const field = document.createElement("label");
      field.className = "field";
      field.innerHTML = `<span>${esc(step.label || "근의 개수")}</span>`;
      const inp = document.createElement("input");
      inp.type = "text";
      inp.inputMode = "numeric";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.maxLength = 6;
      inp.placeholder = step.example || "예: 2";
      inp.setAttribute("aria-label", step.label || "근의 개수");
      field.appendChild(inp);
      wrap.appendChild(field);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || "숫자 하나로 적으세요 — <b>0</b>, <b>1</b>, <b>2</b> (또는 ‘없음’)";
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton();
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); btn.click(); } });
      btn.addEventListener("click", () => {
        if (!inp.value.trim()) {
          setFeedback(body, "harin", "개수를 적어야 검산할 수 있어.");
          Sound.sfx.wrong(); return;
        }
        const n = parseCountValue(inp.value);
        if (n == null) {
          setFeedback(body, "harin", "0, 1, 2처럼 숫자 하나로 적어 줘.");
          Sound.sfx.wrong(); return;
        }
        if (n === Number(step.answer)) { btn.disabled = true; Sound.sfx.pickup(); next(360); return; }
        const hit = (step.traps || []).find((t) => Number(t.v) === n);
        fail(hit || step.wrong);
      });
    }

    /* ═══════════ EP05 · 삼각비 입력 · 그림자 자 · 각도기와 수직추 ═══════════ */
    const TRIG_GUIDE = "분수는 위·아래 칸에 나눠 적으세요 — <b>3/5</b> · <b>√3/2</b> · <b>1/√2</b>. 소수(<b>0.6</b>)도 됩니다.";
    const LEN_GUIDE = "근호가 없으면 근호 칸을 비워 두세요 — <b>20m</b>는 20 · <b>5√3m</b>는 5와 3.";
    function normNumText(raw) {
      if (raw == null) return "";
      return String(raw).trim().toLowerCase()
        .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
        .replace(/[．。]/g, ".").replace(/／/g, "/").replace(/[−–—―]/g, "-")
        .replace(/루트|root|sqrt/g, "√").replace(/[×·]/g, "").replace(/\s+/g, "");
    }
    function parseNumTerm(raw) {
      let s = normNumText(raw);
      if (!s) return null;
      s = s.replace(/(미터|meter|metre|m)$/g, "");   /* 단위는 화면에 고정되어 있으니 입력에서도 떼어 낸다 */
      let sign = 1;
      if (s[0] === "+") s = s.slice(1);
      else if (s[0] === "-") { sign = -1; s = s.slice(1); }
      if (!s) return null;
      if (s.indexOf("√") >= 0) {
        const parts = s.split("√");
        if (parts.length !== 2) return null;
        const c = parts[0], r = parts[1];
        let coeff = 1;
        if (c === "") coeff = 1;
        else if (/^\d*\.?\d+$/.test(c)) coeff = parseFloat(c);
        else return null;
        let rad = 2;
        if (r === "") rad = 2;
        else if (/^\d*\.?\d+$/.test(r)) rad = parseFloat(r);
        else return null;
        return sign * coeff * Math.sqrt(rad);
      }
      if (/^\d*\.?\d+$/.test(s)) return sign * parseFloat(s);
      return null;
    }
    function parseNumValue(a, b) {
      const na = normNumText(a), nb = normNumText(b);
      if (!na) return null;
      if (na.indexOf("/") >= 0) {
        if (nb) return null;
        const p = na.split("/");
        if (p.length !== 2) return null;
        const v1 = parseNumTerm(p[0]), v2 = parseNumTerm(p[1]);
        if (v1 == null || !v2) return null;
        return v1 / v2;
      }
      if (!nb) return parseNumTerm(na);
      const d = parseNumTerm(nb), n = parseNumTerm(na);
      if (d == null || d === 0 || n == null) return null;
      return n / d;
    }
    function nearEnough(v, ans) { return v != null && Math.abs(v - ans) <= 1e-6 * Math.max(1, Math.abs(ans)); }

    /* 직각삼각형 그림 — 390px에서도 글자·각이 넘치지 않게 SVG로 그린다 */
    function addDiagram(host, spec) {
      if (!spec) return;
      const num = (t) => { const m = String(t == null ? "" : t).match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
      const baseV = num(spec.base) || 20;
      const angV = num(spec.angle) || 45;
      let heightV = num(spec.height);
      if (heightV == null) heightV = baseV * Math.tan(angV * Math.PI / 180);
      const W = 300, H = 158, padL = 34, padR = 48, ground = 128;
      const scale = Math.min((W - padL - padR) / Math.max(baseV, 1), 92 / Math.max(heightV, 1));
      const bw = Math.max(40, baseV * scale), hh = Math.max(26, heightV * scale);
      const x0 = padL, x1 = padL + bw, y0 = ground;
      const arc = `M ${(x0 + 26).toFixed(1)} ${y0} A 26 26 0 0 0 ${(x0 + 26 * Math.cos(angV * Math.PI / 180)).toFixed(1)} ${(y0 - 26 * Math.sin(angV * Math.PI / 180)).toFixed(1)}`;
      const d = document.createElement("div");
      d.className = "tri-wrap";
      d.innerHTML = `<svg class="tri-diagram" viewBox="0 0 ${W} ${H}" role="img" aria-label="직각삼각형">
        <path class="tri-ground" d="M ${x0 - 14} ${y0} H ${x1 + 18}"/>
        <path class="tri-shape" d="M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${(y0 - hh).toFixed(1)} Z"/>
        <path class="tri-right" d="M ${(x1 - 9).toFixed(1)} ${y0} V ${(y0 - 9).toFixed(1)} H ${x1.toFixed(1)}"/>
        <path class="tri-arc" d="${arc}"/>
        <text class="tri-lab angle" x="${(x0 + 32).toFixed(1)}" y="${y0 - 8}">${esc(spec.angle || "")}</text>
        <text class="tri-lab base" x="${(x0 + bw / 2).toFixed(1)}" y="${y0 + 18}">${esc(spec.base || "")}</text>
        <text class="tri-lab height" x="${(x1 + 6).toFixed(1)}" y="${(y0 - hh / 2 + 4).toFixed(1)}">${esc(spec.height || "")}</text>
        ${spec.hyp ? `<text class="tri-lab hyp" x="${(x0 + bw / 2 - 12).toFixed(1)}" y="${(y0 - hh / 2 - 8).toFixed(1)}">${esc(spec.hyp)}</text>` : ""}
      </svg>`;
      host.appendChild(d);
    }

    function lengthField(host, step) {
      const row = document.createElement("div");
      row.className = "len-row";
      row.innerHTML = `<label class="len-cell"><span>계수</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="10" data-len="coef" placeholder="예: 20" aria-label="계수"></label>
        <span class="len-rad"><span class="rad-sign">√</span><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4" data-len="rad" placeholder="" aria-label="근호 안"></span>
        <span class="len-unit">m</span>`;
      host.appendChild(row);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || LEN_GUIDE;
      host.appendChild(guide);
      const read = document.createElement("div");
      read.className = "len-read";
      host.appendChild(read);
      const coef = row.querySelector('[data-len="coef"]');
      const rad = row.querySelector('[data-len="rad"]');
      function value() {
        const c = normNumText(coef.value), r = normNumText(rad.value).replace(/√/g, "");
        if (!c && !r) return null;
        if (!r) return parseNumTerm(c);
        const cv = parseNumTerm(c);
        if (cv == null || !/^\d*\.?\d+$/.test(r)) return null;
        return cv * Math.sqrt(parseFloat(r));
      }
      function paint() {
        const v = value();
        if (v == null) { read.textContent = coef.value || rad.value ? "읽지 못했어요 — 숫자로 적어 주세요." : ""; return; }
        const c = normNumText(coef.value), rtxt = normNumText(rad.value).replace(/√/g, "");
        read.innerHTML = `<b>읽은 값</b> — ${esc(c || "1")}${rtxt ? "√" + esc(rtxt) : ""} m`;
      }
      coef.addEventListener("input", paint);
      rad.addEventListener("input", paint);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "검산하기");
      actions.appendChild(btn);
      host.appendChild(actions);
      function submit() {
        if (typeof step.guard === "function") {
          const g = step.guard();
          if (g) { setFeedback(body, g.who || "soyul", g.text); Sound.sfx.wrong(); return; }
        }
        if (!coef.value.trim() && !rad.value.trim()) {
          setFeedback(body, "harin", "높이를 적어야 검산할 수 있어.");
          Sound.sfx.wrong(); return;
        }
        const v = value();
        if (v == null) {
          setFeedback(body, "harin", "읽지 못했어. 계수는 숫자로, 근호 안은 근호 아래 수만 적어 줘.");
          Sound.sfx.wrong(); return;
        }
        const hit = (step.traps || []).find((t) => nearEnough(v, Number(t.v)));
        if (hit) { fail(hit); focusWrong(coef); return; }
        if (nearEnough(v, Number(step.answer))) {
          btn.disabled = true;
          Sound.sfx.pickup();
          read.innerHTML = `<b>검산 통과</b> — ${esc(step.answerText || "정답")}`;
          next(420);
          return;
        }
        fail(step.wrong); focusWrong(coef);
      }
      btn.addEventListener("click", submit);
      [coef, rad].forEach((inp) => inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }));
      return { row, coef, rad, value, submit };
    }

    /* ── 삼각비 값: 분자·분모 두 칸 (분수·근호·소수) ── */
    function stepTrig(step) {
      const wrap = document.createElement("div");
      wrap.className = "trig-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      addDiagram(wrap, step.diagram);
      const frac = document.createElement("div");
      frac.className = "trig-frac";
      frac.innerHTML = `<label class="trig-part"><span>${esc(step.label || "값")}의 분자</span><input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="10" data-num="1" placeholder="예: 3" aria-label="분자"></label>
        <div class="trig-bar" aria-hidden="true"></div>
        <label class="trig-part"><span>분모</span><input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="10" data-num="2" placeholder="예: 5" aria-label="분모"></label>`;
      wrap.appendChild(frac);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || TRIG_GUIDE;
      wrap.appendChild(guide);
      const read = document.createElement("div");
      read.className = "len-read";
      wrap.appendChild(read);
      const a = frac.querySelector('[data-num="1"]'), b = frac.querySelector('[data-num="2"]');
      function paint() {
        const v = parseNumValue(a.value, b.value);
        if (v == null) {
          read.innerHTML = (a.value || b.value) ? `<span class="dim">읽지 못했어요 — 분수·근호·소수로 적어 주세요.</span>` : "";
          return;
        }
        read.innerHTML = `<b>읽은 값</b> — ${esc(a.value.trim() || "1")}${b.value.trim() ? " / " + esc(b.value.trim()) : ""} <span class="dim">(≈ ${Number(v.toFixed(3))})</span></b>`;
      }
      a.addEventListener("input", paint);
      b.addEventListener("input", paint);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      paint();
      function submit() {
        if (!a.value.trim() && !b.value.trim()) {
          setFeedback(body, "harin", "값을 적어야 검산할 수 있어.");
          Sound.sfx.wrong(); return;
        }
        const v = parseNumValue(a.value, b.value);
        if (v == null) {
          setFeedback(body, "harin", "읽지 못했어. 분자는 위 칸, 분모는 아래 칸에 숫자나 √로 적어 줘.");
          Sound.sfx.wrong(); return;
        }
        const hit = (step.traps || []).find((t) => nearEnough(v, Number(t.v)));
        if (hit) { fail(hit); focusWrong(a); return; }
        if (nearEnough(v, Number(step.answer))) {
          btn.disabled = true;
          Sound.sfx.pickup();
          read.innerHTML = `<b>검산 통과</b> — ${esc(step.answerText || "")}`;
          next(420);
          return;
        }
        fail(step.wrong); focusWrong(a);
      }
      btn.addEventListener("click", submit);
      [a, b].forEach((inp) => inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }));
    }

    /* ── 각도 한 칸 (30, 30°, 30도) ── */
    function stepAngle(step) {
      const wrap = document.createElement("div");
      wrap.className = "angle-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      addDiagram(wrap, step.diagram);
      const row = document.createElement("div");
      row.className = "angle-row";
      row.innerHTML = `<label class="angle-cell"><span>${esc(step.label || "각")}</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8" placeholder="예: 30" aria-label="각도"><span class="deg">°</span></label>`;
      wrap.appendChild(row);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || "각도만 숫자로 적으세요 — <b>30</b> · <b>30°</b> · <b>30도</b> 모두 됩니다. 예각은 0°보다 크고 90°보다 작아요.";
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      const input = row.querySelector("input");
      function val() {
        let s = normNumText(input.value).replace(/도|°|degree/g, "");
        if (!/^\d*\.?\d+$/.test(s)) return null;
        return parseFloat(s);
      }
      function submit() {
        const v = val();
        if (v == null) {
          setFeedback(body, "harin", input.value.trim() ? "각도는 숫자로 적어 줘. 30, 30°, 30도 다 돼." : "각도를 적어야 검산할 수 있어.");
          Sound.sfx.wrong(); return;
        }
        const hit = (step.traps || []).find((t) => nearEnough(v, Number(t.v)));
        if (hit) { fail(hit); focusWrong(input); return; }
        if (nearEnough(v, Number(step.answer))) { btn.disabled = true; Sound.sfx.pickup(); next(380); return; }
        fail(step.wrong); focusWrong(input);
      }
      btn.addEventListener("click", submit);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    }

    /* ── 길이: 계수 + √(근호 안) + m ── */
    function stepLength(step) {
      const wrap = document.createElement("div");
      wrap.className = "len-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      addDiagram(wrap, step.diagram);
      stepWrap.appendChild(wrap);
      lengthField(wrap, step);
    }

    /* ── 시그니처 ① 그림자 자 — 막대의 비를 탑 그림자에 옮긴다 ── */
    function stepShadow(step) {
      const wrap = document.createElement("div");
      wrap.className = "shadow-gadget";
      const target = Number(step.shadowTarget || 20);
      const maxM = Math.max(30, Math.ceil(target + 6));
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const stage = document.createElement("div");
      stage.className = "shadow-stage";
      stage.innerHTML = `<svg viewBox="0 0 320 170" role="img" aria-label="막대와 탑의 그림자">
        <defs><linearGradient id="shSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2b33"/><stop offset="1" stop-color="#0b1218"/></linearGradient></defs>
        <rect x="0" y="0" width="320" height="170" fill="url(#shSky)"/>
        <circle class="sh-sun" cx="286" cy="28" r="11"/>
        <path class="sh-ray" d="M 274 30 L 92 138 M 280 36 L 100 140 M 290 34 L 118 140"/>
        <path class="sh-ground" d="M 8 140 H 312"/>
        <rect class="sh-pole" x="34" y="114" width="4" height="26"/>
        <rect class="sh-pole-shadow" x="10" y="137" width="28" height="4"/>
        <text class="sh-lab" x="18" y="110">막대 2m</text>
        <text class="sh-lab" x="6" y="154">그림자 2m</text>
        <rect class="sh-tower" x="250" y="38" width="9" height="102"/>
        <rect class="sh-tower-shadow" x="150" y="137" width="100" height="4"/>
        <text class="sh-lab" x="232" y="30">제5탑</text>
        <text class="sh-lab chalk" x="150" y="154">그림자 끝</text>
        <g class="sh-marker"><line x1="150" y1="98" x2="150" y2="146"/><rect x="138" y="92" width="48" height="17" rx="3"/><text x="162" y="104" text-anchor="middle">0m</text></g>
      </svg>`;
      wrap.appendChild(stage);
      const marker = stage.querySelector(".sh-marker");
      const ml = marker.querySelector("line");
      const mb = marker.querySelector("rect");
      const mt = marker.querySelector("text");
      const ppu = 100 / target;   /* 그림자 20m = 100px */
      const baseX = 250;
      const controls = document.createElement("div");
      controls.className = "shadow-ctrl";
      controls.innerHTML = `<span class="sc-label">그림자 자</span>
        <button type="button" class="gm-nudge" data-d="-1">−1m</button>
        <input type="range" min="0" max="${maxM}" step="0.5" value="0" aria-label="그림자 자 위치">
        <button type="button" class="gm-nudge" data-d="1">+1m</button>
        <span class="scl-val" data-read>0m</span>`;
      wrap.appendChild(controls);
      const range = controls.querySelector("input");
      const read = controls.querySelector("[data-read]");
      let measured = false;
      function paint() {
        const v = parseFloat(range.value) || 0;
        const x = baseX - v * ppu;
        ml.setAttribute("x1", x.toFixed(1)); ml.setAttribute("x2", x.toFixed(1));
        mb.setAttribute("x", (x - 24).toFixed(1));
        mt.setAttribute("x", x.toFixed(1));
        mt.textContent = `${v}m`;
        const hit = Math.abs(v - target) <= 0.75;
        marker.classList.toggle("hit", hit);
        read.textContent = hit ? `${target}m · 끝에 맞았다` : `${v}m`;
        read.classList.toggle("hit", hit);
        if (hit) measured = true;
      }
      range.addEventListener("input", () => { Sound.sfx.tick(); paint(); });
      controls.querySelectorAll(".gm-nudge").forEach((b) => b.addEventListener("click", () => {
        range.value = String(Math.max(0, Math.min(maxM, (parseFloat(range.value) || 0) + Number(b.dataset.d))));
        Sound.sfx.click(); paint();
      }));
      paint();
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.question || "탑의 높이를 구하세요.";
      wrap.appendChild(q);
      addDiagram(wrap, step.diagram);
      /* 측정 전에는 답을 받지 않는다 — 기믹을 먼저 만지게 한다 */
      step.guard = () => measured ? null : { who: "soyul", text: "먼저 그림자 자를 탑 그림자 끝에 맞춰 봐. 자를 옮겨서요." };
      lengthField(wrap, step);
      stepWrap.appendChild(wrap);
    }

    /* ── 시그니처 ② 각도기와 수직추 — 올려본 각을 잰다 ── */
    function stepPlumb(step) {
      const wrap = document.createElement("div");
      wrap.className = "plumb-gadget";
      const target = Number(step.targetAngle || 30);
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const stage = document.createElement("div");
      stage.className = "plumb-stage";
      let ticks = "";
      for (let d = 0; d <= 180; d += 5) {
        const a = d * Math.PI / 180;
        const r1 = d % 10 === 0 ? 82 : 87;
        const x1 = 160 + Math.cos(a) * r1, y1 = 150 - Math.sin(a) * r1;
        const x2 = 160 + Math.cos(a) * 92, y2 = 150 - Math.sin(a) * 92;
        ticks += `<line class="pl-tick${d % 30 === 0 ? " big" : ""}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
        if (d === 0 || d === 30 || d === 45 || d === 60 || d === 90) {
          const lx = 160 + Math.cos(a) * 74, ly = 150 - Math.sin(a) * 74 + 4;
          ticks += `<text class="pl-lab" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle">${d}</text>`;
        }
      }
      stage.innerHTML = `<svg viewBox="0 0 320 186" role="img" aria-label="각도기와 수직추">
        <path class="pl-body" d="M 68 150 A 92 92 0 0 1 252 150 Z"/>
        ${ticks}
        <line class="pl-base" x1="60" y1="150" x2="260" y2="150"/>
        <g class="pl-arm"><line x1="160" y1="150" x2="252" y2="150"/><circle cx="252" cy="150" r="3"/>
          <line class="pl-string" x1="252" y1="150" x2="252" y2="176"/><circle class="pl-weight" cx="252" cy="179" r="4"/></g>
        <circle class="pl-pin" cx="160" cy="150" r="3"/>
        <text class="pl-read" x="160" y="132" text-anchor="middle">0°</text>
      </svg>`;
      wrap.appendChild(stage);
      const arm = stage.querySelector(".pl-arm line:nth-of-type(1)") || stage.querySelector(".pl-arm line");
      const dot = stage.querySelector(".pl-arm circle");
      const str = stage.querySelector(".pl-string");
      const wt = stage.querySelector(".pl-weight");
      const readT = stage.querySelector(".pl-read");
      const ctrl = document.createElement("div");
      ctrl.className = "plumb-ctrl";
      ctrl.innerHTML = `<button type="button" class="gm-nudge" data-d="-1">−1°</button>
        <input type="range" min="0" max="90" step="1" value="0" aria-label="각도기 각도">
        <button type="button" class="gm-nudge" data-d="1">+1°</button>
        <span class="pl-val" data-read>0°</span>`;
      wrap.appendChild(ctrl);
      const range = ctrl.querySelector("input");
      const read = ctrl.querySelector("[data-read]");
      let aimed = false;
      function paint() {
        const a = parseFloat(range.value) || 0;
        const rad = a * Math.PI / 180;
        const x = 160 + Math.cos(rad) * 92, y = 150 - Math.sin(rad) * 92;
        arm.setAttribute("x2", x.toFixed(1)); arm.setAttribute("y2", y.toFixed(1));
        dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", y.toFixed(1));
        str.setAttribute("x1", x.toFixed(1)); str.setAttribute("x2", x.toFixed(1));
        str.setAttribute("y1", y.toFixed(1)); str.setAttribute("y2", (y + 26).toFixed(1));
        wt.setAttribute("cx", x.toFixed(1)); wt.setAttribute("cy", (y + 29).toFixed(1));
        readT.textContent = `${a}°`;
        const hit = Math.abs(a - target) <= 1;
        stage.classList.toggle("aimed", hit);
        read.textContent = hit ? `${a}° · 맞춤` : `${a}°`;
        read.classList.toggle("hit", hit);
        if (hit) aimed = true;
      }
      range.addEventListener("input", () => { Sound.sfx.tick(); paint(); });
      ctrl.querySelectorAll(".gm-nudge").forEach((b) => b.addEventListener("click", () => {
        range.value = String(Math.max(0, Math.min(90, (parseFloat(range.value) || 0) + Number(b.dataset.d))));
        Sound.sfx.click(); paint();
      }));
      paint();
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.question || "각을 맞추고 높이를 구하세요.";
      wrap.appendChild(q);
      addDiagram(wrap, step.diagram);
      step.guard = () => aimed ? null : { who: "soyul", text: "먼저 각도기를 단서의 각에 맞춰 봐. 수직추가 곧게 서야 해." };
      lengthField(wrap, step);
      stepWrap.appendChild(wrap);
    }

    /* ── 서가에 두 권 꽂기 — 해가 둘이면 두 권, 하나면 한 권 ── */
    function stepBookshelf(step) {
      const wrap = document.createElement("div");
      wrap.className = "shelf-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const answers = (step.answers || []).map(String);
      const slots = Math.max(1, step.slots || answers.length);
      const placed = new Array(slots).fill(null);       /* 칸마다 꽂힌 책의 index */
      const books = (step.books || answers.map((v) => ({ v }))).map((b) => Object.assign({}, b));
      let selected = null;
      const frame = document.createElement("div");
      frame.className = "shelf-frame" + (slots === 1 ? " single" : "");
      wrap.appendChild(frame);
      const note = document.createElement("div");
      note.className = "shelf-note";
      note.textContent = slots === 1 ? "이 서가에는 책이 한 권만 들어간다." : "이 서가에는 책이 두 권 들어간다.";
      wrap.appendChild(note);
      const tray = document.createElement("div");
      tray.className = "shelf-tray";
      wrap.appendChild(tray);
      let fallenRevealed = !step.fallen;
      let fallen = null;
      if (step.fallen) {
        const fb = document.createElement("button");
        fb.type = "button";
        fb.className = "shelf-fallen";
        fb.innerHTML = `<span class="ico">▤</span><span>서가 밑에 떨어진 책 — 집어 들기</span>`;
        wrap.appendChild(fb);
        fb.addEventListener("click", () => {
          if (fallenRevealed) return;
          fallenRevealed = true;
          fallen = { v: String(step.fallen.v), label: step.fallen.label || "떨어진 책" };
          books.push(fallen);
          Sound.sfx.paper();
          fb.remove();
          draw();
        });
      }
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "서가에 꽂기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);

      function bookLabel(v) { return String(v).replace(/-/g, "−"); }
      function draw() {
        frame.innerHTML = "";
        for (let i = 0; i < slots; i++) {
          const slot = document.createElement("button");
          slot.type = "button";
          slot.className = "shelf-slot" + (placed[i] != null ? " filled" : "");
          const idx = placed[i];
          slot.innerHTML = idx == null
            ? `<span class="slot-empty">빈 칸</span>`
            : `<span class="slot-book">${esc(bookLabel(books[idx].v))}</span>`;
          slot.addEventListener("click", () => {
            Sound.sfx.click();
            if (placed[i] != null) {
              if (selected != null) { placed[i] = selected; selected = null; Sound.sfx.lockClick(); draw(); return; }
              placed[i] = null; draw(); return;
            }
            if (selected == null) {
              setFeedback(body, "harin", "먼저 아래 책을 골라.");
              return;
            }
            placed[i] = selected;
            selected = null;
            Sound.sfx.lockClick();
            draw();
          });
          frame.appendChild(slot);
        }
        tray.innerHTML = "";
        const used = placed.filter((x) => x != null);
        books.forEach((b, i) => {
          if (used.includes(i)) return;
          const el = document.createElement("button");
          el.type = "button";
          el.className = "shelf-book" + (selected === i ? " on" : "");
          el.innerHTML = `<span class="sb-spine"></span><span class="sb-v">${esc(bookLabel(b.v))}</span>`;
          if (b.label) el.title = b.label;
          el.addEventListener("click", () => {
            Sound.sfx.tick();
            selected = selected === i ? null : i;
            draw();
          });
          tray.appendChild(el);
        });
        if (!tray.children.length) {
          const d = document.createElement("div");
          d.className = "shelf-empty";
          d.textContent = "서가에 꽂을 책이 남아 있지 않다.";
          tray.appendChild(d);
        }
      }
      draw();
      btn.addEventListener("click", () => {
        if (placed.some((x) => x == null)) {
          const m = step.missing;
          setFeedback(body, (m && m.who) || "harin", (m && m.text) || "서가에 빈 칸이 있어. 해의 개수만큼 책을 꽂아야 해.");
          Sound.sfx.wrong(); return;
        }
        /* 책등의 수는 표기 그대로 견준다 — ±2처럼 한 권에 두 값을 적은 함정 책도 있기 때문 */
        const norm = (v) => toHalfWidth(v).replace(/\s+/g, "").replace(/[−–—]/g, "-");
        const vals = placed.map((i) => norm(books[i].v));
        const traps = step.traps || [];
        const hit = traps.find((t) => vals.includes(norm(t.v)));
        if (hit) { fail(hit); return; }
        const key = vals.slice().sort().join("|");
        const want = answers.map(norm).sort().join("|");
        if (key === want) {
          btn.disabled = true;
          frame.classList.add("done");
          Sound.sfx.pickup();
          next(520);
          return;
        }
        fail(step.wrong || { who: "harin", text: "그 수가 괄호를 0으로 만들지 않아. 다시 넣어 봐." });
      });
    }

    /* ── 두레박 — 제곱을 벗기면 ± 두 개 ── */
    function stepWell(step) {
      const wrap = document.createElement("div");
      wrap.className = "well-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "roots-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const head = document.createElement("div");
      head.className = "well-head";
      head.innerHTML = `<span class="well-crank">±</span><span>손잡이에 ±가 새겨져 있다. 두레박 두 개가 같은 무게다.</span>`;
      wrap.appendChild(head);
      const row = document.createElement("div");
      row.className = "well-row";
      wrap.appendChild(row);
      const fields = [];
      [1, 2].forEach((n) => {
        const bucket = document.createElement("div");
        bucket.className = "well-bucket";
        bucket.innerHTML = `<div class="wb-rope"></div><div class="wb-body"><span class="wb-label">두레박 ${n}</span>` +
          `<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="24" placeholder="예: 1+√3" aria-label="두레박 ${n}의 값"></div>`;
        row.appendChild(bucket);
        fields.push(bucket.querySelector("input"));
      });
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || ROOT_GUIDE;
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "두레박 올리기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      btn.addEventListener("click", () => {
        const raws = fields.map((f) => f.value.trim());
        if (raws.every((r) => !r)) {
          setFeedback(body, "harin", "두레박이 비어 있어. 손잡이를 돌려 값을 올려 봐.");
          Sound.sfx.wrong(); return;
        }
        const parsed = raws.map((r) => (r ? parseRootSet(r) : []));
        if (parsed.some((p) => p == null)) {
          setFeedback(body, "harin", "값을 읽지 못했어. 예: √5, 1±√3.");
          Sound.sfx.wrong(); return;
        }
        const vals = [].concat(...parsed);
        if (vals.length === 1) { fail(step.half || { who: "harin", text: "하나만 올리면 반쪽이야. 두레박이 두 개야." }); return; }
        const key = rootSetKey(vals);
        const hit = (step.traps || []).find((t) => rootSetKey(parseExprSet(t.v)) === key);
        if (hit) { fail(hit); return; }
        if (key === rootSetKey(parseAnswerSet(step.answers))) {
          btn.disabled = true;
          wrap.classList.add("done");
          Sound.sfx.pickup();
          next(520);
          return;
        }
        fail(step.wrong || { who: "harin", text: "두레박 두 개의 값이 해와 맞지 않아." });
      });
    }


    /* ═══════════ EP07 · 통계 입력 · 기록 저울 · 접어 나누기 · 쪽맞춤 · 점 구름 ═══════════ */

    /* 값 읽기 — 숫자·부호·근호(√5, 루트5, 2√2)를 같은 규칙으로 읽는다 */
    function statValue(raw) {
      let s = toHalfWidth(raw == null ? "" : raw)
        .replace(/\s+/g, "")
        .replace(/[,，]/g, "")
        .replace(/가지|개|명|점|칸|번|회/g, "");
      s = s.replace(/루트|root|sqrt/gi, "√");
      if (!s) return null;
      let sign = "";
      if (s[0] === "+") { sign = "+"; s = s.slice(1); }
      else if (s[0] === "-") { sign = "-"; s = s.slice(1); }
      if (/^√\d+$/.test(s)) s = "1" + s;
      const m = s.match(/^(\d+(?:\.\d+)?)?√(\d+)$/);
      if (m) {
        const k = (m[1] === undefined || m[1] === "" ? 1 : Number(m[1])) * (sign === "-" ? -1 : 1);
        const r = Number(m[2]);
        if (!isFinite(r)) return null;
        return { num: k * Math.sqrt(r), surd: { k, r }, sign };
      }
      if (s.indexOf("√") >= 0) return null;
      if (/^\d+(?:\.\d+)?$/.test(s)) {
        return { num: Number(s) * (sign === "-" ? -1 : 1), surd: null, sign };
      }
      return null;
    }
    /* 근호 답은 정확한 근호 표기이거나 소수 셋째 자리 반올림까지 같은 값으로 본다 */
    function statEqValue(v, target) {
      if (v == null) return false;
      if (target && typeof target === "object") {
        if (v.surd) {
          const a = canonRoot({ p: 0, k: v.surd.k, r: v.surd.r, c: 1 });
          const b = canonRoot({ p: 0, k: target.k, r: target.r, c: 1 });
          return !!a && !!b && rootKey(a) === rootKey(b);
        }
        return Math.abs(v.num - target.k * Math.sqrt(target.r)) < 6e-4;
      }
      return Math.abs(v.num - Number(target)) < 1e-6;
    }

    /* ── 통계 수 입력: 숫자 · 부호 있는 편차 · 근호 ── */
    function stepStat(step) {
      const wrap = document.createElement("div");
      wrap.className = "stat-gadget";
      if (step.formula) {
        const f = document.createElement("div");
        f.className = "stat-formula";
        f.textContent = step.formula;
        wrap.appendChild(f);
      }
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const grid = document.createElement("div");
      grid.className = "field-grid stat-grid";
      wrap.appendChild(grid);
      (step.fields || []).forEach((f) => {
        const cell = document.createElement("label");
        cell.className = "field";
        cell.innerHTML = `<span>${esc(f.label)}</span>`;
        const input = document.createElement("input");
        input.type = "text";
        input.inputMode = "text";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.maxLength = 10;
        input.placeholder = f.example || "?";
        input.dataset.key = f.key;
        input.setAttribute("aria-label", f.label);
        input.addEventListener("input", () => {
          input.value = toHalfWidth(input.value).replace(/[^0-9.+\-√/루트 ]/g, "");
          const fb = document.querySelector("#puzzleBody .fb");
          if (fb) fb.remove();
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); const b = wrap.querySelector(".puzzle-actions .btn-primary"); if (b) b.click(); }
        });
        cell.appendChild(input);
        grid.appendChild(cell);
      });
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = step.guide || "<b>숫자만</b> 적으세요 · 부호가 있으면 <b>+·−</b>를 함께 · 근호는 <b>√5</b> 또는 <b>루트5</b> · 소수는 <b>4.5</b>처럼";
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "검산하기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);

      function focusKey(key) {
        focusWrong(wrap.querySelector(`input[data-key="${key}"]`));
      }
      btn.addEventListener("click", () => {
        const inputs = Array.from(wrap.querySelectorAll("input[data-key]"));
        const raws = {};
        inputs.forEach((i) => (raws[i.dataset.key] = i.value.trim()));
        const emptyKey = step.fields.map((f) => f.key).find((k) => !raws[k]);
        if (emptyKey) {
          setFeedback(body, "harin", "빈칸이 있어요. 모든 칸을 채워야 검산할 수 있어요.");
          Sound.sfx.wrong(); focusKey(emptyKey); return;
        }
        const parsed = {};
        for (const f of step.fields) {
          const v = statValue(raws[f.key]);
          if (!v) {
            const m = step.parseMiss || { who: "harin", text: "값을 읽지 못했어요. 숫자로 적어 주세요. 근호는 √5나 루트5로 돼요." };
            setFeedback(body, m.who || "harin", m.text);
            Sound.sfx.wrong(); shakeCard(); focusKey(f.key); return;
          }
          if (f.mode === "signed" && Number(f.answer) !== 0 && !v.sign) {
            const sm = f.signMissing || { who: "harin", text: "편차에는 부호가 필요합니다. 평균보다 크면 +, 작으면 −입니다." };
            fail({ who: sm.who || "harin", text: sm.text });
            focusKey(f.key); return;
          }
          parsed[f.key] = v;
        }
        let firstBad = null;
        for (const f of step.fields) {
          if (statEqValue(parsed[f.key], f.answer)) continue;
          const hit = (f.traps || []).find((t) => statEqValue(parsed[f.key], t.v));
          if (hit) { fail(hit); focusKey(f.key); return; }
          if (!firstBad) firstBad = f.key;
        }
        if (!firstBad) {
          btn.disabled = true;
          Sound.sfx.pickup();
          next(520);
          return;
        }
        fail(step.wrong || { who: "harin", text: "…다시 세어 봅시다. 나누는 자리와 부호를 보세요." });
        focusKey(firstBad);
      });
    }

    /* ── 기록 저울 — 카드를 걸어 평균선을 맞추고 편차를 읽는다 ── */
    function stepScale(step) {
      const values = step.values || [];
      const n = values.length;
      const sum = values.reduce((a, b) => a + b, 0);
      let mean = step.start != null ? step.start : Math.round((Math.min(...values) + Math.max(...values)) / 2);
      let touched = false;
      const wrap = document.createElement("div");
      wrap.className = "scale-gadget";
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const board = document.createElement("div");
      board.className = "scale-board";
      board.innerHTML = `
        <div class="scl-meanline"><span class="scl-meanlabel">평균선</span></div>
        <div class="scl-beam"><div class="scl-cards"></div></div>
        <div class="scl-pivot"></div>
        <div class="scl-base"></div>`;
      wrap.appendChild(board);
      const cards = board.querySelector(".scl-cards");
      const beam = board.querySelector(".scl-beam");
      const meanline = board.querySelector(".scl-meanline");
      const meanlabel = board.querySelector(".scl-meanlabel");
      values.forEach((v, i) => {
        const card = document.createElement("div");
        card.className = "scl-card";
        card.style.left = (n === 1 ? 50 : 8 + (i * 84) / (n - 1)) + "%";
        card.innerHTML = `<span class="scl-thread"></span><b class="scl-val">${v}</b><span class="scl-dev"></span>`;
        cards.appendChild(card);
      });
      const read = document.createElement("div");
      read.className = "scale-readout";
      wrap.appendChild(read);
      const ctrl = document.createElement("div");
      ctrl.className = "scale-ctrl";
      ctrl.innerHTML = `<button type="button" class="scl-step" data-d="-1" aria-label="평균선 내리기">−</button>
        <input type="range" min="0" max="10" step="1" value="${mean}" aria-label="평균선" data-scale-range="1">
        <button type="button" class="scl-step" data-d="1" aria-label="평균선 올리기">＋</button>`;
      wrap.appendChild(ctrl);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = "평균선을 <b>−·＋</b>나 막대로 움직이세요 · 저울이 수평이 되는 자리가 평균입니다";
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "저울 고정");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);
      const range = ctrl.querySelector("input[type=range]");

      function update() {
        const torque = sum - mean * n;
        /* 기울기는 최대 5.5도 — 더 기울이면 긴 빔 끝이 판 위로 솟아 지문을 가로지른다 */
        const angle = Math.max(-5.5, Math.min(5.5, torque * 1.1));
        beam.style.transform = `rotate(${angle}deg)`;
        cards.style.setProperty("--tilt", `${-angle}deg`);
        meanline.style.left = (mean / 10 * 100) + "%";
        meanlabel.innerHTML = `평균선 <b>${mean}</b>`;
        cards.querySelectorAll(".scl-card").forEach((c, i) => {
          const dev = values[i] - mean;
          const d = c.querySelector(".scl-dev");
          d.textContent = dev === 0 ? "0" : (dev > 0 ? "+" + dev : "−" + Math.abs(dev));
          c.classList.toggle("zero", dev === 0);
        });
        const balanced = Math.abs(torque) < 1e-9;
        board.classList.toggle("balanced", balanced);
        read.innerHTML = balanced
          ? `<b>수평</b> · 평균선 ${mean} · 카드의 합 ${sum} = ${mean} × ${n}`
          : `평균선 ${mean} · 기울기 ${torque > 0 ? "+" + torque : "−" + Math.abs(torque)} · 카드의 합 ${sum}`;
      }
      function setMean(v) {
        mean = Math.max(0, Math.min(10, v));
        range.value = String(mean);
        touched = true;
        Sound.sfx.tick();
        update();
      }
      range.addEventListener("input", () => { touched = true; mean = Number(range.value); update(); });
      ctrl.querySelectorAll(".scl-step").forEach((b) => {
        b.addEventListener("click", () => setMean(mean + Number(b.dataset.d)));
      });
      update();

      btn.addEventListener("click", () => {
        if (!touched) {
          const m = step.notMoved || { who: "harin", text: "평균선을 먼저 움직여 보세요." };
          Sound.sfx.wrong();
          shakeCard();
          setFeedback(body, m.who || "harin", m.text);
          return;
        }
        if (Math.abs(sum - mean * n) > 1e-9) { fail(step.wrong || { who: "harin", text: "아직 기울어 있습니다. 큰 값 쪽으로 조금 더 올려 보세요." }); return; }
        btn.disabled = true;
        range.disabled = true;
        board.classList.add("solved");
        if (step.balancedText) {
          const t = document.createElement("div");
          t.className = "stat-formula done-note";
          t.textContent = step.balancedText;
          wrap.insertBefore(t, actions);
        }
        Sound.sfx.pickup();
        next(720);
      });
    }

    /* ── 접어 나누기 — 편차 제곱의 합을 자료 수만큼 접어 분산을 만든다 ── */
    function stepFold(step) {
      const total = step.total;
      let folds = null;
      const wrap = document.createElement("div");
      wrap.className = "fold-gadget";
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const board = document.createElement("div");
      board.className = "fold-board";
      board.innerHTML = `<div class="fold-total">편차 제곱의 합 <b>${total}</b></div><div class="fold-strip"></div><div class="fold-result">아직 접지 않았다</div>`;
      wrap.appendChild(board);
      const strip = board.querySelector(".fold-strip");
      const result = board.querySelector(".fold-result");
      (step.squares || []).forEach((v, i) => {
        const cell = document.createElement("div");
        cell.className = "fold-panel";
        cell.innerHTML = `<b>${v}</b><span>${esc((step.labels && step.labels[i]) || "")}</span>`;
        strip.appendChild(cell);
      });
      const ctrl = document.createElement("div");
      ctrl.className = "fold-ctrl";
      const maxFold = (step.squares || []).length + 1;
      for (let i = 2; i <= maxFold; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fold-btn";
        b.dataset.f = String(i);
        b.textContent = `${i}칸`;
        b.addEventListener("click", () => {
          folds = i;
          Sound.sfx.paper();
          ctrl.querySelectorAll(".fold-btn").forEach((x) => x.classList.toggle("on", x === b));
          strip.style.setProperty("--panels", String(i));
          strip.classList.add("folded");
          const each = total / i;
          const eachText = Number.isInteger(each) ? String(each) : each.toFixed(2);
          /* 접으면 칸마다 나눈 값이 찍힌다 — 원래 값은 작은 글씨로 남긴다 */
          strip.querySelectorAll(".fold-panel").forEach((p) => {
            const b = p.querySelector("b");
            const lab = p.querySelector("span");
            if (!b.dataset.orig) { b.dataset.orig = b.textContent; lab.dataset.orig = lab.textContent; }
            b.textContent = eachText;
            lab.textContent = `${lab.dataset.orig} (${b.dataset.orig})`;
          });
          result.innerHTML = `<b>${total} ÷ ${i} = ${eachText}</b>` + (i === step.target ? " · 한 칸이 한 사람 몫" : "");
          result.classList.toggle("ok", i === step.target);
        });
        ctrl.appendChild(b);
      }
      wrap.appendChild(ctrl);
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = "접는 칸 수는 <b>자료의 수</b>입니다 · 접으면 합이 칸마다 나뉩니다";
      wrap.appendChild(guide);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton(step.submit || "접어 나누기");
      actions.appendChild(btn);
      wrap.appendChild(actions);
      stepWrap.appendChild(wrap);

      btn.addEventListener("click", () => {
        if (folds == null) {
          const m = step.notMoved || { who: "harin", text: "먼저 종이를 접어 보세요." };
          Sound.sfx.wrong();
          shakeCard();
          setFeedback(body, m.who || "harin", m.text);
          return;
        }
        if (folds !== step.target) {
          fail(step.wrong || { who: "harin", text: "자료 수를 다시 세어 보세요." });
          return;
        }
        btn.disabled = true;
        ctrl.querySelectorAll(".fold-btn").forEach((b) => (b.disabled = true));
        board.classList.add("solved");
        if (step.doneText) {
          const t = document.createElement("div");
          t.className = "stat-formula done-note";
          t.textContent = step.doneText;
          wrap.insertBefore(t, actions);
        }
        Sound.sfx.pickup();
        next(720);
      });
    }

    /* ── 쪽맞춤 서가 — 카드를 작은 것부터 실에 꿰어 순서를 만든다 ── */
    function stepStitch(step) {
      const cards = (step.cards || []).slice();
      const order = step.order || [];
      let placed = [];
      const wrap = document.createElement("div");
      wrap.className = "stitch-gadget";
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const board = document.createElement("div");
      board.className = "stitch-board";
      board.innerHTML = `<div class="stitch-thread"><span class="stitch-line"></span><span class="stitch-notches"></span></div><div class="stitch-tray"></div>`;
      wrap.appendChild(board);
      const notches = board.querySelector(".stitch-notches");
      const tray = board.querySelector(".stitch-tray");
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.innerHTML = "작은 수부터 차례로 누르세요 · 순서가 틀리면 실이 풀립니다";
      wrap.appendChild(guide);
      stepWrap.appendChild(wrap);

      order.forEach(() => {
        const s = document.createElement("span");
        s.className = "stitch-notch";
        notches.appendChild(s);
      });
      function paint() {
        notches.querySelectorAll(".stitch-notch").forEach((el, i) => {
          el.textContent = i < placed.length ? String(placed[i]) : "";
          el.classList.toggle("on", i < placed.length);
        });
        tray.querySelectorAll(".stitch-card").forEach((el) => {
          const v = Number(el.dataset.v);
          el.classList.toggle("used", placed.includes(v));
          el.disabled = placed.includes(v);
        });
        board.classList.toggle("done", placed.length === order.length);
      }
      /* 키보드로 카드를 고르면 그 카드는 사용 처리(disabled)되어 초점이 body로 풀린다 —
         다음에 고를 수 있는 카드로 초점을 이어 준다(Enter 뒤 Tab이 닫기 ×로 가던 것 방지) */
      function focusNextCard(from) {
        const list = Array.prototype.slice.call(tray.querySelectorAll(".stitch-card"));
        const at = list.indexOf(from);
        for (let k = 1; k <= list.length; k++) {
          const el = list[(at + k) % list.length];
          if (el && !el.disabled) { try { el.focus({ preventScroll: true }); } catch (e) {} return; }
        }
      }
      cards.forEach((v) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "stitch-card";
        b.dataset.v = String(v);
        b.textContent = String(v);
        b.addEventListener("click", () => {
          Sound.sfx.click();
          const need = order[placed.length];
          if (Number(b.dataset.v) === need) {
            placed.push(Number(b.dataset.v));
            Sound.sfx.lockClick();
            paint();
            if (placed.length === order.length) {
              if (step.doneText) {
                const t = document.createElement("div");
                t.className = "stat-formula done-note";
                t.textContent = step.doneText;
                wrap.insertBefore(t, guide);
              }
              Sound.sfx.pickup();
              next(760);
            } else {
              focusNextCard(b);
            }
            return;
          }
          /* 순서가 틀리면 책이 뒤집혀 묶인다 — 처음부터 다시 꿴다 */
          board.classList.remove("twist");
          void board.offsetWidth;
          board.classList.add("twist");
          fail(step.wrong || { who: "harin", text: "순서가 틀리면 책이 뒤집혀 묶입니다. 가장 작은 카드부터 다시 골라 보세요." });
          placed = [];
          paint();
        });
        tray.appendChild(b);
      });
      paint();
    }

    /* ── 점 구름 판 — 두 벌을 겹쳐 폭을 비교한다 ── */
    function stepScatter(step) {
      const wrap = document.createElement("div");
      wrap.className = "scatter-gadget";
      if (step.prompt) {
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = step.prompt;
        wrap.appendChild(q);
      }
      const board = document.createElement("div");
      board.className = "scatter-board";
      wrap.appendChild(board);
      let overlaid = step.shape !== "compare";

      if (step.shape === "compare") {
        const sets = step.sets || [];
        const lo = 40, hi = 100;
        const axis = document.createElement("div");
        axis.className = "sct-axis";
        [40, 50, 60, 70, 80, 90, 100].forEach((t) => {
          const tick = document.createElement("span");
          tick.className = "sct-tick";
          tick.style.left = ((t - lo) / (hi - lo) * 100) + "%";
          tick.textContent = String(t);
          axis.appendChild(tick);
        });
        board.appendChild(axis);
        const legend = document.createElement("div");
        legend.className = "sct-legend";
        legend.innerHTML = sets.map((set, i) =>
          `<span class="sct-key k${i}"><i></i>${esc(set.name)} · 평균 ${set.mean} · 표준편차 ${set.sd}</span>`).join("");
        board.appendChild(legend);
        const track = document.createElement("div");
        track.className = "sct-track";
        board.appendChild(track);
        sets.forEach((set, si) => {
          const dots = document.createElement("div");
          dots.className = "sct-dots set-" + si;
          (set.seeds || []).forEach((seed) => {
            const val = set.mean + set.sd * seed;
            const d = document.createElement("i");
            d.className = "sct-dot";
            d.style.left = Math.max(0, Math.min(100, (val - lo) / (hi - lo) * 100)) + "%";
            d.title = `${set.name} ${Math.round(val * 10) / 10}`;
            dots.appendChild(d);
          });
          track.appendChild(dots);
        });
        const ov = document.createElement("button");
        ov.type = "button";
        ov.className = "overlay-btn";
        ov.textContent = "두 벌 겹쳐 보기";
        board.appendChild(ov);
        board.classList.add("need-overlay");
        ov.addEventListener("click", () => {
          overlaid = true;
          board.classList.add("overlay");
          ov.classList.add("on");
          ov.textContent = "겹쳐서 보는 중";
          Sound.sfx.paper();
          const note = wrap.querySelector(".overlay-note");
          if (note) {
            const ss = step.sets || [];
            const sameMean = ss.length >= 2 && ss.every((x) => x.mean === ss[0].mean);
            const sameSd = ss.length >= 2 && ss.every((x) => x.sd === ss[0].sd);
            note.innerHTML = (sameMean && !sameSd)
              ? "두 벌을 같은 자리에 겹쳤습니다 · 평균이 같아도 <b>폭</b>이 다릅니다"
              : (!sameMean && sameSd)
                ? "두 벌을 같은 자리에 겹쳤습니다 · 평균은 달라도 <b>폭</b>은 같습니다"
                : "두 벌을 같은 자리에 겹쳤습니다 · 평균과 폭을 함께 봅니다";
          }
          lockOpts(false);
        });
      } else {
        const pts = step.points || [];
        const W = 320, H = 200, pad = 34;
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("class", "sct-svg");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "산점도");
        const mk = (n, a) => {
          const el = document.createElementNS("http://www.w3.org/2000/svg", n);
          Object.keys(a).forEach((k) => el.setAttribute(k, a[k]));
          return el;
        };
        svg.appendChild(mk("line", { x1: pad, y1: H - pad, x2: W - 8, y2: H - pad, class: "sct-ax" }));
        svg.appendChild(mk("line", { x1: pad, y1: 8, x2: pad, y2: H - pad, class: "sct-ax" }));
        svg.appendChild(mk("text", { x: W - 10, y: H - pad + 16, class: "sct-lbl", "text-anchor": "end" })).textContent = "x";
        const yt = mk("text", { x: pad - 8, y: 18, class: "sct-lbl", "text-anchor": "end" });
        yt.textContent = "y";
        svg.appendChild(yt);
        const arrow = mk("line", { x1: pad + 10, y1: H - pad - 8, x2: W - 30, y2: 30, class: "sct-trend" });
        svg.appendChild(arrow);
        pts.forEach(([x, y]) => {
          const cx = pad + (x / 100) * (W - pad - 20);
          const cy = H - pad - (y / 100) * (H - pad - 24);
          svg.appendChild(mk("circle", { cx, cy, r: 5.2, class: "sct-pt" }));
        });
        board.appendChild(svg);
      }
      const actions = document.createElement("div");
      actions.className = "opt-list compact";
      wrap.appendChild(actions);
      function lockOpts(lock) {
        actions.querySelectorAll("button").forEach((b) => { b.disabled = lock; });
        actions.classList.toggle("locked", lock);
      }
      function makeOpts() {
        (step.options || []).forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            Sound.sfx.click();
            if (opt.ok) {
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              actions.querySelectorAll("button").forEach((x) => (x.disabled = true));
              Sound.sfx.pickup();
              next(520);
            } else {
              b.classList.add("bad");
              pzLater(() => b.classList.remove("bad"), 1200);
              fail(opt);
            }
          });
          actions.appendChild(b);
        });
      }
      makeOpts();
      if (step.shape === "compare") {
        lockOpts(true);
        const note = document.createElement("div");
        note.className = "input-guide overlay-note";
        note.innerHTML = "먼저 <b>두 벌 겹쳐 보기</b>를 눌러 폭을 비교하세요";
        wrap.insertBefore(note, actions);
      }
      stepWrap.appendChild(wrap);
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
  function openHints() {
    if (tr.busy) return;
    /* 대사 중에는 단서 시트를 대사 위에 띄우지 않는다 */
    if (dialogueOpen()) return;
    const room = currentRoom();
    if (!room.hints || !room.hints.length) { toast("이 방에는 힌트가 없어. 주변을 살펴봐."); return; }
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 힌트";
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">힌트 ${i + 1}</span>${esc(text)}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1}번째 힌트 — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < room.hints.length;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `힌트 열기 (${used + 1}/${room.hints.length})` : "힌트를 모두 열었습니다";
    btn.disabled = !canOpen;
    /* '힌트 열기'가 이 시트의 주 동작 — 열 때도 초점을 여기에 둔다.
       (예전에는 첫 버튼인 '닫기 ×'로 초점이 가, 힌트 창을 연 채 Enter를 누르면 닫혀 버렸다.)
       다 열어 버리면 버튼이 잠기므로 닫기로 옮긴다. */
    const hintClose = $("hintModal").querySelector(".modal-actions [data-close]");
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
    let hints = 0, wrong = 0;
    for (const n of [1, 2]) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
    }
    return { hints, wrong };
  }
  /* 단서 — 방마다 3개를 모두 확인해야 자물쇠가 열린다 (설정집 9.6 표기 통일) */
  function clueTotals(kind) {
    let total = 0, found = 0;
    for (const n of (kind === "true" ? [1, 2] : [1])) {
      stageData(n).rooms.forEach((r) => {
        ((r.gate && r.gate.clues) || []).forEach((id) => {
          total += 1;
          if (prog(n).found[id]) found += 1;
        });
      });
    }
    return { total, found };
  }
  /* 등급 — 첫 시도 정답률 p와 힌트 수 h (설정집 9.6 · 일곱 장 공통) */
  function gradeFor(hints) {
    const st = state.stats || { steps: 0, first: 0 };
    const p = st.steps ? st.first / st.steps : 1;
    if (p >= 0.9 && hints === 0) return "S";
    if (p >= 0.75 && hints <= 2) return "A";
    if (p >= 0.6) return "B";
    return "C";
  }

  /* ─────────── 엔딩 컷신 — 진엔딩은 영상이 먼저, 실패하면 정지컷 컷신으로 ─────────── */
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
  function playEndingCuts(wrap, cuts, sfx) {
    const img = $("endCutImg");
    const cap = $("endCutCap");
    if (!wrap || !img || !cuts.length) { sfx(); return; }
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { sfx(); return; }
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off", "video");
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
  /* 진엔딩 영상 — 첫 프레임은 해피엔딩 정지컷(ending-true-happy.jpg)과 같은 장면.
     자동재생이 막히면 음소거로 한 번 더, 그래도 안 되거나 영상이 없으면 정지컷 컷신으로 넘어간다. */
  function playEndingVideo(wrap, v, src, cuts, sfx) {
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
      if (settled || fellBack) return;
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

    const { hints } = totalCounts();
    const clues = clueTotals(kind);
    const rank = gradeFor(hints);

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "다온")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">기록 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${clues.found} / ${clues.total}</div></div>
      <div class="stat"><div class="k">힌트 사용</div><div class="v">${hints}회</div></div>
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
    modalReturnFocus = null;
    clearPzTimers();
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
    const beginStage1Start = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "이름 없는 견습생";
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    const stage1Partial = () => {
      const p1 = prog(1);
      if (stageComplete(1)) return false;
      return Object.keys(p1.solved).length > 0 || (p1.room || 0) > 0 || Object.keys(p1.found).length > 0;
    };
    $("startBtn").addEventListener("click", () => {
      /* 1단계를 하다 만 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      if (stage1Partial()) {
        const p1 = prog(1);
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        const typed = ($("playerName").value || "").trim() || state.name || "이름 없는 기록자";
        $("restartLead").textContent = `이어서 할 실습이 있습니다 · ${typed} · 겉봉인 ${solvedCount(1)}/${lockRooms(1).length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 겉봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기' — 열리자마자 Enter·키 반복이 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        try { $("startBtn").blur(); } catch (e) {}
        $("restartContinueBtn").focus({ preventScroll: true });
        return;
      }
      beginStage1Start();
    });
    $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginStage1Start(); });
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
    $("showCodeBtn").addEventListener("click", () => {
      if (!state.unlocked) {   /* 1단계를 마치기 전에는 암호를 꺼내 주지 않는다 */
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
    /* 초기화 버튼에 초점을 둔 채 Enter·Space를 누르고 있으면 키 반복으로 확인 클릭까지 들어가
       진행 기록이 지워질 수 있다 — 반복 키 입력은 막고, 손으로 다시 누를 때만 확인한다 */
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
      /* 대사 중에는 핫스팟을 새로 열지도, 대사 넘기기로 바꾸지도 않는다 — 빈 장면·대사창 탭이 대사를 넘긴다.
         (여기서 stopPropagation 하면 화면을 덮고 있는 #hotspots 탭이 #stage 핸들러까지 닿지 못해
          장면 어디를 눌러도 대사가 안 넘어간다 — 포인터는 CSS .dlg-locked 가 막으므로 그냥 통과시킨다) */
      if (dialogueOpen()) return;
      const btn = e.target && e.target.closest ? e.target.closest(".hotspot") : null;
      if (!btn) return;
      /* 보이는 라벨(.tag)을 누른 것은 그 물건을 연다 — 라벨은 버튼 밖에 떠 있어
         가까운 다른 핫스팟으로 돌아가면 엉뚱한 단서가 열린다 */
      if (e.target.closest && e.target.closest(".tag")) return;
      const near = hotspotNearest($("hotspots"), e.clientX, e.clientY);
      if (!near || near === btn) return;
      e.preventDefault(); e.stopPropagation();
      const room = currentRoom();
      const h = room && room.hotspots.find((x) => x.id === near.dataset.id);
      if (h) onHotspot(room, h, near);
    }, true);

    /* 대사가 떠 있는 동안 장면의 빈 곳·반신을 눌러도 그 대사를 넘긴다 */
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
      /* 3연속 오답 잠금 동안에는 클릭·키 활성화를 받지 않는다 — 포커스된 보기·활자·입력칸에서 Enter를 눌러
         프로그램 클릭(b.click()·기본 버튼 활성화)으로 pointer-events를 우회해 답이 제출되던 경로를 캡처 단계에서 막는다 */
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
    $("guideFab").addEventListener("click", () => { if (tr.busy || dialogueOpen()) return; if (dialogueState.last.length) say(dialogueState.last); });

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
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 쓰던 입력이 통째로 사라지지 않게.
           해설 시트도 읽던 글을 잘못 눌러 닫지 않게 바깥 클릭으로는 닫지 않는다(확인·Esc로만).
           닫기는 ×·확인·Esc로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점이 뒤 화면으로 새어 나가지 않게 가둔다 */
      if (e.key === "Tab") {
        const om = document.querySelector(".modal.open");
        if (!om) return;
        const items = modalFocusables(om);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        const idx = items.indexOf(document.activeElement);
        if (idx === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
        if (!e.shiftKey && idx === items.length - 1) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && idx === 0) { e.preventDefault(); last.focus(); }
        return;
      }
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신은 Esc로도 건너뛴다 */
        const cine = $("endCinema");
        if (cine && !cine.hidden && endFilm.finish) { endFilm.finish(); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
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
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다 */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        if (dlgOpen && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault(); advanceDialogue();
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  /* 대사가 빨리 넘어가면 초상 요청이 중간에 취소되어(ERR_ABORTED) 빈 액자가 한 번 보인다.
     세 사람 초상(작은 jpg)만 미리 받아 두어 대사 전환에서 끊기지 않게 한다. */
  function preloadPortraits() {
    Object.keys(GAME.characters || {}).forEach((k) => {
      const src = GAME.characters[k].img;
      if (!src) return;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  }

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
    preloadPortraits();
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
        /* 탭으로 돌아왔을 때 열려 있는 모달 밖으로 초점이 풀렸으면(휴대폰 앱 전환 등) 모달 안으로 다시 들인다 */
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
    /* 웹폰트가 늦게 바뀌면 라벨 폭이 달라져 방금 고른 자리가 어긋날 수 있다 —
       폰트 준비가 끝나면 한 번 더 배치해 라벨이 서로·UI에 겹치지 않게 한다 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 검수용 상태 훅 — 화면 조작 없이 방·단계를 열어 확인할 때만 쓴다 */
  window.__ep3 = { state, GAME, startStage, showEnding, enterRoom, relayout, save };
})();
