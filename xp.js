/* Emoji Secret - player level (free play).
   The level is NOT stored: it is computed from state.earned (lifetime stars, never reset, already synced with the account).
   Levels 1-10 cost 100 stars each. From level 11: 250 stars, then +5% per level, forever (no cap). */
(function () {
  "use strict";
  var TXT = { en: { lv: "LEVEL", up: "Level {n}!" }, ar: { lv: "المستوى", up: "المستوى {n}!" }, fr: { lv: "NIVEAU", up: "Niveau {n} !" } };
  function cost(n) { return n <= 10 ? 100 : Math.round(250 * Math.pow(1.05, n - 11) / 5) * 5; }
  function info(earned) {
    var e = Math.max(0, Math.floor(Number(earned) || 0)), n = 1, c = cost(1);
    while (e >= c && n < 5000) { e -= c; n++; c = cost(n); }
    return { level: n, cur: e, need: c };
  }
  function L() { var l; try { l = document.documentElement.lang || localStorage.getItem("es_lang") || "en"; } catch (e) { l = "en"; } return TXT[l] || TXT.en; }
  function earned() { try { return typeof state !== "undefined" ? state.earned : 0; } catch (e) { return 0; } }

  var box, elLv, elNum, elLab, elFill, elTxt, last = -1, lastLevel = 0;
  function build() {
    var host = document.getElementById("playView");
    if (!host || document.getElementById("xpBar")) return !!document.getElementById("xpBar");
    box = document.createElement("div"); box.className = "xp"; box.id = "xpBar"; box.setAttribute("translate", "no");
    box.innerHTML = '<div class="xp-lv"><small></small><b></b></div><div class="xp-track"><div class="xp-fill"></div></div><div class="xp-txt"><i>⭐</i><span></span></div>';
    elLv = box.querySelector(".xp-lv"); elLab = elLv.querySelector("small"); elNum = elLv.querySelector("b");
    elFill = box.querySelector(".xp-fill"); elTxt = box.querySelector(".xp-txt span");
    host.insertBefore(box, host.firstChild);
    return true;
  }
  function fmt(n) { return Number(n).toLocaleString("en"); }
  function render(force) {
    if (!build()) return;
    try { box.hidden = !!(window.ESMap && window.ESMap.inLevel && window.ESMap.inLevel()); } catch (x) { /* ignore */ }   // hidden inside map levels, shown in free play + daily
    var e = Number(earned()) || 0, key = e + "|" + (document.documentElement.lang || "");
    if (!force && key === last) return; last = key;
    var i = info(e), t = L();
    elLab.textContent = t.lv; elNum.textContent = i.level;
    elLv.classList.toggle("big", String(i.level).length >= 3);
    elTxt.textContent = fmt(i.cur) + " / " + fmt(i.need);
    var p = i.cur / i.need * 100; elFill.style.width = (i.cur > 0 ? Math.max(p, 4) : 0) + "%";
    box.setAttribute("aria-label", t.lv + " " + i.level + ", " + i.cur + "/" + i.need);
    if (lastLevel && i.level > lastLevel) {
      elLv.classList.remove("pop"); void elLv.offsetWidth; elLv.classList.add("pop");
      try { if (typeof toast === "function") toast("🎉 " + t.up.replace("{n}", i.level)); } catch (x) { /* ignore */ }
    }
    lastLevel = i.level;
  }
  window.ESXp = { info: info, cost: cost, render: render };

  function init() {
    render(true);
    var oa = window.award;
    if (typeof oa === "function" && !oa.__xp) { var w = function () { var r = oa.apply(this, arguments); try { render(); } catch (e) { /* ignore */ } return r; }; w.__xp = true; window.award = w; }
    setInterval(function () { try { render(); } catch (e) { /* ignore */ } }, 1200);   // catches account sync + language switch
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
