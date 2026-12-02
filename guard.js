/* Emoji Secret - translation guard.
   The game has its own EN / AR / FR switch, so the browser's automatic translation must never touch puzzles, clues, words or answers.
   1) every game container is marked translate="no" / class="notranslate" (the page itself also carries the meta tag and html attributes);
   2) answers are never read back from the page text (they come from the puzzle data), so a translator cannot change what is accepted;
   3) if a translator still gets in (html class "translated-*", a foreign html lang, or <font> wrappers inside the game), the page is
      restored from the original data: lang/dir reset, wrappers removed, UI texts and the current puzzle / map re-rendered. */
(function () {
  "use strict";
  var de = document.documentElement;
  var SELECTORS = ["body", "main.shell", "#playView", "#createView", "#howView", "#mapView", "#communityView", "#leaderboardView", "#storeView", "#drawer", ".dr-audio", ".mp-hsound", "#ssModal", ".ss-modal", ".topbar", ".acct-overlay"];

  function appLang() { try { if (typeof lang === "string") return lang; } catch (e) {} try { return localStorage.getItem("es_lang") || "en"; } catch (e) { return "en"; } }
  function mark(root) {
    var list = [];
    if (root && root.nodeType === 1) { list.push(root); try { root.querySelectorAll(SELECTORS.join(",")).forEach(function (n) { list.push(n); }); } catch (e) {} }
    else { de.setAttribute("translate", "no"); de.classList.add("notranslate"); SELECTORS.forEach(function (s) { document.querySelectorAll(s).forEach(function (n) { list.push(n); }); }); }
    list.forEach(function (n) { if (n.getAttribute("translate") !== "no") n.setAttribute("translate", "no"); if (!n.classList.contains("notranslate")) n.classList.add("notranslate"); });
  }
  function syncRoot() {
    var l = appLang(), dir = l === "ar" ? "rtl" : "ltr";
    if (de.getAttribute("lang") !== l) de.setAttribute("lang", l);
    if (de.getAttribute("dir") !== dir) de.setAttribute("dir", dir);
    if (de.classList.contains("translated-ltr")) de.classList.remove("translated-ltr");
    if (de.classList.contains("translated-rtl")) de.classList.remove("translated-rtl");
    if (de.getAttribute("translate") !== "no") de.setAttribute("translate", "no");
    if (!de.classList.contains("notranslate")) de.classList.add("notranslate");
  }
  var pairs = [];                                                      // [<font> a translator inserted, the original text node it replaced]
  function unwrap() {                                                  // put the ORIGINAL text nodes back (fallback: plain text of the wrapper)
    var n = 0;
    pairs.forEach(function (p) { if (p[0].isConnected && p[0].parentNode) { p[0].replaceWith(p[1]); n++; } });
    pairs = [];
    document.querySelectorAll("font").forEach(function (f) { f.replaceWith(document.createTextNode(f.textContent)); n++; });
    document.body.normalize();
    return n;
  }
  function visible(id) { var e = document.getElementById(id); return !!e && !e.classList.contains("hidden"); }

  var stamps = [], busy = false;
  function repair() {
    var now = Date.now(); stamps = stamps.filter(function (t) { return now - t < 60000; });
    if (busy || stamps.length >= 5) return;                            // never loop: at most 5 repairs a minute
    busy = true; stamps.push(now);
    try {
      syncRoot(); unwrap(); mark();
      if (typeof applyLanguage === "function") applyLanguage();       // UI texts straight from the app's own dictionary
      if (visible("mapView") && window.ESMap) window.ESMap.open({});   // map labels / nodes
      else if (visible("playView") && typeof showPuzzle === "function") showPuzzle();   // current puzzle, clue and answer slots from the data
    } catch (e) { /* never break the game */ }
    setTimeout(function () { busy = false; }, 400);
  }
  var timer = 0;
  function later() { clearTimeout(timer); timer = setTimeout(repair, 150); }

  function foreign() {
    return de.classList.contains("translated-ltr") || de.classList.contains("translated-rtl") || de.getAttribute("lang") !== appLang() || de.getAttribute("translate") !== "no";
  }
  mark(); syncRoot();
  if (window.MutationObserver) {
    new MutationObserver(function () { if (foreign()) later(); }).observe(de, { attributes: true, attributeFilter: ["lang", "class", "dir", "translate"] });
    var started = false;
    function watchBody() {
      if (started || !document.body) return; started = true;
      new MutationObserver(function (muts) {
        var hit = false;
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i], gone = null;
          for (var r = 0; r < m.removedNodes.length; r++) if (m.removedNodes[r].nodeType === 3) { gone = m.removedNodes[r]; break; }
          for (var j = 0; j < m.addedNodes.length; j++) {
            var a = m.addedNodes[j];
            if (a.nodeType !== 1) continue;
            if (a.nodeName === "FONT" || (a.querySelector && a.querySelector("font"))) {
              hit = true;
              if (a.nodeName === "FONT" && gone) { pairs.push([a, gone]); if (pairs.length > 600) pairs.shift(); }
            }
            else mark(a);                                              // new game containers (map, modals, community cards...) are marked as they appear
          }
        }
        if (hit) later();
      }).observe(document.body, { childList: true, subtree: true });
    }
    if (document.body) watchBody(); else document.addEventListener("DOMContentLoaded", watchBody);
  }
  window.ESGuard = { repair: repair, mark: mark };
})();
