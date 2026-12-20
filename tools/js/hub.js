/* 수학도구 허브 — 분류 탭 + registry.js 기반 카드 렌더링 */
(function () {
  "use strict";
  var data = window.MATH_TOOLS;
  if (!data || !Array.isArray(data.tools)) return;

  var cats = data.categories || [];
  var tools = data.tools || [];
  var catLabel = {};
  cats.forEach(function (c) { catLabel[c.id] = c.label; });

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cardHTML(t) {
    var chip = (catLabel[t.cat] || t.cat) + (t.unit ? " · " + t.unit : "");
    return '' +
      '<a class="tool-card" data-cat="' + esc(t.cat) + '" data-tool="' + esc(t.id) + '" href="' + esc(t.path) + '">' +
        '<div class="tool-card-top">' +
          '<span class="tool-ico" aria-hidden="true">' + esc(t.icon) + '</span>' +
          '<span class="cat-chip">' + esc(chip) + '</span>' +
        '</div>' +
        '<div class="tool-card-body">' +
          '<span class="tool-kicker">' + esc(t.kicker) + '</span>' +
          '<h3>' + esc(t.title) + '</h3>' +
          '<p>' + esc(t.desc) + '</p>' +
          '<ul class="tags">' + (t.tags || []).map(function (g) { return '<li class="tag">' + esc(g) + '</li>'; }).join("") + '</ul>' +
          '<span class="enter">실험 열기 <span class="arw" aria-hidden="true">→</span></span>' +
        '</div>' +
      '</a>';
  }

  /* 1) 카테고리별 카드 그리기 + 개수 반영 */
  cats.forEach(function (c) {
    var list = tools.filter(function (t) { return t.cat === c.id; });
    var grid = document.querySelector('[data-grid="' + c.id + '"]');
    if (grid) {
      if (c.groups && c.groups.length) {
        var defaultGroup = c.groups[0].id;
        grid.classList.remove("tool-grid");
        grid.classList.add("tool-groups");
        grid.innerHTML = c.groups.map(function (g) {
          var glist = list.filter(function (t) { return (t.group || defaultGroup) === g.id; });
          if (!glist.length) return "";
          return '<section class="tool-group" data-group="' + esc(g.id) + '" aria-label="' + esc(g.label) + '">' +
            '<div class="group-head">' +
              '<span class="group-ico" aria-hidden="true">' + esc(g.icon || "") + '</span>' +
              '<h3>' + esc(g.label) + '</h3>' +
              '<span class="group-count">' + glist.length + '종</span>' +
              (g.desc ? '<p>' + esc(g.desc) + '</p>' : '') +
            '</div>' +
            '<div class="tool-grid">' + glist.map(cardHTML).join("") + '</div>' +
          '</section>';
        }).join("");
      } else {
        grid.innerHTML = list.map(cardHTML).join("");
      }
    }
    document.querySelectorAll('[data-count="' + c.id + '"]').forEach(function (el) {
      el.textContent = list.length + "종";
    });
    var sub = document.querySelector('[data-cat="' + c.id + '"] .tab-sub');
    if (sub) sub.textContent = c.sub;
  });
  var totalEl = document.querySelector("[data-total]");
  if (totalEl) totalEl.textContent = tools.length + "종";

  /* 2) 분류 탭 (역할: tablist) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".cat-tab"));
  var panels = {};
  document.querySelectorAll(".cat-panel").forEach(function (p) {
    panels[p.getAttribute("data-panel")] = p;
  });
  if (!tabs.length) return;

  var hashes = { common: "#common", g1: "#g1", g2: "#g2", g3: "#g3" };
  var alias = {
    "#common": "common", "#all": "common", "#공통": "common",
    "#g1": "g1", "#grade1": "g1", "#grade-1": "g1",
    "#g2": "g2", "#grade2": "g2", "#grade-2": "g2", "#season2": "g2",
    "#g3": "g3", "#grade3": "g3", "#grade-3": "g3"
  };

  function select(cat, focusTab, keepHash) {
    if (!panels[cat]) return;
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-cat") === cat;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      if (on && focusTab) tab.focus();
    });
    Object.keys(panels).forEach(function (id) {
      panels[id].hidden = id !== cat;
    });
    if (!keepHash && window.history && history.replaceState) {
      try { history.replaceState(null, "", hashes[cat] || location.pathname); } catch (e) {}
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(tab.getAttribute("data-cat"), false); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(i + tabs.length - 1) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        select(next.getAttribute("data-cat"), true);
      }
    });
  });

  function fromHash() {
    var h = (location.hash || "").toLowerCase();
    if (alias[h]) return alias[h];
    return "common";
  }
  window.addEventListener("hashchange", function () { select(fromHash(), false, true); });
  select(fromHash(), false, true);
  /* 해시가 없으면 주소를 #common으로 정리 */
  if (!location.hash && history.replaceState) {
    try { history.replaceState(null, "", hashes.common); } catch (e) {}
  }
})();
