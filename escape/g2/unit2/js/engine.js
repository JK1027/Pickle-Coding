/* ==========================================================================
   engine.js — EP10 「겹쳐 새긴 룬」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(입력/룬 겹침틀/겹침틀 두 가지/겹침 지우개)
   · 단서 게이팅 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = GAME.meta.saveKey || "blankPage.ep02.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, endingSeen: false, tipShownOnce: false };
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
  /* 퍼즐 창을 잠깐 닫아 단서를 다시 볼 때, 찍은 도장·지운 겹·적어 둔 답이 사라지지 않게
     방마다 마지막 상태를 기억한다. (풀이를 마치면 지운다) */
  const puzzleMemo = {};
  function memoOf(room) {
    if (!room) return { fields: {}, eraser: {}, stamp: {}, modes: {} };
    return puzzleMemo[room.id] || (puzzleMemo[room.id] = { fields: {}, eraser: {}, stamp: {}, modes: {} });
  }
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  const tr = { timers: [] };
  let transitioning = false;   /* 방을 넘는 연출 중에는 이동 입력을 받지 않는다 */
  let pwBusy = false;          /* 암호 확인 연타로 2단계가 두 번 시작되지 않게 */
  const failLocks = {};   /* 방별 연속 오답 · 대기 */

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 마지막 조작이 키보드였는지 — 키보드로 기믹을 풀 때만 다음 초점 칸으로 넘긴다.
     (마우스·터치로 누를 때는 초점을 옮기지 않아 모바일 키보드가 저절로 올라오지 않는다.) */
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

  /* ───────────────────────── 정답 판정 ─────────────────────────
     정답은 소스에 평문으로 두지 않는다. 입력을 정규화한 뒤 해시와 비교한다. */
  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
      /* 한글·기호가 섞여도 같은 값이 나오게 바이트 단위로 한 번 더 */
      const c = str.charCodeAt(i);
      if (c > 0xff) {
        h ^= (c >> 8) & 0xff;
        h = Math.imul(h, 0x01000193) >>> 0;
      }
    }
    return "h:" + ("00000000" + h.toString(16)).slice(-8);
  }
  function canon(raw) {
    let s = String(raw == null ? "" : raw).trim().toLowerCase();
    /* 전각 숫자·기호를 반각으로 */
    s = s.replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
    /* 위첨자 숫자 */
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String("0123456789".charAt("⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(d))));
    /* 뺄셈 기호 통일 */
    s = s.replace(/[−–—﹣]/g, "-");
    /* 등호가 있으면 오른쪽 값만 */
    s = s.replace(/.*=/, "");
    /* 공백·쉼표·단위 제거 */
    s = s.replace(/[\s,]/g, "");
    s = s.replace(/(개|번|도|배|가지|명|칸|회|제곱)$/g, "");
    /* 소수점만 있는 표기 정리: "2." → 2, ".5" → 0.5 */
    s = s.replace(/^\.(\d)/, "0.$1").replace(/(\d)\.$/, "$1");
    /* 변수 이름과 지수 기호는 값만 남긴다 (a^5, x5, a5 → 5) */
    s = s.replace(/^[a-z]+[\^]?/g, "");
    s = s.replace(/^[\^]/g, "");
    /* 변수가 뒤에 붙은 표기 — 계수를 묻는 칸에 6x², 1x²y처럼 적어도 계수만 읽는다 */
    for (let i = 0; i < 3 && /[a-z]/i.test(s); i++) {
      const t = s.replace(/[a-z]+[\^]?\d*$/, "");
      if (t === s) break;
      s = t;
    }
    if (/^[+-]?\d+(\.\d+)?$/.test(s)) return String(Number(s));
    if (/^[+-]?\d+\/\d+$/.test(s)) {
      const parts = s.split("/").map(Number);
      if (parts[1]) return String(parts[0] / parts[1]);
    }
    return s;
  }
  function isAnswer(raw, hashed) {
    if (raw === "" || raw == null) return false;
    return fnv1a(canon(raw)) === hashed;
  }
  function trapFor(field, raw) {
    if (!field || !field.traps) return null;
    const key = fnv1a(canon(raw));
    return field.traps[key] || null;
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
     구간이 끝날 때(탭을 떠날 때·엔딩·타이틀 복귀) 그 구간만 적립한다.
     자리 비운 시간과 엔딩 다시 보기 시간은 기록 시간에 들어가지 않는다. */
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
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  let modalReturnFocus = null; /* 모달을 열기 전 초점이 있던 자리 — 닫을 때 그 버튼으로 돌려놓는다 */
  /* 모달 안에서 Tab으로 이동할 수 있는 보이는 칸들 (초점 잠금·순환에 쓴다) */
  function modalFocusables(m) {
    return [...m.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
    );
  }
  function openModal(id, preferred) {
    const m = $(id);
    if (!m) return;
    /* 모달을 열기 전에 초점이 있던 버튼(설정·단서·자물쇠 등)을 기억해 둔다 */
    if (!anyModalOpen()) {
      const ae = document.activeElement;
      modalReturnFocus = ae && ae !== document.body && !m.contains(ae) ? ae : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    /* 자동 초점이 시트를 아래로 끌어내리지 않게 preventScroll로 옮긴다.
       비활성 칸에 focus()를 걸면 초점이 시트 밖에 남으므로 누를 수 있는 칸만 고른다.
       시트가 나타나는 transition(visibility .28s) 동안에는 visibility:hidden이라 focus()가
       조용히 실패하므로, 실제로 보이게 될 때까지 몇 번 다시 시도한다 */
    /* 부르는 쪽이 먼저 초점을 둘 칸을 지정하면(단서 열기의 #hintNext) 그 칸으로,
       아니면 입력칸·첫 버튼(닫기 X 제외)으로 간다 */
    let focusable = (preferred && preferred.isConnected && !preferred.disabled && m.contains(preferred))
      ? preferred
      : m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 터치 기기에서 시트를 열 때 첫 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
       지문·단서 칸을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다.
       (장치 시트뿐 아니라 2단계 암호 시트처럼 첫 칸이 입력칸인 경우 모두 해당.
        기믹 방은 원래 첫 버튼에 초점이 가므로 그대로 둔다.) */
    if (!(preferred && preferred.isConnected) && focusable && focusable.tagName === "INPUT" && noAutoInputFocus()) {
      focusable = m.querySelector(".modal-card");
      if (focusable && !focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    }
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) return;
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    if (focusable) setTimeout(() => tryFocus(0), 90);
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0; /* 같은 DOM 을 다시 쓰는 모달 — 지난번에 내려 둔 스크롤이 남지 않게 */
    if (card) setTimeout(() => { card.scrollTop = 0; }, 60);
  }
  /* 초기화 예약(9초 안에 한 번 더 누르기)을 푼다 — 설정 창을 닫으면 예약도 함께 풀려야
     다음에 다시 열었을 때 한 번만 눌러도 기록이 지워지지 않는다 */
  function disarmReset() {
    if (!resetArmed && !resetTimer && !resetTick) return;
    resetArmed = false;
    clearTimeout(resetTimer);
    clearInterval(resetTick);
    resetTimer = 0;
    resetTick = 0;
    const rb = $("resetBtn");
    if (rb) rb.textContent = "진행 기록 지우기";
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    if (el.id === "explainModal") afterExplanationClosed();
    if (el.id === "settingsModal") disarmReset();
    /* 모달을 닫으면 열기 전 자리(설정·단서·자물쇠 버튼 등)로 초점을 돌려준다.
       그 자리가 사라졌거나 다른 화면으로 넘어갔으면 초점을 옮기지 않는다 */
    if (!anyModalOpen() && modalReturnFocus) {
      const back = modalReturnFocus;
      modalReturnFocus = null;
      setTimeout(() => {
        if (anyModalOpen()) return;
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
    for (let i = 0; i < 22; i++) {
      const d = document.createElement("span");
      d.className = "mote";
      d.style.left = Math.random() * 100 + "%";
      d.style.top = 36 + Math.random() * 64 + "%";
      d.style.animationDuration = 11 + Math.random() * 16 + "s";
      d.style.animationDelay = -Math.random() * 22 + "s";
      d.style.opacity = 0.2 + Math.random() * 0.5;
      frag.appendChild(d);
    }
    box.appendChild(frag);
  }
  function buildAmbient() {
    const box = $("ambient");
    if (!box) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 12; i++) {
      const d = document.createElement("span");
      d.className = "mote";
      d.style.left = Math.random() * 100 + "%";
      d.style.top = Math.random() * 100 + "%";
      d.style.animationDuration = 16 + Math.random() * 18 + "s";
      d.style.animationDelay = -Math.random() * 24 + "s";
      d.style.opacity = 0.12 + Math.random() * 0.3;
      frag.appendChild(d);
    }
    box.appendChild(frag);
  }

  const intro = { active: false, timer: null, beatTimer: null, idx: 0, sound: false };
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
      $("introProgress").style.width = Math.min(100, (t / (total * 2400)) * 100) + "%";
      if (t >= total * 2400) { clearInterval(intro.timer); endIntro(false); }
    }, 100);
    clearTimeout(intro.beatTimer);
    const next = () => {
      if (!intro.active) return;
      intro.idx += 1;
      if (intro.idx >= total) return;
      renderBeat();
      intro.beatTimer = setTimeout(next, 2400);
    };
    intro.beatTimer = setTimeout(next, 2400);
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
    transitioning = true;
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
      transitioning = false;
      if (onDone) onDone();
    }, 2050));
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
    if ($("tgBgm")) { $("tgBgm").classList.toggle("on", state.bgm); $("tgBgm").setAttribute("aria-pressed", state.bgm ? "true" : "false"); }
    if ($("tgSfx")) { $("tgSfx").classList.toggle("on", state.sfx); $("tgSfx").setAttribute("aria-pressed", state.sfx ? "true" : "false"); }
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
    if ($("volNum")) $("volNum").textContent = Math.round(state.vol * 100) + "%";
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    if ($("showCodeBtn")) $("showCodeBtn").textContent = state.unlocked ? passwordText() : "보기";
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
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터와 겹치지 않게 한다 */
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
      resetStageProgress(n);
      state.elapsed = 0;
      if (n === 1) state.traps = [];
    }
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
    startClock();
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

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 장치가 열리지 않는다 */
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
    if (!cur || !next) return;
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
     배경 위 좌표(%)를 기본으로 두되, 대사창·HUD·장치 버튼·화면 화살표가
     덮는 영역만큼만 최소로 밀어낸다. 어느 화면 크기에서도 버튼과 라벨이
     배경이나 UI에 가려지지 않는다. */
  function uiMetrics() {
    const root = document.documentElement;
    const hud = document.querySelector(".hud");
    if (hud) root.style.setProperty("--hud-h", Math.round(hud.offsetHeight) + "px");
    const dlg = $("dialogue");
    if (dlg) {
      /* 아주 낮은 가로 화면(높이 380 이하)은 대사창도 압축되므로 최소 높이를 낮춘다 */
      const min = window.innerHeight <= 380 ? 88 : window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
    }
  }
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  let layoutRaf = 0;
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
  /* ───────────── 장면 프레임 — 배경 그림이 실제로 그려진 사각형 기준 ───────────── */
  const BG_W = 1600, BG_H = 900;
  let sceneRect = null;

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
      const need = Math.min(1, (span.hi - span.lo + 14) / 100);
      const fitH = fw / (16 / 9);
      let h = Math.min(avail, fitH / need);
      h = Math.max(h, Math.min(avail, fitH));
      h = Math.round(h);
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
  function sceneImageRect() {
    const rect = sceneRect || layoutScene();
    if (!rect) return null;
    const stage = $("stage");
    const fit = !!(stage && stage.classList.contains("scene-fit"));
    const k = fit ? 1 : 1.02;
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

  /* 대사가 떠 있는 동안에는 장면의 핫스팟·장치 버튼·단서·구역 화살표·대화 다시 보기를 받지 않는다 —
     대사가 겹쳐 교체되거나, 해설로 이어지는 onDone(장치 해제 뒤 해설 모달)을 잃지 않게.
     대사 넘기기는 대사창(탭·Enter·Esc)이 그대로 맡는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 탭은 대사를 넘기는 데 쓴다 */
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

    const fragTotal = stageData().rooms.length + 1;
    const fragNow = Math.min(fragTotal, n + (prog().endingSeen ? 1 : 0));
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${fragNow}/${fragTotal}`;
    const fragName = state.stage === 1 ? "겹침 조각" : "속봉인 조각";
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
    if (transitioning) return;   /* 전환 연출 중 연타로 방을 건너뛰지 않게 */
    /* 대사가 떠 있는 동안에는 화면 화살표를 눌러도 방을 넘기지 않는다 —
       입장 대사가 끊기고, 해설 대사(onDone) 중이면 해설까지 열지 못한 채 넘어간다 */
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
    if (line.who === "narr") return "";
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
    if (st) st.classList.remove("on");
    if (dialogueState.last.length) $("guideFab").classList.add("on");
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
    const name = ch ? ch.name : "시계탑의 목소리";
    const img = ch && ch.img ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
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

  /* ───── 연속 오답 대기 — 3연속이면 4초 동안 다시 보낼 수 없다 ─────
     무작위 대입을 막되, 벌로 느껴지지 않게 남은 초를 보여 준다. */
  function lockState(room) {
    if (!failLocks[room.id]) failLocks[room.id] = { streak: 0, until: 0 };
    return failLocks[room.id];
  }
  function isLocked(room) {
    const l = lockState(room);
    return l.until > Date.now();
  }
  function noteWrong(room) {
    const l = lockState(room);
    l.streak += 1;
    if (l.streak >= 3) {
      l.until = Date.now() + 4000;
      l.streak = 0;
    }
    return l;
  }
  function clearWrongStreak(room) {
    const l = lockState(room);
    l.streak = 0;
    l.until = 0;
    const pb = $("puzzleBody");
    if (pb) delete pb.dataset.lock;
  }
  function paintLock(btn, room, label) {
    const l = lockState(room);
    clearInterval(btn._lockTimer);
    const tick = () => {
      const left = Math.ceil((l.until - Date.now()) / 1000);
      const pb = btn.closest ? btn.closest("#puzzleBody") : null;
      if (left > 0) {
        btn.disabled = true;
        btn.textContent = `조금 기다리자 · ${left}초`;
        if (pb) pb.dataset.lock = "1";
      } else {
        clearInterval(btn._lockTimer);
        btn.disabled = false;
        btn.textContent = label;
        if (pb) delete pb.dataset.lock;
      }
    };
    tick();
    btn._lockTimer = setInterval(tick, 250);
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function renderGateChips(room) {
    const box = $("gateChips");
    if (!box) return;
    const ids = clueIds(room);
    box.innerHTML = "";
    ids.forEach((id) => {
      const h = room.hotspots.find((x) => x.id === id);
      const on = progressFound(id);
      const s = document.createElement("span");
      s.className = "gate-chip" + (on ? " on" : "");
      s.innerHTML = `<span class="gc-mark">${on ? "✓" : "○"}</span>${esc(h ? h.found || h.label : "")}`;
      box.appendChild(s);
    });
    const miss = missingClues(room).length;
    box.classList.toggle("locked", miss > 0);
  }
  function openPuzzle(room) {
    /* 대사가 떠 있는 동안에는 장치를 열지 않는다 — 게이트 안내로 입장 대사를 덮거나
       (준비가 됐으면) 대사 위로 시트를 띄우지 않게. 대사는 대사창을 눌러 넘긴다 */
    if (dialogueOpen()) return;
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
        : [{ who: "hangyeol", text: "아직 주변을 다 안 봤어. 남은 곳부터 보자." }]);
      updateFab(room);
      return;
    }
    puzzleCtx = { room, pz };
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "SEAL DEVICE";
    $("puzzleIcon").textContent = pz.icon || "▣";
    const body = $("puzzleBody");
    delete body.dataset.lock;
    body.innerHTML = "";
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);
    renderGateChips(room);

    const render = {
      fields: renderFields,
      stamp: renderStamp,
      stampmodes: renderStampModes,
      eraser: renderEraser,
    }[pz.type];
    if (!render) {
      body.innerHTML += "<p>이 장치를 이 화면에서는 열 수 없습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.</p>";
      return;
    }
    render(body, pz, room, () => completePuzzle(room));
    /* 3연속 오답 잠금 중에 창을 닫았다 다시 열면 단추가 멀쩡히 보이는데
       눌러도 조용히 무시되던 것 — 남은 잠금 시간을 새 단추에도 그대로 보여 준다. */
    const submitBtn = body.querySelector(".puzzle-actions .btn-primary");
    if (submitBtn && isLocked(room)) paintLock(submitBtn, room, submitBtn.textContent);
    openModal("puzzleModal");
    setTimeout(() => relayout(), 60);
  }

  function completePuzzle(room) {
    const staleFb = document.querySelector("#puzzleBody .fb");
    if (staleFb) staleFb.remove();
    prog().solved[room.id] = true;
    delete puzzleMemo[room.id];
    prog().solvedAt = prog().solvedAt || {};
    prog().solvedAt[room.id] = Date.now();
    clearWrongStreak(room);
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

  /* 위첨자를 제대로 세우기 — a² 같은 글자를 <sup>로 바꾼다 */
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function supHTML(text) {
    return esc(text).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => {
      let out = "";
      for (const ch of m) out += SUP.indexOf(ch);
      return `<sup>${out}</sup>`;
    });
  }

  /* ───────────────────────── 퍼즐: 입력 ───────────────────────── */
  function buildFields(container, fields) {
    /* 입력 형식은 칸마다 붙는 ‘숫자만’ 표와 함께, 칸 위에 한 줄로 상시 안내한다 */
    if (!container.querySelector(".input-guide")) {
      const guide = document.createElement("div");
      guide.className = "input-guide";
      guide.textContent = "숫자만 적으세요 · 단위·공백은 빼고 · 분수는 1/2처럼 적어도 됩니다";
      container.appendChild(guide);
    }
    const grid = document.createElement("div");
    grid.className = "field-grid" + (fields.length >= 4 ? " cols-2" : "");
    fields.forEach((f) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span class="f-label">${supHTML(f.label)}</span>`;
      const row = document.createElement("div");
      row.className = "f-row";
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      /* 칸 폭(3)만 막으면 두 자리 답의 소수·분수 표기(12.0·24/2)가 잘려 들어가므로
         넉넉히 6자까지 받는다 — 판정은 canon이 숫자로 바꿔서 한다 */
      input.maxLength = Math.max(f.width || 0, 6);
      input.placeholder = "숫자만";
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label + " · " + (f.format || "숫자만"));
      const memo = memoOf(puzzleCtx && puzzleCtx.room);
      if (memo.fields[f.key] != null) input.value = memo.fields[f.key];
      row.appendChild(input);
      const fmt = document.createElement("span");
      fmt.className = "f-format";
      fmt.textContent = f.format || "숫자만";
      row.appendChild(fmt);
      wrap.appendChild(row);
      input.addEventListener("input", () => {
        memoOf(puzzleCtx && puzzleCtx.room).fields[f.key] = input.value;
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      input.addEventListener("keydown", (e) => {
        /* Enter는 검산 줄의 제출 버튼만 누른다 — 도장방의 '카드째 찍기'(.btn-primary.small)가
           먼저 있어 그쪽이 눌리던 것 */
        if (e.key === "Enter") { e.preventDefault(); const b = container.querySelector(".puzzle-actions .btn-primary"); if (b && !b.disabled) b.click(); }
      });
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    return grid;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    return out;
  }
  function wrongFeedback(field, val) {
    const t = trapFor(field, val);
    return t || null;
  }
  /* 오답 뒤 틀린 칸(없으면 첫 빈 칸)으로 커서를 돌려준다 — 손으로 다시 찾지 않게, 한 번 치면 덮어써진다 */
  function focusField(body, key) {
    /* 터치에서는 빈칸·오답 제출 뒤 입력칸을 다시 잡거나 남겨 두지 않는다 —
       가상 키보드가 피드백·지문을 가리지 않게. 키보드 조작(kbMode)일 때는 그대로 옮긴다 */
    if (noAutoInputFocus()) {
      const ae = document.activeElement;
      if (ae && ae.tagName === "INPUT" && body.contains(ae)) { try { ae.blur(); } catch (e) {} }
      return;
    }
    let inp = key ? body.querySelector(`input[data-key="${key}"]`) : null;
    if (!inp) inp = body.querySelector("input[data-key]");
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  /* 키보드로 기믹 버튼을 끝까지 눌러 그 버튼이 비활성이 되면 초점이 body로 튄다 —
     키보드 조작일 때만 다음 조작 칸(다음 기믹 버튼 → 첫 입력칸 → 검산)으로 초점을 넘긴다.
     마우스·터치로 눌렀을 때는 초점을 옮기지 않는다. */
  function resumeFocusAfterGimmick(was) {
    if (!kbMode) return;
    const body = $("puzzleBody");
    if (!body) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && ae !== was && body.contains(ae)) return;
    const cand = [...body.querySelectorAll(".stamp-actions .btn-primary:not([disabled]), .stamp-mode-btn:not([disabled])")]
      .concat([...body.querySelectorAll(".erase-actions .btn-ghost:not([disabled])")].filter((b) => b.textContent.indexOf("한 겹 지우기") >= 0));
    const target = cand[0]
      || body.querySelector("input[data-key]:not([disabled])")
      || body.querySelector(".puzzle-actions .btn-primary:not([disabled])");
    if (!target) return;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  }
  function handleSubmit(body, pz, room, btn, label) {
    if (isLocked(room)) return;
    const vals = readFields(body);
    if (pz.fields.some((f) => vals[f.key] === "")) {
      setFeedback(body, "hangyeol", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
      Sound.sfx.wrong();
      focusField(body);
      return;
    }
    for (const f of pz.fields) {
      if (isAnswer(vals[f.key], f.ans)) continue;
      const trap = wrongFeedback(f, vals[f.key]);
      markWrong(room);
      noteWrong(room);
      Sound.sfx.wrong(); shakeCard();
      if (trap) {
        recordTrap(room, trap.who, trap.text);
        setFeedback(body, trap.who, trap.text);
      } else {
        const w = pz.wrong || { who: "hangyeol", text: "…잠깐. 다시 세어 보자." };
        recordTrap(room, w.who, w.text);
        setFeedback(body, w.who, w.text);
      }
      focusField(body, f.key);
      paintLock(btn, room, label);
      return;
    }
    clearWrongStreak(room);
    btn.disabled = true;
    btn.textContent = "검산 통과";
    Sound.sfx.pickup();
    btn.dataset.ok = "1";
    completePuzzle(room);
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
    btn.dataset.role = "submit";
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => {
      if (btn.dataset.ok) return;
      handleSubmit(body, pz, room, btn, "검산하기");
    });
  }

  /* ───────────────────────── 퍼즐: 이름 도장 ───────────────────────── */
  function stampCard(labelText) {
    const wrap = document.createElement("div");
    wrap.className = "stamp-board";
    wrap.innerHTML = `<div class="stamp-paper"><div class="stamp-row"></div><div class="stamp-note"></div></div>`;
    return wrap;
  }
  function renderStamp(body, pz, room, done) {
    const cfg = pz.stamp;
    const note = document.createElement("div");
    note.className = "gimmick-note";
    note.textContent = cfg.note || "";
    body.appendChild(note);

    const cards = cfg.cards || [{ base: cfg.base, inner: cfg.inner, repeats: cfg.repeats }];
    cards.forEach((card, ci) => {
      const board = stampCard();
      const paper = board.querySelector(".stamp-paper");
      const row = board.querySelector(".stamp-row");
      const sub = board.querySelector(".stamp-note");
      const head = document.createElement("div");
      head.className = "stamp-head";
      head.innerHTML = `<span class="stamp-formula">${supHTML(card.formula || "")}</span><span class="stamp-count">찍은 횟수 <b>0</b> / ${card.repeats}</span>`;
      board.insertBefore(head, paper);
      const memo = memoOf(room);
      let n = memo.stamp && memo.stamp[ci] != null ? memo.stamp[ci] : 0;
      const paint = () => {
        row.innerHTML = "";
        for (let i = 0; i < n; i++) {
          const c = document.createElement("span");
          c.className = "stamp-chip";
          c.innerHTML = supHTML(card.base);
          c.style.setProperty("--i", i);
          row.appendChild(c);
        }
        if (!n) row.innerHTML = `<span class="stamp-empty">아직 찍지 않았다</span>`;
        head.querySelector(".stamp-count b").textContent = n;
        memo.stamp[ci] = n;
        sub.textContent = n === 0 ? "" : (n === card.repeats ? (card.doneText || "겹이 모두 찍혔다.") : "한 겹씩 겹치고 있다.");
      };
      const go = document.createElement("button");
      go.type = "button";
      go.className = "btn-primary small";
      go.textContent = n >= card.repeats ? "다 찍었다" : (cfg.repeatLabel || "룬째 찍기");
      go.disabled = n >= card.repeats;
      go.addEventListener("click", () => {
        if (n >= card.repeats) return;
        n += 1;
        Sound.sfx.stamp();
        paint();
        if (n >= card.repeats) { go.disabled = true; go.textContent = "다 찍었다"; Sound.sfx.paper(); resumeFocusAfterGimmick(go); }
      });
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "btn-ghost small";
      reset.textContent = "다시";
      reset.addEventListener("click", () => { n = 0; go.disabled = false; go.textContent = cfg.repeatLabel || "룬째 찍기"; Sound.sfx.paper(); paint(); });
      const bar = document.createElement("div");
      bar.className = "stamp-actions";
      bar.appendChild(go); bar.appendChild(reset);
      board.appendChild(bar);
      paint();
      body.appendChild(board);
    });

    buildFields(body, pz.fields);
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("겹친 룬 검산");
    btn.dataset.role = "submit";
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => { if (btn.dataset.ok) return; handleSubmit(body, pz, room, btn, "겹친 룬 검산"); });
  }

  /* ───────────────────────── 퍼즐: 두 가지 찍기 ───────────────────────── */
  function renderStampModes(body, pz, room, done) {
    const cfg = pz.stamp;
    const note = document.createElement("div");
    note.className = "gimmick-note";
    note.textContent = cfg.note || "";
    body.appendChild(note);

    const board = document.createElement("div");
    board.className = "stamp-board modes";
    board.innerHTML = `
      <div class="stamp-head"><span class="stamp-formula">겹침틀 · ${supHTML(cfg.base)}</span><span class="stamp-count">찍은 횟수 <b>0</b></span></div>
      <div class="stamp-paper"><div class="stamp-row"></div></div>
      <div class="stamp-mode-actions"></div>
      <div class="stamp-note"></div>`;
    const row = board.querySelector(".stamp-row");
    const sub = board.querySelector(".stamp-note");
    const counter = board.querySelector(".stamp-count b");
    const actionBox = board.querySelector(".stamp-mode-actions");
    const memo = memoOf(room);
    let chips = (memo.modes && memo.modes.chips && memo.modes.chips.length) ? memo.modes.chips.slice() : [cfg.base];
    let press = (memo.modes && memo.modes.press) ? Object.assign({ into: 0, whole: 0 }, memo.modes.press) : { into: 0, whole: 0 };
    const paint = () => {
      row.innerHTML = "";
      chips.forEach((t, i) => {
        const c = document.createElement("span");
        c.className = "stamp-chip" + (i === 0 ? " first" : "");
        c.innerHTML = supHTML(t);
        c.style.setProperty("--i", i);
        row.appendChild(c);
      });
      const totalRepeats = chips.length - 1;
      counter.textContent = `${totalRepeats}번`;
      sub.textContent = `룬 안에 겹치기 ${press.into}번 · 룬째 겹치기 ${press.whole}번`;
      memo.modes = { chips: chips.slice(), press: Object.assign({}, press) };
      /* 겹이 다 차면 더 찍을 수 없다는 것을 버튼으로도 보여 준다 */
      const full = chips.length > cfg.repeat;
      board.querySelectorAll(".stamp-mode-btn").forEach((b) => { b.disabled = full; });
    };
    cfg.modes.forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "stamp-mode-btn";
      b.innerHTML = `<span class="sm-label">${esc(m.label)}</span><span class="sm-chip">${supHTML(m.chip)}</span>`;
      b.addEventListener("click", () => {
        if (chips.length > cfg.repeat) return;
        Sound.sfx.stamp();
        chips.push(m.chip);
        press[m.id] = (press[m.id] || 0) + 1;
        paint();
        if (chips.length > cfg.repeat) resumeFocusAfterGimmick(b);
      });
      actionBox.appendChild(b);
    });
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "btn-ghost small";
    reset.textContent = "틀 비우기";
    reset.addEventListener("click", () => {
      chips = [cfg.base]; press = { into: 0, whole: 0 };
      Sound.sfx.paper();
      paint();
    });
    actionBox.appendChild(reset);
    paint();
    body.appendChild(board);

    buildFields(body, pz.fields);
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("두 결과 검산");
    btn.dataset.role = "submit";
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => { if (btn.dataset.ok) return; handleSubmit(body, pz, room, btn, "두 결과 검산"); });
  }

  /* ───────────────────────── 퍼즐: 지수 지우개 ───────────────────────── */
  function renderEraser(body, pz, room, done) {
    const cfg = pz.eraser;
    const note = document.createElement("div");
    note.className = "gimmick-note";
    note.textContent = cfg.note || "";
    body.appendChild(note);

    const sheets = cfg.sheets || [cfg.sheetA, cfg.sheetB].filter(Boolean);
    sheets.forEach((sh) => {
      const board = document.createElement("div");
      board.className = "erase-board";
      board.innerHTML = `
        <div class="erase-head"><span>${esc(sh.label || "")}</span><span class="erase-count">남은 겹 <b>${sh.count}</b></span></div>
        <div class="erase-sheet" role="group" aria-label="${esc(sh.label || "")} · 지우개로 겹을 지운다"></div>
        <div class="erase-actions"></div>`;
      const sheet = board.querySelector(".erase-sheet");
      const countEl = board.querySelector(".erase-count b");
      const memo = memoOf(room);
      const mk = `${sh.base}:${sh.count}:${sh.target}`;
      /* 시트마다 지울 수 있는 겹은 target까지 — a⁶÷a²에서 두 겹만 지우고 멈춘다.
         (모두 지워 '남은 겹 0'이 되면 나눗셈과 다른 답을 보여 주게 된다) */
      const limit = Math.max(0, sh.count - (Number.isFinite(sh.target) ? sh.target : sh.count));
      let left = memo.eraser && memo.eraser[mk] != null ? memo.eraser[mk] : sh.count;
      left = Math.max(limit, Math.min(sh.count, left));
      const paint = () => {
        memo.eraser[mk] = left;
        sheet.innerHTML = "";
        for (let i = 0; i < sh.count; i++) {
          const c = document.createElement("span");
          c.className = "erase-stamp" + (i < sh.count - left ? " gone" : "");
          c.innerHTML = supHTML(sh.base);
          sheet.appendChild(c);
        }
        countEl.textContent = left;
        if (one) one.disabled = left <= limit;
        if (left === 0 && cfg.emptyText) {
          const e = document.createElement("div");
          e.className = "erase-empty";
          e.textContent = cfg.emptyText;
          sheet.appendChild(e);
        }
      };
      const eraseOne = () => {
        if (left <= limit) return;
        left -= 1;
        Sound.sfx.erase();
        paint();
        if (one.disabled) resumeFocusAfterGimmick(one);
      };
      /* 끌어서 지우기 + 한 겹 지우기 버튼(폴백) */
      let dragging = false;
      const over = (x, y) => {
        if (left <= limit) return;
        const el = document.elementFromPoint(x, y);
        if (!el || !el.classList || !el.classList.contains("erase-stamp") || el.classList.contains("gone")) return;
        el.classList.add("gone");
        left = Math.max(limit, left - 1);
        countEl.textContent = left;
        memo.eraser[mk] = left;
        Sound.sfx.erase();
        if (left <= limit) paint();
      };
      sheet.addEventListener("pointerdown", (e) => {
        dragging = true;
        if (sheet.setPointerCapture) { try { sheet.setPointerCapture(e.pointerId); } catch (err) {} }
        over(e.clientX, e.clientY);
      });
      sheet.addEventListener("pointermove", (e) => { if (dragging) over(e.clientX, e.clientY); });
      sheet.addEventListener("pointerup", () => { dragging = false; });
      sheet.addEventListener("pointercancel", () => { dragging = false; });
      const one = document.createElement("button");
      one.type = "button";
      one.className = "btn-ghost small";
      one.textContent = "한 겹 지우기";
      one.addEventListener("click", eraseOne);
      const all = document.createElement("button");
      all.type = "button";
      all.className = "btn-ghost small";
      all.textContent = "처음으로";
      all.addEventListener("click", () => { left = sh.count; Sound.sfx.paper(); paint(); });
      const bar = board.querySelector(".erase-actions");
      bar.appendChild(one); bar.appendChild(all);
      paint();
      body.appendChild(board);
    });

    buildFields(body, pz.fields);
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("남은 겹 검산");
    btn.dataset.role = "submit";
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => { if (btn.dataset.ok) return; handleSubmit(body, pz, room, btn, "남은 겹 검산"); });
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
        { kicker: "FINALE · 겉봉인 다섯 고리", name: "반쯤 겹쳐진 룬", topic: "일반 엔딩 · 겹침 조각" },
        "겹침 조각",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "한 겹으로 돌아온 룬", topic: "진엔딩 · 겹쳐 새긴 룬", trueStage: true },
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

  /* ───────────────────────── 단서(힌트) ───────────────────────── */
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
    /* 단서 시트의 첫 초점은 닫기가 아니라 다음 단서를 여는 버튼에 둔다.
       단서를 모두 열어 버튼이 비활성이면 기본(닫기)으로 돌아간다 */
    openModal("hintModal", btn.disabled ? null : btn);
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

  /* 엔딩 컷신 — 정지 컷 + 한 줄 자막 (일반 2컷, 진엔딩 3컷) */
  const endFilm = { timer: null, idx: 0, on: false };
  function stopEndingFilm() {
    clearTimeout(endFilm.timer);
    const wrap = $("endCinema");
    if (wrap) { wrap.hidden = true; wrap.classList.remove("on"); }
    endFilm.on = false;
  }
  function playEndingFilm(kind) {
    const wrap = $("endCinema");
    if (!wrap) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cuts = kind === "true"
      ? [
          { img: "./assets/img/ending-true.jpg", text: "봉인고가 열리고, 겹쳐 새긴 룬이 한 겹으로 풀린다." },
          { img: "./assets/img/ending-true-2.jpg", text: "얼음이 모두 녹고, 열 번째 톱니가 제자리에 든다." },
          { img: "./assets/img/ending.jpg", text: "겹친 힘은 거둘 줄 아는 자만 쓸 수 있다." },
        ]
      : [
          { img: "./assets/img/ending-normal-2.jpg", text: "겹침대가 멈추고, 룬들이 한 겹씩 제자리로 돌아온다." },
          { img: "./assets/img/ending.jpg", text: "겹침대 한가운데 마지막 한 겹은 아직 얼어 있다. 버팀돌 4." },
        ];
    if (reduce) { Sound.sfx.dawn(); return; }
    stopEndingFilm();
    endFilm.on = true;
    wrap.hidden = false;
    wrap.classList.add("on");
    let i = 0;
    const img = $("endCut");
    const cap = $("endCaption");
    const step = () => {
      if (!endFilm.on) return;
      if (i >= cuts.length) { finish(); return; }
      const c = cuts[i];
      img.style.opacity = "0";
      setTimeout(() => {
        img.src = c.img;
        cap.textContent = c.text;
        img.style.opacity = "1";
      }, 260);
      i += 1;
      Sound.sfx.paper();
      endFilm.timer = setTimeout(step, 2600);
    };
    function finish() {
      if (!endFilm.on) return;
      endFilm.on = false;
      clearTimeout(endFilm.timer);
      wrap.classList.remove("on");
      setTimeout(() => { wrap.hidden = true; }, 700);
      Sound.sfx.success();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 1200);
    }
    $("endSkip").onclick = () => { Sound.sfx.click(); finish(); };
    step();
  }

  function showEnding(kind) {
    endingShown = true;
    state.lastEnding = kind;
    const sd = stageData(kind === "true" ? 2 : 1);
    const end = sd.ending;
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

    $("endBg").style.backgroundImage = `url("${end.bg || (kind === "true" ? "./assets/img/ending-true.jpg" : "./assets/img/ending.jpg")}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "다온")}</b> · ${esc(GAME.meta.title)} EP10 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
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
    $("passwordCode").textContent = passwordText();
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 룬 겹침 공방의 이면</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">겹침은 언제나 검산에서 풀립니다.</span></div>`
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

  function passwordText() {
    return String(GAME.meta.password || "");
  }
  function copyPassword() {
    const text = passwordText();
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
  function submitPassword() {
    if (pwBusy) return;
    const raw = ($("passwordInput").value || "").trim().toUpperCase().replace(/\s+/g, "");
    const want = passwordText().toUpperCase().replace(/\s+/g, "");
    const ok = raw === want || raw === want.replace(/-/g, "");
    const msg = $("passwordMsg");
    if (!ok) {
      msg.textContent = "그 봉인은 아직 풀리지 않는다.";
      msg.classList.remove("ok");
      Sound.sfx.wrong();
      const card = $("passwordModal").querySelector(".modal-card");
      card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      return;
    }
    msg.textContent = "봉인이 풀린다.";
    msg.classList.add("ok");
    pwBusy = true;
    state.unlocked = true;
    save();
    Sound.sfx.unlock();
    setTimeout(() => {
      closeModal("passwordModal");
      Sound.playBgm();
      const has = Object.keys(prog(2).solved).length > 0 || prog(2).room > 0;
      startStage(2, { resume: has, label: "2단계 · 암호로 입장" });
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
      const turningOff = state.sfx;
      if (turningOff) Sound.sfx.click();   /* 끄기 직전에 한 번 울려 눌린 것을 알린다 */
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls(); save();
      if (!turningOff) Sound.sfx.click();
    });
    $("startBtn").addEventListener("click", () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "다온";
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
      const turningOff = state.sfx;
      if (turningOff) Sound.sfx.click();
      state.sfx = !state.sfx; Sound.setSfx(state.sfx); syncTitleControls(); save();
      if (!turningOff) Sound.sfx.click();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol); save();
      const num = $("volNum");
      if (num) num.textContent = Math.round(state.vol * 100) + "%";
    });
    $("showCodeBtn").addEventListener("click", () => {
      if (!state.unlocked) return;   /* 2단계를 열기 전에는 암호를 내보내지 않는다 */
      copyPassword();
    });
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      accrueClock(false);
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

    $("hotspots").addEventListener("click", (e) => {
      if (!e.detail) return;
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

    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
      /* 오답 피드백은 ‘다시 적을 때’만 지운다. 터치 화면에서 화면을 짚었다고
         방금 뜬 오답 설명이 사라지면 왜 틀렸는지 읽을 틈이 없다. */
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    /* 3연속 오답 잠금 중에는 마우스·키보드·스크립트 click() 모두 퍼즐에 닿지 않게 한다
       (pointer-events:none·disabled 단추만으로는 입력칸 Enter 가 제출 함수를 바로 부를 수 있다) */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const locked = () => { return pbody.dataset.lock === "1"; };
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
        e.stopPropagation();
        advanceDialogue();
      }
    });
    $("guideFab").addEventListener("click", () => {
      if (dialogueOpen()) return; /* 대사 중에는 '대화 다시 보기'가 진행 중인 대사를 처음으로 되감지 않는다 */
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
        /* 퍼즐·해설 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 적던 값·읽던 해설이
           사라지지 않게. 닫기는 X·Esc·확인 버튼으로만 한다 */
        if (e.target === m) {
          if (m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
          return;
        }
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
        if (!$("dialogue").classList.contains("hidden")) {
          /* Esc로 대사를 닫을 때도 onDone(해설 열기)을 잃지 않게 finishDialogue로 */
          clearInterval(dialogueState.timer);
          dialogueState.typing = false;
          dialogueState.queue = [];
          finishDialogue();
          return;
        }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사·해설을 읽는 중에 화살표로 방을 건너뛰지 않게 — 대사창이 닫혀 있을 때만 이동 */
        if ($("dialogue").classList.contains("hidden")) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        if (dlgOpen && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault(); advanceDialogue();
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  /* 저장된 진행이 깨져 있어도 게임이 열리게 — 칸마다 기대하는 모양으로 되돌린다 */
  function sanitizeProgress(p) {
    const base = blankProgress();
    if (!p || typeof p !== "object") return base;
    const out = Object.assign(base, p);
    ["solved", "found", "visited", "hints", "wrong"].forEach((k) => {
      if (!out[k] || typeof out[k] !== "object") out[k] = {};
    });
    out.room = Number.isFinite(out.room) ? Math.max(0, Math.floor(out.room)) : 0;
    out.endingSeen = !!out.endingSeen;
    out.tipShownOnce = !!out.tipShownOnce;
    return out;
  }
  function init() {
    const saved = loadSave();
    if (saved) {
      Object.assign(state, hydrateState(saved));
      state.progress = state.progress || {};
      state.progress[1] = sanitizeProgress(state.progress[1]);
      state.progress[2] = sanitizeProgress(state.progress[2]);
      state.traps = state.traps || [];
      /* 저장된 시작 시각은 지난 구간의 시각이다 — 다시 열었으니 타이틀에서부터 새로 잰다.
         (그대로 두면 앱을 닫아 둔 시간이 기록 시간에 더해진다) */
      state.stageStartedAt = 0;
    }
    buildMotes();
    buildAmbient();
    bind();
    $("playerName").value = state.name && state.name !== "다온" ? state.name : "";
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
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
    try { localStorage.setItem(SAVE_KEY + ".probe", "1"); localStorage.removeItem(SAVE_KEY + ".probe"); }
    catch (e) { saveOk = false; }
    saveNote();
    refreshContinue();
    showScreen("screen-title");
    initIntro(savedHasProgress(saved));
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
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨 자리가 어긋날 수 있다 — 글꼴을 다 받은 뒤 다시 배치 */
    if (document.fonts) {
      const redo = () => { if ($("screen-game").classList.contains("active")) relayout(); };
      if (document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(redo);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", redo);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__ep2 = { state, GAME, startStage, showEnding, canon, fnv1a, enterRoom, currentRoom, openPuzzle };
})();
