/* ==========================================================================
   engine.js — EP08 「얼음 두께 관측 일지」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(선택/표 검산/히스토그램/세 문/축/마지막 줄/관측 카드)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep08.v1"; /* 이름은 바꾸지 않는다 — 저장된 진행 기록이 사라진다 */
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
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, repairs: {}, tapeFound: false, endingSeen: false, elapsed: 0 };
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
    journeyFromStage1: false, /* 1단계 엔딩에서 곧장 2단계로 이어 온 여정인지 — 집계 범위 결정 */
  };

  let bgFront = "A";
  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
  const dialogueLog = [];   /* 이번 접속에서 본 대사 기록 — 로그 다시 보기용 (최대 200줄) */
  let puzzleCtx = null;
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  let pendingLockTimer = null; /* 세 번 연속 오답 뒤 잠깐 뒤에 뜨는 잠금 — 퍼즐을 닫으면 취소한다 */
  let lockTimer = 0;            /* 연속 오답 잠금 카운트다운 — 닫힘·재진입 때 반드시 거둔다 */
  let modalReturnFocus = null; /* 모달을 닫으면 열기 전 초점으로 돌려 놓는다 */
  /* '한 번 더 누르면 지워짐' 예약 상태를 풀어 둔다 (설정 창을 닫으면) */
  function disarmReset() {
    clearInterval(resetTick);
    clearTimeout(resetTimer);
    resetArmed = false;
    const b = $("resetBtn");
    if (b) b.textContent = "진행 기록 지우기";
  }
  const tr = { timers: [], busy: false };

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
  function isTextEntry(el) {
    return !!el && el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|hidden)$/i.test(el.type || "text");
  }
  function noAutoInputFocus() { return touchPrimary() && !kbMode; }
  /* 키보드로 기믹 단계를 마쳤을 때 새로 열린 첫 조작 칸으로 초점을 이어 준다(마우스·터치는 옮기지 않음) */
  function focusNewControl(root) {
    if (!kbMode || !root || !$("puzzleModal").classList.contains("open")) return;
    const f = root.querySelector('input[data-key]:not([disabled]), .opt:not([disabled]), .btn-primary:not([disabled])');
    if (f) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 30);
  }

  /* ───────────────────────── 저장 ───────────────────────── */
  let saveOk = true;
  let saveDisabled = false; /* 진행 기록을 지운 직후에는 다시 쓰지 않는다 */
  function saveNote() {
    const el = $("saveStateNote");
    if (!el) return;
    el.textContent = saveOk
      ? "진행 상황은 자동 저장됩니다."
      : "이 브라우저에서는 진행이 저장되지 않습니다. 창을 닫으면 처음부터 시작합니다.";
  }
  function save() {
    if (saveDisabled) return; /* 초기화 직후 — pagehide 저장이 지운 기록을 되살리지 않게 */
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); saveOk = true; }
    catch (e) { if (saveOk) { saveOk = false; saveNote(); } }
  }
  /* 손상·변조된 세이브 방어 — 타입·범위·알려진 id만 통과시키고 나머지는 버린다.
     검증에 실패한 칸은 기본값으로 되돌려, 깨진 저장 때문에 게임이 멈추지 않게 한다. */
  function sanitizeSave(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    const num = (v, lo, hi, def) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
    const boolMap = (v, allowed) => {
      const out = {};
      if (v && typeof v === "object" && !Array.isArray(v)) {
        Object.keys(v).forEach((k) => { if (v[k] && (!allowed || allowed.has(k))) out[k] = true; });
      }
      return out;
    };
    const countMap = (v, allowed) => {
      const out = {};
      if (v && typeof v === "object" && !Array.isArray(v)) {
        Object.keys(v).forEach((k) => {
          if (allowed && !allowed.has(k)) return;
          const n = Math.floor(num(v[k], 0, 999, 0));
          if (n > 0) out[k] = n;
        });
      }
      return out;
    };
    const out = {};
    out.name = typeof d.name === "string" ? d.name.slice(0, 14) : "";
    out.stage = d.stage === 2 ? 2 : 1;
    out.bgm = d.bgm !== false; out.sfx = d.sfx !== false;
    out.vol = num(d.vol, 0, 1, 0.45);
    out.bright = num(d.bright, 0.5, 1.3, 0.9);
    out.unlocked = !!d.unlocked; out.normalSeen = !!d.normalSeen; out.trueSeen = !!d.trueSeen;
    out.journeyFromStage1 = !!d.journeyFromStage1;
    out.elapsed = num(d.elapsed, 0, 86400000, 0);
    out.stageStartedAt = 0; /* 지난 구간의 시작 시각은 이어받지 않는다 */
    out.lastEnding = d.lastEnding === "normal" || d.lastEnding === "true" ? d.lastEnding : null;
    out.traps = Array.isArray(d.traps) ? d.traps.filter((t) => t && typeof t === "object"
      && typeof t.room === "string" && typeof t.text === "string")
      .slice(-60).map((t) => ({ stage: t.stage === 2 ? 2 : 1, room: t.room.slice(0, 40),
        who: typeof t.who === "string" ? t.who.slice(0, 40) : "", text: t.text.slice(0, 300),
        at: num(t.at, 0, Number.MAX_SAFE_INTEGER, 0) })) : [];
    out.progress = {};
    [1, 2].forEach((n) => {
      const sd = GAME.stages[n];
      const roomIds = new Set(sd.rooms.map((r) => r.id));
      const hotIds = new Set();
      sd.rooms.forEach((r) => (r.hotspots || []).forEach((h) => hotIds.add(h.id)));
      const src = (d.progress && typeof d.progress === "object" && d.progress[n]) || {};
      const pr = blankProgress();
      pr.room = Math.floor(num(src.room, 0, sd.rooms.length - 1, 0));
      pr.solved = boolMap(src.solved, roomIds);
      pr.found = boolMap(src.found, hotIds);
      pr.visited = boolMap(src.visited, roomIds);
      pr.repairs = boolMap(src.repairs, roomIds);
      pr.hints = countMap(src.hints, roomIds);
      pr.wrong = countMap(src.wrong, roomIds);
      pr.wrongStreak = countMap(src.wrongStreak, roomIds);
      pr.tapeFound = !!src.tapeFound;
      if (typeof src.tapeFoundNo === "number" && isFinite(src.tapeFoundNo)) pr.tapeFoundNo = Math.floor(src.tapeFoundNo);
      pr.endingSeen = !!src.endingSeen;
      pr.elapsed = num(src.elapsed, 0, 86400000, 0);
      if (src.pzStep && typeof src.pzStep === "object") {
        pr.pzStep = {};
        Object.keys(src.pzStep).forEach((k) => {
          if (roomIds.has(k)) pr.pzStep[k] = Math.floor(num(src.pzStep[k], 0, 99, 0));
        });
      }
      if (src.solvedAt && typeof src.solvedAt === "object") {
        pr.solvedAt = {};
        Object.keys(src.solvedAt).forEach((k) => {
          if (roomIds.has(k)) pr.solvedAt[k] = num(src.solvedAt[k], 0, Number.MAX_SAFE_INTEGER, 0);
        });
      }
      if (src.tipShownOnce) pr.tipShownOnce = true;
      out.progress[n] = pr;
    });
    /* 예전 세이브(단계별 시간 없음)는 전체 시간을 저장 당시 단계의 시간으로 옮긴다 */
    if (!out.progress[1].elapsed && !out.progress[2].elapsed && out.elapsed) {
      out.progress[out.stage].elapsed = out.elapsed;
    }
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
     시작 시각만 저장하면 이어하기·탭을 비운 시간·엔딩 다시 보기까지
     기록 시간에 더해져 장부가 부풀어 오른다. 구간이 끝날 때(탭을 떠날 때·
     엔딩·타이틀 복귀) 그 구간만 elapsed에 적립하고 시계를 새로 건다. */
  function accrueClock(keepRunning) {
    if (!state.stageStartedAt) return;
    const delta = Math.max(0, Date.now() - state.stageStartedAt);
    const pr = prog(state.stage);
    pr.elapsed = (pr.elapsed || 0) + delta;      /* 시간은 단계별로 적립 — 집계 범위와 일치시킨다 */
    state.elapsed = (prog(1).elapsed || 0) + (prog(2).elapsed || 0);
    state.stageStartedAt = keepRunning ? Date.now() : 0;
  }
  function startClock() { state.stageStartedAt = Date.now(); }

  /* ───────────────────────── 유틸 ───────────────────────── */
  /* 1095처럼 자릿수를 끊어 보여 준다 */
  function fmtInt(n) {
    return String(Number(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function fmtTime(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  /* 플레이어 이름은 언제나 이 이름으로 일관되게 쓴다 (비어 있으면 기본 이름 다온) */
  function displayName() {
    const n = (state.name || "").trim();
    return n && !isAnonName(n) ? n : DEFAULT_NAME;
  }
  /* 대본·해설 속 {name} 자리표시자를 실제 이름으로 바꾼다 */
  function fillName(text) {
    return String(text == null ? "" : text)
      .replace(/\{\{?\s*(?:name|player)\s*\}\}?|%NAME%/g, displayName());
  }
  /* 선택지 순서를 열 때마다 섞어 정답 위치가 고정되지 않게 한다.
     단, 순서 자체가 의미인 보기(계급 구간처럼 오름차순으로 읽는 보기, keepOrder 표시)는 그대로 둔다. */
  function shuffledOptions(options) {
    const arr = (options || []).slice();
    if (arr.length < 2) return arr;
    if (arr.some((o) => o && (o.keepOrder || o.ordered))) return arr;
    const rangeLike = arr.filter((o) => /이상.*미만|\d+\s*[~\-]\s*\d+/.test(String(o && o.text || ""))).length;
    if (rangeLike >= 2) return arr;               /* 구간 보기는 순서가 곧 정보다 */
    if (arr.every((o) => /^-?[\d.,]+%?$/.test(String(o && o.text || "").trim()))) return arr;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  /* placeholder 예시가 정답 그 자체면 형식 안내로 바꿔 정답 노출을 막는다 */
  function safePlaceholder(ph, answer) {
    const fallback = "숫자만";
    if (!ph) return fallback;
    const nums = String(ph).match(/-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?/g) || [];
    if (answer != null && nums.some((x) => numEq(x, answer))) return fallback;
    return ph;
  }
  function dialogueOpen() {
    const d = $("dialogue");
    return !!d && !d.classList.contains("hidden");
  }
  function toast(text, kind = "") {
    const box = $("toasts");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  function openModal(id) {
    const m = $(id);
    if (!m) return;
    /* 모달 카드는 같은 DOM을 다시 쓴다 — 이전에 열었을 때 내려 둔 스크롤이 남으면
       다음 퍼즐이 제목·지문을 지나친 채로 열린다. 열 때마다 맨 위부터 보여 준다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    /* 모달을 닫을 때 돌려 놓을 초점 — 모달 밖에서 누른 버튼(단서·설정 등) */
    const ae = document.activeElement;
    if (ae && ae !== document.body && !m.contains(ae)) modalReturnFocus = ae;
    /* 모달 겹침 방지 — 다른 모달이 열려 있으면 먼저 닫고 하나만 띄운다 */
    document.querySelectorAll(".modal.open").forEach((o) => { if (o !== m) o.classList.remove("open"); });
    m.classList.add("open");
    Sound.sfx.open();
    /* 초점은 주 동작부터 — 표시된 버튼(data-autofocus)이 없거나 눌 수 없으면 첫 입력·버튼으로.
       단서 창에서 초점이 '닫기'에 잡혀 Enter로 창이 닫히던 문제를 막는다. */
    const pref = m.querySelector("[data-autofocus]");
    const hasPref = !!(pref && !pref.disabled);
    let focusable = hasPref
      ? pref
      : m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 손가락 입력 기기에서 시트를 열 때 글자 입력칸에 초점이 저절로 잡히면 가상 키보드가
       올라와 문제 지문·피드백을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다 */
    if (!hasPref && isTextEntry(focusable) && noAutoInputFocus()) {
      const cardEl = m.querySelector(".modal-card");
      if (cardEl) {
        cardEl.setAttribute("tabindex", "-1");
        focusable = cardEl;
      }
    }
    m.scrollTop = 0;
    /* 시트 전환(.28s) 중 visibility:hidden이라 focus()가 조용히 실패할 수 있어 몇 번 다시 시도한다 */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) { if (card) card.scrollTop = 0; return; }
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) {
        try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} }
        if (card) card.scrollTop = 0;   /* 초기 초점이 긴 카드를 내려 놓아도 제목부터 보이게 */
      }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    if (focusable) setTimeout(() => tryFocus(0), 90);
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    /* 모달을 닫으면 열기 전에 보고 있던 곳으로 초점을 돌려 놓는다 */
    if (modalReturnFocus && document.contains(modalReturnFocus) && !anyModalOpen()) {
      try { modalReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    modalReturnFocus = null;
    /* 퍼즐을 닫았으면 예약된 연속 오답 잠금도 취소한다 — 방 화면 위에 잠금 덮개가 뒤늦게 뜨지 않게 */
    if (el.id === "puzzleModal") { clearTimeout(pendingLockTimer); pendingLockTimer = null; stopLock(); }
    /* 설정을 닫으면 '한 번 더 누르면 지워짐' 예약도 풀어 둔다 — 다시 열었을 때 예약 상태로 남지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    /* 닫는 순간 잠금 표시가 남아 화면을 덮지 않게 — 덮개와 pointer-events 잠금을 함께 푼다 */
    const lock = document.querySelector(".pz-lock");
    if (lock) lock.remove();
    const pbody = $("puzzleBody");
    if (pbody) pbody.classList.remove("locked");
    if (el.id === "explainModal") afterExplanationClosed();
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
    tr.busy = true;
    /* 연출 타이머가 어떤 이유로 끝나지 않아도 이동이 영영 잠기지 않게 */
    clearTimeout(tr.watch);
    tr.watch = setTimeout(() => { tr.busy = false; }, 2800);
    if (!o || reduce) {
      if (onSwap) onSwap();
      if (onDone) onDone();
      tr.busy = false;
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
    buildTransitionPapers();
    Sound.sfx.paper();
    tr.timers.push(setTimeout(() => Sound.sfx.footsteps(3, 0.32, 0.12), 120));
    /* 방을 넘는 동안 BGM을 살짝 내려 문·발소리가 묻히지 않게 한다 */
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
      if ($("volOut")) $("volOut").textContent = Math.round(state.vol * 100) + "%";
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    /* 암호는 정적 HTML에 두지 않고 data.js 값으로 채운다 */
    const codeBtn = $("showCodeBtn");
    if (codeBtn) codeBtn.textContent = state.unlocked ? GAME.meta.password : "암호";
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 속봉인'
      : '<span class="lock-mini">▸</span> 2단계 입장 · 암호';
  }

  function refreshContinue() {
    const btn = $("continueBtn");
    const note = $("continueNote");
    const titleEl = $("screen-title");
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      const p = prog(n);
      const hasProgress = Object.keys(p.solved).length > 0 || p.room > 0 || Object.keys(p.found).length > 0;
      if (hasProgress && !stageComplete(n)) { target = { stage: n, p }; break; }
    }
    if (!target) {
      btn.hidden = true; note.hidden = true;
      /* 이어하기가 서지 않는 평소 타이틀 — 3버튼 높이 보정을 해제한다 */
      if (titleEl) titleEl.classList.remove("has-continue");
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터·화면 밖으로 밀리지 않게 한다 */
    if (titleEl) titleEl.classList.add("has-continue");
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    note.textContent = `${displayName()} · 봉인 ${solvedCount(target.stage)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function resetStageProgress(n) {
    state.progress[n] = blankProgress();
  }
  function startStage(n, opts = {}) {
    tr.busy = false;                        /* 새 단계는 이전 전환 잠금을 물려받지 않는다 */
    state.stage = n;
    nudgeRoomId = null;
    if (!opts.resume) {
      resetStageProgress(n);   /* 해당 단계의 힌트·오답·시간만 초기화 — 다른 단계 기록과 섞지 않는다 */
      /* 함정 회고는 이번 여정 기준 — 1단계 새로 시작, 또는 1단계 엔딩을 거치지 않은
         2단계 새로 시작(타이틀·암호 입장)에서는 비운다. 엔딩에서 이어 올 때만 1단계 함정을 둔다.
         대사 기록도 같은 기준 — 새 여정에서 지난 판의 대화가 남지 않게 비운다. */
      if (n === 1) { state.traps = []; state.journeyFromStage1 = false; clearDialogueLog(); }
      else if (opts.fromStage1) { state.journeyFromStage1 = true; }
      else { state.traps = []; state.journeyFromStage1 = false; clearDialogueLog(); }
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
    if (opts.transition && tr.busy) return;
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
     방 배경 위 좌표(%)를 기본으로 두되, 대사창·HUD·봉인 버튼·방 화살표가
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
      [$("puzzleFab")].forEach((el) => {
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
       버튼은 장애물만 피해 밀리는데, 라벨 자리가 남지 않는 곳으로 밀리면 라벨이 UI나 옆 버튼을 덮는다. */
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
    if (dialogueOpen() || anyModalOpen()) return;   /* 대사·모달 중 입력 잠금 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();
    const fresh = !progressFound(h.id);
    const key = clueIds(room).includes(h.id);
    prog().found[h.id] = true;
    save();
    if (btn) btn.classList.add("done");
    if (fresh && h.found) {
      toast((key ? "핵심 단서 발견 · " : "단서 발견 · ") + h.found, key ? "clue" : "");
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

    /* 조각 총수 = 실제 획득 가능 수와 일치시킨다.
       1단계: 방 6개 해결(6) + 마지막 방 완성 시 일곱째(1) + 일반 엔딩에서 여덟째(1) = 여덟 번째 톱니 조각 8/8 도달 가능.
       2단계: 방 수만큼. */
    const fragTotal = state.stage === 1 ? stageData().rooms.length + 2 : stageData().rooms.length;
    const fragNow = Math.min(fragTotal,
      n + (state.stage === 1 && stageComplete(1) ? 1 : 0) + (prog().endingSeen ? 1 : 0));
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${fragNow}/${fragTotal}`;
    const fragName = state.stage === 1 ? "톱니 조각" : "속봉인 조각";
    /* 조각은 방을 풀면 자동으로 모인다 — 손에 들고 따로 쓰는 물건이 아님을 안내와 일치시킨다 */
    $("fragChip").setAttribute("aria-label", `${fragName} ${fragNow}/${fragTotal} · 방을 풀면 자동으로 모입니다`);
    $("fragChip").title = `${fragName}은 방을 풀면 자동으로 모입니다. 따로 사용할 필요는 없습니다.`;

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
    if (dialogueOpen()) return;   /* 대사 중에는 방 이동 잠금 — 대사와 이어질 동작이 잘리지 않게 */                    /* 전환 연출이 끝나기 전의 연타·방향키 무시 */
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
    wrap.classList.add("on");
    wrap.dataset.who = who;
  }
  function nameFor(line) {
    if (line.who === "you" || line.who === (GAME.meta.hero || "dogyeong")) return displayName();
    if (line.who === "narr") return "나레이션";
    const ch = GAME.characters[line.who];
    return ch ? ch.name : "나레이션";
  }
  function roleFor(line) {
    if (line.who === "you" || line.who === (GAME.meta.hero || "dogyeong")) return line.tag || "1학년 견습생 · 손(각인)";
    const ch = GAME.characters[line.who];
    return line.tag || (ch ? ch.role : "");
  }
  /* 대사 건너뛰기·기록 버튼과 로그 창을 JS로 주입한다 (index.html 수정 없이) */
  function buildDialogueControls() {
    const box = $("dialogue");
    if (!box || $("dlgSkipBtn")) return;
    const txt = $("dlgText");
    if (txt) txt.setAttribute("aria-hidden", "true");   /* 타이핑 중간 글자를 스크린리더가 반복 읽지 않게 */
    const live = document.createElement("span");
    live.id = "dlgLive";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("role", "status");
    live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;";
    box.appendChild(live);
    /* 대사 도구(기록·건너뛰기) — 44px 터치 하한과 모양은 style.css의 .dlg-tool-btn이 맡는다 */
    const ctl = document.createElement("div");
    ctl.className = "dlg-inline-tools";
    const mk = (id, label, aria) => {
      const b = document.createElement("button");
      b.type = "button"; b.id = id; b.className = "dlg-tool-btn"; b.innerHTML = label;
      b.setAttribute("aria-label", aria);
      b.addEventListener("click", (e) => { e.stopPropagation(); });
      ctl.appendChild(b);
      return b;
    };
    mk("dlgLogBtn", "기록", "대화 기록 다시 보기").addEventListener("click", openDialogueLog);
    mk("dlgSkipBtn", '건너뛰기 <span aria-hidden="true">▶▶</span>', "대사 건너뛰기 (Esc)").addEventListener("click", skipDialogue);
    box.appendChild(ctl);
    box.classList.add("has-tools");   /* 이름 줄이 도구 자리를 비워 둔다 (.dlg-name padding-right) */
    dialogueState.hasTools = true;
    const fab = $("guideFab");
    if (fab) { fab.setAttribute("aria-label", "대화 기록 다시 보기"); fab.title = "대화 기록"; }
  }
  function clearDialogueLog() {
    dialogueLog.length = 0;
    const fab = $("guideFab");
    if (fab) fab.classList.remove("on");
  }
  function skipDialogue() {
    if (!dialogueOpen()) return;
    /* 건너뛴 대사는 보여 주지 않았으므로 기록에 넣지 않는다 — 로그는 실제로 화면에 뜬 줄만 쌓는다.
       클릭으로 끝까지 넘긴 것과 같게 이어질 동작(해설·엔딩 전환)은 그대로 실행한다. */
    dialogueState.queue = [];
    clearInterval(dialogueState.timer);
    dialogueState.typing = false;
    finishDialogue();
  }
  function pushDialogueLog(line) {
    if (!line || !line.text) return;
    const entry = { name: nameFor(line), text: fillName(line.text) };
    const last = dialogueLog[dialogueLog.length - 1];
    if (last && last.name === entry.name && last.text === entry.text) return;
    dialogueLog.push(entry);
    if (dialogueLog.length > 200) dialogueLog.splice(0, dialogueLog.length - 200);
    if (dialogueLog.length) $("guideFab") && $("guideFab").classList.add("on");
  }
  function openDialogueLog() {
    let m = $("dlgLogModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "dlgLogModal";
      m.className = "modal";
      m.setAttribute("role", "dialog");
      m.setAttribute("aria-modal", "true");
      m.setAttribute("aria-label", "대화 기록");
      m.innerHTML = '<div class="modal-card"><div class="modal-head">'
        + '<button type="button" class="close-x" data-close aria-label="닫기">×</button>'
        + '<div><h3>대화 기록</h3><div class="sub">DIALOGUE LOG</div></div></div>'
        + '<div id="dlgLogBody"></div></div>';
      document.body.appendChild(m);
      m.addEventListener("click", (e) => {
        if (e.target === m || e.target.closest("[data-close]")) closeModal(m);
      });
    }
    const body = m.querySelector("#dlgLogBody");
    body.innerHTML = dialogueLog.length
      ? dialogueLog.map((l) => `<div><b>${esc(l.name)}</b><br>${esc(l.text)}</div>`).join("")
      : "<div>아직 기록된 대사가 없습니다.</div>";
    openModal("dlgLogModal");
    /* 본문만 스크롤한다 — 카드 전체를 내리면 제목과 닫기(×)가 위로 밀려 사라졌다(6회차 수정) */
    body.scrollTop = body.scrollHeight;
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
    if (st) st.classList.remove("on");
    if (dialogueLog.length) $("guideFab").classList.add("on");
  }
  function cancelDialogue() {
    clearInterval(dialogueState.timer);
    dialogueState.queue = [];
    dialogueState.onDone = null;
    dialogueState.typing = false;
    dialogueState.last = [];
    hideDialogue();   /* 로그는 남긴다 — 방을 옮겨도 기록 다시 보기는 유지 */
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
    box.className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "") + (dialogueState.hasTools ? " has-tools" : "");
    portraitFor(line.who);
    pushDialogueLog(line);
    typeLine(fillName(line.text || ""), nameFor(line));
  }
  function typeLine(text, speaker) {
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
        const live = $("dlgLive");
        if (live) live.textContent = (speaker ? speaker + ": " : "") + text;   /* 완성된 대사만 aria-live로 알린다 */
      }
    }, 18);
  }
  function advanceDialogue() {
    if (dialogueState.typing) {
      clearInterval(dialogueState.timer);
      dialogueState.typing = false;
      $("dlgText").textContent = dialogueState.currentText || "";
      const live = $("dlgLive");
      if (live) live.textContent = dialogueState.currentText || "";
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
    const name = ch ? ch.name : "봉인의 목소리";
    const img = ch ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(fillName(text))}</div></div></div>`;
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
    /* 낮은 가로 화면에서는 검산 줄이 시트 아래에 붙어 있다 — 피드백이 그 줄에 가리지 않게 그 위로 올린다 */
    if (fb && container.id === "puzzleBody") {
      const bar = container.querySelector(":scope > .puzzle-actions");
      if (bar && (bar.compareDocumentPosition(fb) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        container.insertBefore(fb, bar);
      }
    }
    if (fb) fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /* 시트가 길어 입력 칸이 화면 밖으로 밀렸을 때, 그 칸이 보이는 자리로 카드를 스크롤한다.
     붙박이 검산 줄(sticky)이 있으면 그 높이만큼을 빼고, 보이는 만큼만 움직인다.
     coveredOnly(퍼즐을 연 직후)에는 접힌 아래 칸까지 끌어올리지 않는다 — 그러면 제목·지문과
     막대그래프를 지나쳐 중간부터 열린다(390×844 1단계 3번 방). 붙박이 줄에 실제로 가려진 칸만 보정한다. */
  function revealPuzzleInputs(root, coveredOnly) {
    if (!root || !root.querySelectorAll) return;
    const inps = Array.prototype.slice.call(root.querySelectorAll("input[data-key]"));
    if (!inps.length) return;
    const card = inps[0].closest(".modal-card");
    if (!card) { inps[0].scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    const cr = card.getBoundingClientRect();
    const bar = card.querySelector(".puzzle-actions");
    const barH = bar && getComputedStyle(bar).position === "sticky" ? bar.getBoundingClientRect().height : 0;
    const safeTop = cr.top + 10, safeBottom = cr.bottom - 10 - barH;
    const rOf = (i) => i.getBoundingClientRect();
    if (coveredOnly) {
      /* 지금 보이는 영역 안에서 위·아래 경계에 걸린 칸만 보정 */
      const inp = inps.find((i) => { const r = rOf(i); return r.top < safeBottom && (r.bottom > safeBottom || r.top < safeTop); });
      if (!inp) return;
      const ir = rOf(inp);
      const delta = ir.top < safeTop ? (ir.top - safeTop - 8) : (ir.bottom - safeBottom + 14);
      if (Math.abs(delta) > 1) card.scrollTo({ top: card.scrollTop + delta, behavior: "smooth" });
      return;
    }
    /* 새로 생긴 입력 칸: 화면 아래로 접혔거나 경계에 걸렸으면 그 칸이 보이는 자리로 */
    const inp = inps.find((i) => { const r = rOf(i); return r.top < safeTop || r.bottom > safeBottom; });
    if (!inp) return;
    const ir = rOf(inp);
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
    const p = prog();
    p.wrong[room.id] = (p.wrong[room.id] || 0) + 1;
    /* 같은 방에서 세 번 연속 틀리면 잠깐 잠근다 — 아무 수나 넣어 넘기는 것을 막되, 오래 잠그지는 않는다 */
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = (p.wrongStreak[room.id] || 0) + 1;
    const hot = p.wrongStreak[room.id] >= 3;
    if (hot) p.wrongStreak[room.id] = 0;
    save();
    if (hot) {
      clearTimeout(pendingLockTimer);
      pendingLockTimer = setTimeout(() => {
        pendingLockTimer = null;
        if (!$("puzzleModal").classList.contains("open")) return; /* 그사이 퍼즐을 닫았으면 잠그지 않는다 */
        lockBriefly($("puzzleBody"));
      }, 1500);
    }
  }
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    /* 정답·고친 답을 낸 뒤에는 예약된 연속 오답 잠금을 취소한다 — 풀이를 마친 순간 잠금 덮개가 뜨지 않게 */
    clearTimeout(pendingLockTimer);
    pendingLockTimer = null;
    stopLock();
  }
  /* 연속 오답 잠금 — 4초 뒤에 스스로 풀린다.
     카드 안에 넣으면 transform 때문에 화면 기준 위치가 어긋나므로 body에 붙인다. */
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (!$("puzzleModal").classList.contains("open")) return; /* 퍼즐 밖(방 화면)에서는 잠그지 않는다 */
    if (document.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = '<div class="pz-lock-box"><b>잠깐 멈춘다</b>'
      + '<span>같은 자리에서 세 번 틀렸다. <em>4</em>초 뒤에 다시 열린다.</span></div>';
    document.body.appendChild(wrap);
    bodyEl.classList.add("locked");
    const em = wrap.querySelector("em");
    let left = 4;
    if (lockTimer) clearInterval(lockTimer);
    lockTimer = setInterval(() => {
      left -= 1;
      if (em) em.textContent = String(Math.max(0, left));
      if (left <= 0) stopLock();
    }, 1000);
  }
  /* 연속 오답 잠금 타이머·덮개·잠김 표시를 함께 거둔다 — 닫힘·재진입 때 옛 타이머가 새 잠금을 풀지 않게 */
  function stopLock() {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = 0; }
    const old = document.querySelector(".pz-lock");
    if (old) old.remove();
    const pb = $("puzzleBody");
    if (pb) pb.classList.remove("locked");
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (dialogueOpen()) { toast("대화를 먼저 끝내 주세요 · 건너뛰기는 대사창 오른쪽 위", "warn"); return; }
    if (anyModalOpen()) return;   /* 모달 겹침 방지 */
    stopLock();                   /* 앞선 퍼즐의 잠금 타이머가 새 퍼즐을 풀지 않게 */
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
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "SEAL DEVICE";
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
      multi: renderMulti,
    }[pz.type];
    if (!render) { body.innerHTML += "<p>이 봉인을 이 화면에서는 열 수 없습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</p>"; return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
    /* 첫 화면 초점 이동으로 입력 칸이 붙박이 검산 줄 뒤에 깔리면 그만큼만 올린다 */
    setTimeout(() => revealPuzzleInputs(body, true), 260);
  }

  function completePuzzle(room) {
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    if (prog().pzStep) delete prog().pzStep[room.id];   /* 다음 판은 1단계부터 */
    resetStreak(room);
    prog().solved[room.id] = true;
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    save();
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
    shuffledOptions(pz.options).forEach((opt) => {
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
      input.maxLength = (f.width || 6) + 3; /* 분수(1/2)·전각 숫자까지 들어가게 여유 */
      input.placeholder = safePlaceholder(f.ph, f.answer);
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        /* 입력 형식 안내('분수는 1/2처럼')와 parseNum(10.0·1/2 읽기)에 맞춰 어느 칸에서나 소수점·슬래시를 남긴다.
           (예전에는 decimal:true가 없는 칸에서 소수점이 곧바로 지워져 '10.0'이 '100'이 됐다) */
        input.value = cleanNumText(input.value, decimalAllowed);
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
    /* 입력 형식 안내 — 무엇을 어떻게 적는지 칸 옆에서 바로 보이게 */
    const guide = document.createElement("div");
    guide.className = "input-guide";
    guide.textContent = "숫자만 적으세요 · 단위(초·개·일·%)는 빼고 · 분수는 1/2처럼 적어도 됩니다";
    container.appendChild(guide);
    return grid;
  }
  /* 입력칸 정리 — 전각 숫자·유니코드 빼기표를 일반 숫자로 바꾸고, 숫자·소수점·앞자리 - · 슬래시(분수)만 남긴다 */
  function cleanNumText(raw, decimalAllowed) {
    let v = String(raw == null ? "" : raw)
      .replace(/[−–—]/g, "-")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．。]/g, ".")
      .replace(/／/g, "/");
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
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[．。]/g, ".")
      .replace(/／/g, "/");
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
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  function numEq(a, b) {
    if (a === "" || a == null) return false;
    const x = parseNum(a), y = parseNum(b);
    if (!isFinite(x) || !isFinite(y)) return false;
    return Math.abs(x - y) < 1e-9;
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
  /* 오답 뒤 첫 칸으로만 초점을 돌린다 — 어느 칸이 틀렸는지 초점 이동으로 알려 주지 않는다 */
  function focusWrongField(container, fields, values) {
    if (noAutoInputFocus()) return; /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않는다 */
    const inps = fieldInputs(container);
    if (!inps.length) return;
    try { inps[0].focus({ preventScroll: true }); } catch (e) { try { inps[0].focus(); } catch (e2) {} }
  }
  function focusEmptyField(container) {
    if (noAutoInputFocus()) return;
    const inps = fieldInputs(container);
    if (!inps.length) return;
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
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
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("검산하기");
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "soyul", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong(); focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(document, pz.fields, vals);
        return;
      }
      const allRight = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "soyul", text: "…잠깐. 다시 세 보자." };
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
    shuffledOptions(pz.choice.options).forEach((opt) => {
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
    const btn = submitButton("검산하기");
    actions.appendChild(btn);
    body.appendChild(actions);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "minjun", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
        Sound.sfx.wrong(); focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(document, pz.fields, vals); return;
      }
      const fieldsOk = pz.fields.every((f) => numEq(vals[f.key], f.answer));
      if (!fieldsOk) {
        markWrong(room);
        const w = pz.wrong || { who: "dogyeong", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); focusWrongField(document, pz.fields, vals); return;
      }
      resetStreak(room);   /* 숫자를 맞힌 순간 '연속' 오답은 끊긴다 */
      if (!picked) {
        setFeedback(body, "dogyeong", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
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
        inp.maxLength = (d.width || 4) + 3;
        inp.placeholder = safePlaceholder(d.ph, d.answer);
        inp.setAttribute("aria-label", `${d.name}의 답`);
        inp.dataset.key = d.key;
        inp.addEventListener("input", () => {
          inp.value = cleanNumText(inp.value, true);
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
    /* 입력 형식 안내 — 문마다 답을 어떻게 적는지 바로 보이게 */
    const dguide = document.createElement("div");
    dguide.className = "input-guide";
    dguide.textContent = "숫자만 적으세요 · 단위는 빼고 · 분수는 1/2처럼 적어도 됩니다";
    body.appendChild(dguide);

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
      shuffledOptions(pz.followUp.options).forEach((opt) => {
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
      focusNewControl(followWrap);
    }

    btn.addEventListener("click", () => {
      const vals = {};
      inputs.forEach(({ d, inp }) => (vals[d.key] = inp.value.trim()));
      if (inputs.some(({ d }) => vals[d.key] === "")) {
        setFeedback(body, "soyul", "세 문 모두 답을 넣어야 해. 하나씩.");
        Sound.sfx.wrong(); focusEmptyField(document); return;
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
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); focusWrongField(document, pz.doors.filter((d) => !d.locked), vals); return;
      }
      resetStreak(room);   /* 정답을 내면 '연속' 오답은 끊긴다 — 다음 질문의 첫 오답이 잠금으로 이어지지 않게 */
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
    let html = `<div class="table-wrap"><table class="data-table"><thead><tr><th>계급</th><th>도수(${unit})</th><th>상대도수</th></tr></thead><tbody>`;
    rows.forEach((r, i) => {
      if (r.blank) {
        html += `<tr class="row blank" data-i="${i}"><td>${esc(r.label)}</td><td><button type="button" class="cell-btn blank-cell" data-i="${i}">—</button></td><td><button type="button" class="cell-btn blank-cell" data-i="${i}">—</button></td></tr>`;
      } else {
        html += `<tr class="row" data-i="${i}"><td>${esc(r.label)}</td>
          <td><button type="button" class="cell-btn" data-i="${i}" data-col="freq">${r.freq}</button></td>
          <td><button type="button" class="cell-btn" data-i="${i}" data-col="rel">${esc(r.rel)}</button></td></tr>`;
      }
    });
    html += `</tbody><tfoot><tr><th>합계</th><th>${fmtInt(total)}</th><th>1.000</th></tr></tfoot></table></div>`;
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
    audit.setAttribute("aria-live", "polite");
    audit.textContent = "칸을 눌러 계산해 보세요. 도수 ÷ 전체 = 상대도수. 표의 값과 직접 비교하세요.";
    wrap.appendChild(audit);

    /* 합계 검산 문장 — 표를 고친 뒤에도 같은 문장을 다시 쓴다 */
    function sumLine() {
      const sumF = rows.reduce((s, r) => s + (r.blank ? 0 : r.freq), 0);
      const sumR = rows.reduce((s, r) => s + (r.blank ? 0 : Number(r.rel)), 0);
      /* 제출 전에는 맞고 틀림(✓/✗)을 표시하지 않는다 — 합계 숫자만 보여 주고 판단은 학생이 한다 */
      return `합계 · 도수 ${fmtInt(sumF)} (전체 ${fmtInt(pz.total)}) · 상대도수의 합 ${sumR.toFixed(3)}`;
    }

    const sumBtn = document.createElement("button");
    sumBtn.type = "button";
    sumBtn.className = "btn-ghost small sum-btn";
    sumBtn.textContent = "합계 보기";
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
        setFeedback(body, "soyul", "1번부터 6번까지야. 계급 순서대로야.");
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
        audit.innerHTML = `<b>${esc(r.label)}</b> · 관측 없음. 도수도 상대도수도 적혀 있지 않다.`;
        tr.classList.add("audited");
        return;
      }
      if (r.odd) {
        audit.innerHTML = `<b>${esc(r.label)}</b> · 이 카드에 적힌 두께는 <b>${esc(r.stamp)}</b>. 상자 라벨과 비교해 보세요.`;
        tr.classList.add("audited");
        return;
      }
      /* 계산값과 표의 값을 나란히만 보여 준다. 일치 여부는 표시하지 않고,
         '잘못된 칸'이라는 판단은 아래 지목 버튼으로 제출할 때만 판정한다. */
      const calc = r.freq / pz.total;
      audit.innerHTML = `<b>${esc(r.label)}</b> · ${r.freq} ÷ ${pz.total} = ${calc.toFixed(3)} · 표의 상대도수는 ${esc(r.rel)}`;
      tr.classList.add("audited");
      if (pz.type === "table" && !prog().repairs[room.id]) {
        const claim = document.createElement("button");
        claim.type = "button";
        claim.className = "btn-ghost small";
        claim.style.marginLeft = "8px";
        claim.textContent = "이 칸이 잘못됐다고 지목";
        claim.addEventListener("click", () => {
          if (r.tamper) {
            tr.classList.add("bad");
            audit.innerHTML = `<b>${esc(r.label)}</b> · 계산값 ${calc.toFixed(3)}과 표의 ${esc(r.rel)}이 맞지 않는다.`;
            openRepair();
          } else {
            /* 탐색성 지목은 오답으로 집계하지 않는다 */
            setFeedback(body, "soyul", "그 칸은 계산값과 표의 값을 다시 비교해 봐. 소수 셋째 자리까지.");
            Sound.sfx.click();
          }
        });
        audit.appendChild(claim);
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
      input.setAttribute("aria-label", "잘못된 칸의 실제 도수");
      if (input) { input.addEventListener("input", () => { input.value = cleanNumText(input.value, false); }); }
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submitRepair(); } });
      field.appendChild(input);
      repairWrap.querySelector(".repair").appendChild(field);
      const rb = document.createElement("button");
      rb.type = "button"; rb.className = "btn-primary small"; rb.textContent = "표 고치기";
      repairWrap.querySelector(".repair").appendChild(rb);
      rb.addEventListener("click", submitRepair);
      if (!noAutoInputFocus()) { try { input.focus({ preventScroll: true }); } catch (e) { try { input.focus(); } catch (e2) {} } }

      function repairOkText() {
        const bad = rows.find((r) => r.tamper);
        const label = bad ? bad.label : "표";
        return `표가 고쳐졌다. ${label} = ${pz.repairAnswer}${pz.unitLabel || "일"}. 합계 ${fmtInt(pz.total)}${pz.unitLabel || "일"}, 상대도수의 합 1.000.`;
      }
      function submitRepair() {
        const v = input.value.trim();
        if (v === "") return;
        if (numEq(v, pz.repairAnswer)) {
          resetStreak(room);
          prog().repairs[room.id] = true;
          save();
          const stale = body.querySelector(".fb");
          if (stale) stale.remove();
          Sound.sfx.unlock();
          const okText = repairOkText();            /* 문장을 먼저 만든 뒤 표를 고친다 */
          const bad0 = rows.find((r) => r.tamper);
          if (bad0) { bad0.freq = bad0.trueFreq; bad0.rel = bad0.trueRel; bad0.tamper = false; }
          repairWrap.innerHTML = `<div class="repair-ok">${esc(okText)}</div>`;
          /* 표만 새로 그린다 — 검산 버튼·칸 번호 입력은 그대로 두고 다시 연결한다 */
          const tw = wrap.querySelector(".table-wrap");
          if (tw) tw.outerHTML = tableHTML(rows, pz.total, pz.unitLabel || "일");
          bindCells();
          audit.innerHTML = sumLine();
          showAfter();
          focusNewControl(afterWrap);
        } else {
          markWrong(room);
          let fb = pz.repairTraps && pz.repairTraps[String(v)];
          if (!fb) {
            for (const k of Object.keys(pz.repairTraps || {})) if (numEq(v, k)) fb = pz.repairTraps[k];
          }
          if (!fb) fb = pz.repairFallback || { who: "soyul", text: "상대도수에 전체를 곱해 봐. 그리고 합계도 전체와 같아야 해." };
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
      shuffledOptions(pz.after.options).forEach((opt) => {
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
      audit.innerHTML = sumLine() + " — 전체와 비교해 보세요.";
    });

    if (repaired && pz.after) {
      audit.innerHTML = sumLine() + " — 표는 이미 고쳐져 있다.";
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
    audit.setAttribute("aria-live", "polite");
    audit.textContent = "칸을 눌러 계산해 보세요. 그리고 상자를 열어 관측 카드를 하나씩 확인하세요.";
    wrap.appendChild(audit);

    const boxBtn = document.createElement("button");
    boxBtn.type = "button";
    boxBtn.className = "btn-ghost small sum-btn";
    boxBtn.textContent = "50~60mm 상자 열기 · 관측 카드 10장";
    wrap.appendChild(boxBtn);

    wrap.querySelectorAll(".cell-btn").forEach((cell) => {
      cell.addEventListener("click", () => {
        const r = pz.rows[Number(cell.dataset.i)];
        if (!r) return;
        Sound.sfx.pen();
        /* 어느 칸이 수상한지, 계산이 맞는지는 표시하지 않는다 — 값만 나란히 보여 준다 */
        audit.innerHTML = `<b>${esc(r.label)}</b> · 도수 ${r.freq} · ${r.freq} ÷ ${pz.total} = ${(r.freq / pz.total).toFixed(3)} · 표의 상대도수는 ${esc(r.rel)}`;
        const tr2 = cell.closest("tr"); if (tr2) tr2.classList.add("audited");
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
      const btn = submitButton("장부 고치기");
      actions.appendChild(btn);
      fieldWrap.appendChild(actions);
      focusNewControl(fieldWrap);
      btn.addEventListener("click", () => {
        const vals = readFields(fieldWrap);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          setFeedback(body, "minjun", "세 칸을 다 채워. 40~50mm, 50~60mm, 그리고 그 비율.");
          Sound.sfx.wrong(); return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) {
          markWrong(room); recordTrap(room, trap.who, trap.text);
          Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
          focusWrongField(document, pz.fields, vals); return;
        }
        const allOk = pz.fields.every((f) => numEq(vals[f.key], f.answer));
        if (!allOk) {
          markWrong(room);
          const w = pz.wrong || { who: "minjun", text: "다시 세." };
          recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); focusWrongField(document, pz.fields, vals); return;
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
          /* 적힌 두께만 보여 준다 — 이 카드가 단서인지는 '지목'으로 제출할 때만 판정한다 */
          audit.innerHTML = `#${t.no} · 카드에 적힌 두께 <b>${esc(t.stamp)}</b> · 상자 라벨과 비교해 보세요. `;
          if (!found.odd) {
            const claim = document.createElement("button");
            claim.type = "button";
            claim.className = "btn-ghost small";
            claim.textContent = "이 카드를 단서로 지목";
            claim.addEventListener("click", () => {
              if (t.odd) {
                chip.classList.add("odd");
                found.odd = true;
                prog().tapeFound = true;
                prog().tapeFoundNo = t.no;
                save();
                Sound.sfx.pickup();
                setFeedback(body, "minjun", "찾았어. " + t.no + "번. " + t.stamp + ". …상자 라벨은 상자의 것이지, 카드에 적힌 두께가 그 관측의 것이야.");
                showFields();
              } else {
                /* 탐색성 지목은 오답으로 집계하지 않는다 */
                setFeedback(body, "minjun", "그 카드에 적힌 두께와 상자 라벨을 다시 비교해 봐.");
                Sound.sfx.click();
              }
            });
            audit.appendChild(claim);
          }
        });
        grid.appendChild(chip);
      });
      tapeWrap.appendChild(grid);
      const fallback = document.createElement("div");
      fallback.className = "tape-fallback";
      fallback.innerHTML = `<label class="inline-num">카드 번호 <input type="text" inputmode="numeric" maxlength="2" aria-label="카드 번호"></label>`;
      const fb = document.createElement("button");
      fb.type = "button"; fb.className = "btn-ghost small"; fb.textContent = "찾기";
      fallback.appendChild(fb);
      tapeWrap.appendChild(fallback);
      const inp = fallback.querySelector("input");
      const findByNumber = () => {
        const n = Number(inp.value.trim());
        if (!n) return;
        const t = pz.tapes.find((x) => x.no === n);
        if (!t) { setFeedback(body, "minjun", "1번부터 10번까지야."); return; }
        const chip = grid.querySelectorAll(".tape-chip")[n - 1];
        if (chip) chip.click();
      };
      fb.addEventListener("click", findByNumber);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); findByNumber(); } });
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
      /* 배율과 상태 문구를 한 묶음으로 둔다 — 좁은 화면에서 ‘×6.0’과 ‘(과장)’이 줄 사이로 갈라지지 않게 */
      /* 조작 중에는 정답 여부(원래 차이/과장 등)를 표시하지 않는다 — 배율 숫자만 중립 표시 */
      readout.innerHTML = `세로축 ${origin}부터 · 300일 막대와 250일 막대의 높이 차이 <span class="ax-factor"><b>×${factor.toFixed(1)}</b></span>`;
      chart.classList.remove("clear");
      if (range && Number(range.value) !== origin) range.value = origin;
      if (numInput && numInput.value !== String(origin)) numInput.value = String(origin);
    }

    function setOrigin(v) {
      const max = pz.max || 240;
      origin = Math.max(0, Math.min(max, Math.round(v)));
      paint();   /* 조작만으로는 판정하지 않는다 — 확정 버튼을 눌러 제출할 때만 판정 */
    }
    const confirmWrap = document.createElement("div");
    confirmWrap.className = "puzzle-actions";
    const confirmBtn = submitButton("이 축으로 확정");
    confirmWrap.appendChild(confirmBtn);
    body.insertBefore(confirmWrap, afterWrap);
    confirmBtn.addEventListener("click", () => {
      if (origin === pz.target) {
        const stale = document.querySelector("#puzzleBody .fb");
        if (stale) stale.remove();
        chart.classList.add("clear");
        Sound.sfx.chime(); Sound.sfx.mirror();
        confirmBtn.disabled = true;
        showAfter();
      } else if (pz.nearTrap && origin > 0 && origin <= pz.nearTrap) {
        nearShown = true;
        const w = pz.wrong || { who: "dogyeong", text: "0과 0에 가까운 수는 달라. 축의 시작은 0이어야 해." };
        setFeedback(body, w.who, w.text);   /* 탐색성 조작 제출은 오답 집계 제외 */
        Sound.sfx.wrong();
      } else {
        setFeedback(body, "dogyeong", "막대 높이 차이가 실제 차이와 같은지, 배율을 보고 다시 맞춰 봐.");
        Sound.sfx.wrong();   /* 탐색성 조작 제출은 오답 집계 제외 */
      }
    });

    range.addEventListener("input", () => setOrigin(Number(range.value)));
    controls.querySelectorAll(".ax-btn").forEach((b) => b.addEventListener("click", () => {
      Sound.sfx.click();
      setOrigin(origin + Number(b.dataset.d));
    }));
    numInput.addEventListener("input", () => { numInput.value = numInput.value.replace(/[^0-9]/g, ""); });
    numInput.addEventListener("change", () => { if (numInput.value !== "") setOrigin(Number(numInput.value)); });
    numInput.addEventListener("keydown", (e) => {
      /* 직접 적은 시작값을 확정하면 다른 입력칸처럼 Enter 한 번으로 '이 축으로 확정'까지 잇는다 */
      if (e.key === "Enter") {
        e.preventDefault();
        if (numInput.value !== "") setOrigin(Number(numInput.value));
        if (confirmBtn && !confirmBtn.disabled) confirmBtn.click();
      }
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
        focusNewControl(afterWrap);
        return;
      }
      const list = document.createElement("div");
      list.className = "opt-list compact";
      afterWrap.appendChild(list);
      shuffledOptions(pz.after.options).forEach((opt) => {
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
      focusNewControl(afterWrap);
    }

    paint();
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
    shuffledOptions(pz.line.options).forEach((opt) => {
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
        setFeedback(body, "soyul", "평균부터야. 2, 4, 6, 8을 전부 더해.");
        Sound.sfx.wrong(); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(document, pz.fields, vals); return;
      }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        markWrong(room); const w = pz.wrong;
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); focusWrongField(document, pz.fields, vals); return;
      }
      resetStreak(room);   /* 평균을 맞힌 순간 '연속' 오답은 끊긴다 */
      if (!picked) {
        setFeedback(body, "minjun", "마지막 줄을 아직 고르지 않았어. 이 문은, 적어야 열려.");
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

    shuffledOptions(cfg.lineOptions).forEach((opt) => {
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
          resetStreak(room);   /* 마지막 줄을 맞힌 순간 '연속' 오답은 끊긴다 */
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
        { text: "해든", who: "minjun", feedback: "…아니야. 나는 읽었을 뿐이야. 마지막 칸에 적은 건 다온이야." },
        { text: "다온", ok: true },
        { text: "이름을 남기지 않는다", who: "minjun", feedback: "이름이 없는 기록은 다시 잃어버려. 적은 사람을 남겨야 해." },
      ];
      shuffledOptions(writers).forEach((w) => {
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
      focusNewControl(writerWrap);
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

    prog().pzStep = prog().pzStep || {};
    let idx = Math.min(prog().pzStep[room.id] || 0, pz.steps.length - 1);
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
      bar.querySelectorAll(".step-dot").forEach((d, i) => { d.classList.toggle("now", i === idx); d.classList.toggle("ok", i < idx); });
      stepWrap.innerHTML = "";
      const lead = document.createElement("p");
      lead.className = "puzzle-lead small";
      lead.textContent = step.lead;
      stepWrap.appendChild(lead);

      if (step.table) {
        let html = `<div class="table-wrap"><table class="data-table compare"><thead><tr><th></th><th>해당 관측</th><th>전체</th><th>상대도수</th></tr></thead><tbody>`;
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
        /* 정답 뒤 380ms 사이에 두 번 누르면 같은 단계를 두 번 통과해 다음 검산을 건너뛴다 — 한 번만 받는다 */
        let advancing = false;
        btn.addEventListener("click", () => {
          if (advancing) return;
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            setFeedback(body, "soyul", "빈칸을 채워요."); Sound.sfx.wrong(); focusEmptyField(document); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) {
            markWrong(room); recordTrap(room, trap.who, trap.text);
            Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
            focusWrongField(document, step.fields, vals); return;
          }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            markWrong(room);
            const w = step.wrong || pz.wrong;
            recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); focusWrongField(document, step.fields, vals); return;
          }
          advancing = true;
          btn.disabled = true;
          Sound.sfx.pickup(); markStep(idx, true); resetStreak(room); idx++; prog().pzStep[room.id] = idx; save(); setTimeout(renderStep, 380);
        });
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        shuffledOptions(step.options).forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            Sound.sfx.click();
            if (opt.ok) {
              b.classList.add("correct"); b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              Sound.sfx.pickup(); markStep(idx, true); resetStreak(room); idx++; prog().pzStep[room.id] = idx; save(); setTimeout(renderStep, 420);
            } else {
              markWrong(room); recordTrap(room, opt.who, opt.feedback);
              Sound.sfx.wrong(); shakeCard(); setFeedback(body, opt.who, opt.feedback);
            }
          });
          list.appendChild(b);
        });
      }
      /* 키보드로 맞혀 다음 단계로 넘어갈 때 초점이 body로 튀지 않게 첫 조작 칸으로 이어 준다 */
      focusNewControl(stepWrap);
    }
    renderStep();
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.name + " · 해설";
    $("explainBody").innerHTML = fillName(room.puzzle.explanation || "");
    openModal("explainModal");
  }
  function afterExplanationClosed() {
    if (state.stage === 1 && stageComplete(1) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "FINALE · 겉봉인 여섯 쪽", name: "반쯤 녹은 관측실", topic: "여덟 번째 톱니가 천천히 돈다" },
        "여덟 번째 톱니 조각",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "여덟 번째 톱니", topic: "봉인 해제 · 1학년의 마지막 실습", trueStage: true },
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
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서 */
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
    if (dialogueOpen()) { toast("대화를 먼저 끝내 주세요 · 건너뛰기는 대사창 오른쪽 위", "warn"); return; }
    if (anyModalOpen() && !$("hintModal").classList.contains("open")) return;
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 단서";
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
    const lead = $("hintLead");
    if (lead) lead.textContent = "필요할 때 하나씩 열어 보세요. 단서는 1개에 −2점, 오답은 1개에 −6점으로, 단서를 여는 쪽이 등급에 훨씬 덜 영향을 줍니다.";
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
    /* 빠른 두 번 누르기로 단서가 한 번에 두 개 열리지 않게 — 0.2초 안의 겹침은 무시한다
       (일부러 '단서 열기'를 잇달아 누르는 속도는 막지 않도록 짧게 둔다) */
    const now = Date.now();
    if (now - revealHint.lastAt < 200) return;
    revealHint.lastAt = now;
    prog().hints[room.id] = used + 1;
    save();
    Sound.sfx.paper();
    openHints();
  }

  /* ───────────────────────── 엔딩 ───────────────────────── */
  /* 집계 범위 통일 — 일반 엔딩은 1단계만, 진엔딩은 1단계에서 이어 온 여정이면 1+2단계,
     암호·타이틀로 2단계만 시작한 여정이면 2단계만 센다. 힌트·오답·시간 모두 같은 범위. */
  function endingStages(kind) {
    if (kind !== "true") return [1];
    return state.journeyFromStage1 ? [1, 2] : [2];
  }
  function totalCounts(kind) {
    let hints = 0, wrong = 0, elapsed = 0;
    for (const n of endingStages(kind)) {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + b, 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + b, 0);
      elapsed += prog(n).elapsed || 0;
    }
    return { hints, wrong, elapsed };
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
    const src = kind === "true" ? "./assets/video/ending-true.mp4?v=2" : "./assets/video/ending-normal.mp4";
    let done = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    v.src = src;
    v.load();
    v.currentTime = 0;
    /* 사용자가 정한 음량을 그대로 쓴다 — 0이면 소리 없이, 효과음을 끄면 음소거 */
    v.volume = Math.min(1, Math.max(0, state.vol));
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

    const { hints, wrong, elapsed } = totalCounts(kind);
    const bonus = kind === "true" ? 60 : 0;
    /* 등급 완화 — 단서(−2)는 오답(−6)보다 가볍게: 막히면 단서를 여는 쪽이 유리하다 */
    const score = Math.max(0, 420 - hints * 2 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(displayName())}</b> · ${esc(GAME.meta.title)} EP08 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">실습 시간</div><div class="v">${fmtTime(elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>
      <div class="stat"><div class="k">점수</div><div class="v">${score}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = fillName(end.letter.join("\n"));
    $("endOutro").textContent = fillName(end.outro);

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 얼음 두께 관측 일지</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 실습에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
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
      startStage(2, { label: "2단계 · 속봉인", fromStage1: true });
    };

    if (currentRoom()) updateHud(currentRoom());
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
  let pendingRestartStage = 1;
  function openStage2() {
    if (!state.unlocked) { openPassword(); return; }
    if (stage2HasProgress() && !stageComplete(2)) {
      startStage(2, { resume: true, label: "2단계 · 속봉인" });   /* 진행 중 기록은 지우지 않고 이어간다 */
      return;
    }
    if (stageComplete(2)) {
      /* 완성된 2단계 기록을 확인 없이 지우지 않는다 */
      pendingRestartStage = 2;
      $("restartLead").textContent = `2단계 기록이 완성되어 있습니다 · ${displayName()} · 봉인 ${solvedCount(2)}/${stageData(2).rooms.length}. 새로 시작하면 2단계의 봉인·단서·오답 집계가 지워집니다.`;
      $("restartContinueBtn").textContent = "기록 유지하고 닫기";
      openModal("restartModal");
      return;
    }
    startStage(2, { label: "2단계 · 속봉인" });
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
    /* 암호는 data.js의 값에서 만든다 — 화면 문구와 검증이 어긋나지 않게 */
    const code = String(GAME.meta.password || "").toUpperCase().replace(/\s+/g, "").replace(/[–—]/g, "-");
    const ok = !!code && (raw === code || raw.replace(/-/g, "") === code.replace(/-/g, ""));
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
      if (stageComplete(2)) { openStage2(); return; }   /* 완성 기록 삭제 전 확인 */
      startStage(2, { resume: stage2HasProgress(), label: "2단계 · 암호로 입장" });
    }, 620);
  }

  /* ───────────────────────── 이벤트 연결 ───────────────────────── */
  function bind() {
    buildDialogueControls();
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
      state.name = name || DEFAULT_NAME;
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
        pendingRestartStage = 1;
        $("restartContinueBtn").textContent = "이어하기";
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${displayName()} · 봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기' — 버튼의 data-autofocus로 열 때부터 바로 잡는다
           (예전에는 첫 버튼인 '새로 시작'에 초점이 갔다가 50ms 뒤에 옮겨가, 그 사이 Enter가 기록을 지울 수 있었다) */
        openModal("restartModal");
        return;
      }
      beginNewStage1();
    });
    $("restartContinueBtn").addEventListener("click", () => {
      closeModal("restartModal");
      if (pendingRestartStage !== 2) continueGame();   /* 2단계 완성 기록은 그대로 두고 닫기만 한다 */
    });
    $("restartNewBtn").addEventListener("click", () => {
      closeModal("restartModal");
      if (pendingRestartStage === 2) startStage(2, { label: "2단계 · 속봉인" });
      else beginNewStage1();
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

    $("menuBtn").addEventListener("click", () => { if (dialogueOpen() || anyModalOpen()) return; syncTitleControls(); openModal("settingsModal"); });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm; Sound.setBgm(state.bgm); syncTitleControls(); save();
    });
    $("setSfx").addEventListener("click", () => {
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); Sound.sfx.click(); save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100; Sound.setVolume(state.vol); save();
      if ($("volOut")) $("volOut").textContent = Math.round(state.vol * 100) + "%";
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
      /* 3연속 오답 잠금(4초) 동안에는 클릭·키 활성화를 받지 않는다 — 포커스된 보기에 Enter를 눌러
         pointer-events를 우회해 답이 제출·잠금 해제되던 경로를 캡처 단계에서 막는다 */
      pbody.addEventListener("click", (e) => {
        if (pbody.classList.contains("locked")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      pbody.addEventListener("keydown", (e) => {
        if (pbody.classList.contains("locked") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      /* 피드백은 '누른 뒤'에 지운다. pointerdown에서 지우면 그 순간 시트 높이가 줄어
         (가운데·아래 정렬된 카드가 움직여) 손가락을 떼기 전에 보기가 밀리고,
         그 탭이 통째로 먹힌다. */
      pbody.addEventListener("pointerup", clearPuzzleFeedback, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    $("dialogue").addEventListener("click", advanceDialogue);
    $("dialogue").addEventListener("keydown", (e) => {
      if (e.target && e.target.closest && e.target.closest("button")) return;   /* 건너뛰기·기록 버튼의 키보드 완료 경로 */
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
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 적은 값·고른 보기·넘긴 단계가
           통째로 사라지지 않게. 닫기는 X 버튼·Esc로만.
           해설 시트도 읽던 글을 잘못 눌러 닫히지 않게 바깥 클릭으로는 닫지 않는다(확인·Esc로만) */
        if (e.target === m) { if (m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m); return; }
        const c = e.target.closest("[data-close]");
        if (c) closeModal(m);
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
            const act = document.activeElement;
            if (!om.contains(act)) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
            /* 터치에서 시트 카드(tabindex=-1)에 초점이 있을 때 Tab·Shift+Tab이 뒤 화면으로 새지 않게 안쪽 끝으로 */
            if (f.indexOf(act) === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
            if (e.shiftKey && act === first) { e.preventDefault(); last.focus({ preventScroll: true }); return; }
            if (!e.shiftKey && act === last) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
          }
        }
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
          skipDialogue();
        }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사 중에는 구역 화살표를 무시한다 — 말이 끝나기 전에 다음 방으로 넘어가 대사가 잘리지 않게 */
        const dlgOpenNow = !$("dialogue").classList.contains("hidden");
        if (!dlgOpenNow) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다 */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        if (dlgOpen && !["INPUT", "TEXTAREA", "BUTTON", "A", "SELECT"].includes(tag)) {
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
      state.traps = state.traps || [];
      /* 예전 세이브에는 연속 오답 칸이 없다 */
      [1, 2].forEach((n) => { if (!state.progress[n].wrongStreak) state.progress[n].wrongStreak = {}; });
      /* 저장된 시작 시각은 지난 구간의 시각이다 — 다시 열었으니 타이틀에서부터 새로 잰다.
         (그대로 두면 앱을 닫아 둔 시간이 기록 시간에 더해진다) */
      state.stageStartedAt = 0;
    }
    /* 정적 HTML의 암호 패턴 placeholder·기본값이 정답 형식을 노출하지 않게 지운다 */
    if ($("passwordInput")) $("passwordInput").placeholder = "암호 입력";
    if ($("passwordCode")) $("passwordCode").textContent = "—";
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = state.name && !isAnonName(state.name) ? state.name : "";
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

  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    window.__ep8 = { state, GAME, startStage, enterRoom, openPuzzle, showEnding };
  }
})();
