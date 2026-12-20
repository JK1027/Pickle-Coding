/* 수학도구 개별 페이지 공통 껍데기 — breadcrumb·같은 분류의 다른 도구 자동 생성 */
(function () {
  "use strict";
  var data = window.MATH_TOOLS;
  if (!data || !Array.isArray(data.tools)) return;
  var id = document.body.getAttribute("data-tool");
  if (!id) return;

  var tool = null, cat = null;
  data.tools.forEach(function (t) { if (t.id === id) tool = t; });
  if (!tool) return;
  data.categories.forEach(function (c) { if (c.id === tool.cat) cat = c; });
  if (!cat) cat = { id: tool.cat, label: tool.cat, short: tool.cat };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  document.querySelectorAll("[data-crumb-cat]").forEach(function (el) { el.textContent = cat.label; });
  document.querySelectorAll("[data-crumb-title]").forEach(function (el) { el.textContent = tool.title; });
  document.querySelectorAll("[data-head-cat]").forEach(function (el) { el.textContent = cat.label; });
  document.querySelectorAll("[data-hub-link]").forEach(function (el) { el.setAttribute("href", "../../index.html#" + cat.id); });

  var rel = document.getElementById("related");
  if (!rel) return;
  var others = data.tools.filter(function (t) { return t.cat === tool.cat && t.id !== tool.id; });
  var html = "";
  if (others.length) {
    html += '<h2>같은 분류의 다른 도구</h2><div class="related-grid">';
    html += others.map(function (t) {
      return '<a class="mini-card" data-cat="' + esc(t.cat) + '" href="../../' + esc(t.path).replace(/^\.\//, "") + '">' +
        '<span class="mi" aria-hidden="true">' + esc(t.icon) + '</span>' +
        '<span><b>' + esc(t.title) + '</b><small>' + esc(t.kicker) + '</small></span></a>';
    }).join("");
    html += '</div>';
  }
  rel.innerHTML = html;

  var back = document.getElementById("backRow");
  if (back) {
    back.innerHTML = '<a class="btn btn-ghost" href="../../index.html#' + esc(cat.id) + '">← ' + esc(cat.label) + ' 도구 목록으로</a>' +
      ' <a class="btn btn-ghost" href="../../index.html">🧰 수학도구 허브</a>';
  }
})();
