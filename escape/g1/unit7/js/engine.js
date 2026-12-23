/* ==========================================================================
   engine.js — EP07 진행 엔진 (뿔의 방)
   화면 · 인트로 · 방 이동 · 대화 · 퍼즐(대각선 연결/부채꼴 다이얼/자외선/숫자·다단계)
   · 단서 · 저장 · 두 엔딩 · 2단계 암호
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "eighthDoor.ep07.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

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
    elapsed: 0,
    lastEnding: null,
  };

  let bgFront = "A";
  let nudgeRoomId = null;
  let layoutRaf = 0;
  const dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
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

  /* ───────────────────────── 저장 ───────────────────────── */
  function save() {
    if (saveDisabled) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 */ }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && typeof d === "object" ? d : null;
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
  function openModal(id, focusOverride) {
    const m = $(id);
    if (!m) return;
    /* 같은 DOM을 다시 쓰는 모달 — 지난번에 내려 둔 스크롤 위치가 남으면
       제목·지문이 잘린 채 열린다. 열 때마다 카드 맨 위부터 보여 준다 */
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    const ae = document.activeElement;
    if (ae && ae !== document.body && !m.contains(ae)) modalReturnFocus = ae;
    m.classList.add("open");
    Sound.sfx.open();
    /* 시트마다 첫 초점을 따로 정할 수 있다(단서 시트는 '단서 열기') — 없으면 첫 입력칸·버튼 */
    const focusable = focusOverride || m.querySelector("input, button:not(.close-x)");
    m.scrollTop = 0;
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
      return;
    }
    if (eb) eb.hidden = true;
    const p = prog(target);
    const sd = stageData(target);
    const room = sd.rooms[Math.min(p.room || 0, sd.rooms.length - 1)];
    btn.hidden = false;
    note.hidden = false;
    btn.textContent = `이어하기 · ${DIFF_LABEL[target]} ${room ? room.name : ""}`;
    note.textContent = `${state.name || "최도경"} · 자물쇠 ${solvedCount(target)}/${sd.rooms.length}`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function startStage(n, opts = {}) {
    state.stage = n;
    nudgeRoomId = null;
    state.heldItem = null;
    if (!opts.resume) {
      const replayDone2 = n === 2 && stageComplete(2);
      state.progress[n] = blankProgress();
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
    enterRoom(idx, {
      transition: true,
      label: opts.label || `${DIFF_LABEL[n]} · ${stageData(n).start.name}`,
      forceIntro: !opts.resume,
    });
  }
  function continueGame() {
    const saved = loadSave();
    if (saved) Object.assign(state, saved);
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
        $("puzzleFabText").textContent = "장치 열기";
        fab.setAttribute("aria-label", "장치 열기");
      } else {
        $("puzzleFabText").textContent = `단서 ${g.total - g.missing.length}/${g.total}`;
        fab.setAttribute("aria-label", `현장 단서 ${g.total}곳 중 ${g.total - g.missing.length}곳 확인 · 장치를 열려면 남은 곳을 살펴보세요`);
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
    /* 소율의 회원증 — 손에 들면 아직 살펴보지 않은 단서 자리가 청록으로 빛난다 */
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
      const min = window.innerWidth <= 720 ? 132 : window.innerHeight <= 720 ? 118 : 160;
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

    const tagObs = obsT.slice();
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
      const nx = Math.round(best.x), ny = Math.round(best.y);
      btn.style.left = nx + "px";
      btn.style.top = ny + "px";
      /* 이미 놓인 핫스팟도 장애물로 — 좁은 화면에서 두 버튼이 포개지지 않게 비켜난다 */
      obs.push({ x: nx - w / 2, y: ny - h / 2, w, h });
      tagObs.push({ x: nx - w / 2 - 8, y: ny - h / 2 - 8, w: w + 16, h: h + 16 });
      /* 라벨은 모든 원이 놓인 뒤 2단계에서 — 라벨이 다른 핫스팟 원을 덮지 않게 */
      placed.push({ btn, nx, ny, w, h, tagW, tagH });
    });

    /* 2단계 — 라벨. 원들이 다 자리 잡은 뒤에 놓아, 라벨이 다른 핫스팟을 덮지 않게 한다. */
    placed.forEach(({ btn, nx, ny, w, h, tagW, tagH }) => {
      /* 라벨 위치 — 아래·위·오른쪽·왼쪽 중 UI·다른 라벨·다른 원에 가리지 않는 자리 */
      if (tagW && tagH) {
        const marks = ["tag-up", "tag-right", "tag-left"];
        const inView = (r) => r.x >= 0 && r.x + r.w <= W && r.y >= 0 && r.y + r.h <= H;
        const area = (r) => {
          let sum = 0;
          for (let i = 0; i < tagObs.length; i++) {
            const o = tagObs[i];
            const ox = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
            const oy = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
            if (ox > 0 && oy > 0) sum += ox * oy;
          }
          return sum;
        };
        /* 기본 4방향(아래·위·오른쪽·왼쪽)이 막히면 같은 방향에서 16px 옆으로 비켜 본다.
           비킨 자리는 CSS 클래스 대신 라벨의 margin으로 옮긴다(호버 연출은 transform이라 따로 논다). */
        const SH = 16;
        const cands = [
          { cls: "", dx: 0, dy: 0, r: { x: nx - tagW / 2, y: ny + h / 2 + 8, w: tagW, h: tagH } },
          { cls: "tag-up", dx: 0, dy: 0, r: { x: nx - tagW / 2, y: ny - h / 2 - 8 - tagH, w: tagW, h: tagH } },
          { cls: "tag-right", dx: 0, dy: 0, r: { x: nx + w / 2 + 8, y: ny - tagH / 2, w: tagW, h: tagH } },
          { cls: "tag-left", dx: 0, dy: 0, r: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2, w: tagW, h: tagH } },
          { cls: "", dx: -SH, dy: 0, r: { x: nx - tagW / 2 - SH, y: ny + h / 2 + 8, w: tagW, h: tagH } },
          { cls: "", dx: SH, dy: 0, r: { x: nx - tagW / 2 + SH, y: ny + h / 2 + 8, w: tagW, h: tagH } },
          { cls: "tag-up", dx: -SH, dy: 0, r: { x: nx - tagW / 2 - SH, y: ny - h / 2 - 8 - tagH, w: tagW, h: tagH } },
          { cls: "tag-up", dx: SH, dy: 0, r: { x: nx - tagW / 2 + SH, y: ny - h / 2 - 8 - tagH, w: tagW, h: tagH } },
          { cls: "tag-right", dx: 0, dy: -SH, r: { x: nx + w / 2 + 8, y: ny - tagH / 2 - SH, w: tagW, h: tagH } },
          { cls: "tag-right", dx: 0, dy: SH, r: { x: nx + w / 2 + 8, y: ny - tagH / 2 + SH, w: tagW, h: tagH } },
          { cls: "tag-left", dx: 0, dy: -SH, r: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2 - SH, w: tagW, h: tagH } },
          { cls: "tag-left", dx: 0, dy: SH, r: { x: nx - w / 2 - 8 - tagW, y: ny - tagH / 2 + SH, w: tagW, h: tagH } }
        ].map((c) => ({ cls: c.cls, dx: c.dx, dy: c.dy, r: c.r, a: inView(c.r) ? area(c.r) : Infinity }));
        let pick = null;
        for (let i = 0; i < cands.length; i++) if (cands[i].a === 0) { pick = cands[i]; break; }
        if (pick === null) {
          let bestA = Infinity;
          cands.forEach((c) => { if (c.a < bestA) { bestA = c.a; pick = c; } });
        }
        marks.forEach((m) => btn.classList.toggle(m, m === pick.cls));
        const tagEl = btn.querySelector(".tag");
        if (tagEl) {
          tagEl.style.marginLeft = pick.dx ? pick.dx + "px" : "";
          tagEl.style.marginTop = pick.dy ? pick.dy + "px" : "";
        }
        /* 라벨은 reveal·호버 때 2px씩 움직인다 — 다음 라벨은 그만큼(2px) 여유를 두고 견준다 */
        if (pick) tagObs.push({ x: pick.r.x - 2, y: pick.r.y - 2, w: pick.r.w + 4, h: pick.r.h + 4 });
      } else {
        btn.classList.remove("tag-up", "tag-right", "tag-left");
      }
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
    state.heldItem = state.heldItem === id ? null : id;
    renderInventory();
    Sound.sfx.click();
    /* 좁은 화면에서는 소지품 이름·설명 칸이 숨겨져 있어 — 손에 들 때 무슨 도구인지 알림으로도 보여 준다 */
    if (state.heldItem === id && window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
      const d = itemDef(id);
      toast(`${d.name} — ${d.desc} 방 안의 물건을 눌러 쓰세요`, "");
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
    if ($("invDesc")) $("invDesc").textContent = state.heldItem ? itemDef(state.heldItem).desc || "" : "";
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
    /* Enter/Space 가 포커스된 버튼을 다시 눌러 같은 대사가 처음부터 재생되는 것을 막는다 */
    if (btn && typeof btn.blur === "function") btn.blur();
    Sound.sfx.click();

    /* 손에 쥔 도구가 있어야 열리는 곳 */
    if (h.need && !hasItem(h.need)) {
      const lines = h.needLines && h.needLines.length
        ? h.needLines
        : [{ who: "soyul", text: "지금은 열리지 않아요. 다른 것부터 찾아봐요." }];
      say(lines);
      toast(`${subjParticle(`『${itemDef(h.need).name}』`)} 필요하다`, "warn");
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

    /* 열쇠 조각 7 — 이 화의 보상은 조각 하나. 1단계를 끝내면 얻는다. */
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
    $("fragChip").setAttribute("aria-label", "열쇠 조각 7");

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
    if (tr.busy) return; /* 전환 연출 중 이동 금지 — 방을 건너뛰지 않는다 */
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
    $("guideFab").classList.remove("on");
    relayout();
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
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
    if (cb) setTimeout(cb, 280);
  }

  /* ───────────────────────── 공통 피드백 ───────────────────────── */
  /* 퍼즐 함정의 who:"you"는 플레이어(건축가)다 — 주인공 이름으로 답한다 */
  function speakerName(who) {
    const hero = GAME.meta.hero || "dogyeong";
    if (who === "you" || who === hero) {
      const h = GAME.characters[hero];
      return state.name || (h && h.name) || "건축가";
    }
    const c = GAME.characters[who];
    return c ? c.name : "작도의 성";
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
  }
  function good() {
    cancelBriefLock(); /* 맞히면 예약된 연속 오답 잠금도 버린다 — 다음 단계가 갑자기 잠기지 않게 */
    resetStreak(currentRoom());
    Sound.sfx.pickup();
  }

  /* ───────────────────────── 퍼즐: 열기 ───────────────────────── */
  function openPuzzle(room) {
    if (tr.busy) return; /* 방 전환 중에는 장치를 열지 않는다 */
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
      cards: renderCards,
      panbalance: renderPanBalance,
      coordgrid: renderCoordGrid,
      graphmatch: renderGraphMatch,
      graphread: renderGraphRead,
      mirror: renderMirror,
      construct: renderConstruct,
      congruence: renderCongruence,
      final: renderFinal,
      diagonal: renderDiagonal,
      sector: renderSector,
      uv: renderUV,
      fold: renderFold,
      pour: renderPour,
    }[pz.type];
    if (!render) { body.insertAdjacentHTML("beforeend", "<p>이 장치는 아직 준비 중입니다.</p>"); openModal("puzzleModal"); return; }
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
        if (opt.ok) {
          answered = true;
          b.classList.add("correct");
          b.querySelector(".opt-mark").textContent = "◆";
          list.querySelectorAll("button").forEach((x) => (x.disabled = true));
          good();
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
        if (e.key === "Enter") {
          e.preventDefault();
          const b = container.querySelector(".puzzle-actions .btn-primary");
          if (b) b.click();
        }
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
  function focusWrongField(container, fields, values) {
    if (!fields || !fields.length) return;
    const f = fields.find((x) => !numEq(values[x.key], x.answer));
    if (!f) return;
    const inp = fieldInputs(container).find((i) => i.dataset.key === f.key);
    if (!inp) return;
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) { try { inp.focus(); } catch (e2) {} }
  }
  function focusEmptyField(container) {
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
    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(body, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, body); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "dogyeong", text: "…잠깐. 다시 세어 보자." };
        bad(room, w.who, w.text, body);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }


  /* ══════════════════ 퍼즐: diagonal — 다각형에 대각선을 직접 잇는다 ══════════════════ */
  function polyPoints(n, cx, cy, r, rotDeg) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (rotDeg + i * 360 / n) * Math.PI / 180;
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    return pts;
  }
  function renderDiagonal(body, pz, room, done) {
    const n = pz.sides || 5;
    const target = pz.target || (n * (n - 3) / 2);
    const W = 340, H = 300, cx = 170, cy = 154, R = 116;
    const pts = polyPoints(n, cx, cy, R, -90);
    const labels = "ABCDEFGHIJ".slice(0, n).split("");
    const pairKey = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
    const adjacent = (a, b) => Math.abs(a - b) === 1 || Math.abs(a - b) === n - 1;
    const drawn = new Map();
    let selected = null;

    const wrap = document.createElement("div");
    wrap.className = "diag-wrap";
    body.appendChild(wrap);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "diag-svg", role: "img", "aria-label": `정${n}각형 대각선 그리기` });
    svg.appendChild(svgEl("circle", { cx, cy, r: R + 16, class: "diag-halo" }));
    svg.appendChild(svgEl("polygon", {
      points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      class: "diag-poly",
    }));
    const lineLayer = svgEl("g", { class: "diag-lines" });
    const vLayer = svgEl("g", { class: "diag-vertices" });
    svg.appendChild(lineLayer);
    svg.appendChild(vLayer);
    wrap.appendChild(svg);

    const status = document.createElement("div");
    status.className = "diag-status";
    status.innerHTML = `${esc(pz.counterLabel || "그은 대각선")} <b>0</b> / ${target}`;
    wrap.appendChild(status);
    const counter = status.querySelector("b");

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);

    const vNodes = [];
    pts.forEach((p, i) => {
      const g = svgEl("g", { class: "diag-v", tabindex: "0", role: "button", "aria-label": `꼭짓점 ${labels[i]}` });
      g.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 15, class: "diag-vhit" }));
      g.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 6.5, class: "diag-dot" }));
      const t = svgEl("text", { x: p.x, y: p.y - 20, class: "diag-label" });
      t.textContent = labels[i];
      g.appendChild(t);
      const act = () => onVertex(i);
      g.addEventListener("click", act);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      vLayer.appendChild(g);
      vNodes.push(g);
    });

    function refresh() {
      counter.textContent = String(drawn.size);
      vNodes.forEach((g, i) => {
        g.classList.toggle("sel", selected === i);
        g.classList.toggle("used", Array.from(drawn.keys()).some((k) => k.split("-").map(Number).includes(i)));
      });
      wrap.classList.toggle("done", drawn.size >= target);
    }
    function onVertex(i) {
      clearFeedback();
      if (selected === null) { selected = i; refresh(); Sound.sfx.tick(); return; }
      if (selected === i) { selected = null; refresh(); return; }
      const a = selected, b = i;
      selected = null;
      if (adjacent(a, b)) {
        bad(room, "soyul", "이웃한 두 꼭짓점을 이은 선은 변이에요. 대각선은 이웃하지 않은 점끼리 이어야 해요.", fbBox);
        refresh();
        return;
      }
      const key = pairKey(a, b);
      if (drawn.has(key)) {
        drawn.get(key).remove();
        drawn.delete(key);
        Sound.sfx.tick();
      } else {
        const l = svgEl("line", {
          x1: pts[a].x, y1: pts[a].y, x2: pts[b].x, y2: pts[b].y, class: "diag-line",
        });
        lineLayer.appendChild(l);
        drawn.set(key, l);
        Sound.sfx.click();
      }
      refresh();
      if (drawn.size >= target) {
        toast("대각선 " + target + "개를 모두 그었다", "ok");
        if (!fieldBox.children.length) buildFields(fieldBox, pz.fields);
      }
    }

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (drawn.size < target) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", `아직 대각선이 ${target - drawn.size}개 남았어요. 꼭짓점 두 개를 차례로 눌러 이어 보세요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요. 대각선의 개수를 적어야 해요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "개수를 다시 세어 보세요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
    refresh();
  }

  /* ══════════════════ 퍼즐: sector — 부채꼴 중심각 다이얼·겹치기 ══════════════════ */
  function renderSector(body, pz, room, done) {
    const W = 340, H = 300, cx = 170, cy = 152, R = 108;
    const min = pz.min || 10, max = pz.max || 180, step = pz.step || 5;
    const target = pz.target || 60;
    const d2r = Math.PI / 180;

    const wrap = document.createElement("div");
    wrap.className = "sector-wrap";
    body.appendChild(wrap);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "sector-svg", role: "img", "aria-label": "부채꼴 회전문 다이얼" });
    svg.appendChild(svgEl("circle", { cx, cy, r: R, class: "sec-rim" }));
    for (let d = 0; d < 360; d += 30) {
      const a = (d - 90) * d2r;
      const r1 = R + (d % 90 === 0 ? 4 : 8), r2 = R + 15;
      svg.appendChild(svgEl("line", {
        x1: cx + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a),
        x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a), class: "sec-tick",
      }));
    }
    const slotLayer = svgEl("g", { class: "sec-slots" });
    const bladeLayer = svgEl("g", { class: "sec-blades" });
    svg.appendChild(slotLayer);
    svg.appendChild(bladeLayer);
    svg.appendChild(svgEl("circle", { cx, cy, r: 7, class: "sec-hub" }));
    const centerLabel = svgEl("text", { x: cx, y: cy + 30, class: "sec-center" });
    centerLabel.textContent = `r = ${pz.r || 6} cm`;
    svg.appendChild(centerLabel);
    wrap.appendChild(svg);

    function wedgePath(from, to, cls) {
      const a1 = (from - 90) * d2r, a2 = (from + to - 90) * d2r;
      const large = to > 180 ? 1 : 0;
      const p1 = { x: cx + R * Math.cos(a1), y: cy + R * Math.sin(a1) };
      const p2 = { x: cx + R * Math.cos(a2), y: cy + R * Math.sin(a2) };
      return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
    }
    [0, 120, 240].forEach((b) => {
      slotLayer.appendChild(svgEl("path", { d: wedgePath(b, target), class: "sec-slot" }));
    });
    const blades = [0, 120, 240].map(() => {
      const p = svgEl("path", { class: "sec-blade" });
      bladeLayer.appendChild(p);
      return p;
    });

    const row = document.createElement("div");
    row.className = "sector-row";
    row.innerHTML = `<label class="sector-dial"><span>${esc(pz.dialLabel || "중심각")}</span><b class="sec-val">90°</b></label>`;
    const range = document.createElement("input");
    range.type = "range";
    range.min = String(min); range.max = String(max); range.step = String(step);
    range.value = "90";
    range.setAttribute("aria-label", pz.dialLabel || "중심각");
    row.appendChild(range);
    row.insertAdjacentHTML("beforeend", `<div class="sector-hint">${esc(pz.unit === "도" ? "다이얼을 움직여 세 날을 문틀에 겹치세요." : "")}</div>`);
    wrap.appendChild(row);
    const valEl = row.querySelector(".sec-val");

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);
    let angle = 90;

    function paint() {
      valEl.textContent = angle + "°";
      blades.forEach((p, i) => {
        p.setAttribute("d", wedgePath([0, 120, 240][i], angle));
      });
      const aligned = angle === target;
      wrap.classList.toggle("aligned", aligned);
      if (aligned && !fieldBox.children.length) {
        buildFields(fieldBox, pz.fields);
        toast("세 날이 문틀에 겹쳤다", "ok");
      }
    }
    range.addEventListener("input", () => {
      angle = Number(range.value);
      clearFeedback();
      Sound.sfx.tick();
      paint();
    });
    paint();

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (angle !== target) {
        Sound.sfx.wrong();
        const t = (pz.angleTraps && pz.angleTraps[String(angle)]);
        if (t) bad(room, t.who, t.text, fbBox);
        else setFeedback(fbBox, "soyul", `지금 ${angle}도예요. 문틀은 ${target}도예요. 세 날이 겹쳐야 문이 돌아가요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요. 호의 길이와 넓이를 적어야 해요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "부채꼴은 원의 일부예요. 다시 계산해 봐요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ══════════════════ 퍼즐: uv — 자외선 등으로 숨은 표시를 드러낸다 ══════════════════ */
  function renderUV(body, pz, room, done) {
    const wrap = document.createElement("div");
    wrap.className = "uv-wrap";
    body.appendChild(wrap);

    const stage = document.createElement("div");
    stage.className = "uv-stage";
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", pz.lampLabel || "자외선 등으로 벽 비추기");
    wrap.appendChild(stage);

    const paper = document.createElement("div");
    paper.className = "uv-paper";
    stage.appendChild(paper);

    const lamp = document.createElement("div");
    lamp.className = "uv-lamp";
    stage.appendChild(lamp);

    const marks = (pz.marks || []).map((m, i) => {
      const el = document.createElement("span");
      el.className = "uv-mark";
      el.style.left = m.x + "%";
      el.style.top = m.y + "%";
      el.textContent = m.text;
      el.dataset.i = String(i);
      stage.appendChild(el);
      return { el, done: false };
    });
    const need = Math.min(pz.need || marks.length, marks.length);

    const status = document.createElement("div");
    status.className = "uv-status";
    status.innerHTML = `드러난 표시 <b>0</b> / ${need}`;
    wrap.appendChild(status);
    const counter = status.querySelector("b");
    const tip = document.createElement("div");
    tip.className = "uv-tip";
    tip.textContent = "등을 벽 위로 끌어 보세요. 손가락으로 문질러도 됩니다.";
    wrap.appendChild(tip);

    const fbBox = feedbackHost(body);
    const fieldBox = document.createElement("div");
    body.appendChild(fieldBox);

    let revealed = 0;
    function moveLamp(clientX, clientY) {
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      const x = clientX - r.left, y = clientY - r.top;
      lamp.style.left = x + "px";
      lamp.style.top = y + "px";
      lamp.classList.add("on");
      marks.forEach((m) => {
        if (m.done) return;
        const mr = m.el.getBoundingClientRect();
        const mx = mr.left + mr.width / 2, my = mr.top + mr.height / 2;
        if (Math.hypot(mx - clientX, my - clientY) < Math.max(62, mr.width * 0.55)) {
          m.done = true;
          m.el.classList.add("revealed");
          revealed++;
          Sound.sfx.tick();
          counter.textContent = String(revealed);
          if (revealed >= need && !fieldBox.children.length) {
            buildFields(fieldBox, pz.fields);
            toast("숨은 표시를 모두 찾았다", "ok");
          }
        }
      });
    }
    stage.addEventListener("pointermove", (e) => moveLamp(e.clientX, e.clientY));
    stage.addEventListener("pointerdown", (e) => { e.preventDefault(); moveLamp(e.clientX, e.clientY); });
    stage.addEventListener("pointerenter", (e) => moveLamp(e.clientX, e.clientY));

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    btn.addEventListener("click", () => {
      if (revealed < need) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", `아직 표시가 ${need - revealed}개 남았어요. 벽 전체를 비춰 보세요.`);
        return;
      }
      const vals = readFields(fieldBox);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "빈칸을 채워 주세요.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "벽의 표시를 다시 읽어 봐요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
      }
      btn.disabled = true;
      good();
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
            Sound.sfx.wrong();
            setFeedback(fbBox, "dogyeong", "빈칸을 채워 주세요.");
            focusEmptyField(document); return;
          }
          const trap = findTrap(step.fields, vals);
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, step.fields, vals); return; }
          if (!step.fields.every((f) => numEq(vals[f.key], f.answer))) {
            const w = step.wrong || pz.wrong;
            bad(room, w.who, w.text, fbBox);
            focusWrongField(document, step.fields, vals); return;
          }
          good();
          markStep(idx, true);
          idx++;
          saveStep();
          setTimeout(renderStep, 380);
        });
      } else {
        const list = document.createElement("div");
        list.className = "opt-list compact";
        stepWrap.appendChild(list);
        step.options.forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "opt";
          b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
          b.addEventListener("click", () => {
            if (opt.ok) {
              b.classList.add("correct");
              b.querySelector(".opt-mark").textContent = "◆";
              list.querySelectorAll("button").forEach((x) => (x.disabled = true));
              good();
              markStep(idx, true);
              idx++;
              saveStep();
              setTimeout(renderStep, 420);
            } else {
              bad(room, opt.who, opt.feedback, fbBox);
            }
          });
          list.appendChild(b);
        });
      }
    }
    renderStep();
  }

    /* ───────────────────────── 퍼즐: cards (문장 카드 조립) ───────────────────────── */
  function renderCards(body, pz, room, done) {
    const dots = document.createElement("div");
    dots.className = "order-dots";
    pz.rounds.forEach((r, i) => {
      const d = document.createElement("span");
      d.className = "order-dot";
      d.dataset.i = i;
      d.textContent = i + 1;
      dots.appendChild(d);
    });
    body.appendChild(dots);

    const stageBox = document.createElement("div");
    stageBox.className = "wc-stage";
    body.appendChild(stageBox);
    const fbBox = feedbackHost(body);

    let idx = 0;

    function paintDots() {
      dots.querySelectorAll(".order-dot").forEach((d, i) => {
        d.classList.toggle("now", i === idx);
        d.classList.toggle("ok", i < idx);
      });
    }

    function renderRound() {
      const r = pz.rounds[idx];
      clearFeedback();
      if (!r) { done(); return; }
      paintDots();
      stageBox.innerHTML = "";
      const placed = new Array(r.answer.length).fill(null);
      const trayList = r.tiles.slice();

      const sent = document.createElement("div");
      sent.className = "wc-sentence";
      sent.textContent = "‘" + r.sentence + "’";
      stageBox.appendChild(sent);

      const cards = document.createElement("div");
      cards.className = "wc-cards";
      r.phrases.forEach((text, i) => {
        const c = document.createElement("span");
        c.className = "wc-card " + (i === 0 ? "a" : "b");
        c.textContent = text;
        cards.appendChild(c);
      });
      stageBox.appendChild(cards);

      const slots = document.createElement("div");
      slots.className = "wc-slots";
      stageBox.appendChild(slots);

      const tray = document.createElement("div");
      tray.className = "wc-tray";
      stageBox.appendChild(tray);

      const eq = document.createElement("div");
      eq.className = "wc-preview";
      stageBox.appendChild(eq);

      function paint() {
        slots.innerHTML = "";
        placed.forEach((t, i) => {
          const s = document.createElement("button");
          s.type = "button";
          s.className = "wc-slot" + (t ? " filled" : "");
          s.textContent = t || "?";
          s.disabled = !t;
          s.setAttribute("aria-label", `${i + 1}번째 칸${t ? " · " + t + " 빼기" : " · 비어 있음"}`);
          s.addEventListener("click", () => {
            if (!placed[i]) return;
            trayList.push(placed[i]);
            placed[i] = null;
            Sound.sfx.click();
            paint();
          });
          slots.appendChild(s);
        });
        tray.innerHTML = "";
        trayList.forEach((t, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "wc-tile";
          b.textContent = t;
          b.setAttribute("aria-label", `타일 ${t} 놓기`);
          b.addEventListener("click", () => {
            const empty = placed.indexOf(null);
            if (empty < 0) return;
            placed[empty] = t;
            trayList.splice(i, 1);
            Sound.sfx.click();
            paint();
          });
          tray.appendChild(b);
        });
        const built = placed.filter(Boolean).join(" ");
        eq.innerHTML = built
          ? `<span class="wc-eq">${esc(built)}</span>`
          : '<span class="wc-eq dim">아직 아무것도 놓지 않았습니다</span>';
      }
      paint();

      const controls = document.createElement("div");
      controls.className = "puzzle-controls";
      const resetBtn = ghostButton("처음부터");
      const btn = submitButton("식 세우기");
      controls.appendChild(resetBtn);
      controls.appendChild(btn);
      stageBox.appendChild(controls);

      resetBtn.addEventListener("click", () => { Sound.sfx.click(); renderRound(); });
      btn.addEventListener("click", () => {
        if (placed.some((t) => !t)) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "빈 칸이 있어. 타일을 다 놓아야 해.");
          return;
        }
        if (placed.join("|") === r.answer.join("|")) {
          btn.disabled = true;
          resetBtn.disabled = true;
          good();
          idx++;
          setTimeout(renderRound, 620);
          return;
        }
        let trap = r.wrongAll || pz.wrong;
        if (r.answer.indexOf("(") >= 0 && placed.indexOf("(") < 0 && r.wrongNoParen) trap = r.wrongNoParen;
        else if (r.wrongOrder && placed[0] !== r.answer[0]) trap = r.wrongOrder;
        bad(room, trap.who, trap.text, fbBox);
      });
    }
    renderRound();
  }

  /* ───────────────────────── 퍼즐: panbalance (양팔저울 · 등식의 성질) ───────────────────────── */
  function sideLabel(side) {
    const out = [];
    if (side.x > 0) out.push(side.x === 1 ? "x" : side.x + "x");
    if (side.num !== 0) {
      const sign = side.num < 0 ? " − " : (out.length ? " + " : "");
      out.push(sign + Math.abs(side.num));
    }
    return out.length ? out.join("") : "0";
  }
  function renderPanBalance(body, pz, room, done) {
    const stage = document.createElement("div");
    stage.className = "pb-stage";
    body.appendChild(stage);
    const fbBox = feedbackHost(body);

    const left = { x: pz.left.x, num: pz.left.num };
    const right = { x: pz.right.x, num: pz.right.num };
    let leftOps = [];
    let rightOps = [];
    let solved = false;

    function isLevel() { return leftOps.join("|") === rightOps.join("|"); }
    function tilt() {
      if (isLevel()) return 0;
      return leftOps.length > rightOps.length ? -7 : 7;
    }
    function chips(side) {
      let html = "";
      for (let i = 0; i < side.x; i++) html += '<span class="pb-chip x">x</span>';
      if (side.num !== 0) html += `<span class="pb-chip num">${side.num}</span>`;
      if (!html) html = '<span class="pb-chip empty">비어 있음</span>';
      return html;
    }
    function paint() {
      const a = tilt();
      const lv = isLevel();
      stage.innerHTML = `
        <div class="pb-beam${lv ? " level" : ""}" style="transform:rotate(${a}deg)">
          <span class="pb-stand"></span>
          <div class="pb-pan left" style="transform:rotate(${-a}deg)">
            <div class="pb-pan-head">왼쪽 접시</div>
            <div class="pb-chips">${chips(left)}</div>
            <div class="pb-acts">
              <button type="button" class="pb-op" data-side="left" data-op="-1">−1</button>
              <button type="button" class="pb-op" data-side="left" data-op="-3">−3</button>
              <button type="button" class="pb-op" data-side="left" data-op="÷2">÷2</button>
            </div>
          </div>
          <div class="pb-pan right" style="transform:rotate(${-a}deg)">
            <div class="pb-pan-head">오른쪽 접시</div>
            <div class="pb-chips">${chips(right)}</div>
            <div class="pb-acts">
              <button type="button" class="pb-op" data-side="right" data-op="-1">−1</button>
              <button type="button" class="pb-op" data-side="right" data-op="-3">−3</button>
              <button type="button" class="pb-op" data-side="right" data-op="÷2">÷2</button>
            </div>
          </div>
        </div>
        <div class="pb-eq${lv ? " on" : ""}"><b>${esc(sideLabel(left))}</b><span class="pb-eqsign">=</span><b>${esc(sideLabel(right))}</b></div>
        <p class="pb-note${lv ? " on" : ""}">${lv
          ? "저울이 수평입니다. 양변이 같습니다."
          : "저울이 기울었습니다. 양변에 같은 조작을 하지 않았습니다."}</p>`;
      stage.querySelectorAll(".pb-op").forEach((b) => {
        b.disabled = solved;
        if (!solved) b.addEventListener("click", () => {
          Sound.sfx.click();
          applyOp(b.dataset.side, b.dataset.op, b);
        });
      });
      const after = stage.parentNode.querySelector(".pb-answer");
      if (after) after.hidden = !solved;
      if (!solved && isLevel() && left.x === 1 && left.num === 0 && right.x === 0) showAnswer();
    }
    function applyOp(sideName, op, btn) {
      if (solved) return;
      const side = sideName === "left" ? left : right;
      const ops = sideName === "left" ? leftOps : rightOps;
      if (op === "÷2") {
        if (side.x % 2 !== 0 || side.num % 2 !== 0) {
          bad(room, "dogyeong", side.num % 2 !== 0
            ? "…지금 나누면 수가 깨져. 먼저 3을 덜어내."
            : "…x가 홀수라 나눌 수 없어. 양쪽에서 3을 먼저 빼.", fbBox);
          return;
        }
        side.x /= 2;
        side.num /= 2;
        ops.push("÷2");
      } else {
        const k = Number(String(op).replace(/[^0-9]/g, ""));
        if (side.num < k) {
          bad(room, "dogyeong", `…그쪽에는 ${k}을 뺄 수가 없어. 있는 만큼만 뺄 수 있어.`, fbBox);
          return;
        }
        side.num -= k;
        ops.push("−" + k);
      }
      if (btn) Sound.sfx.step();
      clearFeedback();
      paint();
    }

    const controls = document.createElement("div");
    controls.className = "puzzle-controls";
    const resetBtn = ghostButton("처음부터");
    const btn = submitButton("저울 맞추기");
    controls.appendChild(resetBtn);
    controls.appendChild(btn);
    body.insertBefore(controls, fbBox);

    const fallback = document.createElement("div");
    fallback.className = "tape-fallback";
    fallback.innerHTML = '<label class="inline-num">양변 조작 <input type="text" inputmode="text" maxlength="16" placeholder="예: -3, ÷2" aria-label="양변에 할 조작"></label>';
    const fbBtn = ghostButton("양변에 그대로");
    fallback.appendChild(fbBtn);
    body.insertBefore(fallback, fbBox);

    const answerBox = document.createElement("div");
    answerBox.className = "pb-answer after-wrap";
    answerBox.hidden = true;
    body.insertBefore(answerBox, fbBox);

    resetBtn.addEventListener("click", () => {
      if (solved) return;
      Sound.sfx.click();
      left.x = pz.left.x; left.num = pz.left.num;
      right.x = pz.right.x; right.num = pz.right.num;
      leftOps = []; rightOps = [];
      clearFeedback();
      paint();
    });
    fbBtn.addEventListener("click", () => {
      if (solved) return;
      const inp = fallback.querySelector("input");
      const raw = (inp.value || "").replace(/−/g, "-").split(/[,\s]+/).filter(Boolean);
      if (!raw.length) {
        setFeedback(fbBox, "dogyeong", "양변에 할 조작을 적어. 예: -3, ÷2");
        return;
      }
      for (const tok of raw) {
        if (/^[÷/]2$/.test(tok)) {
          if (left.x % 2 || left.num % 2 || right.num % 2) {
            setFeedback(fbBox, "dogyeong", "…지금 나누면 수가 깨져. 먼저 3을 양쪽에서 빼.");
            return;
          }
          left.x /= 2; left.num /= 2; right.num /= 2;
          leftOps.push("÷2"); rightOps.push("÷2");
        } else if (/^-\d+$/.test(tok)) {
          const k = Number(tok.slice(1));
          if (left.num < k || right.num < k) {
            setFeedback(fbBox, "dogyeong", `…양쪽에 ${k}이 있어야 뺄 수 있어.`);
            return;
          }
          left.num -= k; right.num -= k;
          leftOps.push("−" + k); rightOps.push("−" + k);
        } else {
          setFeedback(fbBox, "dogyeong", "‘-3’이나 ‘÷2’처럼 적어. 양변에 같은 조작만 할 수 있어.");
          return;
        }
      }
      paint();
    });

    btn.addEventListener("click", () => {
      if (solved) return;
      if (!isLevel()) { bad(room, pz.oneSided.who, pz.oneSided.text, fbBox); paint(); return; }
      if (left.num !== 0) { bad(room, pz.stillNum.who, pz.stillNum.text, fbBox); return; }
      if (left.x !== 1) { bad(room, pz.notDiv.who, pz.notDiv.text, fbBox); return; }
      showAnswer();
    });

    function showAnswer() {
      solved = true;
      paint();
      answerBox.hidden = false;
      answerBox.innerHTML = "";
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = "저울이 수평입니다. 이제 x의 값을 확인하세요.";
      answerBox.appendChild(q);
      const note = document.createElement("div");
      note.className = "data-note";
      note.textContent = `왼쪽 ${sideLabel(left)} · 오른쪽 ${sideLabel(right)} · 양변에 같은 조작`;
      answerBox.appendChild(note);
      buildFields(answerBox, [{ key: "x", label: "x의 값 (수)", answer: pz.target, width: 4 }]);
      const b2 = submitButton("x 확인");
      const row = document.createElement("div");
      row.className = "puzzle-actions";
      row.appendChild(b2);
      answerBox.appendChild(row);
      b2.addEventListener("click", () => {
        const vals = readFields(answerBox);
        if (vals.x === "") {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "x의 값을 적어 줘.");
          return;
        }
        if (!numEq(vals.x, pz.target)) {
          bad(room, pz.wrongX.who, pz.wrongX.text, fbBox);
          return;
        }
        b2.disabled = true;
        controls.querySelectorAll("button").forEach((b) => (b.disabled = true));
        fallback.querySelectorAll("button").forEach((b) => (b.disabled = true));
        good();
        done();
      });
      answerBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    paint();
  }


  /* ───────────────────────── 퍼즐: final ───────────────────────── */
  function renderFinal(body, pz, room, done) {
    let relation = null;
    let relationList = null;
    if (pz.pick) {
      const q = document.createElement("div");
      q.className = "puzzle-question small";
      q.textContent = pz.pick.prompt;
      body.appendChild(q);
      relationList = document.createElement("div");
      relationList.className = "opt-list relation-list";
      body.appendChild(relationList);
      pz.pick.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt relation-opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span class="rel-text">${esc(opt.text)}</span>`;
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
    q.textContent = pz.line.prompt;
    body.appendChild(q);
    const list = document.createElement("div");
    list.className = "opt-list compact";
    body.appendChild(list);
    let picked = null;
    pz.line.options.forEach((opt) => {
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
    row.className = "puzzle-actions";
    row.appendChild(btn);
    body.appendChild(row);

    btn.addEventListener("click", () => {
      if (pz.pick) {
        if (!relation) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "관계를 먼저 골라. 셋 중 하나야.");
          return;
        }
        if (!relation.ok) {
          bad(room, relation.who, relation.feedback, fbBox);
          relationList.querySelectorAll(".opt").forEach((x) => x.classList.remove("picked"));
          relation = null;
          return;
        }
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "값부터. 두 칸을 다 채워.");
        return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      if (!picked) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "마지막 글자를 아직 고르지 않았어.");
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
      pz.writer.options.forEach((w) => {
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
      writerWrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ═══════════════════════════ EP04 계열 격자·그래프 기믹(재사용) ═══════════════════════════ */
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
    const step = spanX > 14 ? 2 : 1;
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 && x !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(x), y1: py(cfg.ymin), x2: px(x), y2: py(cfg.ymax), class: "cg-grid" + (x === 0 ? " axis" : "") }));
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % step !== 0 && y !== 0) continue;
      svg.appendChild(svgEl("line", { x1: px(cfg.xmin), y1: py(y), x2: px(cfg.xmax), y2: py(y), class: "cg-grid" + (y === 0 ? " axis" : "") }));
    }
    const yBase = cfg.ymin <= 0 && cfg.ymax >= 0 ? py(0) : py(cfg.ymin);
    const xBase = cfg.xmin <= 0 && cfg.xmax >= 0 ? px(0) : px(cfg.xmin);
    for (let x = Math.ceil(cfg.xmin); x <= cfg.xmax; x++) {
      if (x % step !== 0 || x === 0) continue;
      const t = svgEl("text", { x: px(x), y: Math.min(H - 6, yBase + 12), class: "cg-tick" });
      t.textContent = x;
      svg.appendChild(t);
    }
    for (let y = Math.ceil(cfg.ymin); y <= cfg.ymax; y++) {
      if (y % step !== 0 || y === 0) continue;
      const t = svgEl("text", { x: Math.max(9, xBase - 6), y: py(y) + 3, class: "cg-tick", "text-anchor": "end" });
      t.textContent = y;
      svg.appendChild(t);
    }
    const o = svgEl("text", { x: xBase + 3, y: yBase + 11, class: "cg-tick origin" });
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
    const W = 380, H = 322, pad = { l: 30, r: 15, t: 14, b: 30 };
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

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "cg-svg", role: "img", "aria-label": "좌표평면 격자" });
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
      pz.dots.forEach((d, i) => {
        const hit = svgEl("circle", { cx: px(d.x), cy: py(d.y), r: 13, class: "cg-dot-hit", "data-i": i });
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

    const read = document.createElement("div");
    read.className = "cg-read";
    read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요</span>";
    stage.appendChild(read);

    const controls = document.createElement("div");
    controls.className = "cg-controls";
    const fallback = document.createElement("div");
    fallback.className = "cg-fallback";
    if (!isPick) {
      fallback.innerHTML = '<span class="dim">직접 입력</span><label>x <input type="text" inputmode="numeric" maxlength="3" aria-label="x 좌표"></label><label>y <input type="text" inputmode="numeric" maxlength="3" aria-label="y 좌표"></label>';
    }
    const btn = submitButton(isPick ? "이 점 찍기" : "이 좌표에 찍기");
    controls.appendChild(btn);
    stage.appendChild(controls);
    if (!isPick) stage.appendChild(fallback);

    function paintRead() {
      if (isPick) {
        if (pickIdx == null) { read.innerHTML = "<span class=\"dim\">점을 하나 고르세요</span>"; return; }
        const d = pz.dots[pickIdx];
        read.innerHTML = `고른 점 <b>(${d.x}, ${d.y})</b>`;
        return;
      }
      if (!sel) { read.innerHTML = "<span class=\"dim\">격자 위의 점을 눌러 보세요</span>"; return; }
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
      Sound.sfx.click();
      clearFeedback();
      moveBoat(sel);
      paintRead();
    });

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
    function showAfterChoice() {
      const q = pz.afterChoices[afterIdx];
      if (!q) {
        finished = true;
        stage.querySelectorAll("button").forEach((b) => (b.disabled = true));
        good();
        done();
        return;
      }
      const qEl = document.createElement("div");
      qEl.className = "cg-after";
      qEl.innerHTML = `<div class="puzzle-question small">${esc(q.prompt)}</div>`;
      const list = document.createElement("div");
      list.className = "opt-list compact";
      qEl.appendChild(list);
      q.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = `<span class="opt-mark">◇</span><span>${esc(opt.text)}</span>`;
        b.addEventListener("click", () => {
          if (opt.ok) {
            b.classList.add("correct");
            b.querySelector(".opt-mark").textContent = "◆";
            list.querySelectorAll("button").forEach((x) => (x.disabled = true));
            good();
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
      qEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (finished) return;
      if (isPick) {
        if (pickIdx == null) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "격자 위의 점을 하나 골라. 두 항로가 만나는 점.");
          return;
        }
        const d = pz.dots[pickIdx];
        if (d.ok) {
          const hit = dots[pickIdx];
          hit.dot.classList.add("ok");
          hit.dot.classList.remove("sel");
          moveBoat(d);
          good();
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
        pt = { x: Number(inputs[0].value), y: Number(inputs[1].value) };
      }
      if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "찍을 자리를 격자에서 고르거나 x, y를 적어.");
        return;
      }
      sel = pt;
      moveBoat(pt);
      paintRead();
      const target = pz.targets[cur];
      if (!target) return;
      if (pt.x === target.x && pt.y === target.y) {
        placeTarget(target);
        Sound.sfx.pickup();
        clearFeedback();
        if (cur >= pz.targets.length) {
          if (pz.afterChoices && pz.afterChoices.length) {
            stage.querySelectorAll(".cg-controls, .cg-fallback").forEach((el) => (el.style.display = "none"));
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
        bad(room, "dogyeong", `그 자리는 ${other.label}이야. 지금 찍을 곳은 ${target.label}.`, fbBox);
        return;
      }
      const hint = pz.emptyHint || { who: "dogyeong", text: "그 자리에는 섬이 없어. 좌표를 다시 읽어." };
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
      b.innerHTML = `<span class="gm-no">${i + 1}</span><span class="gm-text">${esc(st.text)}</span>`;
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
      b.appendChild(miniGraph({ points: gr.points, xmax: 6, ymax: 6 }, 160, 112));
      b.addEventListener("click", () => {
        if (b.classList.contains("ok")) return;
        if (!sel) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "이야기 카드를 먼저 골라. 어떤 항해인지 알아야 짝을 찾지.");
          return;
        }
        if (pz.pairs[sel.id] === gr.id) {
          b.classList.add("ok");
          storyEls[sel.id].classList.add("ok");
          const s = sel;
          sel = null;
          matched += 1;
          good();
          clearFeedback();
          if (matched === pz.stories.length) showFields();
          else setFeedback(fbBox, "dogyeong", `‘${s.text}’ — 맞아. ${matched}/4.`);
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
          setFeedback(fbBox, "dogyeong", "두 칸을 다 채워야 검산할 수 있어.");
          return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, "dogyeong", "그래프의 점을 다시 읽어. 세로 값이 거리야.", fbBox);
          return;
        }
        btn.disabled = true;
        good();
        done();
      });
      note.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /* ───────────────────────── 퍼즐: graphread (그래프 위 점 읽기) ───────────────────────── */
  function renderGraphRead(body, pz, room, done) {
    const W = 380, H = 300, pad = { l: 40, r: 16, t: 16, b: 34 };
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
    slider.setAttribute("aria-label", "그래프 위의 x 값");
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
      read.innerHTML = `<b>x = ${fmtNum(x)}</b><span class="gr-arrow">→</span><b>y = ${fmtNum(y)}</b><span class="dim">${esc(pz.axis.y)}</span>`;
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
        setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, "dogyeong", "손잡이를 움직여 점의 세로 값을 다시 읽어 봐.", fbBox);
        return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ═══════════════════════════ 거울·작도·합동 기믹 (다른 화 공용) ═══════════════════════════ */
  const D2R = Math.PI / 180;
  function gmPoint(c, deg, r) {
    return { x: c.x + Math.cos(deg * D2R) * r, y: c.y - Math.sin(deg * D2R) * r };
  }
  function gmArc(c, r, from, to) {
    const p1 = gmPoint(c, from, r);
    const p2 = gmPoint(c, to, r);
    const large = to - from > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  function gmStage(body, cls) {
    const el = document.createElement("div");
    el.className = "gm-stage " + (cls || "");
    body.appendChild(el);
    return el;
  }
  function gmDial(body, opts) {
    const row = document.createElement("div");
    row.className = "gm-dial";
    const label = document.createElement("span");
    label.className = "gm-val";
    row.appendChild(label);
    const minus = document.createElement("button");
    minus.type = "button"; minus.className = "gm-nudge"; minus.textContent = "−" + opts.step + "°";
    const range = document.createElement("input");
    range.type = "range";
    range.min = opts.min; range.max = opts.max; range.step = opts.step; range.value = opts.value;
    range.className = "gm-range";
    range.setAttribute("aria-label", opts.ariaLabel || "각도");
    const plus = document.createElement("button");
    plus.type = "button"; plus.className = "gm-nudge"; plus.textContent = "+" + opts.step + "°";
    const numWrap = document.createElement("label");
    numWrap.className = "gm-num";
    numWrap.innerHTML = '<span>직접 입력</span>';
    const num = document.createElement("input");
    num.type = "number";
    num.min = opts.min; num.max = opts.max; num.step = 1; num.value = opts.value;
    num.setAttribute("aria-label", (opts.ariaLabel || "각도") + " 직접 입력");
    numWrap.appendChild(num);
    row.appendChild(minus); row.appendChild(range); row.appendChild(plus); row.appendChild(numWrap);
    body.appendChild(row);
    return { row, label, range, num, minus, plus };
  }

  /* ───────────── 퍼즐: mirror (거울 각도) ───────────── */
  function renderMirror(body, pz, room, done) {
    const step = pz.step || 5;
    const min = pz.min == null ? 0 : pz.min;
    const max = pz.max == null ? 180 : pz.max;
    const target = pz.target;
    const incoming = pz.incoming == null ? target : pz.incoming;
    let value = Math.round((min + max) / 2);
    if (value === target) value = target + step <= max ? target + step : target - step;

    const W = 400, H = 268;
    const Rc = { x: 190, y: 168 };
    const ring = 108;
    const stage = gmStage(body, "mirror-stage");
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "두 평행선과 거울, 빛의 각도" });
    stage.appendChild(svg);

    [88, 168].forEach((y) => svg.appendChild(svgEl("line", { x1: 8, y1: y, x2: W - 8, y2: y, class: "gm-rail" })));
    svg.appendChild(svgEl("path", { d: gmArc(Rc, ring, 0, 180), class: "gm-ring" }));
    for (let a = 0; a <= 180; a += 5) {
      const long = a % 30 === 0;
      const p1 = gmPoint(Rc, a, ring - (long ? 10 : 5));
      const p2 = gmPoint(Rc, a, ring);
      svg.appendChild(svgEl("line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: "gm-tick" + (long ? " long" : "") }));
      if (long) {
        const t = gmPoint(Rc, a, ring - 22);
        const tx = svgEl("text", { x: t.x, y: t.y + 3, class: "gm-ticklabel", "text-anchor": "middle" });
        tx.textContent = a;
        svg.appendChild(tx);
      }
    }
    /* 들어온 빛 */
    const in0 = gmPoint(Rc, 180 - incoming, 150);
    svg.appendChild(svgEl("line", { x1: in0.x, y1: in0.y, x2: Rc.x, y2: Rc.y, class: "gm-beam in" }));
    const inLabel = document.createElement("div");
    inLabel.className = "gm-float in";
    inLabel.textContent = "들어온 각 " + incoming + (pz.unit || "도");
    inLabel.style.left = (in0.x / W * 100) + "%";
    inLabel.style.top = (Math.max(6, in0.y - 18) / H * 100) + "%";
    stage.appendChild(inLabel);

    /* 문 (목표 각) */
    const gateGroup = svgEl("g", { class: "gm-gate" });
    const dp = gmPoint(Rc, target, ring);
    const dq = gmPoint(Rc, target, ring + 16);
    gateGroup.appendChild(svgEl("line", { x1: dp.x, y1: dp.y, x2: dq.x, y2: dq.y, class: "gm-gate-line" }));
    gateGroup.appendChild(svgEl("circle", { cx: dq.x, cy: dq.y, r: 6.5, class: "gm-gate-dot" }));
    svg.appendChild(gateGroup);
    const gateLabel = document.createElement("div");
    gateLabel.className = "gm-float gate";
    gateLabel.textContent = "문";
    const gp = gmPoint(Rc, target, ring + 30);
    gateLabel.style.left = (gp.x / W * 100) + "%";
    gateLabel.style.top = (gp.y / H * 100) + "%";
    stage.appendChild(gateLabel);

    /* 거울 — 빛이 나가는 쪽 반대편에 세운다 */
    const mirror = svgEl("line", { class: "gm-mirror" });
    svg.appendChild(mirror);
    const beam = svgEl("line", { class: "gm-beam out" });
    svg.appendChild(beam);
    const endDot = svgEl("circle", { r: 3.4, class: "gm-beam-dot" });
    svg.appendChild(endDot);
    const angleMark = svgEl("path", { class: "gm-angmark" });
    svg.appendChild(angleMark);

    const dial = gmDial(body, { min, max, step: 1, value, ariaLabel: (pz.dialLabel || "거울 각도") });
    function paint() {
      const v = value;
      dial.label.innerHTML = `${esc(pz.dialLabel || "거울 각도")} <b>${v}${pz.unit || "도"}</b>`;
      dial.range.value = v;
      dial.num.value = v;
      const back = gmPoint(Rc, v + 180, 44);
      mirror.setAttribute("x1", Rc.x); mirror.setAttribute("y1", Rc.y);
      mirror.setAttribute("x2", back.x.toFixed(1)); mirror.setAttribute("y2", back.y.toFixed(1));
      const e = gmPoint(Rc, v, ring);
      beam.setAttribute("x1", Rc.x); beam.setAttribute("y1", Rc.y);
      beam.setAttribute("x2", e.x.toFixed(1)); beam.setAttribute("y2", e.y.toFixed(1));
      endDot.setAttribute("cx", e.x.toFixed(1)); endDot.setAttribute("cy", e.y.toFixed(1));
      angleMark.setAttribute("d", gmArc(Rc, 46, 0, v));
      const hit = Math.abs(v - target) < 0.001;
      stage.classList.toggle("hit", hit);
      beam.classList.toggle("hit", hit);
      svg.setAttribute("aria-label", `거울 ${v}도, 빛이 ${v}도 방향으로 나간다`);
    }
    function setValue(v) {
      /* 5° 눈금이지만 72°처럼 5의 배수가 아닌 각도도 맞출 수 있게 1° 단위로 움직인다 */
      value = Math.max(min, Math.min(max, Math.round(v)));
      paint();
      Sound.sfx.tick();
    }
    dial.range.addEventListener("input", () => setValue(Number(dial.range.value)));
    dial.num.addEventListener("input", () => {
      const v = Number(dial.num.value);
      if (isFinite(v)) { value = Math.max(min, Math.min(max, Math.round(v))); paint(); }
    });
    dial.minus.addEventListener("click", () => setValue(value - step));
    dial.plus.addEventListener("click", () => setValue(value + step));
    dial.row.querySelector(".gm-range").setAttribute("aria-valuetext", value + "도");
    paint();

    const fbBox = feedbackHost(body);
    let solvedMirror = false;
    const btn = submitButton("거울 세우기");
    actionsRow(body, btn);

    let fieldBox = null;
    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 500); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields.map((f) => Object.assign({}, f, { traps: f.traps })));
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      body.querySelectorAll(".gm-dial input, .gm-dial button").forEach((el) => (el.disabled = true));
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (!solvedMirror) {
        if (Math.abs(value - target) > 0.001) {
          const trap = pz.traps && pz.traps[String(value)];
          if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
          bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          return;
        }
        solvedMirror = true;
        good();
        showFields();
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "값부터. 빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      btn.disabled = true;
      good();
      done();
    });
  }

  /* ───────────── 퍼즐: construct (컴퍼스·자 작도) ───────────── */
  function renderConstruct(body, pz, room, done) {
    const mode = pz.mode || "perp";
    const stage = gmStage(body, "construct-stage mode-" + mode);
    const W = 400, H = 280;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "컴퍼스 작도판" });
    stage.appendChild(svg);
    const fbBox = feedbackHost(body);
    const btn = submitButton(mode === "perp" ? "선 긋기" : "이등분선 긋기");
    actionsRow(body, btn);
    let uiDone = false;
    let fieldBox = null;

    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 520); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields);
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (fieldBox) {
        const vals = readFields(body);
        if (pz.fields.some((f) => vals[f.key] === "")) {
          Sound.sfx.wrong();
          setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
          focusEmptyField(document); return;
        }
        const trap = findTrap(pz.fields, vals);
        if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
        if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
          bad(room, pz.wrong.who, pz.wrong.text, fbBox);
          return;
        }
        btn.disabled = true;
        good();
        done();
        return;
      }
      if (uiDone) { showFields(); return; }
      Sound.sfx.wrong();
      setFeedback(fbBox, pz.wrong.who, pz.wrong.text);
    });

    if (mode === "perp") return buildPerp();
    return buildBisector();

    /* ── 수직이등분선 ── */
    function buildPerp() {
      const ab = pz.ab || 8;
      const A = { x: 70, y: 214 }, B = { x: 330, y: 214 };
      const scale = (B.x - A.x) / ab;
      const mid = { x: (A.x + B.x) / 2, y: 214 };
      svg.appendChild(svgEl("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: "gm-base" }));
      svg.appendChild(svgEl("line", { x1: 18, y1: A.y, x2: W - 18, y2: A.y, class: "gm-ground" }));
      [[A, "A"], [B, "B"]].forEach(([p, t]) => {
        svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: 5.5, class: "gm-node" }));
        const tx = svgEl("text", { x: p.x, y: p.y + 24, class: "gm-nodelabel", "text-anchor": "middle" });
        tx.textContent = t;
        svg.appendChild(tx);
      });
      const distLabel = svgEl("text", { x: mid.x, y: A.y - 10, class: "gm-nodelabel dim", "text-anchor": "middle" });
      distLabel.textContent = "AB = " + ab + " m";
      svg.appendChild(distLabel);

      const chips = document.createElement("div");
      chips.className = "gm-chips";
      chips.innerHTML = '<span class="gm-chip-label">컴퍼스 반지름</span>';
      body.insertBefore(chips, fbBox);
      const circG = svgEl("g", {});
      svg.appendChild(circG);
      const lineG = svgEl("g", {});
      svg.appendChild(lineG);
      const pillarG = svgEl("g", {});
      svg.appendChild(pillarG);

      const offsetRow = document.createElement("div");
      offsetRow.className = "gm-dial hidden";
      offsetRow.innerHTML = '<span class="gm-val">AB 중점에서 기둥까지 <b>0 m</b></span>'
        + '<input type="range" class="gm-range" min="0" max="' + (pz.maxOffset || 6) + '" step="1" value="0" aria-label="중점에서 기둥까지 거리">'
        + '<button type="button" class="gm-nudge gm-place">기둥 세우기</button>';
      body.insertBefore(offsetRow, fbBox);

      const radii = pz.radii || [3, 4, 5, 6];
      let chosen = null;
      let arcs = false;
      let lineDrawn = false;
      let pillar = null;
      radii.forEach((r) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "gm-chip";
        b.textContent = r + " m";
        b.addEventListener("click", () => {
          chosen = r;
          chips.querySelectorAll(".gm-chip").forEach((x) => x.classList.toggle("on", x === b));
          circG.innerHTML = "";
          lineG.innerHTML = "";
          pillarG.innerHTML = "";
          arcs = false; lineDrawn = false; pillar = null;
          offsetRow.classList.add("hidden");
          if (r * scale <= (B.x - A.x) / 2 + 0.001) {
            const msg = r * scale < (B.x - A.x) / 2
              ? "두 원이 만나지 않는다. 반지름이 AB의 절반(" + (ab / 2) + " m)보다 커야 해."
              : "두 원이 한 점에서만 스쳐. 교점이 하나면 선이 정해지지 않아.";
            bad(room, "yerin", msg, fbBox);
            return;
          }
          arcs = true;
          [[A, "A"], [B, "B"]].forEach(([p]) => {
            circG.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: (r * scale).toFixed(1), class: "gm-arc" }));
          });
          const dy = Math.sqrt(Math.pow(r * scale, 2) - Math.pow((B.x - A.x) / 2, 2));
          [-1, 1].forEach((sgn) => {
            const cy = A.y + sgn * dy;
            const dot = svgEl("circle", { cx: mid.x, cy: cy, r: 7, class: "gm-pick", tabindex: "0", role: "button", "aria-label": "두 원의 교점" });
            const hit = () => {
              if (!arcs || lineDrawn) return;
              lineDrawn = true;
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: Math.min(A.y - dy, A.y), x2: mid.x, y2: Math.max(A.y + dy, A.y), class: "gm-bisector" }));
              lineG.appendChild(svgEl("line", { x1: mid.x, y1: A.y - 12, x2: mid.x, y2: A.y + 12, class: "gm-squaremark" }));
              offsetRow.classList.remove("hidden");
              Sound.sfx.pen();
              uiDone = true;
              toast("수직이등분선을 그었다 · 이 선 위의 점은 A, B에서 같은 거리", "good");
            };
            dot.addEventListener("click", hit);
            dot.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(); } });
            circG.appendChild(dot);
            const lb = svgEl("text", { x: mid.x + 12, y: cy - 8, class: "gm-nodelabel dim" });
            lb.textContent = "교점";
            circG.appendChild(lb);
          });
          Sound.sfx.pickup();
        });
        chips.appendChild(b);
      });

      const range = offsetRow.querySelector("input");
      const place = offsetRow.querySelector(".gm-place");
      const valLabel = offsetRow.querySelector(".gm-val");
      function paintPillar(d) {
        valLabel.innerHTML = "AB 중점에서 기둥까지 <b>" + d + " m</b>";
        pillarG.innerHTML = "";
        const py = A.y - d * scale;
        pillarG.appendChild(svgEl("line", { x1: A.x, y1: py, x2: B.x, y2: py, class: "gm-measure" }));
        pillarG.appendChild(svgEl("line", { x1: A.x, y1: A.y, x2: mid.x, y2: py, class: "gm-measure thin" }));
        pillarG.appendChild(svgEl("line", { x1: B.x, y1: B.y, x2: mid.x, y2: py, class: "gm-measure thin" }));
        pillarG.appendChild(svgEl("circle", { cx: mid.x, cy: py, r: 7.5, class: "gm-pillar" }));
        const t = svgEl("text", { x: mid.x + 14, y: py + 4, class: "gm-nodelabel" });
        const ap = Math.sqrt(Math.pow(ab / 2, 2) + d * d);
        t.textContent = "기둥 · AP = " + (Math.round(ap * 10) / 10) + " m";
        pillarG.appendChild(t);
      }
      range.addEventListener("input", () => { paintPillar(Number(range.value)); Sound.sfx.tick(); });
      place.addEventListener("click", () => {
        if (!lineDrawn) { Sound.sfx.wrong(); setFeedback(fbBox, "dogyeong", "먼저 수직이등분선을 그어."); return; }
        const d = Number(range.value);
        if (d !== (pz.targetOffset || 3)) {
          const ap = Math.round(Math.sqrt(Math.pow(ab / 2, 2) + d * d) * 10) / 10;
          bad(room, "dogyeong", "그 자리면 AP가 " + ap + "미터야. 기둥은 AP = BP = 5미터가 되는 자리에 서야 해.", fbBox);
          return;
        }
        pillar = d;
        good();
        showFields();
      });
      paintPillar(0);
    }

    /* ── 각의 이등분선 ── */
    function buildBisector() {
      const O = { x: 120, y: 220 };
      const P = { x: 120, y: 130 };
      const Q = { x: 210, y: 220 };
      const R2 = { x: 199, y: 141 };
      svg.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: O.x, y2: 70, class: "gm-base" }));
      svg.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: 330, y2: O.y, class: "gm-base" }));
      svg.appendChild(svgEl("path", { d: gmArc(O, 64, 0, 90), class: "gm-anglearc" }));
      const angLabel = svgEl("text", { x: O.x + 46, y: O.y - 46, class: "gm-nodelabel" });
      angLabel.textContent = (pz.angle || 90) + "°";
      svg.appendChild(angLabel);

      const order = ["O", "P", "Q", "R"];
      const names = { O: "꼭짓점 O", P: "P (윗변)", Q: "Q (오른변)", R: "교점 R" };
      const hint = { O: "꼭짓점 O에 컴퍼스를 둔다", P: "O를 중심으로 원을 그려 윗변과 만나는 점 P", Q: "같은 반지름으로 오른변과 만나는 점 Q", R: "P, Q를 중심으로 같은 반지름의 원을 그려 만나는 교점 R" };
      let idx = 0;
      const g = svgEl("g", {});
      svg.appendChild(g);
      const marks = {};
      [[O, "O"], [P, "P"], [Q, "Q"], [R2, "R"]].forEach(([p, key]) => {
        const c = svgEl("circle", { cx: p.x, cy: p.y, r: 8, class: "gm-pick", tabindex: "0", role: "button", "aria-label": names[key] });
        c.style.cursor = "pointer";
        const lb = svgEl("text", { x: p.x + 12, y: p.y - 8, class: "gm-nodelabel" });
        lb.textContent = key;
        const act = () => {
          if (key === order[idx]) {
            marks[key] = true;
            c.classList.add("on");
            Sound.sfx.click();
            if (key === "P" || key === "Q") {
              g.appendChild(svgEl("circle", { cx: O.x, cy: O.y, r: Math.abs(O.y - P.y), class: "gm-arc thin" }));
            }
            if (key === "R") {
              g.appendChild(svgEl("line", { x1: O.x, y1: O.y, x2: R2.x, y2: R2.y, class: "gm-bisector" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 46, 0, 45), class: "gm-anglearc on" }));
              g.appendChild(svgEl("path", { d: gmArc(O, 52, 45, 90), class: "gm-anglearc on" }));
              uiDone = true;
              toast("각의 이등분선 · 45° + 45°", "good");
            }
            idx += 1;
            if (idx < order.length && hint[order[idx]]) {
              const q = body.querySelector(".construct-stage + .gm-hint");
              if (q) q.textContent = "다음 · " + hint[order[idx]];
            }
          } else {
            Sound.sfx.wrong();
            bad(room, "dogyeong", "순서가 달라. " + hint[order[idx]] + ".", fbBox);
          }
        };
        c.addEventListener("click", act);
        c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
        svg.appendChild(c);
        svg.appendChild(lb);
      });
      const hintEl = document.createElement("p");
      hintEl.className = "gm-hint";
      hintEl.textContent = "다음 · " + hint.O;
      body.insertBefore(hintEl, fbBox);
      btn.textContent = "45° 확인";
    }
  }

  /* ───────────── 퍼즐: congruence (합동 판정 · 회전 포개기) ───────────── */
  function renderCongruence(body, pz, room, done) {
    const pairs = pz.pairs || [];
    let idx = 0;
    const W = 400, H = 232;
    const stage = gmStage(body, "congruence-stage");
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gm-svg", role: "img", "aria-label": "두 삼각형과 회전 조각" });
    stage.appendChild(svg);
    const fbBox = feedbackHost(body);
    let rot = 38;
    let aligned = false;
    let uiDone = false;
    let fieldBox = null;
    function rotAligned() { return rot <= 5 || rot >= 350; }

    const progRow = document.createElement("div");
    progRow.className = "gm-chips gm-pairbar";
    body.insertBefore(progRow, fbBox);

    const givenEl = document.createElement("p");
    givenEl.className = "gm-given";
    body.insertBefore(givenEl, fbBox);

    const dial = gmDial(body, { min: 0, max: 355, step: 5, value: rot, ariaLabel: "조각 회전" });
    dial.label.parentNode.querySelector(".gm-val");

    const verdictRow = document.createElement("div");
    verdictRow.className = "gm-verdicts";
    body.insertBefore(verdictRow, fbBox);
    body.insertBefore(dial.row, verdictRow);

    const btn = submitButton("검산하기");
    actionsRow(body, btn);
    let state = "verdict";  /* verdict → fields → done */

    function triPoints(sides) {
      const [a, b, c] = sides;
      const x = (b * b + c * c - a * a) / (2 * c);
      const y = Math.sqrt(Math.max(0.01, b * b - x * x));
      const k = 92 / Math.max(c, y);
      return {
        A: { x: 0, y: 0 }, B: { x: c * k, y: 0 }, C: { x: x * k, y: -y * k }, w: c * k,
      };
    }
    function polyPoints(p, ox, oy, rotDeg) {
      const pts = [p.A, p.B, p.C];
      const cx0 = (pts[0].x + pts[1].x + pts[2].x) / 3;
      const cy0 = (pts[0].y + pts[1].y + pts[2].y) / 3;
      const r = rotDeg * D2R;
      const cos = Math.cos(r), sin = Math.sin(r);
      return pts.map((q) => {
        const dx = q.x - cx0, dy = q.y - cy0;
        return (ox + dx * cos - dy * sin).toFixed(1) + "," + (oy + dx * sin + dy * cos).toFixed(1);
      }).join(" ");
    }
    function paint() {
      const pair = pairs[idx];
      if (!pair) return;
      const s0 = triPoints(pair.sides);
      const pieceSides = pair.fits ? pair.sides : [pair.sides[0], pair.sides[1], pair.sides[2] + 1.6];
      const s1 = triPoints(pieceSides);
      svg.innerHTML = "";
      svg.appendChild(svgEl("polygon", { points: polyPoints(s0, 100, 132, 0), class: "gm-tri target" }));
      svg.appendChild(svgEl("polygon", { points: polyPoints(s1, 292, 132, rot), class: "gm-tri piece" + (aligned ? (pair.fits ? " fit" : " off") : "") }));
      const t1 = svgEl("text", { x: 100, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t1.textContent = "문의 조각";
      const t2 = svgEl("text", { x: 292, y: 212, class: "gm-nodelabel dim", "text-anchor": "middle" });
      t2.textContent = "돌리는 조각";
      svg.appendChild(t1); svg.appendChild(t2);
      if (aligned) {
        const res = svgEl("text", { x: 200, y: 24, class: "gm-result " + (pair.fits ? "ok" : "no"), "text-anchor": "middle" });
        res.textContent = pair.fits ? "완전히 겹쳤다" : "돌려도 자투리가 남는다";
        svg.appendChild(res);
      }
      dial.label.innerHTML = "회전 <b>" + rot + "°</b>";
      dial.range.value = rot;
      dial.num.value = rot;
      givenEl.innerHTML = `<b>${esc(pair.id)}쌍</b> · ${esc(pair.given)} <span class="dim">— ${esc(pair.note || "")}</span>`;
      progRow.innerHTML = pairs.map((p, i) => `<span class="gm-chip ${i < idx ? "done" : ""} ${i === idx ? "on" : ""}">${esc(p.id)}</span>`).join("")
        + `<span class="gm-chip-label">${idx + 1} / ${pairs.length}</span>`;
    }
    function judge(val) {
      const pair = pairs[idx];
      if (!pair) return;
      if (val === pair.fits) {
        good();
        aligned = true;
        paint();
        idx += 1;
        rot = 38;
        aligned = false;
        Sound.sfx.pickup();
        if (idx >= pairs.length) {
          state = "fields";
          showFields();
          return;
        }
        paint();
        return;
      }
      const who = pair.fits ? "dogyeong" : "yerin";
      const text = pair.fits
        ? "회전해서 완전히 겹쳤어. 포개지면 합동이야."
        : "낀 각이 아닌 각이면 삼각형이 두 가지로 그려져. 아무리 돌려도 자투리가 남아.";
      bad(room, who, text, fbBox);
    }
    dial.range.addEventListener("input", () => { rot = Number(dial.range.value); aligned = rotAligned(); paint(); Sound.sfx.tick(); });
    dial.num.addEventListener("input", () => { const v = Number(dial.num.value); if (isFinite(v)) { rot = Math.max(0, Math.min(355, Math.round(v / 5) * 5)); aligned = rotAligned(); paint(); } });
    dial.minus.addEventListener("click", () => { rot = (rot + 355) % 360; aligned = rotAligned(); paint(); });
    dial.plus.addEventListener("click", () => { rot = (rot + 5) % 360; aligned = rotAligned(); paint(); });

    pz.verdicts.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gm-verdict" + (v.ok ? " yes" : " no");
      b.textContent = v.text;
      b.addEventListener("click", () => { if (state === "verdict") judge(v.ok); else toast("판정은 끝났다 · 검산하기를 눌러", "warn"); });
      verdictRow.appendChild(b);
    });

    function showFields() {
      if (!pz.fields || !pz.fields.length) { btn.disabled = true; good(); setTimeout(done, 520); return; }
      fieldBox = document.createElement("div");
      fieldBox.className = "gm-fields";
      if (pz.fields[0].lead) {
        const q = document.createElement("p");
        q.className = "puzzle-question small";
        q.textContent = pz.fields[0].lead;
        fieldBox.appendChild(q);
      }
      buildFields(fieldBox, pz.fields);
      body.insertBefore(fieldBox, fbBox);
      btn.textContent = "검산하기";
      btn.disabled = false;
      dial.row.classList.add("hidden");
      verdictRow.classList.add("hidden");
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    btn.addEventListener("click", () => {
      if (state !== "fields") {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "네 쌍을 다 판정해야 문이 열려. " + (idx + 1) + "번째부터.");
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "빈칸을 다 채워.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        bad(room, pz.wrong.who, pz.wrong.text, fbBox);
        return;
      }
      state = "done";
      btn.disabled = true;
      good();
      done();
    });

    paint();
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
    range.className = "fold-range"; range.setAttribute("aria-label", "전개도 접기");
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
        status.innerHTML = `원뿔이 되었습니다 — 모선 <b>${l} cm</b>, 밑면의 반지름 <b>${r} cm</b>, 부채꼴의 중심각 <b>${Adeg}°</b>. 이제 아래에 값을 적으세요.`;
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
        Sound.sfx.wrong();
        setFeedback(fbBox, "soyul", "먼저 손잡이를 끝까지 밀어 전개도를 원뿔로 만들어 봐요. 말아 봐야 값이 손에 잡혀요.");
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbBox, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbBox); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "모선과 부피를 다시 세어 봐요." };
        bad(room, w.who, w.text, fbBox);
        focusWrongField(document, pz.fields, vals); return;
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
      "aria-label": `뿔 국자의 물을 기둥 수조에 ${need}번 붓기` });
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
    const tickG = svgEl("g", { class: "pour-ticks" });
    for (let i = 1; i < 3; i++) {
      const y = cyl.top + cyl.h - (cyl.h * i) / 3;
      tickG.appendChild(svgEl("line", { x1: cyl.x - 6, y1: y, x2: cyl.x + cyl.w + 6, y2: y, class: "pour-tick" }));
    }
    svg.appendChild(tickG);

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
    bar.innerHTML = `<span class="pour-count">부은 횟수 <b>0</b> / ${need}</span><span class="pour-msg"></span>`;
    wrap.appendChild(bar);
    const countEl = bar.querySelector(".pour-count b");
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
      countEl.textContent = String(Math.min(scoops, need));
      ladleWater.style.opacity = String(scoops >= need ? 0.15 : 1);
      wrap.classList.toggle("is-full", scoops >= need);
      if (scoops >= need) {
        msgEl.textContent = `딱 찼습니다 — ${need}번. 뿔이 기둥의 ${need}분의 1이라는 뜻입니다.`;
        pourBtn.textContent = "한 번 더 붓기";
      } else if (scoops === 0) {
        msgEl.textContent = "국자를 수조 위로 옮겨 부으세요.";
        pourBtn.textContent = "뿔 국자로 붓기";
      } else {
        msgEl.textContent = `${need - scoops}번 더 부으면 정확히 찹니다.`;
        pourBtn.textContent = "뿔 국자로 붓기";
      }
    }
    pourBtn.addEventListener("click", () => {
      /* 붓기 버튼은 .btn-primary라 공통 클릭 처리의 피드백 지우기를 건너뛴다 —
         "먼저 세 번 부어 봐요" 같은 옛 안내가 물을 붓고 난 뒤에도 남지 않게 여기서 지운다 */
      clearFeedback();
      if (scoops >= need) {
        Sound.sfx.wrong();
        wrap.classList.add("overflow");
        setTimeout(() => wrap.classList.remove("overflow"), 620);
        msgEl.textContent = `넘쳤습니다. 뿔은 기둥의 ${need}분의 1이라 ${need}번이면 가득 차고, ${need + 1}번째는 넘칩니다.`;
        if (cfg.trapNote) setFeedback(fbHost, "soyul", cfg.trapNote);
        return;
      }
      scoops += 1;
      Sound.sfx.water();
      paint(true);
      if (scoops === need) Sound.sfx.chime();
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
        Sound.sfx.wrong();
        setFeedback(fbHost, "soyul", `먼저 국자로 ${need}번 부어서 수조를 채워 봐요.`);
        return;
      }
      const vals = readFields(body);
      if (pz.fields.some((f) => vals[f.key] === "")) {
        Sound.sfx.wrong();
        setFeedback(fbHost, "dogyeong", "빈칸이 있습니다. 모든 칸을 채워야 검산할 수 있습니다.");
        focusEmptyField(document); return;
      }
      const trap = findTrap(pz.fields, vals);
      if (trap) { bad(room, trap.who, trap.text, fbHost); focusWrongField(document, pz.fields, vals); return; }
      if (!pz.fields.every((f) => numEq(vals[f.key], f.answer))) {
        const w = pz.wrong || { who: "soyul", text: "밑넓이와 높이를 다시 확인해 봐요." };
        bad(room, w.who, w.text, fbHost);
        focusWrongField(document, pz.fields, vals); return;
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
        { kicker: "FINALE · 06:59", name: (GAME.meta.finaleName || "두 손이 함께 연 문"), topic: "일반 엔딩 · " + (GAME.meta.finaleFrag || "열쇠 조각 7") },
        (GAME.meta.finaleFrag || "열쇠 조각 7"),
        null,
        () => showEnding("normal")
      );
      return;
    }
    if (state.stage === 2 && stageComplete(2) && !endingShown) {
      endingShown = true;
      playTransition(
        { kicker: "TRUE · 07:19", name: "0.5초", topic: "진엔딩 · 0.5초의 방", trueStage: true },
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
    let hints = 0;
    let wrong = 0;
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

    const { hints, wrong } = totalCounts();
    const bonus = kind === "true" ? 60 : 0;
    const score = Math.max(0, 420 - hints * 8 - wrong * 6 + bonus);
    const rank = score >= 400 ? "S" : score >= 340 ? "A" : score >= 260 ? "B" : "C";

    $("endBg").style.backgroundImage = `url("${end.bg}")`;
    $("endLabel").textContent = end.label;
    $("endTitle").textContent = end.title;
    $("endName").innerHTML = `<b>${esc(state.name || "건축가")}</b> · ${esc(GAME.meta.title)} ${kind === "true" ? "진엔딩" : "일반 엔딩"}`;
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
    $("passwordCode").textContent = GAME.meta.password;
    const tnote = $("trueNote");
    tnote.hidden = kind !== "true";
    tnote.innerHTML = `<div class="tn-kicker">이면 · ${esc(GAME.meta.stage2Name || "이면")}</div><p>${esc(end.note)}</p>${
      state.traps.length
        ? `<div class="trap-recap"><b>이번 여정에서 밟은 함정 ${state.traps.length}개</b><br>${state.traps.slice(-4).map((t) => `· ${esc(speakerName(t.who))} — ${esc(t.text)}`).join("<br>")}${state.traps.length > 4 ? `<br><span class="dim">… 그 밖에 밟은 함정 ${state.traps.length - 4}개</span>` : ""}<br><span class="dim">틀린 답도 단서가 됩니다.</span></div>`
        : `<div class="trap-recap"><b>함정을 하나도 밟지 않았습니다.</b><br><span class="dim">각도는 언제나 검산에서 이깁니다.</span></div>`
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
      /* 2단계를 이미 진행 중이면 그 기록을 이어서 — 일반 엔딩에서 다시 들어가도 2단계 기록을 덮지 않는다 */
      startStage(2, { resume: hasProgress(2) && !stageComplete(2), label: "2단계 · " + (GAME.meta.stage2Name || "이면") });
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
  function stage2HasProgress() {
    return hasProgress(2);
  }
  function openStage2() {
    if (state.unlocked) {
      startStage(2, { resume: stage2HasProgress() && !state.trueSeen, label: "2단계 · " + (GAME.meta.stage2Name || "이면") });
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
      if (state.sfx) Sound.sfx.click(); /* 끄기 직전에 확인음 */
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      save();
    });
    const beginNewStage1 = () => {
      const name = ($("playerName").value || "").trim();
      state.name = name || "최도경";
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
        $("restartLead").textContent = `이어서 할 기록이 있습니다 · ${state.name || "최도경"} · 장치 ${solvedCount(1)}/${sd1.rooms.length}${room ? " (" + room.name + ")" : ""}. 새로 시작하면 1단계의 장치 풀이·단서 기록이 지워집니다.`;
        /* 첫 초점은 '새로 시작'이 아니라 '이어하기'에 바로 — 열자마자 Enter가 '새로 시작'에 닿지 않게 */
        openModal("restartModal", $("restartContinueBtn"));
        return;
      }
      beginNewStage1();
    });
    $("restartContinueBtn").addEventListener("click", () => { closeModal("restartModal"); continueGame(); });
    $("restartNewBtn").addEventListener("click", () => { closeModal("restartModal"); beginNewStage1(); });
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

    $("menuBtn").addEventListener("click", () => { syncTitleControls(); openModal("settingsModal"); });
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
    $("guideFab").addEventListener("click", () => { if (dialogueState.last.length) say(dialogueState.last); });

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
        /* Esc로 대사창을 닫을 때도 onDone(해설·장치 열기로 잇기)을 그대로 실행한다 */
        if (!$("dialogue").classList.contains("hidden")) {
          if (dialogueState.typing) { clearInterval(dialogueState.timer); dialogueState.typing = false; }
          finishDialogue();
        }
        return;
      }
      if (anyModalOpen()) return;
      if ($("screen-game").classList.contains("active")) {
        /* 대사가 떠 있는 동안에는 화살표로 구역을 넘기지 않는다 — 이야기 도중 방이 바뀌며 대사가 끊기지 않게 */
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
    if (saved) {
      Object.assign(state, saved);
      state.progress = state.progress || {};
      if (!state.progress[1]) state.progress[1] = blankProgress();
      if (!state.progress[2]) state.progress[2] = blankProgress();
      state.traps = state.traps || [];
      if (state.heldItem === undefined) state.heldItem = null;
      /* 새로 연 화면에서는 아직 진행 중인 구간이 없다 — 이어하기/새 단계에서 새로 건다.
         (앱이 강제 종료돼 pagehide가 못 돈 세이브의 옛 시작 시각으로 시간이 부풀지 않게) */
      state.stageStartedAt = 0;
      [1, 2].forEach((n) => { if (!state.progress[n].items) state.progress[n].items = {}; });
    }
    buildMotes();
    buildAmbient();
    /* 엔딩 진입 순간에 그림이 비지 않도록 미리 받아 둔다 */
    [1, 2].forEach((n) => {
      const bg = GAME.stages[n] && GAME.stages[n].ending && GAME.stages[n].ending.bg;
      if (bg) { const im = new Image(); im.decoding = "async"; im.src = bg; }
    });
    bind();
    $("playerName").value = state.name && state.name !== "최도경" ? state.name : "";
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
    let rzTimer = 0;
    const onResize = () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(relayout, 90);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(relayout, 240));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.__ep07 = { state, GAME, startStage, enterRoom, openPuzzle, showEnding };
})();
