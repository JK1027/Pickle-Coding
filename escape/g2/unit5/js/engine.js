/* ==========================================================================
   engine.js — 마법 아카데미 · 시간 미궁 EP13 「움직이는 발판」 진행 엔진
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(숫자·식 입력 / 기울기 발판 /
   두 점 자 / 마지막 각인판) · 단서 · 저장 · 두 엔딩 컷신 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "blankPage.ep05.v1";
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

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 장치를 열거나 틀렸을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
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
  let saveDisabled = false;   /* 진행 기록을 지운 직후 — 새로고침되는 동안 옛 상태를 다시 쓰지 않는다 */
  function saveNote() {
    const el = $("saveStateNote");
    if (!el) return;
    el.textContent = saveOk
      ? "진행 상황은 자동 저장됩니다."
      : "이 브라우저에서는 진행이 저장되지 않습니다. 창을 닫으면 처음부터 시작합니다.";
    const warn = $("saveWarn");
    if (warn) warn.hidden = saveOk;   /* 타이틀에서도 바로 알린다 */
  }
  function save() {
    if (saveDisabled) return;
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
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    placeToasts();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, ms);
  }
  /* 알림은 HUD와, 화면 위쪽에 붙어 있는 봉인 버튼 아래에서 띄운다 — 버튼을 가리지 않게 */
  function placeToasts() {
    const box = $("toasts");
    if (!box) return;
    /* 모달(z 60)이 열려 있으면 알림을 모달 위(z 76) 맨 위 여백에 띄운다 — 시트 뒤에 가려지지 않게 */
    if (anyModalOpen()) { box.style.top = "8px"; return; }
    const vh = window.innerHeight || 0;
    let bottom = 0;
    const hud = document.querySelector(".hud") || $("hud");
    if (hud) bottom = Math.max(bottom, hud.getBoundingClientRect().bottom);
    const fab = $("puzzleFab");
    if (fab) {
      const r = fab.getBoundingClientRect();
      if (r.height > 0 && r.top < vh * 0.35) bottom = Math.max(bottom, r.bottom);
    }
    /* 위쪽에 눕힌 가로 소지품이 있으면 그 아래에서 띄운다 — 세로 패널은 아래까지 길어 기준에서 뺀다 */
    const inv = $("inventory");
    if (inv && !inv.hidden && getComputedStyle(inv).display !== "none") {
      const ir = inv.getBoundingClientRect();
      if (ir.height > 4 && ir.bottom < vh * 0.62) bottom = Math.max(bottom, ir.bottom);
    }
    box.style.top = Math.round((bottom || 76) + 10) + "px";
  }
  let modalReturnFocus = null;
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
  function openModal(id, focusSel) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 보던 버튼을 기억한다 — 이미 모달이 열려 있으면(단서 다시 그리기 등)
       안쪽 칸으로 덮어쓰지 않는다(닫을 때 원래 버튼으로 돌아가게) */
    if (!anyModalOpen() && document.activeElement && document.activeElement !== document.body) modalReturnFocus = document.activeElement;
    m.classList.add("open");
    Sound.sfx.open();
    /* 카드는 늘 첫 줄부터 보여 준다 — 낮은 화면에서 가운데 버튼으로 초점이 가면
       스크롤이 중간으로 밀려 문제 지문과 그림 위쪽이 잘린 채 열린다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    let focusable = (focusSel && m.querySelector(focusSel)) || m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문을 가리지 않게. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    if (!(focusSel && m.querySelector(focusSel)) && touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const visible = (b) => !b.hidden && b.getClientRects().length > 0;
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat([...m.querySelectorAll("button:not(.close-x):not([disabled])")])
        .find((b) => b && visible(b));
      if (alt) focusable = alt;
    }
    /* 시트가 나타나는 transition(visibility .28s) 동안에는 focus()가 조용히 실패할 수 있어
       실제로 보이게 될 때까지 몇 번 다시 시도한다.
       탭을 떠났다 돌아왔을 때 초점이 모달 밖으로 풀리면(휴대폰 앱 전환 등) 다시 들이도록
       이 함수를 모달에 남겨 둔다 */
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
    placeToasts();
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    el._tryFocus = null;
    Sound.sfx.close();
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    /* 열기 전에 보던 자리로 초점을 돌려준다 — 키보드로 조작하던 사람이 길을 잃지 않게 */
    const back = modalReturnFocus;
    modalReturnFocus = null;
    if (back && back.isConnected && !anyModalOpen()) {
      try { back.focus({ preventScroll: true }); } catch (e) {}
    }
    if (el.id === "explainModal") afterExplanationClosed();
    if (el.id === "puzzleModal") {
      if (puzzleCleanup) { puzzleCleanup(); puzzleCleanup = null; }
      /* 퍼즐을 닫았으면 연속 오답 잠금도 함께 거둔다 — 닫고 바로 다시 열면 잠금이 풀린 채 새로 그려지지 않게 */
      stopLockdown();
    }
    placeToasts();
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
    if (!p.pz) p.pz = {};   /* 기믹 진행(레일·두 점 자) — 예전 저장에도 붙는다 */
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
      if (onSwap) onSwap();
      if (onDone) onDone();
      return;
    }
    tr.timers.forEach(clearTimeout);
    tr.timers = [];
    /* 방을 넘는 2.1초 동안은 다른 이동·장치 열기를 막는다 — 그 사이 화살표를 한 번 더
       누르면 앞 방의 입장 대사(onDone)가 취소된 채 다음 방으로 건너뛰어 버린다 */
    tr.busy = true;
    tr.timers.push(setTimeout(() => { tr.busy = false; }, 2800));   /* 안전망 — 타이머가 끊겨도 잠기지 않게 */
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
      $("setBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false");
      $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
      $("setSfx").classList.toggle("on", state.sfx);
      $("setSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false");
      $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
      $("setVol").value = Math.round(state.vol * 100);
      const vv = $("volVal");
      if (vv) vv.textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    if ($("showCodeBtn")) $("showCodeBtn").textContent = state.unlocked ? GAME.meta.password : "암호 보기";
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
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 꼬리글과 겹치지 않게 한다 */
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
      const replayDone2 = n === 2 && stageComplete(2);   /* 끝낸 2단계를 타이틀에서 다시 시작하는지 */
      resetStageProgress(n);
      /* 기록 시간은 1단계에서 새로 시작하고, 2단계는 그 위에 이어서 쌓는다 */
      if (n === 1) state.elapsed = 0;
      /* 함정 회고는 이번 여정 기준 — 1단계를 새로 시작하거나, 끝낸 2단계를 다시 읽을 때 비운다.
         1단계 일반 엔딩에서 2단계로 이어 갈 때는 1단계의 함정을 그대로 둔다 */
      if (n === 1 || replayDone2) state.traps = [];
      /* 2단계는 이어서 속봉인을 읽는 것 — 1단계에서 챙긴 도구를 그대로 이어 쓴다.
         암호로 바로 들어온 경우에도 기본 도구 셋은 주머니에 있다. */
      if (n === 2) {
        prog(2).items = Object.assign({ pencil: true, loupe: true, ruler: true }, prog(1).items || {}, prog(2).items || {});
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

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 봉인이 열리지 않는다 */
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
        $("puzzleFabText").textContent = room.fabLabel || "봉인 열기";
        fab.setAttribute("aria-label", room.fabLabel || "봉인 열기");
      } else {
        $("puzzleFabText").textContent = `단서 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 봉인을 열려면 남은 곳을 살펴보세요`);
      }
    }
    fab.hidden = false;
    /* 라벨이 길어져 버튼 폭이 바뀌면 핫스팟 자리를 다시 잡는다 — 버튼이 단서를 덮지 않게 */
    if (fab._w !== fab.offsetWidth) {
      fab._w = fab.offsetWidth;
      if (typeof relayout === "function") setTimeout(relayout, 30);
    }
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

  /* 이웃 방 배경을 미리 받아 둔다 — 방을 넘길 때 그림이 비어 보이는 순간을 줄인다 */
  const bgCache = {};
  function preloadNeighborBgs(index) {
    const sd = stageData();
    [sd.rooms[index + 1], sd.rooms[index - 1]].forEach((r) => {
      if (!r || !r.bg || bgCache[r.bg]) return;
      bgCache[r.bg] = new Image();
      bgCache[r.bg].src = r.bg;
    });
  }

  function enterRoom(index, opts = {}) {
    if (opts.transition && tr.busy) return;   /* 전환 연출 중 연타·키 반복으로 방을 건너뛰지 않게 */
    const sd = stageData();
    const room = sd.rooms[index];
    if (!room) return;
    prog().room = index;
    applyBright();
    preloadNeighborBgs(index);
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
      const need = Math.min(1, (span.hi - span.lo + 8) / 100); /* 핫스팟 + 여백이 다 보이는 가로 비율 */
      const fitH = fw / (16 / 9);                                /* 하나도 안 잘리는 높이 */
      let h = Math.min(avail, fitH / need);                      /* 조금 잘라서 물건을 크게 */
      h = Math.max(h, Math.min(avail, fitH));
      h = Math.round(h);
      /* 세로로 긴 화면에서는 장면을 HUD 바로 아래에 붙인다.
         가운데로 두면 위쪽에 빈 띠가 크게 남고, 반신이 장면 아래를 덮는다. */
      const yMid = Math.round(top + 2);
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
    let dlgBandT = null;
    if (dlg) {
      const r = dlg.getBoundingClientRect();
      const bt = parseFloat(getComputedStyle(dlg).bottom) || 0;
      const band = { x: r.left - base.left, y: H - bt - dlgH, w: r.width, h: dlgH + bt + 6 };
      if (H - bt - dlgH > 0) {
        dlgBandT = band;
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
      const areaOverObs = (r) => {
        let sum = 0;
        for (let i = 0; i < obs.length; i++) {
          const o = obs[i];
          const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
          const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
          if (ox > 0 && oy > 0) sum += ox * oy;
        }
        return sum;
      };
      const areaAt = (tx, ty) => areaOverObs({ x: tx - w / 2, y: ty - h / 2, w, h });
      /* 버튼만 보고 자리를 정하면, 가장자리·소지품 사이 같은 좁은 틈에 버튼이 끼어
         라벨(tagW×tagH)이 소지품 패널·안내 버튼 위에 깔린다(1024×768 회랑 끝 발판·마지막 각인판).
         놓아 둔 버튼 자리마다 '그 자리에서 라벨을 둘 수 있는 네 방향 중 가장 적게 가려지는 양'을
         함께 재어, 버튼과 라벨을 합친 발자리가 덜 겹치는 자리를 고른다. */
      const labelAt = (tx, ty) => {
        if (!tagW || !tagH) return 0;
        const bx = tx - w / 2, by = ty - h / 2;
        const rects = [
          { x: bx + w / 2 - tagW / 2, y: by + h + 8, w: tagW, h: tagH },
          { x: bx + w / 2 - tagW / 2, y: by - 8 - tagH, w: tagW, h: tagH },
          { x: bx + w + 8, y: by + h / 2 - tagH / 2, w: tagW, h: tagH },
          { x: bx - 8 - tagW, y: by + h / 2 - tagH / 2, w: tagW, h: tagH }
        ];
        let least = Infinity;
        rects.forEach((r) => {
          const inV = r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2;
          const a = inV ? areaOverObs(r) : Infinity;
          if (a < least) least = a;
        });
        return least === Infinity ? 99999 : least;
      };
      const footAt = (tx, ty) => areaAt(tx, ty) + labelAt(tx, ty);
      /* 지금 위치가 막혔으면, 닿아 있는 장애물마다 상/하/좌/우 후보를 만들고
         "가장 빨리 벗어나면서 가장 적게 움직이는" 자리를 고른다. */
      let best = { x: cx, y: cy, a: footAt(cx, cy) };
      for (let step = 0; step < 4 && best.a > 0; step++) {
        const r = { x: best.x - w / 2, y: best.y - h / 2, w, h };
        const cands = [];
        const push = (tx, ty) => {
          const x = limX(tx), y = limY(ty);
          cands.push({ x, y, a: footAt(x, y), d: Math.abs(x - best.x) + Math.abs(y - best.y) * 1.2 });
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
            const a = footAt(tx, ty);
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

    /* 2단계 — 라벨. 원들이 다 자리 잡은 뒤에 놓아, 라벨이 다른 핫스팟을 덮지 않게 한다.
       기준 자리(아래·위·오른쪽·왼쪽)가 UI·다른 핫스팟·먼저 놓인 라벨과 겹치면 네 자리 각각을
       가로·세로·대각으로 ±120px 밀어(--tag-dx/--tag-dy) 겹침 0인 자리를 찾는다.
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
      /* 기준 자리 — CSS 배치(버튼 가장자리 안쪽 기준 100% = 42px, 간격 7px, 보일 때 ±2px 이동)를 그대로 계산한다 */
      const raw = [
        { cls: "", base: { x: nx - tagW / 2, y: ny + h / 2 + 7 }, sx: 0, sy: 2, axis: "x" },
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 7 - tagH }, sx: 0, sy: -2, axis: "x" },
        { cls: "tag-right", base: { x: nx + w / 2 + 7, y: ny - tagH / 2 }, sx: 2, sy: 0, axis: "y" },
        { cls: "tag-left", base: { x: nx - w / 2 - 7 - tagW, y: ny - tagH / 2 }, sx: -2, sy: 0, axis: "y" }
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
      if (h.ifSolved && !roomSolved(room)) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const locked = !!(h.need && !hasItem(h.need));
      const usable = !!(h.need && state.heldItem === h.need && hasItem(h.need));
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
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return s + withBatchim;
    return s + ((c - 0xac00) % 28 ? withBatchim : without);
  }
  function objParticle(word) { return josa(word, "을", "를"); }
  function subjParticle(word) { return josa(word, "이", "가"); }
  /* 『돋보기』가 필요하다 — 받침은 안쪽 이름으로 가리고, 낫표는 밖에 둔다 */
  function needPhrase(id) {
    const nm = engineItemDef(id).name;
    return `『${nm}』${josa(nm, "이", "가").slice(nm.length)} 필요하다`;
  }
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
    /* 소지품 설명 칸(inv-desc)이 숨는 화면 — 좀은 화면·짧은 가로 — 에서는 손에 들 때 설명을 알림으로 보여 준다 */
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
      if (h && h.need === state.heldItem) el.classList.add("usable");
    });
  }
  function useItemFx(itemId) {
    const d = engineItemDef(itemId);
    const chip = document.querySelector(`.inv-slot[data-item="${itemId}"]`);
    if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
    toast(`${objParticle(d.name)} 쓴다`, "");
    Sound.sfx.lockClick();
  }

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·구역 화살표·단서/설정 버튼·소지품을 받지 않는다 —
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
        : [{ who: "harin", text: "지금은 안 열려. 다른 것부터 찾아보자." }];
      say(lines);
      toast(needPhrase(h.need), "warn");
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
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      toast((key ? "핵심 단서 기록 · " : "단서 기록 · ") + h.found, key ? "clue" : "");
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
    const fragName = state.stage === 1 ? "읽은 봉인" : "속봉인 조각";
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
    /* 방 입장·해설 대사가 떠 있는 동안에는 화살표로 방을 넘기지 않는다 — 탭은 대사를 넘기는 데 쓴다 */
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
    wrap.classList.toggle("paper", !!ch.paper);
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

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = ch ? ch.name : "룬의 목소리";
    const img = ch && ch.img ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(text)}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(".fb");
    if (!el) {
      /* 검산 줄 위에 붙인다 — 붙박이 검산 버튼이 피드백을 덮지 않게 */
      const actions = container.querySelector(".puzzle-actions");
      if (actions && actions.parentElement === container) actions.insertAdjacentHTML("beforebegin", feedbackBlock(who, text));
      else container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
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
      say(pz.needLines || [{ who: "harin", text: "아직 열 수 없어. 도구가 필요해." }]);
      toast(needPhrase(pz.need), "warn");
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
            { who: "harin", text: "잠깐. 이 봉인, 아직 열면 안 되겠다." },
            { who: "sion", text: `확인 안 한 단서가 ${gate.missing.length}개 남았어. 주변의 물건부터 보고 오자.` },
          ]);
      updateFab(room);
      return;
    }
    wrongStreak = 0;
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "RECORD DEVICE";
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
      slopeRail: renderSlopeRail,
      twoPointRuler: renderTwoPointRuler,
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

  /* ───────────────────────── 퍼즐: 공통 — 입력 정규화 ─────────────────────────
     주관식은 같은 값을 여러 꼴로 적을 수 있다. 띄어쓰기·전각 숫자·− 기호·분수(3/4)·
     소수(0.75)·끝의 마침표를 모두 같은 값으로 읽는다. */
  function normRaw(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[０-９ａ-ｚＡ-Ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[－−–—‒﹣]/g, "-")
      .replace(/[，,]/g, "")
      .replace(/\s+/g, "")
      .replace(/[。．]/g, ".")
      .replace(/[／⁄]/g, "/")
      .replace(/[＋]/g, "+")
      .replace(/[＝]/g, "=")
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
  /* ── 일차식 입력 — 동치 표현 허용 ──
     "y=2x+1" · "2x+1" · "y = 1 + 2x" · "y−2x=1" 같은 표기를 모두 (기울기, y절편)으로 읽는다.
     분수 계수(1/2x)와 소수 계수(−0.5x)도 같은 값으로 본다. */
  function linVal(t) {
    if (t === "" || t === "+") return 1;
    if (t === "-") return -1;
    if (t.includes("/")) {
      const p = t.split("/");
      if (p.length !== 2) return NaN;
      const n = Number(p[0] === "" ? 1 : p[0]), d = Number(p[1]);
      if (!isFinite(n) || !isFinite(d) || d === 0) return NaN;
      return n / d;
    }
    const v = Number(t);
    return isFinite(v) ? v : NaN;
  }
  /* 괄호는 항별 부호로 풀어 쓴다: -(a+b) → -a-b */
  function expandParens(expr) {
    while (/\(/.test(expr)) {
      const m = expr.match(/\(([^()]*)\)/);
      if (!m) break;
      const inner = m[1];
      const start = expr.lastIndexOf(m[0]);
      const before = expr.slice(0, start);
      const sign = before.endsWith("-") ? -1 : 1;
      const head = sign < 0 ? before.slice(0, -1) : before;
      const parts = inner.match(/[+-]?[^+-]+/g) || [];
      const flipped = parts.map((p) => (sign < 0 ? (p[0] === "-" ? "+" + p.slice(1) : "-" + p.replace(/^\+/, "")) : p)).join("");
      expr = head + (flipped === "" ? "0" : flipped) + expr.slice(start + m[0].length);
    }
    return expr;
  }
  /* 한 변의 식을 {x, y, c} 계수로 — 항을 x항·y항·상수로 나눠 더한다. 읽을 수 없으면 null */
  function linearSide(expr) {
    const terms = expr.match(/[+-]?[^+-]+/g);
    if (!terms) return { x: 0, y: 0, c: 0 };
    let x = 0, y = 0, c = 0;
    for (const raw of terms) {
      const t = raw.replace(/^\+/, "");
      const rest = t.replace(/[xy]/g, "");
      if (/[a-z]/.test(rest)) return null;
      const hasX = /x/.test(t), hasY = /y/.test(t);
      if (hasX && hasY) return null;          /* xy 는 일차식이 아니다 */
      const v = linVal(hasX || hasY ? rest : t);
      if (!isFinite(v)) return null;
      if (hasX) x += v; else if (hasY) y += v; else c += v;
    }
    return { x, y, c };
  }
  /* 일차식 문자열을 {a, b} 로 — 읽을 수 없으면 null
     y가 어느 쪽에 있든, 항이 섞여 있든 옮겨서 읽는다:
     "y=2x+1" · "2x+1" · "y = 1 + 2x" · "y−2x=1" · "2x−y=−1" · "2x−1=y" */
  function parseLinear(raw) {
    let s = normRaw(raw).toLowerCase();
    if (!s) return null;
    if (/x\^|x²|²/.test(s)) return null;      /* 이차 이상 */
    if (/\/\s*x/.test(s)) return null;        /* 분모에 x — y = 2/x */
    s = s.replace(/[{}()\[\]\s]/g, "");
    const eq = s.split("=");
    if (eq.length > 2) return null;
    const left = expandParens(eq[0]);
    /* 식만 적은 경우("2x+1")는 y = (적은 식) 으로 본다 */
    const right = eq.length === 2 ? expandParens(eq[1]) : "y";
    const L = linearSide(left);
    const R = linearSide(right);
    if (!L || !R) return null;
    /* (L.y−R.y)·y + (L.x−R.x)·x + (L.c−R.c) = 0  →  y = a x + b */
    const dy = L.y - R.y, dx = L.x - R.x, dc = L.c - R.c;
    if (Math.abs(dy) < 1e-12) return null;    /* y가 없는 식(세로선)은 일차함수가 아니다 */
    return { a: -dx / dy, b: -dc / dy };
  }
  function exprEq(raw, ans) {
    const p = parseLinear(raw), q = parseLinear(ans);
    if (!p || !q) return false;
    return Math.abs(p.a - q.a) < 1e-9 && Math.abs(p.b - q.b) < 1e-9;
  }
  function findExprTrap(fields, values) {
    for (const f of fields) {
      if (!f.expr || !f.trapExprs) continue;
      if (exprEq(values[f.key], f.answer)) continue;
      for (const k of Object.keys(f.trapExprs)) {
        if (exprEq(values[f.key], k)) return f.trapExprs[k];
      }
    }
    return null;
  }
  function fieldOk(f, v) { return f.expr ? exprEq(v, f.answer) : numEq(v, f.answer); }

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
    focusWrongField(body);
    wrongStreak += 1;
    if (wrongStreak > 0 && wrongStreak % 3 === 0) lockdown(body, 3);
  }
  let lockTimer = null, lockVeil = null, lockControls = null, lockWas = null;
  /* 연속 오답 잠금 덮개와 타이머를 거두고, 잠시 막아 둔 입력을 되돌린다 */
  function stopLockdown() {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    if (lockVeil) { lockVeil.remove(); lockVeil = null; }
    if (lockControls) {
      lockControls.forEach((el, i) => { if (!lockWas[i] && el.isConnected) el.disabled = false; });
      lockControls = null; lockWas = null;
    }
  }
  function lockdown(body, sec) {
    if (!body || document.querySelector(".lockdown")) return;
    const veil = document.createElement("div");
    veil.className = "lockdown";
    veil.innerHTML = `<div class="ld-card"><div class="ld-ring"></div>
      <div class="ld-title">봉인이 스스로 걸렸다</div>
      <div class="ld-count">${sec}</div>
      <div class="ld-sub">세 번 틀렸다. 숨을 고르고, 단서를 한 번 더 읽고 넣어 보자.</div></div>`;
    body.appendChild(veil);
    const controls = Array.prototype.slice.call(body.querySelectorAll("input, button"));
    const was = controls.map((el) => el.disabled);
    controls.forEach((el) => { el.disabled = true; });
    lockVeil = veil; lockControls = controls; lockWas = was;
    let left = sec;
    lockTimer = setInterval(() => {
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
    container.__fields = fields;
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
      /* 칸 폭(3)만 막으면 같은 값의 소수·분수 표기(7.0·14/2)가 잘려 들어가므로
         적어도 6자까지 받는다 — 판정은 numEq가 숫자로 바꿔서 한다 */
      input.maxLength = Math.max(f.width || 0, 6);
      input.placeholder = f.example || "?";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        /* 식 입력 칸은 x·y·=·+ 도 남긴다 (예: y=2x+1). 전각 문자는 그 자리에서 일반 문자로 바꾼다. */
        const keep = f.expr ? /[^0-9a-zA-Z=+\-./ ]/g : /[^0-9./-]/g;
        input.value = input.value
          .replace(/[０-９ａ-ｚＡ-Ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
          .replace(/[－−–—‒﹣]/g, "-")
          .replace(/[．。]/g, ".")
          .replace(/[／⁄]/g, "/")
          .replace(/[＋]/g, "+")
          .replace(/[＝]/g, "=")
          .replace(keep, "");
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
    if (withGuide) container.appendChild(inputGuide(fields));
    return grid;
  }
  /* 입력 형식 안내 — '숫자만' 표만 있고 지우면 사라지는 placeholder 대신, 칸 아래에 늘 남는 한 줄 */
  function inputGuide(fields) {
    const el = document.createElement("div");
    el.className = "input-guide";
    const list = fields || [];
    const expr = list.some((f) => f.expr);
    const frac = list.some((f) => /[\/]/.test(String(f.answer)));
    if (expr) el.textContent = "식은 y=3x+2처럼 적으세요 · 2x+1, y=1+2x처럼 써도 같은 식으로 읽습니다 · 분수는 7/4, 소수는 1.75처럼 적어도 됩니다";
    else if (frac) el.textContent = "숫자만 적으세요 · 분수는 7/4, 소수는 1.75처럼 적어도 같은 값으로 읽습니다 · 띄어쓰기·전각 숫자 그대로";
    else el.textContent = "숫자만 적으세요 · 띄어쓰기·전각 숫자 그대로, 소수는 2.5처럼 적습니다";
    return el;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  /* 오답 뒤 틀린 칸으로 커서를 돌려준다 — 입력칸을 손으로 다시 찾지 않게, 한 번 치면 덮어써진다 */
  function focusWrongField(scope) {
    /* 손가락으로 조작했을 때는 틀린 칸에 초점을 다시 잡지 않는다 — 가상 키보드가 올라와
       바로 아래 피드백을 가린다 (키보드·마우스 조작 때는 그대로 돌려준다) */
    if (touchPrimary() && !kbMode) return;
    let c = scope && scope.__fields ? scope : null;
    if (!c) {
      const body = $("puzzleBody");
      if (body) {
        c = body.__fields ? body
          : Array.prototype.slice.call(body.querySelectorAll("*")).find((el) => el.__fields && el.querySelector("input[data-key]")) || null;
      }
    }
    if (!c) return;
    const fields = c.__fields || [];
    if (!fields.length) return;
    const vals = readFields(c);
    const f = fields.find((x) => !fieldOk(x, vals[x.key]));
    const inp = c.querySelector(`input[data-key="${(f || fields[0]).key}"]`);
    if (!inp || inp.disabled) return;
    try { inp.focus({ preventScroll: true }); inp.select(); }
    catch (e) { try { inp.focus(); } catch (e2) {} }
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
        setFeedback(container, "harin", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong();
        return;
      }
      const notReduced = pz.fields.find((f) => f.reduced && !isReduced(vals[f.key]));
      if (notReduced) {
        const rm = notReduced.reducedMsg || { who: "harin", text: "기약분수로 접어. 분자와 분모를 같은 수로 나눠." };
        recordTrap(room, rm.who, rm.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, rm.who, rm.text);
        noteWrong(room, container);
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
          return;
        }
      }
      if (pz.requireReduced && pz.fields.some((f) => f.key === "num" || f.key === "den")) {
        const pair = `${vals.num || ""}/${vals.den || ""}`;
        if (!isReduced(pair)) {
          const rt = pz.reducedTrap || { who: "harin", text: "약분이 남았어. 분자와 분모를 같은 수로 나눠서 기약분수로 만들어." };
          recordTrap(room, rt.who, rt.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(container, rt.who, rt.text);
          noteWrong(room, container);
          return;
        }
      }
      const trap = findTrap(pz.fields, vals) || findExprTrap(pz.fields, vals);
      if (trap) {
        recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, trap.who, trap.text);
        noteWrong(room, container);
        return;
      }
      const allRight = pz.fields.every((f) => fieldOk(f, vals[f.key]));
      if (!allRight) {
        const w = pz.wrong || { who: "harin", text: "…잠깐. 다시 세어 보자." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(container, w.who, w.text);
        noteWrong(room, container);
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
    let revealed = false;
    let rubbing = false;
    let last = null;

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
      tip.textContent = (pz.reveal && pz.reveal.after) || "드러났다.";
      Sound.sfx.paper();
      Sound.sfx.pickup();
      form.classList.remove("off");
      fieldsForm(form, pz, room, done);
      const fb = form.querySelector(".field input");
      if (fb) setTimeout(() => fb.focus({ preventScroll: true }), 120);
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
    const stop = () => { rubbing = false; last = null; };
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
    puzzleCleanup = () => clearInterval(hold);
  }

  /* ───────────────────────── 퍼즐: divisionReel — 나눗셈 릴 ───────────────────────── */
  function renderDivisionReel(body, pz, room, done) {
    let idx = 0;
    let sel = { start: null, end: null };
    const wrap = document.createElement("div");
    wrap.className = "reel-wrap";
    body.appendChild(wrap);

    function renderCase() {
      const c = pz.cases[idx];
      if (!c) { done(); return; }
      sel = { start: null, end: null };
      wrap.innerHTML = "";

      const head = document.createElement("div");
      head.className = "reel-head";
      head.innerHTML = `<span class="rh-label">띠 ${idx + 1} · ${esc(c.label)}</span>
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
          setFeedback(wrap, "harin", "아직 점을 안 찍었어. 되풀이가 시작되는 숫자를 눌러.");
          Sound.sfx.wrong();
          return;
        }
        const s = Math.min(sel.start, sel.end === null ? sel.start : sel.end);
        const e = Math.max(sel.start, sel.end === null ? sel.start : sel.end);
        const picked = c.digits.slice(s, e + 1).join("");
        if (picked !== c.repetend) {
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
        setFeedback(wrap, "sion", `마디 ${picked}. 닫혔어요.`);
        idx += 1;
        setTimeout(renderCase, 820);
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
          setFeedback(wrap, "sion", "곱할 수를 두 개 골라야 해요. 10배와 100배.");
          Sound.sfx.wrong();
          return;
        }
        if (vals[pz.field.key] === "") { setFeedback(wrap, "harin", "빈칸을 채워."); Sound.sfx.wrong(); return; }
        const okPair = [...pair].sort((a, b) => Number(a) - Number(b)).join(",") === [...pz.needPair].sort((a, b) => Number(a) - Number(b)).join(",");
        if (!okPair) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "sion", "겹친 자리가 어긋났어요. 되풀이가 시작되는 자리까지 옮기는 두 수를 골라야 해요.");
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
          return;
        }
        if (!isReduced(vals[pz.field.key])) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "harin", "값은 맞아. 다만 기약분수로 접어. 분자와 분모를 같은 수로 나눠.");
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
      buildFields(box, [{ key: "f", label: "되돌아온 분수", answer: c.frac, width: 7, example: "예: 5/9" }]);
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
          setFeedback(wrap, "sion", `${i + 1}번 컵의 접시를 아직 안 골랐어요.`);
          return;
        }
        const inp = rows[i].querySelector("input");
        if (!inp || !inp.value.trim()) {
          Sound.sfx.wrong();
          setFeedback(wrap, "harin", `${i + 1}번 컵의 분수를 적어.`);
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
          setFeedback(wrap, "harin", msg);
          noteWrong(room, wrap);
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
            return;
          }
        }
        if (!numEq(inp.value, c.frac)) {
          Sound.sfx.wrong(); shakeCard();
          setFeedback(wrap, "harin", `${i + 1}번 컵이 안 맞아. 10배 해서 빼고, 남은 수로 나눠 봐.`);
          noteWrong(room, wrap);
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
    }, pz.mode === "frac" ? "원판 돌리기" : "금고 열기");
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
        audit.innerHTML = `<b>${esc(r.label)}</b> · 이 띠의 시각은 <b>${esc(r.stamp)}</b>. 상자 라벨(05:00)과 다르다.`;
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
    boxBtn.textContent = "05:00 상자 열기 · 띠 10개";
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
          audit.innerHTML = `#${t.no} · 띠에 찍힌 시각 <b>${esc(t.stamp)}</b>${t.odd ? " — 상자 라벨과 다르다." : ""}`;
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

  /* ───────────────────── 퍼즐: slopeRail — 기울기 레일 ─────────────────────
     회랑 발판의 식 y = ax + b 가 주어지고, 손잡이(기울기)만 돌려 발판을 정류장에 닿게 한다.
     기울기를 뒤집으면 발판이 다른 자리에 닿고, 절편을 기울기 자리에 놓으면
     발판이 엉뚱한 높이로 흐른다. 시그니처 기믹 ①. */
  function fmtFrac(v) {
    const s = v < 0 ? "−" : "";
    const a = Math.abs(v);
    if (Math.abs(a - Math.round(a)) < 1e-9) return s + String(Math.round(a));
    for (let d = 2; d <= 8; d++) {
      const n = Math.round(a * d);
      if (Math.abs(a * d - n) < 1e-9) return s + n + "/" + d;
    }
    return s + String(a.toFixed(2));
  }

  function renderSlopeRail(body, pz, room, done) {
    const eq = pz.equation || { a: 1, b: 0 };
    const det = (pz.detents && pz.detents.length) ? pz.detents : [-1, 0, 1, 2, 3];
    const target = parseVal(pz.target);
    const dockX = pz.dockX == null ? 2 : pz.dockX;
    const dockY = eq.a * dockX + eq.b;
    const maxX = Math.max(6, dockX + 3);
    const maxY = Math.max(9, Math.ceil(dockY + 2));
    const W = 320, H = 246, padL = 30, padR = 14, padT = 16, padB = 26;
    const gx = (x) => padL + (x / maxX) * (W - padL - padR);
    const gy = (y) => H - padB - (y / maxY) * (H - padB - padT);

    const wrap = document.createElement("div");
    wrap.className = "rail-wrap";
    body.appendChild(wrap);

    const cap = document.createElement("div");
    cap.className = "rail-caption";
    cap.innerHTML = `손잡이의 오른쪽 눈금이 기울기입니다 · 발판은 회랑의 식을 따라 움직입니다`;
    wrap.appendChild(cap);

    let grid = "";
    for (let x = 0; x <= maxX; x++) grid += `<line x1="${gx(x)}" y1="${gy(0)}" x2="${gx(x)}" y2="${gy(maxY)}" />`;
    for (let y = 0; y <= maxY; y++) grid += `<line x1="${gx(0)}" y1="${gy(y)}" x2="${gx(maxX)}" y2="${gy(y)}" />`;
    let ticks = "";
    for (let x = 0; x <= maxX; x++) ticks += `<text class="rail-tick" x="${gx(x)}" y="${gy(0) + 13}" text-anchor="middle">${x}</text>`;
    for (let y = 1; y <= maxY; y++) ticks += `<text class="rail-tick" x="${gx(0) - 6}" y="${gy(y) + 3}" text-anchor="end">${y}</text>`;

    const plot = document.createElement("div");
    plot.className = "rail-plot";
    plot.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
           aria-label="가로축은 회랑을 지난 칸, 세로축은 발판의 높이. 손잡이를 돌리면 발판의 기울기가 바뀝니다.">
        <g class="rail-grid">${grid}</g>
        <line class="rail-axis" x1="${gx(0)}" y1="${gy(0)}" x2="${gx(maxX)}" y2="${gy(0)}" />
        <line class="rail-axis" x1="${gx(0)}" y1="${gy(0)}" x2="${gx(0)}" y2="${gy(maxY)}" />
        <g class="rail-ticks">${ticks}</g>
        <line class="rail-route" id="railRoute" x1="${gx(0)}" y1="${gy(eq.b)}" x2="${gx(0)}" y2="${gy(eq.b)}" />
        <g class="rail-dock" id="railDock">
          <line x1="${gx(dockX)}" y1="${gy(0)}" x2="${gx(dockX)}" y2="${gy(dockY)}" />
          <circle cx="${gx(dockX)}" cy="${gy(dockY)}" r="5" />
          <text class="rail-dock-label" x="${gx(dockX)}" y="${gy(dockY) + 17}" text-anchor="middle">정류장 (${dockX}, ${dockY})</text>
        </g>
        <g class="rail-ship" id="railShip" style="transform: translate(${gx(0)}px, ${gy(eq.b)}px)">
          <path class="hull" d="M -12 2 L 12 2 L 7 9 L -7 9 Z" />
          <path class="sail" d="M -1 -12 L 9 -1 L -1 -1 Z" />
          <path class="sail" d="M -2 -11 L -9 -2 L -2 -2 Z" />
          <line class="mast" x1="0" y1="-12" x2="0" y2="2" />
        </g>
      </svg>`;
    wrap.appendChild(plot);

    const readout = document.createElement("div");
    readout.className = "rail-readout";
    readout.setAttribute("aria-live", "polite");
    wrap.appendChild(readout);

    const handle = document.createElement("div");
    handle.className = "rail-handle";
    handle.innerHTML = `
      <button type="button" class="ax-btn" data-d="-1" aria-label="기울기 한 칸 줄이기">−</button>
      <input type="range" id="railRange" min="0" max="${det.length - 1}" step="1" aria-label="기울기 손잡이">
      <button type="button" class="ax-btn" data-d="1" aria-label="기울기 한 칸 늘리기">+</button>`;
    wrap.appendChild(handle);

    const marks = document.createElement("div");
    marks.className = "rail-marks";
    marks.innerHTML = det.map((v, i) => `<span data-i="${i}">${fmtFrac(v)}</span>`).join("");
    wrap.appendChild(marks);

    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const lockBtn = submitButton("손잡이 고정하고 발판 띄우기");
    actions.appendChild(lockBtn);
    wrap.appendChild(actions);

    const afterWrap = document.createElement("div");
    afterWrap.className = "after-wrap";
    afterWrap.id = "railAfter";
    wrap.appendChild(afterWrap);

    const route = plot.querySelector("#railRoute");
    const ship = plot.querySelector("#railShip");
    const range = handle.querySelector("#railRange");
    const dockG = plot.querySelector("#railDock");
    let idx = Math.max(0, det.findIndex((v) => Math.abs(v) < 1e-9));
    let solvedRail = !!(prog().pz[room.id] && prog().pz[room.id].rail);
    let streak = 0;

    function segFor(a) {
      const b = eq.b;
      const cand = [];
      const add = (x, y) => {
        if (x < -1e-6 || x > maxX + 1e-6 || y < -1e-6 || y > maxY + 1e-6) return;
        cand.push([Math.max(0, Math.min(maxX, x)), Math.max(0, Math.min(maxY, y))]);
      };
      add(0, b); add(maxX, a * maxX + b);
      if (Math.abs(a) > 1e-9) { add(-b / a, 0); add((maxY - b) / a, maxY); }
      if (cand.length < 2) return null;
      let best = null, bd = -1;
      for (let i = 0; i < cand.length; i++) {
        for (let j = i + 1; j < cand.length; j++) {
          const d = Math.hypot(cand[i][0] - cand[j][0], cand[i][1] - cand[j][1]);
          if (d > bd) { bd = d; best = [cand[i], cand[j]]; }
        }
      }
      return bd > 0.2 ? best : null;
    }

    function paint() {
      const a = det[idx];
      const s = segFor(a);
      if (s) {
        route.setAttribute("x1", gx(s[0][0])); route.setAttribute("y1", gy(s[0][1]));
        route.setAttribute("x2", gx(s[1][0])); route.setAttribute("y2", gy(s[1][1]));
        route.classList.remove("off");
      } else {
        route.classList.add("off");
      }
      if (!solvedRail) ship.style.transform = `translate(${gx(0)}px, ${gy(eq.b)}px)`;
      readout.innerHTML = `손잡이 <b>${fmtFrac(a)}</b> · 오른쪽으로 1 갈 때 위로 <b>${fmtFrac(a)}</b> 만큼 · 정류장은 (${dockX}, ${dockY})`;
      marks.querySelectorAll("span").forEach((el, i) => el.classList.toggle("on", i === idx));
      if (range && Number(range.value) !== idx) range.value = String(idx);
      dockG.classList.toggle("hit", Math.abs(a - target) < 1e-9);
    }

    function setIdx(i, fromUser) {
      const n = Math.max(0, Math.min(det.length - 1, i));
      if (n !== idx) { idx = n; if (fromUser) Sound.sfx.tick(); }
      paint();
      const fb = body.querySelector(".fb");
      if (fb && fromUser) fb.remove();
    }

    range.addEventListener("input", () => setIdx(Number(range.value), true));
    handle.querySelectorAll(".ax-btn").forEach((b) => b.addEventListener("click", () => {
      Sound.sfx.click(); setIdx(idx + Number(b.dataset.d), true);
    }));
    marks.querySelectorAll("span").forEach((el) => el.addEventListener("click", () => setIdx(Number(el.dataset.i), true)));

    function drift() {
      const a = det[idx];
      ship.style.transform = `translate(${gx(maxX)}px, ${gy(Math.max(0, Math.min(maxY, a * maxX + eq.b)))}px)`;
      setTimeout(() => { if (!solvedRail) ship.style.transform = `translate(${gx(0)}px, ${gy(eq.b)}px)`; }, 1200);
    }

    /* 손잡이를 맞춰 발판을 정류장에 붙인 상태 — 창을 닫았다 열어도 되돌리지 않는다 */
    function arrive() {
      solvedRail = true;
      markArrivedUi();
    }
    function markArrivedUi() {
      lockBtn.disabled = true;
      lockBtn.hidden = true;   /* 도착한 뒤에는 누를 것이 남지 않게 — 헛탭 방지 */
      marks.classList.add("done");
      ship.style.transform = `translate(${gx(dockX)}px, ${gy(dockY)}px)`;
      dockG.classList.add("hit");
    }

    lockBtn.addEventListener("click", () => {
      if (solvedRail || body.querySelector(".lockdown")) return;
      const a = det[idx];
      if (Math.abs(a - target) < 1e-9) {
        prog().pz[room.id] = Object.assign(prog().pz[room.id] || {}, { rail: true });
        save();
        arrive();
        Sound.sfx.chime(); Sound.sfx.unlock();
        const stale = body.querySelector(".fb"); if (stale) stale.remove();
        setTimeout(showAfter, 900);
        return;
      }
      drift();
      streak += 1;
      const trap = (pz.traps || {})[String(a)] || (pz.traps || {})[fmtFrac(a)] || null;
      const msg = trap || pz.wrong || { who: "harin", text: "발판이 레일을 벗어났다. 다시 봐." };
      recordTrap(room, msg.who, msg.text);
      markWrong(room);
      Sound.sfx.wrong(); shakeCard(); setFeedback(wrap, msg.who, msg.text);
      if (streak % 3 === 0) lockdown(wrap, 4);
    });

    function showAfter() {
      if (afterWrap.dataset.open) return;
      afterWrap.dataset.open = "1";
      const cfg = pz.after;
      if (!cfg) { done(); return; }
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = cfg.prompt;
      afterWrap.appendChild(q);
      const f = Object.assign({}, cfg.field, { traps: cfg.traps || {} });
      fieldsForm(afterWrap, { fields: [f], wrong: cfg.wrong, pairTraps: null }, room, done, "검산하기");
      afterWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
      /* 키보드로 손잡이를 고정했으면 이어서 계산할 입력칸으로 초점을 넘긴다 —
         잠금 버튼이 사라지면서 초점이 body로 튀지 않게 */
      if (kbMode) {
        const inp = afterWrap.querySelector("input");
        if (inp) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) { try { inp.focus(); } catch (e2) {} } }, 60);
      }
    }

    paint();
    if (solvedRail) {
      /* 창을 닫기 전에 맞춰 둔 손잡이 — 다시 열면 그 자리에서 식 입력으로 이어진다 */
      markArrivedUi();
      showAfter();
    }
  }
  function fmtA2(v) { return String(v); }

  /* ───────────────────── 퍼즐: twoPointRuler — 두 점 자 ─────────────────────
     좌표평면의 점 두 개를 짚으면 그 두 점을 지나는 직선이 그어지고, 자가 기울기를 읽는다.
     y축을 지나는 자리는 표시만 하고 값은 묻는다 — 절편을 직접 읽어야 한다. 시그니처 기믹 ②. */
  function renderTwoPointRuler(body, pz, room, done) {
    const pts = pz.points || [];
    const maxX = Math.max(4, ...pts.map((p) => p.x)) + 1;
    const maxY = Math.max(6, ...pts.map((p) => p.y)) + 1;
    const W = 320, H = 300, padL = 30, padR = 16, padT = 16, padB = 26;
    const gx = (x) => padL + (x / maxX) * (W - padL - padR);
    const gy = (y) => H - padB - (y / maxY) * (H - padB - padT);

    const wrap = document.createElement("div");
    wrap.className = "ruler-wrap";
    body.appendChild(wrap);

    const tip = document.createElement("div");
    tip.className = "ruler-tip";
    tip.textContent = pz.ruleTip || "두 점을 차례로 누르세요 (0/2)";

    let grid = "";
    for (let x = 0; x <= maxX; x++) grid += `<line x1="${gx(x)}" y1="${gy(0)}" x2="${gx(x)}" y2="${gy(maxY)}" />`;
    for (let y = 0; y <= maxY; y++) grid += `<line x1="${gx(0)}" y1="${gy(y)}" x2="${gx(maxX)}" y2="${gy(y)}" />`;
    let ticks = "";
    for (let x = 0; x <= maxX; x++) ticks += `<text class="rail-tick" x="${gx(x)}" y="${gy(0) + 13}" text-anchor="middle">${x}</text>`;
    for (let y = 1; y <= maxY; y++) ticks += `<text class="rail-tick" x="${gx(0) - 6}" y="${gy(y) + 3}" text-anchor="end">${y}</text>`;

    const plot = document.createElement("div");
    plot.className = "ruler-plot";
    plot.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="두 점을 짚어 직선을 그리는 좌표평면">
        <g class="rail-grid">${grid}</g>
        <line class="rail-axis" x1="${gx(0)}" y1="${gy(0)}" x2="${gx(maxX)}" y2="${gy(0)}" />
        <line class="rail-axis" x1="${gx(0)}" y1="${gy(0)}" x2="${gx(0)}" y2="${gy(maxY)}" />
        <g class="rail-ticks">${ticks}</g>
        <line class="ruler-line off" id="rulerLine" x1="0" y1="0" x2="0" y2="0" />
        <g class="ruler-icpt off" id="rulerIcpt">
          <line class="icpt-guide" x1="${gx(0)}" y1="${gy(0)}" x2="${gx(maxX)}" y2="${gy(0)}" />
          <circle cx="${gx(0)}" cy="${gy(0)}" r="6" />
          <text x="${gx(maxX) - 4}" y="${gy(0) - 5}" text-anchor="end">y절편 ?</text>
        </g>
        <g class="ruler-points" id="rulerPoints">
          ${pts.map((p, i) => `<g class="ruler-pt" data-i="${i}" role="button" tabindex="0" aria-label="점 ${p.label} (${p.x}, ${p.y})">
            <circle class="hit" cx="${gx(p.x)}" cy="${gy(p.y)}" r="16" />
            <circle class="dot" cx="${gx(p.x)}" cy="${gy(p.y)}" r="4.5" />
            <text x="${gx(p.x) + 9}" y="${gy(p.y) - 8}">${p.label}</text>
          </g>`).join("")}
        </g>
      </svg>`;
    wrap.appendChild(plot);
    wrap.appendChild(tip);

    const chips = document.createElement("div");
    chips.className = "ruler-chips";
    pts.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rr-chip";
      b.dataset.i = String(i);
      b.innerHTML = `<b>${p.label}</b> (${p.x}, ${p.y})`;
      b.setAttribute("aria-label", `점 ${p.label} (${p.x}, ${p.y}) 짚기`);
      b.addEventListener("click", () => pick(i));
      chips.appendChild(b);
    });
    wrap.appendChild(chips);

    const readout = document.createElement("div");
    readout.className = "ruler-readout";
    readout.setAttribute("aria-live", "polite");
    wrap.appendChild(readout);

    const form = document.createElement("div");
    form.className = "off";
    wrap.appendChild(form);

    const line = plot.querySelector("#rulerLine");
    const icpt = plot.querySelector("#rulerIcpt");
    let sel = [];
    let opened = false;

    function paintSel() {
      plot.querySelectorAll(".ruler-pt").forEach((g) => g.classList.toggle("on", sel.includes(Number(g.dataset.i))));
      chips.querySelectorAll(".rr-chip").forEach((c) => c.classList.toggle("on", sel.includes(Number(c.dataset.i))));
      if (!opened) tip.textContent = `두 점을 차례로 누르세요 (${sel.length}/2)`;
    }

    function segFor(a, b) {
      const cand = [];
      const add = (x, y) => {
        if (x < -1e-6 || x > maxX + 1e-6 || y < -1e-6 || y > maxY + 1e-6) return;
        cand.push([Math.max(0, Math.min(maxX, x)), Math.max(0, Math.min(maxY, y))]);
      };
      add(0, b); add(maxX, a * maxX + b);
      if (Math.abs(a) > 1e-9) { add(-b / a, 0); add((maxY - b) / a, maxY); }
      if (cand.length < 2) return null;
      let best = null, bd = -1;
      for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
        const d = Math.hypot(cand[i][0] - cand[j][0], cand[i][1] - cand[j][1]);
        if (d > bd) { bd = d; best = [cand[i], cand[j]]; }
      }
      return bd > 0.05 ? best : null;
    }

    /* 짚은 두 점으로 자를 놓고 식 입력칸을 연다 — 창을 닫았다 열어도 이어서 쓴다 */
    function applyPair(i1, i2, quiet) {
      const p1 = pts[i1], p2 = pts[i2];
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const a = dy / dx, b = p1.y - a * p1.x;
      const s = segFor(a, b);
      if (s) {
        line.setAttribute("x1", gx(s[0][0])); line.setAttribute("y1", gy(s[0][1]));
        line.setAttribute("x2", gx(s[1][0])); line.setAttribute("y2", gy(s[1][1]));
        line.classList.remove("off");
      }
      sel = [i1, i2];
      opened = true;
      paintSel();
      tip.textContent = "자가 놓였어요. 기울기를 읽고, y축을 지나는 자리를 직접 읽어 식을 쓰세요.";
      readout.innerHTML = `가로 <b>${Math.abs(dx)}</b> · 세로 <b>${Math.abs(dy)}</b> &nbsp;→&nbsp; 기울기 <b>${fmtFrac(a)}</b>`;
      icpt.setAttribute("transform", `translate(0, 0)`);
      icpt.classList.remove("off");
      icpt.querySelector("circle").setAttribute("cy", gy(b));
      icpt.querySelector(".icpt-guide").setAttribute("y1", gy(b));
      icpt.querySelector(".icpt-guide").setAttribute("y2", gy(b));
      const marked = (b >= 0 && b <= maxY);
      icpt.classList.toggle("off", !marked);
      icpt.querySelector("text").setAttribute("y", gy(b) - 6);
      if (!quiet) Sound.sfx.chime();
      if (form.classList.contains("off")) {
        form.classList.remove("off");
        fieldsForm(form, pz, room, done, "식 적기");
      }
      const first = form.querySelector("input");
      /* 손가락으로 점을 짚었을 때는 입력칸을 저절로 잡지 않는다 — 가상 키보드가 그래프를 가린다 */
      if (first && !quiet && (!touchPrimary() || kbMode)) setTimeout(() => first.focus({ preventScroll: true }), 150);
    }

    function pick(i) {
      if (opened || wrap.querySelector(".lockdown")) return;
      Sound.sfx.click();
      if (sel.includes(i)) { sel = sel.filter((k) => k !== i); paintSel(); return; }
      if (sel.length >= 2) sel = [];
      sel.push(i);
      paintSel();
      if (sel.length < 2) return;
      const p1 = pts[sel[0]], p2 = pts[sel[1]];
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      if (dx === 0) {
        recordTrap(room, "harin", "같은 x를 지나는 두 점을 이으면 세로선이 돼. 세로선은 일차함수의 그래프가 아니야.");
        setFeedback(wrap, "harin", "같은 x를 지나는 두 점을 이으면 세로선이 돼. 세로선은 일차함수의 그래프가 아니야. 가로가 다른 두 점을 골라.");
        Sound.sfx.wrong(); shakeCard(); markWrong(room);
        setTimeout(() => { sel = []; paintSel(); }, 900);
        return;
      }
      const a = dy / dx;
      const b = p1.y - a * p1.x;
      const want = (pz.pair || []).slice().sort((x, y) => x - y).join(",");
      const got = sel.slice().sort((x, y) => x - y).join(",");
      const s = segFor(a, b);
      if (s) {
        line.setAttribute("x1", gx(s[0][0])); line.setAttribute("y1", gy(s[0][1]));
        line.setAttribute("x2", gx(s[1][0])); line.setAttribute("y2", gy(s[1][1]));
        line.classList.remove("off");
      }
      if (got !== want) {
        const w = pz.wrongPair || { who: "harin", text: "그 두 점은 이 발판의 점이야? 다시 봐." };
        recordTrap(room, w.who, w.text);
        setFeedback(wrap, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); markWrong(room);
        setTimeout(() => { sel = []; paintSel(); line.classList.add("off"); }, 1100);
        return;
      }
      prog().pz[room.id] = Object.assign(prog().pz[room.id] || {}, { pair: [sel[0], sel[1]] });
      save();
      applyPair(sel[0], sel[1]);
    }

    plot.querySelectorAll(".ruler-pt").forEach((g) => {
      g.addEventListener("click", () => pick(Number(g.dataset.i)));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(Number(g.dataset.i)); }
      });
    });

    paintSel();
    const savedPair = prog().pz[room.id] && prog().pz[room.id].pair;
    if (Array.isArray(savedPair) && savedPair.length === 2) applyPair(savedPair[0], savedPair[1], true);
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
    const btn = submitButton("마지막 각인판 열기");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "harin", "빈칸이 있어. 평행한 직선의 기울기부터 채워.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals) || findExprTrap(pz.fields, vals);
      if (trap) {
        noteWrong(room, body); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text); return;
      }
      if (!pz.fields.every((f) => fieldOk(f, vals[f.key]))) {
        noteWrong(room, body); const w = pz.wrong;
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "harin", "마지막 줄을 아직 고르지 않았어. 각인판은, 문장을 새겨야 깨어나.");
        Sound.sfx.wrong(); return;
      }
      if (!picked.ok) {
        noteWrong(room, body); recordTrap(room, picked.who, picked.feedback);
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
        { text: "이름을 남기지 않는다", who: "harin", feedback: "이름을 남기지 않으면 기록도 남지 않는다." },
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
            setFeedback(body, "harin", "빈칸을 채워."); Sound.sfx.wrong(); return;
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
        { kicker: "FINALE · 겉봉인 다섯 고리", name: "회랑 끝 발판", topic: "발판이 반쯤 이어진다 · 렌즈 조각 1개" },
        "반쯤 이어진 발판",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 세 겹", name: "마지막 각인판", topic: "각인판에 문장이 떠오른다", trueStage: true },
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
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서(접근 → 식 → 단서) */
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
    /* 단서 열기 버튼에 초점을 둔다 — Enter로 다음 단서를 이어 열 수 있게(닫기 버튼이 먼저 잡히지 않게).
       단서를 다 연 뒤에는 버튼이 비활성이므로 닫기로 넘어간다. */
    openModal("hintModal", "#hintNext:not([disabled])");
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

  /* ─────────── 엔딩 컷신 — 엔딩 배경 첫 장면과 이어지는 짧은 영상 ─────────── */
  const endFilm = { timer: null, finish: null };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    const wrap = $("endCinema");
    if (wrap) { wrap.hidden = true; wrap.classList.remove("on"); }
    endFilm.finish = null;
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

    let done = false;
    let idx = 0;
    Sound.stopBgm();
    wrap.hidden = false;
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
      <div class="stat"><div class="k">경과 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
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
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 흐르는 회랑의 이면</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">기울기를 뒤집지 않고, 끝까지 읽었습니다.</span></div>`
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

  function copyPassword() {
    /* 1단계를 마치기 전에는 암호를 보여 주지 않는다 — 마지막 겉봉인의 답이 암호다 */
    if (!state.unlocked) {
      toast("1단계를 마치면 암호가 열립니다", "warn");
      return;
    }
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
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · 속봉인" });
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
      const name = ($("playerName").value || "").trim();
      state.name = name || DEFAULT_NAME;
      Sound.unlockAudio();
      applySound();
      startStage(1);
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
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); Sound.sfx.click(); save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100; Sound.setVolume(state.vol);
      const vv = $("volVal");
      if (vv) vv.textContent = Math.round(state.vol * 100) + "%";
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
      clearSave();
      saveDisabled = true;     /* 새로고침(pagehide)에서 옛 진행이 다시 저장되지 않게 */
      state.stageStartedAt = 0;
      state.elapsed = 0;
      state.traps = [];
      resetArmed = false;
      location.reload();
    });

    /* 초기화 버튼에 초점을 둔 채 Enter·Space를 누르고 있으면 키 반복으로 두 번째 클릭까지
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
        /* 퍼즐은 바깥을 잘못 눌렀을 때 닫히지 않는다 — 쓰던 입력이 통째로 사라지지 않게. 닫기는 ×나 Esc로.
           해설도 바깥 클릭으로 닫지 않는다 — 닫히면 다음 방 안내·엔딩으로 넘어가 읽던 해설이 사라지고,
           마지막 방에서는 엔딩이 시작되어 버린다. 닫기는 확인 버튼·Esc로 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
        const c = e.target.closest("[data-close]");
        if (c) closeModal(m);
      });
    });

    /* 모달 안에서 Tab이 배경으로 새지 않게 — 초점이 모달 밖에 있으면 안쪽 첫 칸으로 들이고,
       안에서는 첫 항목과 마지막 항목을 잇는다 */
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const m = document.querySelector(".modal.open");
      if (!m) return;
      const items = modalFocusables(m);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const cur = document.activeElement;
      if (!m.contains(cur)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (intro.active) { endIntro(true); return; }
        /* 엔딩 컷신은 Esc로도 건너뛴다 */
        const cine = $("endCinema");
        if (cine && !cine.hidden && endFilm.finish) { endFilm.finish(); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 대사창을 Esc로 닫을 때도 onDone(장치 열기·문 통과·해설·엔딩)을 이어서 실행한다 */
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
  function init() {
    const saved = loadSave();
    if (saved) {
      Object.assign(state, hydrateState(saved));
      /* 저장된 시작 시각은 지난 구간의 시각이다 — 이번 구간은 startStage·continue에서 새로 건다.
         (그대로 두면 앱을 닫아 둔 시간이 기록 시간에 더해진다) */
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
      rzTimer = setTimeout(() => { relayout(); placeToasts(); }, 90);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(relayout, 240));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨이 겹칠 수 있다 — 글꼴을 다 받은 뒤 다시 배치 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__ep1 = { state, GAME, startStage, showEnding, currentRoom, openPuzzle, enterRoom, prog, stageData, parseLinear, parseVal, exprEq, numEq };
})();
