/* ==========================================================================
   engine.js — EP17 「제곱근의 관문」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화 · 검산 장치(근호 덮개 돌·접는 자·관문 다이얼·마지막 각인)
   · 단서 · 저장 · 두 엔딩(컷신) · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "ninthChapter.ep01.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, wrongStreak: {}, stepAt: {}, repairs: {}, tapeFound: false, endingSeen: false };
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
  let nudgeRoomId = null;
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  let pendingLockTimer = null;   /* 세 번 연속 오답 뒤 1.5초 뒤에 뜨는 잠금 예약 — 정답·닫기 때 취소한다 */
  let lockTimer = null;
  const tr = { timers: [], busy: false };   /* busy: 방 전환(2.1초) 중에는 이동·장치 열기를 잠근다 */

  const DIFF_LABEL = { 1: "1단계", 2: "2단계" };

  /* 입력 방식 추적 — 마지막 조작이 키보드였는지(kbMode)와 손가락만 있는 기기인지(touchPrimary).
     손가락으로 장치를 열거나 틀렸을 때 글자 입력칸에 초점이 저절로 잡혀 가상 키보드가
     올라오지 않게 하고, 키보드로 푼 단계가 넘어갈 때 초점을 이어 주는 데만 쓴다. */
  let kbMode = false;
  const touchPrimary = () => !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  document.addEventListener("keydown", (e) => {
    const k = String(e.key || "");
    if (k === "Tab" || k === "Enter" || k === " " || k.indexOf("Arrow") === 0) kbMode = true;
  }, true);
  document.addEventListener("pointerdown", () => { kbMode = false; }, true);
  const isTextEntry = (el) => !!el && el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|hidden)$/i.test(el.type || "text");

  /* 검산 시트 세대 — 시트를 닫으면 올라간다. 닫힌 뒤에 도착한 예약 타이머가
     사라진 DOM에 다음 단계를 그리거나 판을 풀어 버리지 않게 하는 표식. */
  let pzGen = 0;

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
    /* 390 화면에서는 띠 세 줄이면 장면 절반을 덮는다 — 두 줄만 남기고 오래된 것을 보낸다 */
    while (box.children.length > 2) box.removeChild(box.firstElementChild);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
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
    /* 모달을 열기 전에 보던 버튼을 기억한다 — 닫을 때 그 자리로 초점을 돌려준다 */
    if (!anyModalOpen() && document.activeElement && document.activeElement !== document.body) modalReturnFocus = document.activeElement;
    /* 같은 DOM을 다시 쓰는 모달 — 이전에 열었을 때 내려 둔 스크롤이 남으면
       다음 퍼즐·해설이 제목과 지문을 지나친 채로 열린다. 열 때마다 맨 위부터 보여 준다. */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    m.classList.add("open");
    Sound.sfx.open();
    let focusable = (focusSel && m.querySelector(focusSel)) || m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 손가락 입력 기기에서는 모달을 열자마자 글자 입력칸에 초점을 잡지 않는다 — 가상 키보드가
       올라와 문제 지문을 가리키지 않게. 키보드로 조작 중이거나 마우스 기기일 때만 입력칸으로 보낸다 */
    if (!(focusSel && m.querySelector(focusSel)) && touchPrimary() && !kbMode && isTextEntry(focusable)) {
      const visible = (b) => b && !b.hidden && b.getClientRects().length > 0;
      const alt = [m.querySelector(".btn-primary:not([disabled])")]
        .concat([...m.querySelectorAll("button:not(.close-x):not([disabled])")])
        .find(visible);
      if (alt) focusable = alt;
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
    /* 설정을 닫으면 초기화 예약 상태도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal" && resetArmed) disarmReset();
    if (el.id === "puzzleModal") {
      pzGen += 1;   /* 남은 단계 타이머를 모두 무효로 */
      /* 퍼즐을 닫았으면 예약된 연속 오답 잠금도 취소하고 덮개를 거둔다 —
         다시 열자마자 잠금이 뒤늦게 떠 새 퍼즐을 막지 않게 */
      clearTimeout(pendingLockTimer); pendingLockTimer = null;
      stopLock();
    }
    Sound.sfx.close();
    /* 열기 전에 보던 자리로 초점을 돌려준다 — 키보드로 조작하던 사람이 길을 잃지 않게 */
    const back = modalReturnFocus;
    modalReturnFocus = null;
    if (back && back.isConnected && back.getClientRects().length > 0 && !anyModalOpen()) {
      try { back.focus({ preventScroll: true }); } catch (e) {}
    }
    if (el.id === "explainModal") afterExplanationClosed();
  }
  /* 연속 오답 잠금 덮개와 남은 카운트다운을 함께 거둔다 */
  function stopLock() {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    const old = document.querySelector(".pz-lock");
    if (old) old.remove();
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
    return sd.rooms.filter((r) => roomClearedIn(n, r)).length;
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
    if (!target) {
      btn.hidden = true; note.hidden = true;
      return;
    }
    const sd = stageData(target.stage);
    const room = sd.rooms[Math.min(target.p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false; note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target.stage]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || "다온"} · 진행 ${solvedCount(target.stage)}/${sd.rooms.length}`;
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
      /* 함정 회고는 이번 여정 기준 — 1단계를 새로 시작하거나, 끝낸 2단계를 다시 읽을 때 비운다.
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
  function beginStage1Start() {
    const name = ($("playerName").value || "").trim();
    state.name = name || "다온";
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
  /* 자물쇠가 없는 방(입구)은 단서를 다 본 순간 통과한 것으로 센다 */
  function roomClearedIn(n, room) {
    const p = prog(n);
    if (room.puzzle) return !!p.solved[room.id];
    return ((room.gate && room.gate.clues) || []).every((id) => p.found[id]);
  }
  function roomCleared(room) { return roomClearedIn(state.stage, room); }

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
    if (!room.puzzle) {
      const g = gateState(room);
      fab.classList.toggle("locked", !g.ready);
      fab.classList.toggle("solved", g.ready);
      $("puzzleFabText").textContent = g.ready ? "다음 방으로" : `단서 ${g.total - g.missing.length}/${g.total}`;
      fab.setAttribute("aria-label", g.ready ? "이 방의 단서를 모두 확인했습니다 · 오른쪽 화살표로 다음 방" : `현장 단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인`);
      fab.hidden = false;
      return;
    }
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

    /* 라벨은 버튼을 다 놓은 뒤에 정한다. 라벨이 다른 물건의 버튼을 덮으면,
       라벨을 누를 때(라벨은 클릭을 통과시킨다) 그 아래 물건이 열려 엉뚱한 단서가 나온다.
       앞서 놓은 라벨도 장애물로 넣어 라벨끼리 겹치지 않게 하고, 네 자리가 모두 막히면
       네 자리 각각을 ±36px 안에서 밀어(오프셋) 가장 덜 겹치는 자리로 겹침 0을 노린다. */
    const takenLabels = [];
    placed.forEach((it) => {
      const { btn, x: nx, y: ny, w, h, tagW, tagH } = it;
      const tag = it.tag;
      if (tag) { tag.style.marginLeft = "0px"; tag.style.marginTop = "0px"; }
      if (!tagW || !tagH) { btn.classList.remove("tag-up", "tag-right", "tag-left"); return; }
      const others = [];
      placed.forEach((o) => {
        if (o === it) return;
        others.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h });
      });
      const tagObsAll = tagObs.concat(others, takenLabels);
      const marks = ["tag-up", "tag-right", "tag-left"];
      const inView = (r) => r.x >= 2 && r.x + r.w <= W - 2 && r.y >= 2 && r.y + r.h <= H - 2;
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
      const base = [
        { cls: "", x: nx - tagW / 2, y: ny + h / 2 + 8 },
        { cls: "tag-up", x: nx - tagW / 2, y: ny - h / 2 - 8 - tagH },
        /* 좌우 라벨은 버튼 가장자리(1px) 바깥으로 한 칸 더 붙어 실제 위치가 계산값보다 1px 바깥이다 —
           그 1px을 반영하지 않으면 버튼·화살표와 1px 걸친 자리를 0으로 잘못 재어 고르는 일이 생긴다 */
        { cls: "tag-right", x: nx + w / 2 + 9, y: ny - tagH / 2 },
        { cls: "tag-left", x: nx - w / 2 - 9 - tagW, y: ny - tagH / 2 }
      ];
      let pick = null;
      const consider = (cls, x, y, dx, dy) => {
        const r = { x: x + dx, y: y + dy, w: tagW, h: tagH };
        if (!inView(r)) return;
        const a = area(r);
        const d = Math.abs(dx) + Math.abs(dy);
        if (!pick || a < pick.a - 0.5 || (Math.abs(a - pick.a) <= 0.5 && d < pick.d)) pick = { cls, dx, dy, r, a, d };
      };
      base.forEach((c) => consider(c.cls, c.x, c.y, 0, 0));
      /* 네 자리가 모두 막히면 네 자리 각각을 밀어 본다 — 한 자리만 밀던 이전 방식은 다른 자리가
         더 나은 자리를 놓쳤다(568×320 s2r1 '뒤집힌 활자면'·'12년 전 견습생의 계산' 라벨 552px² 겹침). */
      if (!pick || pick.a > 0) {
        const shifts = [3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18, 21, -21, 24, -24, 27, -27, 30, -30, 33, -33, 36, -36];
        base.forEach((c) => shifts.forEach((s) => {
          consider(c.cls, c.x, c.y, s, 0);
          consider(c.cls, c.x, c.y, 0, s);
        }));
        /* 두 축을 함께 미는 모서리 자리도 본다 */
        shifts.forEach((sx) => shifts.forEach((sy) => {
          if (Math.abs(sx) !== Math.abs(sy)) return;
          base.forEach((c) => consider(c.cls, c.x, c.y, sx, sy));
        }));
      }
      if (!pick) {
        const r = { x: nx - tagW / 2, y: ny + h / 2 + 8, w: tagW, h: tagH };
        pick = { cls: "", dx: 0, dy: 0, r, a: area(r), d: 0 };
      }
      const offX = pick.dx, offY = pick.dy;
      marks.forEach((m) => btn.classList.toggle(m, m === pick.cls));
      if (tag) { tag.style.marginLeft = offX + "px"; tag.style.marginTop = offY + "px"; }
      takenLabels.push(pick.r);
    });

    /* 실제 CSS 배치(가장자리·변형·폰트 폭) 기준으로 한 번 더 확인한다 — 모델과 실제 사각형이 몇 px
       어긋나 라벨이 옆 라벨·버튼을 조금 덮는 경우를 margin 보정으로 마무리한다.
       재는 동안에는 라벨 transform 전환을 꺼 둔다 — 전환 중간 위치가 재지면 보정이 어긋난다. */
    placed.forEach((it) => { if (it.tag) it.tag.style.transition = "none"; });
    const solidBtn = placed.map((p) => { const r = p.btn.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; });
    const fixedObs = tagObs.concat(solidBtn);
    const settled = [];
    placed.forEach((it) => {
      const tag = it.tag;
      if (!tag || !it.tagW) return;
      const rectNow = () => { const r = tag.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
      const curX = parseFloat(tag.style.marginLeft) || 0, curY = parseFloat(tag.style.marginTop) || 0;
      const score = (r) => {
        if (r.x < 2 || r.x + r.w > W - 2 || r.y < 2 || r.y + r.h > H - 2) return 1e9;
        let sum = 0;
        const all = fixedObs.concat(settled);
        for (let i = 0; i < all.length; i++) {
          const o = all[i];
          const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
          const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
          if (ox > 0 && oy > 0) sum += ox * oy;
        }
        return sum;
      };
      const a0 = score(rectNow());
      if (a0 > 0) {
        let best = { dx: 0, dy: 0, a: a0, d: 0 };
        for (let dy = -28; dy <= 28; dy += 4) {
          for (let dx = -28; dx <= 28; dx += 4) {
            if (!dx && !dy) continue;
            tag.style.marginLeft = (curX + dx) + "px"; tag.style.marginTop = (curY + dy) + "px";
            const a = score(rectNow()), d = Math.abs(dx) + Math.abs(dy);
            if (a < best.a || (a === best.a && d < best.d)) best = { dx, dy, a, d };
          }
        }
        tag.style.marginLeft = (curX + best.dx) + "px"; tag.style.marginTop = (curY + best.dy) + "px";
      }
      settled.push(rectNow());
    });
    requestAnimationFrame(() => {
      placed.forEach((it) => { if (it.tag) it.tag.style.transition = ""; });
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
     대사가 겹쳐 교체되거나 해설로 이어지는 onDone이 사라지지 않게.
     포인터는 CSS(.stage.dlg-locked)가 막고, 키보드·보조기기·프로그램 클릭 경로는 이 가드가 막는다. */
  function dialogueOpen() { return !$("dialogue").classList.contains("hidden"); }

  function onHotspot(room, h, btn) {
    if (tr.busy) return;   /* 방 전환 중에는 물건을 열지 않는다 */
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
    if (!room.puzzle) updateNav();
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
    const canGo = !!(nextRoom && roomCleared(room));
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
    if (tr.busy) return;   /* 방 전환 중에는 화살표·키로 방을 넘기지 않는다 */
    /* 대사가 떠 있는 동안에는 화살표로 방을 넘기지도, 대사를 넘기지도 않는다 */
    if (dialogueOpen()) return;
    const idx = prog().room;
    const target = idx + delta;
    if (target < 0 || target >= stageData().rooms.length) return;
    if (delta > 0 && !roomCleared(currentRoom())) {
      Sound.sfx.wrong();
      toast(currentRoom().puzzle ? "아직 이 방의 봉인이 열리지 않았다." : "아직 이 방의 단서를 다 보지 않았다.", "warn");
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
  /* ───────────────────────── 오답 뒤 커서 복귀 ───────────────────────── */
  /* 오답이면 그 칸, 빈칸이면 첫 빈칸으로 커서를 돌려준다 — 손으로 다시 찾지 않게.
     근호·유리화·± 칸은 여러 입력으로 나뉘어 있으므로 묶음의 첫 칸을 잡는다. */
  function fieldInput(container, key) {
    if (!container) return null;
    let el = key ? container.querySelector(`input[data-key="${key}"]`) : null;
    if (!el && key) {
      const g = container.querySelector(`[data-rad="${key}"]`);
      if (g) el = g.querySelector('input[data-part="c"]') || g.querySelector("input");
    }
    if (!el && key) {
      const g = container.querySelector(`[data-pm="${key}"]`);
      if (g) el = g.querySelector('input[data-part="n"]') || g.querySelector("input");
    }
    if (!el) el = container.querySelector("input:not([type=checkbox]):not([type=hidden])");
    return el;
  }
  function focusTo(container, key) {
    const el = fieldInput(container, key);
    if (!el) return;
    /* 손가락으로 풀던 사람에게 가상 키보드를 저절로 띄우지 않는다 — 키보드로 친 뒤(Enter)에는 그대로 복귀 */
    if (touchPrimary() && !kbMode && isTextEntry(el)) return;
    try { el.focus({ preventScroll: true }); if (el.select) el.select(); }
    catch (e) { try { el.focus(); } catch (e2) {} }
  }
  function focusEmptyField(container, fields, vals) {
    const f = fields.find((x) => (vals[x.key] || "") === "");
    focusTo(container, f ? f.key : null);
  }
  function focusWrongField(container, fields, vals, ok) {
    const f = fields.find((x) => !ok(x, vals[x.key]));
    focusTo(container, f ? f.key : null);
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
      clearTimeout(pendingLockTimer);
      pendingLockTimer = setTimeout(() => {
        pendingLockTimer = null;
        if (!$("puzzleModal").classList.contains("open")) return;   /* 그사이 퍼즐을 닫았으면 잠그지 않는다 */
        lockBriefly($("puzzleBody"));
      }, 1500);
    }
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return;   /* 방 전환 중에는 장치를 열지 않는다 */
    /* 대사가 떠 있으면 장치를 열지 않는다 */
    if (dialogueOpen()) return;
    const _pbody = $("puzzleBody");
    if (_pbody) _pbody.dataset.openedAt = String(Date.now());
    if (!room.puzzle) {
      const g = gateState(room);
      if (g.ready) {
        toast("이 방의 단서를 다 봤다 · 오른쪽 화살표로 다음 방");
        say([{ who: "hangyeol", text: "여긴 다 봤어. 오른쪽 화살표로 다음 방에 가." }]);
      } else {
        Sound.sfx.wrong();
        toast(`아직 살펴보지 않은 곳 · ${g.missing.length}곳`, "warn");
        renderHotspots(room);
        say(room.gate && room.gate.nudge && room.gate.nudge.length
          ? room.gate.nudge
          : [{ who: "hangyeol", text: "아직 주변을 다 살펴보지 않았어. 단서부터 확인해." }]);
      }
      updateFab(room);
      return;
    }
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
        : [{ who: "hangyeol", text: "아직 주변을 다 살펴보지 않았어. 단서부터 확인해." }]);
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
    if (prog().stepAt) delete prog().stepAt[room.id];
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
    const gen = pzGen;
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
          setTimeout(() => { if (gen === pzGen) done(); }, 520);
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
    if (list.some((f) => f.kind === "rat")) {
      el.textContent = "분자 계수 · 근호 안 · 분모를 차례로 적으세요 (√3/3은 1 · 3 · 3) · 한 칸에 √3/3 · 2루트2로 적어도 됩니다 · 근호가 없으면 근호 안을 비웁니다";
    } else if (list.some((f) => f.kind === "rad")) {
      el.textContent = "계수와 근호 안을 나눠 적으세요 (6√2는 6 · 2) · 6√2 · 6루트2 · 6sqrt(2)처럼 한 칸에 적어도 됩니다 · 근호가 없으면 근호 안을 비웁니다";
    } else if (list.some((f) => f.kind === "pm")) {
      el.textContent = "두 개면 ±를 체크하고 수를 적으세요 · 한 개면 체크하지 않습니다 · 단위는 빼고 숫자만";
    } else if (list.some((f) => f.kind === "ratio")) {
      el.textContent = "비는 4:9처럼 적으세요 (4：9 · 4대9 · 4 : 9도 같은 비) · 숫자만, 단위는 빼고 적습니다";
    } else {
      el.textContent = "숫자만 적으세요 (cm 같은 단위는 빼고) · 분수 5/2, 소수 2.5, 띄어쓰기·전각 숫자도 그대로 읽습니다";
    }
    return el;
  }
  /* 근호 두 칸 — 계수 · 근호 안 (유리화는 분모 한 칸 더) */
  function radField(f) {
    const wrap = document.createElement("div");
    wrap.className = "field rad-field";
    wrap.innerHTML = `<span>${esc(f.label)}</span>`;
    const group = document.createElement("div");
    group.className = "rad-group" + (f.kind === "rat" ? " rat" : "");
    group.dataset.rad = f.key;
    group.dataset.kind = f.kind;
    const mk = (part, cap, ph, aria) => {
      const cell = document.createElement("span");
      cell.className = "rad-cell";
      const i = document.createElement("input");
      i.type = "text";
      i.inputMode = "text";
      i.autocomplete = "off";
      i.spellcheck = false;
      i.dataset.part = part;
      i.placeholder = ph;
      i.maxLength = 8;
      i.setAttribute("aria-label", aria);
      i.addEventListener("input", () => {
        /* 한글 '루트'를 지우면 '3루트2'가 '32'로 조용히 바뀐다 — 안내문이 약속한 표기를 살린다 */
        i.value = toHalfWidth(i.value).replace(/[^0-9.\-√\/()a-zA-Z가-힣]/g, "");
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      cell.appendChild(i);
      const em = document.createElement("em");
      em.textContent = cap;
      cell.appendChild(em);
      return cell;
    };
    group.appendChild(mk("c", f.kind === "rat" ? "분자" : "계수", f.kind === "rat" ? "1" : "6", `${f.label} 계수`));
    group.insertAdjacentHTML("beforeend", '<span class="rad-sign" aria-hidden="true">√</span>');
    group.appendChild(mk("r", "근호 안", "2", `${f.label} 근호 안 (없으면 비움)`));
    if (f.kind === "rat") {
      group.insertAdjacentHTML("beforeend", '<span class="rad-sign" aria-hidden="true">/</span>');
      group.appendChild(mk("d", "분모", "3", `${f.label} 분모`));
    }
    wrap.appendChild(group);
    return wrap;
  }
  /* ± 두 개 — 체크 + 수 */
  function pmField(f) {
    const wrap = document.createElement("div");
    wrap.className = "field pm-field";
    wrap.innerHTML = `<span>${esc(f.label)}</span>`;
    const group = document.createElement("div");
    group.className = "pm-group";
    group.dataset.pm = f.key;
    group.innerHTML = `<span class="pm-cell"><label class="pm-check"><input type="checkbox" data-part="pm"><span>± 두 개</span></label><em>두 개면 체크</em></span>`;
    const i = document.createElement("input");
    i.type = "text";
    i.inputMode = "decimal";
    i.autocomplete = "off";
    i.spellcheck = false;
    i.dataset.part = "n";
    i.placeholder = "5";
    i.maxLength = 6;
    i.setAttribute("aria-label", `${f.label}의 값`);
    i.addEventListener("input", () => {
      i.value = toHalfWidth(i.value).replace(/[^0-9.\-±]/g, "");
      const fb = document.querySelector("#puzzleBody .fb");
      if (fb) fb.remove();
    });
    const cell = document.createElement("span");
    cell.className = "pm-cell num";
    cell.appendChild(i);
    const em = document.createElement("em");
    em.textContent = "수";
    cell.appendChild(em);
    group.appendChild(cell);
    wrap.appendChild(group);
    return wrap;
  }
  function buildFields(container, fields, decimalAllowed = true) {
    const grid = document.createElement("div");
    grid.className = "field-grid";
    fields.forEach((f) => {
      if (f.kind === "rad" || f.kind === "rat") { grid.appendChild(radField(f)); return; }
      if (f.kind === "pm") { grid.appendChild(pmField(f)); return; }
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span>${esc(f.label)}</span>`;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = f.kind === "pair" || f.kind === "ratio" ? "text" : f.decimal || decimalAllowed ? "decimal" : "numeric";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = f.width || (f.kind === "pair" ? 14 : f.kind === "ratio" ? 9 : 6);
      input.placeholder = f.example || (f.kind === "pair" ? "예: (2, 1)" : f.kind === "ratio" ? "예: 1:2" : "?".repeat(Math.min(4, f.width || 3)));
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        const half = toHalfWidth(input.value);
        input.value = f.kind === "pair"
          ? half.replace(/[^0-9.,()=xXyY\s\/\-]/g, "")
          : f.kind === "ratio"
            ? half.replace(/[^0-9:：∶대\s\/]/g, "")
            : half.replace(f.decimal || decimalAllowed ? /[^0-9.\/\-±]/g : /[^0-9\/\-±]/g, "");
        const fb = document.querySelector("#puzzleBody .fb");
        if (fb) fb.remove();
      });
      wrap.appendChild(input);
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    /* 근호·유리화·± 칸에서도 Enter로 검산한다 — 숫자 칸만 되던 것을 맞춘다.
       (휴대폰 자판의 '다음/완료'를 눌러도 같은 곳으로 간다) */
    /* Enter 제출은 여기 한 곳에서만 건다 — 예전에는 숫자 칸에 따로 Enter 핸들러가 하나 더 붙어
       한 번 누를 때 검산하기가 두 번 눌렸다(오답이 2회로 세어져 두 번째 오답에 3연속 잠금). */
    grid.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const btn = container.querySelector(".puzzle-actions .btn-primary");
        if (btn && !btn.disabled) btn.click();
      });
    });
    if (fields.length && !container.querySelector(".input-guide")) container.appendChild(inputGuide(fields));
    return grid;
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => { out[i.dataset.key] = i.value.trim(); });
    /* 근호·유리화 두 칸 — 한 칸에 식을 적었으면 그대로 쓴다 */
    container.querySelectorAll("[data-rad]").forEach((g) => {
      const key = g.dataset.rad;
      const kind = g.dataset.kind;
      const part = (p) => { const i = g.querySelector(`input[data-part="${p}"]`); return i ? toHalfWidth(i.value).trim() : ""; };
      const c = part("c"), r = part("r"), d = part("d");
      let v = "";
      if (c && /√|루트|root|sqrt/i.test(c)) v = c;
      else if (c || r) v = c + (r ? "√" + r : "");
      if (kind === "rat" && v) {
        const alreadyFraction = c.indexOf("/") >= 0 && !d;
        if (!alreadyFraction) v += "/" + (d || "1");
      }
      out[key] = v;
    });
    container.querySelectorAll("[data-pm]").forEach((g) => {
      const key = g.dataset.pm;
      const box = g.querySelector('input[data-part="pm"]');
      const n = g.querySelector('input[data-part="n"]');
      const num = n ? toHalfWidth(n.value).trim() : "";
      out[key] = num ? ((box && box.checked ? "±" : "") + num) : "";
    });
    return out;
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
  /* ── 근호 표기 — 6√2 · 6루트2 · 6root2 · 6sqrt(2) · √2 · 4 ──
     두 칸(계수·근호 안)으로 받는 것이 기본이고, 한 칸에 적은 식도 같은 값이면 통과한다. */
  function normExpr(raw) {
    return toHalfWidth(raw).trim().toLowerCase()
      .replace(/\s+/g, "")
      .replace(/루트|root|sqrt/g, "√")
      .replace(/[()]/g, "")
      .replace(/[−–—‒﹣]/g, "-");
  }
  function parseRadical(raw) {
    const t = normExpr(raw);
    if (!t) return null;
    const m = t.match(/^(-?\d*(?:\.\d+)?)√(\d+(?:\.\d+)?)$/);
    if (m) {
      const cs = m[1];
      const c = cs === "" || cs === "+" ? 1 : cs === "-" ? -1 : Number(cs);
      const r = Number(m[2]);
      if (!isFinite(c) || !isFinite(r) || r <= 0) return null;
      return { c, r };
    }
    if (/^-?\d+(?:\.\d+)?$/.test(t)) return { c: Number(t), r: null };
    return null;
  }
  function radEq(value, answer) {
    const got = value && typeof value === "object" ? value : parseRadical(value);
    const want = answer && typeof answer === "object" ? answer : parseRadical(answer);
    if (got && want) {
      return numEq(got.c, want.c) && ((got.r == null && want.r == null) || (got.r != null && want.r != null && numEq(got.r, want.r)));
    }
    return normExpr(value) === normExpr(answer);
  }
  /* 유리화 — 분자 a√b / 분모 c */
  function parseRational(raw) {
    let t = normExpr(raw);
    if (!t) return null;
    let d = 1;
    const m = t.match(/^(.*)\/(\d+(?:\.\d+)?)$/);
    if (m) { d = Number(m[2]); t = m[1]; if (!d) return null; }
    const rad = parseRadical(t);
    if (!rad) return null;
    return { c: rad.c, r: rad.r, d };
  }
  function ratEq(value, answer) {
    const got = value && typeof value === "object" ? value : parseRational(value);
    const want = answer && typeof answer === "object" ? answer : parseRational(answer);
    if (got && want) {
      const left = got.c * (got.r == null ? 1 : Math.sqrt(got.r)) / got.d;
      const right = want.c * (want.r == null ? 1 : Math.sqrt(want.r)) / want.d;
      return Math.abs(left - right) < 1e-9;
    }
    return normExpr(value) === normExpr(answer);
  }
  /* ± — 체크와 수가 모두 맞아야 정답 */
  function pmEq(value, answer) {
    const norm = (s) => normExpr(s).replace(/\+/g, "")
      .replace(/플러스마이너스/g, "±").replace(/±-/g, "±");
    return norm(value) === norm(answer);
  }
  function fieldOk(f, value) {
    if (f.kind === "pair") return pairEq(value, f.answer);
    if (f.kind === "ratio") return ratioEq(value, f.answer);
    if (f.kind === "rad") return radEq(value, f.answer);
    if (f.kind === "rat") return ratEq(value, f.answer);
    if (f.kind === "pm") return pmEq(value, f.answer);
    return numEq(value, f.answer);
  }
  function trapFor(f, value) {
    if (!f.traps) return null;
    for (const k of Object.keys(f.traps)) {
      if (f.kind === "pair") {
        if (pairEq(value, k)) return f.traps[k];
      } else if (f.kind === "ratio") {
        if (ratioEq(value, k)) return f.traps[k];
      } else if (f.kind === "rad") {
        if (radEq(value, k)) return f.traps[k];
      } else if (f.kind === "rat") {
        if (ratEq(value, k)) return f.traps[k];
      } else if (f.kind === "pm") {
        if (pmEq(value, k)) return f.traps[k];
      } else if (numEq(value, k) || (normExpr(value) !== "" && normExpr(value) === normExpr(k))) {
        /* '±5'처럼 수로 읽히지 않는 표기도 함정 문구로 받아 준다 —
           예전에는 필터가 ±를 지워 '5'로 통과해, √25의 오개념이 그냥 넘어갔다. */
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
    const actions = document.createElement("div");
    actions.className = "puzzle-actions";
    const btn = submitButton("검산하기");
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        setFeedback(body, "hangyeol", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
        Sound.sfx.wrong(); focusEmptyField(body, pz.fields, vals); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) {
        markWrong(room); recordTrap(room, trap.who, trap.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, trap.who, trap.text);
        focusWrongField(body, pz.fields, vals, fieldOk);
        return;
      }
      const allRight = pz.fields.every((f) => fieldOk(f, vals[f.key]));
      if (!allRight) {
        markWrong(room);
        const w = pz.wrong || { who: "hangyeol", text: "…잠깐. 다시 세어 봐." };
        recordTrap(room, w.who, w.text);
        Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text);
        focusWrongField(body, pz.fields, vals, fieldOk);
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
        setFeedback(body, "hangyeol", "빈칸이 있어. 폭과 칸 수를 먼저 적어.");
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
        const w = pz.wrong || { who: "hangyeol", text: "숫자를 다시 세." };
        recordTrap(room, w.who, w.text); Sound.sfx.wrong(); shakeCard(); setFeedback(body, w.who, w.text); return;
      }
      if (!picked) {
        setFeedback(body, "hangyeol", "가장 높은 계급을 아직 고르지 않았어. 막대를 눌러 확인하고 골라.");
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
        setFeedback(body, "hangyeol", "세 문 모두 답을 넣어야 해. 하나씩.");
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
        const w = pz.wrong || { who: "hangyeol", text: "…잠깐. 문마다 묻는 게 달라." };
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
        setFeedback(body, "hangyeol", "1번부터 6번까지야. 시간대 순서대로야.");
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
          if (!fb) fb = { who: "hangyeol", text: "190 ÷ 1,000이 0.09가 되려면, 도수는 90이어야 해." };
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
        const allOk = pz.fields.every((f) => fieldOk(f, vals[f.key]));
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
        setFeedback(body, "hangyeol", "0과 0에 가까운 수는 달라. 1은 0이 아니야.");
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
        setFeedback(body, "hangyeol", "평균부터. 2, 4, 6, 8을 전부 더해.");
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

  /* 연속 오답 잠금 */
  function resetStreak(room) {
    const p = prog();
    p.wrongStreak = p.wrongStreak || {};
    p.wrongStreak[room.id] = 0;
    /* 정답·고친 답을 낸 뒤에는 예약된 연속 오답 잠금을 취소한다 — 풀이를 마친 순간 잠금 덮개가 뜨지 않게 */
    clearTimeout(pendingLockTimer); pendingLockTimer = null;
  }
  function lockBriefly(bodyEl) {
    if (!bodyEl || !bodyEl.isConnected) return;
    if (!$("puzzleModal").classList.contains("open")) return;   /* 닫힌 시트·방 화면에는 잠금판을 남기지 않는다 */
    if (document.querySelector(".pz-lock")) return;
    const wrap = document.createElement("div");
    wrap.className = "pz-lock";
    wrap.innerHTML = `<div class="pz-lock-box"><b>잠깐 멈춘다</b>
      <span>같은 자리에서 세 번 틀렸어. <em>3</em>초 뒤에 다시 열린다.</span></div>`;
    bodyEl.appendChild(wrap);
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
    const gen = ++pzGen;   /* 이 시트의 세대 — 닫히면 예약된 단계 넘김을 버린다 */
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
    /* 지난번에 멈춘 단계가 있으면 거기서 이어 연다 (Esc·실수로 닫아도 처음부터가 아니다) */
    const kept = (prog().stepAt || {})[room.id] || 0;
    if (kept > 0 && kept < steps.length) idx = kept;
    function keepStep(n) {
      prog().stepAt = prog().stepAt || {};
      prog().stepAt[room.id] = n;
      save();
    }
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) { d.classList.remove("now"); d.classList.add(ok ? "ok" : "now"); }
    }
    function fail(w) {
      /* 선택지의 오답 문구는 feedback, 함정 표의 문구는 text 에 있다 */
      const msgText = w && (w.feedback || w.text);
      const msg = msgText ? { who: (w.who || "hangyeol"), text: msgText }
        : (pz.wrong || { who: "hangyeol", text: "다시 봐." });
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
      keepStep(idx >= steps.length ? 0 : idx);
      setTimeout(() => { if (gen === pzGen) renderStep(); }, ms || 420);
    }
    /* 새 단계에서 키보드 초점을 받을 자리 — 앞 단계 버튼이 사라지며 초점이 body로 튀지 않게 */
    function focusStepStart(step) {
      const sel = {
        choice: ".opt-list .opt",
        line: ".opt-list .opt",
        fields: "input[data-key], [data-rad] input, [data-pm] input",
        pm: "[data-pm] input[data-part=\"n\"], [data-pm] input",
        roof: ".rf-ctl .si-btn:not([disabled])",
        fold: "[data-act=\"fold\"]:not([disabled]), .fd-line",
        dial: ".dl-ctl .si-btn:not([disabled])",
      }[step.type] || "";
      const el = (sel && stepWrap.querySelector(sel)) || stepWrap.querySelector("input, button:not([disabled])");
      if (!el || el.disabled) return;
      try { el.focus({ preventScroll: true }); } catch (e) {}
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
          if (i < idx) { d.classList.remove("now"); d.classList.add("ok"); }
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
        roof: stepRoof,
        fold: stepFold,
        dial: stepDial,
        pm: stepPm,
      }[step.type];
      if (!fn) { stepWrap.innerHTML = "<p>이 검산은 아직 준비되지 않았습니다.</p>"; return; }
      fn(step);
      if (kbMode) focusStepStart(step);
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
          setFeedback(body, "hangyeol", "빈칸이 있어. 모든 칸을 채워야 검산할 수 있어.");
          Sound.sfx.wrong();
          focusEmptyField(stepWrap, step.fields, vals);
          return;
        }
        const trap = findTrap(step.fields, vals);
        if (trap) { fail(trap); focusWrongField(stepWrap, step.fields, vals, fieldOk); return; }
        if (!step.fields.every((f) => fieldOk(f, vals[f.key]))) {
          fail(step.wrong);
          focusWrongField(stepWrap, step.fields, vals, fieldOk);
          return;
        }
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
        if (!raw) { setFeedback(body, "hangyeol", "x와 부등호를 함께 적어라. 예: x>1."); Sound.sfx.wrong(); return; }
        const got = parseIneq(raw);
        if (!got) {
          setFeedback(body, "hangyeol", "그 형태는 읽을 수 없다. 'x'와 부등호, 수를 함께 적어라. 예: x>1.");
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
          fail({ who: "hangyeol", text: wantFilled
            ? "경계를 포함해야 한다. '크거나 같다', '작거나 같다'면 채운 점이다."
            : "경계를 포함하지 않는다. '크다', '작다'면 빈 점이다." });
          return;
        }
        if (numEq(st.v, want.v) && st.dir !== wantDir) {
          fail({ who: "hangyeol", text: "방향이 반대다. 3보다 큰 수가 해인가, 작은 수가 해인가." });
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
          setFeedback(body, "hangyeol", "아직 아무것도 칠하지 않았다.");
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
        if (!picked.has(top)) { fail({ who: "hangyeol", text: `경계 ${top}을 포함해야 한다. ${top}을 넣으면 참이다.` }); return; }
        const over = [...picked].find((v) => v > top);
        if (over != null) { fail({ who: "hangyeol", text: `${over}는 해가 아니다. 식에 넣어 보면 넘는다.` }); return; }
        const miss = targets.find((v) => !picked.has(v));
        if (miss != null) { fail({ who: "hangyeol", text: `${miss}가 빠졌다. ${miss}도 해다.` }); return; }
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
        if (st.a !== 1) { fail({ who: "hangyeol", text: "x의 계수가 아직 1이 아니다. 나누거나 뒤집어서 1로 만들어라." }); return; }
        if (st.op === want.op && !numEq(st.b, want.b)) { fail({ who: "hangyeol", text: "부호가 틀렸다. 양변의 부호를 함께 바꿔라." }); return; }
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
        if (step.done) setFeedback(body, step.done.who || 'hangyeol', step.done.text || '두 규칙을 다 지켰다.');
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
        fail(step.soft || step.wrong || { who: 'hangyeol', text: '한 규칙만 지켰어. 둘 다 지켜야 해.' });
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
          if (step.combineWrong) setFeedback(body, step.combineWrong.who || 'hangyeol', step.combineWrong.text);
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
            setFeedback(body, 'hangyeol', '순서쌍으로 적어라. 예: (4, 2).');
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
          setTimeout(() => next(600), 1500);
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
      let k = 1;
      const filled = new Set();
      const wrap = document.createElement("div");
      wrap.className = "sg-gadget";
      stepWrap.appendChild(wrap);

      const dial = document.createElement("div");
      dial.className = "sg-dial";
      dial.innerHTML = `<span class="sg-cap">확대 손잡이</span>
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
      q.textContent = step.prompt || "늘어난 종이를 타일로 모두 덮어 세세요.";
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
          fail(step.scaleWrong || { who: "hangyeol", text: `손잡이가 ${k}배다. ${target}배로 맞춰야 이 방의 종이가 된다.` });
          return;
        }
        const total = sw * sh * k * k;
        if (!filled.size) {
          setFeedback(body, "hangyeol", "아직 아무것도 세지 않았다. 종이를 타일로 덮어라.");
          Sound.sfx.wrong();
          return;
        }
        if (filled.size !== total) {
          fail(step.wrong || { who: "hangyeol", text: "아직 다 세지 않았다. 종이 전체를 덮어야 한다." });
          return;
        }
        btn.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
        next(560);
      });
      paint();
    }

    /* ── 피타고라스 타일 저울 — 두 변의 제곱과 빗변의 제곱을 맞춘다 ── */
    function stepTiles(step) {
      const a = step.a || 3, b = step.b || 4;
      const maxC = step.maxC || Math.max(a, b) + 6;
      let c = Math.max(1, Math.round((a + b) / 2));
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
          <span class="pt-state">${cc === sum ? "수평 · 두 넓이가 같다" : cc < sum ? "오른쪽이 가볍다 · c를 키워라" : "오른쪽이 무겁다 · c를 줄여라"}</span>`;
        if (document.activeElement !== cInput && cInput.value !== String(c)) cInput.value = String(c);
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
      cInput.addEventListener("input", () => { cInput.value = cInput.value.replace(/[^0-9]/g, ""); });
      cInput.addEventListener("change", () => { if (cInput.value !== "") setC(Number(cInput.value)); });
      cInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); if (cInput.value !== "") { setC(Number(cInput.value)); cInput.blur(); } }
      });
      btn.addEventListener("click", () => {
        if (c === step.c && c * c === sum) {
          btn.disabled = true;
          Sound.sfx.pickup();
          if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
          next(560);
          return;
        }
        if (c === a + b) {
          fail({ who: "hangyeol", text: `${a}와 ${b}를 그냥 더했다. 저울은 길이가 아니라 넓이를 잰다. 각각 제곱해서 더해라.` });
          return;
        }
        if (c * c < sum) {
          fail({ who: "hangyeol", text: `c² = ${c * c}은 ${a * a} + ${b * b} = ${sum}보다 작다. 오른쪽이 가볍다.` });
          return;
        }
        fail(step.wrong || { who: "hangyeol", text: `c² = ${c * c}은 ${sum}보다 크다. 오른쪽이 무겁다.` });
      });
      paint();
    }

    /* ── ± 두 개 — 제곱근 전체를 받는다 ── */
    function stepPm(step) {
      const f = { key: "v", kind: "pm", label: step.prompt || "제곱근" };
      buildFields(stepWrap, [f]);
      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("검산하기");
      actions.appendChild(btn);
      stepWrap.appendChild(actions);
      btn.addEventListener("click", () => {
        const vals = readFields(stepWrap);
        const v = vals.v || "";
        if (!v) {
          setFeedback(body, "hangyeol", "수를 적어야 해. 두 개면 ±를 체크해.");
          Sound.sfx.wrong();
          focusTo(stepWrap, "v");
          return;
        }
        if (!pmEq(v, step.answer)) {
          setTimeout(() => focusTo(stepWrap, "v"), 60);
          let t = null;
          if (step.traps) {
            for (const k of Object.keys(step.traps)) { if (pmEq(v, k)) { t = step.traps[k]; break; } }
          }
          fail(t || step.wrong || { who: "hangyeol", text: "개수를 다시 봐. 두 개인지 하나인지." }, "v");
          return;
        }
        btn.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
        next(520);
      });
    }

    /* ── 지붕 활자 띠 — 근호의 윗줄이 어디까지 덮는지 손으로 민다 ── */
    function stepRoof(step) {
      const tokens = (step.tokens || ["16", "+", "9"]).slice();
      let extent = 1;
      const wrap = document.createElement("div");
      wrap.className = "rf-gadget";
      stepWrap.appendChild(wrap);

      const paper = document.createElement("div");
      paper.className = "rf-paper";
      paper.setAttribute("role", "group");
      paper.setAttribute("aria-label", "새김 벽의 줄 · 낱자를 눌러 덮개 돌의 범위를 정합니다");
      wrap.appendChild(paper);

      const ctl = document.createElement("div");
      ctl.className = "rf-ctl";
      ctl.innerHTML = `<button type="button" class="si-btn" data-d="-1" aria-label="덮개 돌 좁히기">◀</button>
        <span class="sg-cap">덮개 돌</span>
        <button type="button" class="si-btn" data-d="1" aria-label="덮개 돌 넓히기">▶</button>`;
      wrap.appendChild(ctl);

      const read = document.createElement("div");
      read.className = "rf-read";
      wrap.appendChild(read);

      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = step.prompt || "덮개 돌을 밀어 근호의 범위를 정하세요.";
      wrap.appendChild(q);

      const actions = document.createElement("div");
      actions.className = "puzzle-actions";
      const btn = submitButton("이 덮개 돌로 검산");
      actions.appendChild(btn);
      wrap.appendChild(actions);

      function evalTokens(ts) {
        let v = 0, sign = 1, seen = false;
        ts.forEach((t) => {
          if (t === "+") { sign = 1; return; }
          if (t === "−" || t === "-") { sign = -1; return; }
          const n = Number(t);
          if (isFinite(n)) { v += sign * n; seen = true; }
        });
        return seen ? v : null;
      }
      function paint() {
        /* 낱자를 눌러 다시 그릴 때도 초점을 같은 낱자에 돌려둔다 — 키보드로 ◀▶·낱자를 이어 조작하게 */
        const focusIdx = paper.contains(document.activeElement) && document.activeElement.dataset
          && document.activeElement.dataset.i != null ? document.activeElement.dataset.i : null;
        paper.innerHTML = `<span class="rf-sqrt" aria-hidden="true">√</span>`;
        const cover = document.createElement("span");
        cover.className = "rf-cover";
        const restWrap = document.createElement("span");
        restWrap.className = "rf-rest";
        paper.appendChild(cover);
        paper.appendChild(restWrap);
        tokens.forEach((t, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "rf-tok" + (Number.isFinite(Number(t)) ? " num" : " op");
          b.dataset.i = i;
          b.textContent = t;
          b.setAttribute("aria-label", `덮개 돌을 ${t}까지 덮기`);
          b.addEventListener("click", () => {
            Sound.sfx.pen();
            extent = i + 1;
            paint();
            const fb = body.querySelector(".fb");
            if (fb) fb.remove();
          });
          (i < extent ? cover : restWrap).appendChild(b);
        });
        const cov = tokens.slice(0, extent);
        const rest = tokens.slice(extent);
        const cv = evalTokens(cov);
        const rv = rest.length ? evalTokens(rest) : null;
        read.innerHTML = `<span class="rf-cap">덮개 돌이 덮은 것</span><b class="rf-expr">${esc(cov.join(" "))}</b>`
          + (cv != null ? `<span class="rf-val">= ${cv}</span>` : "")
          + (rest.length ? `<span class="rf-rest">밖에 남은 것 ${esc(rest.join(" "))}${rv != null ? ` = ${rv}` : ""}</span>` : `<span class="rf-rest ok">남은 것 없음</span>`);
        const leftBtn = ctl.querySelector('[data-d="-1"]');
        const rightBtn = ctl.querySelector('[data-d="1"]');
        leftBtn.disabled = extent <= 1;
        rightBtn.disabled = extent >= tokens.length;
        if (focusIdx != null) {
          const nb = paper.querySelector(`.rf-tok[data-i="${focusIdx}"]`);
          if (nb) nb.focus({ preventScroll: true });
        }
        /* 활자 범위 끝에 닿아 누르던 화살표가 잠기면 초점이 body로 튀므로 남은 조작 자리로 옮긴다 */
        const cur = document.activeElement;
        if (cur && ctl.contains(cur) && cur.disabled) {
          const nb = ctl.querySelector("button:not([disabled])") || btn;
          if (nb && !nb.disabled) { try { nb.focus({ preventScroll: true }); } catch (e) {} }
        }
      }
      ctl.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const d = Number(b.dataset.d);
        const nk = Math.max(1, Math.min(tokens.length, extent + d));
        if (nk === extent) return;
        extent = nk;
        Sound.sfx.lockClick();
        paint();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      });
      btn.addEventListener("click", () => {
        if (extent < tokens.length) {
          fail({ who: "hangyeol", text: step.message || "덮개 돌이 아직 다 덮지 않았어. 덮개 돌을 끝까지 밀어." });
          return;
        }
        btn.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
        next(560);
      });
      paint();
    }

    /* ── 접는 자 — 1×1 정사각형을 접어 대각선을 수직선에 옮긴다 ── */
    function stepFold(step) {
      const wrap = document.createElement("div");
      wrap.className = "fd-gadget";
      stepWrap.appendChild(wrap);
      const root2 = Math.SQRT2;
      let folded = false, laid = false, dot = null;

      wrap.innerHTML = `
        <div class="fd-stage">
          <div class="fd-square" aria-hidden="true"><span class="fd-diag"></span></div>
          <div class="fd-strip" aria-hidden="true"><span class="fd-tip"></span><span class="fd-num">접은 자</span></div>
        </div>
        <div class="fd-ctl">
          <button type="button" class="btn-ghost small" data-act="fold">얼음판을 대각선으로 접기</button>
          <button type="button" class="btn-ghost small" data-act="lay" disabled>자를 수직선에 대기</button>
        </div>
        <div class="fd-line" role="slider" tabindex="0" aria-label="수직선 · 자 끝에 점을 찍습니다" aria-valuemin="0" aria-valuemax="2" aria-valuenow="0">
          <div class="fd-ticks" aria-hidden="true"></div>
          <span class="fd-lbl" style="left:2%">0</span>
          <span class="fd-lbl" style="left:50%">1</span>
          <span class="fd-lbl" style="left:98%">2</span>
          <span class="fd-pencil" aria-hidden="true"></span>
          <span class="fd-laid" aria-hidden="true"></span>
          <span class="fd-dot" aria-hidden="true"></span>
        </div>
        <div class="fd-read">접는 자를 수직선에 대면 자 끝이 어디에 닿는지 보입니다.</div>
        <div class="puzzle-actions"><button type="button" class="btn-primary" data-act="check">이 자리로 정하기</button></div>`;

      const line = wrap.querySelector(".fd-line");
      const ticks = wrap.querySelector(".fd-ticks");
      const strip = wrap.querySelector(".fd-strip");
      const square = wrap.querySelector(".fd-square");
      const dotEl = wrap.querySelector(".fd-dot");
      const laidEl = wrap.querySelector(".fd-laid");
      const read = wrap.querySelector(".fd-read");
      const foldBtn = wrap.querySelector('[data-act="fold"]');
      const layBtn = wrap.querySelector('[data-act="lay"]');

      for (let i = 0; i <= 20; i += 1) {
        const t = document.createElement("span");
        t.className = "fd-tick" + (i % 5 === 0 ? " major" : "");
        t.style.left = (i / 20 * 100) + "%";
        ticks.appendChild(t);
      }
      function valueAt(clientX) {
        const r = line.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, (clientX - r.left - r.width * 0.02) / (r.width * 0.96)));
        return p * 2;
      }
      function paintDot() {
        if (dot == null) { dotEl.classList.remove("on"); line.setAttribute("aria-valuenow", "0"); return; }
        dotEl.style.left = (2 + 96 * (dot / 2)) + "%";
        dotEl.classList.add("on");
        line.setAttribute("aria-valuenow", dot.toFixed(2));
      }
      function place(clientX) {
        if (!folded) {
          setFeedback(body, "hangyeol", "먼저 얼음판을 접어 자를 만들어. 접지 않으면 옮길 길이가 없어.");
          Sound.sfx.wrong();
          wrap.querySelector('[data-act="fold"]').focus();
          return;
        }
        dot = valueAt(clientX);
        Sound.sfx.pen();
        paintDot();
        /* 어디에 찍었는지 말로 돌려준다 — 1.4와 √2는 화면에서 2px 차이라
           글자 없이는 '맞게 찍었는지'를 알 수 없다. 값은 밝히지 않고 방향만. */
        const short2 = Math.SQRT2;
        if (Math.abs(dot - short2) <= 0.04) {
          read.textContent = "자 끝에 맞았어요. 1.4보다 조금 오른쪽, 1과 2 사이 — 이 자리에 점을 찍습니다.";
        } else if (dot < short2) {
          read.textContent = "자 끝보다 왼쪽이에요. 미리 찍힌 1.4 자리로 갔습니다. 자 끝은 그보다 조금 오른쪽이에요.";
        } else {
          read.textContent = "자 끝보다 오른쪽이에요. 접은 자가 닿은 자리로 조금 옮겨 찍어요.";
        }
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      }
      line.addEventListener("pointerdown", (e) => { e.preventDefault(); place(e.clientX); });
      line.addEventListener("keydown", (e) => {
        if (dot == null) dot = 1;   /* 0에 닿은 뒤에도 0 근처에서 이어 움직이게(0이면 1로 되돌리지 않는다) */
        if (e.key === "ArrowLeft") { dot = Math.max(0, dot - 0.02); paintDot(); }
        if (e.key === "ArrowRight") { dot = Math.min(2, dot + 0.02); paintDot(); }
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wrap.querySelector('[data-act="check"]').click(); }
      });
      foldBtn.addEventListener("click", () => {
        if (folded) return;
        folded = true;
        Sound.sfx.paper();
        square.classList.add("folded");
        strip.classList.add("on");
        foldBtn.disabled = true;
        foldBtn.textContent = "접었다 · 대각선이 자가 되었다";
        layBtn.disabled = false;
        read.textContent = "접은 자를 수직선에 대 보세요. 자 끝이 1과 2 사이 어딘가에 닿습니다.";
        /* 키보드로 접었으면 방금 잠긴 접기 버튼 대신 다음 조작(대기)으로 초점을 잇는다 */
        if (kbMode) { try { layBtn.focus({ preventScroll: true }); } catch (e) {} }
      });
      layBtn.addEventListener("click", () => {
        if (!folded || laid) return;
        laid = true;
        Sound.sfx.lockClick();
        laidEl.style.width = (96 * root2 / 2) + "%";
        laidEl.classList.add("on");
        layBtn.disabled = true;
        layBtn.textContent = "자를 댔다";
        read.textContent = "자를 댔다. 자 끝에 점을 찍으세요.";
        /* 키보드로 댔으면 잠긴 대기 버튼 대신 수직선(점 찍기)으로 초점을 잇는다 */
        if (kbMode) { try { line.focus({ preventScroll: true }); } catch (e) {} }
      });
      wrap.querySelector('[data-act="check"]').addEventListener("click", (e) => {
        const btn = e.currentTarget;
        if (!laid) {
          fail({ who: "hangyeol", text: step.wrongFar || "자를 수직선에 대지 않았어. 자 끝이 어디에 닿는지 먼저 봐." });
          return;
        }
        if (dot == null) {
          setFeedback(body, "hangyeol", "아직 점을 안 찍었어. 수직선을 눌러 자 끝에 점을 찍어.");
          Sound.sfx.wrong();
          return;
        }
        if (Math.abs(dot - root2) > 0.12) {
          /* 자를 대고 찍었는데 자리만 틀린 경우 — '대지 않았다'는 wrongFar 문구를 그대로 쓰면
             방금 자를 댄 사람에게 앞뒤가 맞지 않는다. 자리만 다시 보라는 문구를 따로 둔다. */
          fail({ who: "hangyeol", text: step.wrongDot || "자 끝은 거기 없어. 접은 자를 수직선에 대고 다시 봐." });
          return;
        }
        dotEl.classList.add("gold");
        btn.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
        next(620);
      });
    }

    /* ── 금고 다이얼 — 계수 하나만 받는다 ── */
    function stepDial(step) {
      const max = step.max || 9;
      let v = 0;
      const wrap = document.createElement("div");
      wrap.className = "dl-gadget";
      stepWrap.appendChild(wrap);
      wrap.innerHTML = `
        <div class="dl-box">
          <div class="dl-face" aria-live="polite"><span class="dl-num">0</span></div>
          <div class="dl-ctl">
            <button type="button" class="si-btn" data-d="-1" aria-label="번호 줄이기">−</button>
            <button type="button" class="si-btn" data-d="1" aria-label="번호 늘리기">+</button>
          </div>
          <div class="dl-hint">0 ~ ${max}</div>
        </div>
        <div class="dl-read"></div>
        <div class="puzzle-actions"><button type="button" class="btn-primary" data-act="check">다이얼 돌리기</button></div>`;
      const num = wrap.querySelector(".dl-num");
      const read = wrap.querySelector(".dl-read");
      wrap.querySelector(".dl-ctl").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        v = Math.max(0, Math.min(max, v + Number(b.dataset.d)));
        num.textContent = String(v);
        read.textContent = `관문 번호 ${v}`;
        Sound.sfx.lockClick();
        const fb = body.querySelector(".fb");
        if (fb) fb.remove();
      });
      wrap.querySelector('[data-act="check"]').addEventListener("click", (e) => {
        if (!step.answer) { next(400); return; }
        if (!numEq(v, step.answer)) {
          const t = step.traps && step.traps[String(v)];
          fail(t || step.wrong || { who: "hangyeol", text: "그 번호가 아니야. 정리한 식의 계수를 다시 봐." });
          return;
        }
        e.currentTarget.disabled = true;
        Sound.sfx.pickup();
        if (step.done) setFeedback(body, step.done.who || "hangyeol", step.done.text || "");
        next(560);
      });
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
  /* 세 단계의 이름 — 정답을 주지 않고 사고만 이끄는 순서 */
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
    if (tr.busy) return;
    /* 대사 중에는 단서 시트를 대사 위에 띄우지 않는다 */
    if (dialogueOpen()) return;
    const room = currentRoom();
    const used = prog().hints[room.id] || 0;
    $("hintTitle").textContent = room.name + " · 힌트";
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
    btn.textContent = canOpen ? `힌트 열기 (${used + 1}/${room.hints.length})` : "힌트를 모두 열었습니다";
    btn.disabled = !canOpen;
    /* 단서 시트의 첫 초점은 '닫기'가 아니라 '힌트 열기' — Enter 한 번으로 힌트가 열리게 */
    openModal("hintModal", canOpen ? "#hintNext" : null);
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
  /* 진엔딩 영상 — 첫 프레임은 진엔딩 배경 정지컷과 같은 장면.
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

    const { hints, wrong } = totalCounts();
    /* 등급 — 첫 시도 정답률 p와 힌트 수 h (설정집 9.6, 일곱 장 공통) */
    let steps = 0;
    for (const n of [1, 2]) {
      stageData(n).rooms.forEach((r) => {
        if (!r.puzzle) return;
        steps += (r.puzzle.steps && r.puzzle.steps.length) || 1;
      });
    }
    const p = steps + wrong > 0 ? steps / (steps + wrong) : 1;
    const rank = (p >= 0.9 && hints === 0) ? "S" : (p >= 0.75 && hints <= 2) ? "A" : p >= 0.6 ? "B" : "C";
    const pct = Math.round(p * 100);

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "다온")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">기록 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">첫 시도 정답률</div><div class="v">${pct}%</div></div>
      <div class="stat"><div class="k">힌트 사용</div><div class="v">${hints}회</div></div>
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
    const key = (v) => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const raw = ($("passwordInput").value || "").trim();
    const want = GAME.meta.password;
    const ok = raw !== "" && key(raw) === key(want);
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
    $("startBtn").addEventListener("click", () => {
      /* 1단계를 하다 만 기록이 있으면 확인 창 — 한 번 잘못 눌러도 기록이 사라지지 않게 */
      if (stage1Partial()) {
        const p1 = prog(1);
        const sd1 = GAME.stages[1];
        const room = sd1.rooms[Math.min(p1.room || 0, sd1.rooms.length - 1)];
        const typed = ($("playerName").value || "").trim() || state.name || "다온";
        $("restartLead").textContent = `이어서 할 실습이 있습니다 · ${typed} · 겉봉인 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 겉봉인·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기' — Enter 한 번에 기록이 지워지지 않게 */
        openModal("restartModal", "#restartContinueBtn");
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
        resetTimer = setTimeout(() => { clearInterval(resetTick); }, wait * 1000);
        return;
      }
      clearInterval(resetTick);
      saveBlocked = true;   /* 새로고침 직전 pagehide 저장이 지운 기록을 되살리지 않게 */
      clearSave();
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    /* 초기화 버튼에서 Enter·Space를 누르고 있어 키가 반복되면 첫 예약과 곧바로 이어지는 두 번째 click이
       '한 번 더 누름'으로 처리되어 기록이 즉시 지워진다 — 반복 키 입력으로는 click이 생기지 않게 막는다 */
    $("resetBtn").addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.repeat) e.preventDefault();
    });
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
      /* 라벨을 눌렀으면 그 라벨이 달린 물건을 연다 — 가까운 다른 물건으로 바꾸지 않는다 */
      if (e.target.closest(".tag")) return;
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
      /* 3연속 오답 잠금 동안에는 클릭·키 활성화를 받지 않는다 — 포커스된 보기·입력칸에서 Enter를 눌러
         프로그램 클릭(b.click())으로 pointer-events를 우회해 답이 제출되던 경로를 캡처 단계에서 막는다 */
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
        const c = e.target.closest("[data-close]");
        if (c) { closeModal(m); return; }
        /* 퍼즐 시트는 바깥(어두운 배경)을 잘못 눌러도 닫지 않는다 — 쓰던 입력이 통째로 사라지지 않게.
           해설도 확인을 누르기 전에 여백을 잘못 눌러 닫히지 않게 뺀다. 닫기는 × 버튼·Esc로만 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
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
  function init() {
    const saved = loadSave();
    if (saved) {
      Object.assign(state, hydrateState(saved));
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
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
    /* 웹폰트가 늦게 도착하면 글자 폭이 바뀌어 핫스팟 라벨이 겹칠 수 있다 — 글꼴을 다 받은 뒤 다시 배치 */
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(() => relayout());
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => relayout());
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__s3ep1 = { state, GAME, startStage, showEnding };
})();
