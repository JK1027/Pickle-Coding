/* 가리기(마스크) 공통 도우미 — body.masked + ARIA 누설 차단
   사용법: app.js 앞에 <script src="../../js/mask.js"></script>를 넣고
   - ToolMask.set(true/false) 로 가리기 모드(body.masked)를 켜고 끈다.
   - ToolMask.aria(svg, "그림 설명") 로 그림의 aria-label을 설정하면
     가리기 중에는 "가려진 그림"으로 바뀌어 화면 낭독기로도 정답이 새지 않는다.
   - 가리기 중에는 [aria-live] 영역의 낭독(aria-live)을 잠시 끈다. */
(function () {
  "use strict";

  var HIDDEN_LABEL = "가려진 그림";

  function isMasked() {
    return !!(document.body && document.body.classList.contains("masked"));
  }

  function applyLabel(el) {
    var full = el.getAttribute("data-mask-label");
    if (full === null) return;
    el.setAttribute("aria-label", isMasked() ? HIDDEN_LABEL : full);
  }

  function set(on) {
    on = !!on;
    document.body.classList.toggle("masked", on);

    var i, els;
    /* 그림(SVG·캔버스)의 aria-label */
    els = document.querySelectorAll("[data-mask-label]");
    for (i = 0; i < els.length; i++) applyLabel(els[i]);

    /* aria-live 영역은 가리기 중에는 읽어 주지 않는다 */
    els = document.querySelectorAll("[aria-live]");
    for (i = 0; i < els.length; i++) {
      var el = els[i];
      if (on) {
        if (!el.hasAttribute("data-mask-live")) {
          el.setAttribute("data-mask-live", el.getAttribute("aria-live") || "polite");
        }
        el.setAttribute("aria-live", "off");
        el.setAttribute("aria-hidden", "true");
      } else if (el.hasAttribute("data-mask-live")) {
        el.setAttribute("aria-live", el.getAttribute("data-mask-live"));
        el.removeAttribute("data-mask-live");
        el.removeAttribute("aria-hidden");
      }
    }
  }

  function aria(el, text) {
    if (!el) return;
    el.setAttribute("data-mask-label", text == null ? "" : String(text));
    applyLabel(el);
  }

  window.ToolMask = { set: set, get: isMasked, aria: aria };
})();
