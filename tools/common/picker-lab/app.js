/* 발표자 · 모둠 뽑기 — 공통 수업 진행 도구 */
(function () {
  "use strict";

  var modeSeg = document.getElementById("modeSeg");
  var rangeBox = document.getElementById("rangeBox");
  var nameBox = document.getElementById("nameBox");
  var groupBox = document.getElementById("groupBox");
  var minNum = document.getElementById("minNum");
  var maxNum = document.getElementById("maxNum");
  var rangeOut = document.getElementById("rangeOut");
  var nameInput = document.getElementById("nameInput");
  var nameOut = document.getElementById("nameOut");
  var loadNames = document.getElementById("loadNames");
  var groupCount = document.getElementById("groupCount");
  var groupOut = document.getElementById("groupOut");
  var drawBtn = document.getElementById("drawBtn");
  var resetBtn = document.getElementById("resetBtn");
  var pickerLabel = document.getElementById("pickerLabel");
  var result = document.getElementById("result");
  var statusEl = document.getElementById("status");
  var statL1 = document.getElementById("statL1"), statL2 = document.getElementById("statL2"), statL3 = document.getElementById("statL3");
  var statLeft = document.getElementById("statLeft"), statDrawn = document.getElementById("statDrawn");
  var statTotal = document.getElementById("statTotal"), statMode = document.getElementById("statMode");
  var historyBox = document.getElementById("historyBox");
  var historyList = document.getElementById("historyList");
  var historyCount = document.getElementById("historyCount");
  var historyEmpty = document.getElementById("historyEmpty");
  var groupsGrid = document.getElementById("groupsGrid");

  var EXAMPLE_NAMES = [
    "강민준", "고서연", "김도윤", "김하린", "나예준", "문지우", "박서준", "박수아",
    "배시우", "서지호", "송채원", "신유준", "안하은", "양예린", "오지민", "유준서",
    "윤서아", "이도현", "이서윤", "임하준", "장수빈", "정민서", "조은우", "한지아"
  ];

  var S = {
    mode: "number",
    min: 1,
    max: 30,
    names: [],
    groupK: 4,
    pool: [],
    history: [],
    rolling: false,
    rollToken: 0,
    groups: null
  };

  var MAX_NUM = 999;
  var LS_KEY = "pickle-picker-lab";

  function sfx(name, opt) { if (window.ToolSFX) window.ToolSFX.play(name, opt); }

  /* 이름 목록·범위·모둠 수·뽑기 방식을 기억해 다음 수업에서도 그대로 쓴다(뽑은 기록은 저장하지 않음) */
  function saveState() {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify({
        mode: S.mode, min: S.min, max: S.max, names: nameInput.value, groupK: S.groupK
      }));
    } catch (e) {}
  }
  function loadState() {
    try {
      var o = JSON.parse(window.localStorage.getItem(LS_KEY) || "null");
      if (!o) return;
      if (o.mode === "number" || o.mode === "name" || o.mode === "groups") S.mode = o.mode;
      var mn = parseInt(o.min, 10), mx = parseInt(o.max, 10);
      if (isFinite(mn) && isFinite(mx)) {
        mn = Math.max(1, Math.min(MAX_NUM, mn)); mx = Math.max(1, Math.min(MAX_NUM, mx));
        if (mx < mn) { var t = mn; mn = mx; mx = t; }
        S.min = mn; S.max = mx;
        minNum.value = mn; maxNum.value = mx;
      }
      if (typeof o.names === "string") { nameInput.value = o.names; S.names = parseNames(); }
      if (o.groupK >= 2 && o.groupK <= 6) S.groupK = o.groupK;
    } catch (e) {}
  }

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function randInt(n) {
    if (n <= 0) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      var limit = Math.floor(4294967296 / n) * n;
      for (var t = 0; t < 8; t++) {
        window.crypto.getRandomValues(a);
        if (a[0] < limit) return a[0] % n;
      }
    }
    return Math.floor(Math.random() * n);
  }

  function parseNames() {
    var raw = (nameInput.value || "").trim();
    if (!raw) return [];
    var parts = raw.split(/[\n,，]+/);
    var seen = {}, out = [];
    parts.forEach(function (p) {
      var n = p.trim();
      if (n && !seen[n]) { seen[n] = true; out.push(n); }
    });
    return out;
  }

  function numberItems() {
    var out = [];
    for (var i = S.min; i <= S.max; i++) out.push(i + "번");
    return out;
  }

  function sourceItems() {
    if (S.mode === "name") return S.names.slice();
    if (S.mode === "groups") return S.names.length ? S.names.slice() : numberItems();
    return numberItems();
  }

  function resetDraw(keepMessage) {
    /* 진행 중이던 롤링 타이머는 토큰을 올려 무효화한다. */
    S.rollToken++;
    S.rolling = false;
    drawBtn.disabled = false;
    result.classList.remove("roll");
    S.pool = sourceItems();
    S.history = [];
    S.groups = null;
    groupsGrid.innerHTML = "";
    groupsGrid.hidden = true;
    if (!keepMessage) {
      var msg = S.mode === "groups"
        ? "모둠 편성 버튼을 누르면 인원을 고르게 나눠 모둠을 만듭니다."
        : "뽑기 버튼을 누르면 발표자를 뽑습니다.";
      setStatus(msg, false);
      result.textContent = S.mode === "groups" ? S.groupK + "모둠" : "?";
      result.classList.toggle("small", S.mode === "groups");
    }
    render();
  }

  function setStatus(text, warn) {
    statusEl.textContent = text;
    statusEl.className = "picker-status" + (warn ? " warn" : "");
  }

  function render() {
    var isGroups = S.mode === "groups";
    Array.prototype.forEach.call(modeSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === S.mode ? "true" : "false");
    });
    rangeBox.hidden = S.mode === "name";
    nameBox.hidden = S.mode === "number";
    groupBox.hidden = !isGroups;
    historyBox.hidden = isGroups;
    groupsGrid.hidden = !isGroups || !S.groups;

    pickerLabel.textContent = S.mode === "number" ? "번호 뽑기" : (S.mode === "name" ? "이름 뽑기" : "모둠 편성");
    drawBtn.textContent = isGroups ? "🔀 모둠 편성" : "🎲 뽑기";
    result.classList.toggle("small", isGroups);

    Array.prototype.forEach.call(groupCount.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", parseInt(b.getAttribute("data-k"), 10) === S.groupK ? "true" : "false");
    });
    groupOut.textContent = S.groupK + "모둠";
    rangeOut.textContent = S.min + " ~ " + S.max + "번";
    nameOut.textContent = S.names.length + "명";

    if (isGroups) {
      var src = sourceItems();
      var base = Math.floor(src.length / S.groupK), extra = src.length % S.groupK;
      statL1.textContent = "전체 인원"; statLeft.textContent = src.length + "명";
      statL2.textContent = "모둠 수"; statDrawn.textContent = S.groupK + "모둠";
      statL3.textContent = "한 모둠 인원"; statTotal.textContent = src.length ? (base + (extra ? "~" + (base + 1) : "")) + "명" : "0명";
      statMode.textContent = "모둠";
    } else {
      statL1.textContent = "남은 후보"; statLeft.textContent = S.pool.length + "명";
      statL2.textContent = "뽑은 인원"; statDrawn.textContent = S.history.length + "명";
      statL3.textContent = "전체 후보"; statTotal.textContent = (S.pool.length + S.history.length) + "명";
      statMode.textContent = S.mode === "number" ? "번호" : "이름";
    }

    /* 기록 목록 */
    historyList.innerHTML = "";
    S.history.forEach(function (item, i) {
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = (i + 1) + ".";
      li.appendChild(b);
      li.appendChild(document.createTextNode(item));
      historyList.appendChild(li);
    });
    historyEmpty.hidden = S.history.length > 0;
    historyCount.textContent = S.history.length ? S.history.length + "명 뽑음 · 순서대로" : "아직 없음";

    /* 모둠 카드 */
    if (isGroups && S.groups) {
      groupsGrid.innerHTML = "";
      S.groups.forEach(function (members, gi) {
        var card = document.createElement("div");
        card.className = "group-card";
        var h = document.createElement("h4");
        var t = document.createElement("span");
        t.textContent = (gi + 1) + "모둠";
        var sm = document.createElement("small");
        sm.textContent = members.length + "명";
        h.appendChild(t); h.appendChild(sm);
        card.appendChild(h);
        var wrap = document.createElement("div");
        wrap.className = "group-members";
        members.forEach(function (m) {
          var sp = document.createElement("span");
          sp.textContent = m;
          wrap.appendChild(sp);
        });
        card.appendChild(wrap);
        groupsGrid.appendChild(card);
      });
      groupsGrid.hidden = false;
    }
  }

  function applyRange() {
    var mn = parseInt(minNum.value, 10);
    var mx = parseInt(maxNum.value, 10);
    var note = "";
    if (!isFinite(mn)) mn = S.min;
    if (!isFinite(mx)) mx = S.max;
    if (mn < 1 || mn > MAX_NUM || mx < 1 || mx > MAX_NUM) note = "번호는 1~" + MAX_NUM + "까지 넣을 수 있어요.";
    if (mn < 1) mn = 1;
    if (mx < 1) mx = 1;
    if (mn > MAX_NUM) mn = MAX_NUM;
    if (mx > MAX_NUM) mx = MAX_NUM;
    if (mx < mn) { var t = mn; mn = mx; mx = t; note = (note ? note + " " : "") + "시작 번호가 끝 번호보다 커서 서로 바꿨어요."; }
    S.min = mn; S.max = mx;
    minNum.value = mn; maxNum.value = mx;
    resetDraw();
    if (note) {
      setStatus(note + " 범위를 " + mn + " ~ " + mx + "번으로 맞췄어요.", true);
      sfx("wrong");
    }
    saveState();
  }

  function drawOne() {
    if (S.rolling) return;
    if (!S.pool.length) {
      setStatus("모두 뽑았어요! 초기화를 눌러 후보를 다시 채워 주세요.", true);
      sfx("wrong");
      return;
    }
    var finalItem = S.pool[randInt(S.pool.length)];
    S.rolling = true;
    drawBtn.disabled = true;
    result.classList.add("roll");
    result.classList.remove("pop");
    var token = ++S.rollToken;
    var steps = reduceMotion ? 0 : 11;
    var i = 0;
    function step() {
      /* 연타·초기화·모드 변경으로 토큰이 바뀌었으면 이 롤링은 버린다. */
      if (token !== S.rollToken) return;
      if (i < steps) {
        result.textContent = S.pool[randInt(S.pool.length)];
        sfx("roll", { pitch: 0.85 + i * 0.035 });
        i++;
        setTimeout(step, 55);
        return;
      }
      var idx = S.pool.indexOf(finalItem);
      if (idx < 0) { idx = randInt(S.pool.length); finalItem = S.pool[idx]; }
      S.pool.splice(idx, 1);
      S.history.push(finalItem);
      result.classList.remove("roll");
      result.textContent = finalItem;
      result.classList.add("pop");
      S.rolling = false;
      drawBtn.disabled = false;
      sfx("win");
      setStatus(S.history.length + "번째로 뽑혔어요! 남은 후보 " + S.pool.length + "명.", false);
      render();
    }
    if (steps === 0) { step(); } else { result.textContent = S.pool[randInt(S.pool.length)]; setTimeout(step, 55); }
  }

  function buildGroups() {
    var src = sourceItems();
    if (src.length < 2) {
      setStatus("모둠을 만들려면 후보가 2명 이상이어야 합니다.", true);
      sfx("wrong");
      return;
    }
    if (src.length < S.groupK) {
      setStatus("인원(" + src.length + "명)이 모둠 수(" + S.groupK + ")보다 적습니다. 인원을 늘리거나 모둠 수를 줄여 주세요.", true);
      sfx("wrong");
      return;
    }
    for (var i = src.length - 1; i > 0; i--) {
      var j = randInt(i + 1);
      var t = src[i]; src[i] = src[j]; src[j] = t;
    }
    var groups = [];
    for (var g = 0; g < S.groupK; g++) groups.push([]);
    src.forEach(function (item, idx) { groups[idx % S.groupK].push(item); });
    S.groups = groups;
    result.textContent = S.groupK + "모둠 완성!";
    result.classList.remove("pop");
    void result.offsetWidth;
    result.classList.add("pop");
    sfx("win");
    setStatus(src.length + "명을 " + S.groupK + "모둠으로 고르게 나눴어요. 다시 누르면 새로 섞습니다.", false);
    render();
  }

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    var m = b.getAttribute("data-mode");
    if (m === S.mode) return;
    sfx("click");
    S.mode = m;
    resetDraw();
    saveState();
  });

  minNum.addEventListener("change", applyRange);
  maxNum.addEventListener("change", applyRange);

  nameInput.addEventListener("input", function () {
    S.names = parseNames();
    resetDraw();
    saveState();
  });

  loadNames.addEventListener("click", function () {
    sfx("pop");
    nameInput.value = EXAMPLE_NAMES.join("\n");
    S.names = parseNames();
    if (S.mode !== "groups") S.mode = "name";
    resetDraw();
    saveState();
    setStatus("예시 이름 " + S.names.length + "명을 불러왔어요. 뽑기를 눌러 보세요.", false);
  });

  groupCount.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]");
    if (!b) return;
    sfx("click");
    S.groupK = parseInt(b.getAttribute("data-k"), 10);
    S.groups = null;
    result.textContent = S.groupK + "모둠";
    render();
    saveState();
    setStatus("모둠 편성 버튼을 누르면 " + S.groupK + "모둠으로 나눕니다.", false);
  });

  drawBtn.addEventListener("click", function () {
    if (S.mode === "groups") buildGroups();
    else drawOne();
  });

  resetBtn.addEventListener("click", function () {
    sfx("click");
    resetDraw();
    result.classList.remove("pop");
  });

  loadState();
  S.pool = sourceItems();
  render();
  if (S.mode === "groups") {
    result.textContent = S.groupK + "모둠";
    result.classList.toggle("small", true);
  }
})();
