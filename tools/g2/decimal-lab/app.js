/* 유리수와 순환소수 실험기 — 중2 1단원 도구 */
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

  var $ = function (id) { return document.getElementById(id); };

  /* ───────── 공통 도우미 ───────── */
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  /* 숫자 뒤 조사 (읽는 소리의 받침 기준)
     - 을/이: 받침이 있는 0·1·3·6·7·8은 '을/이', 나머지는 '를/가'
     - 로: 받침이 있어도 ㄹ 받침(1·7·8)은 '로' — '으로'는 0·3·6일 때만
     - 와/과: 받침이 있으면 '과'(ㄹ 포함), 없으면 '와' */
  function hasFinal(n) { return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(n) % 10) >= 0; }
  function ro(n) { var d = Math.abs(n) % 10; return (d === 0 || d === 3 || d === 6) ? "으로" : "로"; }
  function eul(n) { return hasFinal(n) ? "을" : "를"; }
  function iga(n) { return hasFinal(n) ? "이" : "가"; }
  function waGwa(n) { return hasFinal(n) ? "과" : "와"; }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a;
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function sup(n) { return "<sup>" + n + "</sup>"; }
  function pow10(n) { return Number("1" + "0".repeat(n)); }
  function fracHTML(n, d, cls) {
    return '<span class="frac' + (cls ? " " + cls : "") + '">' +
      '<span class="num">' + n + '</span><span class="den">' + d + '</span></span>';
  }
  function dotsHTML(str) {
    var chars = String(str || "").split("");
    if (!chars.length) return "";
    if (chars.length === 1) return '<span class="dot-above">' + chars[0] + "</span>";
    return '<span class="dot-above">' + chars[0] + "</span>" +
      chars.slice(1, -1).join("") +
      '<span class="dot-above">' + chars[chars.length - 1] + "</span>";
  }
  function factorize(n) {
    var out = [], x = n;
    for (var p = 2; p * p <= x; p++) {
      if (x % p === 0) {
        var e = 0;
        while (x % p === 0) { x /= p; e++; }
        out.push([p, e]);
      }
    }
    if (x > 1) out.push([x, 1]);
    return out;
  }

  /* ═══════════════════════════════════════════════════════
     1. 분수 → 소수 판정 & 세로 나눗셈 추적기
     ═══════════════════════════════════════════════════════ */
  var S1 = { p: 3, q: 8 };
  var MAX_DIV_STEPS = 8;
  var MAX_CHAIN = 10;

  var pInput = $("pInput"), qInput = $("qInput");
  var fracPresets = $("fracPresets");
  var divSvg = $("divSvg");

  function analyzeFraction(p, q) {
    p = clamp(Math.round(p), 0, 99);
    q = clamp(Math.round(q), 2, 60);
    var g = gcd(p, q) || 1;
    var rp = p / g, rq = q / g;
    var qint = Math.floor(rp / rq);
    var r0 = rp % rq;
    var factors = factorize(rq);
    var only25 = rq === 1 || factors.every(function (f) { return f[0] === 2 || f[0] === 5; });
    var exp = { 2: 0, 5: 0 };
    factors.forEach(function (f) { if (f[0] === 2 || f[0] === 5) exp[f[0]] = f[1]; });

    var digits = [], steps = [];
    var cycleStart = -1, cycleLen = 0, rem = r0;
    var seen = new Map();
    if (rem !== 0) seen.set(rem, -1);
    while (rem !== 0) {
      var pd = rem * 10, d = Math.floor(pd / rq), nr = pd % rq;
      var i = digits.length;
      digits.push(d);
      steps.push({ pd: pd, d: d, product: d * rq, rem: nr, before: rem });
      if (nr === 0) { rem = 0; break; }
      if (seen.has(nr)) { cycleStart = seen.get(nr) + 1; cycleLen = i - seen.get(nr); break; }
      seen.set(nr, i);
      rem = nr;
    }
    var cycStr = cycleLen > 0 ? digits.slice(cycleStart, cycleStart + cycleLen).join("") : "";
    return {
      p: p, q: q, g: g, rp: rp, rq: rq, qint: qint, r0: r0,
      factors: factors, only25: only25, finite: only25, exp: exp,
      digits: digits, steps: steps, cycleStart: cycleStart, cycleLen: cycleLen, cycStr: cycStr
    };
  }

  function decNotationHTML(a) {
    if (!a.digits.length) return String(a.qint);
    if (a.finite) return a.qint + "." + a.digits.join("");
    var total = a.digits.length;
    if (total > 14) {
      var short = a.qint + ".";
      for (var j = 0; j < 6; j++) short += a.digits[j];
      return short + "…";
    }
    var out = a.qint + ".";
    for (var i = 0; i < total; i++) {
      var d = a.digits[i];
      var isDot = (i === a.cycleStart) || (a.cycleLen > 1 && i === a.cycleStart + a.cycleLen - 1);
      out += isDot ? '<span class="dot-above">' + d + "</span>" : d;
    }
    return out;
  }

  function expandedRec(a) {
    var pre = a.digits.slice(0, a.cycleStart).join("");
    var cyc = a.cycStr;
    var rep = cyc.length <= 8 ? cyc + cyc : cyc.slice(0, 8);
    return a.qint + "." + pre + rep + "…";
  }

  function factorTextHTML(factors) {
    if (!factors.length) return "1";
    return factors.map(function (f) { return f[0] + (f[1] > 1 ? sup(f[1]) : ""); }).join(" × ");
  }

  function verdict1HTML(a) {
    if (a.rq === 1) {
      return '<span class="v-badge int">정수</span><span class="v-dec">' + a.rp + '</span>' +
        '<span class="v-sub">분모가 1이 되는 분수 → 정수 <b>' + a.rp + '</b></span>';
    }
    if (a.finite) {
      return '<span class="v-badge finite">유한소수</span><span class="v-dec">' + decNotationHTML(a) + '</span>' +
        '<span class="v-sub">분모 ' + a.rq + ' = ' + factorTextHTML(a.factors) +
        ' → 소인수가 2와 5뿐 → 소수점 아래 <b>' + a.digits.length + '자리</b>에서 끝나요</span>';
    }
    var cyc = a.cycStr;
    var cycShow = cyc.length > 24 ? cyc.slice(0, 24) + "…" : cyc;
    return '<span class="v-badge recur">순환소수</span><span class="v-dec">' + decNotationHTML(a) + '</span>' +
      '<span class="v-sub">= ' + esc(expandedRec(a)) + ' · 순환마디 <b>' + cycShow + '</b> (' + a.cycleLen +
      '자리) · 소수점 아래 ' + (a.cycleStart === 0 ? "첫째" : (a.cycleStart + 1) + "번째") +
      ' 자리부터 반복</span>';
  }

  function reduceHTML(a) {
    if (a.p === 0) {
      return '<p class="step-text">분자가 0이면 분수의 값은 <b>0</b>입니다. (분모는 0이 될 수 없어요.)</p>';
    }
    if (a.g === 1) {
      return '<div class="eq-line">' + fracHTML(a.p, a.q) + '</div>' +
        '<p class="step-note">분자와 분모의 최대공약수가 <b>1</b> → 이미 <b>기약분수</b>입니다.</p>';
    }
    return '<div class="eq-line">' + fracHTML(a.p, a.q) + ' = ' +
      fracHTML(a.p + "÷" + a.g, a.q + "÷" + a.g) + ' = ' + fracHTML(a.rp, a.rq) + '</div>' +
      '<p class="step-note">분자와 분모를 최대공약수 <b>' + a.g + '</b>' + ro(a.g) + ' 나누면 기약분수는 ' +
      fracHTML(a.rp, a.rq) + '입니다.</p>';
  }

  function factorHTML(a) {
    if (a.rq === 1) {
      return '<div class="pf-eq"><span>분모 1</span></div>' +
        '<p class="step-note">약분한 분모가 1이면 정수입니다. 소인수분해할 소인수가 없어요.</p>' +
        '<div class="factor-verdict integer answer">분모가 1 → 정수</div>';
    }
    var chips = a.factors.map(function (f, i) {
      var is25 = f[0] === 2 || f[0] === 5;
      return (i ? '<span class="pf-times">×</span>' : '') +
        '<span class="pf ' + (is25 ? "p25" : "pother") + '">' + f[0] + (f[1] > 1 ? sup(f[1]) : "") + '</span>';
    }).join("");
    var others = a.factors.filter(function (f) { return f[0] !== 2 && f[0] !== 5; })
      .map(function (f) { return f[0]; });
    var verdict, cls;
    if (a.only25) {
      var e2 = a.exp[2] || 0, e5 = a.exp[5] || 0;
      verdict = "소인수가 2와 5뿐 → 유한소수 (소수점 아래 " + Math.max(e2, e5) + "자리에서 끝)";
      cls = "";
    } else {
      verdict = "2와 5가 아닌 소인수 있음 (" + others.join(" · ") + ") → 순환소수";
      cls = " recur";
    }
    var reducedNote = a.g > 1
      ? '원래 분모(' + a.q + ')가 아니라 <b>약분한 분모(' + a.rq + ')</b>로 판정해요.'
      : '기약분수의 분모(' + a.rq + ')를 소인수분해합니다.';
    return '<div class="pf-eq"><span>' + a.rq + ' =</span> ' + chips + '</div>' +
      '<p class="step-note">' + reducedNote + '</p>' +
      '<div class="pf-legend"><span><i class="p25"></i>2 · 5 → 유한소수의 재료</span>' +
      '<span><i class="pother"></i>그 밖의 소인수 → 순환소수의 원인</span></div>' +
      '<div class="factor-verdict' + cls + ' answer">' + verdict + '</div>';
  }

  /* 세로 나눗셈 SVG */
  function renderDivisionSVG(a) {
    var rp = a.rp, rq = a.rq, qint = a.qint, digits = a.digits, steps = a.steps;
    var nAll = digits.length;
    var n = Math.min(nAll, MAX_DIV_STEPS);
    var truncated = n < nAll;
    var CW = 36, RH = 34;
    var x0 = 72;
    var colX = function (c) { return x0 + c * CW + CW / 2; };
    var strP = String(rp);
    var lenP = strP.length;
    var cols = lenP + n;
    var contentW = x0 + cols * CW + (truncated ? 44 : 26);
    var width = Math.max(210, contentW);
    var yQ = 36, yD = 78;
    var startCursor = yD + 42;
    var rowsStart = startCursor + (qint > 0 ? RH : 0);
    var out = [];

    out.push('<defs><marker id="dvArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="#e07b0c"/></marker></defs>');

    function numAt(num, endCol, y, cls) {
      var s = String(num);
      for (var k = 0; k < s.length; k++) {
        var c = endCol - s.length + 1 + k;
        out.push('<text x="' + colX(c).toFixed(1) + '" y="' + y + '" text-anchor="middle" class="' + cls + '">' + s[k] + '</text>');
      }
      return endCol - s.length + 1;
    }

    /* 괄호와 나누는 수 */
    var bx = x0 - 16;
    out.push('<path d="M ' + bx + ' ' + (yD - 30) + ' V ' + (yD + 10) + ' M ' + bx + ' ' + (yD - 30) +
      ' H ' + (colX(cols - 1) + CW / 2 + 6).toFixed(1) + '" class="dv-bracket"/>');
    out.push('<text x="' + (bx - 10) + '" y="' + yD + '" text-anchor="end" class="dv-divisor">' + rq + '</text>');

    /* 몫 줄 */
    numAt(qint, lenP - 1, yQ, "dv-q");
    if (n > 0) {
      out.push('<text x="' + (x0 + lenP * CW) + '" y="' + yQ + '" text-anchor="middle" class="dv-point">.</text>');
      for (var j = 0; j < n; j++) {
        var cx = colX(lenP + j);
        out.push('<text x="' + cx.toFixed(1) + '" y="' + yQ + '" text-anchor="middle" class="dv-q">' + digits[j] + '</text>');
        var isDot = !truncated && ((j === a.cycleStart) || (a.cycleLen > 1 && j === a.cycleStart + a.cycleLen - 1));
        if (isDot) out.push('<circle cx="' + cx.toFixed(1) + '" cy="' + (yQ - 20) + '" r="2.5" class="dv-dotmark"/>');
      }
      if (truncated) {
        out.push('<text x="' + (colX(lenP + n - 1) + CW).toFixed(1) + '" y="' + yQ + '" text-anchor="middle" class="dv-more">⋯</text>');
      }
    }

    /* 피제수 줄 */
    for (var k = 0; k < lenP; k++) {
      out.push('<text x="' + colX(k).toFixed(1) + '" y="' + yD + '" text-anchor="middle" class="dv-dividend">' + strP[k] + '</text>');
    }
    if (n > 0) {
      out.push('<text x="' + (x0 + lenP * CW) + '" y="' + yD + '" text-anchor="middle" class="dv-point">.</text>');
      for (var z = 0; z < n; z++) {
        out.push('<text x="' + colX(lenP + z).toFixed(1) + '" y="' + yD + '" text-anchor="middle" class="dv-zero">0</text>');
      }
    }

    /* 반복되는 나머지의 위치 (줄을 그리기 전에 강조 밑판을 먼저 깔아 둡니다) */
    var anyRows = (n > 0 || qint > 0);
    var finalRem = n > 0 ? steps[n - 1].rem : a.r0;
    var finalEndCol = n > 0 ? lenP + n - 1 : lenP - 1;
    var finalY = rowsStart + n * 2 * RH;
    var loopFull = (a.cycleStart >= 0 && !truncated && n > 0);
    var remLen = String(finalRem).length;
    var earlierCol = lenP + a.cycleStart - 1;
    var earlierY = rowsStart + a.cycleStart * 2 * RH;
    if (loopFull) {
      out.push('<rect x="' + (colX(earlierCol) - CW / 2 + 4 - (remLen - 1) * CW).toFixed(1) + '" y="' + (earlierY - 25) +
        '" width="' + (remLen * CW - 8) + '" height="31" rx="8" class="dv-hl-loop"/>');
    }

    var cursor = startCursor;

    /* 정수 부분의 뺄셈 */
    if (qint > 0) {
      var prodInt = qint * rq;
      var leftInt = numAt(prodInt, lenP - 1, cursor, "dv-prod");
      out.push('<line x1="' + (colX(leftInt) - CW / 2 + 5).toFixed(1) + '" y1="' + (cursor + 9) +
        '" x2="' + (colX(lenP - 1) + CW / 2 - 5).toFixed(1) + '" y2="' + (cursor + 9) + '" class="dv-line"/>');
      cursor += RH;
    }

    /* 소수 각 자리의 뺄셈 */
    for (var s = 0; s < n; s++) {
      var st = steps[s];
      var endCol = lenP + s;
      var pdStr = String(st.pd);
      var pdLeft;
      if (loopFull && s === a.cycleStart) {
        /* 이 줄의 앞부분(나머지)은 순환의 시작 — 강조 색으로 */
        pdLeft = endCol - pdStr.length + 1;
        for (var q = 0; q < pdStr.length; q++) {
          out.push('<text x="' + colX(pdLeft + q).toFixed(1) + '" y="' + cursor + '" text-anchor="middle" class="' +
            (q < remLen ? "dv-rem-loop" : "dv-pd") + '">' + pdStr[q] + '</text>');
        }
      } else {
        pdLeft = numAt(st.pd, endCol, cursor, "dv-pd");
      }
      cursor += RH;
      var prodLeft = numAt(st.product, endCol, cursor, "dv-prod");
      var leftCol = Math.min(pdLeft, prodLeft);
      out.push('<line x1="' + (colX(leftCol) - CW / 2 + 5).toFixed(1) + '" y1="' + (cursor + 9) +
        '" x2="' + (colX(endCol) + CW / 2 - 5).toFixed(1) + '" y2="' + (cursor + 9) + '" class="dv-line"/>');
      cursor += RH;
    }

    /* 마지막 나머지 표시 */
    if (anyRows) {
      if (loopFull) {
        out.push('<rect x="' + (colX(finalEndCol) - CW / 2 + 4 - (remLen - 1) * CW).toFixed(1) + '" y="' + (finalY - 25) +
          '" width="' + (remLen * CW - 8) + '" height="31" rx="8" class="dv-hl-loop"/>');
        numAt(finalRem, finalEndCol, finalY, "dv-rem-loop");
        var yArc = finalY + 14;
        var xF = colX(finalEndCol), xE = colX(earlierCol);
        out.push('<path d="M ' + xF.toFixed(1) + ' ' + yArc + ' C ' + xF.toFixed(1) + ' ' + (yArc + 20) + ', ' +
          xE.toFixed(1) + ' ' + (yArc + 20) + ', ' + xE.toFixed(1) + ' ' + (yArc + 3) + '" class="dv-arc" marker-end="url(#dvArrow)"/>');
        var midX = clamp((xF + xE) / 2, 80, width - 80);
        out.push('<text x="' + midX.toFixed(1) + '" y="' + (yArc + 34) + '" text-anchor="middle" class="dv-arc-label">↺ 같은 나머지가 다시 나옴</text>');
      } else {
        var clsR = finalRem === 0 ? "dv-rem-zero" : "dv-rem";
        numAt(finalRem, finalEndCol, finalY, clsR);
        if (truncated) {
          out.push('<text x="' + (colX(finalEndCol) + CW).toFixed(1) + '" y="' + finalY + '" text-anchor="middle" class="dv-more">⋯</text>');
        }
      }
      cursor += RH;
    }

    var height = cursor + (loopFull ? 24 : 14);
    divSvg.setAttribute("viewBox", "0 0 " + width + " " + height);
    divSvg.setAttribute("width", width);
    divSvg.setAttribute("height", height);
    divSvg.innerHTML = out.join("");

    var aria;
    if (nAll === 0) {
      aria = rp + " ÷ " + rq + " = " + qint + " (나머지 " + a.r0 + ")";
    } else if (a.finite) {
      aria = rp + " ÷ " + rq + " 세로 나눗셈. 몫 " + qint + "." + digits.join("") + ", 마지막 나머지 0";
    } else {
      aria = rp + " ÷ " + rq + " 세로 나눗셈. 몫 " + qint + "." + digits.slice(0, a.cycleStart).join("") +
        " 다음 순환마디 " + a.cycStr + " 반복. 같은 나머지 " + steps[steps.length - 1].rem + iga(steps[steps.length - 1].rem) + " 다시 나타납니다.";
    }
    if (!aria) aria = rp + " ÷ " + rq + " 세로 나눗셈";
    if (window.ToolMask) ToolMask.aria(divSvg, aria); else divSvg.setAttribute("aria-label", aria);
  }

  /* 나머지 흐름(체인) */
  function renderChain(a) {
    var el = $("remChain"), note = $("rcNote");
    if (a.rq === 1) {
      el.innerHTML = '<span class="rc-chip zero">0</span>' +
        '<span class="rc-loop-tag answer" style="color:#1c63bd">분모가 1 → 나눗셈 없이 정수 ' + a.qint + '</span>';
      note.textContent = "정수 — 나머지 0";
      return;
    }
    var steps = a.steps;
    var nAll = steps.length;
    var nShown = Math.min(nAll, MAX_CHAIN);
    var truncated = nShown < nAll;
    var chips = [a.r0];
    for (var i = 0; i < nShown; i++) chips.push(steps[i].rem);
    var last = chips[chips.length - 1];
    var isTerm = (last === 0);
    var loopIdx = a.cycleStart;
    var html = "";
    for (var c = 0; c < chips.length; c++) {
      var cls = "rc-chip";
      if (c === 0) cls += " start";
      if (isTerm && c === chips.length - 1) cls += " zero";
      if (!isTerm && !truncated && (c === loopIdx || c === chips.length - 1) && c !== 0) cls += " loop";
      html += '<span class="' + cls + '">' + chips[c] + '</span>';
      if (c < chips.length - 1) {
        html += '<span class="rc-arrow" aria-hidden="true"><small>' + steps[c].d + '</small><span class="arr">→</span></span>';
      }
    }
    if (truncated) html += '<span class="rc-more">…</span>';
    if (isTerm) {
      html += '<span class="rc-loop-tag answer" style="color:#1a6d47">나머지가 0 → 여기서 끝 (유한소수)</span>';
      note.textContent = "나머지가 0 → 끝";
    } else if (truncated) {
      html += '<span class="rc-loop-tag answer">나머지 추적을 ' + MAX_CHAIN + '단계까지 표시했어요 (순환마디 ' + a.cycleLen + '자리)</span>';
      note.textContent = "순환마디 " + a.cycleLen + "자리";
    } else {
      html += '<span class="rc-loop-tag answer">↺ 나머지 ' + last + ', 앞에서 또 나옴 → 순환마디 “' + a.cycStr + '” 반복</span>';
      note.textContent = "나머지 반복 ↺ 순환마디 " + (a.cycStr.length > 16 ? a.cycStr.slice(0, 16) + "…" : a.cycStr);
    }
    el.innerHTML = html;
  }

  function divisionNote(a) {
    if (a.rq === 1) return "분모가 1이 되는 분수라 나눗셈 없이 정수 " + a.qint + "입니다.";
    if (a.finite) {
      var parts = a.steps.map(function (st) { return st.pd + " ÷ " + a.rq + " = " + st.d + " ··· " + st.rem; });
      return "기약분수 " + a.rp + "/" + a.rq + "의 세로 나눗셈: " + parts.join(", ") +
        ". 나머지가 0이 되어 " + a.qint + "." + a.digits.join("") + "에서 끝납니다.";
    }
    var shown = a.steps.slice(0, Math.min(a.steps.length, MAX_DIV_STEPS));
    var partsR = shown.map(function (st) { return st.pd + " ÷ " + a.rq + " = " + st.d + " ··· " + st.rem; });
    var tail;
    if (a.steps.length <= MAX_DIV_STEPS) {
      tail = " 나머지 " + a.steps[a.steps.length - 1].rem + iga(a.steps[a.steps.length - 1].rem) +
        " 앞에서 나왔던 나머지와 같아졌어요. 여기서부터 순환마디 " + a.cycStr + " 반복이 시작됩니다.";
    } else {
      tail = " … 세로 나눗셈은 " + MAX_DIV_STEPS + "단계까지만 보여 주었어요. 전체 순환마디는 " + a.cycleLen + "자리(" +
        (a.cycStr.length > 24 ? a.cycStr.slice(0, 24) + "…" : a.cycStr) + ")입니다.";
    }
    return "기약분수 " + a.rp + "/" + a.rq + "의 세로 나눗셈: " + partsR.join(", ") + "." + tail;
  }

  function updateFracPressed() {
    Array.prototype.forEach.call(fracPresets.querySelectorAll("button"), function (b) {
      var ok = parseInt(b.getAttribute("data-p"), 10) === S1.p && parseInt(b.getAttribute("data-q"), 10) === S1.q;
      b.setAttribute("aria-pressed", ok ? "true" : "false");
    });
  }

  function render1(syncInputs) {
    S1.p = clamp(Math.round(S1.p), 0, 99);
    S1.q = clamp(Math.round(S1.q), 2, 60);
    if (syncInputs) { pInput.value = S1.p; qInput.value = S1.q; }
    var a = analyzeFraction(S1.p, S1.q);
    $("fracOut").textContent = S1.p + " / " + S1.q;
    $("vFrac").innerHTML = fracHTML(S1.p, S1.q);
    $("vResult").innerHTML = verdict1HTML(a);
    $("reduceBody").innerHTML = reduceHTML(a);
    $("factorBody").innerHTML = factorHTML(a);
    renderDivisionSVG(a);
    $("divNote").textContent = divisionNote(a);
    renderChain(a);
    updateFracPressed();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  /* ═══════════════════════════════════════════════════════
     2. 순환소수 → 분수 변환 실험기
     ═══════════════════════════════════════════════════════ */
  var S2 = { a: 0, u: "41", v: "6" };
  var intInput = $("intInput"), nrInput = $("nrInput"), cycInput = $("cycInput");
  var recPresets = $("recPresets");

  function recNotationHTML(a, u, v) { return a + "." + u + dotsHTML(v); }
  function recExpanded(a, u, v) { return a + "." + u + v + v + "…"; }
  function tailRepeat(v) { return (v.length <= 2 ? v + v + v : v + v) + "…"; }

  function analyzeRec(a, u, v) {
    var m = u.length, k = v.length, n = m + k;
    var p10n = pow10(n), p10m = pow10(m);
    var concat = parseInt(String(a) + u + v, 10) || 0;
    var base = parseInt(String(a) + u, 10) || 0;
    var D = concat - base;
    var den = p10n - p10m;
    var g = gcd(D, den) || 1;
    return {
      a: a, u: u, v: v, m: m, k: k, n: n, p10n: p10n, p10m: p10m,
      concat: concat, base: base, D: D, den: den, g: g, rn: D / g, rd: den / g
    };
  }

  function updateRecPressed() {
    Array.prototype.forEach.call(recPresets.querySelectorAll("button"), function (b) {
      var ok = parseInt(b.getAttribute("data-int"), 10) === S2.a &&
        b.getAttribute("data-nr") === S2.u && b.getAttribute("data-cyc") === S2.v;
      b.setAttribute("aria-pressed", ok ? "true" : "false");
    });
  }

  var REC_HINT = '숫자만 입력하세요. 예: 0.41<u>6</u> → 정수부 0 · 비순환부 41 · 순환마디 6. 비순환부는 비워도 됩니다.';

  function renderRec() {
    var a = S2.a, u = S2.u, v = S2.v;
    $("recOut").innerHTML = a + "." + (u || "") + (v ? dotsHTML(v) : "");

    if (!v) {
      $("rInput").innerHTML = esc(a + "." + u) + '<span style="color:#b9c7d4">?</span>';
      $("rResult").innerHTML = '<span class="v-sub" style="margin:0;flex:1 1 auto">순환마디를 입력하면 변환식이 나타납니다.</span>';
      $("eq1").innerHTML = '<p class="step-text" style="color:var(--muted)">왼쪽에서 순환마디를 입력하면 변환식이 여기에 나타납니다.</p>';
      $("eq2").innerHTML = ""; $("eq2Note").textContent = "";
      $("eq3").innerHTML = ""; $("eq3Note").textContent = "";
      $("denomNote").textContent = "순환마디에 1~6자리 숫자를 입력해 주세요.";
      $("recHint").className = "hint warn";
      $("recHint").innerHTML = '순환마디가 비어 있어요. 예: 0.41<u>6</u> → 비순환부 41 · 순환마디 6 (정수부 0)';
      updateRecPressed();
      return;
    }
    var inputHTML = recNotationHTML(a, u, v);
    $("rInput").innerHTML = inputHTML;
    $("recHint").className = "hint";
    $("recHint").innerHTML = REC_HINT;

    var r = analyzeRec(a, u, v);
    var expanded = recExpanded(a, u, v);
    var tail = tailRepeat(v);

    /* 판정 카드 */
    if (r.rd === 1) {
      $("rResult").innerHTML = '<span class="v-badge frac">정수</span><span class="v-dec">' + r.rn + '</span>' +
        '<span class="v-sub">' + inputHTML + ' = ' + r.rn + '</span>';
    } else {
      var mixed = "";
      if (r.rn > r.rd) {
        var w = Math.floor(r.rn / r.rd), rr = r.rn % r.rd;
        mixed = " · 대분수로는 " + w + waGwa(w) + " " + fracHTML(rr, r.rd);
      }
      var red = r.g > 1
        ? "분자 " + r.D + ", 분모 " + r.den + eul(r.den) + " 최대공약수 <b>" + r.g + "</b>" + ro(r.g) + " 약분"
        : "분모 " + r.den + waGwa(r.den) + " 분자가 이미 서로소";
      $("rResult").innerHTML = '<span class="v-badge frac">기약분수</span><span class="v-dec">' + fracHTML(r.rn, r.rd) + '</span>' +
        '<span class="v-sub">' + inputHTML + ' → ' + red + mixed + '</span>';
    }

    /* 1단계 */
    $("eq1").innerHTML = '<div class="eq-line big"><span>x = ' + inputHTML + ' = ' + esc(expanded) + '</span></div>';

    /* 2단계 */
    var eq2 = '<div class="eq-line"><span class="eq-tag">×10' + sup(r.n) + '</span>' +
      '<b>' + r.p10n + 'x = ' + r.concat + '.' + tail + '</b></div>';
    if (r.m > 0) {
      eq2 += '<div class="eq-line"><span class="eq-tag warm">×10' + sup(r.m) + '</span>' +
        '<b>' + r.p10m + 'x = ' + r.base + '.' + tail + '</b></div>';
      $("eq2Note").innerHTML = "양변에 10" + sup(r.n) + "을 곱하면 소수점이 오른쪽으로 " + r.n + "칸, 10" + sup(r.m) +
        "을 곱하면 " + r.m + "칸 옮겨집니다. 두 식 모두 소수점 아래에 " + tail + "이 똑같이 이어져요.";
    } else {
      eq2 += '<div class="eq-line"><span class="eq-tag plain">그대로</span><b>x = ' + esc(expanded) + '</b></div>';
      $("eq2Note").innerHTML = "양변에 10" + sup(r.n) + "을 곱하면 소수점이 오른쪽으로 " + r.n +
        "칸 옮겨지고, x는 그대로예요. 두 식 모두 소수점 아래에 " + tail + "이 똑같이 이어져요.";
    }
    $("eq2").innerHTML = eq2;

    /* 3단계 */
    var subLeft = r.p10n + "x − " + (r.m > 0 ? r.p10m + "x" : "x");
    var eq3 = '<div class="eq-line"><b>' + subLeft + ' = ' + r.concat + '.' + tail + ' − ' + r.base + '.' + tail + '</b></div>' +
      '<div class="eq-result answer">' +
      '<div class="eq-line big"><b>' + r.den + 'x = ' + r.D + '</b></div>' +
      '<div class="eq-line big"><span>x = ' + fracHTML(r.D, r.den) + ' = ' +
      (r.rd === 1 ? '<b>' + r.rn + '</b>' : fracHTML(r.rn, r.rd)) + '</span></div>' +
      '</div>';
    $("eq3").innerHTML = eq3;
    $("eq3Note").textContent = "소수 부분이 양쪽에서 똑같아서 빼면 사라집니다. 남은 일차방정식을 풀고, 분수를 최대공약수로 약분하면 기약분수가 됩니다.";

    /* 분모의 정체 */
    var nine = "9".repeat(r.k);
    var dn;
    if (r.m === 0) {
      dn = '분모 ' + r.den + ' = 10' + sup(r.n) + ' − 1 = ' + nine + ' ← 순환마디가 ' + r.k + '자리라서 9가 ' + r.k + '개';
    } else {
      dn = '분모 ' + r.den + ' = 10' + sup(r.n) + ' − 10' + sup(r.m) + ' = (10' + sup(r.k) + ' − 1) × 10' + sup(r.m) +
        ' = ' + nine + ' × ' + r.p10m + ' ← 순환마디 ' + r.k + '자리(' + nine + ') × 비순환부 ' + r.m + '자리(' + r.p10m + ')';
    }
    var extra = "";
    if (/^9+$/.test(v)) extra += "<br><b>모든 자리가 9인 순환소수</b>는 소수점 아래 자리가 하나 더 많은 유한소수와 같아요. 예) 0." + dotsHTML("9") + " = 1.";
    if (/^0+$/.test(v)) extra += "<br>순환마디가 0뿐이면 실제로는 유한소수예요.";
    $("denomNote").innerHTML = dn + extra;

    updateRecPressed();
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }

  /* ═══════════════════════════════════════════════════════
     이벤트 · 가리개 · 초기화
     ═══════════════════════════════════════════════════════ */
  pInput.addEventListener("input", function () {
    var pv = parseInt(pInput.value, 10);
    if (Number.isFinite(pv)) {
      var cp = clamp(pv, 0, 99);
      $("clampMsg").textContent = cp !== pv ? "분자는 0~99 사이의 정수만 넣을 수 있어 " + cp + " 값으로 맞췄어요." : "";
      S1.p = cp;
    }
    render1(false);
  });
  qInput.addEventListener("input", function () {
    var qv = parseInt(qInput.value, 10);
    if (Number.isFinite(qv)) {
      var cq = clamp(qv, 2, 60);
      $("clampMsg").textContent = cq !== qv ? "분모는 2~60 사이의 정수만 넣을 수 있어 " + cq + " 값으로 맞췄어요." : "";
      S1.q = cq;
    }
    render1(false);
  });
  pInput.addEventListener("change", function () { pInput.value = S1.p; qInput.value = S1.q; });
  qInput.addEventListener("change", function () { pInput.value = S1.p; qInput.value = S1.q; });

  fracPresets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-p]");
    if (!b) return;
    S1.p = parseInt(b.getAttribute("data-p"), 10);
    S1.q = parseInt(b.getAttribute("data-q"), 10);
    pInput.value = S1.p; qInput.value = S1.q;
    $("clampMsg").textContent = "";
    SFX.click();
    render1(true);
  });

  intInput.addEventListener("input", function () {
    var n = parseInt(intInput.value, 10);
    if (Number.isFinite(n)) {
      var cn = clamp(n, 0, 99);
      $("recClampMsg").textContent = cn !== n ? "정수부는 0~99 사이의 정수만 넣을 수 있어 " + cn + " 값으로 맞췄어요." : "";
      S2.a = cn;
    }
    renderRec();
  });
  intInput.addEventListener("change", function () { intInput.value = String(S2.a); });

  nrInput.addEventListener("input", function () {
    var clean = nrInput.value.replace(/\D/g, "").slice(0, 4);
    if (clean !== nrInput.value) {
      nrInput.value = clean;
      $("recClampMsg").textContent = "비순환부에는 숫자만 4자리까지 넣을 수 있어요. 숫자만 남겼어요.";
    } else $("recClampMsg").textContent = "";
    S2.u = clean;
    renderRec();
  });
  cycInput.addEventListener("input", function () {
    var clean = cycInput.value.replace(/\D/g, "").slice(0, 6);
    if (clean !== cycInput.value) {
      cycInput.value = clean;
      $("recClampMsg").textContent = "순환마디에는 숫자만 6자리까지 넣을 수 있어요. 숫자만 남겼어요.";
    } else $("recClampMsg").textContent = "";
    S2.v = clean;
    renderRec();
  });

  recPresets.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-cyc]");
    if (!b) return;
    S2.a = parseInt(b.getAttribute("data-int"), 10) || 0;
    S2.u = b.getAttribute("data-nr") || "";
    S2.v = b.getAttribute("data-cyc") || "";
    intInput.value = String(S2.a); nrInput.value = S2.u; cycInput.value = S2.v;
    $("recClampMsg").textContent = "";
    SFX.click();
    renderRec();
  });

  /* 가리개 (두 버튼 동기화 · 공용 ToolMask) */
  var masked = false;
  var maskBar = $("maskBar");
  var sfxBtn = $("sfxBtn");
  function applyMask() {
    if (window.ToolMask) ToolMask.set(masked); else document.body.classList.toggle("masked", masked);
    maskBar.classList.toggle("on", masked);
    [$("maskBtn"), $("maskBtn2")].forEach(function (b) {
      if (!b) return;
      b.setAttribute("aria-pressed", masked ? "true" : "false");
      b.textContent = masked ? "👁 판정·분수 결과 보이기" : "🙈 판정·분수 결과 가리기";
    });
    if (window.ToolMask && ToolMask.sync) ToolMask.sync();
  }
  function toggleMask() {
    masked = !masked;
    if (!masked) SFX.reveal(); else SFX.click();
    applyMask();
  }
  $("maskBtn").addEventListener("click", toggleMask);
  $("maskBtn2").addEventListener("click", toggleMask);
  if (sfxBtn) {
    syncSfxBtn(sfxBtn);
    sfxBtn.addEventListener("click", function () { SFX.toggle(); syncSfxBtn(sfxBtn); if (SFX.on()) SFX.click(); });
  }

  /* shell.js 보완: registry.js에 아직 등록되지 않아 '같은 분류의 다른 도구'·뒤로가기가 비었을 때 */
  (function shellFallback() {
    var rel = $("related");
    if (rel && !rel.children.length) rel.hidden = true;
    var back = $("backRow");
    if (back && !back.children.length) {
      back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#g2">← 중2 도구 목록으로</a> ' +
        '<a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
    }
  })();

  /* 초기 렌더 */
  intInput.value = String(S2.a);
  nrInput.value = S2.u;
  cycInput.value = S2.v;
  render1(true);
  renderRec();
  applyMask();

  /* 검증용 최소 훅(화면·동작에 영향 없음) */
  window.__decimalLab = {
    fraction: function (p, q) {
      var a = analyzeFraction(p, q);
      return { p: a.p, q: a.q, rp: a.rp, rq: a.rq, finite: a.finite, digits: a.digits.join(""), cycleStart: a.cycleStart, cyc: a.cycStr };
    },
    rec: function (a, u, v) {
      var r = analyzeRec(a, u, v);
      return { rn: r.rn, rd: r.rd, D: r.D, den: r.den };
    }
  };
})();
