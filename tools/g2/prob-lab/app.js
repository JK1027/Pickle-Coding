/* 경우의 수 · 확률 실험기 — 중2 8단원 도구 */
(function () {
  "use strict";

  /* ══════ 효과음 — Web Audio API · 외부 파일 없음 · 공용 음소거(pickle-tools-sfx) ══════ */
  var SFX = (function () {
    var KEY = "pickle-tools-sfx", on = true, ac = null;
    try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}
    function ctx() {
      if (!on) return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) { try { ac = new AC(); } catch (e) { return null; } }
      if (ac.state === "suspended" && ac.resume) { try { ac.resume(); } catch (e) {} }
      return ac;
    }
    function tone(f, dur, type, vol, at) {
      var c = ctx(); if (!c) return;
      var t = c.currentTime + (at || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
    }
    return {
      on: function () { return on; },
      toggle: function () { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} return on; },
      click: function () { tone(620, 0.05, "triangle", 0.045); },
      tick: function () { tone(880, 0.04, "square", 0.03); },
      reveal: function () { tone(520, 0.09, "sine", 0.06); tone(780, 0.1, "sine", 0.045, 0.07); },
      correct: function () { tone(660, 0.09, "sine", 0.07); tone(880, 0.12, "sine", 0.07, 0.09); tone(1320, 0.16, "sine", 0.05, 0.19); },
      wrong: function () { tone(220, 0.15, "triangle", 0.08); tone(165, 0.2, "triangle", 0.06, 0.11); }
    };
  })();
  function syncSfxBtn(btn) {
    if (!btn) return;
    var on = SFX.on();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "효과음 켜짐 — 누르면 끄기" : "효과음 꺼짐 — 누르면 켜기");
    btn.textContent = on ? "🔊 효과음" : "🔇 효과음";
  }
  /* 시행(굴림·뽑기) 틱음 → 결과 차임 */
  function playRunSound(n, lastHit) {
    var times = n <= 1 ? 2 : 3;
    for (var i = 0; i < times; i++) setTimeout(function () { SFX.tick(); }, i * 85);
    setTimeout(function () { if (lastHit) SFX.correct(); else SFX.reveal(); }, times * 85 + 15);
  }

  function $(id) { return document.getElementById(id); }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function fracText(n, d) {
    if (!d || n === 0) return "0";
    var g = gcd(n, d);
    var rn = n / g, rd = d / g;
    return rd === 1 ? String(rn) : rn + "/" + rd;
  }
  /* 소수 표현: 정확히 4자리 안에 끝나면 그대로, 아니면 ≈ 0.xxxx */
  function decimalInfo(n, d) {
    if (!d) return { txt: "—", apx: false };
    var v = n / d;
    var scaled = v * 10000;
    var exact = Math.abs(scaled - Math.round(scaled)) < 1e-9;
    var r = Math.round(scaled) / 10000;
    return { txt: exact ? String(r) : r.toFixed(4), apx: !exact };
  }
  function percentInfo(n, d) {
    if (!d) return { txt: "—", apx: false };
    var p = (n / d) * 100;
    var scaled = p * 100;
    var exact = Math.abs(scaled - Math.round(scaled)) < 1e-9;
    var r = Math.round(scaled) / 100;
    return { txt: exact ? String(r) : r.toFixed(2), apx: !exact };
  }
  function isPrime(n) {
    return n === 2 || n === 3 || n === 5 || n === 7 || n === 11;
  }
  function setSegPressed(container, attr, value) {
    var btns = container.querySelectorAll("button[" + attr + "]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute(attr) === String(value) ? "true" : "false");
    }
  }

  /* ═══════════════════════════════════════════════════════════
     상태 · DOM
     ═══════════════════════════════════════════════════════════ */
  var exp = "dice";                       /* dice | coin | bag */
  var diceCat = "sum";                    /* sum | diff | prod | prime | mult */
  var diceRel = "=";                      /* = | <= | >= */
  var diceMult = 3;
  var coinCount = 2;
  var coinRel = "=";                      /* = | >= | <= */
  var bag = { r: 2, b: 1, y: 1, repl: true, event: "red" };
  var masked = false;
  var currentTable = null;
  var MAX_TRIALS = 100000;

  var COLOR_NAME = { r: "빨강", b: "파랑", y: "노랑" };
  var COLOR_SHORT = { r: "빨", b: "파", y: "노" };

  var expSeg = $("expSeg");
  var diceBox = $("diceBox"), coinBox = $("coinBox"), bagBox = $("bagBox");
  var diceCatSeg = $("diceCatSeg"), diceRelSeg = $("diceRelSeg"), diceMultSeg = $("diceMultSeg");
  var diceSumCtrl = $("diceSumCtrl"), diceDiffCtrl = $("diceDiffCtrl"), diceProdCtrl = $("diceProdCtrl");
  var dicePrimeCtrl = $("dicePrimeCtrl"), diceMultCtrl = $("diceMultCtrl");
  var diceSumRange = $("diceSumRange"), diceSumOut = $("diceSumOut");
  var diceDiffRange = $("diceDiffRange"), diceDiffOut = $("diceDiffOut");
  var diceProdRange = $("diceProdRange"), diceProdOut = $("diceProdOut");
  var coinCountSeg = $("coinCountSeg"), coinRelSeg = $("coinRelSeg");
  var coinKRange = $("coinKRange"), coinKOut = $("coinKOut");
  var bagTotalOut = $("bagTotalOut"), bagROut = $("bagROut"), bagBOut = $("bagBOut"), bagYOut = $("bagYOut");
  var bagModeSeg = $("bagModeSeg"), bagEventSel = $("bagEventSel");
  var maskBtn = $("maskBtn");
  var sfxBtn = $("sfxBtn"), coinClamp = $("coinClamp");
  var expPill = $("expPill"), gridCaption = $("gridCaption"), outcomeGrid = $("outcomeGrid"), stageNote = $("stageNote");
  var stHit = $("stHit"), stTotal = $("stTotal"), stFrac = $("stFrac"), stDec = $("stDec"), stPct = $("stPct"), stComp = $("stComp");
  var formula = $("formula"), outcomeList = $("outcomeList");

  var simEvent = $("simEvent"), runGrid = $("runGrid"), simResetBtn = $("simReset"), recentOut = $("recentOut");
  var simPill = $("simPill"), theoryPill = $("theoryPill"), simCanvas = $("simCanvas");
  var simN = $("simN"), simHit = $("simHit"), simRel = $("simRel"), simTheory = $("simTheory"), simDiff = $("simDiff");
  var simNote = $("simNote");

  /* ═══════════════════════════════════════════════════════════
     사건 판별 · 이름
     ═══════════════════════════════════════════════════════════ */
  function diceEval(a, b) {
    var s = a + b;
    if (diceCat === "sum") {
      var t = parseInt(diceSumRange.value, 10);
      if (diceRel === "=") return s === t;
      if (diceRel === "<=") return s <= t;
      return s >= t;
    }
    if (diceCat === "diff") return Math.abs(a - b) === parseInt(diceDiffRange.value, 10);
    if (diceCat === "prod") return a * b === parseInt(diceProdRange.value, 10);
    if (diceCat === "prime") return isPrime(s);
    return s % diceMult === 0;
  }
  function diceEventTitle() {
    if (diceCat === "sum") {
      var t = parseInt(diceSumRange.value, 10);
      return "두 눈의 합이 " + t + (diceRel === "<=" ? " 이하" : diceRel === ">=" ? " 이상" : "");
    }
    if (diceCat === "diff") return "두 눈의 차가 " + parseInt(diceDiffRange.value, 10);
    if (diceCat === "prod") return "두 눈의 곱이 " + parseInt(diceProdRange.value, 10);
    if (diceCat === "prime") return "두 눈의 합이 소수";
    return "두 눈의 합이 " + diceMult + "의 배수";
  }
  function diceShort() {
    if (diceCat === "sum") {
      var t = parseInt(diceSumRange.value, 10);
      return "합 " + (diceRel === "=" ? "= " : diceRel === "<=" ? "≤ " : "≥ ") + t;
    }
    if (diceCat === "diff") return "차 = " + parseInt(diceDiffRange.value, 10);
    if (diceCat === "prod") return "곱 = " + parseInt(diceProdRange.value, 10);
    if (diceCat === "prime") return "합이 소수";
    return "합이 " + diceMult + "의 배수";
  }
  function diceCellWord() {
    if (diceCat === "diff") return "차";
    if (diceCat === "prod") return "곱";
    return "합";
  }
  function diceCellValue(a, b) {
    if (diceCat === "diff") return Math.abs(a - b);
    if (diceCat === "prod") return a * b;
    return a + b;
  }

  function coinCompare(heads) {
    var k = parseInt(coinKRange.value, 10);
    if (coinRel === "=") return heads === k;
    if (coinRel === ">=") return heads >= k;
    return heads <= k;
  }
  function coinEventTitle() {
    var k = parseInt(coinKRange.value, 10);
    if (coinRel === "=") return "앞면이 " + k + "개";
    if (coinRel === ">=") return "앞면이 " + k + "개 이상";
    return "앞면이 " + k + "개 이하";
  }
  function coinShort() {
    var k = parseInt(coinKRange.value, 10);
    return "앞면 " + (coinRel === "=" ? "= " : coinRel === ">=" ? "≥ " : "≤ ") + k + "개";
  }

  function bagBalls() {
    var out = [];
    ["r", "b", "y"].forEach(function (c) {
      for (var i = 1; i <= bag[c]; i++) out.push({ color: c, n: i });
    });
    return out;
  }
  function bagEval(c1, c2) {
    if (bag.event === "same") return c1 === c2;
    if (bag.event === "diff") return c1 !== c2;
    if (bag.event === "red") return c1 === "r" || c2 === "r";
    if (bag.event === "blue") return c1 === "b" || c2 === "b";
    if (bag.event === "yellow") return c1 === "y" || c2 === "y";
    return c1 !== "r" && c2 !== "r";
  }
  function bagEventTitle() {
    var map = {
      same: "두 공의 색이 같다",
      diff: "두 공의 색이 다르다",
      red: "빨간 공이 나온다",
      blue: "파란 공이 나온다",
      yellow: "노란 공이 나온다",
      notRed: "빨간 공이 나오지 않는다"
    };
    return map[bag.event];
  }

  /* ═══════════════════════════════════════════════════════════
     경우의 수 표 만들기
     ═══════════════════════════════════════════════════════════ */
  function buildDiceTable() {
    var rowHeads = [], colHeads = [], cells = [];
    var i, j;
    for (i = 1; i <= 6; i++) rowHeads.push(String(i));
    for (j = 1; j <= 6; j++) colHeads.push(String(j));
    var hitCount = 0, list = [];
    var word = diceCellWord();
    var evTitle = diceEventTitle();
    for (i = 1; i <= 6; i++) {
      var row = [];
      for (j = 1; j <= 6; j++) {
        var h = diceEval(i, j);
        if (h) {
          hitCount++;
          list.push("(" + i + ", " + j + ")");
        }
        var val = diceCellValue(i, j);
        row.push({
          html: String(val),
          aria: "(" + i + ", " + j + ") " + word + " " + val + (h ? " — 사건에 해당" : " — 해당 없음"),
          hit: h,
          void: false
        });
      }
      cells.push(row);
    }
    return {
      type: "dice",
      rowHeads: rowHeads,
      colHeads: colHeads,
      cells: cells,
      total: 36,
      hit: hitCount,
      list: list,
      caption: "행: 첫째 주사위 · 열: 둘째 주사위 · 칸: 두 눈의 " + word,
      eventTitle: evTitle,
      pill: "🎲 두 주사위 · " + diceShort(),
      simTitle: "🎲 두 주사위 · " + diceShort(),
      gridAria: "두 주사위 6×6 경우의 수 표",
      note: "파란 칸이 선택한 사건에 해당하는 경우입니다. 주사위 두 개를 던지면 6×6=36칸 하나하나가 모두 똑같은 가능성으로 일어납니다."
    };
  }

  function buildCoinTable() {
    var rows, cols;
    var n = coinCount;
    if (n === 2) {
      rows = ["앞", "뒤"];
      cols = ["앞", "뒤"];
    } else {
      rows = ["앞", "뒤"];
      cols = ["앞앞", "앞뒤", "뒤앞", "뒤뒤"];
    }
    var cells = [], hitCount = 0, list = [];
    var rowHeads = rows.slice(), colHeads = cols.slice();
    var evTitle = coinEventTitle();
    for (var ri = 0; ri < rows.length; ri++) {
      var row = [];
      for (var ci = 0; ci < cols.length; ci++) {
        var seqStr = rows[ri] + cols[ci];
        var html = "";
        var heads = 0;
        for (var k = 0; k < seqStr.length; k++) {
          var isFront = seqStr.charAt(k) === "앞";
          if (isFront) heads++;
          html += '<span class="cf ' + (isFront ? "front" : "back") + '">' + seqStr.charAt(k) + "</span>";
        }
        var h = coinCompare(heads);
        if (h) { hitCount++; list.push(seqStr); }
        row.push({
          html: html,
          aria: seqStr + " — 앞면 " + heads + "개 — " + (h ? "사건에 해당" : "해당 없음"),
          hit: h,
          void: false
        });
      }
      cells.push(row);
    }
    var total = rows.length * cols.length;
    return {
      type: "coin",
      rowHeads: rowHeads,
      colHeads: colHeads,
      cells: cells,
      total: total,
      hit: hitCount,
      list: list,
      caption: n === 2
        ? "행: 첫 번째 동전 · 열: 두 번째 동전"
        : "행: 첫 번째 동전 · 열: (두 번째, 세 번째) 동전",
      eventTitle: evTitle,
      pill: "🪙 동전 " + n + "개 · " + coinShort(),
      simTitle: "🪙 동전 " + n + "개 · " + coinShort(),
      gridAria: "동전 " + n + "개 경우의 수 표",
      note: "파란 칸이 선택한 사건에 해당하는 경우입니다. 동전은 앞·뒷면 2가지씩이고, 동전 " + n + "개면 " +
        (n === 2 ? "2×2=4" : "2×2×2=8") + "칸 모두 같은 가능성으로 일어납니다."
    };
  }

  function buildBagTable() {
    var balls = bagBalls();
    var N = balls.length;
    var withRepl = bag.repl;
    var ballHead = function (b) { return '<i class="dot ' + b.color + '"></i>' + b.n; };
    var rowHeads = balls.map(ballHead);
    var colHeads = balls.map(ballHead);
    var cells = [], hitCount = 0, list = [];
    var evTitle = bagEventTitle();
    for (var i = 0; i < N; i++) {
      var row = [];
      for (var j = 0; j < N; j++) {
        var b1 = balls[i], b2 = balls[j];
        var isVoid = !withRepl && i === j;
        var pairHtml = '<span class="ball-pair"><i class="dot ' + b1.color + '"></i><i class="dot ' + b2.color + '"></i></span>';
        if (isVoid) {
          row.push({
            html: "×",
            aria: COLOR_NAME[b1.color] + " " + b1.n + " → " + COLOR_NAME[b2.color] + " " + b2.n + " — 비복원이라 같은 공을 두 번 뽑을 수 없음",
            hit: false,
            void: true
          });
          continue;
        }
        var h = bagEval(b1.color, b2.color);
        if (h) {
          hitCount++;
          list.push(COLOR_SHORT[b1.color] + b1.n + "→" + COLOR_SHORT[b2.color] + b2.n);
        }
        row.push({
          html: pairHtml,
          aria: COLOR_NAME[b1.color] + " " + b1.n + " → " + COLOR_NAME[b2.color] + " " + b2.n + " — " + (h ? "사건에 해당" : "해당 없음"),
          hit: h,
          void: false
        });
      }
      cells.push(row);
    }
    var total = withRepl ? N * N : N * (N - 1);
    var colorSummary = "빨" + bag.r + "·파" + bag.b + "·노" + bag.y;
    var note;
    if (withRepl) {
      note = "파란 칸이 선택한 사건에 해당하는 경우입니다. 꺼낸 공을 다시 넣으므로(복원) 두 번째에도 " + N +
        "가지씩, 모두 " + N + "×" + N + "=" + total + "칸이 같은 가능성으로 일어납니다.";
    } else {
      note = "파란 칸이 선택한 사건에 해당하는 경우입니다. 다시 넣지 않으므로(비복원) 같은 공을 두 번 뽑는 대각선 × 칸 " +
        N + "개를 뺀 " + N + "×" + (N - 1) + "=" + total + "칸이 모두 같은 가능성으로 일어납니다.";
    }
    return {
      type: "bag",
      rowHeads: rowHeads,
      colHeads: colHeads,
      cells: cells,
      total: total,
      hit: hitCount,
      list: list,
      caption: "행: 첫 번째로 뽑는 공 · 열: 두 번째로 뽑는 공 (색 점 = 뽑힌 공의 색)",
      eventTitle: evTitle,
      pill: "🔴 주머니(" + colorSummary + ") · " + (withRepl ? "복원" : "비복원") + " · " + evTitle,
      simTitle: "🔴 주머니(" + colorSummary + ") · " + (withRepl ? "복원" : "비복원") + " · " + evTitle,
      gridAria: "주머니 공 " + N + "개로 두 번 뽑기 경우의 수 표",
      note: note
    };
  }

  function buildTable() {
    if (exp === "dice") return buildDiceTable();
    if (exp === "coin") return buildCoinTable();
    return buildBagTable();
  }

  /* ═══════════════════════════════════════════════════════════
     실험실 1 렌더링
     ═══════════════════════════════════════════════════════════ */
  function renderGrid(tbl) {
    var colCount = tbl.colHeads.length;
    outcomeGrid.style.gridTemplateColumns = "repeat(" + (colCount + 1) + ", minmax(0, 1fr))";
    var frag = document.createDocumentFragment();
    var corner = document.createElement("div");
    corner.className = "og-corner";
    corner.setAttribute("aria-hidden", "true");
    frag.appendChild(corner);
    tbl.colHeads.forEach(function (h) {
      var d = document.createElement("div");
      d.className = "og-head";
      d.innerHTML = h;
      frag.appendChild(d);
    });
    tbl.cells.forEach(function (row, ri) {
      var rh = document.createElement("div");
      rh.className = "og-head";
      rh.innerHTML = tbl.rowHeads[ri];
      frag.appendChild(rh);
      row.forEach(function (cell) {
        var d = document.createElement("div");
        d.className = "og-cell" + (cell.void ? " void" : cell.hit ? " hit" : "");
        d.innerHTML = cell.html;
        var al = cell.aria;
        if (masked) al = al.replace(/ — 사건에 해당$/, "").replace(/ — 해당 없음$/, "");
        d.setAttribute("aria-label", al);
        frag.appendChild(d);
      });
    });
    outcomeGrid.innerHTML = "";
    outcomeGrid.appendChild(frag);
    outcomeGrid.setAttribute("aria-label", tbl.gridAria + " — 사건: " + tbl.eventTitle);
  }

  function updateStageNote(tbl) {
    tbl = tbl || currentTable;
    if (!tbl) return;
    if (masked) {
      stageNote.textContent = "🙈 가리기가 켜져 사건 칸 강조와 경우의 수·확률 답이 가려졌습니다. 표의 칸을 보고 학생이 직접 세어 보게 하세요.";
    } else {
      stageNote.textContent = tbl.note;
    }
  }

  function renderLab1(tbl) {
    expPill.textContent = tbl.pill;
    simEvent.textContent = tbl.simTitle;
    gridCaption.textContent = tbl.caption;
    renderGrid(tbl);

    var hit = tbl.hit, total = tbl.total;
    stHit.textContent = hit + "가지";
    stTotal.textContent = total + "가지";
    stFrac.textContent = fracText(hit, total);
    var di = decimalInfo(hit, total), pi = percentInfo(hit, total);
    stDec.textContent = (di.apx ? "≈ " : "") + di.txt;
    stPct.textContent = (pi.apx ? "≈ " : "") + pi.txt + "%";
    stComp.textContent = fracText(total - hit, total);

    var frac = fracText(hit, total);
    var calc = hit + " ÷ " + total + " = " + frac;
    if (frac !== di.txt) calc += (di.apx ? " ≈ " : " = ") + di.txt;
    calc += " (" + (pi.apx ? "≈ " : "") + pi.txt + "%)";
    formula.innerHTML = "P(" + escHtml(tbl.eventTitle) + ") = <span class=\"answer\">" + escHtml(calc) + "</span>";

    if (hit === 0) {
      outcomeList.textContent = "사건에 해당하는 경우가 없습니다 — 확률 0인 불가능한 사건입니다.";
    } else if (hit === total) {
      outcomeList.textContent = "모든 경우가 사건에 해당합니다(모두 " + total + "가지) — 확률 1인 반드시 일어나는 사건입니다.";
    } else {
      outcomeList.textContent = "사건에 해당하는 경우 (" + hit + "가지): " + tbl.list.join(", ");
    }

    updateStageNote(tbl);
  }

  /* ═══════════════════════════════════════════════════════════
     실험실 2 — 시행과 상대도수
     ═══════════════════════════════════════════════════════════ */
  var sim = { n: 0, hits: 0, points: [], recent: [] };

  function makeTrial() {
    if (exp === "dice") {
      return function () {
        var a = 1 + Math.floor(Math.random() * 6);
        var b = 1 + Math.floor(Math.random() * 6);
        return { hit: diceEval(a, b), label: "(" + a + "," + b + ")" };
      };
    }
    if (exp === "coin") {
      var n = coinCount, rel = coinRel, k = parseInt(coinKRange.value, 10);
      return function () {
        var seq = "", heads = 0;
        for (var i = 0; i < n; i++) {
          var f = Math.random() < 0.5;
          if (f) heads++;
          seq += f ? "앞" : "뒤";
        }
        var h = rel === "=" ? heads === k : rel === ">=" ? heads >= k : heads <= k;
        return { hit: h, label: seq };
      };
    }
    var balls = bagBalls(), N = balls.length, repl = bag.repl, ev = bag.event;
    return function () {
      var i1 = Math.floor(Math.random() * N), i2;
      if (repl) {
        i2 = Math.floor(Math.random() * N);
      } else {
        var t = Math.floor(Math.random() * (N - 1));
        i2 = t >= i1 ? t + 1 : t;
      }
      var c1 = balls[i1].color, c2 = balls[i2].color;
      var h;
      if (ev === "same") h = c1 === c2;
      else if (ev === "diff") h = c1 !== c2;
      else if (ev === "red") h = c1 === "r" || c2 === "r";
      else if (ev === "blue") h = c1 === "b" || c2 === "b";
      else if (ev === "yellow") h = c1 === "y" || c2 === "y";
      else h = c1 !== "r" && c2 !== "r";
      return { hit: h, label: COLOR_SHORT[c1] + "→" + COLOR_SHORT[c2] };
    };
  }

  function shouldRecord(n) {
    if (n <= 30) return true;
    if (n <= 100) return n % 5 === 0;
    if (n <= 1000) return n % 25 === 0;
    if (n <= 10000) return n % 200 === 0;
    return n % 2000 === 0;
  }
  function recordPoint(n) {
    if (n <= 0) return;
    var p = sim.hits / n;
    var pts = sim.points;
    if (pts.length && pts[pts.length - 1].n === n) pts[pts.length - 1].p = p;
    else pts.push({ n: n, p: p });
  }

  function runBatch(batch) {
    if (sim.n >= MAX_TRIALS) return;
    batch = Math.min(batch, MAX_TRIALS - sim.n);
    var trial = makeTrial();
    for (var i = 0; i < batch; i++) {
      var out = trial();
      sim.n++;
      if (out.hit) sim.hits++;
      sim.recent.push({ hit: out.hit, label: out.label });
      if (sim.recent.length > 10) sim.recent.shift();
      if (shouldRecord(sim.n)) recordPoint(sim.n);
    }
    recordPoint(sim.n);
    updateSim();
  }

  function resetSim() {
    sim = { n: 0, hits: 0, points: [], recent: [] };
    updateSim();
  }

  function renderRecent() {
    recentOut.innerHTML = "";
    if (!sim.recent.length) {
      var sp = document.createElement("span");
      sp.className = "empty";
      sp.textContent = "아직 시행 결과가 없습니다.";
      recentOut.appendChild(sp);
      return;
    }
    sim.recent.forEach(function (r) {
      var chip = document.createElement("span");
      chip.className = "chip" + (r.hit ? " hit" : "");
      chip.setAttribute("aria-label", r.label + " — " + (r.hit ? "사건 일어남" : "사건 일어나지 않음"));
      var tx = document.createElement("span");
      tx.textContent = r.label;
      var mk = document.createElement("span");
      mk.className = "mk";
      mk.textContent = r.hit ? "✓" : "✗";
      chip.appendChild(tx);
      chip.appendChild(mk);
      recentOut.appendChild(chip);
    });
  }

  function updateSim() {
    var tbl = currentTable;
    if (!tbl) return;
    var hit = tbl.hit, total = tbl.total;
    var frac = fracText(hit, total);
    var pi = percentInfo(hit, total);
    var theoryPct = (pi.apx ? "≈ " : "") + pi.txt + "%";
    simPill.textContent = "시행 " + sim.n.toLocaleString("ko-KR") + "회";
    theoryPill.textContent = masked ? "수학적 확률 가려짐" : "수학적 확률 " + frac + " (" + theoryPct + ")";
    simN.textContent = sim.n.toLocaleString("ko-KR") + "회";
    simHit.textContent = sim.hits.toLocaleString("ko-KR") + "회";
    simTheory.textContent = masked ? "?" : frac;
    var atMax = sim.n >= MAX_TRIALS;
    var btns = runGrid.querySelectorAll(".run-btn");
    for (var i = 0; i < btns.length; i++) btns[i].disabled = atMax;

    if (sim.n === 0) {
      simRel.textContent = "—";
      simDiff.textContent = "—";
      simNote.textContent = "아직 시행하지 않았습니다. ＋1회·＋10회·＋100회·＋1,000회 버튼으로 실제 무작위 시행을 시작하세요.";
    } else {
      var rel = sim.hits / sim.n;
      var diff = Math.abs(rel - hit / total);
      simRel.textContent = rel.toFixed(4);
      simDiff.textContent = masked ? "?" : diff.toFixed(4);
      simNote.textContent = masked
        ? "시행 " + sim.n.toLocaleString("ko-KR") + "회 중 사건이 " + sim.hits.toLocaleString("ko-KR") +
          "회 일어났습니다. 상대도수 " + rel.toFixed(4) + " (" + (rel * 100).toFixed(2) + "%). (수학적 확률 가려짐)"
        : "시행 " + sim.n.toLocaleString("ko-KR") + "회 중 사건이 " + sim.hits.toLocaleString("ko-KR") +
          "회 일어났습니다. 상대도수 " + rel.toFixed(4) + " (" + (rel * 100).toFixed(2) + "%), 수학적 확률 " + frac +
          " (" + theoryPct + "), 차이 " + diff.toFixed(4) + "." +
          (atMax
            ? " 최대 시행 횟수 100,000회에 도달했습니다. 초기화하면 다시 시행할 수 있습니다."
            : " 시행 횟수를 늘릴수록 상대도수는 수학적 확률에 가까워집니다(대수의 법칙).");
    }
    renderRecent();
    var simAria = masked
      ? "시행 " + sim.n.toLocaleString("ko-KR") + "회 상대도수 꺾은선 그래프. 수학적 확률은 가려져 있습니다."
      : "시행 " + sim.n.toLocaleString("ko-KR") + "회 상대도수 꺾은선 그래프. 수학적 확률 " + frac + " (" + theoryPct + ")" +
        (sim.n ? ", 현재 상대도수 " + (sim.hits / sim.n).toFixed(4) : "");
    if (window.ToolMask) ToolMask.aria(simCanvas, simAria); else simCanvas.setAttribute("aria-label", simAria);
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
    drawSim();
  }

  /* ═══════════════════════════════════════════════════════════
     상대도수 꺾은선 그래프 (canvas)
     ═══════════════════════════════════════════════════════════ */
  var sctx = simCanvas.getContext("2d");
  var SW = 0, SH = 0, SDPR = 1;

  function resizeSim() {
    var box = simCanvas.parentElement;
    var cssW = box.clientWidth;
    if (!cssW) return;
    var cssH = Math.round(Math.max(220, Math.min(cssW * 0.46, 330)));
    if (cssW === SW && cssH === SH) return;
    SW = cssW; SH = cssH;
    SDPR = Math.min(window.devicePixelRatio || 1, 2);
    simCanvas.width = Math.round(SW * SDPR);
    simCanvas.height = Math.round(SH * SDPR);
    simCanvas.style.height = SH + "px";
    drawSim();
  }

  function drawSim() {
    if (!SW || !SH) return;
    var c = sctx;
    c.setTransform(SDPR, 0, 0, SDPR, 0, 0);
    c.clearRect(0, 0, SW, SH);
    c.fillStyle = "#fbfdff";
    c.fillRect(0, 0, SW, SH);

    var tbl = currentTable;
    var pT = (tbl && tbl.total) ? tbl.hit / tbl.total : 0;
    var frac = tbl ? fracText(tbl.hit, tbl.total) : "0";
    var pctObj = tbl ? percentInfo(tbl.hit, tbl.total) : { txt: "0", apx: false };
    var pctText = (pctObj.apx ? "≈ " : "") + pctObj.txt + "%";

    var padL = SW < 430 ? 36 : 46, padR = 16, padT = 20, padB = 40;
    var pw = Math.max(40, SW - padL - padR), ph = Math.max(40, SH - padT - padB);
    var axisY = padT + ph;
    var maxN = Math.max(10, Math.pow(10, Math.ceil(Math.log10(Math.max(1, sim.n)))));
    function X(n) { return padL + (Math.log10(Math.max(1, n)) / Math.log10(maxN)) * pw; }
    function Y(v) { return padT + (1 - v) * ph; }

    /* 가로 격자 + 세로축 눈금 */
    c.font = '700 10.5px "Noto Sans KR",system-ui,sans-serif';
    c.textBaseline = "middle";
    var yTicks = [0, 0.25, 0.5, 0.75, 1];
    yTicks.forEach(function (v) {
      var y = Y(v);
      c.strokeStyle = v === 0 ? "#c3d3e0" : "#e4eef6";
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(padL, y); c.lineTo(padL + pw, y); c.stroke();
      c.fillStyle = "#6b7c90";
      c.textAlign = "right";
      var lab = v === 0 ? "0" : v === 1 ? "1" : v.toFixed(2);
      c.fillText(lab, padL - 6, y);
    });

    /* 세로 격자 (10의 거듭제곱) + 가로축 눈금 */
    var decades = Math.round(Math.log10(maxN));
    var compact = SW < 430;
    for (var k = 0; k <= decades; k++) {
      var val = Math.pow(10, k);
      var x = X(val);
      c.strokeStyle = "#e9f2f8";
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, padT); c.lineTo(x, axisY); c.stroke();
      var lab;
      if (compact && val >= 1000) lab = val === 1000 ? "1천" : val === 10000 ? "1만" : "10만";
      else lab = val.toLocaleString("en-US");
      var lx = Math.min(padL + pw - 10, Math.max(padL + 10, x));
      c.fillStyle = "#6b7c90";
      c.textAlign = "center";
      c.textBaseline = "top";
      c.fillText(lab, lx, axisY + 6);
    }

    /* 축 */
    c.strokeStyle = "#9fb0bf";
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(padL, padT); c.lineTo(padL, axisY); c.stroke();
    c.beginPath(); c.moveTo(padL, axisY); c.lineTo(padL + pw, axisY); c.stroke();

    /* 축 제목 */
    c.font = '800 10.5px "Noto Sans KR",system-ui,sans-serif';
    c.fillStyle = "#5b7182";
    c.textAlign = "left";
    c.textBaseline = "top";
    c.fillText("상대도수", 6, 4);
    c.textAlign = "center";
    c.textBaseline = "bottom";
    c.fillText("시행 횟수(회, 로그 눈금)", padL + pw / 2, SH - 4);

    /* 수학적 확률 점선·라벨 (가리기 모드에서는 숨김) */
    var yT = Y(pT);
    var theoryBox = { x1: 0, x2: 0, y1: -999, y2: -999 };
    if (!masked) {
      c.save();
      c.setLineDash([7, 5]);
      c.strokeStyle = "#e07b0c";
      c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(padL, yT); c.lineTo(padL + pw, yT); c.stroke();
      c.restore();

      var tLabel = "수학적 확률 " + frac + " (" + pctText + ")";
      c.font = '800 11px "Noto Sans KR",system-ui,sans-serif';
      var tW = c.measureText(tLabel).width;
      var tBelow = (yT - padT) < 18;
      var tY = tBelow ? yT + 13 : yT - 11;
      var tX = padL + pw - 2;
      c.textAlign = "right";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      c.lineWidth = 4;
      c.strokeStyle = "rgba(255,255,255,.95)";
      c.strokeText(tLabel, tX, tY);
      c.fillStyle = "#a4610a";
      c.fillText(tLabel, tX, tY);
      theoryBox = { x1: tX - tW, x2: tX, y1: tY - 8, y2: tY + 8 };
    }

    /* 시행 전 안내 */
    if (sim.n === 0 || !sim.points.length) {
      var msg = "▶ 시행 버튼을 눌러 실험을 시작하세요";
      c.font = '800 12px "Noto Sans KR",system-ui,sans-serif';
      var mW = c.measureText(msg).width;
      var mx = padL + pw / 2, my = padT + ph * 0.5;
      var bx1 = Math.max(padL + 4, mx - mW / 2 - 12), bx2 = Math.min(padL + pw - 4, mx + mW / 2 + 12);
      var by1 = my - 14, by2 = my + 14;
      c.fillStyle = "rgba(255,255,255,.9)";
      c.strokeStyle = "#d7e6f1";
      c.lineWidth = 1;
      var rr = 10;
      c.beginPath();
      c.moveTo(bx1 + rr, by1); c.lineTo(bx2 - rr, by1); c.quadraticCurveTo(bx2, by1, bx2, by1 + rr);
      c.lineTo(bx2, by2 - rr); c.quadraticCurveTo(bx2, by2, bx2 - rr, by2);
      c.lineTo(bx1 + rr, by2); c.quadraticCurveTo(bx1, by2, bx1, by2 - rr);
      c.lineTo(bx1, by1 + rr); c.quadraticCurveTo(bx1, by1, bx1 + rr, by1);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#7f95a8";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(msg, mx, my);
      return;
    }

    /* 상대도수 꺾은선 */
    c.save();
    c.beginPath();
    c.rect(padL, padT, pw, ph);
    c.clip();
    c.strokeStyle = "#2f7fe0";
    c.lineWidth = 2.4;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    sim.points.forEach(function (pt, idx) {
      var x = X(pt.n), y = Y(pt.p);
      if (idx === 0) c.moveTo(x, y); else c.lineTo(x, y);
    });
    c.stroke();
    sim.points.forEach(function (pt) {
      if (pt.n <= 30) {
        c.beginPath();
        c.arc(X(pt.n), Y(pt.p), 1.7, 0, Math.PI * 2);
        c.fillStyle = "#2f7fe0";
        c.fill();
      }
    });
    c.restore();

    /* 마지막 점 + 값 라벨 */
    var last = sim.points[sim.points.length - 1];
    var ex = X(last.n), ey = Y(last.p);
    c.beginPath();
    c.arc(ex, ey, 5, 0, Math.PI * 2);
    c.fillStyle = "#2f7fe0";
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 2.2;
    c.stroke();

    var eText = last.p.toFixed(4);
    c.font = '800 11.5px "Noto Sans KR",system-ui,sans-serif';
    var eW = c.measureText(eText).width;
    var rightFirst = ex > padL + pw * 0.55;
    var vOrder = ey > padT + ph * 0.55 ? [16, -16] : [-16, 16];
    var tries = [];
    vOrder.forEach(function (dy) {
      [rightFirst, !rightFirst].forEach(function (right) {
        var anchor = right ? ex - 6 : ex + 6;
        var x1 = right ? anchor - eW : anchor;
        var x2 = right ? anchor : anchor + eW;
        if (x1 < padL + 2 || x2 > padL + pw - 2) return;
        tries.push({ x: anchor, y: ey + dy, align: right ? "right" : "left", x1: x1, x2: x2 });
      });
    });
    var pick = null;
    for (var ti = 0; ti < tries.length; ti++) {
      var tb = tries[ti];
      if (tb.y < padT + 8 || tb.y > axisY - 6) continue;
      var lb = { x1: tb.x1 - 2, x2: tb.x2 + 2, y1: tb.y - 9, y2: tb.y + 9 };
      var overlapsTheory = !(lb.x2 < theoryBox.x1 || lb.x1 > theoryBox.x2 || lb.y2 < theoryBox.y1 || lb.y1 > theoryBox.y2);
      if (!overlapsTheory) { pick = tb; break; }
    }
    if (!pick && tries.length) pick = tries[0];
    if (!pick) {
      var fly = Math.max(padT + 10, Math.min(axisY - 8, ey - 16));
      var falign = ex > padL + pw - eW - 8 ? "right" : "left";
      pick = { x: falign === "right" ? ex - 6 : ex + 6, y: fly, align: falign };
    }
    c.textAlign = pick.align;
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = "rgba(255,255,255,.95)";
    c.strokeText(eText, pick.x, pick.y);
    c.fillStyle = "#1c63bd";
    c.fillText(eText, pick.x, pick.y);
  }

  /* ═══════════════════════════════════════════════════════════
     컨트롤 동기화 · 갱신
     ═══════════════════════════════════════════════════════════ */
  function syncExpControls() {
    setSegPressed(expSeg, "data-exp", exp);
    diceBox.hidden = exp !== "dice";
    coinBox.hidden = exp !== "coin";
    bagBox.hidden = exp !== "bag";
  }
  function syncDiceControls() {
    setSegPressed(diceCatSeg, "data-cat", diceCat);
    setSegPressed(diceRelSeg, "data-rel", diceRel);
    setSegPressed(diceMultSeg, "data-mult", diceMult);
    diceSumCtrl.hidden = diceCat !== "sum";
    diceDiffCtrl.hidden = diceCat !== "diff";
    diceProdCtrl.hidden = diceCat !== "prod";
    dicePrimeCtrl.hidden = diceCat !== "prime";
    diceMultCtrl.hidden = diceCat !== "mult";
    diceSumOut.textContent = diceSumRange.value;
    diceDiffOut.textContent = diceDiffRange.value;
    diceProdOut.textContent = diceProdRange.value;
  }
  function syncCoinControls() {
    setSegPressed(coinCountSeg, "data-count", coinCount);
    setSegPressed(coinRelSeg, "data-rel", coinRel);
    coinKRange.max = String(coinCount);
    if (parseInt(coinKRange.value, 10) > coinCount) coinKRange.value = String(coinCount);
    coinKOut.textContent = coinKRange.value + "개";
  }
  function syncBagControls() {
    var total = bag.r + bag.b + bag.y;
    bagTotalOut.textContent = String(total);
    bagROut.textContent = String(bag.r);
    bagBOut.textContent = String(bag.b);
    bagYOut.textContent = String(bag.y);
    var steps = bagBox.querySelectorAll(".step-btn");
    for (var i = 0; i < steps.length; i++) {
      var c = steps[i].getAttribute("data-color");
      var d = parseInt(steps[i].getAttribute("data-d"), 10);
      steps[i].disabled = d > 0 ? (bag[c] >= 4 || total >= 6) : (bag[c] <= 0 || total <= 2);
    }
    setSegPressed(bagModeSeg, "data-repl", bag.repl ? "1" : "0");
    bagEventSel.value = bag.event;
  }

  function refresh() {
    syncExpControls();
    syncDiceControls();
    syncCoinControls();
    syncBagControls();
    currentTable = buildTable();
    renderLab1(currentTable);
    resetSim();
  }

  /* ═══════════════════════════════════════════════════════════
     이벤트 연결
     ═══════════════════════════════════════════════════════════ */
  expSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-exp]") : null;
    if (!b) return;
    exp = b.getAttribute("data-exp");
    SFX.click();
    refresh();
  });

  diceCatSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-cat]") : null;
    if (!b) return;
    diceCat = b.getAttribute("data-cat");
    SFX.click();
    refresh();
  });
  diceRelSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-rel]") : null;
    if (!b) return;
    diceRel = b.getAttribute("data-rel");
    SFX.click();
    refresh();
  });
  diceMultSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-mult]") : null;
    if (!b) return;
    diceMult = parseInt(b.getAttribute("data-mult"), 10);
    SFX.click();
    refresh();
  });
  diceSumRange.addEventListener("input", refresh);
  diceDiffRange.addEventListener("input", refresh);
  diceProdRange.addEventListener("input", refresh);

  coinCountSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-count]") : null;
    if (!b) return;
    var prevK = parseInt(coinKRange.value, 10);
    coinCount = parseInt(b.getAttribute("data-count"), 10);
    var cc = coinClamp || $("coinClamp");
    if (cc) cc.textContent = prevK > coinCount ? "동전이 " + coinCount + "개로 줄어 앞면 개수를 " + coinCount + "개로 맞췄어요." : "";
    SFX.click();
    refresh();
  });
  coinRelSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-rel]") : null;
    if (!b) return;
    coinRel = b.getAttribute("data-rel");
    SFX.click();
    refresh();
  });
  coinKRange.addEventListener("input", function () {
    coinKOut.textContent = coinKRange.value + "개";
    var cc = coinClamp || $("coinClamp");
    if (cc) cc.textContent = "";
    refresh();
  });

  bagBox.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".step-btn") : null;
    if (!b || b.disabled) return;
    var c = b.getAttribute("data-color");
    var d = parseInt(b.getAttribute("data-d"), 10);
    var total = bag.r + bag.b + bag.y;
    var nv = bag[c] + d;
    if (nv < 0 || nv > 4) return;
    if (total + d > 6 || total + d < 2) return;
    bag[c] = nv;
    SFX.click();
    refresh();
  });
  bagModeSeg.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-repl]") : null;
    if (!b) return;
    bag.repl = b.getAttribute("data-repl") === "1";
    SFX.click();
    refresh();
  });
  bagEventSel.addEventListener("change", function () {
    bag.event = bagEventSel.value;
    SFX.click();
    refresh();
  });

  maskBtn.addEventListener("click", function () {
    masked = !masked;
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    maskBtn.setAttribute("aria-pressed", masked ? "true" : "false");
    maskBtn.textContent = masked ? "👁 확률·경우의 수 보이기" : "🙈 확률·경우의 수 가리기";
    if (!masked) SFX.reveal(); else SFX.click();
    renderGrid(currentTable);
    updateStageNote();
    updateSim();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  });
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  runGrid.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".run-btn") : null;
    if (!b || b.disabled) return;
    var n = parseInt(b.getAttribute("data-n"), 10);
    runBatch(n);
    playRunSound(n, sim.recent.length ? sim.recent[sim.recent.length - 1].hit : false);
  });
  simResetBtn.addEventListener("click", function () { SFX.click(); resetSim(); });

  /* ═══════════════════════════════════════════════════════════
     초기화
     ═══════════════════════════════════════════════════════════ */
  if (window.ResizeObserver) {
    new ResizeObserver(resizeSim).observe(simCanvas.parentElement);
  }
  window.addEventListener("resize", resizeSim);

  resizeSim();
  refresh();

  /* 검증용 최소 요약(화면·동작에 영향 없음) */
  window.__probLab = {
    table: function () {
      if (!currentTable) return null;
      return {
        hit: currentTable.hit, total: currentTable.total,
        event: currentTable.eventTitle, pill: currentTable.pill,
        frac: fracText(currentTable.hit, currentTable.total),
        dec: decimalInfo(currentTable.hit, currentTable.total),
        pct: percentInfo(currentTable.hit, currentTable.total)
      };
    },
    sim: function () { return { n: sim.n, hits: sim.hits, points: sim.points.length }; }
  };

  /* registry.js에 아직 등록되지 않아 shell.js가 비워 둔 경우의 최소 안내 */
  (function fallbackShell() {
    var rel = $("related");
    if (rel && !rel.children.length) rel.hidden = true;
    var back = $("backRow");
    if (back && !back.children.length) {
      back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#g2">← 중2 도구 목록으로</a>' +
        ' <a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
    }
  })();
})();
