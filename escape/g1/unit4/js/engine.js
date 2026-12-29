/* ==========================================================================
   engine.js — EP04 진행 엔진 (빈 좌표)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(격자 클릭/그래프 짝/그래프 읽기/마지막)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep04.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  /* 입력한 항해사 이름을 본문에 반영한다 — 고정 주인공 강태오/태오를 입력 이름으로 바꾼다.
     다른 인물(박정호·윤슬 등) 이름은 건드리지 않는다. 세 글자 이상이면 성을 뗀 이름으로 '태오'를 대신한다. */
  function playerName() { return String(state.name || "").trim(); }
  function substName(text, forHtml) {
    if (typeof text !== "string") return text;
    const n = playerName();
    if (!n || n === "강태오") return text;
    const given = n.length >= 3 ? n.slice(1) : n;
    const full = forHtml ? esc(n) : n;
    const giv = forHtml ? esc(given) : given;
    return text.split("강태오").join(full).split("태오").join(giv);
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, items: {}, endingSeen: false };
  }
  /* 이번 여정(판)의 집계 — 단계별 단서·오답·시간을 따로 센다.
     재플레이로 한 단계를 새로 시작하면 그 단계 몫만 비워, 이전 판 기록이 새 등급에 섞이지 않는다. */
  function blankRunStats() {
    return { stages: { 1: { hints: 0, wrong: 0, ms: 0 }, 2: { hints: 0, wrong: 0, ms: 0 } }, included: { 1: false, 2: false } };
  }
  const clampCount = (v, max) => { const n = Math.floor(Number(v)); return isFinite(n) ? Math.max(0, Math.min(max, n)) : 0; };
  function normalizeRunStats(d, progress, legacyElapsed, legacyStage) {
    const out = blankRunStats();
    const rs = d && typeof d === "object" ? d : null;
    if (rs && rs.stages && typeof rs.stages === "object") {
      [1, 2].forEach((n) => {
        const st = rs.stages[n] && typeof rs.stages[n] === "object" ? rs.stages[n] : {};
        out.stages[n] = { hints: clampCount(st.hints, 999), wrong: clampCount(st.wrong, 9999), ms: clampCount(st.ms, 7 * 24 * 3600 * 1000) };
        out.included[n] = !!(rs.included && rs.included[n]);
      });
      return out;
    }
    /* 구버전 세이브 이관 — 단계별 진행 기록에서 단서·오답을, 옛 elapsed를 그 단계 시간으로 옮긴다 */
    [1, 2].forEach((n) => {
      const pr = progress[n];
      out.stages[n].hints = Object.values(pr.hints).reduce((a, b) => a + clampCount(b, 3), 0);
      out.stages[n].wrong = Object.values(pr.wrong).reduce((a, b) => a + clampCount(b, 999), 0);
      out.included[n] = Object.keys(pr.solved).length > 0 || Object.keys(pr.found).length > 0 || pr.room > 0;
    });
    out.stages[legacyStage].ms = clampCount(legacyElapsed, 7 * 24 * 3600 * 1000);
    if (!out.included[1] && !out.included[2]) out.included[legacyStage] = true;
    return out;
  }
  /* 저장본 정규화 — 손상·구형 세이브에서도 진행 화면이 크래시하지 않게 키를 채운다 */
  function normalizeProgress(p) {
    const out = blankProgress();
    if (p && typeof p === "object") {
      Object.keys(out).forEach((k) => {
        if (p[k] === undefined) return;
        out[k] = p[k];
      });
    }
    const room = Math.floor(Number(out.room));
    out.room = isFinite(room) ? Math.max(0, room) : 0;
    ["solved", "found", "visited", "hints", "wrong", "wrongStreak", "items"].forEach((k) => {
      if (!out[k] || typeof out[k] !== "object" || Array.isArray(out[k])) out[k] = {};
    });
    Object.keys(out.hints).forEach((k) => { out.hints[k] = clampCount(out.hints[k], 3); });
    Object.keys(out.wrong).forEach((k) => { out.wrong[k] = clampCount(out.wrong[k], 999); });
    Object.keys(out.wrongStreak).forEach((k) => { out.wrongStreak[k] = clampCount(out.wrongStreak[k], 99); });
    ["solved", "found", "visited", "items"].forEach((k) => {
      Object.keys(out[k]).forEach((id) => { if (out[k][id]) out[k][id] = true; else delete out[k][id]; });
    });
    out.endingSeen = !!out.endingSeen;
    return out;
  }
  function hydrateState(d) {
    if (!d || typeof d !== "object") return;
    if (typeof d.name === "string") state.name = d.name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 14);
    state.stage = Number(d.stage) === 2 ? 2 : 1;
    state.unlocked = !!d.unlocked;
    state.normalSeen = !!d.normalSeen;
    state.trueSeen = !!d.trueSeen;
    state.bgm = d.bgm !== false;
    state.sfx = d.sfx !== false;
    const vol = Number(d.vol);
    state.vol = isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.42;
    const bright = Number(d.bright);
    state.bright = isFinite(bright) && bright >= 0.5 && bright <= 1.3 ? bright : 0.92;
    const pr = d.progress && typeof d.progress === "object" ? d.progress : {};
    state.progress = { 1: normalizeProgress(pr[1]), 2: normalizeProgress(pr[2]) };
    state.traps = Array.isArray(d.traps)
      ? d.traps.filter((t) => t && typeof t.text === "string" && typeof t.who === "string" && typeof t.room === "string")
          .slice(-60).map((t) => ({ stage: Number(t.stage) === 2 ? 2 : 1, room: t.room.slice(0, 40), who: t.who.slice(0, 40), text: t.text.slice(0, 300), at: clampCount(t.at, 4102444800000) }))
      : [];
    /* 방 번호가 실제 방 수를 넘으면 마지막 방으로 당긴다 (손상·구버전 세이브 방어) */
    [1, 2].forEach((n) => {
      const rooms = GAME.stages[n] && GAME.stages[n].rooms;
      if (rooms && rooms.length) state.progress[n].room = Math.min(state.progress[n].room, rooms.length - 1);
    });
    const el = clampCount(d.elapsed, 7 * 24 * 3600 * 1000);
    const ebs = d.elapsedByStage && typeof d.elapsedByStage === "object" ? d.elapsedByStage : null;
    state.elapsedByStage = ebs
      ? { 1: clampCount(ebs[1], 7 * 24 * 3600 * 1000), 2: clampCount(ebs[2], 7 * 24 * 3600 * 1000) }
      : { 1: state.stage === 1 ? el : 0, 2: state.stage === 2 ? el : 0 };
    state.elapsed = state.elapsedByStage[1] + state.elapsedByStage[2];
    state.runStats = normalizeRunStats(d.runStats, state.progress, el, state.stage);
    state.lastEnding = d.lastEnding === "true" || d.lastEnding === "normal" ? d.lastEnding : null;
    state.heldItem = typeof d.heldItem === "string" ? d.heldItem : null;
    /* 손에 든 도구가 실제 소지품에 없으면 놓는다 */
    const stage = state.stage;
    if (state.heldItem && !state.progress[stage].items[state.heldItem]) state.heldItem = null;
    state.stageStartedAt = 0;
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
    elapsedByStage: { 1: 0, 2: 0 },
    runStats: blankRunStats(),
    lastEnding: null,
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], replay: false, currentName: "" };
  let dlgLive = null; /* 대사 한 줄이 완성됐을 때만 읽어 주는 스크린리더용 영역 */
  let dlgLockToastAt = 0;
  function dialogueOpen() { const d = $("dialogue"); return !!d && !d.classList.contains("hidden"); }
  /* 대사 중 다른 UI를 눌러 연출이 사라지거나 모달이 겹치지 않게 막는다 */
  function dialogueLocked() {
    if (!dialogueOpen()) return false;
    if (Date.now() - dlgLockToastAt > 1600) { dlgLockToastAt = Date.now(); toast("대사를 먼저 넘겨 주세요 · 건너뛰기는 대사창 아래쪽 버튼"); }
    return true;
  }
  let endingShown = false;
  let saveDisabled = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  /* '한 번 더 누르면 지워짐' 예약 상태를 풀어 둔다 (창을 닫거나 9초가 지나면) */
  function disarmReset() {
    clearInterval(resetTick);
    clearTimeout(resetTimer);
    resetArmed = false;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  const tr = { timers: [] };
  /* 세 번 연속 오답 뒤 예약되는 잠금 — 퍼즐을 닫거나 맞히면 반드시 취소한다 */
  const briefLock = { timer: 0 };
  function cancelBriefLock() {
    if (briefLock.timer) { clearTimeout(briefLock.timer); briefLock.timer = 0; }
    const body = $("puzzleBody");
    if (!body) return;
    body.classList.remove("locked");
    body.querySelectorAll(".pz-lock").forEach((el) => el.remove());
    const card = body.closest(".modal-card");
    if (card) card.classList.remove("locked");
  }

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
  /* 글자를 치는 입력칸인지 — range 같은 칸은 가상 키보드를 띄우지 않으므로 그대로 둔다 */
  function opensKeyboard(el) {
    if (!el || el.tagName !== "INPUT") return false;
    const t = String(el.type || "text").toLowerCase();
    return t !== "range" && t !== "checkbox" && t !== "radio" && t !== "button" && t !== "submit" && t !== "file" && t !== "color" && t !== "hidden";
  }
  /* 터치 기기에서 키보드 조작 중이 아니면 글자 입력칸에 초점을 자동으로 옮기지 않는다 */
  function noAutoInputFocus() { return touchPrimary() && !kbMode; }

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
    if (saveDisabled) return; /* 진행 기록을 지운 직후에는 다시 쓰지 않는다 */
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
  function clearSave() {
    saveDisabled = true; /* 같은 창에서 pagehide 저장이 기록을 되살리지 않게 */
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ───────────────────────── 유틸 ───────────────────────── */
  /* ── 항해 시간 ──
     시작 시각만 저장하면 이어하기 때 자리를 비운 시간까지 더해진다.
     탭을 떠날 때 그 구간을 elapsed에 적립하고 현재 구간을 새로 시작한다. */
  function accrueClock(keepRunning) {
    if (!state.stageStartedAt) return;
    const delta = Math.max(0, Date.now() - state.stageStartedAt);
    if (!state.elapsedByStage) state.elapsedByStage = { 1: 0, 2: 0 };
    state.elapsedByStage[state.stage] = (state.elapsedByStage[state.stage] || 0) + delta;
    state.elapsed = state.elapsedByStage[1] + state.elapsedByStage[2];
    if (state.runStats && state.runStats.stages[state.stage]) state.runStats.stages[state.stage].ms += delta;
    state.stageStartedAt = keepRunning ? Date.now() : 0;
  }
  function startClock() { state.stageStartedAt = Date.now(); }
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
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, ms);
  }
  let modalReturnFocus = null; /* 모달을 열기 전 초점이 있던 자리 — 닫을 때 그 버튼으로 돌려놓는다 */
  /* 모달 안에서 Tab으로 이동할 수 있는 보이는 칸들 (초점 잠금·순환에 쓴다) */
  function modalFocusables(m) {
    return [...m.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
    );
  }
  function focusModalEl(el) {
    if (!el) return;
    setTimeout(() => {
      if (!el.isConnected || el.disabled) return;
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    }, 90);
  }
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 초점이 있던 버튼(단서·설정·장치 등)을 기억해 둔다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      modalReturnFocus = ae && ae !== document.body && !(ae.closest && ae.closest(".modal")) ? ae : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 장치(퍼즐)는 정답 보기에 초점을 두지 않는다 — Enter 한 번에 보기가 골라지면 안 된다.
       입력 칸이 있으면 그 칸, 없으면 카드 자체에 초점을 둔다. 그 밖의 창은 첫 버튼. */
    const card = m.querySelector(".modal-card");
    let focusable;
    if (focusOverride === false) focusable = null;
    else if (focusOverride && focusOverride.focus) focusable = focusOverride;
    else focusable = m.querySelector("input:not([disabled])");
    /* 격자 퍼즐은 점을 눌러 찍는 것이 기본이라, 첫 칸에 초점을 두면 휴대폰 자판이
       올라와 격자를 가린다. 이때는 카드에만 초점을 둔다. */
    if (focusable && m.id === "puzzleModal" && m.querySelector(".cg-stage")) focusable = null;
    /* 터치 기기에서 글자 입력칸(퍼즐·암호)에 초점을 두면 가상 키보드가 저절로 올라와
       지문·단서 칸을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다 */
    if (!(focusOverride && focusOverride.focus) && opensKeyboard(focusable) && noAutoInputFocus()) {
      focusable = card;
      if (card && !card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
    }
    if (!focusable && focusOverride !== false) {
      if (m.id === "puzzleModal") {
        focusable = card;
        if (card && !card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
      } else {
        focusable = m.querySelector("button:not(.close-x):not([disabled])");
      }
    }
    m.scrollTop = 0;
    if (card) card.scrollTop = 0;
    if (focusable) setTimeout(() => {
      try { focusable.focus({ preventScroll: true }); } catch (e) { focusable.focus(); }
      m.scrollTop = 0;
      if (card) card.scrollTop = 0;
    }, 90);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    if (el.id === "puzzleModal") { cancelBriefLock(); clearActions(); } /* 닫은 퍼즐에 예약된 잠금·조작 줄은 버린다 */
    /* 설정을 닫으면 '한 번 더 누르면 지워짐' 상태도 풀어 둔다 — 다시 열었을 때 예약 상태로 남지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    if (el.id === "explainModal") afterExplanationClosed();
    /* 모달을 닫으면 열기 전 초점 자리로 되돌린다 — 키보드로 놀 때 길을 잃지 않게.
       그 자리가 사라졌거나 다른 화면으로 넘어갔으면 초점을 옮기지 않는다 */
    if (!document.querySelector(".modal.open") && modalReturnFocus) {
      const back = modalReturnFocus;
      modalReturnFocus = null;
      setTimeout(() => {
        if (document.querySelector(".modal.open")) return;
        const sc = back.closest && back.closest(".screen");
        if (sc && !sc.classList.contains("active")) return;
        if (back.isConnected && !back.disabled && back.getClientRects().length && getComputedStyle(back).visibility !== "hidden") {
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
    line.textContent = substName(b.line);
    line.style.animation = "";
  }
  function toggleIntroSound() {
    intro.sound = !intro.sound;
    state.bgm = intro.sound;
    /* 끌 때 unlockAudio()로 BGM이 잠깐 새지 않게, 켤 때만 오디오를 연다 */
    if (state.bgm) Sound.unlockAudio();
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
    tr.running = true;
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
  }
  /* 2단계 입장 암호가 index.html 정적 표기에 남지 않게 — 화면은 언제나 data.js 값으로 맞춘다 */
  function syncPasswordText() {
    ["passwordCode", "showCodeBtn"].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = GAME.meta.password;
    });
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
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 못 다 그린 해도'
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
      /* 엔딩 다시 보기가 서는 3버튼 타이틀도 같은 높이 보정을 받는다 */
      const titleEl0 = $("screen-title");
      if (titleEl0) titleEl0.classList.toggle("has-continue", !!(eb && !eb.hidden));
      return;
    }
    if (eb) eb.hidden = true;
    const p = prog(target);
    const sd = stageData(target);
    const room = sd.rooms[Math.min(p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false;
    note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || "강태오"} · 자물쇠 ${solvedCount(target)}/${sd.rooms.length}`;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터와 겹치지 않게 한다 */
    const titleEl = $("screen-title");
    if (titleEl) titleEl.classList.add("has-continue");
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    accrueClock(false); /* 앞 단계 구간을 그 단계 몫으로 적립하고 넘어간다 */
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!state.runStats) state.runStats = blankRunStats();
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);
      const carryItems = n === 2 ? Object.assign({}, prog(1).items) : null;
      state.progress[n] = blankProgress();
      /* 1단계에서 챙긴 물건(항로도·나침반·원판)은 서사상 그대로 들고 2단계로 간다 */
      if (carryItems) state.progress[2].items = carryItems;
      /* 시간도 단계별로만 비운다 — 2단계 시작이 1단계 항해 시간을 지우지 않는다 */
      if (!state.elapsedByStage) state.elapsedByStage = { 1: 0, 2: 0 };
      state.elapsedByStage[n] = 0;
      state.elapsed = state.elapsedByStage[1] + state.elapsedByStage[2];
      /* 집계 규칙: 1단계 새 시작 = 새 여정(전부 비움). 일반 엔딩에서 이어 가는 2단계(opts.journey)는
         1단계 몫을 유지하고 2단계 몫만 비움. 타이틀·암호로 바로 들어가는 2단계는 그 판만 집계한다. */
      if (n === 1) {
        state.runStats = blankRunStats();
        state.runStats.included[1] = true;
      } else if (opts.journey) {
        state.runStats.stages[2] = { hints: 0, wrong: 0, ms: 0 };
        state.runStats.included[1] = true;
        state.runStats.included[2] = true;
      } else {
        state.runStats = blankRunStats();
        state.runStats.included[2] = true;
      }
      /* 함정 회고는 이번 여정 기준 — 1단계를 새로 시작하거나, 끝낸 2단계를 타이틀에서 다시 시작할 때 비운다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) state.traps = [];
    } else {
      state.runStats.included[n] = true;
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
    if (saved) hydrateState(saved); /* 정규화된 상태로 재개 — 부분 저장본에서도 크래시하지 않게 */
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      if (hasProgress(n) && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    if (!state.runStats) state.runStats = blankRunStats();
    state.runStats.included[target] = true;
    startClock(); /* 자리를 비운 시간은 항해 시간에 넣지 않는다 */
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
      fab.setAttribute("aria-label", "해설 다시 보기");
    } else {
      fab.classList.remove("solved");
      const g = gateState(room);
      fab.classList.toggle("locked", !g.ready);
      if (g.ready) {
        $("puzzleFabText").textContent = "장치 열기";
        fab.setAttribute("aria-label", "장치 열기");
      } else {
          /* 상단 💡 '단서'(힌트)와 이름이 겹치지 않게 '조사'로 부른다 */
        $("puzzleFabText").textContent = `조사 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `현장 조사 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 장치를 열려면 남은 곳을 살펴보세요`);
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
      const usable = !!(h.need && !prog().found[h.id] && state.heldItem === h.need && hasItem(h.need));
      btn.className = "hotspot" + (prog().found[h.id] ? " done" : "") + (need.includes(h.id) ? " need" : "")
        + (locked ? " locked" : "") + (usable ? " usable" : "");
      btn.style.left = (ir ? ir.x + h.x / 100 * ir.w : h.x / 100 * box.clientWidth) + "px";
      btn.style.top = (ir ? ir.y + h.y / 100 * ir.h : h.y / 100 * box.clientHeight) + "px";
      btn.dataset.px = h.x;
      btn.dataset.py = h.y;
      btn.dataset.id = h.id;
      btn.setAttribute("aria-label", substName(h.label));
      btn.innerHTML = `<span class="ico">${h.icon}</span><span class="tag">${esc(substName(h.label))}</span>`;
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
      const min = shortLand ? 104 : window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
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
      /* 16:9 장면을 세로 화면에 다 담으면 아래가 비므로, 남는 높이를 위아래로 나눠
         장면을 대사창 바로 위가 아니라 화면 가운데에 둔다 (주변은 흐린 방 배경이 채운다). */
      const slack = Math.max(0, avail - h);
      rect = { x: side, y: Math.round(top + slack * 0.45), w: fw, h };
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
    /* 이미 놓인 핫스팟 — 같은 자리로 밀려 두 버튼이 겹치지 않게 따로 띄운다 */
    const placedRects = [];

    const overlapArea = (r, list) => {
      let sum = 0;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
        const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
        if (ox > 0 && oy > 0) sum += ox * oy;
      }
      return sum;
    };
    const inStage = (r) => r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2;

    /* 버튼 자리를 고를 때 그 라벨(아래·위·오른쪽·왼쪽)이 놓일 자리까지 미리 본다.
       버튼은 장애물만 피해 밀리는데, 라벨 자리가 남지 않는 곳(예: 소지품 오른쪽 끝)으로 밀리면
       라벨이 소지품이나 옆 버튼을 덮는다 — 그래서 같은 장애물에서 벗어나는 자리 중
       라벨까지 깨끗하게 놓이는 쪽을 먼저 고른다. */
    const labelFit = (cx, cy, w, h, tagW, tagH, ownIdx) => {
      if (!tagW || !tagH) return 0;
      const L = [
        { x: cx - tagW / 2, y: cy + h / 2 + 8, w: tagW, h: tagH },
        { x: cx - tagW / 2, y: cy - h / 2 - 8 - tagH, w: tagW, h: tagH },
        { x: cx + w / 2 + 8, y: cy - tagH / 2, w: tagW, h: tagH },
        { x: cx - w / 2 - 8 - tagW, y: cy - tagH / 2, w: tagW, h: tagH }
      ];
      let bestLf = Infinity;
      for (let i = 0; i < L.length; i++) {
        const r = L[i];
        if (!inStage(r)) continue;
        let a = overlapArea(r, tagObs);
        for (let j = 0; j < placedRects.length; j++) if (j !== ownIdx) a += overlapArea(r, [placedRects[j]]) * 4;
        if (a < bestLf) bestLf = a;
        if (bestLf === 0) break;
      }
      return bestLf;
    };

    const items = [];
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
         "가장 빨리 벗어나면서 가장 적게 움직이는" 자리를 고른다.
         같은 장애물에서 벗어나는 자리가 여럿이면 라벨 자리까지 깨끗한 쪽을 먼저 고른다. */
      let best = { x: cx, y: cy, a: areaAt(cx, cy), lf: labelFit(cx, cy, w, h, tagW, tagH, placedRects.length) };
      for (let step = 0; step < 4 && best.a > 0; step++) {
        const r = { x: best.x - w / 2, y: best.y - h / 2, w, h };
        const cands = [];
        const push = (tx, ty) => {
          const x = limX(tx), y = limY(ty);
          cands.push({ x, y, a: areaAt(x, y), lf: labelFit(x, y, w, h, tagW, tagH, placedRects.length), d: Math.abs(x - best.x) + Math.abs(y - best.y) * 1.2 });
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
        cands.sort((a, b) => (a.a - b.a) || (a.lf - b.lf) || (a.d - b.d));
        if (cands[0].a >= best.a) break;
        best = cands[0];
      }
      /* 원래 자리에서 80px 넘게 밀렸는데 겹침 0인 자리가 나왔으면, 원래 자리 주변을 조밀하게 훑어
         겹침 0이면서 더 가까운 자리가 있으면 그 자리를 쓴다 — 라벨이 놓일 틈도 함께 넓어진다 */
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
         비어 있는 자리를 12px 간격으로 조밀하게 훑어 가장 덜 겹치는 자리를 고른다 */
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
      const nx0 = Math.round(best.x), ny0 = Math.round(best.y);
      let nx = nx0, ny = ny0;
      const sep = Math.max(18, Math.round(w * 0.5));
      const collides = (x, y) => placedRects.some((r) => rectsOverlap({ x: x - w / 2 - 4, y: y - h / 2 - 4, w: w + 8, h: h + 8 }, r));
      if (placedRects.length && collides(nx, ny)) {
        const cands = [];
        for (let ring = 1; ring <= 5; ring++) {
          [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
            const x = limX(nx0 + dx * sep * ring);
            const y = limY(ny0 + dy * sep * ring);
            if (x === nx0 && y === ny0) return;
            cands.push({ x, y, hit: collides(x, y) ? 1 : 0, a: areaAt(x, y), lf: labelFit(x, y, w, h, tagW, tagH, placedRects.length), d: Math.abs(x - nx0) + Math.abs(y - ny0) });
          });
        }
        cands.sort((a, b) => (a.hit - b.hit) || (a.a - b.a) || (a.lf - b.lf) || (a.d - b.d));
        if (cands.length) { nx = Math.round(cands[0].x); ny = Math.round(cands[0].y); }
      }
      /* 놓은 버튼도 다음 버튼에게는 장애물이다 — 낮은 가로 화면에서 두 물건이 포개지지 않게 */
      obs.push({ x: nx - w / 2 - 2, y: ny - h / 2 - 2, w: w + 4, h: h + 4 });
      placedRects.push({ x: nx - w / 2, y: ny - h / 2, w, h });
      btn.style.left = nx + "px";
      btn.style.top = ny + "px";
      items.push({ btn, tag, tagW, tagH, nx, ny, w, h });
    });

    /* 라벨 위치 — 네 자리(아래·위·오른쪽·왼쪽)를 기준으로 하고, 다른 UI·다른 핫스팟 버튼·먼저 놓인
       라벨과 겹치면 네 자리 각각을 가로·세로·대각으로 ±120px 밀어(--tag-dx/--tag-dy) 겹침 0 인
       자리를 찾는다. 라벨이 다른 물건 위에 얹히면 그 라벨을 누를 때 엉뚱한 물건이 열린다. */
    const PAD = 4;
    const padR = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + PAD * 2, h: r.h + PAD * 2 });
    const baseObs = tagObs.map(padR);
    const SHIFTS = [];
    for (let s = 3; s <= 120; s += 3) { SHIFTS.push(s); SHIFTS.push(-s); }
    const inView = (r) => r.x >= 1 && r.x + r.w <= W - 1 && r.y >= 1 && r.y + r.h <= H - 1;
    items.forEach((it, idx) => {
      const { btn, tagW, tagH, nx, ny, w, h } = it;
      if (!tagW || !tagH) {
        btn.classList.remove("tag-up", "tag-right", "tag-left");
        btn.style.removeProperty("--tag-dx"); btn.style.removeProperty("--tag-dy");
        return;
      }
      const avoid = baseObs.concat(placedRects.filter((_, j) => j !== idx).map(padR));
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
      /* 기준 자리 — CSS 배치(버튼 테두리 1px·간격 8px·보일 때 ±2px 이동)를 그대로 계산한다 */
      const raw = [
        { cls: "", base: { x: nx - tagW / 2, y: ny + h / 2 + 7 }, sx: 0, sy: 2, axis: "x" },
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 7 - tagH }, sx: 0, sy: -2, axis: "x" },
        { cls: "tag-right", base: { x: nx + w / 2 + 7, y: ny - tagH / 2 - 0.5 }, sx: 2, sy: 0, axis: "y" },
        { cls: "tag-left", base: { x: nx - w / 2 - 7 - tagW, y: ny - tagH / 2 - 0.5 }, sx: -2, sy: 0, axis: "y" }
      ];
      const clampX = (x) => Math.max(1, Math.min(W - 1 - tagW, x));
      const clampY = (y) => Math.max(1, Math.min(H - 1 - tagH, y));
      const cands = raw.map((c) => ({
        cls: c.cls, base: c.base, sx: c.sx, sy: c.sy,
        x: c.axis === "x" ? clampX(c.base.x) : c.base.x,
        y: c.axis === "y" ? clampY(c.base.y) : c.base.y
      }));
      let pick = null;
      const consider = (c, dx, dy, force) => {
        const r = { x: c.x + dx + c.sx, y: c.y + dy + c.sy, w: tagW, h: tagH };
        const inside = inView(r);
        if (!inside && !force) return;
        const a = inside ? area({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }) : 1e9;
        const d = Math.abs(dx) + Math.abs(dy);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { cls: c.cls, base: c.base, x: c.x, y: c.y, dx, dy, r, a, d };
      };
      cands.forEach((c) => consider(c, 0, 0, true));
      if (pick.a > 0) {
        cands.forEach((c) => SHIFTS.forEach((s) => { consider(c, s, 0, false); consider(c, 0, s, false); }));
        if (pick.a > 0) {
          cands.forEach((c) => SHIFTS.forEach((sx) => SHIFTS.forEach((sy) => {
            if (Math.abs(sx) === Math.abs(sy)) consider(c, sx, sy, false);
          })));
        }
      }
      ["tag-up", "tag-right", "tag-left"].forEach((m) => btn.classList.toggle(m, pick.cls === m));
      const tdx = Math.round(pick.x + pick.dx - pick.base.x);
      const tdy = Math.round(pick.y + pick.dy - pick.base.y);
      if (tdx) btn.style.setProperty("--tag-dx", tdx + "px"); else btn.style.removeProperty("--tag-dx");
      if (tdy) btn.style.setProperty("--tag-dy", tdy + "px"); else btn.style.removeProperty("--tag-dy");
      /* 놓은 라벨도 다음 라벨의 장애물로 남긴다 — 좁은 화면에서 글자가 겹치지 않게 */
      baseObs.push(padR(pick.r));
    });
  }
  function progressFound(id) { return !!prog().found[id]; }

  /* ─────────────────────── 소지품 — 방에서 찾은 도구를 손에 쥔다 ─────────────────────── */
  function itemDef(id) {
    const it = (GAME.items && GAME.items[id]) || null;
    if (!it) return { name: id, short: id, icon: "◆", desc: "" };
    return Object.assign({}, it, { name: substName(it.name), short: substName(it.short || it.name), desc: substName(it.desc || "") });
  }
  /* 받침에 따라 조사를 고른다 — "등잔을" / "카드를" / "책갈피가" */
  function josa(word, withBatchim, without) {
    const s = String(word || "");
    /* 『항로도』처럼 닫는 괄호가 붙어 있으면 괄호 앞 글자로 받침을 본다 — "『젖은 항로도』가" */
    const t = s.replace(/[\s』」\])]+$/, "");
    const c = t.charCodeAt(t.length - 1);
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
    if (dialogueLocked()) return;
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    /* 모바일에서는 소지품 설명 칸(inv-desc)이 숨겨져 있다 — 손에 들 때 이름·설명·사용 안내를
       알림으로 보여 준다 (데스크톱은 inv-desc가 그대로 보인다) */
    if (state.heldItem === id && window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
      const d = itemDef(id);
      toast(`${d.name} — ${d.desc} 필요한 곳을 누르면 자동으로 꺼내 씁니다.`, "", 4800);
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
    if ($("invDesc")) $("invDesc").textContent = state.heldItem
      ? (itemDef(state.heldItem).desc || "") + " 필요한 곳을 누르면 자동으로 꺼내 씁니다."
      : (ids.length ? "필요한 곳을 누르면 소지품에서 자동으로 꺼내 씁니다." : "");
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

  function onHotspot(room, h, btn) {
    if (dialogueLocked()) return;
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 곳 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "taeo", text: "지금은 열리지 않습니다. 다른 것부터 찾아보죠." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    if (h.need && state.heldItem !== h.need) {
      /* 도구를 가지고만 있고 손에 들지 않았으면 자동으로 꺼내 든다 — 소지품을 먼저 눌러야 하는 걸 모르는 학생이 막히지 않게 */
      state.heldItem = h.need;
      renderInventory(h.need);
      save();
    }
    if (h.need) useItemFx(h.need);

    const fresh = !progressFound(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) { btn.classList.add("done"); btn.classList.remove("usable"); }
    if (fresh && h.found) {
      const key = clueIds(room).includes(h.id);
      toast((key ? "핵심 단서 기록 · " : "단서 기록 · ") + substName(h.found), key ? "clue" : "");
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

    /* 열쇠 조각 4 — 1단계를 끝내면 1, 일반 엔딩에서 2, 아래 해도에서 3, 진엔딩에서 4 */
    const fragTotal = 4;
    const fragNow = state.stage === 1
      ? (n >= total ? 1 : 0) + (prog(1).endingSeen ? 1 : 0)
      : 2 + (stageComplete(2) ? 1 : 0) + (prog(2).endingSeen ? 1 : 0);
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${Math.min(fragNow, fragTotal)}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", "열쇠 조각");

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
    if (dialogueLocked()) return;
    if (tr.running) return; /* 전환 연출 중 화살표 연타로 두 칸씩 이동하지 않게 */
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
  /* 반신 그림은 미리 받아 둔 뒤에만 건다 — 줄이 빨리 넘어갈 때 앞 인물 요청이 취소되어
     그림이 잠깐 비거나(ERR_ABORTED) 엉뚱한 사람이 남는 일을 막는다. */
  const bustCache = new Map();
  function loadBust(url, done) {
    const state = bustCache.get(url);
    if (state === "ok") { done(); return; }
    if (state === "loading" || state === "error") return;
    bustCache.set(url, "loading");
    const pre = new Image();
    pre.onload = () => { bustCache.set(url, "ok"); done(); };
    pre.onerror = () => { bustCache.set(url, "error"); };
    pre.src = url;
  }
  function portraitFor(who) {
    const wrap = $("standing");
    const img = $("standingImg");
    if (!wrap || !img) return;
    const ch = GAME.characters[who];
    if (!ch || !ch.bust) {
      /* 나레이션 동안에는 마지막 인물을 그대로 둔다. 반신이 없는 인물(채원·전파)이
         말할 때는 앞 인물의 반신이 남아 엉뚱한 사람이 말하는 것처럼 보이지 않게 내린다. */
      if (who !== "narr") wrap.classList.remove("on");
      return;
    }
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.alt = ch.name + " 반신";
      loadBust(ch.bust, () => { if (img.dataset.who === who) img.src = ch.bust; });
    }
    /* 얼굴 크기가 인물마다 달라서, 상반신 클로즈업은 조금 줄여 세운다 */
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    wrap.classList.add("on");
    wrap.dataset.who = who;
  }
  function nameFor(line) {
    if (line.who === "you") return state.name || "나";
    if (line.who === "taeo") return playerName() || "강태오";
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
    relayout();
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
    const stg = $("stage");
    if (stg) stg.classList.remove("dlg-locked");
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
    dialogueState.replay = !!opts.replay;
    showDialogueBox();
    nextLine();
  }
  function nextLine() {
    if (!dialogueState.queue.length) { finishDialogue(); return; }
    const line = dialogueState.queue.shift();
    $("dlgName").textContent = nameFor(line);
    $("dlgRole").textContent = substName(roleFor(line));
    $("dialogue").className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    dialogueState.currentName = nameFor(line);
    const text = substName(line.text || "");
    if (!dialogueState.replay) {
      dialogueState.log.push({ name: dialogueState.currentName, text });
      if (dialogueState.log.length > 240) dialogueState.log.splice(0, dialogueState.log.length - 240);
    }
    typeLine(text);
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
        if (dlgLive) dlgLive.textContent = dialogueState.currentName + " " + text;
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
      if (dlgLive) dlgLive.textContent = dialogueState.currentName + " " + (dialogueState.currentText || "");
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
  /* 대사 건너뛰기 — 남은 줄을 버리되 뒤에 이어질 동작(해설·퍼즐 열기 등)은 그대로 실행한다 */
  function skipDialogue() {
    if (!dialogueOpen()) return;
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    dialogueState.queue = [];
    finishDialogue();
  }
  let dlgLogEl = null;
  let dlgLogReturnFocus = null;
  function closeDialogueLog() {
    if (dlgLogEl) { dlgLogEl.remove(); dlgLogEl = null; }
    if (dlgLogReturnFocus && dlgLogReturnFocus.isConnected) {
      try { dlgLogReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    dlgLogReturnFocus = null;
  }
  function openDialogueLog() {
    closeDialogueLog();
    dlgLogReturnFocus = document.activeElement;
    const wrap = document.createElement("div");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "대화 로그");
    wrap.style.cssText = "position:fixed;inset:0;z-index:120;background:rgba(2,8,10,.72);display:flex;align-items:center;justify-content:center;padding:18px";
    const card = document.createElement("div");
    card.style.cssText = "max-width:560px;width:100%;max-height:82vh;display:flex;flex-direction:column;background:#0b1a1e;color:#e8f2f0;border:1px solid rgba(255,255,255,.22);border-radius:14px;padding:16px 18px;box-shadow:0 18px 50px rgba(0,0,0,.5)";
    const head = document.createElement("div");
    head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px";
    head.innerHTML = "<b>대화 로그</b>";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "닫기 (Esc)";
    close.style.cssText = "background:transparent;color:inherit;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:6px 14px;cursor:pointer";
    close.addEventListener("click", closeDialogueLog);
    head.appendChild(close);
    const list = document.createElement("div");
    list.style.cssText = "overflow-y:auto;line-height:1.65;font-size:15px";
    list.innerHTML = dialogueState.log.length
      ? dialogueState.log.map((e) => `<p style="margin:0 0 10px"><b>${esc(e.name)}</b><br>${esc(e.text)}</p>`).join("")
      : "<p>아직 기록된 대사가 없습니다.</p>";
    card.appendChild(head);
    card.appendChild(list);
    wrap.appendChild(card);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) closeDialogueLog(); });
    document.body.appendChild(wrap);
    dlgLogEl = wrap;
    list.scrollTop = list.scrollHeight;
    setTimeout(() => { try { close.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  /* 대사창 도구(건너뛰기·로그)와 스크린리더 영역을 엔진에서 동적 생성한다 (index.html 무수정) */
  function ensureDialogueTools() {
    const dlg = $("dialogue");
    if (!dlg || dlg.querySelector(".dlg-tools")) return;
    dlg.removeAttribute("role"); /* 안에 버튼이 있어 role=button 중첩을 피한다 */
    dlg.setAttribute("aria-label", "대화");
    const tools = document.createElement("div");
    tools.className = "dlg-tools";
    const mk = (label, title, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dlg-tool";
      b.textContent = label;
      b.title = title;
      b.setAttribute("aria-label", title);
      b.addEventListener("click", (e) => { e.stopPropagation(); Sound.sfx.click(); fn(); });
      b.addEventListener("keydown", (e) => e.stopPropagation());
      return b;
    };
    tools.appendChild(mk("로그", "이전 대사 다시 보기 (L)", openDialogueLog));
    tools.appendChild(mk("건너뛰기 »", "남은 대사 건너뛰기 (S)", skipDialogue));
    /* 도구 버튼은 대사창 아래 줄(.dlg-foot)에 둔다 — CSS의 .dlg-tool이 터치 44px 높이를 보장하고,
       화자 이름줄·대사 첫 줄 위에 겹치지 않는다 */
    const foot = dlg.querySelector(".dlg-foot");
    if (foot) foot.insertBefore(tools, foot.firstChild); else dlg.appendChild(tools);
    dlgLive = document.createElement("span");
    dlgLive.setAttribute("aria-live", "polite");
    dlgLive.setAttribute("aria-atomic", "true");
    dlgLive.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
    dlg.appendChild(dlgLive);
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = who === "taeo" ? (playerName() || "강태오") : (ch ? substName(ch.name) : "서고의 목소리");
    const img = ch ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(substName(text))}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(":scope > .fb");
    if (el) el.remove();
    container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
    const fb = container.querySelector(":scope > .fb");
    if (fb) fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /* 시트가 길어 입력 칸이 화면 밖으로 밀렸을 때, 그 칸이 보이는 자리로 카드를 스크롤한다 */
  /* 제출·조작 줄을 시트 바닥 고정 영역으로 옮긴다.
     시트(#puzzleBody)가 길어도 '검산하기'가 화면 밖으로 밀리지 않는다. */
  function mountActions() {
    const body = $("puzzleBody");
    if (!body) return;
    const card = body.closest(".modal-card");
    if (!card) return;
    let foot = card.querySelector(".puzzle-footer");
    if (!foot) {
      foot = document.createElement("div");
      foot.className = "puzzle-footer";
      card.appendChild(foot);
    }
    const row = body.querySelector(".puzzle-actions, .cg-controls");
    if (!row) return;
    if (row.parentElement !== foot) { foot.innerHTML = ""; foot.appendChild(row); }
  }
  function clearActions() {
    const card = document.querySelector("#puzzleModal .modal-card");
    const foot = card && card.querySelector(".puzzle-footer");
    if (foot) foot.innerHTML = "";
  }
  /* 제출 버튼이 시트 아래로 밀렸을 때 그 줄이 보이게 시트를 내린다 —
     짧은 화면(844×390 등)에서 '검산하기'가 화면 밖에 있어 누를 수 없는 일을 막는다. */
  function revealPrimaryAction(root) {
    const card = document.querySelector("#puzzleModal .modal-card");
    if (!card || !root) return;
    const scroller = root.scrollHeight > root.clientHeight + 4 ? root : card;
    const btn = card.querySelector(".puzzle-footer .btn-primary");
    if (!btn) return;
    const cr = scroller.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    if (br.top >= cr.top && br.bottom <= cr.bottom - 4) return;
    scroller.scrollTo({ top: scroller.scrollTop + (br.bottom - cr.bottom) + 12, behavior: "smooth" });
  }
  function revealPuzzleInputs(root) {
    if (!root || !root.querySelectorAll) return;
    const inps = Array.prototype.slice.call(root.querySelectorAll("input[data-key]"));
    if (!inps.length) return;
    const card = inps[0].closest(".modal-card");
    if (!card) { inps[0].scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    /* 퍼즐 시트에서 실제로 스크롤되는 것은 #puzzleBody다 */
    const body = inps[0].closest(".puzzle-body");
    const scroller = body && body.scrollHeight > body.clientHeight + 4 ? body : card;
    const cr = scroller.getBoundingClientRect();
    /* 아직 보이지 않는 첫 입력 칸을 기준으로 스크롤한다 */
    const inp = inps.find((i) => {
      const r = i.getBoundingClientRect();
      return r.bottom > cr.bottom - 12 || r.top < cr.top + 12;
    });
    if (!inp) return;
    const ir = inp.getBoundingClientRect();
    scroller.scrollTo({ top: scroller.scrollTop + (ir.top - cr.top) - 24, behavior: "smooth" });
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
    if (state.runStats && state.runStats.stages[state.stage]) state.runStats.stages[state.stage].wrong += 1;
    const p = prog();
    p.wrong[room.id] = (p.wrong[room.id] || 0) + 1;
    /* 같은 방에서 세 번 연속 틀리면 잠깐 잠근다 — 아무 수나 넣어 넘기는 것을 막되, 길게 잠기지는 않게 */
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = (p.wrongStreak[room.id] || 0) + 1;
    const hot = p.wrongStreak[room.id] >= 3;
    if (hot) p.wrongStreak[room.id] = 0;
    save();
    if (hot) {
      cancelBriefLock(); /* 세 번째 오답을 세는 사이 앞서 예약한 잠금과 겹치지 않게 */
      briefLock.timer = setTimeout(() => { briefLock.timer = 0; lockBriefly($("puzzleBody")); }, 1400);
    }
  }
  function resetStreak(room) {
    if (!room) return;
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    cancelBriefLock(); /* 맞힌 뒤에 예약된 잠금이 뒤늦게 걸리는 일을 막는다 */
  }
  /* 연속 오답 잠금 — 4초 뒤에 스스로 풀린다 */
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (!$("puzzleModal").classList.contains("open")) return; /* 이미 닫힌 퍼즐을 잠그지 않는다 */
    if (bodyEl.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = '<div class="pz-lock-box"><b>잠깐 멈춘다</b>'
      + '<span>같은 자리에서 세 번 틀렸다. <em>4</em>초 뒤에 다시 열린다.</span></div>';
    bodyEl.appendChild(wrap);
    bodyEl.classList.add("locked");
    const card = bodyEl.closest(".modal-card");
    if (card) card.classList.add("locked");
    const em = wrap.querySelector("em");
    let left = 4;
    const t = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      /* 퍼즐을 닫아 잠금판이 사라졌어도 시계는 멈춘다 */
      if (left <= 0 || !wrap.isConnected) {
        clearInterval(t); wrap.remove(); bodyEl.classList.remove("locked");
        if (card) card.classList.remove("locked");
      }
    }, 1000);
  }
  /* 잠금 중 입력 차단 — .locked는 포인터만 막으므로 키보드 Enter로 버튼이 눌리는 길을 캡처 단계에서 막는다 */
  function bindLockGuard() {
    const card = document.querySelector("#puzzleModal .modal-card");
    if (!card) return;
    card.addEventListener("click", (e) => {
      if (!card.classList.contains("locked")) return;
      /* 닫기(X)는 잠금 중에도 눌리게 둔다 — Esc로는 닫히는데 X만 먹통이면 고장으로 보인다 */
      if (e.target && e.target.closest && e.target.closest(".close-x")) return;
      e.preventDefault(); e.stopPropagation();
    }, true);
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
    if (dialogueLocked()) return;
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    cancelBriefLock(); /* 앞 퍼즐에서 예약된 잠금이 남아 새 퍼즐을 막지 않게 */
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
        : [{ who: "taeo", text: "아직 주변을 다 살펴보지 않았습니다. 단서부터 확인하죠." }]);
      updateFab(room);
      return;
    }
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "ARCHIVE DEVICE";
    $("puzzleIcon").textContent = pz.icon || "◈";
    const body = $("puzzleBody");
    body.innerHTML = "";
    /* 앞 퍼즐에서 내려 둔 스크롤이 남지 않게 맨 위부터 연다 — 남아 있으면 지문과 단서판이
       잘린 채 시작하고, 아래의 자동 스크롤(읽기 줄 맞춤)도 이미 지나쳐 동작하지 않는다 */
    body.scrollTop = 0;
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(substName(pz.lead || ""))}`;
    body.appendChild(lead);

    /* 현장에서 확인한 핵심 단서를 장치 앞에서 다시 볼 수 있게 모아 두기 */
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      const board = document.createElement("div");
      board.className = "clue-board";
      board.innerHTML = `<div class="cb-head">현장에서 확인한 단서<span>${foundClues.length}</span></div>`
        + foundClues.map((h) => `<div class="cb-item"><b>${esc(substName(h.label))}</b><span>${esc(substName(h.found || ""))}</span></div>`).join("");
      body.appendChild(board);
    }

    const render = {
      choice: renderChoice,
      fields: renderFields,
      multi: renderMulti,
      coordgrid: renderCoordGrid,
      graphmatch: renderGraphMatch,
      graphread: renderGraphRead,
      final: renderFinal,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 장치는 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
    render(body, pz, room, () => completePuzzle(room));
    mountActions();
    openModal("puzzleModal");
    /* 좌표 읽기 줄(.cg-read/.gr-read)은 CSS로 시트 바닥에 붙여 두었다(sticky) — 스크롤을
       어디에 두든 읽힌 좌표가 늘 보인다. 그래서 열 때 자동으로 스크롤하지 않고 지문·단서판이
       있는 맨 위부터 차례로 읽게 한다(자동 스크롤이 지문·단서판의 첫 줄을 반토막 내던 문제). */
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
    q.textContent = substName(pz.prompt);
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list";
    body.appendChild(list);
    let answered = false;
    pz.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(substName(opt.text))}</span>`;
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
      wrap.innerHTML = `<span>${esc(substName(f.label))}</span>`;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = f.decimal || decimalAllowed ? "decimal" : "numeric";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = (f.width || 6) + 3; /* 분수(12/5)까지 들어가게 여유 */
      /* placeholder 기본값이 정답 숫자와 같으면 답이 새므로 일반 문구로 바꾼다 */
      input.placeholder = f.ph && parseNum(f.ph) !== f.answer ? f.ph : "숫자만";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", substName(f.label));
      input.addEventListener("input", () => {
        /* 소수·분수는 어느 칸에서나 받아 둔다 — 안내문의 '분수는 3/4처럼'과 parseNum(12.0·3/4 읽기)에 맞춘다 */
        input.value = cleanNumText(input.value, true);
        clearFeedback();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        /* 제출 버튼은 mountActions()가 시트 바닥(#puzzle-footer)으로 옮겨 두었다 —
           container 안에서만 찾으면 Enter가 먹통이 된다 */
        const card = input.closest(".modal-card");
        const b = card && card.querySelector(".puzzle-footer .btn-primary, .puzzle-actions .btn-primary");
        if (b && !b.disabled) b.click();
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    /* 입력 형식 안내 — 무엇을 어떻게 적는지 칸 옆에서 바로 보이게 */
    const guide = document.createElement("div");
    guide.className = "input-guide";
    guide.textContent = "숫자만 적으세요 · 단위(살·시간·칸·장·노트·눈금)는 빼고 · 분수는 3/4처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각·유니코드 숫자 기호를 일반 기호로 바꾼다.
     빼기표(－ U+FF0D 포함)와 분수 슬래시(／ U+FF0F·⁄ U+2044)를 그냥 지우면
     −4가 +4로, 3／4가 34로 바뀌어 오답이 되므로 먼저 같은 기호로 바꾼다. */
  const NUM_CHAR_MAP = [
    [/[\u2212\u2013\u2014\uFF0D\uFE63\u2010\u2011]/g, "-"],
    [/[\uFF0F\u2044\u2215]/g, "/"],
    [/[\uFF0B\uFE62]/g, "+"],
    [/[\uFF0E\u3002]/g, "."],
    [/[\uFF10-\uFF19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)],
  ];
  function normalizeNumChars(raw) {
    let v = String(raw == null ? "" : raw);
    for (const [re, rep] of NUM_CHAR_MAP) v = v.replace(re, rep);
    return v;
  }
  function cleanNumText(raw, decimalAllowed) {
    let v = normalizeNumChars(raw);
    v = v.replace(decimalAllowed ? /[^0-9.\-\/]/g : /[^0-9\-\/]/g, "");
    const neg = v.trim().startsWith("-") || /-$/.test(v.trim()); /* 4- 처럼 뒤에 붙인 빼기표도 받는다 */
    v = v.replace(/-/g, "");
    const parts = v.split("/");
    if (parts.length > 2) v = parts[0] + "/" + parts.slice(1).join("");
    return (neg ? "-" : "") + v;
  }
  /* 적힌 값을 수로 읽는다 — "12", "-3", "3/4"(=0.75), "6/2"(=3), "１２" */
  function parseNum(v) {
    if (v == null) return NaN;
    const s = normalizeNumChars(String(v)).trim()
      .replace(/[,\s]/g, "");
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
      let v = normalizeNumChars(i.value).trim();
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
  /* 짚은 칸을 바로 잡아 준다 — 오답 뒤에 입력칸을 찾아 헤매지 않고, 한 번 치면 덮어써진다 */
  /* 짚은 칸에 0.75초 적색 테두리 — 커서가 어디로 갔는지 눈으로도 보이게 */
  function flashField(inp) {
    if (!inp) return;
    clearTimeout(inp._flashTimer); /* 앞선 표시의 타이머가 새 표시를 지우지 않게 */
    inp.classList.remove("wrong-flash");
    void inp.offsetWidth;
    inp.classList.add("wrong-flash");
    inp._flashTimer = setTimeout(() => inp.classList.remove("wrong-flash"), 750);
  }
  /* 오답으로 고른 보기를 1.4초 붉게 표시한다 (선택은 곧 풀린다) */
  function markOptBad(btn, list) {
    if (!btn) return;
    btn.classList.add("bad");
    const m = btn.querySelector(".opt-mark");
    if (m) m.textContent = "×";
    setTimeout(() => {
      if (btn.classList.contains("correct")) return;
      btn.classList.remove("bad");
      if (m) m.textContent = "◇";
    }, 1400);
  }
  /* 고르지 않은 목록을 1초 금빛으로 감싼다 */
  function flashAttention(el) {
    if (!el) return;
    el.classList.remove("attn");
    void el.offsetWidth;
    el.classList.add("attn");
    setTimeout(() => el.classList.remove("attn"), 1100);
  }
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = container.querySelector(`input[data-key="${f.key}"]`);
    if (!inp) return;
    /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않고, 짚은 칸만 표시한다 */
    if (noAutoInputFocus()) { flashField(inp); return; }
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
    flashField(inp);
  }
  /* 값이 비어 있는 칸으로 커서를 옮긴다 — 어느 칸이 비었는지 찾아 헤매지 않게 */
  function focusEmptyField(container) {
    const inps = [...container.querySelectorAll("input[data-key]")];
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    if (!empty) return;
    if (noAutoInputFocus()) { flashField(empty); return; }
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
        setFeedback(body, "jeongho", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        focusEmptyField(body);
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, body); focusWrongField(body, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "jeongho", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, body);
        focusWrongField(body, pz.fields, vals);
        return;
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
      lead.textContent = substName(step.lead);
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
            setFeedback(fbBox, "jeongho", "빈칸을 채워.");
            focusEmptyField(stepWrap);
            return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(stepWrap, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            return;
          }
          good();
          resetStreak(room);
          markStep(idx, true);
          btn.disabled = true; /* 380ms 뒤 다음 단계로 넘어가기 전에 두 번 눌러 한 단계를 건너뛰지 않게 */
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
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(substName(opt.text))}</span>`;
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
              if (wrongBusy) return; /* 연타해도 오답은 한 번만 센다 */
              wrongBusy = true;
              b.classList.add("bad");
              b.querySelector(".opt-mark").textContent = "×";
              bad(room, opt.who, opt.feedback, fbBox);
              setTimeout(() => {
                wrongBusy = false;
                b.classList.remove("bad");
                b.querySelector(".opt-mark").textContent = "◇";
              }, 1400);
            }
          });
          list.appendChild(b);
        });
        /* 키보드로 골랐으면 다음 문제의 첫 선택지로 초점을 넘긴다 */
        if (focusNew && kbMode) focusModalEl(list.querySelector(".opt"));
      }
      mountActions();
    }
    renderStep(false);
  }

  /* ───────────────────────── 퍼즐: final ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    let relation = null;
    let relationList = null;
    if (pz.pick) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = substName(pz.pick.prompt);
      body.appendChild(q);
      relationList = document.createElement("div");
      relationList.className = "opt-list relation-list";
      body.appendChild(relationList);
      pz.pick.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt relation-opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span class="rel-text">${esc(substName(opt.text))}</span>`;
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
    q.textContent = substName(pz.line.prompt);
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    let pickedBtn = null;
    pz.line.options.forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt line-opt";
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(substName(opt.text))}</span>`;
      b.addEventListener("click", () => {
        if (writerPicked) return;
        list.querySelectorAll(".opt").forEach((x) => { x.classList.remove("picked"); x.classList.remove("bad"); });
        b.classList.add("picked");
        b.querySelector(".opt-mark").textContent = "◇";
        picked = opt;
        pickedBtn = b;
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
          setFeedback(fbBox, "jeongho", "관계를 먼저 골라. 셋 중 하나야.");
          return;
        }
        if (!relation.ok) {
          bad(room, relation.who, relation.feedback, fbBox);
          markOptBad(relationList.querySelector(".opt.picked"), relationList);
          relationList.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
          relation = null;
          return;
        }
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        /* 칸 수는 방마다 다르다 — 마지막 자물쇠는 값 칸이 하나뿐인 방도 있다 */
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongho", pz.fields.length > 1 ? "값부터. 빈 칸을 다 채워." : "값부터. 빈 칸을 채워.");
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
        setFeedback(fbBox, "jeongho", "아래에서 마지막에 남길 말을 아직 고르지 않았어.");
        flashAttention(list);
        try { list.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
        return;
      }
      if (!picked.ok) {
        bad(room, picked.who, picked.feedback, fbBox);
        markOptBad(pickedBtn, list);
        picked = null;
        return;
      }
      if (!writerPicked && !writerWrap.querySelector(".opt")) {
        list.querySelectorAll(".opt").forEach((x) => (x.disabled = true));
        showWriter();
        return;
      }
      if (!writerPicked) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongho", "아래에서 이 이름을 남길 사람을 골라.");
        flashAttention(writerWrap);
        try { writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
      }
    });

    function showWriter() {
      writerWrap.innerHTML = "";
      const q2 = document.createElement("div");
      q2.className = "puzzle-question small";
      q2.textContent = substName(pz.writer.prompt);
      writerWrap.appendChild(q2);
      const wl = document.createElement("div");
      wl.className = "opt-list compact writer-list";
      writerWrap.appendChild(wl);
      pz.writer.options.forEach((w) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(substName(w.text))}</span>`;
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
            markOptBad(b, wl);
          }
        });
        wl.appendChild(b);
      });
      mountActions();
      /* 키보드로 '마지막 줄 쓰기'를 눌러 작성자 칸이 열리면 바로 고를 수 있게 초점을 옮긴다.
         마우스·터치 조작 때는 옮기지 않는다(모바일 가상 키보드·희미한 초점 테두리가 남지 않게) */
      if (kbMode) focusModalEl(wl.querySelector(".opt"));
      writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ═══════════════════════════ EP04 격자·그래프 기믹 ═══════════════════════════ */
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
    const spanY = cfg.ymax - cfg.ymin;
    const step = spanX > 14 ? 2 : 1;
    /* 세로 눈금 간격은 가로 범위와 따로 고른다 — 그래프 읽기(y가 26~32까지)에서
       1칸마다 숫자를 적으면 글자가 서로 겹쳐 읽을 수 없다 */
    const stepY = spanY > 24 ? (spanY % 5 === 0 ? 5 : 4) : spanY > 14 ? 2 : 1;
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 && x !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(x), y1: py(cfg.ymin), x2: px(x), y2: py(cfg.ymax), class: "cg-grid" + (x === 0 ? " axis" : "") }));
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % stepY !== 0 && y !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(cfg.xmin), y1: py(y), x2: px(cfg.xmax), y2: py(y), class: "cg-grid" + (y === 0 ? " axis" : "") }));
    }
    const yBase = cfg.ymin <= 0 && cfg.ymax >= 0 ? py(0) : py(cfg.ymin);
    const xBase = cfg.xmin <= 0 && cfg.xmax >= 0 ? px(0) : px(cfg.xmin);
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 || x === 0) continue;
      const t = svgEl("text", { x: px(x), y: Math.min(H - 6, yBase + 12), class: "cg-tick", "aria-hidden": "true" });
      t.textContent = x;
      svg.appendChild(t);
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % stepY !== 0 || y === 0) continue;
      const t = svgEl("text", { x: Math.max(9, xBase - 6), y: py(y) + 3, class: "cg-tick", "text-anchor": "end", "aria-hidden": "true" });
      t.textContent = y;
      svg.appendChild(t);
    }
    const o = svgEl("text", { x: xBase + 3, y: yBase + 11, class: "cg-tick origin", "aria-hidden": "true" });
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
    const W = 380, H = 322, pad = { l: 36, r: 15, t: 14, b: 36 };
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

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "cg-svg", tabindex: "0", role: "application",
      "aria-label": isPick ? "좌표평면 격자. 방향키로 점을 고르고 Enter로 찍습니다" : "좌표평면 격자. 방향키로 찍을 자리를 옮기고 Enter로 찍습니다" });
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
      /* 손가락 화면에서는 점의 탭 영역을 넓힌다 — 390 화면 실측 지름 45px(터치 최소 44px) */
      const hitR = window.innerWidth <= 720 ? 24 : 13;
      pz.dots.forEach((d, i) => {
        const hit = svgEl("circle", { cx: px(d.x), cy: py(d.y), r: hitR, class: "cg-dot-hit", "data-i": i });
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
    let afterStarted = false;

    const read = document.createElement("div");
    read.className = "cg-read";
    read.setAttribute("aria-live", "polite");
    read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요 · 방향키+Enter 가능</span>";
    stage.appendChild(read);

    const controls = document.createElement("div");
    controls.className = "cg-controls";
    const fallback = document.createElement("div");
    fallback.className = "cg-fallback";
    if (!isPick) {
      /* 음수 좌표를 적어야 하는 방이 있으므로 숫자 키패드(inputmode=numeric)가 아니라
         부호까지 칠 수 있는 자판을 연다. */
      fallback.innerHTML = '<span class="dim">직접 입력</span><label>x <input type="text" inputmode="text" maxlength="4" placeholder="숫자만" aria-label="x 좌표"></label><label>y <input type="text" inputmode="text" maxlength="4" placeholder="숫자만" aria-label="y 좌표"></label>';
      fallback.querySelectorAll("input").forEach((i) => {
        i.addEventListener("input", () => { i.value = cleanNumText(i.value, false); });
        i.addEventListener("keydown", (e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          const card = i.closest(".modal-card");
          const b = card && card.querySelector(".puzzle-footer .btn-primary, .puzzle-actions .btn-primary");
          if (b && !b.disabled) b.click();
        });
      });
    }
    const btn = submitButton(isPick ? "이 점 찍기" : "이 좌표에 찍기");
    /* 직접 입력 줄을 찍기 버튼과 함께 바닥에 둔다 — 버튼에 가리지 않게 */
    if (!isPick) controls.appendChild(fallback);
    controls.appendChild(btn);
    stage.appendChild(controls);

    function paintRead() {
      if (isPick) {
        if (pickIdx == null) { read.innerHTML = "<span class=\"dim\">점을 하나 고르세요 · 방향키+Enter 가능</span>"; return; }
        const d = pz.dots[pickIdx];
        read.innerHTML = `고른 점 <b>(${d.x}, ${d.y})</b>`;
        return;
      }
      if (!sel) { read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요 · 방향키+Enter 가능</span>"; return; }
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
      /* 격자를 눌러 고른 자리가 직접 입력값보다 나중 선택 — 남아 있는 입력값이 새 탭을 덮지 않게 비운다 */
      if (!isPick) fallback.querySelectorAll("input").forEach((i) => (i.value = ""));
      Sound.sfx.click();
      clearFeedback();
      moveBoat(sel);
      paintRead();
    });

    /* 키보드 경로 — 방향키로 고르고 Enter로 제출한다 (마우스·터치와 같은 판정) */
    svg.addEventListener("focus", () => { svg.style.outline = "2px solid rgba(140,220,205,.85)"; svg.style.outlineOffset = "2px"; });
    svg.addEventListener("blur", () => { svg.style.outline = ""; });
    svg.addEventListener("keydown", (e) => {
      if (finished) return;
      const k = e.key;
      if (k === "Enter" || k === " ") { e.preventDefault(); if (!btn.disabled) btn.click(); return; }
      const dx = k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0;
      const dy = k === "ArrowUp" ? 1 : k === "ArrowDown" ? -1 : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      if (isPick) {
        if (afterStarted) return;
        const n = pz.dots.length;
        pickIdx = pickIdx == null ? 0 : (pickIdx + (dx || dy) + n) % n;
        dots.forEach((o, i) => o.dot.classList.toggle("sel", i === pickIdx));
        moveBoat(pz.dots[pickIdx]);
        Sound.sfx.click();
        clearFeedback();
        paintRead();
        return;
      }
      const base = sel || { x: Math.max(g.xmin, Math.min(g.xmax, 0)), y: Math.max(g.ymin, Math.min(g.ymax, 0)) };
      sel = { x: Math.max(g.xmin, Math.min(g.xmax, base.x + dx)), y: Math.max(g.ymin, Math.min(g.ymax, base.y + dy)) };
      fallback.querySelectorAll("input").forEach((i) => (i.value = ""));
      moveBoat(sel);
      Sound.sfx.click();
      clearFeedback();
      paintRead();
    });
    /* 데스크톱에서는 격자에 바로 초점을 둬 방향키가 곧바로 먹게 한다 (휴대폰 자판은 뜨지 않는다) */
    if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      setTimeout(() => { if (svg.isConnected && $("puzzleModal").classList.contains("open")) { try { svg.focus({ preventScroll: true }); } catch (e) {} } }, 180);
    }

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
    function hideControls() {
      stage.querySelectorAll(".cg-controls, .cg-fallback").forEach((el) => (el.style.display = "none"));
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
      qEl.innerHTML = `<div class="puzzle-question small">${esc(substName(q.prompt))}</div>`;
      const list = document.createElement("div");
      list.className = "opt-list compact";
      qEl.appendChild(list);
      q.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(substName(opt.text))}</span>`;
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
      mountActions();
      qEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (finished) return;
      if (isPick) {
        /* 정답을 이미 찍었으면 더 찍지 않는다 — 다시 누를 때 아래 질문이 중복으로 생기지 않게 */
        if (afterStarted) return;
        if (pickIdx == null) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongho", "격자 위의 점을 하나 골라. 두 항로가 만나는 점.");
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
          afterStarted = true;
          hideControls();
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
        pt = { x: parseNum(inputs[0].value), y: parseNum(inputs[1].value) };
      }
      if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "jeongho", "찍을 자리를 격자에서 고르거나 x, y를 적어.");
        return;
      }
      sel = pt;
      moveBoat(pt);
      paintRead();
      const target = pz.targets[cur];
      if (!target) return;
      if (pt.x === target.x && pt.y === target.y) {
        placeTarget(target);
        /* 다음 섬은 새로 찍게 — 남아 있는 입력값이 다음 탭을 덮지 않게 비운다 */
        fallback.querySelectorAll("input").forEach((i) => (i.value = ""));
        Sound.sfx.pickup();
        clearFeedback();
        if (cur >= pz.targets.length) {
          if (pz.afterChoices && pz.afterChoices.length) {
            hideControls();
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
        bad(room, "jeongho", `그 자리는 ${other.label}이야. 지금 찍을 곳은 ${target.label}.`, fbBox);
        return;
      }
      const hint = pz.emptyHint || { who: "jeongho", text: "그 자리에는 섬이 없어. 좌표를 다시 읽어." };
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
      b.innerHTML = `<span class="gm-no">${i + 1}</span><span class="gm-text">${esc(substName(st.text))}</span>`;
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
      b.setAttribute("aria-label", `항로 그래프 ${i + 1}`);
      b.appendChild(miniGraph({ points: gr.points, xmax: 6, ymax: 6 }, 160, 112));
      b.addEventListener("click", () => {
        if (b.classList.contains("ok")) return;
        if (!sel) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "jeongho", "이야기 카드를 먼저 골라. 어떤 항해인지 알아야 짝을 찾지.");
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
          else setFeedback(fbBox, "jeongho", `‘${s.text}’ — 맞아. ${matched}/4.`);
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
          setFeedback(fbBox, "jeongho", "두 칸을 다 채워야 검산할 수 있어.");
          focusEmptyField(body);
          return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(body, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, "jeongho", "그래프의 점을 다시 읽어. 세로 값이 거리야.", fbBox);
          focusWrongField(body, pz.fields, vals);
          return;
        }
        btn.disabled = true;
        good();
        resetStreak(room);
        done();
      });
      mountActions();
      note.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ───────────────────────── 퍼즐: graphread (그래프 위 점 읽기) ───────────────────────── */
  function renderGraphRead(body, pz, room, done) {
    const W = 380, H = 300, pad = { l: 42, r: 16, t: 18, b: 36 };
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
    slider.setAttribute("aria-label", "그래프 위의 x 값 (방향키로 이동)");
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
      /* y 수치를 실시간으로 보여 주면 답을 그대로 옮겨 적게 된다 — 점과 보조선만 보여 주고 눈금으로 읽게 한다 */
      read.innerHTML = `<b>x = ${fmtNum(x)}</b><span class="gr-arrow">→</span><b>y = ?</b><span class="dim">${esc(pz.axis.y)} · 눈금으로 읽어 보세요</span>`;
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
        setFeedback(fbBox, "jeongho", "빈칸을 다 채워.");
        focusEmptyField(body);
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(body, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, "jeongho", "손잡이를 움직여 점의 세로 값을 다시 읽어 봐.", fbBox);
        focusWrongField(body, pz.fields, vals);
        return;
      }
      btn.disabled = true;
      good();
      resetStreak(room);
      done();
    });
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.name + " · 해설";
    $("explainBody").innerHTML = substName(room.puzzle.explanation || "", true);
    openModal("explainModal");
  }
  function afterExplanationClosed() {
    /* 이미 본 엔딩이라도, 이번 판에서 1단계를 끝까지 풀었다면 다시 보여 준다.
       (엔딩 화면의 2단계 암호를 다시 확인하러 오는 경우가 있다) */
    if (state.stage === 1 && stageComplete(1) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "FINALE · 05:58", name: "섬이 아니라, 건물", topic: "일반 엔딩 · 열쇠 조각 4" },
        "조각 4",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 06:00", name: "지금에 닻을 내리다", topic: "진엔딩 · 못 다 그린 해도", trueStage: true },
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
    if (dialogueLocked()) return;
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
        ? found.map((h) => `<div class="clue-item${keyIds.indexOf(h.id) >= 0 ? " key" : ""}"><span class="clue-ico">${esc(h.icon)}</span><span class="clue-txt">${esc(substName(h.found || h.label))}</span></div>`).join("")
        : '<div class="clue-item dim">아직 기록한 단서가 없습니다. 구역의 빛나는 곳을 눌러 살펴보세요.</div>';
    }
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">${i + 1} · ${HINT_STEPS[i] || "HINT " + (i + 1)}</span>${esc(substName(text))}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1} · ${HINT_STEPS[i] || "HINT " + (i + 1)} — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < room.hints.length;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `단서 열기 (${used + 1}/${room.hints.length}) · 등급 −2점` : "단서를 모두 열었습니다";
    btn.disabled = !canOpen;
    openModal("hintModal", false);
    /* '단서 열기'가 이 시트의 주 동작 — 열 때도, 단서를 더 열 때도 초점을 여기에 둔다.
       (예전에는 첫 버튼인 '닫기'로 초점이 가, 단서 창을 연 채 Enter를 누르면 닫혀 버렸다.)
       다 열어 버리면 버튼이 잠기므로 닫기로 옮긴다. */
    const hintClose = $("hintModal").querySelector(".modal-actions .btn-ghost");
    focusModalEl(!btn.disabled ? btn : hintClose);
  }
  function revealHint() {
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    if (used >= room.hints.length) return;
    prog().hints[room.id] = used + 1;
    if (state.runStats && state.runStats.stages[state.stage]) state.runStats.stages[state.stage].hints += 1;
    save();
    Sound.sfx.paper();
    openHints();
  }

  /* ───────────────────────── 엔딩 ───────────────────────── */
  /* 등급 집계는 이번 여정에 포함된 단계만 — 단서·오답·시간이 같은 범위를 본다 */
  const HINT_PENALTY = 2;  /* 단서를 여는 쪽이 오답보다 가볍다 — 도움받기를 벌하지 않는다 */
  const WRONG_PENALTY = 4;
  function totalCounts(kind) {
    const rs = state.runStats || blankRunStats();
    let stages = [1, 2].filter((n) => rs.included[n]);
    if (!stages.length) stages = [kind === "true" ? 2 : 1];
    const per = stages.map((n) => ({ n, hints: rs.stages[n].hints, wrong: rs.stages[n].wrong, ms: rs.stages[n].ms, rooms: stageData(n).rooms.length }));
    return {
      stages: per,
      hints: per.reduce((a, x) => a + x.hints, 0),
      wrong: per.reduce((a, x) => a + x.wrong, 0),
      ms: per.reduce((a, x) => a + x.ms, 0),
      rooms: per.reduce((a, x) => a + x.rooms, 0),
    };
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
    v.volume = Math.max(0, Math.min(1, state.vol));
    v.muted = !state.sfx || state.vol <= 0.001; /* 음량 0·효과음 꺼짐이면 영상도 무음 */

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
    accrueClock(false); /* 이번 구간까지 적립하고 시계를 멈춘다 — 다시 볼 때 재계산하지 않는다 */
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

    const agg = totalCounts(kind);
    const { hints, wrong } = agg;
    const bonus = kind === "true" ? 60 : 0;
    const maxScore = agg.rooms * 60 + bonus;
    const score = Math.max(0, maxScore - hints * HINT_PENALTY - wrong * WRONG_PENALTY);
    const ratio = maxScore ? score / maxScore : 0;
    const rank = ratio >= 0.92 ? "S" : ratio >= 0.78 ? "A" : ratio >= 0.58 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = substName(end.label);
    $("endTitle").textContent = substName(end.title);
    $("endName").innerHTML = `<b>${esc(state.name || "항해사")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">항해 시간</div><div class="v">${fmtTime(agg.ms)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">점수</div><div class="v">${score} / ${maxScore}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>
      <div class="stat" style="grid-column:1/-1"><div class="k">집계 범위 · 이번 여정</div><div class="v" style="font-size:14px">${agg.stages.map((x) => `${DIFF_LABEL[x.n]} ${fmtTime(x.ms)} · 단서 ${x.hints} · 오답 ${x.wrong}`).join(" / ")}<br><span class="dim">단서 −${HINT_PENALTY}점 · 오답 −${WRONG_PENALTY}점 — 단서를 여는 쪽이 오답보다 가볍습니다.</span></div></div>`;
    $("letterTitle").textContent = substName(end.letterTitle);
    $("letterBody").textContent = substName(end.letter.join("\n"));
    $("endOutro").textContent = substName(end.outro);

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">이면 · 못 다 그린 해도</div><p>${esc(substName(end.note))}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(t.who === "taeo" ? (playerName() || "강태오") : (GAME.characters[t.who] ? substName(GAME.characters[t.who].name) : ""))} — ${esc(substName(t.text))}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">부호는 언제나 검산에서 이깁니다.</span></div>`
    }`;

    const note = $("endingNote");
    note.hidden = kind !== "normal";
    note.innerHTML = `<div class="en-kicker">찜찜한 것</div><p>${esc(substName(end.note))}</p>`;

    const recap = $("recapGrid");
    recap.innerHTML = "";
    sd.recap.forEach((r) => {
      const row = document.createElement("div");
      row.className = "recap-row";
      row.innerHTML = `<div class="t">${esc(substName(r.title))}</div><div class="b">${esc(substName(r.body))}</div>`;
      recap.appendChild(row);
    });

    $("againBtn").textContent = kind === "true" ? "1단계부터 다시" : "1단계 다시 하기";
    $("againBtn").onclick = () => { stopEndingFilm(); startStage(1); };
    $("endTitleBtn").onclick = () => {
      stopEndingFilm();
      showScreen("screen-title");
      syncTitleControls();
      refreshContinue();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      const go = (resume) => { stopEndingFilm(); closeAllModals(); startStage(2, { resume, journey: !resume, label: "2단계 · 못 다 그린 해도" }); };
      if (hasProgress(2)) {
        confirmChoice("2단계 기록이 있습니다",
          stageComplete(2) ? "끝까지 푼 2단계 기록이 있습니다. 처음부터 다시 시작하면 그 기록이 지워집니다."
                            : "진행 중인 2단계 기록이 있습니다. 처음부터 다시 시작하면 그 기록이 지워집니다.",
          [
            ...(stageComplete(2) ? [] : [{ label: "이어서 하기", fn: () => go(true) }]),
            { label: "처음부터 다시 시작", fn: () => go(false) },
            { label: "취소", fn: null },
          ]);
        return;
      }
      go(false);
    };

    showScreen("screen-ending");
    const scroll = document.querySelector(".end-scroll");
    if (scroll) scroll.scrollTop = 0;
    playEndingFilm(kind);
    save();
  }
  /* 기록을 지우는 시작 전에 묻는 확인 창 — 엔진에서 동적 생성한다 */
  let confirmEl = null;
  function closeConfirm() { if (confirmEl) { confirmEl.remove(); confirmEl = null; } }
  function confirmChoice(title, bodyText, choices) {
    closeConfirm();
    const back = document.activeElement;
    const wrap = document.createElement("div");
    wrap.setAttribute("role", "alertdialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", title);
    wrap.style.cssText = "position:fixed;inset:0;z-index:130;background:rgba(2,8,10,.72);display:flex;align-items:center;justify-content:center;padding:18px";
    const card = document.createElement("div");
    card.style.cssText = "max-width:440px;width:100%;background:#0b1a1e;color:#e8f2f0;border:1px solid rgba(255,255,255,.22);border-radius:14px;padding:20px;box-shadow:0 18px 50px rgba(0,0,0,.5)";
    const h = document.createElement("h3");
    h.textContent = title;
    h.style.cssText = "margin:0 0 10px;font-size:18px";
    const p = document.createElement("p");
    p.textContent = bodyText;
    p.style.cssText = "margin:0 0 16px;line-height:1.6";
    card.appendChild(h);
    card.appendChild(p);
    const row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end";
    choices.forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = c.label;
      b.style.cssText = "background:" + (i === choices.length - 1 ? "transparent" : "rgba(120,200,190,.18)")
        + ";color:inherit;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:8px 16px;cursor:pointer";
      b.addEventListener("click", () => {
        closeConfirm();
        if (back && back.isConnected) { try { back.focus({ preventScroll: true }); } catch (e) {} }
        if (c.fn) c.fn();
      });
      row.appendChild(b);
    });
    card.appendChild(row);
    wrap.appendChild(card);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) closeConfirm(); });
    document.body.appendChild(wrap);
    confirmEl = wrap;
    /* 첫 초점은 취소(마지막 버튼)에 — Enter 연타로 기록이 지워지지 않게 */
    const btns = row.querySelectorAll("button");
    setTimeout(() => { try { btns[btns.length - 1].focus({ preventScroll: true }); } catch (e) {} }, 30);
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
    if (!state.unlocked) { openPassword(); return; }
    if (stage2HasProgress() && stageComplete(2)) {
      confirmChoice("2단계 기록이 있습니다",
        "끝까지 푼 2단계 기록이 있습니다. 처음부터 다시 시작하면 그 기록이 지워집니다.",
        [
          { label: "진엔딩 다시 보기", fn: () => showEnding("true") },
          { label: "처음부터 다시 시작", fn: () => startStage(2, { label: "2단계 · 못 다 그린 해도" }) },
          { label: "취소", fn: null },
        ]);
      return;
    }
    startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · 못 다 그린 해도" });
  }
  function openPassword() {
    $("passwordInput").placeholder = "암호 입력";
    $("passwordInput").value = "";
    $("passwordInput").disabled = false;
    $("passwordSubmit").disabled = false;
    passwordBusy = false;
    $("passwordMsg").textContent = "";
    $("passwordMsg").classList.remove("ok");
    openModal("passwordModal");
  }
  let passwordBusy = false;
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
    if (passwordBusy) return; /* 두 번 눌러도 한 번만 들어간다 */
    passwordBusy = true;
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
      if (hasProgress(2) && stageComplete(2)) {
        confirmChoice("2단계 기록이 있습니다",
          "끝까지 푼 2단계 기록이 있습니다. 처음부터 다시 시작하면 그 기록이 지워집니다.",
          [
            { label: "진엔딩 다시 보기", fn: () => showEnding("true") },
            { label: "처음부터 다시 시작", fn: () => startStage(2, { label: "2단계 · 암호로 입장" }) },
            { label: "취소", fn: null },
          ]);
        return;
      }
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
    const beginNewStage1 = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "강태오";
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
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || "강태오"} · 자물쇠 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 자물쇠·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열자마자 Enter가 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        return;
      }
      beginNewStage1();
    });
    if ($("restartContinueBtn")) $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    if ($("restartNewBtn")) $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginNewStage1(); });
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

    $("menuBtn").addEventListener("click", () => { if (dialogueLocked()) return; syncTitleControls(); openModal("settingsModal"); });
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
      accrueClock(false);
      save();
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
      saveDisabled = true; /* pagehide 저장이 기록을 되살리지 않게 */
      clearSave();
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    bindLockGuard();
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

    /* 퍼즐을 조작하면 직전 오답 피드백을 지운다.
       pointerdown 에서 지우면 그 순간 시트 내용이 줄어들어, 손가락을 떼기 전에
       보기·점이 움직이고 그 탭이 통째로 사라진다. 그래서 손을 뗀 뒤(pointerup)에 지운다. */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = (e) => {
        /* 격자(svg) 안 탭은 click 처리에서 좌표를 읽는다. pointerup에서 피드백을 지우면
           그 순간 시트 높이가 줄며 스크롤이 보정되고, 손을 떼는 사이 격자가 밀려
           탭한 자리와 다른 점이 찍힌다. 격자 피드백은 svg click 처리에서
           좌표를 읽은 뒤 지운다. */
        const t = e && e.target;
        if (t && t.closest && t.closest(".cg-svg")) return;
        const fb = pbody.querySelector(".fb"); if (fb) fb.remove();
      };
      pbody.addEventListener("pointerup", clearPuzzleFeedback, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); advanceDialogue(); }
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
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 다단계·마지막 자물쇠에서
           적은 값과 넘긴 단계가 통째로 사라지던 문제. 닫기는 X 버튼·Esc로만.
           해설 시트도 읽던 글을 잘못 눌러 닫지 않게 바깥 클릭으로는 닫지 않는다(확인·Esc로만) */
        if (e.target === m) { if (m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m); return; }
        if (e.target.closest("[data-close]")) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점을 모달 안에서만 돌게 한다 — 가려진 핫스팟·HUD 버튼으로
         빠져나가 Enter로 눌리던 문제를 막는다. 모달 밖에 초점이 있으면 안쪽 첫 칸으로 들인다 */
      if (e.key === "Tab") {
        /* 대화 로그 창(role=dialog aria-modal)도 같은 규칙으로 초점을 그 안에 가둔다 */
        const open = document.querySelector(".modal.open") || dlgLogEl;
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
        if (confirmEl) { closeConfirm(); return; }
        if (dlgLogEl) { closeDialogueLog(); return; }
        if (intro.active) { endIntro(true); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 엔딩 컷신 재생 중 Esc = 건너뛰기 */
        if ($("screen-ending").classList.contains("active") && endFilm.finish) { Sound.sfx.click(); endFilm.finish(); return; }
        if (!$("dialogue").classList.contains("hidden")) {
          /* Esc = 대사 건너뛰기. 뒤에 이어질 동작(해설·마지막 엔딩 전환)이 있으면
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
      if (anyModalOpen() || confirmEl || dlgLogEl) return;
      if (dialogueOpen() && $("screen-game").classList.contains("active")) {
        const tag0 = document.activeElement && document.activeElement.tagName;
        if (tag0 !== "INPUT" && tag0 !== "TEXTAREA" && !e.metaKey && !e.ctrlKey && !e.altKey) {
          if (e.key === "s" || e.key === "S") { e.preventDefault(); skipDialogue(); return; }
          if (e.key === "l" || e.key === "L") { e.preventDefault(); openDialogueLog(); return; }
        }
      }
      if ($("screen-game").classList.contains("active")) {
        /* 대사가 떠 있는 동안에는 화살표로 구역을 넘기지 않는다 — 이야기 도중 방이 바뀌며 대사·해설이 끊기지 않게 */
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
          e.preventDefault();
          advanceDialogue();
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    const saved = loadSave();
    /* 저장된 시작 시각은 지난 구간의 시각이다 — 다시 열었으니 지금부터 새로 잰다.
       (그대로 두면 앱을 닫아 둔 시간이 기록에 더해진다) */
    if (saved) hydrateState(saved);
    buildMotes();
    buildAmbient();
    bind();
    ensureDialogueTools();
    syncPasswordText();
    $("playerName").value = state.name && state.name !== "강태오" ? state.name : "";
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    /* 저장된 BGM 꺼짐을 첫 화면부터 적용한다 — 시작 버튼에서 소리가 잠깐 나지 않게 */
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
       진행 중인 구간이 없으면(타이틀·엔딩) 저장하지 않아, 다른 창의 최신 세이브를 덮지 않는다. */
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

  /* 디버그 객체는 개발 플래그(?dev=1)가 있을 때만 노출한다 */
  if (/[?&]dev=1\b/.test(location.search)) window.__ep4 = { state, GAME, startStage, enterRoom, openPuzzle, showEnding };
})();
