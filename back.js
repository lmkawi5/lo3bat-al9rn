/* Emoji Secret - Android/browser Back button: close the top-most thing instead of leaving the game.
   Order: open popup -> side menu -> lands sheet -> any screen other than the map goes back to the map -> (map) press twice to exit. */
(function () {
  "use strict";
  if (!window.history || !history.pushState) return;
  var $ = function (id) { return document.getElementById(id); };
  var TX = { en: "Press back again to exit", ar: "اضغط رجوع مرة أخرى للخروج", fr: "Appuyez encore sur retour pour quitter" };
  function L() { var l = window.lang; return TX[l] ? l : "en"; }
  function shown(e) {
    if (!e || !e.isConnected) return false;
    if (e.classList.contains("hidden") || e.hidden || e.getAttribute("aria-hidden") === "true") return false;
    var s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return false;
    return e.getClientRects().length > 0;
  }
  function esc(target) {
    var ev = new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true });
    try { target.dispatchEvent(ev); } catch (e) {}
  }
  function topModal() {
    var list = document.querySelectorAll('[aria-modal="true"]'), top = null;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.id === "drawer") continue;
      if (shown(m)) top = m;
    }
    return top;
  }
  function closeModal(m) {
    esc(m);
    if (!shown(m)) return true;
    var b = m.querySelector(".acct-close, .mp-x, .ob-x, [data-close], button[aria-label*='lose'], button[aria-label*='إغلاق'], button[aria-label*='ermer']");
    if (b) { b.click(); if (!shown(m)) return true; }
    try { m.click(); } catch (e) {}                                   // backdrop click
    if (!shown(m)) return true;
    try { m.remove(); } catch (e) {}
    return true;
  }
  function toast() {
    var t = $("esBackToast");
    if (!t) { t = document.createElement("div"); t.id = "esBackToast"; t.setAttribute("role", "status");
      t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:rgba(20,20,30,.92);color:#fff;padding:10px 18px;border-radius:999px;font:600 14px system-ui,sans-serif;z-index:99999;pointer-events:none;transition:opacity .25s;max-width:86vw;text-align:center";
      document.body.appendChild(t); }
    t.textContent = TX[L()]; t.style.opacity = "1";
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = "0"; }, 1800);
  }
  var armed = false;
  function push() { try { history.pushState({ es: 1 }, "", location.href); } catch (e) {} }
  /* returns true when it closed / moved something */
  function handle() {
    var m = topModal(); if (m) return closeModal(m);
    var dr = $("drawer"); if (dr && dr.classList.contains("open")) { var c = dr.querySelector(".dr-close"); if (c) c.click(); return true; }
    var sh = document.querySelector(".mp-sheet"); if (sh && shown(sh)) { var x = sh.querySelector(".mp-x"); if (x) x.click(); return true; }
    var sp = $("splash"); if (sp && shown(sp)) return false;
    if (!shown($("mapView"))) {
      if (window.ESMap) { window.ESMap.open({}); return true; }
    }
    return false;
  }
  /* ---- inside the Android app: use the native back-button event (Capacitor App plugin). History tricks are not reliable in a WebView ---- */
  var nativeOn = false, lastBack = 0;
  function nativePlugin() { var C = window.Capacitor; return C && C.Plugins && C.Plugins.App && C.Plugins.App.addListener ? C.Plugins.App : null; }
  function setupNative() {
    if (nativeOn) return true;
    var App = nativePlugin(); if (!App) return false;
    nativeOn = true;
    App.addListener("backButton", function () {
      if (handle()) return;                                         // closed a popup / menu, or went back to the map
      var now = Date.now();
      if (now - lastBack < 2000) { try { App.exitApp(); } catch (e) {} return; }   // second press within 2 s: leave
      lastBack = now; toast();
    });
    return true;
  }
  if (!setupNative()) {
    var tries = 0, iv = setInterval(function () { if (setupNative() || ++tries > 10) clearInterval(iv); }, 300);
  }
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) return;   // app: no history sentinel at all
  document.addEventListener("pointerdown", function () {   // user is active again: restore the sentinel
    if (history.state && history.state.es === 0) { clearTimeout(armed); push(); }
  }, true);
  try { history.replaceState({ es: 0 }, "", location.href); } catch (e) {}
  push();
  window.addEventListener("popstate", function () {
    if (nativeOn) return;
    if (handle()) { push(); return; }
    // at home: first back shows a hint, a second one within 2s leaves the app
    toast();
    clearTimeout(armed); armed = setTimeout(push, 2000);
  });
})();
