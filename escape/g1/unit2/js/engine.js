/* ==========================================================================
   engine.js — EP02 「얼음과 불의 수직선」 진행 엔진 (마법 아카데미 · 시간 미궁)
   화면 · 인트로 · 방 이동 · 대화
   · 퍼즐(0의 발판 / 냉염 수레길 / 영점 거리자 / 냉염 도가니 / 수직선 룬걸이 / 영의 저울 / 검산 / 마지막 각인)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "seventhDoor.ep02.v1"; /* 이름은 바꾸지 않는다 — 저장된 진행 기록이 사라진다 */
  const DEFAULT_NAME = "다온";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  function shuffle(arr) {
    const a = (arr || []).slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /* 입력한 견습생 이름을 본문 토큰({name})에 반영한다 */
  function fillName(text) {
    return String(text == null ? "" : text).replace(/\{\{?name\}\}?|\{player\}/g, state.name || DEFAULT_NAME);
  }
  function dialogueOpen() {
    const d = $("dialogue");
    return !!(d && !d.classList.contains("hidden"));
  }

  /* 수 표기 — 음수는 유니코드 마이너스 */
  function signOf(v) {
    const t = String(v == null ? "+" : v).trim();
    const c = t.charCodeAt(0);
    return (t === "-" || c === 0x2212 || c === 0x2013 || c === 0x2014) ? "-" : "+";
  }
  function signed(n) {
    const v = Number(n);
    if (!isFinite(v) || v === 0) return "0";
    const s = Math.abs(v);
    const body = Number.isInteger(s) ? String(s) : String(Math.round(s * 1000) / 1000);
    return (v < 0 ? "−" : "+") + body;
  }
  /* 발판·타일을 밟을 때 계기 위에 떠오르는 변화량 표시 */
  function meterPop(meter, delta) {
    if (!meter) return;
    const pop = document.createElement("span");
    pop.className = "meter-pop" + (delta < 0 ? " neg" : "");
    pop.textContent = delta === 0 ? "0" : signed(delta);
    meter.appendChild(pop);
    setTimeout(() => pop.remove(), 900);
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankProgress() {
    return { room: 0, solved: {}, found: {}, visited: {}, hints: {}, wrong: {}, items: {}, endingSeen: false };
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
    elapsedBase: 0,
    savedAt: 0,
    elapsed: 0,
    lastEnding: null,
    elapsedByStage: { 1: 0, 2: 0 },
    journeyStages: { 1: false, 2: false },
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [], log: [], replay: false };
  let endingShown = false;
  let navLock = 0;
  let hintLock = 0;
  let resetArmed = false;
  let resetTimer = null;
  let resetTick = null;
  /* 진행 기록을 지우고 새로고침하는 동안에는 저장을 막는다.
     (pagehide에서 leave()가 save()를 불러 지운 기록을 되살리던 회귀 방지) */
  let resetting = false;
  const tr = { timers: [] };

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
  /* 터치 기기에서 키보드 조작 중이 아니면 글자 입력칸에 초점을 자동으로 옮기지 않는다 */
  function noAutoInputFocus() { return touchPrimary() && !kbMode; }
  /* 키보드로 기믹을 조작할 때만 다음 조작 칸으로 초점을 이어 준다 — 누른 버튼이 사라지거나 꺼져도
     초점이 body로 튀지 않게. 마우스·터치 조작(kbMode=false) 때는 초점을 옮기지 않는다. */
  function focusKb(el) {
    if (!kbMode || !el) return;
    setTimeout(() => {
      if (!kbMode || !el.isConnected) return;
      try { el.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }, 30);
  }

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
    if (resetting) return;
    state.savedAt = Date.now();
    if (state.stageStartedAt) {
      state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
      state.elapsedByStage[state.stage] = sessionElapsed();
    }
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
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ───────────────────────── 유틸 ───────────────────────── */
  function fmtTime(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  /* 기록 시간 — 이번 판에서 실제로 화면을 켜 둔 시간만 센다.
     탭을 닫아 둔 시간이나 ‘엔딩 다시 보기’로 다시 연 시간은 들어가지 않는다. */
  function sessionElapsed() {
    const base = state.elapsedBase || 0;
    return base + (state.stageStartedAt ? Math.max(0, Date.now() - state.stageStartedAt) : 0);
  }
  function toast(text, kind = "") {
    const box = $("toasts");
    /* 한꺼번에 몰려도 두 줄까지만 — 화면을 너무 많이 덮지 않게 */
    while (box.children.length >= 2) box.firstElementChild.remove();
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 420); }, 2800);
  }
  let modalOpener = null;
  function openModal(id, focusTarget) {
    const m = $(id);
    if (!m) return;
    /* 같은 DOM을 다시 쓰는 모달 — 이전에 열었을 때 내려 둔 스크롤이 남지 않게 맨 위부터 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    if (!anyModalOpen()) {
      const act = document.activeElement;
      modalOpener = (act && act !== document.body && act !== document.documentElement) ? act : null;
    }
    m.classList.add("open");
    Sound.sfx.open();
    let focusable = (focusTarget && focusTarget.focus) ? focusTarget : m.querySelector("input:not([disabled]), button:not(.close-x):not([disabled])");
    /* 터치 기기에서 퍼즐·암호 시트를 열 때 첫 입력칸에 초점을 두면 가상 키보드가 저절로 올라와
       지문·단서 칸을 가린다 — 키보드로 조작 중이 아니면 시트 자체에만 초점을 둔다 */
    if (!(focusTarget && focusTarget.focus) && focusable && focusable.tagName === "INPUT" && noAutoInputFocus()) {
      focusable = m.querySelector(".modal-card");
      if (focusable && !focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    }
    /* 초점을 옮길 때 시트가 입력 칸까지 따라 내려가 지문을 가리지 않게.
       시트 전환(.28s) 중 visibility:hidden이라 focus()가 조용히 실패할 수 있어 몇 번 다시 시도한다 */
    const tryFocus = (tries = 0) => {
      if (!focusable || !focusable.isConnected || !m.classList.contains("open")) return;
      if (document.activeElement === focusable) return;
      const ready = focusable.getClientRects().length > 0 && getComputedStyle(focusable).visibility !== "hidden";
      if (ready) { try { focusable.focus({ preventScroll: true }); } catch (e) { try { focusable.focus(); } catch (e2) {} } }
      if (document.activeElement !== focusable && tries < 8) setTimeout(() => tryFocus(tries + 1), 60);
    };
    if (focusable) setTimeout(() => tryFocus(0), 90);
  }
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
    /* 설정을 닫으면 ‘진행 기록 지우기’ 무장도 함께 푼다 — 다시 열었을 때 한 번에 지워지지 않게 */
    if (el.id === "settingsModal") disarmReset();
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
    /* 이미 소리를 켤 수 있게 된 뒤(인트로 다시 보기)라면 지금 설정을 따른다 */
    intro.sound = Sound.unlocked ? state.bgm : false;
    el.classList.remove("off");
    $("introSound").innerHTML = intro.sound
      ? '<span class="ico">🔊</span><span>소리 끄기</span>'
      : '<span class="ico">🔇</span><span>소리 켜기</span>';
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
    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on", "true");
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
    }
    const row = $("stage2CodeRow");
    if (row) row.hidden = !state.unlocked;
    const s2 = $("stage2Btn");
    if (s2) s2.innerHTML = state.unlocked
      ? '<span class="lock-mini">▸</span> 2단계 · 속봉인'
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
    /* 이어하기가 함께 서는 3버튼 타이틀은 CSS가 여백을 줄여 푸터와 겹치지 않게 한다 */
    const titleEl = $("screen-title");
    if (titleEl) titleEl.classList.add("has-continue");
    btn.textContent = `이어하기 · ${DIFF_LABEL[target]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(target)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    /* 2단계(및 1단계) 진행 중 기록은 확인 없이 덮어쓰지 않는다.
       재시작 모달에서 이미 확인한 경우(opts.force)만 예외. */
    if (!opts.resume && !opts.force && hasProgress(n) && !stageComplete(n)) {
      const ok = window.confirm(`${DIFF_LABEL[n]} 진행 중 기록이 있습니다. 새로 시작하면 이 단계의 봉인·단서·힌트·오답 기록이 지워집니다. 계속할까요?`);
      if (!ok) return false;
    }
    const prevStage = state.stage;
    if (state.stageStartedAt && prevStage !== n) {
      state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
      state.elapsedByStage[prevStage] = sessionElapsed();
    }
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    state.journeyStages = state.journeyStages || { 1: false, 2: false };
    state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);
      const directStage2 = n === 2 && !state.journeyStages[1];
      state.progress[n] = blankProgress();
      state.stageStartedAt = Date.now();
      state.elapsedBase = 0;
      state.elapsedByStage[n] = 0;
      state.elapsed = 0;
      if (n === 1) {
        /* 새 여정 — 지난 판의 2단계 집계·함정을 섞지 않는다(기록 자체는 이어하기로 남음) */
        state.journeyStages = { 1: true, 2: false };
        state.traps = [];
      } else {
        state.journeyStages[2] = true;
        /* 1단계에서 이어 온 경우에만 1단계 함정·집계를 이어 쓴다.
           완료한 2단계 재플레이/암호 직행은 새 여정 — 지난 판 1단계 기록을 섞지 않는다 */
        if ((replayDone2 || directStage2) && !opts.journeyKeep) {
          state.traps = [];
          state.journeyStages = { 1: false, 2: true };
        }
      }
    } else {
      state.journeyStages[n] = true;
      /* 단계별 누적 시간에서 이어 센다 — 다른 단계 시간이 섞이지 않게 */
      state.elapsedBase = Math.max(0, Number(state.elapsedByStage[n]) || 0);
      state.stageStartedAt = Date.now();
    }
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
    return true;
  }
  function beginJourney(name) {
    state.name = name || DEFAULT_NAME;
    Sound.unlockAudio();
    applySound();
    startStage(1, { force: true });
  }
  function continueGame() {
    const saved = loadSave();
    if (saved) applySaved(saved);
    let target = null;
    for (const n of [state.stage, 1, 2]) {
      if (hasProgress(n) && !stageComplete(n)) { target = n; break; }
    }
    if (!target) { startStage(1); return; }
    state.stage = target;
    state.journeyStages = state.journeyStages || { 1: false, 2: false };
    state.journeyStages[target] = true;
    /* 닫아 둔 시간은 세지 않고, 이 단계에 쌓인 시간부터 이어 센다 */
    state.elapsedBase = Math.max(0, Number((state.elapsedByStage || {})[target]) || Number(state.elapsedBase) || 0);
    state.stageStartedAt = Date.now();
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

  /* 현장 단서 게이트 — 핵심 단서를 살펴보기 전에는 봉인이 열리지 않는다 */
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
        $("puzzleFabText").textContent = room.fabLabel || (state.stage === 1 ? "겉봉인 열기" : "속봉인 열기");
        fab.setAttribute("aria-label", $("puzzleFabText").textContent);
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
    wrongStreak = 0;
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
      const usable = !!(h.need && state.heldItem === h.need && hasItem(h.need));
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
      const min = window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
      const h = Math.max(min, dlg.offsetHeight + 4);
      root.style.setProperty("--dlg-h", Math.round(h) + "px");
    }
  }
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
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
      const origX = cx, origY = cy; /* 원래 자리 — 장애물 가장자리 밀기가 먼 구석으로 튀었는지 재는 기준 */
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
      /* 장애물 가장자리 밀기가 먼 구석으로 튀어 '겹침 0'이 된 경우(예: 568×320에서 오른쪽 위
         버튼이 왼쪽 위 구석으로) — 원래 자리 주변을 조밀하게 훑어 겹침 0이면서 더 가까운
         자리가 있으면 그 자리를 쓴다. 라벨이 들어갈 자리까지 넓혀 두는 효과가 있다. */
      if (best.a === 0) {
        const dOrig = Math.abs(best.x - origX) + Math.abs(best.y - origY);
        if (dOrig > 80) {
          const x0 = w / 2 + 8, x1 = W - w / 2 - 8;
          const y0 = h / 2 + 8, y1 = H - h / 2 - 8;
          let pick = null;
          for (let ty = Math.max(y0, origY - 240); ty <= Math.min(y1, origY + 240); ty += 12) {
            for (let tx = Math.max(x0, origX - 240); tx <= Math.min(x1, origX + 240); tx += 12) {
              if (areaAt(tx, ty) > 0) continue;
              const d = Math.abs(tx - origX) + Math.abs(ty - origY);
              if (!pick || d < pick.d) pick = { x: tx, y: ty, a: 0, d };
            }
          }
          if (pick && pick.d < dOrig) best = pick;
        }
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
        /* 위쪽 라벨은 버튼 테두리 안쪽 기준(bottom: calc(100% + 8px))이라 보이는 자리가 1px 더 위다 */
        { cls: "tag-up", base: { x: nx - tagW / 2, y: ny - h / 2 - 9 - tagH }, axis: "x" },
        /* 좌우 라벨은 버튼 테두리(1px) 바깥이라 실제 보이는 자리가 계산값보다 1px 바깥이다 —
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
        const shifts = [3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18, 21, -21, 24, -24, 27, -27, 30, -30, 33, -33, 36, -36, 39, -39, 42, -42, 45, -45, 48, -48, 51, -51, 54, -54, 57, -57, 60, -60, 63, -63, 66, -66, 69, -69, 72, -72, 75, -75, 78, -78, 81, -81, 84, -84, 87, -87, 90, -90, 93, -93, 96, -96, 99, -99, 102, -102, 105, -105, 108, -108, 111, -111, 114, -114, 117, -117, 120, -120];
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

  function progressFound(id) { return !!prog().found[id]; }

  /* ─────────────────────── 소지품 — 방에서 찾은 도구를 손에 쥔다 ─────────────────────── */
  function itemDef(id) {
    const it = (GAME.items && GAME.items[id]) || null;
    return it || { name: id, short: id, icon: "◆", desc: "" };
  }
  /* 받침에 따라 조사를 고른다 — "징표를" / "룬가루를" / "접시가" */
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
    if (dialogueOpen()) return;
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    if (state.heldItem) toast(`${objParticle(itemDef(id).name)} 손에 들었다 · 사용할 곳을 눌러 보세요`);
    else toast(`${objParticle(itemDef(id).name)} 내려놓았다`);
  }
  function renderInventory(pulseId) {
    const box = $("inventory");
    const slots = $("invSlots");
    if (!box || !slots) return;
    const ids = Object.keys(prog().items || {}).filter((k) => prog().items[k]);
    box.hidden = ids.length === 0;
    /* 모바일에서 소지품이 보이는 동안에는 토스트를 그 아래로 내린다 */
    document.body.classList.toggle("has-inv", ids.length > 0);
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
      const showDesc = () => { const el = $("invDesc"); if (el) el.textContent = d.desc || ""; };
      b.addEventListener("mouseenter", showDesc);
      b.addEventListener("focus", showDesc);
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
      if (h && h.need === state.heldItem) el.classList.add("usable");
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
    if (dialogueOpen()) return; /* 대사 중 입력 잠금 — 대사가 겹쳐 교체되지 않게 */
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 곳 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "chaewon", text: "지금은 안 열려. 다른 것부터 찾아보자." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
      return;
    }
    const fresh = !progressFound(h.id);
    /* 손에 들기는 장식이 아니다 — 필요한 도구를 실제로 들고 있어야 처음 사용할 수 있다 */
    if (h.need && fresh && state.heldItem !== h.need) {
      toast(`소지품에서 ${objParticle(`『${itemDef(h.need).name}』`)} 손에 들고 다시 눌러 보세요`, "warn");
      Sound.sfx.wrong();
      const chip = document.querySelector(`.inv-slot[data-item="${h.need}"]`);
      if (chip) { chip.classList.remove("pulse"); void chip.offsetWidth; chip.classList.add("pulse"); try { chip.focus({ preventScroll: true }); } catch (e) {} }
      return;
    }
    /* 손에 쥔 도구는 처음 쓸 때만 효과·안내를 내고, 쓰고 나면 손에서 내려놓는다 */
    if (h.need && fresh) {
      useItemFx(h.need);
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

    const fragTotal = 2;
    const fragNow = state.stage === 1 ? (n >= total ? 1 : 0) + (prog().endingSeen ? 1 : 0) : (stageComplete(2) ? 2 : 1);
    const dots = $("fragDots");
    dots.innerHTML = "";
    for (let i = 0; i < fragTotal; i++) {
      const s = document.createElement("span");
      s.className = "frag-dot" + (i < fragNow ? " on" : "");
      dots.appendChild(s);
    }
    $("fragLabel").textContent = `${Math.min(fragNow, fragTotal)}/${fragTotal}`;
    $("fragChip").setAttribute("aria-label", `${state.stage === 1 ? "톱니 조각" : "속봉인 기록"} · ${Math.min(fragNow, fragTotal)}/${fragTotal}`);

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
    if (dialogueOpen()) return; /* 대사 중 이동 잠금 */
    const now = Date.now();
    if (now - navLock < 320) return; /* 연타로 두 구역을 건너뛰지 않게 */
    navLock = now;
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
  /* 반신 그림은 한 장에 0.5~1MB다. 대사가 빨리 넘어가면 화면 쪽 img 의 요청이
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
  function portraitFor(who) {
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
    /* 얼굴 크기가 인물마다 달라서, 상반신 클로즈업은 조금 줄여 세운다 */
    wrap.style.setProperty("--bust-scale", ch.bustScale || 1);
    wrap.classList.toggle("st-fade", !!ch.bustFade);
    wrap.classList.add("on");
    wrap.dataset.who = who;
  }
  function nameFor(line) {
    if (line.who === "you") return state.name || DEFAULT_NAME;
    if (line.who === "narr") return "나레이션";
    const ch = GAME.characters[line.who];
    return ch ? ch.name : "나레이션";
  }
  function roleFor(line) {
    if (line.who === "you") return line.tag || DEFAULT_NAME;
    const ch = GAME.characters[line.who];
    return line.tag || (ch ? ch.role : "");
  }
  function showDialogueBox() {
    $("dialogue").classList.remove("hidden");
    const stg = $("stage");
    if (stg) stg.classList.add("dlg-locked"); /* 대사 중 — 장면의 핫스팟·버튼·화살표에 포인터가 닿지 않게 */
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
  function ensureDialogueControls() {
    const dlg = $("dialogue");
    if (!dlg || dlg.querySelector(".dlg-controls")) return;
    const bar = document.createElement("div");
    bar.className = "dlg-controls";
    bar.style.cssText = "position:absolute;top:8px;right:10px;display:flex;gap:6px;z-index:5";
    const mk = (label, aria, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.setAttribute("aria-label", aria);
      b.style.cssText = "min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(10,14,24,.72);color:#fff;font-size:13px;cursor:pointer";
      b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
      b.addEventListener("keydown", (e) => e.stopPropagation());
      bar.appendChild(b);
      return b;
    };
    mk("로그", "대사 로그 보기", openDialogueLog);
    mk("건너뛰기 »", "이 대사 건너뛰기", () => { Sound.sfx.click(); skipDialogue(); });
    dlg.style.paddingTop = "48px"; /* 스킵·로그 버튼이 대사 첫 줄을 가리지 않게 */
    dlg.appendChild(bar);
  }
  function openDialogueLog() {
    let panel = $("dlgLogPanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "dlgLogPanel";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", "대사 로그");
      panel.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(5,8,16,.72);display:flex;align-items:center;justify-content:center;padding:18px";
      panel.innerHTML = '<div style="background:#121826;color:#eef2ff;max-width:640px;width:100%;max-height:82vh;display:flex;flex-direction:column;border-radius:16px;border:1px solid rgba(255,255,255,.2);overflow:hidden">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.14)"><b>대사 로그</b>'
        + '<button type="button" id="dlgLogClose" aria-label="대사 로그 닫기" style="min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;cursor:pointer">닫기</button></div>'
        + '<div id="dlgLogBody" tabindex="0" aria-live="polite" style="overflow:auto;padding:14px 18px;line-height:1.65"></div></div>';
      document.body.appendChild(panel);
      panel.addEventListener("click", (e) => { if (e.target === panel) closeDialogueLog(); });
      panel.querySelector("#dlgLogClose").addEventListener("click", closeDialogueLog);
      panel.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape") closeDialogueLog();
        if (e.key === "Tab") { /* 초점을 로그 안에 가둔다 */
          const items = [panel.querySelector("#dlgLogClose"), panel.querySelector("#dlgLogBody")].filter(Boolean);
          const i = items.indexOf(document.activeElement);
          e.preventDefault();
          const next = items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length];
          if (next) next.focus({ preventScroll: true });
        }
      });
    }
    const body = panel.querySelector("#dlgLogBody");
    body.innerHTML = dialogueState.log.length
      ? dialogueState.log.map((l) => `<p style="margin:0 0 10px"><b>${esc(l.name)}</b><br>${esc(l.text)}</p>`).join("")
      : "<p>아직 기록된 대사가 없습니다.</p>";
    panel.hidden = false;
    panel.style.display = "flex";
    body.scrollTop = body.scrollHeight;
    const close = panel.querySelector("#dlgLogClose");
    if (close) setTimeout(() => { try { close.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function closeDialogueLog() {
    const panel = $("dlgLogPanel");
    if (panel) { panel.hidden = true; panel.style.display = "none"; }
    const dlg = $("dialogue");
    if (dlg && dialogueOpen()) { try { dlg.focus({ preventScroll: true }); } catch (e) {} }
  }
  function say(lines, opts = {}) {
    const arr = (Array.isArray(lines) ? lines : [lines]).filter((l) => l && l.text);
    if (!arr.length) { if (opts.onDone) opts.onDone(); return; }
    const act = document.activeElement;
    dialogueState.returnFocus = (act && act.tagName === "BUTTON" && !act.closest(".dlg-controls")) ? act : null;
    dialogueState.queue = arr.slice();
    dialogueState.onDone = opts.onDone || null;
    dialogueState.last = arr;
    dialogueState.replay = !!opts.replay;
    ensureDialogueControls();
    showDialogueBox();
    nextLine();
  }
  function nextLine() {
    if (!dialogueState.queue.length) { finishDialogue(); return; }
    const line = dialogueState.queue.shift();
    $("dlgName").textContent = nameFor(line);
    $("dlgRole").textContent = roleFor(line);
    $("dialogue").className = "dialogue " + (line.who === "narr" ? "narr" : "char") + (line.tag ? " taped" : "");
    portraitFor(line.who);
    const text = fillName(line.text || "");
    const sr = $("srLive");
    if (sr) sr.textContent = nameFor(line) + ": " + text; /* 줄 전체를 한 번만 알린다 */
    if (!dialogueState.replay) {
      dialogueState.log.push({ name: nameFor(line), text });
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
    /* 키보드 초점이 숨은 대사창에 갇히지 않게 — 원래 버튼(없으면 장치 버튼)으로 돌려준다.
       뒤따르는 모달이 열리면 그쪽이 초점을 가져간다 */
    const back = dialogueState.returnFocus;
    dialogueState.returnFocus = null;
    const act = document.activeElement;
    const focusLost = act && (act.id === "dialogue" || (act.closest && act.closest(".dlg-controls")));
    const target = (back && document.contains(back) && !back.disabled) ? back : (focusLost ? $("puzzleFab") : null);
    if (target && $("screen-game").classList.contains("active") && !anyModalOpen()) {
      try { target.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    if (cb) setTimeout(cb, 280);
  }
  /* Esc로 대사를 닫을 때는 줄을 건너뛰고 뒤따르는 일(해설·엔딩)을 그대로 실행한다 */
  function skipDialogue() {
    clearInterval(dialogueState.timer);
    if (!dialogueState.replay) { /* 건너뛴 줄도 로그에서 읽을 수 있게 */
      dialogueState.queue.forEach((line) => {
        dialogueState.log.push({ name: nameFor(line), text: fillName(line.text || "") });
      });
      if (dialogueState.log.length > 240) dialogueState.log.splice(0, dialogueState.log.length - 240);
    }
    dialogueState.queue = [];
    dialogueState.typing = false;
    finishDialogue();
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  function feedbackBlock(who, text) {
    const ch = GAME.characters[who];
    const name = ch ? ch.name : "룬의 목소리";
    const img = ch ? `<span class="fb-portrait" style="background-image:url('${ch.img}')"></span>` : "";
    return `<div class="fb" role="status" aria-live="polite">${img}<div class="fb-body"><div class="fb-name">${esc(name)}</div><div class="fb-text">${esc(fillName(text))}</div></div></div>`;
  }
  function setFeedback(container, who, text) {
    let el = container.querySelector(":scope > .fb");
    if (el) el.remove();
    container.insertAdjacentHTML("beforeend", feedbackBlock(who, text));
    const fb = container.querySelector(":scope > .fb");
    /* 부드러운 스크롤로 시트가 흘러가면 그 사이 누른 클릭이 다른 곳에 떨어진다 — 바로 옮긴다 */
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
    prog().wrong[room.id] = (prog().wrong[room.id] || 0) + 1;
    save();
  }
  /* 탐색성 제출(개수 부족 등) — 피드백만 주고 오답·함정·연속 잠금에 세지 않는다 */
  function softBad(who, text, body) {
    Sound.sfx.wrong();
    if (body) setFeedback(body, who, text);
  }
  function bad(room, who, text, body) {
    markWrong(room);
    recordTrap(room, who, text);
    Sound.sfx.wrong();
    shakeCard();
    if (body) setFeedback(body, who, text);
    /* 같은 자리에서 세 번 연속 틀리면 잠깐 쉬게 한다 — 찍기로 넘기는 것을 막고,
       틀린 이유를 다시 읽을 틈을 준다. (4초, 다음 오답부터 다시 센다) */
    wrongStreak += 1;
    if (wrongStreak >= 3) {
      wrongStreak = 0;
      startCooldown(4);
    }
  }
  function good() {
    wrongStreak = 0;
    Sound.sfx.pickup();
  }

  /* 3연속 오답 뒤의 짧은 대기 — 퍼즐 조작 버튼만 잠기고 화면·대사는 그대로 둔다.
     퍼즐을 닫았다가 다시 열어도 남은 시간만큼 잠금이 이어지도록 끝나는 시각을 따로 기억한다. */
  let wrongStreak = 0;
  let cooldownUntil = 0;
  let cooldownTimer = null;
  function endCooldownUi() {
    const body = $("puzzleBody");
    if (!body) return;
    const note = body.querySelector(":scope > .cd-note");
    if (note) {
      note.textContent = "이제 다시 검산할 수 있습니다.";
      setTimeout(() => note.remove(), 1600);
    }
    body.querySelectorAll("button[data-cd-off]").forEach((b) => {
      delete b.dataset.cdOff;
      b.disabled = false;
    });
    delete body.dataset.cd;
  }
  function startCooldown(sec) {
    const body = $("puzzleBody");
    if (!body) return;
    cooldownUntil = Math.max(cooldownUntil, Date.now() + sec * 1000);
    if (body.dataset.cd === "1") return;
    body.dataset.cd = "1";
    const btns = Array.prototype.slice.call(body.querySelectorAll("button")).filter((b) => !b.disabled);
    btns.forEach((b) => { b.dataset.cdOff = "1"; b.disabled = true; });
    const note = document.createElement("p");
    note.className = "cd-note";
    note.setAttribute("role", "status");
    note.setAttribute("aria-live", "polite");
    body.appendChild(note);
    const paint = () => {
      const left = Math.max(1, Math.ceil((cooldownUntil - Date.now()) / 1000));
      note.textContent = `연속으로 세 번 틀렸어요. ${left}초 뒤에 다시 검산할 수 있습니다.`;
    };
    paint();
    note.scrollIntoView({ block: "nearest" });
    clearInterval(cooldownTimer);
    cooldownTimer = setInterval(() => {
      if (Date.now() < cooldownUntil) { paint(); return; }
      clearInterval(cooldownTimer);
      cooldownTimer = null;
      cooldownUntil = 0;
      endCooldownUi();
    }, 250);
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (anyModalOpen() || dialogueOpen()) return;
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
        : [{ who: "chaewon", text: "…잠깐. 아직 살펴보지 않은 곳이 있어. 단서부터 보자." }]);
      updateFab(room);
      return;
    }
    $("puzzleTitle").textContent = pz.title;
    $("puzzleSub").textContent = pz.sub || "SIGN DEVICE";
    $("puzzleIcon").textContent = pz.icon || "◈";
    const body = $("puzzleBody");
    body.innerHTML = "";
    delete body.dataset.cd;
    const lead = document.createElement("p");
    lead.className = "puzzle-lead";
    lead.innerHTML = `<b>${esc(room.name)}</b> · ${esc(pz.lead || "")}`;
    body.appendChild(lead);

    /* 현장에서 확인한 핵심 단서를 장치 앞에서 다시 볼 수 있게 모아 두기 */
    const foundClues = clueHotspots(room).filter((h) => progressFound(h.id));
    if (foundClues.length) {
      const board = document.createElement("div");
      board.className = "clue-board";
      board.innerHTML = `<div class="cb-head">현장에서 확인한 단서<span>${foundClues.length}</span></div>`
        + foundClues.map((h) => `<div class="cb-item"><b>${esc(h.label)}</b><span>${esc(h.found || "")}</span></div>`).join("");
      body.appendChild(board);
    }

    const render = {
      multi: renderMulti,
      planks: renderPlanks,
      tide: renderTide,
      ink: renderInk,
      sort: renderSort,
      balance: renderBalance,
      final: renderFinal,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 봉인은 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
    render(body, pz, room, () => completePuzzle(room));
    openModal("puzzleModal");
    /* 닫았다 다시 연 경우 — 남은 3연속 오답 잠금은 새로 그린 버튼에도 그대로 이어서 건다 */
    if (cooldownUntil > Date.now()) startCooldown(0);
  }

  function completePuzzle(room) {
    clearFeedback();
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

  /* ───────────────────────── 퍼즐: 입력 칸 공통 ───────────────────────── */
  /* 입력 칸 아래 — 어떤 형식으로 적으면 되는지 한 줄로 안내한다 */
  function fieldNote(fields, decimalAllowed) {
    const hasNum = fields.some((f) => typeof f.answer === "number");
    if (!hasNum) return;
    const dec = fields.some((f) => f.decimal) || decimalAllowed;
    const el = document.createElement("p");
    el.className = "field-note";
    el.textContent = dec
      ? "숫자만 적으세요. 음수는 ± 단추나 −(또는 -)로 부호를 붙입니다. 분수는 1/2처럼 적어도 됩니다. 예: −3 · 1/2"
      : "숫자만 적으세요. 음수는 ± 단추나 −(또는 -)로 적습니다. 예: −3";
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
      input.inputMode = f.decimal || decimalAllowed ? "decimal" : "numeric";
      input.autocomplete = "off";
      input.spellcheck = false;
      /* 답이 한 자리여도 분수(16/2)나 음수 부호를 적을 수 있게 최소 4자 */
      input.placeholder = "?".repeat(Math.min(4, f.width || 3));
      input.maxLength = Math.max(4, f.width || 4);
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("input", () => {
        /* 자판·붙여넣기에서 온 유니크 마이너스(−, –, —)와 전각 숫자를 먼저 살린다 */
        let v = input.value.replace(/[０-９＋－／．⁄]/g, (c) => FULLWIDTH[c] || c).replace(/[−–—]/g, "-");
        v = f.decimal ? v.replace(/[^0-9.\-/]/g, "") : v.replace(/[^0-9\-/]/g, "");
        v = v.replace(/(?!^)-/g, "");
        if (v !== input.value) input.value = v;
        clearFeedback();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const b = container.querySelector(".puzzle-actions .btn-primary");
          if (b) b.click();
        }
      });
      if (typeof f.answer === "number") {
        /* 휴대폰 숫자 자판에는 마이너스 키가 없는 경우가 많다 — ± 단추로 부호를 붙인다 */
        const line = document.createElement("div");
        line.className = "field-line";
        line.appendChild(input);
        const sb = document.createElement("button");
        sb.type = "button";
        sb.className = "sign-toggle";
        sb.textContent = "±";
        sb.setAttribute("aria-label", f.label + " — 부호 바꾸기(음수/양수)");
        sb.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const cur = String(input.value || "");
          const neg = /^\s*[−-]/.test(cur);
          const base = cur.replace(/^\s*[−-]\s*/, "");
          input.value = base === "" ? "-" : (neg ? base : "-" + base);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          try { input.focus(); const n = input.value.length; input.setSelectionRange(n, n); } catch (err) { /* noop */ }
        });
        line.appendChild(sb);
        wrap.appendChild(line);
      } else {
        wrap.appendChild(input);
      }
      grid.appendChild(wrap);
    });
    container.appendChild(grid);
    const note = fieldNote(fields, decimalAllowed);
    if (note) container.appendChild(note);
    return grid;
  }
  /* 입력 정규화 — 붙여넣기·자판에 따라 달라지는 표기를 한 가지로 맞춘다.
     · 공백(띄어쓰기) 제거 · 전각 숫자/부호 변환 · 유니크 마이너스(−)와 대시(–, —)를 -
     · 뒤에 붙은 마이너스(-4 대신 4-) 교정 · ‘1/2’ 같은 분수는 값으로 읽는다 */
  const FULLWIDTH = { "０": "0", "１": "1", "２": "2", "３": "3", "４": "4", "５": "5", "６": "6", "７": "7", "８": "8", "９": "9", "＋": "+", "－": "-", "／": "/", "⁄": "/", "．": "." };
  function normNum(raw) {
    let v = String(raw == null ? "" : raw);
    v = v.replace(/[０-９＋－／．⁄]/g, (c) => FULLWIDTH[c] || c);
    v = v.replace(/\s+/g, "").replace(/[−–—]/g, "-");
    v = v.replace(/^\+/, "");
    if (/^[\d.]+-$/.test(v)) v = "-" + v.slice(0, -1);
    return v;
  }
  function numVal(v) {
    if (v === "" || v == null) return NaN;
    const s = String(v);
    const m = s.match(/^(-?\d+)\/(\d+)$/);
    if (m) {
      const b = Number(m[2]);
      return b ? Number(m[1]) / b : NaN;
    }
    return Number(s);
  }
  function readFields(container) {
    const out = {};
    container.querySelectorAll("input[data-key]").forEach((i) => {
      out[i.dataset.key] = normNum(i.value);
    });
    return out;
  }
  function numEq(a, b) {
    if (a === "" || a == null) return false;
    const x = numVal(a);
    const y = numVal(b);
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
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    if (noAutoInputFocus()) return; /* 터치에서는 가상 키보드가 올라오지 않게 입력칸을 다시 잡지 않는다 */
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = container.querySelector(`input[data-key="${f.key}"]`);
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  /* 값이 비어 있는 칸으로 커서를 옮긴다 — 어느 칸이 비었는지 찾아 헤매지 않게 */
  function focusEmptyField(container) {
    if (noAutoInputFocus()) return;
    const inps = [...container.querySelectorAll("input[data-key]")];
    const empty = inps.find((i) => String(i.value || "").trim() === "") || inps[0];
    if (!empty) return;
    try { empty.focus({ preventScroll: true }); empty.select(); } catch (e) { try { empty.focus(); } catch (e2) {} }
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
    let busy = false;
    function markStep(i, ok) {
      const d = bar.querySelector(`.step-dot[data-i="${i}"]`);
      if (d) d.classList.add(ok ? "ok" : "now");
    }
    function renderStep() {
      busy = false;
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
        buildFields(stepWrap, step.fields, step.fields.some((f) => f.decimal));
        const btn = submitButton("검산하기");
        const row = document.createElement("div");
        row.className = "puzzle-actions";
        row.appendChild(btn);
        stepWrap.appendChild(row);
        btn.addEventListener("click", () => {
          if (busy) return; /* 빠른 연타로 다음 단계를 건너뛰지 않게 */
          const vals = readFields(stepWrap);
          if (step.fields.some((f) => vals[f.key] === "")) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "chaewon", "빈칸을 채워.");
            focusEmptyField(stepWrap);
            return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(stepWrap, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            focusWrongField(stepWrap, step.fields, vals);
            return;
          }
          busy = true;
          btn.disabled = true;
          stepWrap.querySelectorAll("input").forEach((i) => { i.disabled = true; });
          good();
          markStep(idx, true);
          idx++;
          setTimeout(renderStep, 380);
        });
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        shuffle(step.options).forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            if (busy) return;
            if (opt.ok) {
              busy = true;
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              good();
              markStep(idx, true);
              idx++;
              setTimeout(renderStep, 420);
            } else {
              b.classList.add("bad");
              b.querySelector(".opt-mark").textContent = "×";
              bad(room, opt.who, opt.feedback, fbBox);
              setTimeout(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
            }
          });
          list.appendChild(b);
        });
      }
      /* 키보드로 맞혀 다음 단계로 넘어갈 때 초점이 body로 튀지 않게 첫 조작 칸으로 이어 준다.
         마우스·터치 조작 때는 옮기지 않는다(모바일 가상 키보드가 저절로 올라오지 않게) */
      if (kbMode) {
        const nxt = stepWrap.querySelector('input[data-key]:not([disabled]), .opt:not([disabled])');
        if (nxt) setTimeout(() => { try { nxt.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 30);
      }
    }
    renderStep();
  }

  /* ───────────────────────── 퍼즐: planks (0의 발판) ───────────────────────── */
  function renderPlanks(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "plank-wrap";
    body.appendChild(wrap);

    const meter = document.createElement("div");
    meter.className = "sign-meter";
    meter.innerHTML = `
      <div class="meter-top"><span class="meter-now">${signed(pz.start)}</span><span class="meter-label">지금 서 있는 값</span></div>
      <div class="meter-track"><span class="meter-zero"></span><span class="meter-mark"></span></div>
      <div class="meter-scale"><span>−10</span><span>0</span><span>+10</span></div>`;
    wrap.appendChild(meter);

    const bridge = document.createElement("div");
    bridge.className = "plank-bridge";
    wrap.appendChild(bridge);

    const seq = document.createElement("div");
    seq.className = "seq-strip";
    wrap.appendChild(seq);

    const fbBox = feedbackHost(body);
    const controls = document.createElement("div");
    controls.className = "puzzle-controls";
    const undoBtn = ghostButton("되돌리기");
    undoBtn.disabled = true;
    const resetBtn = ghostButton("처음부터");
    const btn = submitButton("발판 밟기");
    controls.appendChild(undoBtn);
    controls.appendChild(resetBtn);
    controls.appendChild(btn);
    body.insertBefore(controls, fbBox);

    const fallback = document.createElement("div");
    fallback.className = "tape-fallback";
    fallback.innerHTML = `<label class="inline-num">발판 이름 <input type="text" inputmode="text" maxlength="12" placeholder="예: B A F C" aria-label="밟을 발판 이름"></label>`;
    const fbBtn = ghostButton("이 순서로 밟기");
    fallback.appendChild(fbBtn);
    /* 입력 후 Enter로도 밟을 수 있게 — 칸 문제의 Enter 제출과 같은 동작 */
    fallback.querySelector("input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); fbBtn.click(); }
    });
    body.insertBefore(fallback, fbBox);

    let value = pz.start;
    let steps = [];

    function paint() {
      const nowEl = meter.querySelector(".meter-now");
      nowEl.textContent = signed(value);
      nowEl.setAttribute("aria-live", "polite");
      nowEl.setAttribute("aria-label", "지금 값 " + signed(value));
      const pct = ((value + 10) / 20) * 100;
      meter.querySelector(".meter-mark").style.left = Math.max(0, Math.min(100, pct)) + "%";
      meter.querySelector(".meter-mark").classList.toggle("neg", value < 0);
      seq.innerHTML = "";
      const start = document.createElement("span");
      start.className = "seq-chip start";
      start.textContent = signed(pz.start);
      seq.appendChild(start);
      steps.forEach((s) => {
        const c = document.createElement("span");
        c.className = "seq-chip";
        c.textContent = s.value === 0 ? "0" : signed(s.value);
        seq.appendChild(c);
      });
      bridge.querySelectorAll(".plank").forEach((b) => {
        const on = steps.some((s) => s.id === b.dataset.id);
        b.classList.toggle("stepped", on);
        b.disabled = on || steps.length >= pz.need;
      });
      undoBtn.disabled = steps.length === 0;
    }

    pz.planks.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "plank" + (p.value < 0 ? " neg" : p.value === 0 ? " zero" : "");
      b.dataset.id = p.id;
      b.innerHTML = `<span class="plank-id">${p.id}</span><span class="plank-val">${p.value === 0 ? "0" : signed(p.value)}</span>`;
      b.setAttribute("aria-label", `${p.id} 발판, ${p.value === 0 ? "0" : signed(p.value)}`);
      b.addEventListener("click", () => {
        if (b.disabled) return;
        Sound.sfx.step();
        steps.push({ id: p.id, value: p.value });
        value += p.value;
        paint();
        meterPop(meter, p.value);
        if (kbMode && steps.length >= pz.need) focusKb(btn);
      });
      bridge.appendChild(b);
    });

    function reset() {
      value = pz.start;
      steps = [];
      clearFeedback();
      paint();
    }
    resetBtn.addEventListener("click", () => { Sound.sfx.click(); reset(); });
    undoBtn.addEventListener("click", () => {
      if (!steps.length) return;
      const last = steps.pop();
      value -= last.value;
      clearFeedback();
      Sound.sfx.click();
      paint();
    });
    paint();

    btn.addEventListener("click", () => {
      if (!steps.length) {
        setFeedback(fbBox, "chaewon", `발판을 하나도 안 밟았어. ${pz.need}장이야.`);
        Sound.sfx.wrong();
        return;
      }
      if (steps.length !== pz.need) {
        const shortHit = value === pz.target && steps.length < pz.need && pz.short;
        const overHit = steps.length > pz.need && pz.over;
        const t = shortHit || overHit || {
          who: "chaewon",
          text: steps.length < pz.need ? `${pz.need}장이야. 아직 ${pz.need - steps.length}장 남았어.` : `${pz.need}장이야. 더 밟으면 발판이 꺼져.`,
        };
        softBad(t.who, t.text, fbBox); /* 장수 부족은 탐색 — 오답으로 세지 않는다 */
        return;
      }
      if (value !== pz.target) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      btn.disabled = true;
      good();
      done();
    });

    fbBtn.addEventListener("click", () => {
      const inp = fallback.querySelector("input");
      const ids = (inp.value || "").toUpperCase().split(/[^A-Z]+/).filter(Boolean);
      if (!ids.length) {
        setFeedback(fbBox, "chaewon", "발판 이름을 네 개 적어. 예: B A F C");
        return;
      }
      if (ids.length !== pz.need) {
        setFeedback(fbBox, "chaewon", "발판 이름을 네 개만 적어. 예: B A F C");
        return;
      }
      reset();
      const okAll = ids.every((id) => pz.planks.some((p) => p.id === id));
      if (!okAll || new Set(ids).size !== ids.length) {
        setFeedback(fbBox, "chaewon", "A부터 F까지, 하나씩. 같은 발판을 두 번 밟을 수는 없어.");
        return;
      }
      ids.forEach((id) => {
        const p = pz.planks.find((x) => x.id === id);
        const el = bridge.querySelector(`.plank[data-id="${id}"]`);
        if (el && !el.disabled) {
          Sound.sfx.step();
          steps.push({ id: p.id, value: p.value });
          value += p.value;
        }
      });
      paint();
      const lastStep = steps[steps.length - 1];
      if (lastStep) meterPop(meter, lastStep.value);
      if (kbMode && steps.length >= pz.need) focusKb(btn);
    });
  }

  /* ───────────────────────── 퍼즐: tide (냉염 수레길) ───────────────────────── */
  function renderTide(body, pz, room, done) {
    const fbBox = feedbackHost(body);
    const stageBox = document.createElement("div");
    stageBox.className = "tide-stage";
    body.insertBefore(stageBox, fbBox);

    let unlocked = !pz.preQuestion;
    if (pz.preQuestion) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.preQuestion.prompt;
      stageBox.appendChild(q);
      const list = document.createElement("div");
      list.className = "opt-list compact";
      stageBox.appendChild(list);
      shuffle(pz.preQuestion.options).forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          if (opt.ok) {
            if (unlocked) return;
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            good();
            unlocked = true;
            clearFeedback();
            setTimeout(() => {
              stageBox.innerHTML = "";
              buildBoard();
              if (kbMode) focusKb(stageBox.querySelector(".tide-tile"));
            }, 560);
          } else {
            b.classList.add("bad");
            b.querySelector(".opt-mark").textContent = "×";
            bad(room, opt.who, opt.feedback, fbBox);
            setTimeout(() => { b.classList.remove("bad"); b.querySelector(".opt-mark").textContent = "◇"; }, 1400);
          }
        });
        list.appendChild(b);
      });
      return;
    }
    buildBoard();

    function buildBoard() {
      const meter = document.createElement("div");
      meter.className = "sign-meter";
      meter.innerHTML = `
        <div class="meter-top"><span class="meter-now">${signed(pz.start)}</span><span class="meter-label">수레의 자리</span></div>
        <div class="meter-track tide"><span class="meter-zero"></span><span class="meter-boat">⛵</span><span class="meter-mark"></span></div>
        <div class="meter-scale"><span>−10</span><span>0</span><span>+10</span></div>`;
      stageBox.appendChild(meter);

      const tiles = document.createElement("div");
      tiles.className = "tide-tiles";
      stageBox.appendChild(tiles);
      const seq = document.createElement("div");
      seq.className = "seq-strip";
      stageBox.appendChild(seq);

      const controls = document.createElement("div");
      controls.className = "puzzle-controls";
      const undoBtn = ghostButton("되돌리기");
      undoBtn.disabled = true;
      const resetBtn = ghostButton("처음부터");
      const btn = submitButton("수레길 건너기");
      controls.appendChild(undoBtn);
      controls.appendChild(resetBtn);
      controls.appendChild(btn);
      body.insertBefore(controls, fbBox);

      const fallback = document.createElement("div");
      fallback.className = "tape-fallback";
      fallback.innerHTML = `<label class="inline-num">이동 순서 <input type="text" inputmode="text" maxlength="18" placeholder="예: +1, −3, +2" aria-label="이동 순서"></label>`;
      const fbBtn = ghostButton("이 순서로 밟기");
      fallback.appendChild(fbBtn);
      /* 입력 후 Enter로도 밟을 수 있게 */
      fallback.querySelector("input").addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); fbBtn.click(); }
      });
      body.insertBefore(fallback, fbBox);

      let value = pz.start;
      let steps = [];
      let range = 10; /* 값이 ±10 밖으로 나가면 눈금을 5칸 단위로 넓힌다 */

      function paint() {
        range = Math.max(10, Math.ceil(Math.abs(value) / 5) * 5);
        const nowEl = meter.querySelector(".meter-now");
        nowEl.textContent = signed(value);
        nowEl.setAttribute("aria-live", "polite");
        nowEl.setAttribute("aria-label", "수레의 자리 " + signed(value));
        const pct = ((value + range) / (2 * range)) * 100;
        const mark = meter.querySelector(".meter-mark");
        mark.style.left = Math.max(0, Math.min(100, pct)) + "%";
        mark.classList.toggle("neg", value < 0);
        meter.querySelector(".meter-boat").style.left = Math.max(0, Math.min(100, pct)) + "%";
        meter.querySelector(".meter-scale").innerHTML = `<span>${signed(-range)}</span><span>0</span><span>+${range}</span>`;
        seq.innerHTML = "";
        const s0 = document.createElement("span");
        s0.className = "seq-chip start";
        s0.textContent = signed(pz.start);
        seq.appendChild(s0);
        steps.forEach((s) => {
          const c = document.createElement("span");
          c.className = "seq-chip" + (s.value < 0 ? " neg" : s.value === 0 ? " zero" : "");
          c.textContent = s.label;
          seq.appendChild(c);
        });
        tiles.querySelectorAll(".tide-tile").forEach((t) => {
          const on = steps.some((s) => s.key === t.dataset.key);
          t.classList.toggle("used", on);
          t.disabled = on || steps.length >= pz.need;
        });
        undoBtn.disabled = steps.length === 0;
      }
      pz.tiles.forEach((t, i) => {
        const b = document.createElement("button");
        b.type = "button";
        const label = t.label != null ? t.label : (t.value === 0 ? "0" : signed(t.value));
        b.className = "tide-tile" + (t.value < 0 ? " neg" : t.value === 0 ? " zero" : "");
        b.dataset.key = "t" + i;
        b.innerHTML = `<span class="wave"></span><span class="tile-val">${label}</span>`;
        b.setAttribute("aria-label", `타일 ${label}`);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          Sound.sfx.water();
          steps.push({ key: b.dataset.key, value: t.value, label });
          value += t.value;
          paint();
          meterPop(meter, t.value);
          if (kbMode && steps.length >= pz.need) focusKb(btn);
        });
        tiles.appendChild(b);
      });
      function reset() {
        value = pz.start;
        steps = [];
        clearFeedback();
        paint();
      }
      resetBtn.addEventListener("click", () => { Sound.sfx.click(); reset(); });
      undoBtn.addEventListener("click", () => {
        if (!steps.length) return;
        const last = steps.pop();
        value -= last.value;
        clearFeedback();
        Sound.sfx.click();
        paint();
      });
      paint();

      btn.addEventListener("click", () => {
        if (steps.length !== pz.need) {
          const shortHit = value === pz.target && steps.length < pz.need && pz.short;
          const overHit = steps.length > pz.need && pz.over;
          const t = shortHit || overHit || {
            who: "chaewon",
            text: steps.length < pz.need ? `${pz.need}장이야. 아직 ${pz.need - steps.length}장 남았어.` : `${pz.need}장이야. 더 밟으면 수레가 멈춰.`,
          };
          softBad(t.who, t.text, fbBox); /* 장수 부족은 탐색 — 오답으로 세지 않는다 */
          return;
        }
        if (value !== pz.target) {
          bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          return;
        }
        btn.disabled = true;
        good();
        done();
      });

      fbBtn.addEventListener("click", () => {
        const inp = fallback.querySelector("input");
        const raw = (inp.value || "").replace(/−/g, "-").split(",").map((s) => s.trim()).filter(Boolean);
        if (raw.length !== pz.need) {
          setFeedback(fbBox, "chaewon", `${pz.need}개를 쉼표로 나눠 적어.`);
          return;
        }
        const wanted = raw.map((s) => Number(s));
        if (wanted.some((n) => !isFinite(n))) {
          setFeedback(fbBox, "chaewon", "수만 적어. 부호는 꼭 붙이고.");
          return;
        }
        const pool = pz.tiles.map((t, i) => ({ ...t, key: "t" + i }));
        reset();
        wanted.slice(0, pz.need).forEach((w) => {
          const idx = pool.findIndex((p) => !p.__used && p.value === w);
          if (idx >= 0) {
            const p = pool[idx];
            p.__used = true;
            steps.push({ key: p.key, value: p.value, label: p.label != null ? p.label : (p.value === 0 ? "0" : signed(p.value)) });
            value += p.value;
          }
        });
        if (steps.length !== pz.need) {
          reset();
          setFeedback(fbBox, "chaewon", "그 수가 타일이랑 맞지 않아. 타일에 적힌 수만 밟을 수 있어.");
          return;
        }
        paint();
        if (kbMode && steps.length >= pz.need) focusKb(btn);
      });
    }
  }

  /* ───────────────────────── 퍼즐: ink (냉염 도가니) ───────────────────────── */
  function renderInk(body, pz, room, done) {
    const dots = document.createElement("div");
    dots.className = "order-dots";
    pz.orders.forEach((o, i) => {
      const d = document.createElement("span");
      d.className = "order-dot";
      d.dataset.i = i;
      d.textContent = i + 1;
      dots.appendChild(d);
    });
    body.appendChild(dots);

    const stageBox = document.createElement("div");
    stageBox.className = "ink-stage";
    body.appendChild(stageBox);
    const fbBox = feedbackHost(body);

    let idx = 0;
    let busy = false;
    function paintDots() {
      dots.querySelectorAll(".order-dot").forEach((d, i) => {
        d.classList.toggle("now", i === idx);
        d.classList.toggle("ok", i < idx);
      });
    }
    function renderOrder() {
      busy = false;
      const order = pz.orders[idx];
      clearFeedback();
      if (!order) { done(); return; }
      paintDots();
      stageBox.innerHTML = "";

      const card = document.createElement("div");
      card.className = "ink-order";
      card.innerHTML = `
        <div class="ink-expr">${esc(order.expr)}</div>
        <div class="ink-bench"></div>
        <div class="ink-basin"><span class="basin-liquid"></span><span class="basin-fog"></span><span class="basin-label">그릇</span></div>
        <div class="ink-result" hidden></div>`;
      stageBox.appendChild(card);

      const bench = card.querySelector(".ink-bench");
      const basin = card.querySelector(".ink-basin");
      const liquid = card.querySelector(".basin-liquid");
      /* 그릇 색이 부호 규칙과 어긋나거나 답을 알려 주지 않게:
         섞는 중과 답을 고르는 동안은 중립색, 정답을 제출한 뒤에만 결과 색(붉음=+, 푸름=−) */
      const paintBasin = (mode) => {
        if (!liquid) return;
        if (mode === "neutral") {
          liquid.style.background = "radial-gradient(circle at 40% 40%, #9a8fc0, #3d3654)";
          liquid.style.opacity = ".95";
          basin.setAttribute("aria-label", "그릇 · 섞이는 중 (색은 아직 정해지지 않음)");
        } else if (mode === "plus" || mode === "minus") {
          liquid.style.background = mode === "plus"
            ? "radial-gradient(circle at 40% 40%, #ef6a70, #8d2a32)"
            : "radial-gradient(circle at 40% 40%, #6f9de8, #21395f)";
          liquid.style.opacity = "1";
          basin.setAttribute("aria-label", mode === "plus" ? "그릇 · 화염 룬 (+)" : "그릇 · 냉기 룬 (−)");
        } else {
          liquid.style.background = ""; liquid.style.opacity = "";
          basin.removeAttribute("aria-label");
        }
      };
      const result = card.querySelector(".ink-result");
      let poured = 0;

      order.factors.forEach((f) => {
        const b = document.createElement("button");
        b.type = "button";
        const fs = signOf(f.sign);
        b.className = "ink-bottle " + (fs === "-" ? "blue" : "red");
        b.innerHTML = `<span class="cap">${fs === "-" ? "−" : "+"}</span><span class="glass"><span class="liquid"></span></span><span class="mag">${f.mag}</span>`;
        b.setAttribute("aria-label", `룬가루 단지 ${fs === "-" ? "냉기" : "화염"} ${f.mag}`);
        b.addEventListener("click", () => {
          if (b.classList.contains("poured")) return;
          b.classList.add("poured");
          b.disabled = true;
          Sound.sfx.bottle();
          poured++;
          basin.classList.add("has-" + (fs === "-" ? "blue" : "red"));
          basin.classList.toggle("mixing", poured === order.factors.length);
          if (poured === order.factors.length) paintBasin("neutral");
          if (poured === order.factors.length) {
            setTimeout(() => {
              basin.classList.remove("mixing");
              basin.classList.add("mixed");
              showResult();
            }, 720);
          } else if (kbMode) {
            /* 키보드로 병을 누르면 그 병이 꺼지며 초점이 body로 튀지 않게 다음 병으로 */
            focusKb(bench.querySelector(".ink-bottle:not([disabled])"));
          }
        });
        bench.appendChild(b);
      });

      function showResult() {
        result.hidden = false;
        result.innerHTML = "";
        const q = document.createElement("div");
        q.className = "puzzle-question small";
        q.textContent = "결과 룬의 색(부호)과 수는?";
        result.appendChild(q);

        const colors = document.createElement("div");
        colors.className = "color-row";
        const chips = [
          { sign: "+", label: "화염 룬 (+)", cls: "red" },
          { sign: "-", label: "냉기 룬 (−)", cls: "blue" },
        ];
        let picked = null;
        shuffle(chips).forEach((c) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "color-chip " + c.cls;
          b.textContent = c.label;
          b.addEventListener("click", () => {
            if (busy) return;
            colors.querySelectorAll(".color-chip").forEach((x) => x.classList.remove("on"));
            b.classList.add("on");
            picked = c.sign;
            Sound.sfx.click();
          });
          colors.appendChild(b);
        });
        result.appendChild(colors);

        const row = document.createElement("div");
        row.className = "ink-answer-row";
        row.innerHTML = `<label class="field inline-field"><span>수</span><input type="text" inputmode="numeric" maxlength="4" placeholder="?" aria-label="결과의 수"></label>`;
        result.appendChild(row);
        const input = row.querySelector("input");
        input.addEventListener("input", () => {
          /* 크기 칸이지만 맨 앞의 −는 받아 둔다 — 부호를 함께 적은 학생에게는
             왜 틀렸는지(magTraps "-6" 같은 안내)를 돌려주고, 아니면 수만 남긴다 */
          let v = input.value.replace(/[−–—]/g, "-").replace(/[^0-9-]/g, "");
          v = v.replace(/(?!^)-/g, "");
          if (v !== input.value) input.value = v;
          clearFeedback();
        });
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); check(); } });

        const btn = submitButton("섞기");
        const act = document.createElement("div");
        act.className = "puzzle-actions";
        act.appendChild(btn);
        result.appendChild(act);

        function check() {
          if (busy) return; /* 빠른 연타로 다음 주문을 건너뛰지 않게 */
          if (Date.now() < cooldownUntil) return; /* 3연속 오답 잠금 중에는 Enter로도 제출되지 않게 */
          if (!picked) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "chaewon", "색을 먼저 골라. 부호가 정해져야 수를 셀 수 있어.");
            return;
          }
          const typed = normNum(input.value);
          const mag = numVal(typed);
          if (typed === "" || typed === "-" || !isFinite(mag)) {
            Sound.sfx.wrong();
            setFeedback(fbBox, "chaewon", "수도 적어. 크기가 있어야 값이 돼.");
            if (!noAutoInputFocus()) { try { input.focus(); } catch (e) {} }
            return;
          }
          if (picked !== order.sign) {
            basin.classList.remove("cleared");
            basin.classList.add("fogged");
            const t = (order.signTraps && order.signTraps[picked]) || pz.wrong;
            bad(room, t.who, t.text, fbBox);
            return;
          }
          if (mag !== order.mag) {
            basin.classList.add("fogged");
            const t = (order.magTraps && order.magTraps[String(mag)]) || pz.wrong;
            bad(room, t.who, t.text, fbBox);
            if (!noAutoInputFocus()) { try { input.focus(); input.select(); } catch (e) {} }
            return;
          }
          busy = true;
          btn.disabled = true;
          input.disabled = true;
          result.querySelectorAll(".color-chip").forEach((x) => { x.disabled = true; });
          basin.classList.remove("fogged");
          paintBasin(order.sign === "+" ? "plus" : "minus"); /* 제출·정답 뒤에만 결과 색 */
          good();
          input.blur();
          setTimeout(() => {
            idx++;
            if (idx >= pz.orders.length) { done(); return; }
            renderOrder();
            if (kbMode) focusKb(stageBox.querySelector(".ink-bottle:not([disabled])"));
          }, 760);
        }
        btn.addEventListener("click", check);
        if (kbMode) focusKb(colors.querySelector(".color-chip"));
        /* 병을 다 부으면 결과 고르는 칸이 시트 아래로 밀려 보이지 않는다 — 보이는 자리로 올린다 */
        requestAnimationFrame(() => result.scrollIntoView({ block: "nearest", behavior: "smooth" }));
      }
    }
    renderOrder();
  }

  /* ───────────────────────── 퍼즐: sort (수직선 룬걸이) ───────────────────────── */
  function renderSort(body, pz, room, done) {
    const dir = document.createElement("div");
    dir.className = "sort-dir";
    dir.innerHTML = `<span>← 작은 수</span><span>큰 수 →</span>`;
    body.appendChild(dir);
    const seqBox = document.createElement("div");
    seqBox.className = "sort-seq";
    body.appendChild(seqBox);
    const poolBox = document.createElement("div");
    poolBox.className = "sort-pool";
    body.appendChild(poolBox);
    const sortHint = document.createElement("p");
    sortHint.className = "mini-hint";
    sortHint.textContent = "룬패를 누르면 왼쪽 칸부터 차례로 걸립니다. 잘못 걸었으면 ‘마지막 룬패 빼기’를 누르세요.";
    body.appendChild(sortHint);
    const fbBox = feedbackHost(body);
    const controls = document.createElement("div");
    controls.className = "puzzle-controls";
    const undoBtn = ghostButton("마지막 룬패 빼기");
    undoBtn.disabled = true;
    const resetBtn = ghostButton("처음부터");
    const btn = submitButton("룬패 걸기");
    controls.appendChild(undoBtn);
    controls.appendChild(resetBtn);
    controls.appendChild(btn);
    body.insertBefore(controls, fbBox);

    const order = [];
    function paint() {
      seqBox.innerHTML = "";
      pz.cards.forEach((c, i) => {
        const slot = document.createElement("span");
        slot.className = "sort-slot" + (order[i] ? " filled" : "");
        slot.textContent = order[i] ? order[i].label : "?";
        seqBox.appendChild(slot);
      });
      poolBox.querySelectorAll(".price-tag").forEach((t) => {
        const used = order.some((c) => c.id === t.dataset.id);
        t.classList.toggle("used", used);
        t.disabled = used;
      });
      undoBtn.disabled = order.length === 0;
    }
    const shuffled = shuffle(pz.cards);
    shuffled.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "price-tag";
      b.dataset.id = c.id;
      b.innerHTML = `<span class="tag-hole"></span><span class="tag-val">${esc(c.label)}</span>`;
      b.setAttribute("aria-label", `룬패 ${c.label}`);
      b.addEventListener("click", () => {
        if (b.disabled) return;
        if (order.length >= pz.cards.length) return;
        Sound.sfx.paper();
        order.push(c);
        paint();
        if (kbMode && order.length >= pz.cards.length) focusKb(btn);
      });
      poolBox.appendChild(b);
    });
    function reset() {
      order.length = 0;
      clearFeedback();
      paint();
    }
    resetBtn.addEventListener("click", () => { Sound.sfx.click(); reset(); });
    undoBtn.addEventListener("click", () => {
      if (!order.length) return;
      order.pop();
      clearFeedback();
      Sound.sfx.click();
      paint();
      if (kbMode && undoBtn.disabled) focusKb(poolBox.querySelector(".price-tag:not([disabled])"));
    });
    paint();

    btn.addEventListener("click", () => {
      if (order.length !== pz.cards.length) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "chaewon", "여섯 장을 모두 걸어야 해.");
        return;
      }
      const sorted = pz.cards.slice().sort((a, b) => a.value - b.value);
      for (let i = 0; i < sorted.length; i++) {
        if (order[i].id !== sorted[i].id) {
          const nextId = order[i + 1] ? order[i + 1].id : "";
          const pair = order[i].id + "-" + nextId;
          const pair2 = order[i - 1] ? order[i - 1].id + "-" + order[i].id : null;
          const t = (pz.wrongPairs && (pz.wrongPairs[pair] || pz.wrongPairs[pair2])) || pz.wrong;
          bad(room, t.who, t.text, fbBox);
          return;
        }
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ───────────────────────── 퍼즐: balance (영의 저울) ───────────────────────── */
  function renderBalance(body, pz, room, done) {
    const stage = document.createElement("div");
    stage.className = "scale-stage";
    body.appendChild(stage);
    const rack = document.createElement("div");
    rack.className = "weight-rack";
    body.appendChild(rack);
    const balHint = document.createElement("p");
    balHint.className = "mini-hint";
    balHint.textContent = "추를 누르면 +쪽 접시에 올라가고, 접시 위의 추를 누르면 내려옵니다.";
    body.appendChild(balHint);
    const fbBox = feedbackHost(body);
    const controls = document.createElement("div");
    controls.className = "puzzle-controls";
    const resetBtn = ghostButton("모두 내리기");
    const btn = submitButton("저울 세우기");
    controls.appendChild(resetBtn);
    controls.appendChild(btn);
    body.insertBefore(controls, fbBox);
    const afterBox = document.createElement("div");
    afterBox.className = "after-wrap";
    body.insertBefore(afterBox, fbBox);

    let plus = [];
    let angle = -6;
    let submittedAngle = null; /* 제출 전에는 기울기·합·수평 표시로 정답을 알려 주지 않는다 */
    let locked = false; /* 수평이 되면 추를 더 못 옮긴다 — 접시가 다시 기우는데 ‘수평’이라는 문구가 남지 않게 */

    function sumPlus() { return plus.reduce((s, w) => s + w.value, 0); }
    function paint() {
      const s = sumPlus();
      const diff = s + pz.fixedValue;
      angle = locked ? 0 : (submittedAngle == null ? -6 : submittedAngle);
      stage.innerHTML = `
        <div class="beam" style="transform:rotate(${angle}deg)">
          <span class="beam-pivot"></span>
          <span class="pan plus"><span class="pan-rope"></span><span class="pan-bowl"></span></span>
          <span class="pan minus"><span class="pan-rope"></span><span class="pan-bowl"></span></span>
        </div>
        <div class="pan-trays">
          <div class="tray plus-tray"><div class="tray-head">+쪽 접시</div><div class="tray-body"></div></div>
          <div class="tray minus-tray"><div class="tray-head">−쪽 접시</div><div class="tray-body"><span class="weight-chip fixed">${esc(pz.fixedLabel)} ${signed(pz.fixedValue)}</span></div></div>
        </div>`;
      stage.querySelectorAll(".pan").forEach((p) => {
        p.style.transform = `rotate(${-angle}deg)`;
      });
      const tray = stage.querySelector(".plus-tray .tray-body");
      if (!plus.length) tray.innerHTML = '<span class="tray-empty">추를 올려 보세요</span>';
      plus.forEach((w) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "weight-chip on" + (w.value < 0 ? " neg" : "");
        chip.innerHTML = `${esc(w.id)} <b>${signed(w.value)}</b>`;
        chip.setAttribute("aria-label", `${w.id} 추를 +쪽에서 내리기`);
        chip.disabled = locked;
        chip.addEventListener("click", () => {
          if (locked) return;
          Sound.sfx.metal();
          submittedAngle = null; /* 다시 조작하면 제출 판정 표시를 거둔다 */
          plus = plus.filter((x) => x.id !== w.id);
          paint();
          paintRack();
          if (kbMode) {
            /* 내린 추가 다시 켜진 추 단추로 초점을 돌려 준다 */
            const back = [...rack.querySelectorAll(".rack-weight")].find((x) => {
              const idEl = x.querySelector(".w-id");
              return idEl && idEl.textContent.trim() === w.id;
            });
            focusKb(back || rack.querySelector(".rack-weight:not([disabled])") || btn);
          }
        });
        tray.appendChild(chip);
      });
      stage.classList.toggle("level", locked);
    }
    function paintRack() {
      rack.innerHTML = "";
      pz.weights.forEach((w) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "rack-weight" + (w.value < 0 ? " neg" : "");
        const on = plus.some((x) => x.id === w.id);
        b.classList.toggle("used", on);
        b.disabled = on || locked;
        b.innerHTML = `<span class="w-id">${esc(w.id)}</span><span class="w-val">${signed(w.value)}</span>`;
        b.setAttribute("aria-label", `${w.id} 추 ${signed(w.value)}를 +쪽에 올리기`);
        b.addEventListener("click", () => {
          Sound.sfx.metal();
          submittedAngle = null;
          plus.push(w);
          paint();
          paintRack();
          if (kbMode) focusKb(rack.querySelector(".rack-weight:not([disabled])") || btn);
        });
        rack.appendChild(b);
      });
    }
    resetBtn.addEventListener("click", () => {
      Sound.sfx.click();
      submittedAngle = null;
      plus = [];
      clearFeedback();
      paint();
      paintRack();
    });
    paint();
    paintRack();

    btn.addEventListener("click", () => {
      if (!plus.length) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "chaewon", "추를 하나도 안 올렸어. +쪽 합이 19가 되어야 해.");
        return;
      }
      const s = sumPlus();
      if (s === pz.target) {
        btn.disabled = true;
        resetBtn.disabled = true;
        stage.classList.add("level");
        good();
        showAfter(s);
        return;
      }
      submittedAngle = Math.max(-9, Math.min(9, (s + pz.fixedValue) * 0.45));
      paint(); paintRack();
      if (s < pz.target) bad(room, pz.under.who, pz.under.text, fbBox);
      else bad(room, pz.over.who, pz.over.text, fbBox);
    });

    function showAfter(s) {
      locked = true;
      paint();
      paintRack();
      afterBox.innerHTML = "";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.after.prompt;
      afterBox.appendChild(q);
      const note = document.createElement("div");
      note.className = "data-note";
      note.textContent = `+쪽 ${signed(s)} · −쪽 ${signed(pz.fixedValue)} · 저울 수평`;
      afterBox.appendChild(note);
      buildFields(afterBox, pz.after.fields);
      const b2 = submitButton("각인에 새기기");
      const row = document.createElement("div");
      row.className = "puzzle-actions";
      row.appendChild(b2);
      afterBox.appendChild(row);
      b2.addEventListener("click", () => {
        const vals = readFields(afterBox);
        const f = pz.after.fields[0];
        if (vals[f.key] === "") {
          Sound.sfx.wrong();
          setFeedback(fbBox, "chaewon", "빈칸을 채워.");
          focusEmptyField(afterBox);
          return;
        }
        const trap = findTrap(pz.after.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(afterBox, pz.after.fields, vals); return; }
        if (!numEq(vals[f.key], f.answer)) {
          const w = pz.wrong || { who: "chaewon", text: "두 접시를 합쳐야 해. (−19)와 (+19)를 더한 값." };
          bad(room, w.who, w.text, fbBox);
          focusWrongField(afterBox, pz.after.fields, vals);
          return;
        }
        b2.disabled = true;
        good();
        done();
      });
      afterBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
      if (kbMode) focusKb(afterBox.querySelector("input[data-key]"));
    }
  }

  /* ───────────────────────── 퍼즐: final (마지막 각인) ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    buildFields(body, pz.fields, pz.fields.some((f) => f.decimal));
    const q = document.createElement("div");
    q.className = "puzzle-question small";
    q.textContent = pz.line.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    shuffle(pz.line.options).forEach((opt) => {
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
    /* 이 퍼즐은 선택지가 길어 모바일에서 sticky 하단 버튼이 정답 선택지를 가린다 —
       버튼은 흐름 끝에 두어 선택지를 다 본 뒤 누르게 한다 */
    row.className = "puzzle-actions final-actions";
    row.appendChild(btn);
    body.appendChild(row);

    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "chaewon", "값부터. 세 칸을 다 채워.");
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
        setFeedback(fbBox, "chaewon", "마지막 줄을 아직 고르지 않았어.");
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
      shuffle(pz.writer.options).forEach((w) => {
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
      /* 키보드로 '마지막 줄 쓰기'를 눌러 작성자 칸이 열리면 바로 고를 수 있게 초점을 옮긴다 */
      if (kbMode) {
        const firstW = wl.querySelector(".opt");
        if (firstW) setTimeout(() => { try { firstW.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 30);
      }
      writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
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
        { kicker: "FINALE · 겉봉인 여섯 고리", name: "영의 저울 앞", topic: "속봉인이 드러난다 · 반쯤 녹은 화덕" },
        "두 번째 겉봉인",
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 속봉인 해제", name: "대종의 두 번째 톱니", topic: "불씨가 돌아오다", trueStage: true },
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
  const HINT_STEPS = ["접근", "식", "단서"];
  function openHints() {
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
    /* 첫 초점은 ‘닫기’가 아니라 ‘단서 열기’ — 키보드로 열고 Enter를 눌러도 닫히지 않고 단서가 열린다 */
    const hintClose = $("hintModal").querySelector(".modal-actions .btn-ghost");
    openModal("hintModal", !btn.disabled ? btn : hintClose);
  }
  function revealHint() {
    const now = Date.now();
    if (now - hintLock < 260) return; /* 연타로 단서를 한꺼번에 열지 않게 */
    hintLock = now;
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
    /* 이번 여정에서 실제로 거친 단계만 집계 — 재플레이 때 지난 판 기록이 섞이지 않게 */
    let hints = 0;
    let wrong = 0;
    const journey = state.journeyStages || {};
    const stages = [1, 2].filter((n) => journey[n]);
    (stages.length ? stages : [state.stage]).forEach((n) => {
      hints += Object.values(prog(n).hints).reduce((a, b) => a + (Number(b) || 0), 0);
      wrong += Object.values(prog(n).wrong).reduce((a, b) => a + (Number(b) || 0), 0);
    });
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

    const src = kind === "true" ? "./assets/video/ending-true.mp4" : "./assets/video/ending-normal.mp4";
    let done = false;
    Sound.stopBgm();
    wrap.hidden = false;
    wrap.classList.remove("off");
    v.src = src;
    v.load();
    v.currentTime = 0;
    v.volume = Math.max(0.15, state.vol);
    v.muted = !state.sfx;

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
    /* 처음 끝낸 판에서만 시간을 확정한다. 여정에서 거친 단계 시간을 합산해
       1→2단계로 이어 가도, 암호로 바로 들어와도 같은 기준으로 센다. */
    const endStage = kind === "true" ? 2 : 1;
    state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
    state.journeyStages = state.journeyStages || { 1: false, 2: false };
    state.journeyStages[endStage] = true;
    if (!prog(endStage).endingSeen) state.elapsedByStage[endStage] = sessionElapsed();
    state.elapsed = [1, 2].filter((n) => state.journeyStages[n])
      .reduce((sum, n) => sum + Math.max(0, Number(state.elapsedByStage[n]) || 0), 0);
    state.elapsedBase = Math.max(0, Number(state.elapsedByStage[state.stage]) || 0);
    state.stageStartedAt = 0; /* 엔딩 화면에 머무는 시간은 세지 않는다 */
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
    const score = Math.max(0, 420 - hints * 3 - wrong * 6 + bonus); /* 힌트 페널티(3) < 오답 페널티(6) */
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || DEFAULT_NAME)}</b> · ${esc(GAME.meta.title)} EP02 ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">기록 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서</div><div class="v">${hints}</div></div>
      <div class="stat"><div class="k">오답</div><div class="v">${wrong}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;
    $("letterTitle").textContent = end.letterTitle;
    $("letterBody").textContent = fillName(end.letter.join("\n"));
    $("endOutro").textContent = fillName(end.outro);

    const pcard = $("passwordCard");
    pcard.hidden = kind !== "normal";
    $("passwordCode").textContent = kind === "normal" ? GAME.meta.password : "••••••";
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">속봉인 너머 · 진실</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(GAME.characters[t.who] ? GAME.characters[t.who].name : "")} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">룬은 언제나 검산에서 이깁니다.</span></div>`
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
      syncTitleControls();
      Sound.stopBgm();
      if (state.bgm) setTimeout(() => Sound.playBgm(), 400);
    };
    $("toStage2Btn").onclick = () => {
      stopEndingFilm();
      closeAllModals();
      startStage(2, { label: "2단계 · 속봉인", journeyKeep: true });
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
    if (!state.unlocked && !state.normalSeen) return; /* 해금 전에는 복사도 노출도 없다 */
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
    if ($("passwordMsg").classList.contains("ok")) return;
    const raw = ($("passwordInput").value || "").trim().toUpperCase().replace(/\s+/g, "");
    const ok = /^DOOR2[-–]?0$/.test(raw);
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
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });
    $("startBtn").addEventListener("click", () => {
      const name = ($("playerName").value || "").trim();
      /* 이어서 할 1단계 기록이 있는데 확인 없이 덮어쓰지 않는다 */
      if (hasProgress(1) && !stageComplete(1)) {
        const p1 = prog(1);
        const room = GAME.stages[1].rooms[Math.min(p1.room || 0, GAME.stages[1].rooms.length - 1)];
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || DEFAULT_NAME} · 봉인 ${solvedCount(1)}/${GAME.stages[1].rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 봉인·단서 기록이 지워집니다.`;
        Sound.sfx.click();
        openModal("restartModal");
        /* Enter를 잘못 눌러 기록이 지워지지 않게, 기본 초점은 안전한 ‘이어하기’에 둔다 */
        setTimeout(() => { try { $("restartContinueBtn").focus(); } catch (e) {} }, 100);
        return;
      }
      beginJourney(name);
    });
    $("restartContinueBtn").addEventListener("click", () => {
      Sound.sfx.click();
      closeModal("restartModal");
      continueGame();
    });
    $("restartNewBtn").addEventListener("click", () => {
      Sound.sfx.click();
      closeModal("restartModal");
      beginJourney(($("playerName").value || "").trim());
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
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol);
      save();
    });
    $("showCodeBtn").addEventListener("click", () => {
      if (!state.unlocked && !state.normalSeen) return;
      $("showCodeBtn").textContent = GAME.meta.password; /* 누른 뒤에만 보여 준다 */
      copyPassword();
    });
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      if (state.stageStartedAt) { /* 타이틀에 머무는 시간은 세지 않는다 */
        state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
        state.elapsedByStage[state.stage] = sessionElapsed();
        state.elapsedBase = state.elapsedByStage[state.stage];
        state.stageStartedAt = 0;
      }
      save();
      showScreen("screen-title");
      refreshContinue();
      syncTitleControls();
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
      clearInterval(resetTick); clearTimeout(resetTimer);
      resetting = true; /* pagehide·visibilitychange의 leave()가 저장을 되살리지 않게 */
      clearSave();
      resetArmed = false;
      location.reload();
    });

    $("explainClose").addEventListener("click", () => closeModal("explainModal"));
    $("hintBtn").addEventListener("click", () => { if (!dialogueOpen()) openHints(); });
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


    /* 겹친 핫스팟 — 누른 자리에서 가장 가까운 것 하나만 연다 (좌표는 그대로).
       터치 화면에서는 이름표(라벨)도 눌린다 — 이름표를 눌렀는데 옆 물건이 열리던 일을 막고,
       이름표의 물건을 연다. (이름표가 다른 핫스팟 원 위에 걸친 자리만 그 원을 따른다) */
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

    /* 틀린 문구가 상태 변경 뒤에 남지 않게 — 퍼즐을 조작하면 피드백을 지운다.
       pointerdown 에서 지우면 그 자리에서 시트가 다시 흘러내려, 그 클릭이 엉뚱한 곳에 떨어진다.
       클릭이 이미 정해진 뒤(click)에 지운다. */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const clearPuzzleFeedback = () => { const fb = pbody.querySelector(".fb"); if (fb) fb.remove(); };
      pbody.addEventListener("click", (e) => {
        if (e.target && e.target.closest && e.target.closest(".btn-primary")) return;
        clearPuzzleFeedback();
      }, true);
      pbody.addEventListener("input", clearPuzzleFeedback, true);
    })();
    /* 3연속 오답 잠금 중에는 마우스·키보드·스크립트 click() 모두 퍼즐에 닿지 않게 한다
       (pointer-events:none·disabled 단추만으로는 입력칸 Enter 가 제출 함수를 바로 부를 수 있다) */
    (function () {
      const pbody = $("puzzleBody");
      if (!pbody) return;
      const locked = () => { return pbody.dataset.cd === "1"; };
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
      /* 문서 쪽 전역 처리로 새어 나가 한 번에 두 줄이 넘어가지 않게 막는다 */
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); advanceDialogue(); }
    });
    $("guideFab").addEventListener("click", () => { if (dialogueOpen()) return; Sound.sfx.click(); if (dialogueState.last.length) say(dialogueState.last, { replay: true }); });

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
        /* 퍼즐·해설 모달은 바깥을 잘못 눌러 닫히지 않는다 — × 버튼·Esc·확인 버튼으로만 닫는다 */
        if (e.target === m && m.id !== "puzzleModal" && m.id !== "explainModal") closeModal(m);
        if (e.target.closest("[data-close]")) closeModal(m);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const logPanel = $("dlgLogPanel");
        if (logPanel && !logPanel.hidden && logPanel.style.display !== "none") { closeDialogueLog(); return; }
        if (intro.active) { endIntro(true); return; }
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        /* 엔딩 컷신이 떠 있으면 Esc로 건너뛴다 */
        const cinema = $("endCinema");
        if (cinema && !cinema.hidden) { if (endFilm.finish) endFilm.finish(); return; }
        if (!$("dialogue").classList.contains("hidden")) skipDialogue();
        return;
      }
      /* 모달 안에서 Tab이 배경(핫스팟·본문)으로 새지 않게 초점을 모달 안에 가둔다 */
      if (e.key === "Tab" && anyModalOpen()) {
        const open = document.querySelector(".modal.open");
        const list = Array.prototype.slice.call(open.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )).filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden");
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        const act = document.activeElement;
        if (!open.contains(act)) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
        /* 터치에서 시트 카드(tabindex=-1)에 초점이 있을 때 Shift+Tab이 뒤 화면으로 새지 않게 안쪽 끝으로 */
        if (list.indexOf(act) === -1) { e.preventDefault(); (e.shiftKey ? last : first).focus({ preventScroll: true }); return; }
        if (e.shiftKey && act === first) { e.preventDefault(); last.focus({ preventScroll: true }); return; }
        if (!e.shiftKey && act === last) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사창이 열려 있는 동안에는 ←/→로 방을 넘기지 않는다 — 대사가 끊기지 않게 */
        if ($("dialogue").classList.contains("hidden")) {
          if (e.key === "ArrowRight") goRoom(1);
          if (e.key === "ArrowLeft") goRoom(-1);
        }
      }
      if ((e.key === " " || e.key === "Enter") && $("screen-game").classList.contains("active")) {
        const tag = document.activeElement.tagName;
        /* 대사창이 열려 있으면 핫스팟에 초점이 남아 있어도 대사를 넘긴다 */
        const dlgOpen = !$("dialogue").classList.contains("hidden");
        const inDlgControls = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest(".dlg-controls"));
        if (dlgOpen && !inDlgControls && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          advanceDialogue();
        }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function cleanCountMap(obj, cap) {
    const out = {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
    Object.keys(obj).slice(0, 200).forEach((k) => {
      const v = Math.floor(Number(obj[k]));
      if (typeof k === "string" && k.length <= 64 && isFinite(v) && v > 0) out[k] = Math.min(cap, v);
    });
    return out;
  }
  function cleanFlagMap(obj) {
    const out = {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
    Object.keys(obj).slice(0, 200).forEach((k) => {
      if (typeof k === "string" && k.length <= 64 && obj[k]) out[k] = true;
    });
    return out;
  }
  function cleanProgress(p, stageNo) {
    const base = blankProgress();
    if (!p || typeof p !== "object" || Array.isArray(p)) return base;
    const rooms = (GAME.stages[stageNo] && GAME.stages[stageNo].rooms) || [];
    const roomIds = new Set(rooms.map((r) => r.id));
    const onlyRooms = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => roomIds.has(k)));
    base.solved = onlyRooms(cleanFlagMap(p.solved));
    base.found = cleanFlagMap(p.found);
    base.visited = onlyRooms(cleanFlagMap(p.visited));
    base.hints = onlyRooms(cleanCountMap(p.hints, 99));
    base.wrong = onlyRooms(cleanCountMap(p.wrong, 999));
    base.items = cleanFlagMap(p.items);
    if (GAME.items) base.items = Object.fromEntries(Object.entries(base.items).filter(([k]) => GAME.items[k]));
    base.room = Number.isInteger(p.room) ? Math.max(0, Math.min(Math.max(0, rooms.length - 1), p.room)) : 0;
    base.endingSeen = !!p.endingSeen;
    base.tipShownOnce = !!p.tipShownOnce;
    if (p.solvedAt && typeof p.solvedAt === "object" && !Array.isArray(p.solvedAt)) {
      base.solvedAt = {};
      Object.keys(p.solvedAt).forEach((k) => {
        const v = Number(p.solvedAt[k]);
        if (roomIds.has(k) && isFinite(v) && v > 0) base.solvedAt[k] = v;
      });
    }
    return base;
  }
  /* 저장본 검증 — 손상·구버전 세이브의 잘못된 형식을 기본값으로 메우고 범위를 clamp 한다 */
  function applySaved(saved) {
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return false;
    const s = saved;
    const clampNum = (v, lo, hi, fallback) => {
      const n = Number(v);
      return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
    };
    state.name = typeof s.name === "string" ? s.name.trim().slice(0, 14) : state.name;
    if (state.name === "장부 수선공" || state.name === "기록자") state.name = DEFAULT_NAME; /* 구버전 기본값 */
    state.stage = s.stage === 2 ? 2 : 1;
    state.bgm = s.bgm !== false;
    state.sfx = s.sfx !== false;
    state.vol = clampNum(s.vol, 0, 1, state.vol);
    state.bright = clampNum(s.bright, 0.5, 1.3, state.bright);
    state.normalSeen = !!s.normalSeen;
    state.trueSeen = !!s.trueSeen;
    state.unlocked = !!s.unlocked || state.normalSeen || state.trueSeen;
    state.progress = { 1: cleanProgress(s.progress && s.progress[1], 1), 2: cleanProgress(s.progress && s.progress[2], 2) };
    state.traps = Array.isArray(s.traps) ? s.traps
      .filter((t) => t && typeof t === "object" && typeof t.text === "string")
      .slice(-100)
      .map((t) => ({ stage: t.stage === 2 ? 2 : 1, room: String(t.room || "").slice(0, 64), who: String(t.who || "").slice(0, 32), text: t.text.slice(0, 300), at: clampNum(t.at, 0, Date.now(), 0) })) : [];
    state.heldItem = (typeof s.heldItem === "string" && GAME.items && GAME.items[s.heldItem]
      && (state.progress[1].items[s.heldItem] || state.progress[2].items[s.heldItem])) ? s.heldItem : null;
    const now = Date.now();
    state.stageStartedAt = clampNum(s.stageStartedAt, 0, now, 0);
    state.elapsedBase = clampNum(s.elapsedBase, 0, 1000 * 60 * 60 * 48, 0);
    state.savedAt = clampNum(s.savedAt, 0, now, 0);
    state.elapsed = clampNum(s.elapsed, 0, 1000 * 60 * 60 * 48, 0);
    const ebs = (s.elapsedByStage && typeof s.elapsedByStage === "object") ? s.elapsedByStage : {};
    state.elapsedByStage = {
      1: clampNum(ebs[1], 0, 1000 * 60 * 60 * 48, state.stage === 1 ? state.elapsedBase : 0),
      2: clampNum(ebs[2], 0, 1000 * 60 * 60 * 48, state.stage === 2 ? state.elapsedBase : 0),
    };
    const js = (s.journeyStages && typeof s.journeyStages === "object") ? s.journeyStages : null;
    state.journeyStages = js
      ? { 1: !!js[1], 2: !!js[2] }
      : { 1: hasProgress(1), 2: hasProgress(2) }; /* 구버전 세이브 추정 */
    state.lastEnding = (s.lastEnding === "normal" || s.lastEnding === "true") ? s.lastEnding : null;
    return true;
  }
  function init() {
    const saved = loadSave();
    if (saved) applySaved(saved);
    /* 타이틀에 머무는 시간은 세지 않는다 — 저장된 시작 시각은 지난 세션의 값이므로 지운다.
       (이어하기·시작 때 새로 잰다. 남겨 두면 자리를 비운 시간이 기록에 붙는다) */
    state.stageStartedAt = 0;
    buildMotes();
    buildAmbient();
    bind();
    /* 암호는 자격(일반 엔딩/해금)이 생긴 뒤에만 화면에 채운다 — 미리 DOM에 넣어 두지 않는다 */
    if ($("passwordCode")) $("passwordCode").textContent = "••••••";
    if ($("showCodeBtn")) $("showCodeBtn").textContent = "암호 보기";
    /* 암호 입력칸 placeholder에 실제 암호를 넣지 않는다 */
    if ($("passwordInput")) $("passwordInput").placeholder = "암호 입력";
    /* 견습생 이름으로 일관되게 안내한다 */
    const nameLabel = document.querySelector('label[for="playerName"]');
    if (nameLabel) nameLabel.textContent = "견습생 이름 (또는 번호)";
    $("playerName").setAttribute("aria-label", "견습생 이름 (또는 번호)");
    /* 접근성 — 대사·토스트·진행도를 스크린리더에 알린다 */
    const dlgText = $("dlgText");
    if (dlgText) dlgText.removeAttribute("aria-live"); /* 타이핑 중간 글자를 읽지 않게 */
    const dlgBox = $("dialogue");
    if (dlgBox) dlgBox.removeAttribute("aria-live");
    if (!$("srLive")) {
      const sr = document.createElement("div");
      sr.id = "srLive";
      sr.setAttribute("aria-live", "polite");
      sr.setAttribute("aria-atomic", "true");
      sr.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
      document.body.appendChild(sr);
    }
    const toasts = $("toasts");
    if (toasts) { toasts.setAttribute("aria-live", "polite"); toasts.setAttribute("aria-atomic", "false"); }
    const progressLabel = $("progressLabel");
    if (progressLabel) progressLabel.setAttribute("aria-live", "polite");
    const puzzleBody = $("puzzleBody");
    if (puzzleBody) puzzleBody.setAttribute("aria-live", "off");
    ensureDialogueControls();
    $("playerName").value = state.name && state.name !== DEFAULT_NAME ? state.name : "";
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
    /* 탭을 떠날 때(화면 잠금·탭 전환) 그때까지의 시간을 정산해 저장하고, 돌아오면 새로 잰다.
       창을 닫아도 기록 시간이 부풀지 않게 — 다른 단원의 leave·visibilitychange 와 같은 규칙 */
    const leave = () => {
      if (!state.stageStartedAt) return;
      state.elapsedByStage = state.elapsedByStage || { 1: 0, 2: 0 };
      state.elapsedBase = sessionElapsed();
      state.elapsedByStage[state.stage] = state.elapsedBase;
      state.stageStartedAt = 0;
      save();
    };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        leave();
        Sound.pauseForBackground && Sound.pauseForBackground();
      } else {
        if ($("screen-game").classList.contains("active") && !state.stageStartedAt) state.stageStartedAt = Date.now();
        Sound.resumeFromBackground && Sound.resumeFromBackground();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
