/* 가리기(마스크) 공통 도우미 — body.masked + ARIA 누설 차단
   사용법: app.js 앞에 <script src="../../js/mask.js"></script>를 넣고
   - ToolMask.set(true/false) 로 가리기 모드(body.masked)를 켜고 끈다.
   - ToolMask.aria(svg, "그림 설명") 로 그림의 aria-label을 설정하면
     가리기 중에는 "가려진 그림"으로 바뀌어 화면 낭독기로도 정답이 새지 않는다.
   - 가리기 중에는 [aria-live] 영역의 낭독(aria-live)을 잠시 끈다.
   - 가리기 중에는 .answer·.mask-hide 요소 전체를 aria-hidden="true"로 숨긴다.
     해제할 때는 원래 aria-hidden 값(있었으면 그 값, 없었으면 속성 없음)으로 정확히 되돌린다.
   - 가리기 중에 DOM을 다시 그렸으면 ToolMask.sync() 로 새로 생긴 .answer·.mask-hide에도 적용한다. */
(function () {
  "use strict";

  var HIDDEN_LABEL = "가려진 그림";
  var PREV_ATTR = "data-prev-aria-hidden";
  var NO_PREV = "__none__";

  function isMasked() {
    return !!(document.body && document.body.classList.contains("masked"));
  }

  function applyLabel(el) {
    var full = el.getAttribute("data-mask-label");
    if (full === null) return;
    el.setAttribute("aria-label", isMasked() ? HIDDEN_LABEL : full);
  }

  /* 원래 aria-hidden 값을 저장한 뒤 "true"로 숨긴다. 이미 저장돼 있으면 덮어쓰지 않는다. */
  function hideEl(el) {
    if (!el.hasAttribute(PREV_ATTR)) {
      el.setAttribute(PREV_ATTR, el.hasAttribute("aria-hidden") ? el.getAttribute("aria-hidden") : NO_PREV);
    }
    el.setAttribute("aria-hidden", "true");
  }

  /* 저장해 둔 원래 aria-hidden 값으로 되돌린다. 우리가 손대지 않은 요소는 건드리지 않는다. */
  function restoreEl(el) {
    if (!el.hasAttribute(PREV_ATTR)) return;
    var prev = el.getAttribute(PREV_ATTR);
    el.removeAttribute(PREV_ATTR);
    if (prev === NO_PREV) el.removeAttribute("aria-hidden");
    else el.setAttribute("aria-hidden", prev);
  }

  /* aria-live 영역은 가리기 중에는 읽어 주지 않는다 */
  function applyLive(on) {
    var els = document.querySelectorAll("[aria-live]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (on) {
        if (!el.hasAttribute("data-mask-live")) {
          el.setAttribute("data-mask-live", el.getAttribute("aria-live") || "polite");
        }
        el.setAttribute("aria-live", "off");
        hideEl(el);
      } else if (el.hasAttribute("data-mask-live")) {
        el.setAttribute("aria-live", el.getAttribute("data-mask-live"));
        el.removeAttribute("data-mask-live");
        restoreEl(el);
      }
    }
  }

  function applyTargets(on) {
    var sel = ".answer, .mask-hide" + (on ? "" : ", [" + PREV_ATTR + "]");
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) {
      if (on) hideEl(els[i]);
      else restoreEl(els[i]);
    }
  }

  function applyAll(on) {
    var i, els = document.querySelectorAll("[data-mask-label]");
    for (i = 0; i < els.length; i++) applyLabel(els[i]);
    applyLive(on);
    applyTargets(on);
  }

  function set(on) {
    on = !!on;
    document.body.classList.toggle("masked", on);
    applyAll(on);
  }

  /* 가리기 상태를 유지한 채 현재 DOM에 다시 적용한다(동적 렌더 직후 호출). */
  function sync() {
    var on = isMasked();
    if (document.body) document.body.classList.toggle("masked", on);
    applyAll(on);
  }

  function aria(el, text) {
    if (!el) return;
    el.setAttribute("data-mask-label", text == null ? "" : String(text));
    applyLabel(el);
  }

  window.ToolMask = { set: set, get: isMasked, aria: aria, sync: sync };
})();
