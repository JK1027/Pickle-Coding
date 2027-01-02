/* ==========================================================================
   engine.js — EP15 「거울 속의 탑」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 봉인 장치(거울 격자·피타고라스 타일 저울·마지막 문장)
   · 단서 · 저장 · 두 엔딩(컷신) · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "blankPage.ep07.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, repairs: {}, tapeFound: false, endingSeen: false };
  }
  /* 저장이 손상돼도(값이 null·문자열·범위 밖) 타이틀과 이어하기가 죽지 않게 칸마다 모양을 맞춘다 */
  function sanitizeState() {
    const num = (v, def, lo, hi) => {
      const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
      return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
    };
    const bool = (v, def) => (typeof v === "boolean" ? v : def);
    const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
    state.name = typeof state.name === "string" ? state.name.slice(0, 24) : "";
    state.stage = state.stage === 2 ? 2 : 1;
    state.bgm = bool(state.bgm, true);
    state.sfx = bool(state.sfx, true);
    state.vol = num(state.vol, 0.45, 0, 1);
    state.bright = num(state.bright, 0.9, 0.5, 1.2);
    state.unlocked = bool(state.unlocked, false);
    state.normalSeen = bool(state.normalSeen, false);
    state.trueSeen = bool(state.trueSeen, false);
    state.elapsed = num(state.elapsed, 0, 0, 1e9);
    state.stageStartedAt = num(state.stageStartedAt, 0, 0, Date.now() + 1e7);
    state.lastEnding = typeof state.lastEnding === "string" ? state.lastEnding : null;
    state.traps = Array.isArray(state.traps) ? state.traps.filter((t) => t && typeof t === "object") : [];
    const raw = obj(state.progress);
    const clean = (src, n) => {
      const p = obj(src);
      const out = blankProgress();
      const rooms = GAME.stages[n].rooms.length;
      const room = Number(p.room);
      out.room = Number.isInteger(room) ? Math.min(rooms - 1, Math.max(0, room)) : 0;
      ["solved", "found", "visited"].forEach((k) => {
        const o = obj(p[k]);
        Object.keys(o).forEach((id) => { if (o[id]) out[k][id] = true; });
      });
      ["hints", "wrong", "wrongStreak"].forEach((k) => {
        const o = obj(p[k]);
        Object.keys(o).forEach((id) => {
          const v = Number(o[id]);
          if (isFinite(v) && v > 0) out[k][id] = Math.floor(v);
        });
      });
      out.tapeFound = bool(p.tapeFound, false);
      out.endingSeen = bool(p.endingSeen, false);
      return out;
    };
    state.progress = { 1: clean(raw[1], 1), 2: clean(raw[2], 2) };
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
  /* 방별 기믹 메모 — 장치를 Esc·바깥 클릭으로 닫아도 적어 둔 답·지나온 단계가 남는다 */
  let puzzleMemo = {};
  function memoFor(room) {
    if (!puzzleMemo[room.id]) puzzleMemo[room.id] = { step: 0, fields: {} };
    return puzzleMemo[room.id];
  }
  function savePuzzleMemo() {
    if (!puzzleCtx) return;
    const memo = memoFor(puzzleCtx.room);
    const body = $("puzzleBody");
    if (body) body.querySelectorAll("input[data-key]").forEach((i) => {
      if (i.value !== "") memo.fields[i.dataset.key] = i.value;
    });
  }
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  let pendingLockTimer = null; /* 세 번 연속 오답 뒤 1.5초 뒤에 뜨는 잠금 — 정답·닫기에서 취소한다 */
  let lockTimer = null;
  let modalReturnFocus = null; /* 모달을 열기 전 초점이 있던 자리 — 닫을 때 그 버튼으로 돌려놓는다 */
  /* 검산 시트 안에서만 사는 타이머 — 시트를 닫으면(Esc·닫기) 함께 지운다.
     남겨 두면 닫힌 시트의 setTimeout이 뒤늦게 다음 단계를 그리고 판을 저절로 풀어 버린다. */
  let pzTimers = [];
  function pzLater(fn, ms) {
    const t = setTimeout(fn, ms);
    pzTimers.push(t);
    return t;
  }
  function clearPzTimers() {
    pzTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
    pzTimers = [];
  }
  const tr = { timers: [], busy: false };

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 퍼즐을 열거나 틀렸을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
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
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 초점이 있던 버튼(설정·단서·장치 열기 등)을 기억해 둔다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      modalReturnFocus = ae && ae !== document.body && !m.contains(ae) ? ae : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 시트마다 첫 초점을 따로 정할 수 있다(단서 시트는 '단서 열기') — 없으면 첫 입력칸·버튼.
       장치(퍼즐)는 정답 보기나 옵션에 초점을 두지 않는다 — Enter 한 번에 답이 골라지면 안 된다.
       입력 칸이 있으면 그 칸, 없으면 카드 자체에 초점을 둔다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0; /* 같은 DOM 을 다시 쓰는 모달 — 지난번에 내려 둔 스크롤이 남지 않게 */
    let focusable;
    if (focusOverride === false) focusable = null;
    else if (focusOverride && focusOverride.focus) focusable = focusOverride;
    else if (m.id === "puzzleModal") {
      focusable = m.querySelector("input:not([disabled])");
      /* 손가락 기기에서 퍼즐을 열 때 글자 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
         문제 지문을 가린다 — 키보드로 조작 중일 때만 입력칸, 아니면 시트 카드에만 초점 */
      if (focusable && touchPrimary() && !kbMode) focusable = null;
      if (!focusable) {
        focusable = card;
        if (card && !card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
      }
    } else {
      focusable = m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
      /* 손가락 기기에서 암호 시트를 열 때 첫 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
         안내문·입력칸을 가린다 — 키보드로 조작 중일 때만 입력칸, 아니면 시트 카드에만 초점 */
      if (focusable && isTextEntry(focusable) && touchPrimary() && !kbMode) {
        focusable = card;
        if (focusable && !focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
      }
    }
    /* 시트가 나타나는 transition(visibility .28s) 동안에는 focus()가 조용히 실패할 수 있어
       실제로 보이게 될 때까지 몇 번 다시 시도한다.
       탭을 떠났다 돌아왔을 때 초점이 모달 밖으로 풀리면 다시 들이도록 이 함수를 모달에 남겨 둔다 */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) return;
      if (m.contains(document.activeElement)) return;   /* 이미 모달 안 다른 칸에 있으면 그대로 둔다 */
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    m._tryFocus = focusable ? tryFocus : null;
    if (focusable) setTimeout(() => tryFocus(0), 90);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    el._tryFocus = null;
    Sound.sfx.close();
    /* 퍼즐을 닫았으면 예약된 연속 오답 잠금·단계 타이머도 취소한다 — 방 화면이나 해설 위에 잠금 덮개가 뒤늦게 뜨거나 판이 저절로 풀리지 않게 */
    if (el.id === "puzzleModal") { savePuzzleMemo(); clearPzTimers(); cancelLock(); }
    if (el.id === "explainModal") afterExplanationClosed();
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    /* 닫은 뒤에는 열기 전 초점 자리(설정·단서·장치 버튼 등)로 되돌린다. 그 자리가 사라졌거나
       화면에 없으면(다른 화면으로 넘어갔으면) 초점을 옮기지 않는다 */
    if (modalReturnFocus) {
      const back = modalReturnFocus;
      modalReturnFocus = null;
      if (document.contains(back) && back.getClientRects().length) {
        try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
      }
    }
  }
  /* 예약·진행 중인 연속 오답 잠금을 함께 거둔다 */
  function cancelLock() {
    clearPendingLock();
    stopLock();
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
  function clearPendingLock() {
    if (pendingLockTimer) { clearTimeout(pendingLockTimer); pendingLockTimer = null; }
  }
  /* 연속 오답 잠금 덮개와 남은 카운트다운을 함께 거둔다 */
  function stopLock() {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    document.querySelectorAll(".pz-lock").forEach((el) => el.remove());
    const pb = $("puzzleBody");
    if (pb) pb.classList.remove("locked");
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
    const pr = d.progress && typeof d.progress === "object" ? d.progress : {};
    return [1, 2].some((n) => {
      const p = pr[n] && typeof pr[n] === "object" ? pr[n] : {};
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
    if ($("setBgm")) {
      $("setBgm").classList.toggle("on", state.bgm);
      $("setBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      $("setSfx").classList.toggle("on", state.sfx);
      $("setSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      $("setVol").value = Math.round(state.vol * 100);
      const pct = $("setVolPct");
      if (pct) pct.textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    if ($("showCodeBtn")) $("showCodeBtn").textContent = state.unlocked ? GAME.meta.password : "암호 보기";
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
    const titleEl = $("screen-title");
    if (!target) {
      btn.hidden = true; note.hidden = true;
      if (titleEl) titleEl.classList.remove("has-continue");
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 조금 줄여 한 화면에 맞춘다 */
    if (titleEl) titleEl.classList.add("has-continue");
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
      const replayDone2 = n === 2 && stageComplete(2);
      resetStageProgress(n);
      state.elapsed = 0;
      /* 함정 회고는 이번 여정 기준 — 1단계를 새로 시작하거나, 끝낸 2단계를 타이틀에서 다시 시작할 때 비운다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) state.traps = [];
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
    if (saved) Object.assign(state, saved);
    sanitizeState();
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

    /* 2단계 — 라벨. 원들이 다 자리 잡은 뒤에 놓아, 라벨이 다른 핫스팟·UI·먼저 놓인 라벨을 덮지 않게 한다.
       기준 자리(아래·위·오른쪽·왼쪽)가 겹치면 네 자리 각각을 가로·세로·대각으로 ±120px 밀어
       (--tag-dx/--tag-dy) 겹침 0인 자리를 찾고, 그래도 없으면 화면 안을 조밀하게 훑는다.
       라벨이 다른 물건 위에 얹히면 그 라벨을 누를 때 엉뚱한 물건이 열린다. */
    const PAD = 2;
    const padR = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + PAD * 2, h: r.h + PAD * 2 });
    const baseObs = tagObs.map(padR);
    const placedRects = placed.map((p) => ({ x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }));
    const SHIFTS = [];
    for (let s = 3; s <= 120; s += 3) { SHIFTS.push(s); SHIFTS.push(-s); }
    const inView = (r) => r.x >= 1 && r.x + r.w <= W - 1 && r.y >= 1 && r.y + r.h <= H - 1;
    placed.forEach(({ btn, x: nx, y: ny, w, h, tagW, tagH }, idx) => {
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
      /* 기준 자리 — CSS 배치(버튼 가장자리 바깥 8px, 보일 때 ±2px 이동)를 그대로 계산한다.
         아래·위 라벨은 가로로만, 오른쪽·왼쪽 라벨은 세로로만 화면 안으로 당긴다. */
      const raw = [
        { cls: "", base: { x: nx - tagW / 2, y: ny + h / 2 + 8 }, sx: 0, sy: 2, axis: "x" },
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 8 - tagH }, sx: 0, sy: -2, axis: "x" },
        { cls: "tag-right", base: { x: nx + w / 2 + 8, y: ny - tagH / 2 }, sx: 2, sy: 0, axis: "y" },
        { cls: "tag-left", base: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2 }, sx: -2, sy: 0, axis: "y" }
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
        const a = inside ? area(r) : 1e9;
        const d = Math.abs(dx) + Math.abs(dy);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) {
          pick = { cls: c.cls, base: c.base, x: c.x, y: c.y, dx, dy, r, a, d };
        }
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
      /* 그래도 겹치면(방 안이 좁아 이름표가 다 들어가지 못하는 자리) —
         화면 안을 4px 간격으로 훑어 겹침 0인 자리 중 버튼에 가장 가까운 곳을 고른다. */
      if (pick.a > 0) {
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
          pick = { cls: "", base: c.base, x: c.base.x, y: c.base.y, dx: fb.x - c.base.x, dy: fb.y - c.base.y,
                   r: { x: fb.x, y: fb.y, w: tagW, h: tagH }, a: 0, d: fb.d };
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

  function onHotspot(room, h, btn) {
    if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 키보드로 눌린 핫스팟도 편 것처럼 바꾸지 않는다 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();
    const fresh = !progressFound(h.id);
    const key = clueIds(room).includes(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      toast((key ? "핵심 단서 기록 · " : "단서 기록 · ") + h.found, key ? "clue" : "");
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

    /* 조각 수 = 방의 수. 예전에는 1단계만 방+2라 최대 7/8에서 멈춰 8/8에 닿을 수 없었다. */
    const fragTotal = stageData().rooms.length;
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
    /* 대사가 떠 있는 동안에는 방을 넘기지 않는다 — 탭은 CSS pointer-events로 장면에 통과해 대사 넘기기로만 쓴다 */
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
    /* 반신 그림이 없는 인물은 앞사람을 남기지 않는다 — 빈 자리로 비운다 */
    if (!ch || !ch.bust) { if (ch && ch.noStand) wrap.classList.remove("on"); return; }
    if (img.dataset.who !== who) {
      img.dataset.who = who;
      img.alt = ch.name + " 반신";
      loadBust(ch.bust, () => {
        if (img.dataset.who === who) img.src = ch.bust;
      });
    }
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
  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표·단서/설정 버튼·대화 다시 보기를 받지 않는다 —
     대사가 겹쳐 교체되거나, 해설로 이어지는 onDone(장치 해제 뒤 해설 모달)이 사라지지 않게.
     포인터는 CSS(.stage.dlg-locked)가 막고, 키보드·보조기기 경로는 이 가드가 막는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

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
    /* 대사창 높이·'대화 다시 보기' 버튼이 바뀌면 핫스팟과 라벨 자리를 다시 잡는다 */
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
    $("dlgName").textContent = nameFor(line);
    const roleEl = $("dlgRole");
    if (roleEl) roleEl.textContent = roleFor(line);
    const box = $("dialogue");
    box.className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    typeLine(line.text || "");
    /* 줄 길이에 따라 대사창 높이가 바뀌면 아래 UI와 핫스팟 자리도 함께 맞춘다 */
    relayout();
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
         기믹 상자(격자·저울) 안쪽 검산 줄이면 격자 배치를 깨지 않도록 기믹 상자 앞에 붙인다. */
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
      clearPendingLock();
      pendingLockTimer = setTimeout(() => {
        pendingLockTimer = null;
        if (!$("puzzleModal").classList.contains("open")) return; /* 그사이 퍼즐을 닫았으면 잠그지 않는다 */
        lockBriefly($("puzzleBody"));
      }, 1500);
    }
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return;
    /* 방 입장·단서 대사가 떠 있으면 장치를 열지 않는다 — 탭은 CSS pointer-events로 장면에 통과해 대사 넘기기로만 쓴다.
       (대사 중에 누르면 입장 대사가 '아직 살펴보지 않은 곳' 안내로 바뀌어 버리던 것) */
    if (dialogueOpen()) return;
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    cancelLock(); /* 앞선 퍼즐에서 예약된 연속 오답 잠금이 새 퍼즐에 걸리지 않게 */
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
        : [{ who: "duri", text: "…아직 안 본 자리가 있어. 남은 곳부터 보자." }]);
      updateFab(room);
      return;
    }
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "LOCK";
    $("puzzleIcon").textContent = pz.icon || "▣";
    const body = $("puzzleBody");
    /* 3연속 오답 잠금 중에 닫았다 다시 열면 예전 .locked 가 남아 입력이 영구히 막혔다 */
    clearPendingLock();
    stopLock();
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
    if (!render) { body.innerHTML += "<p>이 장치를 이 화면에서는 열 수 없습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</p>"; return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    /* 정답을 낸 순간 예약된 연속 오답 잠금을 거둔다 — 풀이를 마친 방에 잠금 덮개가 남지 않게 */
    cancelLock();
    delete puzzleMemo[room.id];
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
          b.classList.add("correct");
          b.querySelector(".opt-mark").textContent = "◆";
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          Sound.sfx.pickup();
          pzLater(done, 520);
        } else {
          b.classList.add("bad");
          b.querySelector(".opt-mark").textContent = "×";
          Sound.sfx.wrong();
          shakeCard();
          markWrong(room);
          recordTrap(room, opt.who, opt.feedback);
          setFeedback(body, opt.who, opt.feedback);
          pzLater(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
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
    if (list.some((f) => f.kind === "ratio")) {
      el.textContent = "비는 1:2처럼 적으세요 (1：2 · 1대2 · 1 : 2도 같은 비) · 숫자만, 단위는 빼고 적습니다";
    } else {
      el.textContent = "숫자만 적으세요 (cm 같은 단위는 빼고) · 분수 5/2, 소수 2.5, 띄어쓰기·전각 숫자도 그대로 읽습니다";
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
      input.inputMode = f.kind === "pair" || f.kind === "ratio" ? "text" : f.decimal || decimalAllowed ? "decimal" : "numeric";
      input.autocomplete = "off";
      input.spellcheck = false;
      /* 칸 폭(3)만 막으면 같은 값의 소수·분수 표기(26/2·13.0)가 잘려 들어가므로
         적어도 6자까지 받는다 — 판정은 numEq가 숫자로 바꿔서 한다 */
      const baseLen = f.width || (f.kind === "pair" ? 14 : f.kind === "ratio" ? 9 : 6);
      input.maxLength = Math.max(baseLen, 6);
      input.placeholder = f.example || (f.kind === "pair" ? "예: (2, 1)" : f.kind === "ratio" ? "예: 1:2" : "?".repeat(Math.min(4, f.width || 3)));
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        const half = toHalfWidth(input.value);
        input.value = f.kind === "pair"
          ? half.replace(/[^0-9.,()=xXyY\s\/\-]/g, "")
          : f.kind === "ratio"
            ? half.replace(/[^0-9:：∶대\s\/]/g, "")
            : half.replace(f.decimal || decimalAllowed ? /[^0-9.\/\-]/g : /[^0-9\/\-]/g, "");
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
    const inp = host.querySelector(`input[data-key="${f.key}"]`);
    if (!inp || inp.disabled) return null;
    /* 손가락으로 조작 중에는 글자 입력칸으로 초점을 돌리지 않는다 — 가상 키보드가 다시 올라와
       지문·버튼을 가린다. 키보드로 조작할 때만 틀린 칸으로 커서를 돌려준다 */
    if (isTextEntry(inp) && touchPrimary() && !kbMode) return null;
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
    const f = fields.find((x) => !fieldOk(x, vals[x.key])) || fields[0];
    pickInput(host, f);
  }
  function focusEmptyField(scope) {
    const host = fieldsHost(scope);
    if (!host) return;
    const vals = readFields(host);
    const f = (host.__fields || []).find((x) => String(vals[x.key] == null ? "" : vals[x.key]).trim() === "");
    if (f) pickInput(host, f);
  }
  /* 수 입력 정규화 — 띄어쓰기·전각/유니코드 부호·분수·소수를 모두 받는다 */
  function parseNum(raw) {
    let t = toHalfWidth(raw).trim();
    t = t.replace(/\u00a0/g, " ").replace(/단위|cm|㎠|㎡|cm2|cm3/g, "");
    t = t.replace(/\s+/g, "").replace(/[()]/g, "").replace(/,/g, "");
    t = t.replace(/^(\.\d)/, "0$1").replace(/(\d)\.$/, "$1");
    if (!t) return null;
    const m = t.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      if (!b) return null;
      return a / b;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
    return null;
  }
  function numEq(a, b) {
    if (a === "" || a == null) return false;
    const x = typeof a === "number" ? a : parseNum(a);
    const y = typeof b === "number" ? b : parseNum(b);
    if (x == null || y == null || !isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-9;
  }
  /* 숫자 뒤 조사를 받침에 맞춰 고른다 — 0·1·3·6·7·8은 받침이 있고(을·은·이), 나머지는 없다(를·는·가) */
  function numJosa(v, withB, withoutB) {
    const n = Math.abs(Math.round(Number(v) || 0)) % 10;
    return "013678".indexOf(String(n)) >= 0 ? withB : withoutB;
  }
  /* 비 — 4:9 · 4 : 9 · 4：9 · 4대9 를 모두 받는다 */
  function parseRatio(raw) {
    let t = toHalfWidth(raw).trim()
      .replace(/\s+/g, "")
      .replace(/[：∶:]/g, ":")
      .replace(/대/g, ":").replace(/\//g, ":");
    if (!t) return null;
    /* 4:9 · 4대9 · 4／9 · 8:18 을 모두 받는다 */
    const m = t.match(/^(\d+):(\d+)$/);
    if (!m) return null;
    const a = Number(m[1]), b = Number(m[2]);
    if (!b) return null;
    return [a, b];
  }
  /* 값이 같은 비인지 — 4:9 와 8:18 은 같은 비다 */
  function ratioEq(value, answer) {
    const got = parseRatio(value);
    const want = Array.isArray(answer) ? answer : parseRatio(String(answer));
    if (!got || !want) return false;
    return got[0] * want[1] === want[0] * got[1];
  }
  /* 순서쌍 — (4, 3) · 4,3 · x=4, y=3 · 5/2, 3/2 를 모두 받는다 */
  function parsePair(raw) {
    let t = toHalfWidth(raw).trim();
    t = t.replace(/[()\[\]{}]/g, " ").replace(/[xX]\s*=/g, " ").replace(/[yY]\s*=/g, " ");
    t = t.replace(/[,;]/g, " ").trim();
    const parts = t.split(/\s+/).filter(Boolean);
    if (parts.length !== 2) return null;
    const a = parseNum(parts[0]), b = parseNum(parts[1]);
    if (a == null || b == null) return null;
    return [a, b];
  }
  function pairEq(value, answer) {
    const want = Array.isArray(answer) ? answer : parsePair(String(answer));
    const got = parsePair(value);
    if (!want || !got) return false;
    return numEq(got[0], want[0]) && numEq(got[1], want[1]);
  }
  function fieldOk(f, value) {
    if (f.kind === "pair") return pairEq(value, f.answer);
    if (f.kind === "ratio") return ratioEq(value, f.answer);
    return numEq(value, f.answer);
  }
  function trapFor(f, value) {
    if (!f.traps) return null;
    for (const k of Object.keys(f.traps)) {
      if (f.kind === "pair") {
        if (pairEq(value, k)) return f.traps[k];
      } else if (f.kind === "ratio") {
        if (ratioEq(value, k)) return f.traps[k];
      } else if (numEq(value, k)) {
        return f.traps[k];
      }
    }
    return null;
  }
  function findTrap(fields, values) {
    for (const f of fields) {
      if (fieldOk(f, values[f.key])) continue;
      const t = trapFor(f, values[f.key]);
      if (t) return t;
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
    const memo = memoFor(room);
    pz.fields.forEach((f) => {
      const inp = body.querySelector(`input[data-key="${f.key}"]`);
      if (inp && memo.fields[f.key] != null) inp.value = memo.fields[f.key];
    });
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("검산하기");
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "duri", "빈칸이 있다. 모든 칸을 채워야 검산한다.");
        Sound.sfx.wrong(); focusEmptyField(body); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(body);
        return;
      }
      const allRight = pz.fields.every((f) => fieldOk(f, vals[f.key]));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "duri", text: "…잠깐. 다시 세 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        focusWrongField(body);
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
        setFeedback(body, "duri", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
      }
      const fieldsOk = pz.fields.every((f) => fieldOk(f, vals[f.key]));
      if (!fieldsOk) {
        markWrong(room);
        const w = pz.wrong || { who: "duri", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "duri", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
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
        setFeedback(body, "duri", "세 문 모두 답을 넣어야 해. 하나씩.");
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
        const w = pz.wrong || { who: "duri", text: "…잠깐. 문마다 묻는 게 달라." };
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
        setFeedback(body, "duri", "1번부터 6번까지야. 시간대 순서대로야.");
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
        audit.innerHTML = `<b>${esc(r.label)}</b> · 이 관측 카드의 시각은 <b>${esc(r.stamp)}</b>. 상자 라벨(05:00)과 다르다.`;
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
          if (!fb) fb = { who: "duri", text: "190 ÷ 1,000이 0.09가 되려면, 도수는 90이어야 해." };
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
    boxBtn.textContent = "05:00 상자 열기 · 관측 카드 10장";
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
          setFeedback(body, "duri", "세 칸을 다 채워. 04:00, 05:00, 그리고 그 비율.");
          Sound.sfx.wrong(); return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) {
          markWrong(room); recordTrap(room, trap.who, trap.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
        }
        const allOk = pz.fields.every((f) => fieldOk(f, vals[f.key]));
        if (!allOk) {
          markWrong(room);
          const w = pz.wrong || { who: "duri", text: "다시 세." };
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
        chip.setAttribute("aria-label", `${t.no}번 관측 카드`);
        chip.addEventListener("click", () => {
          Sound.sfx.click();
          grid.querySelectorAll(".tape-chip").forEach((x) => x.classList.remove("on"));
          chip.classList.add("on");
          audit.innerHTML = `#${t.no} · 관측 카드에 찍힌 시각 <b>${esc(t.stamp)}</b>${t.odd ? " — 상자 라벨과 다르다." : ""}`;
          if (t.odd) {
            chip.classList.add("odd");
            found.odd = true;
            prog().tapeFound = true;
            prog().tapeFoundNo = t.no;
            save();
            Sound.sfx.pickup();
            setFeedback(body, "duri", "찾았어. 7번. 04:00:01. …상자 라벨은 상자의 것이지, 관측 카드의 것이 아니야.");
            showFields();
          }
        });
        grid.appendChild(chip);
      });
      tapeWrap.appendChild(grid);
      const fallback = document.createElement("div");
      fallback.className = "tape-fallback";
      fallback.innerHTML = `<label class="inline-num">관측 카드 번호 <input type="text" inputmode="numeric" maxlength="2" aria-label="관측 카드 번호"></label>`;
      const fb = document.createElement("button");
      fb.type = "button"; fb.className = "btn-ghost small"; fb.textContent = "찾기";
      fallback.appendChild(fb);
      tapeWrap.appendChild(fallback);
      const inp = fallback.querySelector("input");
      fb.addEventListener("click", () => {
        const n = Number(inp.value.trim());
        if (!n) return;
        const t = pz.tapes.find((x) => x.no === n);
        if (!t) { setFeedback(body, "duri", "1번부터 10번까지야."); return; }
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
        setFeedback(body, "duri", "0과 0에 가까운 수는 달라. 1은 0이 아니야.");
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
        setFeedback(body, "duri", "평균부터. 2, 4, 6, 8을 전부 더해.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
      }
      if (!pz.fields.every((f) => fieldOk(f, vals[f.key]))) {
        markWrong(room); const w = pz.wrong;
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "duri", "마지막 줄을 아직 고르지 않았어요. 이 문은, 적어야 닫혀요.");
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
        { text: "가면 시험관 베일", who: "yeoreum", feedback: "…아니야. 베일 시험관님이 이 문장을 쓴 건 아니잖아." },
        { text: "12년 전의 견습생", ok: true },
        { text: "이름을 남기지 않는다", who: "duri", feedback: "…이름 없는 기록은 다시 잃어버려. 쓴 사람을 남겨야 해." },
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

  /* 연속 오답 잠금 */
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    /* 정답·고친 답을 낸 뒤에는 예약된 연속 오답 잠금을 취소한다 — 다음 단계나 해설 위에 잠금이 뜨지 않게 */
    clearPendingLock();
  }
  /* 연속 오답 잠금 — 3초 뒤에 스스로 풀린다.
     카드 안에 넣으면 스크롤된 시트에서 덮개가 시야 밖으로 밀리므로 화면에 고정해 붙인다. */
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (!$("puzzleModal").classList.contains("open")) return; /* 퍼즐 밖(방 화면)에서는 잠그지 않는다 */
    if (document.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = `<div class="pz-lock-box"><b>잠깐 멈춘다</b>
      <span>봉인이 스스로 걸렸다. <em>3</em>초 뒤에 다시 열린다.</span></div>`;
    document.body.appendChild(wrap);
    bodyEl.classList.add("locked");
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

    const memo = memoFor(room);
    let idx = Math.min(memo.step || 0, Math.max(0, steps.length - 1));
    let stepShown = false;
    /* 다음 단계로 넘어갈 때 키보드로 조작 중이었으면 새 단계의 첫 조작 칸으로 초점을 넘긴다 —
       단추가 비활성이 되며 초점이 본문(body)으로 튀어 Tab이 닫기 X로 가고, 이어서 타이핑해도
       칸에 들어가지 않던 것. 마우스·터치 조작 때는 건드리지 않는다. */
    function focusStepEntry() {
      if (!kbMode || !$("puzzleModal").classList.contains("open")) return;
      const ae = document.activeElement;
      if (ae && ae !== document.body && stepWrap.contains(ae)) return;
      const el = stepWrap.querySelector("input[data-key]:not([disabled])")
        || stepWrap.querySelector("input:not([type=hidden]):not([disabled])")
        || stepWrap.querySelector(".opt:not([disabled])")
        || stepWrap.querySelector("button:not([disabled])");
      if (!el) return;
      try { el.focus({ preventScroll: true }); if (el.select) el.select(); }
      catch (e) { try { el.focus(); } catch (e2) {} }
    }
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) { d.classList.remove("now"); d.classList.add(ok ? "ok" : "now"); }
    }
    function fail(w) {
      /* 선택지의 오답 문구는 feedback, 함정 표의 문구는 text 에 있다 */
      const msgText = w && (w.feedback || w.text);
      const msg = msgText ? { who: (w.who || "duri"), text: msgText }
        : (pz.wrong || { who: "duri", text: "다시 봐라." });
      recordTrap(room, msg.who, msg.text);
      Sound.sfx.wrong();
      shakeCard();
      setFeedback(body, msg.who, msg.text);
      markWrong(room);
    }
    function next(ms) {
      markStep(idx, true);
      resetStreak(room);
      idx += 1;
      memo.step = idx;
      pzLater(renderStep, ms || 420);
    }
    function renderStep() {
      const step = steps[idx];
      if (steps.length > 1) steps.forEach((x, i) => { if (i < idx) markStep(i, true); });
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
        intersect: stepIntersect,
        elim: stepElim,
        grid: stepGrid,
        tiles: stepTiles,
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
      step.fields.forEach((f) => {
        const inp = stepWrap.querySelector(`input[data-key="${f.key}"]`);
        if (inp && memo.fields[f.key] != null) inp.value = memo.fields[f.key];
      });
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      stepWrap.appendChild(actions);
      btn.addEventListener("click", () => {
        const vals = readFields(stepWrap);
        if (step.fields.some((f) => vals[f.key] === "")) {
          setFeedback(body, "duri", "빈칸이 있다. 모든 칸을 채워야 검산한다.");
          Sound.sfx.wrong();
          focusEmptyField(stepWrap);
          return;
        }
        const trap = findTrap(step.fields, vals);
        if (trap) { fail(trap); focusWrongField(stepWrap); return; }
        if (!step.fields.every((f) => fieldOk(f, vals[f.key]))) { fail(step.wrong); focusWrongField(stepWrap); return; }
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
        if (!raw) { setFeedback(body, "duri", "x와 부등호를 함께 적어라. 예: x>1."); Sound.sfx.wrong(); return; }
        const got = parseIneq(raw);
        if (!got) {
          setFeedback(body, "duri", "그 형태는 읽을 수 없다. 'x'와 부등호, 수를 함께 적어라. 예: x>1.");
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
          fail({ who: "duri", text: wantFilled
            ? "경계를 포함해야 한다. '크거나 같다', '작거나 같다'면 채운 점이다."
            : "경계를 포함하지 않는다. '크다', '작다'면 빈 점이다." });
          return;
        }
        if (numEq(st.v, want.v) && st.dir !== wantDir) {
          fail({ who: "duri", text: "방향이 반대다. 3보다 큰 수가 해인가, 작은 수가 해인가." });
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
          setFeedback(body, "duri", "아직 아무것도 칠하지 않았다.");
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
        if (picked.has(0)) { fail({ who: "duri", text: "0은 자연수가 아니에요. 자연수는 1부터예요." }); return; }
        const top = targets[targets.length - 1];
        if (!picked.has(top)) { fail({ who: "duri", text: `경계 ${top}을 포함해야 한다. ${top}을 넣으면 참이다.` }); return; }
        const over = [...picked].find((v) => v > top);
        if (over != null) { fail({ who: "duri", text: `${over}는 해가 아니다. 식에 넣어 보면 넘는다.` }); return; }
        const miss = targets.find((v) => !picked.has(v));
        if (miss != null) { fail({ who: "duri", text: `${miss}가 빠졌다. ${miss}도 해다.` }); return; }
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
        if (total() > limit) { fail(step.over || { who: "duri", text: "넘었습니다. 다시 계산해요." }); return; }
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
        if (st.a !== 1) { fail({ who: "duri", text: "x의 계수가 아직 1이 아니다. 나누거나 뒤집어서 1로 만들어라." }); return; }
        if (st.op === want.op && !numEq(st.b, want.b)) { fail({ who: "duri", text: "부호가 틀렸다. 양변의 부호를 함께 바꿔라." }); return; }
        fail(step.wrong);
      });
      paint();
    }

    /* ── 마지막 줄 고르기 ── */
    /* ── 식 표기 도우미 ── */
    function eqText(a, b, c) {
      const parts = [];
      [['x', a], ['y', b]].forEach(([ch, k]) => {
        if (!k) return;
        const abs = Math.abs(k);
        const body = (abs === 1 ? '' : String(abs)) + ch;
        parts.push({ s: k < 0 ? '−' : '+', body });
      });
      let out = '';
      parts.forEach((p, i) => {
        if (i === 0) out += (p.s === '−' ? '−' : '') + p.body;
        else out += ' ' + p.s + ' ' + p.body;
      });
      const cc = Math.round(c * 1e6) / 1e6;
      return out + ' = ' + (cc < 0 ? '−' + Math.abs(cc) : String(cc));
    }

    /* ── 두 직선 교차판 ── */
    function stepIntersect(step) {
      const minX = step.minX != null ? step.minX : 0;
      const maxX = step.maxX != null ? step.maxX : 9;
      const minY = step.minY != null ? step.minY : 0;
      const maxY = step.maxY != null ? step.maxY : 9;
      const nx = maxX - minX + 1, ny = maxY - minY + 1;
      const l1 = step.l1, l2 = step.l2;
      const wrap = document.createElement('div');
      wrap.className = 'ix-gadget';
      stepWrap.appendChild(wrap);

      const legend = document.createElement('div');
      legend.className = 'ix-legend';
      legend.innerHTML = `<span class="ix-chip l1">${esc(l1.label)}</span><span class="ix-chip l2">${esc(l2.label)}</span>`;
      wrap.appendChild(legend);

      const stage = document.createElement('div');
      stage.className = 'ix-stage';
      const plot = document.createElement('div');
      plot.className = 'ix-plot';
      plot.style.setProperty('--nx', nx);
      plot.style.setProperty('--ny', ny);
      const grid = document.createElement('div');
      grid.className = 'ix-grid';
      plot.appendChild(grid);
      stage.appendChild(plot);
      wrap.appendChild(stage);

      const cells = [];
      for (let y = maxY; y >= minY; y -= 1) {
        for (let x = minX; x <= maxX; x += 1) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ix-cell';
          b.dataset.x = x;
          b.dataset.y = y;
          b.setAttribute('aria-label', `x ${x}, y ${y}`);
          grid.appendChild(b);
          cells.push(b);
        }
      }

      function pctX(v) { return ((v - minX + 0.5) / nx) * 100; }
      function pctY(v) { return ((maxY - v + 0.5) / ny) * 100; }
      function clip(eq) {
        const pts = [];
        if (Math.abs(eq.b) > 1e-9) {
          [minX, maxX].forEach((x) => {
            const y = (eq.c - eq.a * x) / eq.b;
            if (y >= minY - 1e-9 && y <= maxY + 1e-9) pts.push([x, y]);
          });
        }
        if (Math.abs(eq.a) > 1e-9) {
          [minY, maxY].forEach((y) => {
            const x = (eq.c - eq.b * y) / eq.a;
            if (x >= minX - 1e-9 && x <= maxX + 1e-9) pts.push([x, y]);
          });
        }
        if (pts.length < 2) return null;
        let best = null, bd = -1;
        for (let i = 0; i < pts.length; i += 1) {
          for (let j = i + 1; j < pts.length; j += 1) {
            const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
            if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
          }
        }
        return best;
      }
      [l1, l2].forEach((eq, i) => {
        const seg = clip(eq);
        if (!seg) return;
        const [p, q] = seg;
        const x1 = pctX(p[0]), y1 = pctY(p[1]);
        const x2 = pctX(q[0]), y2 = pctY(q[1]);
        const dx = (x2 - x1) / 100, dy = (y2 - y1) / 100;
        const len = Math.hypot(dx, dy) * 100;
        const ang = Math.atan2(dy, dx) * 180 / Math.PI;
        const line = document.createElement('div');
        line.className = 'ix-line l' + (i + 1);
        line.style.left = x1 + '%';
        line.style.top = y1 + '%';
        line.style.width = len + '%';
        line.style.transform = `rotate(${ang}deg)`;
        plot.appendChild(line);
      });

      const ship = document.createElement('div');
      ship.className = 'ix-ship';
      plot.appendChild(ship);

      const read = document.createElement('div');
      read.className = 'ix-read';
      wrap.appendChild(read);

      const ctl = document.createElement('div');
      ctl.className = 'ix-ctl';
      ctl.innerHTML = `<div class="ix-pad"><span>x</span><button type="button" class="si-btn" data-act="x-">−</button><b class="ix-xv">0</b><button type="button" class="si-btn" data-act="x+">+</button></div>
        <div class="ix-pad"><span>y</span><button type="button" class="si-btn" data-act="y-">−</button><b class="ix-yv">0</b><button type="button" class="si-btn" data-act="y+">+</button></div>`;
      wrap.appendChild(ctl);
      const q = document.createElement('div');
      q.className = 'puzzle-question small';
      q.textContent = step.prompt || '두 직선이 만나는 점을 고르세요.';
      wrap.appendChild(q);
      const actions = document.createElement('div');
      actions.className = 'puzzle-actions';
      const btn = submitButton('이 자리에 세운다');
      actions.appendChild(btn);
      wrap.appendChild(actions);

      const cur = { x: Math.round((minX + maxX) / 2), y: Math.round((minY + maxY) / 2) };
      let solved = false;
      function val(eq) { return eq.a * cur.x + eq.b * cur.y; }
      function bothOk() { return numEq(val(l1), l1.c) && numEq(val(l2), l2.c); }
      function paint() {
        ship.style.left = pctX(cur.x) + '%';
        ship.style.top = pctY(cur.y) + '%';
        ctl.querySelector('.ix-xv').textContent = String(cur.x);
        ctl.querySelector('.ix-yv').textContent = String(cur.y);
        cells.forEach((c) => {
          c.classList.toggle('on', Number(c.dataset.x) === cur.x && Number(c.dataset.y) === cur.y);
        });
        read.innerHTML = [l1, l2].map((eq) => {
          const v = val(eq);
          const ok = numEq(v, eq.c);
          return `<span class="ix-row ${ok ? 'ok' : ''}">${esc(eq.label)} · 지금 <b>${v}</b> ${ok ? '만족' : `— ${eq.c}이어야 함`}</span>`;
        }).join('');
        if (bothOk()) win();
      }
      function win() {
        if (solved) return;
        solved = true;
        btn.disabled = true;
        ship.classList.add('ok');
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || 'duri', step.done.text || '두 규칙을 다 지켰다.');
        setTimeout(() => next(520), 620);
      }
      function stepTo(dx, dy) {
        const nxv = Math.min(maxX, Math.max(minX, cur.x + dx));
        const nyv = Math.min(maxY, Math.max(minY, cur.y + dy));
        if (nxv === cur.x && nyv === cur.y) return;
        const fb = body.querySelector('.fb');
        if (fb) fb.remove();
        cur.x = nxv; cur.y = nyv;
        paint();
      }
      cells.forEach((c) => {
        c.addEventListener('click', () => {
          if (solved) return;
          Sound.sfx.click();
          const fb = body.querySelector('.fb');
          if (fb) fb.remove();
          cur.x = Number(c.dataset.x);
          cur.y = Number(c.dataset.y);
          paint();
        });
      });
      ctl.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        Sound.sfx.click();
        const a = b.dataset.act;
        if (a === 'x-') stepTo(-1, 0);
        if (a === 'x+') stepTo(1, 0);
        if (a === 'y-') stepTo(0, -1);
        if (a === 'y+') stepTo(0, 1);
      });
      btn.addEventListener('click', () => {
        if (solved) return;
        if (bothOk()) { win(); return; }
        fail(step.soft || step.wrong || { who: 'duri', text: '한 규칙만 지켰어. 둘 다 지켜야 해.' });
      });
      paint();
    }

    /* ── 가감 접시 ── */
    function stepElim(step) {
      const eqs = step.eqs || [];
      const flip = [false, false];
      const wrap = document.createElement('div');
      wrap.className = 'el-gadget';
      stepWrap.appendChild(wrap);

      const plates = document.createElement('div');
      plates.className = 'el-plates';
      wrap.appendChild(plates);
      const cards = eqs.map((eq, i) => {
        const card = document.createElement('div');
        card.className = 'el-card';
        card.innerHTML = `<div class="el-eq"></div><button type="button" class="el-flip" data-i="${i}">부호 바꾸기</button>`;
        plates.appendChild(card);
        return card;
      });

      const ctl = document.createElement('div');
      ctl.className = 'puzzle-actions';
      const addBtn = submitButton('접시에 겹쳐 더한다');
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-ghost';
      resetBtn.textContent = '처음으로';
      ctl.appendChild(addBtn);
      ctl.appendChild(resetBtn);
      wrap.appendChild(ctl);
      const out = document.createElement('div');
      out.className = 'el-out';
      wrap.appendChild(out);
      const q = document.createElement('div');
      q.className = 'puzzle-question small';
      q.textContent = step.prompt || '한 문자를 없애고 해를 순서쌍으로 적으세요.';
      wrap.appendChild(q);

      let solved = false;
      function paintCards() {
        eqs.forEach((eq, i) => {
          const k = flip[i] ? -1 : 1;
          cards[i].querySelector('.el-eq').textContent = eqText(eq.a * k, eq.b * k, eq.c * k);
          cards[i].classList.toggle('flipped', flip[i]);
          cards[i].querySelector('.el-flip').textContent = flip[i] ? '되돌리기' : '부호 바꾸기';
        });
      }
      function resetOut() {
        out.innerHTML = '';
        addBtn.disabled = false;
      }
      cards.forEach((card, i) => {
        card.querySelector('.el-flip').addEventListener('click', () => {
          if (solved) return;
          Sound.sfx.click();
          flip[i] = !flip[i];
          paintCards();
          resetOut();
          const fb = body.querySelector('.fb');
          if (fb) fb.remove();
        });
      });
      resetBtn.addEventListener('click', () => {
        if (solved) return;
        Sound.sfx.click();
        flip[0] = false;
        flip[1] = false;
        paintCards();
        resetOut();
      });

      addBtn.addEventListener('click', () => {
        if (solved) return;
        Sound.sfx.click();
        const A = eqs.reduce((s, e, i) => s + e.a * (flip[i] ? -1 : 1), 0);
        const B = eqs.reduce((s, e, i) => s + e.b * (flip[i] ? -1 : 1), 0);
        const C = eqs.reduce((s, e, i) => s + e.c * (flip[i] ? -1 : 1), 0);
        out.innerHTML = '';
        const sum = document.createElement('div');
        sum.className = 'el-sum';
        sum.innerHTML = `<span class="el-sum-label">겹친 접시</span><b>${eqText(A, B, C)}</b>`;
        out.appendChild(sum);
        if (A !== 0 && B !== 0) {
          const msg = document.createElement('div');
          msg.className = 'el-msg';
          msg.textContent = 'x도 y도 남았다. 하나가 사라져야 풀 수 있다. 카드 하나의 부호를 바꿔 보자.';
          out.appendChild(msg);
          Sound.sfx.wrong();
          if (step.combineWrong) setFeedback(body, step.combineWrong.who || 'duri', step.combineWrong.text);
          return;
        }
        Sound.sfx.chime();
        addBtn.disabled = true;
        const one = document.createElement('div');
        one.className = 'el-one';
        one.innerHTML = A === 0
          ? `<b>y</b>만 남았다 · ${B}y = ${C} → y = ${Math.round((C / B) * 1e6) / 1e6}`
          : `<b>x</b>만 남았다 · ${A}x = ${C} → x = ${Math.round((C / A) * 1e6) / 1e6}`;
        out.appendChild(one);
        const fields = step.fields || [{ key: 'xy', kind: 'pair', label: '해 (x, y)', example: '예: (2, 1)', width: 14, answer: step.answer, traps: step.traps }];
        const fwrap = document.createElement('div');
        out.appendChild(fwrap);
        buildFields(fwrap, fields);
        const act = document.createElement('div');
        act.className = 'puzzle-actions';
        const ok = submitButton('해 확인');
        act.appendChild(ok);
        out.appendChild(act);
        ok.addEventListener('click', () => {
          const vals = readFields(fwrap);
          const val = vals[fields[0].key];
          if (val === '' || parsePair(val) == null) {
            setFeedback(body, 'duri', '순서쌍으로 적어라. 예: (4, 2).');
            Sound.sfx.wrong();
            return;
          }
          const trap = trapFor(fields[0], val);
          if (trap) { fail(trap); return; }
          if (!pairEq(val, fields[0].answer)) { fail(step.wrong); return; }
          solved = true;
          ok.disabled = true;
          Sound.sfx.pickup();
          next(460);
        });
      });
      paintCards();
    }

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

    /* ── 확대 격자 — 종이 도형을 배로 키우고 타일을 손으로 센다 ── */
    function stepGrid(step) {
      const cols = step.cols || 8, rows = step.rows || 9;
      const sw = step.shapeW || 2, sh = step.shapeH || 3;
      const target = step.targetScale || 2;
      const kmax = step.maxScale || 3;
      let k = (memo.grid && memo.grid.k) || 1;
      const filled = new Set((memo.grid && memo.grid.filled) || []);
      const wrap = document.createElement("div");
      wrap.className = "sg-gadget";
      stepWrap.appendChild(wrap);

      const dial = document.createElement("div");
      dial.className = "sg-dial";
      dial.innerHTML = `<span class="sg-cap">배율 손잡이</span>
        <button type="button" class="si-btn" data-k="-1" aria-label="배율 줄이기">−</button>
        <b class="sg-k">1배</b>
        <button type="button" class="si-btn" data-k="1" aria-label="배율 키우기">+</button>`;
      wrap.appendChild(dial);

      const board = document.createElement("div");
      board.className = "sg-board";
      board.style.setProperty("--cols", cols);
      board.style.setProperty("--rows", rows);
      wrap.appendChild(board);

      const legend = document.createElement("div");
      legend.className = "sg-legend";
      wrap.appendChild(legend);

      const ctl = document.createElement("div");
      ctl.className = "sg-ctl";
      ctl.innerHTML = `<button type="button" class="btn-ghost small" data-act="row">가로 한 줄 채우기</button>
        <button type="button" class="btn-ghost small" data-act="clear">다시 세기</button>`;
      wrap.appendChild(ctl);

      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.prompt || "늘어난 탑 밑면을 타일로 모두 덮어 세세요.";
      wrap.appendChild(q);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("센 타일 확인");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      const cells = [];
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const c = document.createElement("button");
          c.type = "button";
          c.className = "sg-cell";
          c.dataset.x = x;
          c.dataset.y = y;
          c.setAttribute("aria-label", `가로 ${x + 1}, 세로 ${y + 1}`);
          c.addEventListener("click", () => {
            if (!inFig(x, y)) { Sound.sfx.click(); return; }
            const key = x + "," + y;
            if (filled.has(key)) filled.delete(key); else filled.add(key);
            Sound.sfx.pen();
            paint();
          });
          board.appendChild(c);
          cells.push(c);
        }
      }
      function inFig(x, y) { return x < sw * k && y < sh * k; }
      function ghostCell(x, y) { return x < sw && y < sh; }
      function paint() {
        cells.forEach((c) => {
          const x = Number(c.dataset.x), y = Number(c.dataset.y);
          const inside = inFig(x, y);
          const on = inside && filled.has(x + "," + y);
          c.classList.toggle("in", inside);
          c.classList.toggle("on", on);
          c.classList.toggle("ghost", k > 1 && ghostCell(x, y) && !on);
        });
        legend.innerHTML = `<span class="sg-chip">1배일 때 ${sw * sh}칸</span><span class="sg-count">센 타일 <b>${filled.size}</b></span>`;
        dial.querySelector(".sg-k").textContent = k + "배";
        memo.grid = { k, filled: Array.from(filled) };
      }
      function setK(nk) {
        const nextK = Math.max(1, Math.min(kmax, nk));
        if (nextK === k) return;
        k = nextK;
        filled.clear();
        paint();
        Sound.sfx.lockClick();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      }
      function fillRow() {
        for (let y = 0; y < sh * k; y += 1) {
          let done = true;
          for (let x = 0; x < sw * k; x += 1) {
            if (!filled.has(x + "," + y)) { done = false; break; }
          }
          if (done) continue;
          for (let x = 0; x < sw * k; x += 1) filled.add(x + "," + y);
          Sound.sfx.pen();
          paint();
          return;
        }
      }
      dial.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        setK(k + Number(b.dataset.k));
      });
      ctl.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        Sound.sfx.click();
        if (b.dataset.act === "row") fillRow();
        if (b.dataset.act === "clear") { filled.clear(); paint(); }
      });
      btn.addEventListener("click", () => {
        if (k !== target) {
          fail(step.scaleWrong || { who: "duri", text: `손잡이가 ${k}배다. ${target}배로 맞춰야 이 방의 유리가 된다.` });
          return;
        }
        const total = sw * sh * k * k;
        if (!filled.size) {
          setFeedback(body, "duri", "아직 아무것도 세지 않았다. 탑 밑면을 타일로 덮어라.");
          Sound.sfx.wrong();
          return;
        }
        if (filled.size !== total) {
          fail(step.wrong || { who: "duri", text: "아직 다 세지 않았다. 탑 밑면 전체를 덮어야 한다." });
          return;
        }
        btn.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "duri", step.done.text || "");
        next(560);
      });
      paint();
    }

    /* ── 피타고라스 타일 저울 — 두 변의 제곱과 빗변의 제곱을 맞춘다 ── */
    function stepTiles(step) {
      const a = step.a || 3, b = step.b || 4;
      const maxC = step.maxC || Math.max(a, b) + 6;
      let c = (memo.tiles && memo.tiles.c) || Math.max(1, Math.round((a + b) / 2));
      const wrap = document.createElement("div");
      wrap.className = "pt-gadget";
      stepWrap.appendChild(wrap);
      wrap.innerHTML = `
        <div class="pt-beam">
          <div class="pt-pan left">
            <div class="pt-block" data-b="a"></div>
            <div class="pt-block" data-b="b"></div>
          </div>
          <div class="pt-pivot"><span>${esc(step.label || "")}</span></div>
          <div class="pt-pan right"><div class="pt-block big" data-b="c"></div></div>
        </div>
        <div class="pt-read"></div>
        <div class="pt-ctl">
          <span class="sg-cap">긴 변 c</span>
          <button type="button" class="si-btn" data-c="-1" aria-label="c 줄이기">−</button>
          <b class="pt-c">${c}</b>
          <button type="button" class="si-btn" data-c="1" aria-label="c 키우기">+</button>
          <label class="pt-num"><span>직접</span><input type="text" inputmode="numeric" maxlength="2" aria-label="c 직접 입력"></label>
        </div>`;
      const beam = wrap.querySelector(".pt-beam");
      const read = wrap.querySelector(".pt-read");
      const cEl = wrap.querySelector(".pt-c");
      const cInput = wrap.querySelector(".pt-num input");
      const leftA = wrap.querySelector('.pt-block[data-b="a"]');
      const leftB = wrap.querySelector('.pt-block[data-b="b"]');
      const rightC = wrap.querySelector('.pt-block[data-b="c"]');

      function blockHTML(n, name) {
        /* 타일 한 칸의 크기를 비슷하게 두고, 넓이가 눈으로 비교되도록 변 길이에 비례해 키운다 */
        const px = Math.max(26, Math.min(96, n * 12));
        return `<div class="pt-grid" style="--n:${n};width:${px}px">${'<i></i>'.repeat(n * n)}</div>
          <div class="pt-cap">${esc(name)} = ${n * n}칸</div>`;
      }
      leftA.innerHTML = blockHTML(a, `${a} × ${a}`);
      leftB.innerHTML = blockHTML(b, `${b} × ${b}`);

      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.prompt || "긴 변 c를 골라 저울을 맞추세요.";
      wrap.appendChild(q);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("저울 확인");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      const sum = a * a + b * b;
      function paint() {
        rightC.innerHTML = blockHTML(c, `${c} × ${c}`);
        const cc = c * c;
        cEl.textContent = String(c);
        beam.classList.toggle("balanced", cc === sum);
        beam.classList.toggle("left-heavy", cc < sum);
        beam.classList.toggle("right-heavy", cc > sum);
        read.innerHTML = `<span class="pt-eq">${a}² + ${b}² = ${a * a} + ${b * b} = <b>${sum}</b></span>
          <span class="pt-eq">c² = ${c} × ${c} = <b>${cc}</b></span>
          <span class="pt-state">${cc === sum ? "수평 · 두 넓이가 같아요" : cc < sum ? "오른쪽이 가벼워요 · c를 키우세요" : "오른쪽이 무거워요 · c를 줄이세요"}</span>`;
        if (document.activeElement !== cInput && cInput.value !== String(c)) cInput.value = String(c);
        memo.tiles = { c };
      }
      function setC(nv) {
        c = Math.max(1, Math.min(maxC, Math.round(nv)));
        paint();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      }
      wrap.querySelector(".pt-ctl").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        if (!t) return;
        Sound.sfx.click();
        setC(c + Number(t.dataset.c));
      });
      /* 입력칸에는 지금 값이 미리 적혀 있다 — 눌러서 잡으면 내용을 골라 둬 숫자를 치면 이어 붙지(9→19) 않게.
         focus에서만 select하면 클릭 뒤 커서 놓기가 골라 둔 것을 풀어 버려, 누를 때의 기본 커서 놓기를 막고
         직접 초점과 선택을 잡는다 (초점이 가면 휴대폰 키보드는 그대로 올라온다) */
      cInput.addEventListener("focus", () => { try { cInput.select(); } catch (e) {} });
      cInput.addEventListener("mousedown", (e) => {
        e.preventDefault();
        try { cInput.focus(); cInput.select(); } catch (err) {}
      });
      cInput.addEventListener("input", () => { cInput.value = cInput.value.replace(/[^0-9]/g, ""); });
      cInput.addEventListener("change", () => { if (cInput.value !== "") setC(Number(cInput.value)); });
      cInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          /* Enter 한 번으로 값 반영과 '저울 확인' 제출까지 — 그냥 blur되면 초점이 본문으로 떨어졌다 */
          if (cInput.value !== "" && !btn.disabled) { setC(Number(cInput.value)); btn.click(); }
        }
      });
      btn.addEventListener("click", () => {
        if (c === step.c && c * c === sum) {
          btn.disabled = true;
          Sound.sfx.pickup();
          if (step.done) setFeedback(body, step.done.who || "duri", step.done.text || "");
          next(560);
          return;
        }
        if (c === a + b) {
          fail({ who: "duri", text: `${a}${numJosa(a, "과", "와")} ${b}${numJosa(b, "을", "를")} 그대로 더했다. 저울은 길이가 아니라 넓이를 잰다. 각각 제곱해서 더해라.` });
          return;
        }
        if (c * c < sum) {
          fail({ who: "duri", text: `c² = ${c * c}. ${a * a} + ${b * b} = ${sum}보다 작다. 오른쪽이 가볍다.` });
          return;
        }
        fail(step.wrong || { who: "duri", text: `c² = ${c * c}. ${sum}보다 크다. 오른쪽이 무겁다.` });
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
        "겉봉인 여섯 고리",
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
    if (dialogueOpen()) return; /* 대사 중에는 단서 시트를 겹쳐 열지 않는다 */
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
    let hints = 0, wrong = 0;
    for (const n of [1, 2]) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
    }
    return { hints, wrong };
  }

  /* ─────────── 엔딩 컷신 — 컷마다 한 줄 자막, 마지막 컷에서 문장이 남는다 ─────────── */
  const endFilm = { timer: null, finish: null };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    const wrap = $("endCinema");
    if (wrap) { wrap.hidden = true; wrap.classList.remove("off"); }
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
    $("endName").innerHTML = `<b>${esc(state.name || "다온")}</b> · ${esc(GAME.meta.title)} EP15 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">경과 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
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
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">봉인은 언제나 검산에서 열립니다.</span></div>`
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
    playEndingCuts(kind);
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
  let pwBusy = false;
  function submitPassword() {
    if (pwBusy) return;
    const key = (v) => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const raw = ($("passwordInput").value || "").trim();
    const want = GAME.meta.password;
    const ok = raw !== "" && key(raw) === key(want);
    const msg = $("passwordMsg");
    if (!ok) {
      msg.textContent = "그 봉인은 아직 풀리지 않는다.";
      msg.classList.remove("ok");
      Sound.sfx.wrong();
      const card = $("passwordModal").querySelector(".modal-card");
      card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      return;
    }
    pwBusy = true;
    msg.textContent = "봉인이 풀린다.";
    msg.classList.add("ok");
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      closeModal("passwordModal");
      Sound.playBgm();
      const has = Object.keys(prog(2).solved).length > 0 || prog(2).room > 0;
      startStage(2, { resume: has, label: "2단계 · 암호 입장" });
      pwBusy = false;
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
      state.name = name || "다온";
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
        $("restartLead").textContent = `이어서 할 봉인이 있습니다 · ${state.name || "다온"} · 겉봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 겉봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열리자마자 Enter·키 반복이 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        /* 전환 중 초점이 '1단계' 버튼에 남아 Enter 반복에 다시 닿지 않게 바로 뗀다 —
           다음 프레임에 '이어하기'가 초점을 받는다(tryFocus) */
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
      /* 끄기 직전에 확인음을 울린다 — 끄고 나면 무음이라 확인할 수 없다 */
      if (state.sfx) Sound.sfx.tick();
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100; Sound.setVolume(state.vol);
      const pct = $("setVolPct");
      if (pct) pct.textContent = Math.round(state.vol * 100) + "%";
      save();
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
        resetTimer = setTimeout(() => { clearInterval(resetTick); }, wait * 1000);
        return;
      }
      clearInterval(resetTick);
      saveBlocked = true;   /* 새로고침 직전 pagehide 저장이 지운 기록을 되살리지 않게 */
      clearSave();
      resetArmed = false;
      location.reload();
    });

    /* 초기화 버튼에 초점을 둔 채 Enter·Space를 누르고 있으면 키 반복으로 확인 클릭까지
       들어가 기록이 지워질 수 있다 — 반복 키 입력은 막고, 손으로 다시 누를 때만 확인한다 */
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
      /* 대사가 떠 있으면 핫스팟을 새로 열지 않고 그 대사를 넘긴다 */
      if (dialogueOpen()) {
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
      if (!dialogueOpen()) return;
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
      /* pointerup으로 지우면 시트 빈 곳을 짚기만 해도 방금 뜬 함정 설명이 사라진다.
         값을 다시 적을 때(input)만 지운다. */
      pbody.addEventListener("input", clearPuzzleFeedback, true);
      /* 3연속 오답 잠금 동안에는 클릭·키 활성화를 받지 않는다 — 포커스된 보기·입력칸에서 Enter를 눌러
         프로그램 클릭(b.click()·기본 버튼 활성화)으로 pointer-events를 우회해 답이 제출되던 경로를
         캡처 단계에서 막는다 */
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
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 적은 값·고른 보기·넘긴 단계가
           통째로 사라지지 않게. 닫기는 X 버튼·Esc로만.
           해설도 바깥 클릭으로 닫지 않는다 — 닫히면 다음 방 안내·엔딩으로 넘어가 읽던 해설이 사라지고,
           마지막 방에서는 엔딩이 시작되어 버린다. 닫기는 확인 버튼·Esc로 */
        if (e.target === m) { if (m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m); return; }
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
            /* 터치 기기에서 장치 시트를 열면 초점이 시트 카드(tabindex=-1)에 있다 —
               이때 Shift+Tab이 뒤 화면(대화 다시 보기 버튼 등)으로 샜다. 카드 등 목록 밖이면 안쪽 끝으로 돌린다 */
            if (list.indexOf(cur) === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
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
        if ($("screen-ending").classList.contains("active") && endFilm.finish) { endFilm.finish(); return; }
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
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사 중에는 구역 화살표를 무시한다 — 말이 끝나기 전에 다음 방으로 넘어가 대사가 잘리지 않게 */
        const dlgOpenNow = !$("dialogue").classList.contains("hidden");
        const transitioning = $("trOverlay") && $("trOverlay").classList.contains("on");
        if (!dlgOpenNow && !transitioning) {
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
      Object.assign(state, saved);
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      sanitizeState();
      /* 이전에 저장된 진행 시각은 복원하지 않는다 — 타이틀에 머문 시간이 기록에 붙지 않게 */
      state.stageStartedAt = 0;
    }
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = state.name && state.name !== "다온" ? state.name : "";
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
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨이 겹칠 수 있다 — 글꼴을 다 받은 뒤 다시 배치.
       타이틀·엔딩 화면에서는 재배치할 핫스팟이 없어 함께 돌리지 않는다(게임 화면일 때만). */
    const relayoutIfGame = () => { if ($("screen-game").classList.contains("active")) relayout(); };
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(relayoutIfGame);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", relayoutIfGame);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__ep7 = { state, GAME, startStage, showEnding };
})();
