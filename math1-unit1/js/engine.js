/* ==========================================================================
   engine.js — 게임 진행 엔진
   화면 · 방 이동 · 핫스팟 · 대화 · 자물쇠 · 단서 · 소지품 · 저장 · 엔딩
   ========================================================================== */

(() => {
  "use strict";

  const SAVE_KEY = "midnightMathHall.v1";
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");

  /* ───────────────────────── 상태 ───────────────────────── */
  const state = {
    name: "",
    diff: "normal",
    bright: 0.86,
    bgm: true,
    sfx: true,
    vol: 0.42,
    room: 0,
    solved: {},
    found: {},
    visited: {},
    hints: {},
    wrong: {},
    items: [],
    startedAt: 0,
    elapsed: 0,
    finished: false,
  };

  let dialogueState = { queue: [], typing: false, timer: null, onDone: null, last: [] };
  let lockCtx = null;
  let bgFront = "A";
  let endingShown = false;
  let resetArmed = false;
  let resetTimer = null;

  const DIFF_LABEL = { easy: "하", normal: "중", hard: "상" };

  /* ───────────────────────── 저장 ───────────────────────── */
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* 저장 불가(시크릿 모드 등) — 게임은 계속 */ }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data.room !== "number") return null;
      return data;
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

  function toast(text, kind = "") {
    const box = $("toasts");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 400);
    }, 2600);
  }

  function openModal(id) {
    const m = $(id);
    if (!m) return;
    m.classList.add("open");
    Sound.sfx.open();
  }
  function closeModal(m) {
    const el = typeof m === "string" ? $(m) : m;
    if (!el || !el.classList.contains("open")) return;
    el.classList.remove("open");
    Sound.sfx.close();
    if (el.id === "explainModal") maybeEnding();
  }

  /* 마지막 방 해설을 닫으면 전환 연출 뒤 엔딩으로 */
  let endingPending = false;
  function maybeEnding() {
    const last = GAME.rooms[GAME.rooms.length - 1];
    if (!state.solved[last.id] || endingShown || endingPending) return;
    endingPending = true;
    playTransition(
      { kicker: "FINALE · 04:00", name: "정문", topic: "새벽 4시 · 마지막 문" },
      "마지막 문이 열린다",
      null,
      () => { endingPending = false; showEnding(); }
    );
  }
  function anyModalOpen() {
    return !!document.querySelector(".modal.open");
  }

  /* ───────────────────────── 타이틀 ───────────────────────── */
  function buildMotes() {
    const box = $("motes");
    if (!box) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 22; i++) {
      const d = document.createElement("span");
      d.className = "mote";
      d.style.left = Math.random() * 100 + "%";
      d.style.top = 55 + Math.random() * 45 + "%";
      d.style.animationDuration = 9 + Math.random() * 14 + "s";
      d.style.animationDelay = -Math.random() * 18 + "s";
      d.style.opacity = 0.25 + Math.random() * 0.6;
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
      d.style.animationDuration = 14 + Math.random() * 16 + "s";
      d.style.animationDelay = -Math.random() * 24 + "s";
      d.style.opacity = 0.18 + Math.random() * 0.4;
      if (Math.random() > 0.75) { d.style.width = "3px"; d.style.height = "3px"; }
      frag.appendChild(d);
    }
    box.appendChild(frag);
  }

  /* ───────────────────────── 인트로 영상 ───────────────────────── */
  const intro = { active: false, timer: null };

  function initIntro() {
    const el = $("introLayer");
    const v = $("introVideo");
    if (!el || !v) return;
    intro.active = true;
    v.muted = true;

    v.addEventListener("timeupdate", () => {
      if (!v.duration) return;
      $("introProgress").style.width =
        Math.min(100, (v.currentTime / v.duration) * 100) + "%";
    });
    v.addEventListener("ended", endIntro);
    v.addEventListener("error", () => { intro.timer = setTimeout(endIntro, 1200); });
    v.addEventListener("click", () => { if (v.paused) v.play().catch(() => {}); });
    $("introSkip").addEventListener("click", endIntro);
    $("introSound").addEventListener("click", toggleIntroSound);
    $("introReplay").addEventListener("click", showIntro);

    const p = v.play();
    if (p && p.catch) p.catch(() => { intro.timer = setTimeout(endIntro, 2200); });
    intro.timer = setTimeout(() => { if (intro.active && v.paused) endIntro(); }, 8000);
  }

  function toggleIntroSound() {
    const v = $("introVideo");
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.paused) v.play().catch(() => {});
    $("introSound").innerHTML = v.muted
      ? '<span class="ico">🔇</span><span>소리 켜기</span>'
      : '<span class="ico">🔊</span><span>소리 끄기</span>';
    Sound.sfx.click();
  }

  function endIntro() {
    if (!intro.active) return;
    intro.active = false;
    clearTimeout(intro.timer);
    $("introLayer").classList.add("off");
    const v = $("introVideo");
    setTimeout(() => { try { v.pause(); } catch (e) {} }, 1000);
    if (state.bgm) Sound.playBgm();
  }

  function showIntro() {
    const el = $("introLayer");
    const v = $("introVideo");
    if (!el || !v) return;
    intro.active = true;
    el.classList.remove("off");
    v.currentTime = 0;
    v.muted = true;
    $("introSound").innerHTML = '<span class="ico">🔇</span><span>소리 켜기</span>';
    $("introProgress").style.width = "0%";
    Sound.stopBgm();
    v.play().catch(() => {});
    intro.timer = setTimeout(() => { if (intro.active && v.paused) endIntro(); }, 9500);
  }

  /* ───────────────────────── 방 전환 연출 ───────────────────────── */
  const tr = { timers: [] };

  function playTransition(room, label, onSwap, onDone) {
    const o = $("trOverlay");
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!o || reduce) {
      if (onSwap) onSwap();
      if (onDone) onDone();
      return;
    }
    tr.timers.forEach(clearTimeout);
    tr.timers = [];

    o.classList.remove("running", "on");
    o.classList.add("on");
    $("trKicker").textContent = room.kicker || `ROOM ${room.no} / ${pad(GAME.rooms.length)}`;
    $("trTitle").textContent = room.name;
    $("trSub").textContent = room.topic;
    $("trSteps").textContent = label || "";

    Sound.sfx.footsteps(4, 0.44, 0.06);
    tr.timers.push(setTimeout(() => Sound.sfx.riser(), 140));
    tr.timers.push(setTimeout(() => Sound.sfx.doorCreak(), 1000));
    tr.timers.push(setTimeout(() => { if (onSwap) onSwap(); }, 700));

    void o.offsetWidth;
    o.classList.add("running");

    tr.timers.push(setTimeout(() => {
      o.classList.remove("running", "on");
      if (onDone) onDone();
    }, 2520));
  }

  function enterRoomFx(index, label) {
    const room = GAME.rooms[index];
    if (!room) return;
    playTransition(room, label,
      () => enterRoom(index, false),
      () => {
        if (!state.visited[room.id]) {
          state.visited[room.id] = true;
          save();
          say(room.enter);
        }
      });
  }

  /* 자물쇠 해제 순간의 빛 입자 */
  function flashBurst() {
    const box = document.createElement("div");
    box.className = "burst";
    for (let i = 0; i < 18; i++) {
      const s = document.createElement("span");
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.28;
      const d = 80 + Math.random() * 170;
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d + "px");
      s.style.animationDelay = Math.random() * 0.06 + "s";
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1200);
  }

  function syncTitleControls() {
    document.querySelectorAll("#diffSeg button").forEach((b) =>
      b.classList.toggle("on", b.dataset.diff === state.diff));
    document.querySelectorAll("[data-bright]").forEach((b) => {
      const v = parseFloat(b.dataset.bright);
      if (b.closest("#brightSeg") || b.closest("#setBrightSeg")) {
        b.classList.toggle("on", Math.abs(v - state.bright) < 0.01);
      }
    });
    $("tgBgm").classList.toggle("on", state.bgm);
    $("tgBgm").textContent = (state.bgm ? "♪ " : "♪ ") + "배경 음악";
    $("tgSfx").classList.toggle("on", state.sfx);
    $("tgSfx").textContent = "◈ 효과음";

    $("setBgm").classList.toggle("on", state.bgm);
    $("setBgm").textContent = state.bgm ? "켜짐" : "꺼짐";
    $("setSfx").classList.toggle("on", state.sfx);
    $("setSfx").textContent = state.sfx ? "켜짐" : "꺼짐";
    $("setVol").value = Math.round(state.vol * 100);
  }

  function applyBright() {
    document.documentElement.style.setProperty("--bright", state.bright.toFixed(2));
  }

  function applySound() {
    Sound.setBgm(state.bgm);
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
  }

  function refreshContinue() {
    const saved = loadSave();
    const btn = $("continueBtn");
    const note = $("continueNote");
    if (!saved || saved.finished) {
      btn.hidden = true;
      note.hidden = true;
      return;
    }
    const solvedCount = Object.keys(saved.solved || {}).length;
    const room = GAME.rooms[Math.min(saved.room || 0, GAME.rooms.length - 1)];
    btn.hidden = false;
    note.hidden = false;
    note.textContent = `${saved.name || "이름 없는 학생"} · ${room.name} · 자물쇠 ${solvedCount}/4`;
  }

  /* ───────────────────────── 시작 · 이어하기 ───────────────────────── */
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) =>
      s.classList.toggle("active", s.id === id));
  }

  function resetStateKeepSettings() {
    state.room = 0;
    state.solved = {};
    state.found = {};
    state.visited = {};
    state.hints = {};
    state.wrong = {};
    state.items = [];
    state.startedAt = Date.now();
    state.elapsed = 0;
    state.finished = false;
    state.tipShownOnce = false;
    state.solvedAt = {};
    endingShown = false;
  }

  function startGame() {
    const name = ($("playerName").value || "").trim();
    state.name = name || "이름 없는 학생";
    resetStateKeepSettings();
    Sound.unlockAudio();
    applySound();
    save();
    showScreen("screen-game");
    enterRoomFx(0, "첫 번째 방 · 1학년 1반 교실");
  }

  function continueGame() {
    const saved = loadSave();
    if (!saved) { startGame(); return; }
    Object.assign(state, saved);
    state.items = saved.items || [];
    state.solved = saved.solved || {};
    state.found = saved.found || {};
    state.visited = saved.visited || {};
    state.hints = saved.hints || {};
    state.wrong = saved.wrong || {};
    if (!state.startedAt) state.startedAt = Date.now();
    Sound.unlockAudio();
    applyBright();
    applySound();
    showScreen("screen-game");
    const idx = Math.min(state.room, GAME.rooms.length - 1);
    enterRoomFx(idx, "이어서 · " + GAME.rooms[idx].name);
    toast("이어서 진행합니다", "");
  }

  /* ───────────────────────── 방 ───────────────────────── */
  function currentRoom() { return GAME.rooms[state.room]; }
  function roomSolved(room) { return !!state.solved[room.id]; }

  function setBg(url) {
    const cur = $("bg" + bgFront);
    const next = $("bg" + (bgFront === "A" ? "B" : "A"));
    next.style.backgroundImage = `url("${url}")`;
    // 다음 프레임에 표시해야 전환이 보인다
    requestAnimationFrame(() => {
      next.classList.add("show");
      cur.classList.remove("show");
      bgFront = bgFront === "A" ? "B" : "A";
    });
  }

  function enterRoom(index, playIntro) {
    const room = GAME.rooms[index];
    if (!room) return;
    const changed = state.room !== index;
    state.room = index;
    applyBright();
    setBg(room.bg);
    renderHotspots(room);
    updateHud(room);
    save();

    if (playIntro && !state.visited[room.id]) {
      state.visited[room.id] = true;
      save();
      say(room.enter);
    } else if (changed) {
      hideDialogue();
    }
    updateNav();
  }

  function renderHotspots(room) {
    const box = $("hotspots");
    box.innerHTML = "";
    room.hotspots.forEach((h) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const solved = h.type === "lock" && roomSolved(room);
      btn.className = "hotspot" +
        (h.type === "lock" ? " lockhot" : "") +
        (state.found[h.id] ? " done" : "");
      btn.style.left = h.x + "%";
      btn.style.top = h.y + "%";
      btn.setAttribute("aria-label", h.label);
      btn.innerHTML = `<span class="ico">${h.icon}</span><span class="tag">${h.label}</span>`;
      if (solved) btn.classList.add("done");
      btn.addEventListener("mouseenter", () => Sound.sfx.hover());
      btn.addEventListener("click", () => onHotspot(room, h));
      box.appendChild(btn);
    });

    /* 조사 지점 이름을 잠시 보여 준다 */
    box.classList.add("reveal");
    clearTimeout(box._revealTimer);
    box._revealTimer = setTimeout(() => box.classList.remove("reveal"), 3400);
  }

  function onHotspot(room, h) {
    Sound.sfx.click();
    if (h.type === "lock") {
      if (roomSolved(room)) {
        showExplanation(room);
      } else {
        openLock(room);
      }
      return;
    }
    const fresh = !state.found[h.id];
    state.found[h.id] = true;
    save();
    const btn = [...document.querySelectorAll(".hotspot")].find(
      (b) => b.querySelector(".tag") && b.querySelector(".tag").textContent === h.label);
    if (btn) btn.classList.add("done");

    if (fresh && h.found) toast("단서 기록 · " + h.found, "");
    say(h.lines);
  }

  function solvedCount() { return GAME.rooms.filter((r) => state.solved[r.id]).length; }

  function updateHud(room) {
    $("roomKicker").textContent = `ROOM ${room.no} / ${pad(GAME.rooms.length)}`;
    $("roomTitle").textContent = room.name;
    $("roomTopic").textContent = room.topic;
    $("clockChip").textContent = room.clock;
    const n = solvedCount();
    $("progressLabel").textContent = `진행 ${n} / ${GAME.rooms.length}`;
    $("progressFill").style.width = (n / GAME.rooms.length * 100) + "%";
    const badge = $("itemBadge");
    if (state.items.length) {
      badge.hidden = false;
      badge.textContent = state.items.length;
    } else {
      badge.hidden = true;
    }
  }

  function updateNav() {
    const idx = state.room;
    const room = currentRoom();
    const prev = $("navPrev");
    const next = $("navNext");
    prev.disabled = idx === 0;

    const nextRoom = GAME.rooms[idx + 1];
    const canGo = !!(nextRoom && roomSolved(room));
    next.hidden = !nextRoom;
    next.disabled = !canGo;
    next.classList.toggle("ready", canGo);
    next.setAttribute("aria-label", canGo ? "다음 방으로" : "다음 방은 아직 잠겨 있습니다");

    const tip = $("navTip");
    if (canGo && !state.tipShownOnce) {
      state.tipShownOnce = true;
      tip.classList.add("on");
      setTimeout(() => tip.classList.remove("on"), 4600);
    } else {
      tip.classList.remove("on");
    }
  }

  function goRoom(delta) {
    const target = state.room + delta;
    if (target < 0 || target >= GAME.rooms.length) return;
    if (delta > 0 && !roomSolved(currentRoom())) {
      Sound.sfx.wrong();
      toast("아직 이 방의 자물쇠가 열리지 않았다.", "warn");
      return;
    }
    enterRoomFx(target, delta > 0 ? "복도 끝 · 다음 방" : "이전 방으로");
  }

  /* ───────────────────────── 대화 ───────────────────────── */
  function portraitFor(who) {
    const p = $("portrait");
    if (who === "voice") {
      p.classList.remove("off");
      p.style.backgroundImage = `url("${GAME.guide.portrait}")`;
    } else {
      p.classList.add("off");
      p.style.backgroundImage = "none";
    }
  }

  function nameFor(who) {
    if (who === "voice") return GAME.guide.name;
    if (who === "you") return state.name || "나";
    return "나레이션";
  }

  function showDialogueBox() {
    const box = $("dialogue");
    box.classList.remove("hidden");
    $("guideFab").classList.remove("on");
  }
  function hideDialogue() {
    $("dialogue").classList.add("hidden");
    $("dlgCue").classList.remove("on");
    if (dialogueState.last.length) $("guideFab").classList.add("on");
  }

  function say(lines, opts = {}) {
    const arr = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
    if (!arr.length) return;
    dialogueState.queue = arr.slice();
    dialogueState.onDone = opts.onDone || null;
    dialogueState.last = arr;
    showDialogueBox();
    nextLine();
  }

  function nextLine() {
    if (!dialogueState.queue.length) {
      finishDialogue();
      return;
    }
    const line = dialogueState.queue.shift();
    $("dlgName").textContent = nameFor(line.who);
    portraitFor(line.who);
    $("dialogue").className = "dialogue " + (line.who === "voice" ? "voice" : "narr");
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
    const speed = 16;
    dialogueState.timer = setInterval(() => {
      i += 1;
      el.textContent = text.slice(0, i);
      if (i % 3 === 0) Sound.sfx.tick();
      if (i >= text.length) {
        clearInterval(dialogueState.timer);
        dialogueState.typing = false;
        $("dlgCue").classList.add("on");
        $("dlgCue").textContent = dialogueState.queue.length ? "클릭하여 계속 ▼" : "클릭하여 닫기 ▼";
      }
    }, speed);
  }

  function advanceDialogue() {
    if (dialogueState.typing) {
      // 즉시 완성
      clearInterval(dialogueState.timer);
      dialogueState.typing = false;
      const el = $("dlgText");
      const full = dialogueState.currentText || el.textContent;
      el.textContent = full;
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
    if (cb) setTimeout(cb, 320);
  }

  /* ───────────────────────── 자물쇠 ───────────────────────── */
  function openLock(room) {
    const lock = room.lock;
    lockCtx = { room, active: null, attempts: 0 };
    $("lockTitle").textContent = lock.title;
    $("lockSub").textContent = "Locked · " + room.name;
    $("lockLead").textContent = lock.lead;
    const easy = $("lockEasy");
    if (state.diff === "easy") {
      easy.classList.add("on");
      easy.innerHTML = "<b>연습 모드 공식</b> · " + lock.easy;
    } else {
      easy.classList.remove("on");
      easy.innerHTML = "";
    }
    const form = $("lockForm");
    form.innerHTML = "";
    lock.fields.forEach((f, i) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      const span = document.createElement("span");
      span.textContent = f.label;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.maxLength = f.width;
      input.placeholder = "?".repeat(f.width);
      input.dataset.key = f.key;
      input.setAttribute("aria-label", f.label);
      input.addEventListener("focus", () => { lockCtx.active = input; });
      input.addEventListener("input", () => {
        input.value = input.value.replace(/[^0-9]/g, "").slice(0, f.width);
        if (input.value.length >= f.width) {
          const inputs = [...form.querySelectorAll("input")];
          const idx = inputs.indexOf(input);
          if (inputs[idx + 1]) inputs[idx + 1].focus();
        }
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); submitLock(); }
      });
      wrap.append(span, input);
      form.appendChild(wrap);
      if (i === 0) setTimeout(() => input.focus(), 120);
    });
    $("lockMsg").textContent = "";
    $("lockMsg").classList.remove("ok");
    openModal("lockModal");
  }

  function submitLock() {
    if (!lockCtx) return;
    const room = lockCtx.room;
    const lock = room.lock;
    const inputs = [...$("lockForm").querySelectorAll("input")];
    const values = inputs.map((i) => i.value.trim());

    if (values.some((v) => v === "")) {
      lockMsg("모든 칸을 채워야 자물쇠가 돌아간다.", false);
      Sound.sfx.wrong();
      return;
    }
    const allRight = lock.fields.every((f, i) => Number(values[i]) === Number(f.answer));
    if (!allRight) {
      state.wrong[room.id] = (state.wrong[room.id] || 0) + 1;
      save();
      lockCtx.attempts += 1;
      const card = $("lockModal").querySelector(".modal-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      Sound.sfx.wrong();
      const msg = lock.wrong[(lockCtx.attempts - 1) % lock.wrong.length];
      lockMsg(msg, false);
      if (lockCtx.attempts === 2) {
        toast("막히면 💡 단서를 열어 보세요.", "warn");
      }
      return;
    }

    /* 정답 */
    state.solved[room.id] = true;
    state.solvedAt = state.solvedAt || {};
    state.solvedAt[room.id] = Date.now();
    save();
    Sound.sfx.unlock();
    Sound.sfx.lockClick();
    flashBurst();
    lockMsg("철컥 — 자물쇠가 열렸다.", true);
    $("lockSubmit").disabled = true;

    setTimeout(() => {
      closeModal("lockModal");
      $("lockSubmit").disabled = false;
      renderHotspots(room);
      updateHud(room);
      updateNav();
      const reward = room.lock.reward;
      if (reward && GAME.items[reward] && !state.items.includes(reward)) {
        state.items.push(reward);
        save();
        updateHud(room);
        Sound.sfx.pickup();
        toast("소지품 획득 — " + GAME.items[reward].name, "gold");
      }
      say(room.lock.solve, { onDone: () => showExplanation(room) });
    }, 720);
  }

  function lockMsg(text, ok) {
    const el = $("lockMsg");
    el.textContent = text;
    el.classList.toggle("ok", !!ok);
  }

  /* ───────────────────────── 해설 ───────────────────────── */
  function showExplanation(room) {
    $("explainTitle").textContent = room.lock.title + " · 해설";
    $("explainBody").innerHTML = room.lock.explanation;
    openModal("explainModal");
    $("explainClose").onclick = () => {
      const isLast = state.room === GAME.rooms.length - 1;
      closeModal("explainModal");
      if (!isLast && GAME.rooms[state.room + 1]) {
        toast("오른쪽 화살표 → 다음 방으로", "");
        updateNav();
      }
    };
  }

  /* ───────────────────────── 단서 ───────────────────────── */
  function hintLimit() { return state.diff === "hard" ? 2 : 3; }

  function openHints() {
    const room = currentRoom();
    const used = state.hints[room.id] || 0;
    const limit = hintLimit();
    $("hintTitle").textContent = room.name + " · 단서";
    const list = $("hintList");
    list.innerHTML = "";
    room.hints.forEach((text, i) => {
      const el = document.createElement("div");
      if (i < used) {
        el.className = "hint-item";
        el.innerHTML = `<span class="no">Hint ${i + 1}</span>${text}`;
      } else {
        el.className = "hint-item locked";
        el.innerHTML = `<span>🔒</span><span>${i + 1}번째 단서 — 아직 열지 않음</span>`;
      }
      list.appendChild(el);
    });
    const canOpen = used < limit;
    const btn = $("hintNext");
    btn.textContent = canOpen ? `단서 열기 (${used + 1}/${limit})` : "단서를 모두 열었습니다";
    btn.disabled = !canOpen;
    const lead = $("hintLead");
    lead.textContent = state.diff === "hard"
      ? "도전 모드에서는 단서를 2개까지 열 수 있어요. 단서를 쓸수록 등급이 낮아집니다."
      : "필요할 때 하나씩 열어 보세요. 단서를 많이 쓸수록 마지막 등급이 낮아집니다.";

    const oldExplain = $("hintExplain");
    if (oldExplain) oldExplain.remove();
    if (roomSolved(room)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn-ghost";
      b.id = "hintExplain";
      b.textContent = "해설 보기";
      b.addEventListener("click", () => { closeModal("hintModal"); showExplanation(room); });
      $("hintModal").querySelector(".modal-actions").prepend(b);
    }
    openModal("hintModal");
  }

  function revealHint() {
    const room = currentRoom();
    const used = state.hints[room.id] || 0;
    if (used >= hintLimit()) return;
    state.hints[room.id] = used + 1;
    save();
    Sound.sfx.open();
    openHints();
  }

  /* ───────────────────────── 소지품 ───────────────────────── */
  function openItems() {
    const grid = $("itemGrid");
    grid.innerHTML = "";
    $("itemDetail").hidden = true;
    if (!state.items.length) {
      grid.innerHTML = `<div class="item-empty">아직 아무것도 없다. 방을 조사해 보자.</div>`;
    } else {
      state.items.forEach((key) => {
        const item = GAME.items[key];
        if (!item) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "item-row";
        b.innerHTML = `<span class="item-badge">${item.icon}</span>
          <span><span class="item-name">${item.name}</span><br><span class="item-sub">눌러서 자세히 보기</span></span>`;
        b.addEventListener("click", () => {
          const d = $("itemDetail");
          d.hidden = false;
          d.innerHTML = `<b style="color:#ffd79b">${item.name}</b><br>${item.desc}`;
          Sound.sfx.click();
        });
        grid.appendChild(b);
      });
    }
    openModal("itemModal");
  }

  /* ───────────────────────── 엔딩 ───────────────────────── */
  function showEnding() {
    endingShown = true;
    state.finished = true;
    state.elapsed = Date.now() - (state.startedAt || Date.now());
    save();

    const totalHints = Object.values(state.hints).reduce((a, b) => a + b, 0);
    const totalWrong = Object.values(state.wrong).reduce((a, b) => a + b, 0);
    const wrongWeight = state.diff === "easy" ? 2 : 5;
    const bonus = { easy: 0, normal: 15, hard: 35 }[state.diff] || 0;
    const score = Math.max(0, 400 - totalHints * 10 - totalWrong * wrongWeight + bonus);
    const rank = score >= 390 ? "S" : score >= 330 ? "A" : score >= 250 ? "B" : "C";

    $("endName").innerHTML = `<b>${state.name || "이름 없는 학생"}</b> · ${GAME.meta.title} 탈출 기록`;
    $("endStats").innerHTML = `
      <div class="stat"><div class="k">소요 시간</div><div class="v">${fmtTime(state.elapsed)}</div></div>
      <div class="stat"><div class="k">단서 사용</div><div class="v">${totalHints}</div></div>
      <div class="stat"><div class="k">난이도</div><div class="v">${DIFF_LABEL[state.diff]}</div></div>
      <div class="stat"><div class="k">등급</div><div class="v rank">${rank}</div></div>`;

    $("letterTitle").textContent = GAME.ending.letterTitle;
    $("letterBody").textContent = GAME.ending.letter.join("\n");
    $("endOutro").textContent = GAME.ending.outro;

    const recap = $("recapGrid");
    recap.innerHTML = "";
    GAME.recap.forEach((r) => {
      const row = document.createElement("div");
      row.className = "recap-row";
      row.innerHTML = `<div class="t">${r.title}</div><div class="b">${r.body}</div>`;
      recap.appendChild(row);
    });

    showScreen("screen-ending");
    Sound.sfx.success();
    const scroll = document.querySelector(".end-scroll");
    if (scroll) scroll.scrollTop = 0;
    save();
  }

  /* ───────────────────────── 이벤트 연결 ───────────────────────── */
  function bind() {
    /* 타이틀 */
    document.querySelectorAll("#diffSeg button").forEach((b) =>
      b.addEventListener("click", () => {
        state.diff = b.dataset.diff;
        syncTitleControls();
        Sound.sfx.click();
      }));

    document.querySelectorAll("[data-bright]").forEach((b) =>
      b.addEventListener("click", () => {
        state.bright = parseFloat(b.dataset.bright);
        applyBright();
        syncTitleControls();
        Sound.sfx.click();
        if (anyModalOpen()) save();
      }));

    $("tgBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      applySound();
      syncTitleControls();
      save();
    });
    $("tgSfx").addEventListener("click", () => {
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx);
      syncTitleControls();
      Sound.sfx.click();
      save();
    });

    $("startBtn").addEventListener("click", startGame);
    $("continueBtn").addEventListener("click", continueGame);
    $("playerName").addEventListener("keydown", (e) => {
      if (e.key === "Enter") startGame();
    });

    /* 설정 */
    $("menuBtn").addEventListener("click", () => { syncTitleControls(); openModal("settingsModal"); });
    $("setBgm").addEventListener("click", () => {
      state.bgm = !state.bgm;
      applySound(); syncTitleControls(); save();
    });
    $("setSfx").addEventListener("click", () => {
      state.sfx = !state.sfx;
      Sound.setSfx(state.sfx); syncTitleControls(); Sound.sfx.click(); save();
    });
    $("setVol").addEventListener("input", (e) => {
      state.vol = Number(e.target.value) / 100;
      Sound.setVolume(state.vol);
      save();
    });
    $("toTitleBtn").addEventListener("click", () => {
      closeModal("settingsModal");
      save();
      refreshContinue();
      showScreen("screen-title");
      Sound.stopBgm();
    });
    $("resetBtn").addEventListener("click", () => {
      if (!resetArmed) {
        resetArmed = true;
        $("resetBtn").textContent = "정말 지울까요? 한 번 더 누르면 초기화됩니다";
        Sound.sfx.wrong();
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          resetArmed = false;
          $("resetBtn").textContent = "처음부터 다시 시작";
        }, 4000);
        return;
      }
      clearSave();
      resetArmed = false;
      location.reload();
    });

    /* HUD */
    $("hintBtn").addEventListener("click", openHints);
    $("itemBtn").addEventListener("click", openItems);
    $("hintNext").addEventListener("click", revealHint);
    $("navPrev").addEventListener("click", () => goRoom(-1));
    $("navNext").addEventListener("click", () => goRoom(1));

    /* 대화 */
    $("dialogue").addEventListener("click", advanceDialogue);
    $("guideFab").addEventListener("click", () => {
      if (dialogueState.last.length) {
        say(dialogueState.last);
      }
    });

    /* 키패드 */
    $("keypad").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (!btn || !lockCtx) return;
      const k = btn.dataset.key;
      const inputs = [...$("lockForm").querySelectorAll("input")];
      let target = lockCtx.active;
      if (!target || !inputs.includes(target)) target = inputs.find((i) => !i.value) || inputs[0];
      if (!target) return;
      lockCtx.active = target;
      Sound.sfx.click();
      if (k === "back") {
        target.value = target.value.slice(0, -1);
      } else if (k === "clear") {
        inputs.forEach((i) => (i.value = ""));
        inputs[0].focus();
        lockCtx.active = inputs[0];
      } else {
        if (target.value.length < Number(target.maxLength || 4)) {
          target.value += k;
        }
        const idx = inputs.indexOf(target);
        if (target.value.length >= Number(target.maxLength || 4) && inputs[idx + 1]) {
          inputs[idx + 1].focus();
          lockCtx.active = inputs[idx + 1];
        }
      }
    });
    $("lockSubmit").addEventListener("click", submitLock);

    /* 모달 닫기 */
    document.querySelectorAll(".modal").forEach((m) => {
      m.addEventListener("click", (e) => {
        if (e.target === m) closeModal(m);
        const closeBtn = e.target.closest("[data-close]");
        if (closeBtn) closeModal(m);
      });
    });

    /* 키보드 */
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && intro.active) { endIntro(); return; }
      if (e.key === "Escape") {
        const open = document.querySelector(".modal.open");
        if (open) { closeModal(open); return; }
        if (!$("dialogue").classList.contains("hidden")) hideDialogue();
        return;
      }
      if (e.key === "ArrowRight" && !anyModalOpen() && $("screen-game").classList.contains("active")) goRoom(1);
      if (e.key === "ArrowLeft" && !anyModalOpen() && $("screen-game").classList.contains("active")) goRoom(-1);
      if ((e.key === " " || e.key === "Enter") && !anyModalOpen() &&
          $("screen-game").classList.contains("active") &&
          document.activeElement.tagName !== "INPUT" &&
          document.activeElement.tagName !== "BUTTON" &&
          document.activeElement.tagName !== "TEXTAREA") {
        if (!$("dialogue").classList.contains("hidden")) {
          e.preventDefault();
          advanceDialogue();
        }
      }
    });

    /* 엔딩 */
    $("againBtn").addEventListener("click", () => {
      resetStateKeepSettings();
      save();
      showScreen("screen-game");
      enterRoomFx(0, "다시 · 첫 번째 방");
    });
    $("endMenuBtn").addEventListener("click", () => {
      clearSave();
      refreshContinue();
      showScreen("screen-title");
      $("playerName").value = state.name && state.name !== "이름 없는 학생" ? state.name : "";
      Sound.stopBgm();
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */
  function init() {
    buildMotes();
    buildAmbient();
    bind();
    initIntro();

    const saved = loadSave();
    if (saved) {
      state.name = saved.name || "";
      state.diff = saved.diff || "normal";
      state.bright = typeof saved.bright === "number" ? saved.bright : 0.86;
      state.bgm = saved.bgm !== false;
      state.sfx = saved.sfx !== false;
      state.vol = typeof saved.vol === "number" ? saved.vol : 0.42;
      $("playerName").value = saved.name || "";
    }
    applyBright();
    Sound.setSfx(state.sfx);
    Sound.setVolume(state.vol);
    if (state.bgm) {
      // 인트로가 끝난 뒤 첫 사용자 제스처에서 배경 음악 시작
      const kick = () => {
        Sound.initBgm();
        if (!intro.active && $("screen-title").classList.contains("active")) Sound.playBgm();
        document.removeEventListener("pointerdown", kick);
        document.removeEventListener("keydown", kick);
      };
      document.addEventListener("pointerdown", kick, { once: true });
      document.addEventListener("keydown", kick, { once: true });
    }
    syncTitleControls();
    applySound();
    refreshContinue();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* 디버그용 (콘솔에서 상태 확인) */
  window.__mmh = { state, GAME };
})();
