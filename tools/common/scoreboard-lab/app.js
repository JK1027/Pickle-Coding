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

  var teams = [];
  function defaultTeams(n) {
    var out = [];
    for (var i = 1; i <= n; i++) out.push({ name: i + "모둠", score: 0 });
    return out;
  }

  function updateScores() {
    var max = 0;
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
      input.addEventListener("input", function () { teams[i].name = input.value; });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "team-del";
      del.textContent = "✕";
      del.setAttribute("aria-label", t.name + " 삭제");
      del.addEventListener("click", function () {
        if (teams.length <= 1) return;
        teams.splice(i, 1);
        renderTeams();
      });
      top.appendChild(input);
      top.appendChild(del);
      card.appendChild(top);

      var sc = document.createElement("div");
      sc.className = "team-score";
      sc.setAttribute("aria-live", "polite");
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
          updateScores();
        });
        btns.appendChild(btn);
      });
      card.appendChild(btns);
      teamGrid.appendChild(card);
    });
    updateScores();
  }

  addTeam.addEventListener("click", function () {
    if (teams.length >= MAX_TEAMS) {
      addTeam.disabled = true;
      return;
    }
    teams.push({ name: (teams.length + 1) + "모둠", score: 0 });
    renderTeams();
    if (teams.length >= MAX_TEAMS) addTeam.disabled = true;
    else addTeam.disabled = false;
  });

  exampleTeams.addEventListener("click", function () {
    teams = defaultTeams(4);
    addTeam.disabled = false;
    renderTeams();
  });

  hideScores.addEventListener("click", function () {
    var on = hideScores.getAttribute("aria-pressed") !== "true";
    hideScores.setAttribute("aria-pressed", on ? "true" : "false");
    hideScores.textContent = on ? "👀 점수 보이기" : "🙈 점수 가리기";
    teamGrid.classList.toggle("masked", on);
  });

  resetScores.addEventListener("click", function () {
    teams.forEach(function (t) { t.score = 0; });
    updateScores();
  });

  teams = defaultTeams(4);
  renderTeams();

  /* ── 2) OX · 선다형 퀴즈판 ───────────────────────── */
  var quizQuestion = document.getElementById("quizQuestion");
  var quizQuestionOut = document.getElementById("quizQuestionOut");
  var quizTypeSeg = document.getElementById("quizTypeSeg");
  var oxKeyBox = document.getElementById("oxKeyBox");
  var oxKeySeg = document.getElementById("oxKeySeg");
  var choiceBox = document.getElementById("choiceBox");
  var choiceKey = document.getElementById("choiceKey");
  var optInputs = Array.prototype.slice.call(document.querySelectorAll(".opt"));
  var revealBtn = document.getElementById("revealBtn");
  var exampleQuiz = document.getElementById("exampleQuiz");
  var resetQuiz = document.getElementById("resetQuiz");
  var quizResponses = document.getElementById("quizResponses");
  var answerBadge = document.getElementById("answerBadge");
  var quizFeedback = document.getElementById("quizFeedback");

  var Q = { type: "ox", oxKey: "O", choiceKey: 0, opts: ["", "", "", ""], revealed: false };
  var CIRC = ["①", "②", "③", "④"];
  var FEEDBACK_DEFAULT = "학생 응답을 누르면 바로 판정합니다.";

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
    } else {
      answerBadge.hidden = true;
      answerBadge.textContent = "";
    }
  }

  function renderQuizMeta() {
    Array.prototype.forEach.call(quizTypeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-type") === Q.type ? "true" : "false");
    });
    oxKeyBox.hidden = Q.type !== "ox";
    choiceBox.hidden = Q.type !== "choice";
    Array.prototype.forEach.call(oxKeySeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-key") === Q.oxKey ? "true" : "false");
    });
    choiceKey.value = String(Q.choiceKey);
    revealBtn.setAttribute("aria-pressed", Q.revealed ? "true" : "false");
    revealBtn.textContent = Q.revealed ? "🙈 정답 숨기기" : "👁 정답 공개";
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
    Q.type = t;
    Q.revealed = false;
    feedback(FEEDBACK_DEFAULT, "");
    renderQuizMeta();
    renderResponses();
  });

  oxKeySeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-key]");
    if (!b) return;
    Q.oxKey = b.getAttribute("data-key");
    renderQuizMeta();
    applyReveal();
  });

  choiceKey.addEventListener("change", function () {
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
    var correct = Q.type === "ox" ? resp === Q.oxKey : resp === String(Q.choiceKey);
    if (correct) {
      b.classList.add("correct");
      feedback("⭕ 정답! 잘했어요.", "ok");
    } else {
      b.classList.add("wrong");
      setTimeout(function () { b.classList.remove("wrong"); }, 420);
      feedback("❌ 아쉬워요, 다시 생각해 보세요.", "no");
    }
  });

  revealBtn.addEventListener("click", function () {
    Q.revealed = !Q.revealed;
    renderQuizMeta();
    applyReveal();
  });

  exampleQuiz.addEventListener("click", function () {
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
    feedback(FEEDBACK_DEFAULT, "");
    renderQuizMeta();
    renderResponses();
  });

  resetQuiz.addEventListener("click", function () {
    Q.type = "ox";
    Q.oxKey = "O";
    Q.choiceKey = 0;
    Q.opts = ["", "", "", ""];
    Q.revealed = false;
    quizQuestion.value = "";
    optInputs.forEach(function (inp) { inp.value = ""; });
    feedback(FEEDBACK_DEFAULT, "");
    renderQuizMeta();
    renderResponses();
  });

  renderQuizMeta();
  renderResponses();
})();
