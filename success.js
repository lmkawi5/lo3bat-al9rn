/* Emoji Secret - "Well done!" window after a correct answer (stage, daily challenge, free play, Community win).
   Shows the stars (and coins, when the answer earned any) that were really awarded; "Continue" closes it.
   Turn it off by setting ENABLED = false. */
(function () {
  "use strict";
  var ENABLED = true;
  var TX = {
    en: { h: "Well done!", msg: "You answered the question correctly", stars: "Stars", coins: "Coins", go: "Continue", close: "Close" },
    ar: { h: "أحسنت!", msg: "لقد أجبت على السؤال بشكل صحيح", stars: "نجوم", coins: "عملات ذهبية", go: "متابعة", close: "إغلاق" },
    fr: { h: "Bravo !", msg: "Tu as répondu correctement à la question", stars: "Étoiles", coins: "Pièces d'or", go: "Continuer", close: "Fermer" }
  };
  function L() { var l = (typeof lang === "string" && lang) || "en"; return TX[l] ? l : "en"; }
  function t(k) { return TX[L()][k]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function img(n, w, h) { var i = new Image(); i.src = "rewards/" + n + ".webp"; i.alt = ""; i.width = w; i.height = h; i.decoding = "async"; i.draggable = false; return i; }
  function sfx(n) { try { if (window.ESAudio && ESAudio.play) ESAudio.play(n); } catch (e) {} }

  var modal = null, lastFocus = null;
  function close() {
    if (!modal) return; document.removeEventListener("keydown", onKey);
    modal.remove(); modal = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function onKey(e) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); close(); } }
  function cell(icon, w, h, n, label) {
    var c = el("div", "ok-cell"), d = el("div"); d.append(el("b", null, "+" + n), el("span", null, label)); c.append(img(icon, w, h), d); return c;
  }
  function show(o) {
    if (!ENABLED || !o) return;
    var pts = Math.max(0, +o.points || 0), coins = Math.max(0, +o.coins || 0);
    if (!pts && !coins) return;
    if (window.ESSplash && ESSplash.active()) return;
    close(); lastFocus = document.activeElement;
    modal = el("div", "ok-modal"); modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-labelledby", "okTitle");
    modal.setAttribute("translate", "no"); modal.classList.add("notranslate"); modal.dir = L() === "ar" ? "rtl" : "ltr";
    var box = el("div", "ok-box");
    var x = el("button", "ok-x", "✕"); x.type = "button"; x.setAttribute("aria-label", t("close")); x.onclick = close;
    var rib = el("div", "ok-ribbon"), h = el("h2", "ok-h", t("h")); h.id = "okTitle"; rib.appendChild(h);
    var panel = el("div", "ok-panel"), msg = el("p", "ok-msg"); msg.append(img("ok-check", 54, 51), el("span", null, t("msg")));
    var rew = el("div", "ok-rew"); if (pts) rew.appendChild(cell("ok-star", 112, 108, pts, t("stars"))); if (coins) rew.appendChild(cell("ok-coins", 121, 108, coins, t("coins")));
    panel.append(msg, rew);
    var go = el("button", "ok-go"); go.type = "button"; go.append(el("span", null, "▶"), el("span", null, t("go"))); go.firstChild.style.transform = L() === "ar" ? "scaleX(-1)" : ""; go.onclick = close;
    var conf = el("div", "ok-conf"), cols = ["#a855f7", "#facc15", "#22c55e", "#f472b6", "#60a5fa"];
    for (var i = 0; i < 16; i++) { var p = el("i"); p.style.cssText = "left:" + Math.round(Math.random() * 100) + "%;background:" + cols[i % cols.length] + ";animation-delay:-" + (Math.random() * 2.8).toFixed(2) + "s;animation-duration:" + (2.2 + Math.random() * 1.6).toFixed(2) + "s"; conf.appendChild(p); }
    var hero = img("ok-hero", 465, 201); hero.className = "ok-hero";
    box.append(el("div", "ok-rays"), x, hero, rib, panel, go, conf);
    modal.appendChild(box); modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.body.appendChild(modal); document.addEventListener("keydown", onKey);
    sfx("fanfare"); try { go.focus({ preventScroll: true }); } catch (e) {}
  }

  /* a correct answer = the player's stars went up (stage, daily, free play, word & math all go through checkAnswer) */
  if (typeof window.checkAnswer === "function") {
    var _c = window.checkAnswer;
    window.checkAnswer = function () {
      var p0 = typeof state === "object" && state ? state.points : 0, r = _c.apply(this, arguments);
      try { var gain = state.points - p0; if (gain > 0) setTimeout(function () { show({ points: gain }); }, 450); } catch (e) {}
      return r;
    };
  }
  window.ESSuccess = { show: show, close: close };
})();
