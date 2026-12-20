(function () {
  "use strict";
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  var themeBtn = document.getElementById("theme-toggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function syncThemeLabel() {
    var light = root.getAttribute("data-theme") === "light";
    if (themeBtn) themeBtn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    if (themeMeta) themeMeta.setAttribute("content", light ? "#f6f8fa" : "#0d1117");
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      syncThemeLabel();
    });
  }

  /* ---------- Suite run animation ---------- */
  var tests = Array.prototype.slice.call(document.querySelectorAll("details.test"));
  var total = tests.length;
  var runbar = document.getElementById("runbar");
  var runLabel = document.getElementById("run-label");
  var progress = document.getElementById("run-progress");
  var heroResult = document.getElementById("hero-result");
  var evalState = document.getElementById("eval-state");
  var rerun = document.getElementById("rerun");
  var timers = [];

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function setRunning(done) {
    runbar.setAttribute("data-state", "running");
    runLabel.textContent = "Running " + done + "/" + total;
    progress.style.width = (total ? (done / total) * 100 : 0) + "%";
    if (heroResult) heroResult.textContent = "running…";
    if (evalState) evalState.textContent = "evaluating";
  }
  function setPassed() {
    runbar.setAttribute("data-state", "passed");
    runLabel.textContent = total + " passed";
    progress.style.width = "100%";
    if (heroResult) heroResult.textContent = total + " passed · 0 failed";
    if (evalState) evalState.textContent = "passed ✓";
  }
  function runSuite() {
    clearTimers();
    if (reduceMotion) { setPassed(); return; }
    setRunning(0);
    var stepMs = Math.max(60, Math.round(1900 / Math.max(total, 1)));
    for (var i = 1; i <= total; i++) {
      (function (n) {
        timers.push(setTimeout(function () {
          if (n < total) setRunning(n); else setPassed();
        }, n * stepMs));
      })(i);
    }
  }
  if (rerun) rerun.addEventListener("click", runSuite);
  runSuite();

  /* ---------- Tag filter + search ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var search = document.getElementById("search");
  var status = document.getElementById("filter-status");
  var empty = document.getElementById("empty");
  var resetBtn = document.getElementById("reset-filters");
  var specs = Array.prototype.slice.call(document.querySelectorAll("section.spec"));
  var active = "all";

  function tagsOf(t) { return (t.getAttribute("data-tags") || "").split(/\s+/).filter(Boolean); }

  function applyFilters() {
    var q = (search && search.value || "").trim().toLowerCase();
    var shown = 0;
    tests.forEach(function (t) {
      var okTag = active === "all" || tagsOf(t).indexOf(active) !== -1;
      var okText = !q || t.textContent.toLowerCase().indexOf(q) !== -1;
      var show = okTag && okText;
      t.hidden = !show;
      if (show) shown++;
    });
    specs.forEach(function (s) {
      var visible = s.querySelectorAll("details.test:not([hidden])").length;
      s.hidden = visible === 0;
      var c = s.querySelector("[data-count]");
      if (c) c.textContent = visible + " passed";
    });
    if (empty) empty.hidden = shown !== 0;
    if (status) {
      var filtering = active !== "all" || q;
      status.textContent = filtering
        ? "Showing " + shown + " of " + total + " tests" + (active !== "all" ? " · @" + active : "") + (q ? " · \u201c" + q + "\u201d" : "")
        : "";
    }
  }

  filterBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      active = b.getAttribute("data-filter");
      filterBtns.forEach(function (x) {
        var on = x === b;
        x.classList.toggle("is-active", on);
        x.setAttribute("aria-pressed", String(on));
      });
      applyFilters();
    });
  });
  if (search) search.addEventListener("input", applyFilters);
  if (resetBtn) resetBtn.addEventListener("click", function () {
    active = "all";
    if (search) search.value = "";
    filterBtns.forEach(function (x) {
      var on = x.getAttribute("data-filter") === "all";
      x.classList.toggle("is-active", on);
      x.setAttribute("aria-pressed", String(on));
    });
    applyFilters();
  });

  // Tag pills inside rows act as filters too
  document.querySelectorAll(".tag").forEach(function (tag) {
    var name = tag.textContent.replace(/^@/, "").trim();
    var match = filterBtns.filter(function (b) { return b.getAttribute("data-filter") === name; })[0];
    if (!match) return;
    tag.style.cursor = "pointer";
    tag.setAttribute("role", "button");
    tag.setAttribute("tabindex", "0");
    tag.setAttribute("title", "Filter by @" + name);
    function go(e) { e.preventDefault(); e.stopPropagation(); match.click(); }
    tag.addEventListener("click", go);
    tag.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") go(e); });
  });

  /* ---------- Expand / collapse all ---------- */
  var expandBtn = document.getElementById("expand-toggle");
  function allOpen() { return tests.every(function (t) { return t.open; }); }
  function syncExpand() {
    if (!expandBtn) return;
    var open = allOpen();
    expandBtn.textContent = open ? "Collapse all" : "Expand all";
    expandBtn.setAttribute("aria-pressed", String(open));
  }
  if (expandBtn) {
    expandBtn.addEventListener("click", function () {
      var open = !allOpen();
      tests.forEach(function (t) { t.open = open; });
      syncExpand();
    });
  }
  tests.forEach(function (t) { t.addEventListener("toggle", syncExpand); });
  syncExpand();

  applyFilters();

  /* ---------- Mobile section menu ---------- */
  var menuBtn = document.getElementById("menu-toggle");
  var menu = document.getElementById("mobile-menu");
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close section menu" : "Open section menu");
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 900) setMenu(false); });
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
