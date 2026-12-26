/* 모둠 점수판 · OX 퀴즈판 — 공통 수업 진행 도구 */
(function () {
  "use strict";

  /* ── 1) 모둠 점수판 ─────────────────────────────── */
  var MAX_TEAMS = 8;
  var teamGrid = document.getElementById("teamGrid");
  var addTeam = document.getElementById("addTeam");
  var exampleTeams = document.getElementById("exampleTeams");
  var hideScores = document.getElementById("hideScores");
  var resetScores = document.getElementById("resetScores");
  var undoScores = document.getElementById("undoScores");
  var LS_KEY = "pickle-scoreboard-lab";
  var undoStack = [];

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  var teams = [];
  function defaultTeams(n) {
    var out = [];
    for (var i = 1; i <= n; i++) out.push({ name: i + "모둠", score: 0 });
    return out;
  }

  /* 모둠 이름과 점수는 다음 수업에서도 이어서 쓰도록 저장한다 */
  function saveTeams() {
    try { window.localStorage.setItem(LS_KEY, JSON.stringify(teams)); } catch (e) {}
  }
  function loadTeams() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!Array.isArray(o) || o.length < 1) return;
      var out = [];
      o.slice(0, MAX_TEAMS).forEach(function (t, i) {
        if (!t) return;
        out.push({
          name: String(t.name == null ? (i + 1) + "모둠" : t.name).slice(0, 18),
          score: isFinite(t.score) ? Math.round(t.score) : 0
        });
      });
      if (out.length) teams = out;
    } catch (e) {}
  }

  /* 파괴적인 조작(모둠 삭제·점수 초기화·예시 불러오기) 전에 상태를 저장해 되돌리기 */
  function pushUndo() {
    undoStack.push(JSON.stringify(teams));
    if (undoStack.length > 10) undoStack.shift();
    if (undoScores) undoScores.disabled = false;
  }

  function updateScores() {
    var max = 0;
    saveTeams();
    teams.forEach(function (t) { if (t.score > max) max = t.score; });
    var cards = teamGrid.querySelectorAll(".team-card");
    teams.forEach(function (t, i) {
      var card = cards[i];
      if (!card) return;
      var sc = card.querySelector(".team-score");
      sc.textContent = t.score;
      sc.className = "team-score" + (t.score < 0 ? " neg" : (t.score === 0 ? " zero" : ""));
      var lead = max > 0 && t.score === max;
      card.classList.toggle("lead", lead);
      var crown = card.querySelector(".team-crown");
      crown.hidden = !lead;
    });
  }

  function renderTeams() {
    teamGrid.innerHTML = "";
    teams.forEach(function (t, i) {
      var card = document.createElement("div");
      card.className = "team-card";
      card.setAttribute("data-i", i);

      var crown = document.createElement("span");
      crown.className = "team-crown";
      crown.setAttribute("aria-hidden", "true");
      crown.textContent = "👑";
      crown.hidden = true;
      card.appendChild(crown);

      var top = document.createElement("div");
      top.className = "team-top";
      var input = document.createElement("input");
      input.type = "text";
      input.value = t.name;
      input.setAttribute("aria-label", (i + 1) + "번째 모둠 이름");
      input.maxLength = 18;
      input.addEventListener("input", function () {
        teams[i].name = input.value;
        var nm = input.value || ((i + 1) + "모둠");
        del.setAttribute("aria-label", nm + " 삭제");
        Array.prototype.forEach.call(btns.querySelectorAll("button"), function (btn) {
          btn.setAttribute("aria-label", nm + " 점수 " + btn.textContent);
        });
        saveTeams();
      });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "team-del";
      del.textContent = "✕";
      del.setAttribute("aria-label", t.name + " 삭제");
      del.addEventListener("click", function () {
        if (teams.length <= 1) return;
        pushUndo();
        teams.splice(i, 1);
        sfx("tick", { pitch: 0.6 });
        renderTeams();
      });
      top.appendChild(input);
      top.appendChild(del);
      card.appendChild(top);

      var sc = document.createElement("div");
      sc.className = "team-score";
      sc.setAttribute("aria-live", teamGrid.classList.contains("masked") ? "off" : "polite");
      card.appendChild(sc);

      var btns = document.createElement("div");
      btns.className = "team-btns";
      [
        { d: -5, label: "−5", cls: "minus" },
        { d: -1, label: "−1", cls: "minus" },
        { d: 1, label: "+1", cls: "" },
        { d: 5, label: "+5", cls: "plus5" }
      ].forEach(function (b) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = b.label;
        btn.className = b.cls;
        btn.setAttribute("aria-label", t.name + " 점수 " + b.label);
        btn.addEventListener("click", function () {
          teams[i].score += b.d;
          if (b.d > 0) sfx("pop", { pitch: b.d === 5 ? 1.25 : 1 });
          else sfx("step", { pitch: b.d === -5 ? 0.5 : 0.62 });
          updateScores();
        });
        btns.appendChild(btn);
      });
      card.appendChild(btns);
      teamGrid.appendChild(card);
    });
    addTeam.disabled = teams.length >= MAX_TEAMS;
    updateScores();
  }

  addTeam.addEventListener("click", function () {
    if (teams.length >= MAX_TEAMS) {
      addTeam.disabled = true;
      return;
    }
    teams.push({ name: (teams.length + 1) + "모둠", score: 0 });
    sfx("pop");
    renderTeams();
    if (teams.length >= MAX_TEAMS) addTeam.disabled = true;
    else addTeam.disabled = false;
  });

  exampleTeams.addEventListener("click", function () {
    pushUndo();
    teams = defaultTeams(4);
    sfx("pop");
    addTeam.disabled = false;
    renderTeams();
  });

  hideScores.addEventListener("click", function () {
    sfx("click");
    var on = hideScores.getAttribute("aria-pressed") !== "true";
    hideScores.setAttribute("aria-pressed", on ? "true" : "false");
    hideScores.textContent = on ? "👀 점수 보이기" : "🙈 점수 가리기";
    teamGrid.classList.toggle("masked", on);
    Array.prototype.forEach.call(teamGrid.querySelectorAll(".team-score"), function (sc) {
      sc.setAttribute("aria-live", on ? "off" : "polite");
    });
  });

  resetScores.addEventListener("click", function () {
    var any = teams.some(function (t) { return t.score !== 0; });
    if (any) pushUndo();
    sfx("click");
    teams.forEach(function (t) { t.score = 0; });
    updateScores();
  });

  if (undoScores) {
    undoScores.addEventListener("click", function () {
      if (!undoStack.length) return;
      teams = JSON.parse(undoStack.pop());
      undoScores.disabled = undoStack.length === 0;
      sfx("click");
      renderTeams();
    });
  }

  teams = defaultTeams(4);
  loadTeams();
  renderTeams();

  /* ── 2) OX · 선다형 퀴즈판 ───────────────────────── */
  var quizQuestion = document.getElementById("quizQuestion");
  var quizQuestionOut = document.getElementById("quizQuestionOut");
  var quizTypeSeg = document.getElementById("quizTypeSeg");
  var oxKeyBox = document.getElementById("oxKeyBox");
  var oxKeySeg = document.getElementById("oxKeySeg");
  var choiceBox = document.getElementById("choiceBox");
  var choiceKeyRow = document.getElementById("choiceKeyRow");
  var keyLockNote = document.getElementById("keyLockNote");
  var choiceKey = document.getElementById("choiceKey");
  var optInputs = Array.prototype.slice.call(document.querySelectorAll(".opt"));
  var revealBtn = document.getElementById("revealBtn");
  var exampleQuiz = document.getElementById("exampleQuiz");
  var resetQuiz = document.getElementById("resetQuiz");
  var quizResponses = document.getElementById("quizResponses");
  var answerBadge = document.getElementById("answerBadge");
  var quizFeedback = document.getElementById("quizFeedback");
  var presentBtn = document.getElementById("presentBtn");

  /* studentMode(발표 모드): 켜져 있으면(기본값) 학생 응답을 눌러도 맞음/틀림을 바로 알려 주지 않고
     선택만 표시한다. "정답 공개"를 눌러야 정답이 드러난다 — 학생 화면에 정답이 새지 않게. */
  var Q = { type: "ox", oxKey: "O", choiceKey: 0, opts: ["", "", "", ""], revealed: false, studentMode: true };
  var CIRC = ["①", "②", "③", "④"];
  function feedbackDefault() {
    return Q.studentMode
      ? "학생 응답을 누르면 선택한 보기만 표시됩니다. 정답은 ‘👁 정답 공개’를 눌러 확인하세요."
      : "학생 응답을 누르면 바로 판정합니다.";
  }
  function clearMarks() {
    Array.prototype.forEach.call(quizResponses.querySelectorAll(".picked, .wrong"), function (x) {
      x.classList.remove("picked", "wrong");
    });
  }

  function feedback(text, kind) {
    quizFeedback.textContent = text;
    quizFeedback.className = "quiz-feedback" + (kind ? " " + kind : "");
  }

  function renderResponses() {
    quizResponses.innerHTML = "";
    if (Q.type === "ox") {
      ["O", "X"].forEach(function (v) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ox-btn";
        btn.setAttribute("data-resp", v);
        btn.textContent = v;
        btn.setAttribute("aria-label", v + " 응답");
        quizResponses.appendChild(btn);
      });
    } else {
      for (var i = 0; i < 4; i++) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "choice-btn";
        b.setAttribute("data-resp", String(i));
        b.setAttribute("aria-label", CIRC[i] + " 응답" + (Q.opts[i] ? " · " + Q.opts[i] : ""));
        var num = document.createElement("b");
        num.textContent = CIRC[i];
        b.appendChild(num);
        if (Q.opts[i]) {
          var tx = document.createElement("span");
          tx.className = "txt";
          tx.textContent = Q.opts[i];
          b.appendChild(tx);
        }
        quizResponses.appendChild(b);
      }
    }
    applyReveal();
  }

  function applyReveal() {
    var btns = quizResponses.querySelectorAll("[data-resp]");
    Array.prototype.forEach.call(btns, function (b) {
      var resp = b.getAttribute("data-resp");
      var correct = Q.type === "ox" ? resp === Q.oxKey : resp === String(Q.choiceKey);
      b.classList.toggle("correct", Q.revealed && correct);
    });
    if (Q.revealed) {
      var label = Q.type === "ox" ? Q.oxKey : CIRC[Q.choiceKey] + (Q.opts[Q.choiceKey] ? " " + Q.opts[Q.choiceKey] : "");
      answerBadge.textContent = "정답 · " + label;
      answerBadge.hidden = false;
      var picked = quizResponses.querySelector(".picked");
      if (picked) {
        var pickedOk = picked.classList.contains("correct");
        feedback(pickedOk ? "⭕ 정답! 잘했어요." : "정답은 " + label + "입니다.", pickedOk ? "ok" : "no");
      } else {
        feedback("정답이 공개되었습니다: " + label, "");
      }
    } else {
      answerBadge.hidden = true;
      answerBadge.textContent = "";
      clearMarks();
    }
  }

  function setLocked(el, locked) {
    if (!el) return;
    el.hidden = locked;
    if (locked) {
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("aria-hidden");
      el.removeAttribute("inert");
    }
  }

  /* 발표 모드 + 정답 미공개 상태에서는 정답 설정 영역(O/X 정답 선택, 선다형 정답 번호)을
     화면·화면 낭독기 모두에서 가린다. 정답 공개 또는 교사 모드 전환 시 다시 보인다. */
  function syncKeyLock() {
    var locked = Q.studentMode && !Q.revealed;
    setLocked(oxKeyBox, Q.type !== "ox" || locked);
    setLocked(choiceKeyRow, Q.type !== "choice" || locked);
    if (keyLockNote) keyLockNote.hidden = !locked;
    Array.prototype.forEach.call(oxKeySeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", !locked && b.getAttribute("data-key") === Q.oxKey ? "true" : "false");
    });
    choiceKey.disabled = locked;
    choiceKey.value = locked ? "" : String(Q.choiceKey);
  }

  function renderQuizMeta() {
    Array.prototype.forEach.call(quizTypeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-type") === Q.type ? "true" : "false");
    });
    choiceBox.hidden = Q.type !== "choice";
    revealBtn.setAttribute("aria-pressed", Q.revealed ? "true" : "false");
    revealBtn.textContent = Q.revealed ? "🙈 정답 숨기기" : "👁 정답 공개";
    if (presentBtn) {
      presentBtn.setAttribute("aria-pressed", Q.studentMode ? "true" : "false");
      presentBtn.textContent = Q.studentMode ? "🙈 발표 모드 · 정답 가림" : "👁 교사 모드 · 정답 보임";
    }
    syncKeyLock();
    quizQuestionOut.textContent = (quizQuestion.value || "").trim() || "문제를 입력하면 여기에 크게 표시됩니다.";
  }

  quizQuestion.addEventListener("input", function () {
    quizQuestionOut.textContent = quizQuestion.value.trim() || "문제를 입력하면 여기에 크게 표시됩니다.";
  });

  quizTypeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-type]");
    if (!b) return;
    var t = b.getAttribute("data-type");
    if (t === Q.type) return;
    sfx("click");
    Q.type = t;
    Q.revealed = false;
    feedback(feedbackDefault(), "");
    renderQuizMeta();
    renderResponses();
  });

  oxKeySeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-key]");
    if (!b) return;
    sfx("click");
    Q.oxKey = b.getAttribute("data-key");
    renderQuizMeta();
    applyReveal();
  });

  choiceKey.addEventListener("change", function () {
    sfx("tick");
    Q.choiceKey = parseInt(choiceKey.value, 10) || 0;
    applyReveal();
  });

  optInputs.forEach(function (inp, i) {
    inp.addEventListener("input", function () {
      Q.opts[i] = inp.value;
      renderResponses();
    });
  });

  quizResponses.addEventListener("click", function (e) {
    var b = e.target.closest("[data-resp]");
    if (!b) return;
    var resp = b.getAttribute("data-resp");
    /* 발표 모드에서는 정답을 아직 공개하지 않았으면 맞음/틀림을 판정하지 않는다. */
    if (Q.studentMode && !Q.revealed) {
      clearMarks();
      b.classList.add("picked");
      sfx("click");
      feedback("응답을 선택했습니다. 정답은 ‘👁 정답 공개’를 눌러 확인하세요.", "");
      return;
    }
    var correct = Q.type === "ox" ? resp === Q.oxKey : resp === String(Q.choiceKey);
    if (correct) {
      b.classList.add("correct");
      sfx("correct");
      feedback("⭕ 정답! 잘했어요.", "ok");
    } else {
      b.classList.add("wrong");
      sfx("wrong");
      setTimeout(function () { b.classList.remove("wrong"); }, 420);
      feedback("❌ 아쉬워요, 다시 생각해 보세요.", "no");
    }
  });

  revealBtn.addEventListener("click", function () {
    Q.revealed = !Q.revealed;
    if (Q.revealed) sfx("reveal"); else sfx("click");
    renderQuizMeta();
    applyReveal();
  });

  if (presentBtn) {
    presentBtn.addEventListener("click", function () {
      sfx("click");
      Q.studentMode = !Q.studentMode;
      Q.revealed = false;
      clearMarks();
      renderQuizMeta();
      applyReveal();
      feedback(feedbackDefault(), "");
    });
  }

  exampleQuiz.addEventListener("click", function () {
    sfx("pop");
    Q.revealed = false;
    if (Q.type === "ox") {
      quizQuestion.value = "−3은 자연수이다.";
      Q.oxKey = "X";
    } else {
      quizQuestion.value = "다음 중 소수인 것은?";
      Q.opts = ["1", "4", "7", "9"];
      Q.choiceKey = 2;
      optInputs.forEach(function (inp, i) { inp.value = Q.opts[i]; });
    }
    feedback(feedbackDefault(), "");
    renderQuizMeta();
    renderResponses();
  });

  resetQuiz.addEventListener("click", function () {
    sfx("click");
    Q.type = "ox";
    Q.oxKey = "O";
    Q.choiceKey = 0;
    Q.opts = ["", "", "", ""];
    Q.revealed = false;
    quizQuestion.value = "";
    optInputs.forEach(function (inp) { inp.value = ""; });
    feedback(feedbackDefault(), "");
    renderQuizMeta();
    renderResponses();
  });

  renderQuizMeta();
  renderResponses();
})();
