/* ==========================================================================
   engine.js — EP07 「유리 회전체의 오르골」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화(건너뛰기·기록) · 퍼즐(선택지·숫자·다단계·전개도 말기·물 붓기)
   · 단서 · 소지품 · 저장 검증 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep07.v1"; /* 이름은 바꾸지 않는다 — 저장된 진행 기록이 사라진다 */
  const DEFAULT_NAME = "다온";
  const ANON_NAMES = [DEFAULT_NAME, "탐정", "이름 없는 견습생", "기록자", "견습생"];
  const isAnonName = (n) => !n || ANON_NAMES.includes(n);
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, items: {}, endingSeen: false, elapsedMs: 0 };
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
    dialogueLog: [],
    heldItem: null,
    stageStartedAt: 0,
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], current: null, finishing: false };
  let endingShown = false;
  let saveDisabled = false; /* 진행 기록을 지운 직후에는 다시 쓰지 않는다 */
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  /* '한 번 더 누르면 지워짐' 예약 상태를 풀어 둔다 (설정 창을 닫거나 9초가 지나면) */
  function disarmReset() {
    clearInterval(resetTick);
    clearTimeout(resetTimer);
    resetArmed = false;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  const tr = { timers: [], busy: false }; /* 전환 중에는 이동·장치 열기를 무시한다 */
  let pwBusy = false; /* 2단계 암호 연타 방지 */
  let pendingRestart = null; /* 기록 삭제 확인 모달의 확정/취소 콜백 */
  let modalReturnFocus = null; /* 모달을 닫으면 열기 전 초점으로 돌려 놓는다 */
  /* 세 번 연속 오답 뒤 예약되는 잠금 — 퍼즐을 닫거나 맞히면 반드시 취소한다 */
  const briefLock = { armed: 0, tick: 0 };
  function cancelBriefLock() {
    clearTimeout(briefLock.armed);
    clearInterval(briefLock.tick);
    briefLock.armed = 0; briefLock.tick = 0;
    const bodyEl = $("puzzleBody");
    if (!bodyEl) return;
    const w = bodyEl.querySelector(".pz-lock");
    if (w) w.remove();
    bodyEl.classList.remove("locked");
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
  /* 손상·변조된 세이브 방어 — 알려진 키·범위만 받아들이고 나머지는 기본값으로 되돌린다. */
  function sanitizeSave(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    const num = (v, lo, hi, def) => {
      const n = Number(v);
      return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
    };
    const int = (v, lo, hi, def) => Math.round(num(v, lo, hi, def));
    const bool = (v, def) => (typeof v === "boolean" ? v : def);
    const out = {
      name: typeof d.name === "string" ? d.name.replace(/\s+/g, " ").trim().slice(0, 14) : "",
      stage: d.stage === 2 ? 2 : 1,
      bgm: bool(d.bgm, true), sfx: bool(d.sfx, true),
      vol: num(d.vol, 0, 1, 0.42), bright: num(d.bright, 0.5, 1.3, 0.92),
      unlocked: !!d.unlocked, normalSeen: !!d.normalSeen, trueSeen: !!d.trueSeen,
      progress: { 1: blankProgress(), 2: blankProgress() },
      traps: [], dialogueLog: [], heldItem: null, stageStartedAt: 0,
      elapsed: int(d.elapsed, 0, 7 * 24 * 3600 * 1000, 0),
      lastEnding: d.lastEnding === "true" || d.lastEnding === "normal" ? d.lastEnding : null,
    };
    if (isAnonName(out.name)) out.name = "";
    const itemIds = Object.keys(GAME.items || {});
    for (const n of [1, 2]) {
      const src = (d.progress && typeof d.progress === "object" && d.progress[n]) || {};
      const dst = out.progress[n];
      const rooms = (GAME.stages[n] && GAME.stages[n].rooms) || [];
      const roomIds = rooms.map((r) => r.id);
      const hotIds = [];
      rooms.forEach((r) => (r.hotspots || []).forEach((h) => hotIds.push(h.id)));
      const pickFlags = (obj, ids) => {
        const o = {};
        if (obj && typeof obj === "object") ids.forEach((id) => { if (obj[id]) o[id] = true; });
        return o;
      };
      const pickCounts = (obj, ids, hi) => {
        const o = {};
        if (obj && typeof obj === "object") ids.forEach((id) => {
          const v = int(obj[id], 0, hi, 0);
          if (v > 0) o[id] = v;
        });
        return o;
      };
      dst.room = int(src.room, 0, Math.max(0, rooms.length - 1), 0);
      dst.solved = pickFlags(src.solved, roomIds);
      dst.found = pickFlags(src.found, hotIds);
      dst.visited = pickFlags(src.visited, roomIds);
      dst.items = pickFlags(src.items, itemIds);
      dst.hints = pickCounts(src.hints, roomIds, 99);
      dst.wrong = pickCounts(src.wrong, roomIds, 999);
      dst.wrongStreak = pickCounts(src.wrongStreak, roomIds, 99);
      dst.endingSeen = !!src.endingSeen;
      dst.elapsedMs = int(src.elapsedMs, 0, 7 * 24 * 3600 * 1000, 0);
      if (src.tipShownOnce) dst.tipShownOnce = true;
      const stepMap = (obj, hi) => {
        const o = {};
        if (obj && typeof obj === "object") roomIds.forEach((id) => {
          if (obj[id] != null) o[id] = int(obj[id], 0, hi, 0);
        });
        return o;
      };
      dst.multiStep = stepMap(src.multiStep, 99);
      dst.foldPct = stepMap(src.foldPct, 100);
      dst.pourScoops = stepMap(src.pourScoops, 99);
      dst.pzStep = stepMap(src.pzStep, 99);
      if (src.solvedAt && typeof src.solvedAt === "object") {
        dst.solvedAt = {};
        roomIds.forEach((id) => {
          const v = Number(src.solvedAt[id]);
          if (isFinite(v) && v > 0) dst.solvedAt[id] = v;
        });
      }
    }
    if (!out.progress[1].elapsedMs && !out.progress[2].elapsedMs && out.elapsed) {
      out.progress[out.stage].elapsedMs = out.elapsed;
    }
    if (Array.isArray(d.traps)) {
      const roomIds = [1, 2].flatMap((n) => ((GAME.stages[n] || {}).rooms || []).map((r) => r.id));
      out.traps = d.traps.filter((t) => t && typeof t === "object"
        && roomIds.includes(t.room) && typeof t.text === "string" && t.text)
        .slice(-50)
        .map((t) => ({ stage: t.stage === 2 ? 2 : 1, room: t.room,
          who: typeof t.who === "string" ? t.who.slice(0, 24) : "soyul",
          text: t.text.slice(0, 300), at: int(t.at, 0, Date.now() + 86400000, 0) }));
    }
    if (Array.isArray(d.dialogueLog)) {
      out.dialogueLog = d.dialogueLog
        .filter((e) => e && typeof e.name === "string" && typeof e.text === "string")
        .slice(-150)
        .map((e) => ({ name: e.name.slice(0, 24), text: e.text.slice(0, 500) }));
    }
    if (typeof d.heldItem === "string" && itemIds.includes(d.heldItem)
        && out.progress[out.stage].items[d.heldItem]) out.heldItem = d.heldItem;
    return out;
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      return sanitizeSave(d);
    } catch (e) { return null; }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ───────────────────────── 진행 시간 ─────────────────────────
     시작 시각만 저장하면 이어하기·다른 탭에 다녀온 시간까지 경과 시간에 더해진다.
     구간이 끝날 때(탭을 떠날 때·엔딩·타이틀 복귀) 그 구간만 elapsed에 적립하고 시계를 새로 건다. */
  function accrueClock(keepRunning) {
    if (!state.stageStartedAt) return;
    const delta = Math.max(0, Date.now() - state.stageStartedAt);
    const p = prog();
    p.elapsedMs = (p.elapsedMs || 0) + delta;
    state.elapsed = (state.elapsed || 0) + delta;
    state.stageStartedAt = keepRunning ? Date.now() : 0;
  }
  function endingElapsedMs(kind) {
    const e1 = prog(1).elapsedMs || 0;
    const e2 = prog(2).elapsedMs || 0;
    return kind === "true" ? e1 + e2 : e1;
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
  /* 선택지 표시 순서 셔플 — 정답 판정은 값(opt.ok) 기준이라 순서와 무관하다. */
  function shuffledOptions(options) {
    const arr = (options || []).slice();
    if (arr.length < 2) return arr;
    for (let attempt = 0; attempt < 4; attempt++) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      if (arr.some((o, i) => o !== options[i])) break;
    }
    return arr;
  }
  function toast(text, kind = "") {
    const box = $("toasts");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return false;
    const other = document.querySelector(".modal.open:not(#" + id + ")");
    if (other) return false;
    /* 같은 DOM을 다시 쓰는 모달 — 지난번에 내려 둔 스크롤 위치가 남으면
       제목·지문이 잘린 채 열린다. 열 때마다 카드 맨 위부터 보여 준다 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    const ae = document.activeElement;
    if (ae && ae !== document.body && !m.contains(ae)) modalReturnFocus = ae;
    m.classList.add("open");
    Sound.sfx.open();
    /* 시트마다 첫 초점을 따로 정할 수 있다(단서 시트는 '단서 열기') — 없으면 첫 입력칸·버튼 */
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
    m.scrollTop = 0;
    if (focusable) {
      /* 모달은 .28s 동안 visibility가 hidden→visible로 넘어간다. 그 전에 focus()를 부르면
         숨은 요소라 초점이 먹지 않아 첫 초점이 뒤 버튼(예: '2단계 입장 · 암호')에 남는다 —
         초점이 모달 안으로 들어갈 때까지 몇 번 더 시도한다. 사용자가 이미 안쪽으로 옮겼으면 그대로 둔다. */
      let tries = 0;
      const focusFirst = () => {
        if (!m.classList.contains("open")) return;
        const cur = document.activeElement;
        if (cur && cur !== m && m.contains(cur)) return;
        try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} }
        m.scrollTop = 0;
        if (card) card.scrollTop = 0;
        if (document.activeElement !== focusable && ++tries < 10) setTimeout(focusFirst, 60);
      };
      setTimeout(focusFirst, 90);
    }
    return true;
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    /* 모달을 닫으면 열기 전에 보고 있던 곳(단서·설정 버튼 등)으로 초점을 돌려 놓는다 */
    if (modalReturnFocus && document.contains(modalReturnFocus) && !anyModalOpen()) {
      try { modalReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    modalReturnFocus = null;
    /* 설정을 닫으면 '한 번 더 누르면 지워짐' 상태도 풀어 둔다 — 다시 열었을 때 예약 상태로 남지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    /* 닫은 퍼즐에 남은 연속 오답 잠금 예약·상태는 버린다 — 다시 열었을 때 보이지 않는 잠금에 막히지 않게 */
    if (el.id === "puzzleModal") cancelBriefLock();
    if (el.id === "explainModal") afterExplanationClosed();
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
      const volNum = $("setVolNum");
      if (volNum) volNum.textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · ' + (GAME.meta.stage2Name || "이면")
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
    note.textContent = `${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(target)}/${sd.rooms.length}`;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터와 겹치지 않게 한다 */
    const titleEl = $("screen-title");
    if (titleEl) titleEl.classList.add("has-continue");
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);
      /* 2단계 시작 시 서사 소지품이 사라지지 않게 1단계 소지품을 이어받는다.
         암호로 다른 기기에서 바로 들어와도 1단계 물건은 복원한다. */
      const carriedItems = n === 2 ? Object.assign({}, prog(1).items) : null;
      if (n === 2 && !Object.keys(carriedItems).length) {
        ["card", "brass"].forEach((id) => { if (GAME.items && GAME.items[id]) carriedItems[id] = true; });
      }
      state.progress[n] = blankProgress();
      if (carriedItems) state.progress[n].items = carriedItems;
      /* 1단계 재시작 시 이전 여정의 2단계 기록·함정·대사 로그를 섞지 않는다(입장 자격은 유지) */
      if (n === 1) {
        state.progress[2] = blankProgress();
        state.traps = [];
        dialogueState.log = [];
        state.dialogueLog = [];
      }
      if (replayDone2) state.traps = state.traps.filter((t) => t.stage !== 2);
      state.elapsed = (prog(1).elapsedMs || 0) + (prog(2).elapsedMs || 0);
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
    if (saved) Object.assign(state, saved);
    if (state.heldItem && !prog().items[state.heldItem]) state.heldItem = null;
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
    requestAnimationFrame(() => {
      next.classList.add("show");
      cur.classList.remove("show");
      bgFront = bgFront === "A" ? "B" : "A";
    });
  }
  function enterRoom(index, opts = {}) {
    if (tr.busy && !opts.fromTransition) return; /* 전환이 겹치지 않게 */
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
    /* 빛을 모으는 유리 렌즈 — 손에 들면 아직 살펴보지 않은 단서 자리가 빛난다 */
    const cardLit = !!(state.heldItem === "card" && hasItem("card"));
    const lit = cardLit ? missingClues(room) : [];
    uiMetrics();
    layoutScene();
    const ir = sceneImageRect();
    room.hotspots.forEach((h) => {
      if (h.ifSolved && !roomSolved(room)) return;
      const btn = document.createElement("button");
      btn.type = "button";
      const locked = !!(h.need && !hasItem(h.need));
      const usable = !!(h.need && state.heldItem === h.need && hasItem(h.need));
      btn.className = "hotspot" + (prog().found[h.id] ? " done" : "") + (need.includes(h.id) ? " need" : "")
        + (lit.includes(h.id) ? " glow" : "")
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
      /* 아주 낮은 가로 화면(높이 380 이하)은 대사창을 CSS로 압축했으므로 자리도 112px로 줄여
         장면에 핫스팟·이름표가 들어갈 높이를 남긴다 */
      const min = window.innerHeight <= 400 ? 112 : window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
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

    /* 이름표는 reveal·호버 때 2px씩 움직인다 — UI와도 그만큼(2px) 여유를 두고 견준다 */
    const tagObs = obsT.map((o) => ({ x: o.x - 2, y: o.y - 2, w: o.w + 4, h: o.h + 4 }));
    const placed = [];

    /* 1단계 — 버튼(원) 자리. 앞서 놓인 핫스팟도 장애물로 두어 포개지지 않게 한다. */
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
      /* 4방향 그리디로 빠져나오지 못한 자리(예: HUD·소지품·장치 버튼이 모서리를 둘러싸
         어떤 후보도 나아지지 않는 곳) — 화면 안을 촘촘히 훑어 겹침 0인 자리 중
         원래 자리에서 가장 가까운 곳으로 옮긴다. */
      if (best.a > 0) {
        let fb = null;
        for (let ty = h / 2 + 8; ty <= H - h / 2 - 8; ty += 6) {
          for (let tx = w / 2 + 8; tx <= W - w / 2 - 8; tx += 6) {
            if (areaAt(tx, ty) !== 0) continue;
            const d = Math.abs(tx - cx) + Math.abs(ty - cy);
            if (!fb || d < fb.d) fb = { x: tx, y: ty, d };
          }
        }
        if (fb) best = { x: fb.x, y: fb.y, a: 0 };
      }
      const nx = Math.round(best.x), ny = Math.round(best.y);
      btn.style.left = nx + "px";
      btn.style.top = ny + "px";
      /* 이미 놓인 핫스팟도 장애물로 — 좁은 화면에서 두 버튼이 포개지지 않게 비켜난다 */
      obs.push({ x: nx - w / 2, y: ny - h / 2, w, h });
      tagObs.push({ x: nx - w / 2 - 8, y: ny - h / 2 - 8, w: w + 16, h: h + 16 });
      /* 라벨은 모든 원이 놓인 뒤 2단계에서 — 라벨이 다른 핫스팟 원을 덮지 않게 */
      placed.push({ btn, nx, ny, w, h, tagW, tagH });
    });

    /* 2단계 — 라벨. 원들이 다 자리 잡은 뒤에 놓아, 라벨이 다른 핫스팟을 덮지 않게 한다.
       기준 자리(아래·위·오른쪽·왼쪽)가 UI·다른 핫스팟·먼저 놓인 라벨과 겹치면 네 자리 각각을
       가로·세로·대각으로 ±120px 밀어(--tag-dx/--tag-dy) 겹침 0인 자리를 찾는다.
       라벨이 다른 물건 위에 얹히면 그 라벨을 누를 때 엉뚱한 물건이 열린다. */
    /* tagObs는 이미 UI ±2px·핫스팟 원 ±8px로 부풀려 있다 — 여기서는 1px만 더 둔다 */
    const PAD = 1;
    const padR = (r) => ({ x: r.x - PAD, y: r.y - PAD, w: r.w + PAD * 2, h: r.h + PAD * 2 });
    const baseObs = tagObs.map(padR);
    const placedRects = placed.map((p) => ({ x: p.nx - p.w / 2, y: p.ny - p.h / 2, w: p.w, h: p.h }));
    const SHIFTS = [];
    for (let s = 3; s <= 120; s += 3) { SHIFTS.push(s); SHIFTS.push(-s); }
    const inView = (r) => r.x >= 1 && r.x + r.w <= W - 1 && r.y >= 1 && r.y + r.h <= H - 1;
    placed.forEach(({ btn, nx, ny, w, h, tagW, tagH }, idx) => {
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
      /* 기준 자리 — CSS 배치(버튼 테두리·간격 8px·보일 때 ±2px 이동)를 그대로 계산한다 */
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
      /* 그래도 겹치면(방 안이 좁아 이름표 다섯이 다 들어가지 못하는 자리) —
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
    if (dialogueActive()) { toast("대사가 끝나면 소지품을 쓸 수 있어요", "warn"); return; }
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    if (state.heldItem === id) {
      const d = itemDef(id);
      toast(id === "card"
        ? `${d.name}을 손에 들었습니다 — 아직 살펴보지 않은 단서 자리가 빛납니다`
        : `${objParticle(d.name)} 손에 들었습니다 — 쓸 곳을 눌러 사용하세요`, "");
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
      b.setAttribute("aria-pressed", state.heldItem === id ? "true" : "false");
      b.addEventListener("click", () => selectItem(id));
      b.addEventListener("mouseenter", () => { const el = $("invDesc"); if (el) el.textContent = d.desc || ""; });
      slots.appendChild(b);
    });
    if ($("invCount")) $("invCount").textContent = ids.length;
    if ($("invDesc")) $("invDesc").textContent = state.heldItem
      ? (itemDef(state.heldItem).desc || "") + " · 손에 듦 — 쓸 곳을 누르세요"
      : (ids.length ? "물건을 눌러 손에 드세요. 손에 든 물건만 쓸 수 있습니다." : "");
    updateHeldTargets(ids);
    relayout();
  }
  function updateHeldTargets(ids) {
    document.querySelectorAll(".hotspot.usable").forEach((el) => el.classList.remove("usable"));
    document.querySelectorAll(".hotspot.glow").forEach((el) => el.classList.remove("glow"));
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
    /* 회원증을 손에 들면 남은 단서 자리를 표시한다 */
    if (state.heldItem === "card") {
      const left = missingClues(room);
      document.querySelectorAll(".hotspot").forEach((el) => {
        if (left.includes(el.dataset.id)) el.classList.add("glow");
      });
    }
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
    if (btn && typeof btn.blur === "function") btn.blur();
    /* 대사 중에는 방 물건을 눌러 연출을 끊거나 모달을 겹치지 않는다 */
    if (dialogueActive() || anyModalOpen() || tr.busy) return;
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 곳 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "soyul", text: "지금은 열리지 않아. 다른 것부터 찾아보자." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    /* 가지고만 있고 손에 들지 않았으면 쓰지 않는다 — '손에 들기'가 실제 사용 조건이다 */
    if (h.need && state.heldItem !== h.need) {
      const d = itemDef(h.need);
      toast(`소지품에서 ${objParticle(d.name)} 손에 들고 다시 눌러 보세요`, "warn");
      const chip = document.querySelector(`.inv-slot[data-item="${h.need}"]`);
      if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); }
      say([{ who: "narr", text: `(여기에는 ${subjParticle(d.name)} 필요하다. 소지품에서 손에 들어야 한다.)` }]);
      return;
    }
    if (h.need) useItemFx(h.need);

    const fresh = !progressFound(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    /* 방금 찾은 곳은 회원증 빛·도구 쓸 곳 표시에서 빠져야 한다 */
    if (fresh) updateHeldTargets();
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

    /* 톱니 조각 7 — 이 화의 보상은 톱니 하나. 1단계를 끝내면 얻는다. */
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
    $("fragChip").setAttribute("aria-label", "톱니 조각 7");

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
    if (tr.busy || dialogueActive() || anyModalOpen()) return;
    const idx = prog().room;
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
      /* 바로 src를 바꾸면 앞 인물 그림 요청이 취소된다(ERR_ABORTED) — 미리 받아 둔 뒤에만 건다 */
      loadBust(ch.bust, key, () => { if (img.dataset.who === key) img.src = ch.bust; });
    }
    /* 얼굴 크기가 인물마다 달라서, 상반신 클로즈업은 조금 줄여 세운다 */
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    wrap.classList.add("on");
    wrap.dataset.who = key;
  }
  /* 주인공은 다온(손). 입력한 견습생 이름은 본문의 다온 자리에 그대로 쓰인다. */
  function heroName() {
    const hero = GAME.meta.hero || "dogyeong";
    const ch = GAME.characters[hero];
    return (ch && ch.name) || GAME.meta.heroName || DEFAULT_NAME;
  }
  function nameFor(line) {
    if (line.who === "you" || line.who === (GAME.meta.hero || "dogyeong")) return state.name || DEFAULT_NAME;
    if (line.who === "narr") return "나레이션";
    const ch = GAME.characters[line.who];
    return ch ? ch.name : "나레이션";
  }
  function roleFor(line) {
    if (line.who === "you") return line.tag || "1학년 견습생 · 손(각인)";
    const ch = GAME.characters[line.who];
    return line.tag || (ch ? ch.role : "");
  }
  /* 대사창이 떠 있는가 — 잠금(.dlg-locked)·입력 가드의 기준 */
  function dialogueOpen() {
    const box = $("dialogue");
    return !!box && !box.classList.contains("hidden");
  }
  function dialogueActive() {
    const box = $("dialogue");
    return dialogueState.finishing
      || !!(box && !box.classList.contains("hidden")
        && (dialogueState.current || dialogueState.queue.length || dialogueState.typing));
  }
  function logDialogueLine(line) {
    if (!line || !line.text) return;
    dialogueState.log.push({ name: nameFor(line), text: String(line.text) });
    if (dialogueState.log.length > 300) dialogueState.log.splice(0, dialogueState.log.length - 300);
    state.dialogueLog = dialogueState.log.slice(-150);
  }
  /* 대사창 안에 건너뛰기·기록 버튼과 스크린리더용 live 영역을 한 번만 심는다.
     (index.html/CSS는 다른 담당이라 인라인 최소 스타일 + 기존 클래스만 쓴다) */
  function ensureDialogueControls() {
    const box = $("dialogue");
    if (!box || box.dataset.controlsReady) return;
    box.dataset.controlsReady = "1";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "대사 — 클릭 또는 Enter로 계속, Esc로 건너뛰기, L로 지난 대사 기록");
    const text = $("dlgText");
    if (text) text.setAttribute("aria-hidden", "true"); /* 타이핑 중간 글자를 읽지 않게 */
    const live = document.createElement("div");
    live.id = "dlgLive";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
    box.appendChild(live);
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex;gap:6px;justify-content:flex-end;margin-top:6px";
    const mk = (label, aria, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn-ghost small dlg-tool-btn";
      b.textContent = label;
      b.setAttribute("aria-label", aria);
      b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
      b.addEventListener("keydown", (e) => e.stopPropagation());
      bar.appendChild(b);
      return b;
    };
    mk("기록 (L)", "지난 대사 기록 보기", openDialogueLog);
    mk("건너뛰기 ≫", "남은 대사 건너뛰기", skipDialogue);
    const body = box.querySelector(".dlg-body") || box;
    body.appendChild(bar);
    const guide = $("guideFab");
    if (guide) {
      guide.setAttribute("aria-label", "지난 대사 기록 보기");
      guide.title = "지난 대사 기록";
    }
  }
  function announceLine(line) {
    const live = $("dlgLive");
    if (live && line) live.textContent = nameFor(line) + ": " + line.text;
  }
  function showDialogueBox() {
    ensureDialogueControls();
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
    if (dialogueState.log.length || dialogueState.last.length) $("guideFab").classList.add("on");
    relayout();
  }
  function cancelDialogue() {
    clearInterval(dialogueState.timer);
    dialogueState.queue = [];
    dialogueState.onDone = null;
    dialogueState.typing = false;
    dialogueState.current = null;
    dialogueState.finishing = false;
    dialogueState.last = [];
    hideDialogue();
  }
  function say(lines, opts = {}) {
    const arr = (Array.isArray(lines) ? lines : [lines]).filter((l) => l && l.text);
    if (!arr.length) { if (opts.onDone) opts.onDone(); return; }
    if ((anyModalOpen() || dialogueState.finishing) && (opts._defer || 0) < 200) {
      setTimeout(() => say(arr, Object.assign({}, opts, { _defer: (opts._defer || 0) + 1 })), 300);
      return;
    }
    /* 이미 대사가 진행 중이면 덮어써서 연출·onDone을 잃지 않고 뒤에 잇는다 */
    if (dialogueActive() && !dialogueState.finishing) {
      dialogueState.queue.push.apply(dialogueState.queue, arr);
      dialogueState.last = dialogueState.last.concat(arr);
      if (opts.onDone) {
        const prev = dialogueState.onDone;
        dialogueState.onDone = () => { if (prev) prev(); opts.onDone(); };
      }
      return;
    }
    dialogueState.queue = arr.slice();
    dialogueState.onDone = opts.onDone || null;
    dialogueState.last = arr;
    dialogueState.finishing = false;
    showDialogueBox();
    nextLine();
  }
  function nextLine() {
    if (!dialogueState.queue.length) { finishDialogue(); return; }
    const line = dialogueState.queue.shift();
    dialogueState.current = line;
    logDialogueLine(line);
    $("dlgName").textContent = nameFor(line);
    $("dlgRole").textContent = roleFor(line);
    $("dialogue").className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    typeLine(line.text || "");
  }
  function completeTyping() {
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    $("dlgText").textContent = dialogueState.currentText || "";
    $("dlgCue").classList.add("on");
    $("dlgCue").textContent = dialogueState.queue.length ? "클릭하여 계속 ▼" : "클릭하여 닫기 ▶";
    announceLine(dialogueState.current);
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
      if (i >= text.length) completeTyping();
    }, 18);
  }
  function advanceDialogue() {
    if (anyModalOpen() || dialogueState.finishing) return;
    if (dialogueState.typing) { completeTyping(); return; }
    if (!dialogueState.current && !dialogueState.queue.length) return;
    nextLine();
  }
  /* 남은 대사를 전부 기록에 남기고 끝으로 — onDone(해설·장치 열기)은 그대로 실행된다 */
  function skipDialogue() {
    if (anyModalOpen() || dialogueState.finishing) return;
    if (!dialogueState.current && !dialogueState.queue.length) return;
    dialogueState.queue.forEach(logDialogueLine);
    dialogueState.queue = [];
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    finishDialogue();
  }
  function finishDialogue() {
    if (dialogueState.finishing) return;
    dialogueState.finishing = true;
    dialogueState.current = null;
    hideDialogue();
    const cb = dialogueState.onDone;
    dialogueState.onDone = null;
    setTimeout(() => {
      dialogueState.finishing = false;
      if (cb) cb();
    }, 280);
  }
  /* 지난 대사 로그 — 기존 모달 패턴 재사용, 동적으로 한 번만 만든다 */
  function ensureLogModal() {
    let m = $("dialogueLogModal");
    if (m) return m;
    m = document.createElement("div");
    m.className = "modal";
    m.id = "dialogueLogModal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-labelledby", "dialogueLogTitle");
    m.innerHTML = '<div class="modal-card">'
      + '<div class="modal-head"><div class="modal-icon">☰</div><div>'
      + '<h3 id="dialogueLogTitle">지난 대사</h3><div class="sub">DIALOGUE LOG</div></div>'
      + '<button type="button" class="close-x" data-close aria-label="닫기">×</button></div>'
      + '<div id="dialogueLogList" style="max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px"></div>'
      + '<div class="modal-actions"><button type="button" class="btn-primary" data-close>닫기</button></div>'
      + '</div>';
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) closeModal(m);
    });
    return m;
  }
  function openDialogueLog() {
    if (dialogueState.finishing) return;
    if (dialogueState.typing) completeTyping(); /* 모달 뒤에서 타이핑이 계속되지 않게 */
    ensureLogModal();
    const list = $("dialogueLogList");
    list.innerHTML = dialogueState.log.length
      ? dialogueState.log.map((e) =>
          '<div><b style="font-size:12px;opacity:.75">' + esc(e.name) + '</b>'
          + '<div style="line-height:1.6">' + esc(e.text) + "</div></div>").join("")
      : '<p>아직 기록된 대사가 없습니다.</p>';
    if (openModal("dialogueLogModal")) {
      list.scrollTop = list.scrollHeight;
    }
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  /* 퍼즐 함정의 who:"you"는 다온 — 플레이어가 정한 견습생 이름을 그대로 쓴다 */
  function speakerName(who) {
    const hero = GAME.meta.hero || "dogyeong";
    if (who === "you" || who === hero) return state.name || DEFAULT_NAME;
    const c = GAME.characters[who];
    return c ? c.name : "유리 공방";
  }
  function feedbackBlock(who, text) {
    const key = who === "you" ? (GAME.meta.hero || "dogyeong") : who;
    const ch = GAME.characters[key];
    const name = speakerName(who);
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
    if (hot) {
      clearTimeout(briefLock.armed);
      briefLock.armed = setTimeout(() => { briefLock.armed = 0; lockBriefly($("puzzleBody")); }, 1400);
    }
  }
  function resetStreak(room) {
    if (!room) return;
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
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
      if (left <= 0) { clearInterval(t); briefLock.tick = 0; wrap.remove(); bodyEl.classList.remove("locked"); }
    }, 1000);
    briefLock.tick = t;
  }
  function bad(room, who, text, body) {
    markWrong(room);
    recordTrap(room, who, text);
    Sound.sfx.wrong();
    shakeCard();
    if (body) setFeedback(body, who, text);
    /* 손가락으로 입력하던 중 오답이 나면 글자 칸에 남은 초점을 풀어 가상 키보드를 내린다 —
       키보드가 오답 안내와 검산 버튼을 가리지 않게 */
    if (touchPrimary() && !kbMode) {
      const ae = document.activeElement;
      const pbody = $("puzzleBody");
      if (pbody && pbody.contains(ae) && isTextEntry(ae)) { try { ae.blur(); } catch (e) {} }
    }
  }
  function good() {
    cancelBriefLock(); /* 맞히면 예약된 연속 오답 잠금도 버린다 — 다음 단계가 갑자기 잠기지 않게 */
    resetStreak(currentRoom());
    Sound.sfx.pickup();
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy || dialogueActive() || anyModalOpen()) return;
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
        : [{ who: "soyul", text: "아직 주변을 다 살펴보지 않았어. 단서부터 확인하자." }]);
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
    /* 현장 단서의 found 문장은 이름으로 시작한다("바닥의 평면 그림자 — …").
       보드에는 이름을 따로 찍으므로, 머리말이 이름과 겹치면 이름 부분을 떼고 본문만 보여 준다. */
    const clueRest = (h) => {
      const f = String(h.found || "");
      if (!f) return "";
      const sep = f.search(/\s+[—–-]\s+/);
      const lead = sep >= 0 ? f.slice(0, sep) : f;
      const rest = sep >= 0 ? f.slice(sep).replace(/^\s+[—–-]\s+/, "") : "";
      const norm = (t) => String(t || "").replace(/°/g, "도").replace(/\s+/g, "");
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

    const render = {
      choice: renderChoice,
      fields: renderFields,
      multi: renderMulti,
      fold: renderFold,
      pour: renderPour,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 봉인은 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
  }

  function completePuzzle(room) {
    clearFeedback();
    /* 다음 판·해설 다시 보기를 위해 퍼즐의 임시 진행은 지운다 */
    const q = prog();
    if (q.multiStep) delete q.multiStep[room.id];
    if (q.foldPct) delete q.foldPct[room.id];
    if (q.pourScoops) delete q.pourScoops[room.id];
    if (q.pzStep) delete q.pzStep[room.id];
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

  /* ───────────────────────── 퍼즐: choice ─────────────────────────
     선택지를 누르는 것만으로는 판정하지 않는다 — 고른 뒤 '검산하기'를 눌러야
     정답/오답이 갈린다. 표시 순서는 매번 섞고 판정은 값(opt.ok) 기준이다. */
  function buildOptionPicker(container, options, room, fbHostEl, onCorrect) {
    const list = document.createElement("div");
    list.className = "opt-list compact";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "선택지 — 하나를 고른 뒤 검산하기를 누르세요");
    container.appendChild(list);
    let picked = null;
    let pickedBtn = null;
    let judged = false;
    shuffledOptions(options).forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
      b.addEventListener("click", () => {
        if (judged) return;
        picked = opt;
        pickedBtn = b;
        list.querySelectorAll(".opt").forEach((x) => {
          x.classList.toggle("picked", x === b);
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
          const mark = x.querySelector(".opt-mark");
          if (mark) mark.textContent = x === b ? "◆" : "◇";
        });
        Sound.sfx.click();
      });
      list.appendChild(b);
    });
    const btn = submitButton("검산하기");
    const row = document.createElement("div");
    row.className = "puzzle-actions";
    row.appendChild(btn);
    container.appendChild(row);
    btn.addEventListener("click", () => {
      if (judged) return;
      if (!picked) {
        /* 아직 안 고른 것은 오답이 아니다 — 탐색 조작은 집계에서 뺀다 */
        setFeedback(fbHostEl, "dogyeong", "선택지를 하나 고른 뒤 검산하세요.");
        return;
      }
      if (picked.ok) {
        judged = true;
        pickedBtn.classList.add("correct");
        list.querySelectorAll("button").forEach((x) => (x.disabled = true));
        btn.disabled = true;
        good();
        onCorrect();
      } else {
        pickedBtn.classList.add("bad");
        bad(room, picked.who, picked.feedback, fbHostEl);
        const wrongBtn = pickedBtn;
        picked = null;
        pickedBtn = null;
        setTimeout(() => {
          wrongBtn.classList.remove("bad");
          if (pickedBtn !== wrongBtn) {
            wrongBtn.classList.remove("picked");
            wrongBtn.setAttribute("aria-pressed", "false");
            const mark = wrongBtn.querySelector(".opt-mark");
            if (mark) mark.textContent = "◇";
          }
        }, 1400);
      }
    });
    return list;
  }
  function renderChoice(body, pz, room, done) {
    const q = document.createElement("div");
    q.className = "puzzle-question";
    q.textContent = pz.prompt;
    body.appendChild(q);
    const fbBox = feedbackHost(body);
    buildOptionPicker(body, pz.options, room, fbBox, () => setTimeout(done, 420));
    body.appendChild(fbBox); /* 피드백은 검산 버튼 아래로 */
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
      input.placeholder = "숫자만";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        input.value = cleanNumText(input.value, !!(f.decimal || decimalAllowed));
        clearFeedback();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        /* 이 시트의 '검산하기' 버튼. 물 붓기 퍼즐은 조작 줄(.pour-actions)에도 .btn-primary가
           있어서 먼저 찾히면 Enter가 검산 대신 '뿔 국자로 붓기'를 눌러 버린다. */
        const b = container.querySelector(".puzzle-actions:not(.pour-actions) .btn-primary")
          || container.querySelector(".puzzle-actions .btn-primary");
        if (b && !b.disabled) b.click();
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    /* 입력 형식 안내 — 무엇을 어떻게 적는지 칸 옆에서 바로 보이게 */
    const guide = document.createElement("div");
    guide.className = "input-guide";
    guide.textContent = "숫자만 적으세요 · 단위(개·cm·cm²·cm³·도)는 빼고 · 분수는 3/4처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각 숫자·유니코드 빼기표를 일반 숫자로 바꾸고, 숫자·소수점·앞자리 - ·분수 / 만 남긴다 */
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
  /* 적힌 값을 수로 읽는다 — "12", "-3", "3/4"(=0.75), "6/2"(=3), "１２" */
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
  function focusEmptyField(container) {
    const inps = fieldInputs(container);
    if (!inps.length) return;
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    /* 손가락으로 풀던 사람에게 가상 키보드를 저절로 띄우지 않는다 — 빈 칸이 보이게만 올린다 */
    if (touchPrimary() && !kbMode && isTextEntry(empty)) { revealPuzzleInputs(empty.closest("#puzzleBody") || document); return; }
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
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, body); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "dogyeong", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, body); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }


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

    /* 닫았다 다시 열어도 검산한 단계는 남는다 — Esc·바깥 클릭으로 실수로 닫아도 처음부터가 아니다 */
    const p = prog();
    p.multiStep = p.multiStep || {};
    let idx = Math.min(p.multiStep[room.id] || 0, pz.steps.length - 1);
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    for (let i = 0; i < idx; i++) markStep(i, true);
    function saveStep() {
      const q = prog();
      q.multiStep = q.multiStep || {};
      q.multiStep[room.id] = idx;
      save();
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
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            setFeedback(fbBox, "dogyeong", "빈칸을 채워 주세요.");
            focusEmptyField(document); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox); return;
          }
          good();
          markStep(idx, true);
          idx++;
          saveStep();
          setTimeout(renderStep, 380);
        });
      } else {
        buildOptionPicker(stepWrap, step.options, room, fbBox, () => {
          markStep(idx, true);
          idx++;
          saveStep();
          setTimeout(renderStep, 420);
        });
      }
      /* 키보드로 단계를 풀었으면 새 단계의 첫 입력칸·선택지로 초점을 이어 준다 —
         단계가 다시 그려지며 초점이 body로 떨어져 Tab이 닫기(×)로 튀던 것. 처음 열 때는
         openModal이 첫 초점을 맡으므로 모달이 이미 열려 있을 때만 옮긴다 */
      if (kbMode && $("puzzleModal").classList.contains("open")) {
        setTimeout(() => {
          const el = stepWrap.querySelector("input[data-key], .opt");
          if (el) { try { el.focus({ preventScroll: true }); } catch (e) {} }
        }, 80);
      }
    }
    renderStep();
  }

  const SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  /* ══════════════════ 퍼즐: fold — 전개도를 말아 입체로 ══════════════════ */
  function renderFold(body, pz, room, done) {
    const cfg = pz.fold || {};
    const l = cfg.l || 5;
    const r = cfg.baseR || cfg.r || 3;
    const Adeg = cfg.angle || 216;
    const A = Adeg * Math.PI / 180;
    const W = 360, H = 330;
    const SC = Math.min(150 / l, 88 / Math.max(r, 0.5));
    const Rp = l * SC;
    const Rb = r * SC;
    const Hp = Math.sqrt(Math.max(l * l - r * r, 0.04)) * SC;
    const tilt = 0.30;
    const apex = { x: W / 2, y: 44 };

    const wrap = document.createElement("div");
    wrap.className = "fold-wrap";
    body.appendChild(wrap);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "fold-svg", role: "img",
      "aria-label": `반지름 ${r}, 모선 ${l}인 원뿔의 전개도를 말아 입체로 만들기` });
    wrap.appendChild(svg);
    svg.appendChild(svgEl("ellipse", { cx: apex.x, cy: apex.y + Hp + 16, rx: Rb * 1.2, ry: Rb * 0.34, class: "fold-shadow" }));
    const baseG = svgEl("g", { class: "fold-base" });
    const paperG = svgEl("g", { class: "fold-paper" });
    const markG = svgEl("g", { class: "fold-mark" });
    svg.appendChild(baseG);
    svg.appendChild(paperG);
    svg.appendChild(markG);

    function pt(frac, alpha, t) {
      const fx = Math.sin(alpha) * frac * Rp;
      const fy = Math.cos(alpha) * frac * Rp;
      const psi = alpha * (2 * Math.PI / A);
      const rho = frac * Rb;
      const cx = Math.sin(psi) * rho;
      const cy = frac * Hp + Math.cos(psi) * rho * tilt;
      return {
        x: apex.x + (1 - t) * fx + t * cx,
        y: apex.y + (1 - t) * fy + t * cy,
        z: t * Math.cos(psi) * rho,
      };
    }

    const N = 26, RINGS = 3;
    const baseEll = svgEl("ellipse", { cx: apex.x, cy: apex.y + Hp, rx: Rb, ry: Rb * tilt, class: "fold-base-ell" });
    baseG.appendChild(baseEll);
    const baseRim = svgEl("ellipse", { cx: apex.x, cy: apex.y + Hp, rx: Rb, ry: Rb * tilt, class: "fold-base-rim" });
    baseG.appendChild(baseRim);

    function paint(t) {
      paperG.innerHTML = "";
      markG.innerHTML = "";
      const quads = [];
      for (let i = 0; i < N; i++) {
        const a0 = -A / 2 + A * (i / N);
        const a1 = -A / 2 + A * ((i + 1) / N);
        for (let j = 0; j < RINGS; j++) {
          const s0 = j / RINGS, s1 = (j + 1) / RINGS;
          const p1 = pt(s0, a0, t), p2 = pt(s0, a1, t), p3 = pt(s1, a1, t), p4 = pt(s1, a0, t);
          const z = (p1.z + p2.z + p3.z + p4.z) / 4;
          quads.push({ z, pts: [p1, p2, p3, p4], i: i % 2 });
        }
      }
      quads.sort((a, b) => a.z - b.z);
      const zmax = Rb || 1;
      quads.forEach((q) => {
        const shade = 0.5 + 0.5 * (q.z / zmax);
        const light = 30 + 26 * shade + (q.i ? 3 : -2);
        paperG.appendChild(svgEl("polygon", {
          points: q.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
          fill: `hsl(38, 34%, ${light.toFixed(1)}%)`,
          class: "fold-quad",
        }));
      });

      /* 접힌 자국 — 펴져 있을 때는 섹터의 방사선, 말릴수록 모선이 된다 */
      for (let i = 0; i <= N; i += 2) {
        const a = -A / 2 + A * (i / N);
        const p1 = pt(0.02, a, t), p2 = pt(1, a, t);
        markG.appendChild(svgEl("line", {
          x1: p1.x.toFixed(1), y1: p1.y.toFixed(1), x2: p2.x.toFixed(1), y2: p2.y.toFixed(1),
          class: "fold-crease",
        }));
      }
      /* 이음매 — 말리면 뒤쪽 한 줄로 모인다 */
      const e1 = pt(0.02, -A / 2, t), e2 = pt(1, -A / 2, t);
      markG.appendChild(svgEl("line", {
        x1: e1.x.toFixed(1), y1: e1.y.toFixed(1), x2: e2.x.toFixed(1), y2: e2.y.toFixed(1), class: "fold-seam",
      }));

      /* 밑면 — 펴져 있을 때는 옆에 놓인 원, 말리면 뿔 아래로 들어간다 */
      const bx = baseEll, br = baseRim;
      const fx = apex.x - Rp * 0.15, fy = apex.y + Rp + 58;
      const cx = apex.x, cy = apex.y + Hp;
      const k = t * t;
      bx.setAttribute("cx", (fx + (cx - fx) * k).toFixed(1));
      bx.setAttribute("cy", (fy + (cy - fy) * k).toFixed(1));
      bx.setAttribute("rx", ((Rb * 0.62) + (Rb * 0.38) * k).toFixed(1));
      bx.setAttribute("ry", ((Rb * 0.62) + (Rb * tilt - Rb * 0.62) * k).toFixed(1));
      bx.style.opacity = t < 0.06 ? 1 : String(0.55 + 0.45 * k);
      br.setAttribute("cx", bx.getAttribute("cx"));
      br.setAttribute("cy", bx.getAttribute("cy"));
      br.setAttribute("rx", bx.getAttribute("rx"));
      br.setAttribute("ry", bx.getAttribute("ry"));
      br.style.opacity = String(k * 0.9);
    }

    const ctrl = document.createElement("div");
    ctrl.className = "fold-ctrl";
    ctrl.innerHTML = `<div class="fold-scale"><span>펼친 전개도</span><span class="mid">밀어서 말기</span><span>원뿔</span></div>`;
    const range = document.createElement("input");
    range.type = "range"; range.min = "0"; range.max = "100"; range.value = "0";
    range.className = "fold-range"; range.setAttribute("aria-label", "전개도 말기 — 오른쪽 끝까지 밀면 말린 모양이 됩니다");
    ctrl.appendChild(range);
    const status = document.createElement("div");
    status.className = "fold-status";
    status.innerHTML = `옆면은 <b>부채꼴</b>, 밑면은 <b>원</b> 하나 — 말면 부채꼴의 호가 밑면의 둘레가 됩니다.`;
    ctrl.appendChild(status);
    wrap.appendChild(ctrl);

    let folded = 0;
    const FOLD_BASE_STATUS = status.innerHTML;
    function setFold(v, persist) {
      folded = v;
      range.value = String(v);
      paint(v / 100);
      wrap.classList.toggle("is-folded", v >= 99);
      if (persist) {
        const q = prog();
        q.foldPct = q.foldPct || {};
        q.foldPct[room.id] = v;
        save();
      }
      if (v >= 99) {
        setTimeout(() => revealPuzzleInputs(body), 160);
        /* 조작 중에는 완성 여부·값을 판정해 주지 않는다 — 검산 제출에서만 갈린다 */
        status.innerHTML = `전개도가 말린 모양입니다. 아래에 값을 적고 <b>검산하기</b>로 확인하세요.`;
      } else {
        /* 다시 펼치면 완성 문구를 되돌린다 — 반쯤 편 전개도 위에 '원뿔이 되었습니다'가 남지 않게 */
        status.innerHTML = FOLD_BASE_STATUS;
      }
    }
    range.addEventListener("input", () => {
      if (folded % 10 === 0) Sound.sfx.paper();
      setFold(Number(range.value), true);
    });
    /* 닫았다 다시 열어도 말아 둔 정도는 남는다 */
    setFold(Math.max(0, Math.min(100, Number((prog().foldPct || {})[room.id] || 0))), false);

    if (pz.promptLine) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.promptLine;
      body.appendChild(q);
    }
    buildFields(body, pz.fields);
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    const fbBox = feedbackHost(body);
    btn.addEventListener("click", () => {
      if (folded < 99) {
        /* 덜 말린 상태의 제출은 오답으로 세지 않는다 */
        setFeedback(fbBox, "soyul", "손잡이를 오른쪽 끝까지 밀어 전개도를 다 말아 본 뒤 검산하자.");
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(fbBox, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "모선과 부피를 다시 세어 보자." };
        bad(room, w.who, w.text, fbBox); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ══════════════════ 퍼즐: pour — 뿔의 물을 기둥에 붓기 ══════════════════ */
  function renderPour(body, pz, room, done) {
    const cfg = pz.pour || {};
    const need = cfg.scoops || 3;
    const W = 340, H = 300;
    const cyl = { x: 44, w: 128, top: 92, h: 156 };
    const uid = "pourclip" + Math.random().toString(36).slice(2, 8);

    const wrap = document.createElement("div");
    wrap.className = "pour-wrap";
    body.appendChild(wrap);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "pour-svg", role: "img",
      "aria-label": "뿔 국자의 물을 기둥 수조에 붓기" });
    wrap.appendChild(svg);

    const defs = svgEl("defs", {});
    const clip = svgEl("clipPath", { id: uid });
    clip.appendChild(svgEl("rect", { x: cyl.x + 2, y: cyl.top, width: cyl.w - 4, height: cyl.h }));
    clip.appendChild(svgEl("ellipse", { cx: cyl.x + cyl.w / 2, cy: cyl.top + cyl.h, rx: (cyl.w - 4) / 2,
      ry: (cyl.w - 4) * 0.12 }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    /* 수조 */
    svg.appendChild(svgEl("rect", { x: cyl.x, y: cyl.top, width: cyl.w, height: cyl.h, class: "pour-body" }));
    svg.appendChild(svgEl("ellipse", { cx: cyl.x + cyl.w / 2, cy: cyl.top + cyl.h, rx: cyl.w / 2,
      ry: cyl.w * 0.12, class: "pour-bottom" }));
    const waterG = svgEl("g", { "clip-path": `url(#${uid})` });
    const water = svgEl("rect", { x: cyl.x + 3, y: cyl.top, width: cyl.w - 6, height: cyl.h, class: "pour-water" });
    water.style.transformBox = "fill-box";
    water.style.transformOrigin = "bottom";
    water.style.transform = "scaleY(0)";
    water.style.transition = "transform 620ms cubic-bezier(.22,.7,.3,1)";
    waterG.appendChild(water);
    svg.appendChild(waterG);
    svg.appendChild(svgEl("ellipse", { cx: cyl.x + cyl.w / 2, cy: cyl.top, rx: cyl.w / 2,
      ry: cyl.w * 0.12, class: "pour-lip" }));
    /* 수위 눈금은 두지 않는다 — 몇 번에 차는지는 부어 보고 세는 것이 문제다 */

    /* 뿔 국자 */
    const cone = { cx: 264, top: 118, bottom: 248, half: 52 };
    svg.appendChild(svgEl("path", {
      d: `M ${cone.cx} ${cone.top} L ${cone.cx + cone.half} ${cone.bottom} Q ${cone.cx} ${cone.bottom + 16} ${cone.cx - cone.half} ${cone.bottom} Z`,
      class: "pour-ladle",
    }));
    const ladleWater = svgEl("path", {
      d: `M ${cone.cx} ${cone.top + 28} L ${cone.cx + cone.half * 0.82} ${cone.bottom - 6} Q ${cone.cx} ${cone.bottom + 6} ${cone.cx - cone.half * 0.82} ${cone.bottom - 6} Z`,
      class: "pour-ladle-water",
    });
    svg.appendChild(ladleWater);
    svg.appendChild(svgEl("text", { x: cone.cx, y: cone.top - 16, class: "pour-cap", "text-anchor": "middle" })).textContent = "뿔 국자";
    svg.appendChild(svgEl("text", { x: cyl.x + cyl.w / 2, y: cyl.top + cyl.h + 34, class: "pour-cap", "text-anchor": "middle" })).textContent = "기둥 수조";

    const bar = document.createElement("div");
    bar.className = "pour-bar";
    bar.innerHTML = `<span class="pour-count">부은 횟수는 직접 세어 보세요</span><span class="pour-msg" aria-live="polite"></span>`;
    wrap.appendChild(bar);
    const msgEl = bar.querySelector(".pour-msg");

    const btns = document.createElement("div");
    btns.className = "puzzle-actions pour-actions";
    const pourBtn = document.createElement("button");
    pourBtn.type = "button"; pourBtn.className = "btn-primary"; pourBtn.textContent = "뿔 국자로 붓기";
    const resetBtn = ghostButton("수조 비우기");
    btns.appendChild(pourBtn); btns.appendChild(resetBtn);
    wrap.appendChild(btns);

    /* 닫았다 다시 열어도 부은 횟수는 남는다 — 세 번 부은 걸 처음부터 다시 시키지 않는다 */
    let scoops = Math.max(0, Math.min(need, Number((prog().pourScoops || {})[room.id] || 0)));
    function paint(saveIt) {
      if (saveIt) {
        const q = prog();
        q.pourScoops = q.pourScoops || {};
        q.pourScoops[room.id] = Math.min(scoops, need);
        save();
      }
      const lvl = Math.min(scoops, need) / need;
      water.style.transform = `scaleY(${lvl})`;
      ladleWater.style.opacity = String(scoops >= need ? 0.15 : 1);
      wrap.classList.toggle("is-full", scoops >= need);
      /* 조작 중에는 남은 횟수·정확히 찼는지를 알려 주지 않는다 — 수위만 보여 준다 */
      if (scoops === 0) {
        msgEl.textContent = "국자를 수조 위로 옮겨 부으세요.";
      } else if (scoops >= need) {
        msgEl.textContent = "물이 수조 입구까지 차올랐습니다.";
      } else {
        msgEl.textContent = "수조에 물이 담겼습니다. 차오른 높이를 살펴보세요.";
      }
      pourBtn.textContent = "뿔 국자로 붓기";
    }
    pourBtn.addEventListener("click", () => {
      /* 붓기 버튼은 .btn-primary라 공통 클릭 처리의 피드백 지우기를 건너뛴다 —
         "먼저 세 번 부어 봐요" 같은 옛 안내가 물을 붓고 난 뒤에도 남지 않게 여기서 지운다 */
      clearFeedback();
      if (scoops >= need) {
        /* 넘치는 탐색 조작은 오답으로 세지 않고, 비율도 알려 주지 않는다 */
        wrap.classList.add("overflow");
        setTimeout(() => wrap.classList.remove("overflow"), 620);
        msgEl.textContent = "물이 넘쳤습니다. 수조를 비우고 다시 부어 보세요.";
        return;
      }
      scoops += 1;
      Sound.sfx.water();
      paint(true);
    });
    resetBtn.addEventListener("click", () => {
      scoops = 0;
      Sound.sfx.click();
      paint(true);
    });
    paint();

    if (pz.promptLine) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.promptLine;
      body.appendChild(q);
    }
    buildFields(body, pz.fields);
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    /* 피드백은 검산 버튼 아래에 — 폰에서 버튼이 하단에 고정돼 있어도 오답 안내가 버튼 뒤에 숨지 않게 */
    const fbHost = feedbackHost(body);
    btn.addEventListener("click", () => {
      if (scoops < need) {
        /* 붓지 않고 값만 적어 넘기지 못하게 — 조작 중에는 횟수를 알려 주지 않지만,
           검산은 세 번 부어 확인한 뒤에만 받는다(말기 퍼즐의 folded 게이트와 같은 규칙) */
        Sound.sfx.wrong();
        setFeedback(fbHost, "soyul", `먼저 국자로 ${need}번 부어서 수조를 채워 봐.`);
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(fbHost, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbHost); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "밑넓이와 높이를 다시 확인해 보자." };
        bad(room, w.who, w.text, fbHost); return;
      }
      btn.disabled = true;
      good();
      done();
    });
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
        { kicker: "FINALE · 겉봉인 다섯 부품", name: (GAME.meta.finaleName || "반쯤 녹은 오르골"), topic: "일반 엔딩 · " + (GAME.meta.finaleFrag || "톱니 조각 7") },
        (GAME.meta.finaleFrag || "톱니 조각 7"),
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "유리 회전체가 노래하다", topic: "진엔딩 · 오르골의 심장", trueStage: true },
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
    if (dialogueActive()) { toast("대사가 끝나면 단서를 볼 수 있어요", "warn"); return; }
    if (anyModalOpen() && !$("hintModal").classList.contains("open")) return;
    const room = currentRoom();
    const lead = $("hintLead");
    if (lead) lead.textContent = "필요할 때 하나씩 열어 보세요. 단서는 개당 -2점, 오답은 개당 -6점으로 등급에 반영됩니다.";
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 단서";
    const clueHead = $("clueHead");
    const clueList = $("clueList");
    if (clueHead && clueList) {
      const keyIds = (room.gate && room.gate.clues) || [];
      const found = room.hotspots.filter((h) => prog().found[h.id]);
      const keyFound = found.filter((h) => keyIds.indexOf(h.id) >= 0).length;
      clueHead.textContent = keyIds.length
        ? `현장에서 찾은 단서 · 핵심 ${keyFound}/${keyIds.length}`
        : `현장에서 찾은 단서 · ${found.length}곳`;
      clueList.innerHTML = found.length
        ? found.map((h) => `<div class="clue-item${keyIds.indexOf(h.id) >= 0 ? " key" : ""}"><span class="clue-ico">${esc(h.icon)}</span><span class="clue-txt">${esc(h.found || h.label)}</span></div>`).join("")
        : '<div class="clue-item dim">아직 찾은 단서가 없습니다. 방 안의 빛나는 곳을 눌러 살펴보세요.</div>';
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
  /* 집계 범위 — 일반 엔딩은 1단계만, 진엔딩은 1+2단계. 이전 여정 기록과 섞지 않는다. */
  function totalCounts(kind) {
    let hints = 0;
    let wrong = 0;
    const stages = kind === "true" ? [1, 2] : [1];
    for (const n of stages) {
      hints += Object.values(prog(n).hints || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      wrong += Object.values(prog(n).wrong || {}).reduce((a, b) => a + (Number(b) || 0), 0);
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
    /* 사용자가 정한 음량을 그대로 쓴다 — 0이면 컷신도 들리지 않아야 하고,
       배경 음악을 꺼 둔 것과는 별개다(효과음 토글이 컷신 소리를 정한다). */
    v.volume = Math.max(0, Math.min(1, state.vol));
    v.muted = !state.sfx || state.vol <= 0;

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

    const { hints, wrong } = totalCounts(kind);
    const bonus = kind === "true" ? 60 : 0;
    /* 단서 페널티(-2)는 오답(-6)보다 가볍게 — 막힐 때 단서를 여는 쪽이 이득이게 */
    const score = Math.max(0, 420 - hints * 2 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || DEFAULT_NAME)}</b> · ${esc(GAME.meta.title)} EP07 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">실습 시간</div><div class="v">${fmtTime(endingElapsedMs(kind))}</div></div>
      <div class="stat"><div class="k">단서 (-2)</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답 (-6)</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">점수</div><div class="v">${score}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = end.letter.join("\n");
    $("endOutro").textContent = end.outro;

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 오르골의 심장</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(speakerName(t.who))} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">검산은 언제나 이깁니다.</span></div>`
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
    $("againBtn").onclick = () => {
      stopEndingFilm();
      if (hasProgress(2)) {
        confirmDestructive({
          title: "1단계부터 다시 시작할까요?",
          lead: "새로 시작하면 1단계와 2단계의 기록(봉인 풀이·단서·오답·시간)이 모두 지워집니다. 2단계 입장 자격은 유지됩니다.",
          confirmLabel: "새로 시작",
          cancelLabel: "취소",
          onConfirm: () => startStage(1),
        });
      } else {
        startStage(1);
      }
    };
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
      startStage2Guarded("2단계 · " + (GAME.meta.stage2Name || "이면"));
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
  /* 기록을 지우는 시작은 반드시 확인을 거친다 — restartModal 재사용 */
  function confirmDestructive(opts) {
    pendingRestart = { confirm: opts.onConfirm, cancel: opts.onCancel || null };
    $("restartTitle").textContent = opts.title || "처음부터 시작할까요?";
    $("restartLead").textContent = opts.lead || "";
    $("restartNewBtn").textContent = opts.confirmLabel || "새로 시작";
    $("restartContinueBtn").textContent = opts.cancelLabel || "취소";
    openModal("restartModal", $("restartContinueBtn"));
  }
  function startStage2Guarded(label) {
    if (hasProgress(2) && !stageComplete(2)) {
      startStage(2, { resume: true, label });
      return;
    }
    if (hasProgress(2) && stageComplete(2)) {
      confirmDestructive({
        title: "2단계를 처음부터 시작할까요?",
        lead: "끝까지 마친 2단계 기록(봉인 풀이·단서·오답·시간)이 지워집니다. 1단계 기록과 소지품은 그대로 이어받습니다.",
        confirmLabel: "2단계 새로 시작",
        cancelLabel: "취소",
        onConfirm: () => startStage(2, { label }),
      });
      return;
    }
    startStage(2, { label });
  }
  function readRecorderName() {
    const el = $("playerName");
    if (el) state.name = (el.value || "").replace(/\s+/g, " ").trim().slice(0, 14) || DEFAULT_NAME;
  }
  function openStage2() {
    if (state.unlocked) {
      readRecorderName();
      startStage2Guarded("2단계 · " + (GAME.meta.stage2Name || "이면"));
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
    if (pwBusy) return; /* 연타로 2단계가 두 번 시작되지 않게 */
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
    pwBusy = true;
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      pwBusy = false;
      closeModal("passwordModal");
      Sound.playBgm();
      readRecorderName();
      startStage2Guarded("2단계 · 암호로 입장");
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
      save();
    });
    const beginNewStage1 = () => {
      readRecorderName(); /* 견습생 이름 — 비워 두면 기본 이름(다온) */
      Sound.unlockAudio();
      applySound();
      startStage(1);
    };
    $("startBtn").addEventListener("click", () => {
      /* 1단계 기록이 남아 있으면 한 번 더 확인 — 큰 버튼을 잘못 눌러 이어하기 기록이 지워지지 않게 */
      const p1 = prog(1);
      const hasStage1 = Object.keys(p1.solved).length > 0 || p1.room > 0 || Object.keys(p1.found).length > 0;
      if ((hasStage1 && !stageComplete(1)) || hasProgress(2)) {
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        const incomplete = hasStage1 && !stageComplete(1);
        confirmDestructive({
          title: "처음부터 시작할까요?",
          lead: incomplete
            ? `이어서 할 기록이 있습니다 · 봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계${hasProgress(2) ? "와 2단계" : ""}의 봉인 풀이·단서·오답·시간 기록이 지워집니다.`
            : "새로 시작하면 이전 여정의 2단계 기록이 지워집니다. 2단계 입장 자격은 유지됩니다.",
          confirmLabel: "새로 시작",
          cancelLabel: incomplete ? "이어하기" : "취소",
          onConfirm: beginNewStage1,
          onCancel: incomplete ? continueGame : null,
        });
        return;
      }
      beginNewStage1();
    });
    $("restartContinueBtn").addEventListener("click", () => {
      closeModal("restartModal");
      const pending = pendingRestart;
      pendingRestart = null;
      if (pending) { if (pending.cancel) pending.cancel(); }
      else continueGame();
    });
    $("restartNewBtn").addEventListener("click", () => {
      closeModal("restartModal");
      const pending = pendingRestart;
      pendingRestart = null;
      if (pending) pending.confirm();
      else beginNewStage1();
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
      if (dialogueActive()) { toast("대사가 끝나면 설정을 열 수 있어요", "warn"); return; }
      syncTitleControls(); openModal("settingsModal");
    });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      Sound.setBgm(state.bgm);
      syncTitleControls();
      save();
    });
    $("setSfx").addEventListener("click", () => {
      if (state.sfx) Sound.sfx.click(); /* 끄기 직전에 눌린 느낌을 남긴다 */
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol);
      const volNum = $("setVolNum");
      if (volNum) volNum.textContent = Math.round(state.vol * 100) + "%";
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
          if (left <= 0) { disarmReset(); return; }
          paint();
        }, 1000);
        resetTimer = setTimeout(() => { clearInterval(resetTick); }, wait * 1000);
        return;
      }
      disarmReset();
      saveDisabled = true; /* pagehide 저장이 지운 기록을 되살리지 않게 */
      clearSave();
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
      /* 3연속 오답 잠금(4초) 동안에는 어떤 클릭도 받지 않는다 — Enter로 제출 버튼을
         프로그램으로 누르는 경로(b.click())까지 막도록 캡처 단계에서 멈춘다 */
      pbody.addEventListener("click", (e) => {
        if (pbody.classList.contains("locked")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      /* pointerdown에서 지우면 피드백이 사라지며 아래 버튼이 위로 밀려 그 탭이 씹힌다 —
         누른 동작이 끝난 뒤(click)에 지운다. */
      pbody.addEventListener("click", (e) => {
        if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
        clearPuzzleFeedback();
      }, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation(); /* document 핸들러가 같은 키로 또 넘기지 않게 */
        advanceDialogue();
      }
    });
    $("guideFab").addEventListener("click", () => { if (dialogueOpen()) return; openDialogueLog(); });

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
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 적은 값·풀던 단계가 사라지지 않게. 닫기는 X 버튼·Esc로만.
           해설 시트도 읽던 글을 잘못 눌러 닫지 않게 바깥 클릭으로는 닫지 않는다(확인·Esc로만) */
        if (e.target === m) { if (m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m); return; }
        if (e.target.closest("[data-close]")) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      /* 모달이 열려 있으면 Tab 초점이 뒤 화면으로 새어 나가지 않게 가둔다 */
      if (e.key === "Tab") {
        const om = document.querySelector(".modal.open");
        if (om) {
          const f = Array.prototype.filter.call(
            om.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
            (el) => el.offsetParent !== null || el.getClientRects().length > 0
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
        const cinema = $("endCinema");
        if (cinema && !cinema.hidden && endFilm.finish) { endFilm.finish(); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* Esc는 대사 건너뛰기 — 남은 대사는 기록에 남고 onDone은 그대로 실행된다 */
        if (!$("dialogue").classList.contains("hidden")) skipDialogue();
        return;
      }
      if (anyModalOpen()) return;
      if ((e.key === "l" || e.key === "L") && $("screen-game").classList.contains("active")
          && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        openDialogueLog();
        return;
      }
      if ($("screen-game").classList.contains("active")) {
        /* 대사가 떠 있는 동안에는 화살표로 구역을 넘기지 않는다 — 이야기 도중 방이 바뀌며 대사가 끊기지 않게 */
        if ($("dialogue").classList.contains("hidden")) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        /* 건너뛰기·기록 버튼에 초점이 있으면 그 버튼의 키보드 동작을 막지 않는다 */
        if (tag === "BUTTON" && $("dialogue").contains(document.activeElement)) return;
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
    const saved = loadSave(); /* 검증·정규화된 세이브만 들어온다 */
    if (saved) {
      Object.assign(state, saved);
      state.stageStartedAt = 0;
      dialogueState.log = (state.dialogueLog || []).slice();
    }
    buildMotes();
    buildAmbient();
    /* 엔딩 진입 순간에 그림이 비지 않도록 미리 받아 둔다 */
    [1, 2].forEach((n) => {
      const bg = GAME.stages[n] && GAME.stages[n].ending && GAME.stages[n].ending.bg;
      if (bg) { const im = new Image(); im.decoding = "async"; im.src = bg; }
    });
    bind();
    ensureDialogueControls();
    /* 입력 이름은 견습생 이름 — 비워 두면 기본 이름(다온)으로 시작한다 */
    const nameLabel = document.querySelector('label[for="playerName"]');
    if (nameLabel) nameLabel.textContent = "견습생 이름 (비워 두면 기본 이름)";
    $("playerName").placeholder = "예: 다온";
    $("playerName").setAttribute("aria-label", "견습생 이름");
    $("playerName").value = isAnonName(state.name) ? "" : state.name;
    syncPasswordText();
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
    /* 웹폰트가 늦게 바뀌면 라벨 폭이 달라져 방금 고른 자리가 어긋날 수 있다 —
       폰트 준비가 끝나면 한 번 더 배치해 라벨이 서로·UI에 겹치지 않게 한다 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 디버그 객체는 ?dev 일 때만 노출한다 */
  if (new URLSearchParams(location.search).has("dev")) {
    window.__ep07 = { state, GAME, startStage, enterRoom, openPuzzle, showEnding };
  }
})();
