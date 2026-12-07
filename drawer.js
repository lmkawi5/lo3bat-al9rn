/* Emoji Secret - map-first navigation: ☰ side drawer + "← Map" bar.
   The Level Map is the home screen. Everything else (Daily Challenge, Community, Create, Ranking, Store, How to play,
   Free play) lives in a slide-out drawer. The original tab buttons stay in the page (hidden by drawer.css) and the drawer
   simply clicks them, so Store / Community / Ranking code is untouched. Loaded after map.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var M = window.ESMap;
  if (!M || !$("playView") || typeof setView !== "function") return;

  var TX = {
    en: { menu: "Menu", map: "Level map", daily: "Daily Challenge", free: "Free play", home: "Map", close: "Close menu", open: "Open menu" },
    ar: { menu: "القائمة", map: "خريطة المراحل", daily: "التحدي اليومي", free: "لعب حر", home: "الخريطة", close: "إغلاق القائمة", open: "فتح القائمة" },
    fr: { menu: "Menu", map: "Carte des niveaux", daily: "Défi du jour", free: "Jeu libre", home: "Carte", close: "Fermer le menu", open: "Ouvrir le menu" }
  };
  function L() { return (typeof lang === "string" && TX[lang]) ? lang : "en"; }
  function tx(k) { return TX[L()][k] || TX.en[k]; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function tab(v) { return document.querySelector('.tab[data-view="' + v + '"]'); }
  function playTab() { var t = tab("play"); if (t) t.click(); }
  function label(v, fallback) { var t = tab(v); var s = t ? (t.textContent || "").replace(/\s+/g, " ").trim() : ""; return s || fallback; }

  /* ---------- header: ☰ button (before the logo) ---------- */
  var top = document.querySelector(".topbar"), brand = top && top.querySelector(".brand");
  var menuBtn = el("button", "menu-btn", "☰"); menuBtn.type = "button"; menuBtn.id = "menuBtn";
  menuBtn.setAttribute("aria-haspopup", "dialog"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-controls", "drawer");
  if (top && brand) {
    var lead = el("div", "dr-lead"); top.insertBefore(lead, brand); lead.append(menuBtn, brand);
    brand.addEventListener("click", function (e) { e.preventDefault(); go("map"); });
  }

  /* ---------- drawer ---------- */
  var drawer = el("aside", "drawer"); drawer.id = "drawer"; drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-modal", "true"); drawer.setAttribute("aria-hidden", "true");
  var backdrop = el("div", "dr-backdrop"); backdrop.id = "drawerBackdrop";
  var list = el("nav", "dr-list"); list.setAttribute("aria-label", "Menu");
  var head = el("div", "dr-head"), title = el("strong", "dr-title"), closeBtn = el("button", "dr-close", "✕"); closeBtn.type = "button";
  head.append(el("span", "dr-mark", "🤫"), title, closeBtn);
  var langSel = el("select", "dr-lang"); langSel.setAttribute("aria-label", "Language");
  (function () { var src = $("language"); if (!src) return; for (var i = 0; i < src.options.length; i++) { var o = el("option"); o.value = src.options[i].value; o.textContent = src.options[i].textContent; langSel.appendChild(o); } })();
  langSel.onchange = function () { var src = $("language"); if (!src) return; src.value = langSel.value; src.dispatchEvent(new Event("change", { bubbles: true })); };
  drawer.append(head, list, langSel);
  document.body.append(backdrop, drawer);

  var ITEMS = [
    ["map", "🗺️", function () { return tx("map"); }],
    ["daily", "📅", function () { return tx("daily"); }],
    ["rewards", "🎁", function () { return window.ESLoginReward ? window.ESLoginReward.label() : "Daily rewards"; }],
    ["community", "👥", function () { return label("community", "Community"); }],
    ["create", "✏️", function () { return label("create", "Create"); }],
    ["leaderboard", "🏆", function () { return label("leaderboard", "Ranking"); }],
    ["store", "🛒", function () { return label("store", "Store"); }],
    ["free", "🎮", function () { return tx("free"); }],
    ["how", "❓", function () { return label("how", "How to play"); }],
    ["admin", "🛡️", function () { return window.ESAdmin ? window.ESAdmin.label() : "Admin"; }]
  ];
  function available(k) { if (k === "admin") return !!(window.ESAdmin && window.ESAdmin.isAdmin()); if (k === "rewards") return !!window.ESLoginReward; return k === "map" || k === "daily" || k === "free" || !!tab(k); }

  function paintDrawer() {
    title.textContent = tx("menu"); closeBtn.setAttribute("aria-label", tx("close")); menuBtn.setAttribute("aria-label", tx("open"));
    var cur = screen(); list.innerHTML = ""; var ls0 = $("language"); if (ls0) langSel.value = ls0.value;
    ITEMS.forEach(function (it) {
      if (!available(it[0])) return;
      var b = el("button", "dr-item" + (cur === it[0] || (it[0] === "map" && cur === "level") ? " on" : ""));
      b.type = "button"; b.dataset.go = it[0];
      b.innerHTML = '<span class="dr-ic">' + it[1] + '</span><span class="dr-tx"></span><span class="dr-arrow">›</span>';
      b.querySelector(".dr-tx").textContent = it[2]();
      b.onclick = function () { closeDrawer(true); go(it[0]); };
      list.appendChild(b);
    });
  }

  var lastFocus = null;
  function openDrawer() {
    paintDrawer(); lastFocus = document.activeElement;
    drawer.classList.add("open"); backdrop.classList.add("open"); document.body.classList.add("dr-open");
    drawer.setAttribute("aria-hidden", "false"); menuBtn.setAttribute("aria-expanded", "true");
    var f = drawer.querySelector(".dr-item.on") || drawer.querySelector(".dr-item"); if (f) f.focus();
  }
  function closeDrawer(skipFocus) {
    if (!drawer.classList.contains("open")) return;
    drawer.classList.remove("open"); backdrop.classList.remove("open"); document.body.classList.remove("dr-open");
    drawer.setAttribute("aria-hidden", "true"); menuBtn.setAttribute("aria-expanded", "false");
    if (!skipFocus && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  menuBtn.onclick = function () { drawer.classList.contains("open") ? closeDrawer() : openDrawer(); };
  closeBtn.onclick = function () { closeDrawer(); };
  backdrop.onclick = function () { closeDrawer(); };
  document.addEventListener("keydown", function (e) {
    if (!drawer.classList.contains("open")) return;
    if (e.key === "Escape") { closeDrawer(); return; }
    if (e.key === "Tab") {                                              // keep focus inside the open drawer
      var f = drawer.querySelectorAll("button"); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // swipe the drawer toward its edge to close it
  var tx0 = null;
  drawer.addEventListener("touchstart", function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
  drawer.addEventListener("touchend", function (e) {
    if (tx0 === null) return; var dx = e.changedTouches[0].clientX - tx0; tx0 = null;
    if ((L() === "ar" && dx > 60) || (L() !== "ar" && dx < -60)) closeDrawer();
  }, { passive: true });

  /* ---------- navigation ---------- */
  function go(k) {
    if (k === "map") { M.open({}); return; }
    if (k === "admin") { if (window.ESAdmin) window.ESAdmin.open(); return; }
    if (k === "rewards") { if (window.ESLoginReward) window.ESLoginReward.open(); return; }
    if (k === "daily") { playTab(); cat = "daily"; sharedMode = false; pos = 0; showPuzzle(); return; }
    if (k === "free") { playTab(); if (cat === "daily") cat = "riddle"; sharedMode = false; showPuzzle(); return; }
    var t = tab(k); if (t) t.click();
  }

  /* ---------- "← Map" bar on every screen except the map ---------- */
  var shell = document.querySelector("main.shell");
  var bar = el("div", "dr-back"), backBtn = el("button", "soft-btn dr-back-btn"); backBtn.type = "button";
  backBtn.onclick = function () { M.open({}); };
  bar.appendChild(backBtn); if (shell) shell.insertBefore(bar, shell.firstChild);
  function paintBar() { backBtn.textContent = (L() === "ar" ? "→ " : "← ") + "🗺️ " + tx("home"); }

  // "Start playing" on the How-to page now means "go to the map"
  var btp = $("backToPlay"); if (btp) btp.addEventListener("click", function () { setTimeout(function () { M.open({}); }, 0); });

  /* ---------- which screen is showing (drives drawer.css) ---------- */
  function vis(id) { var e = $(id); return !!e && !e.classList.contains("hidden"); }
  function screen() {
    if (vis("mapView")) return "map";
    if (vis("playView")) return M.inLevel() ? "level" : (typeof cat !== "undefined" && cat === "daily" ? "daily" : "free");
    var m = [["createView", "create"], ["howView", "how"], ["communityView", "community"], ["leaderboardView", "leaderboard"], ["storeView", "store"]];
    for (var i = 0; i < m.length; i++) if (vis(m[i][0])) return m[i][1];
    return "other";
  }
  var raf = 0;
  function sync() { raf = 0; document.body.setAttribute("data-screen", screen()); paintBar(); }
  function schedule() { if (!raf) raf = requestAnimationFrame(sync); }
  if (shell) new MutationObserver(schedule).observe(shell, { subtree: true, attributes: true, attributeFilter: ["class"] });
  var lsel = $("language"); if (lsel) lsel.addEventListener("change", function () { schedule(); if (drawer.classList.contains("open")) paintDrawer(); });

  window.ESDrawer = { open: openDrawer, close: closeDrawer, go: go, screen: screen };

  /* ---------- start on the map (a friend's shared-puzzle link still opens the puzzle) ---------- */
  var shared = /[?&]p=/.test(location.search);
  if (!shared) M.open({});
  sync();
})();
