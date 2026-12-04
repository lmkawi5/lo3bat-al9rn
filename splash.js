/* Emoji Secret - title screen (full-screen artwork + real buttons). Shown at every launch except shared-puzzle links (?p=),
   ?nosplash, and automated browsers (navigator.webdriver) unless ?splash=1. Fires "es-splash-done" when it leaves.
   Buttons: Play -> map; Store / Ranking / Community -> that screen; Rewards -> weekly login rewards. */
(function () {
  "use strict";
  var root = document.getElementById("splash");
  if (!root) return;
  var skip = /[?&]p=/.test(location.search) || /[?&]nosplash/.test(location.search) || (navigator.webdriver && !/[?&]splash=1/.test(location.search));
  if (skip) { root.remove(); window.ESSplash = { active: function () { return false; } }; return; }

  var TX = {
    en: { play: "Play", load: "Loading…", store: "Store", rank: "Ranking", comm: "Community", rew: "Rewards", lang: "Language", snd: "Sound", me: "Profile" },
    ar: { play: "ابدأ اللعبة", load: "جاري التحميل…", store: "المتجر", rank: "الترتيب", comm: "المجتمع", rew: "المكافآت", lang: "اللغة", snd: "الصوت", me: "الحساب" },
    fr: { play: "Jouer", load: "Chargement…", store: "Boutique", rank: "Classement", comm: "Communauté", rew: "Récompenses", lang: "Langue", snd: "Son", me: "Profil" }
  };
  var active = true, ready = false, T0 = Date.now(), MIN = 1400, parts = {};
  function L() { var l = "en"; try { l = (typeof lang === "string" && lang) || localStorage.getItem("es_lang") || "en"; } catch (e) {} return TX[l] ? l : "en"; }
  function t(k) { return TX[L()][k]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function img(src, cls, w, h) { var i = new Image(); i.src = src; i.alt = ""; i.width = w; i.height = h; i.className = cls; i.decoding = "async"; i.draggable = false; return i; }
  root.setAttribute("translate", "no"); root.classList.add("notranslate"); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Emoji Secret");

  /* ---- decorative glowing question marks ---- */
  var q = el("div", "sp-q");
  [["?", 6, 20, 54], ["?", 84, 34, 44], ["?", 10, 58, 40], ["?", 88, 62, 56], ["?", 46, 8, 34]].forEach(function (a, i) {
    var s = el("i", null, a[0]); s.style.cssText = "left:" + a[1] + "%;top:" + a[2] + "%;font-size:" + a[3] + "px;animation-delay:-" + (i * 1.7) + "s"; q.appendChild(s);
  });

  /* ---- top bar: language, sound, profile ---- */
  var top = el("div", "sp-top"), pill = el("label", "sp-pill"), sel = el("select"); pill.append(el("span", null, "🌐"), sel);
  (function () { var src = document.getElementById("language"); if (!src) { pill.hidden = true; return; } for (var i = 0; i < src.options.length; i++) { var o = el("option", null, src.options[i].textContent); o.value = src.options[i].value; sel.appendChild(o); } sel.value = src.value; })();
  sel.onchange = function () { var src = document.getElementById("language"); if (!src) return; src.value = sel.value; src.dispatchEvent(new Event("change", { bubbles: true })); paint(); };
  var snd = el("button", "sp-ic"); snd.type = "button";
  function paintSnd() { var on = true; try { var g = window.ESAudio && ESAudio.get(); on = !g || g.music || g.sfx; } catch (e) {} snd.textContent = on ? "🔊" : "🔇"; }
  snd.onclick = function () { try { var g = ESAudio.get(), on = g.music || g.sfx; ESAudio.set({ music: !on, sfx: !on }); } catch (e) {} paintSnd(); };
  var me = el("button", "sp-ic", "👤"); me.type = "button"; me.onclick = function () { leave("profile"); };
  top.append(pill, el("span", "sp-sp"), snd, me);

  /* ---- artwork ---- */
  var stage = el("div", "sp-stage");
  stage.append(img("rewards/title-logo.webp", "sp-logo", 552, 400), img("rewards/title-hero.webp", "sp-hero", 456, 432));

  /* ---- stars + buttons ---- */
  var stars = el("div", "sp-stars"); var pts = 0; try { pts = (typeof state === "object" && state && state.points) || 0; } catch (e) {} stars.append(el("span", null, "⭐"), el("span", null, String(pts)));
  var play = el("button", "sp-play"); play.type = "button"; play.disabled = true;
  var playTx = el("span"), tri = el("span", "sp-tri", "▶"), prog = el("i", "sp-prog"); play.append(tri, playTx, prog);
  play.onclick = function () { leave("play"); };
  var menu = el("div", "sp-menu");
  [["store", "🛒", "store"], ["leaderboard", "🏆", "rank"], ["community", "👥", "comm"], ["rewards", "🎁", "rew"]].forEach(function (m) {
    var b = el("button", "sp-m"); b.type = "button"; b.disabled = true; b.append(el("b", null, m[1]), el("span", null, "")); b._k = m[0]; b._t = m[2]; b.onclick = function () { leave(m[0]); }; menu.appendChild(b);
  });
  var bottom = el("div", "sp-bottom"); bottom.append(play, menu);
  root.append(q, top, stars, stage, bottom);

  function paint() {
    var l = L(); root.dir = l === "ar" ? "rtl" : "ltr"; pill.title = t("lang"); snd.setAttribute("aria-label", t("snd")); me.setAttribute("aria-label", t("me"));
    playTx.textContent = ready ? t("play") : t("load"); tri.style.display = ready ? "" : "none"; tri.style.transform = l === "ar" ? "scaleX(-1)" : "";
    [].forEach.call(menu.children, function (b) { b.lastChild.textContent = t(b._t); b.setAttribute("aria-label", t(b._t)); });
    paintSnd();
  }
  paint();
  try { if (window.ESAudio) ESAudio.title(true); } catch (e) {}                         // title theme (starts now if the browser allows, otherwise on the first tap)

  /* ---- real loading: the big images the map / store need right away ---- */
  var list = ["land1.webp", "land2.webp", "land3.webp", "season1-avatar.webp", "avatars/boy.webp", "avatars/girl1.webp", "rewards/mascot.webp", "rewards/chest3.webp", "rewards/title-logo.webp", "rewards/title-hero.webp"], done = 0;
  function tickLoad() { done++; prog.style.width = Math.min(100, Math.round(done / (list.length + 1) * 100)) + "%"; if (done >= list.length + 1) finishLoad(); }
  list.forEach(function (u) { var i = new Image(); i.onload = i.onerror = tickLoad; i.src = u; });
  if (document.readyState === "complete") tickLoad(); else window.addEventListener("load", tickLoad);
  setTimeout(function () { if (!ready) { done = list.length; tickLoad(); } }, 6000);      // never wait more than 6 s on a slow network
  function finishLoad() {
    if (ready) return; ready = true;
    setTimeout(function () {
      prog.style.width = "100%"; setTimeout(function () { prog.remove(); }, 250);
      play.disabled = false; [].forEach.call(menu.children, function (b) { b.disabled = false; }); paint();
      try { play.focus({ preventScroll: true }); } catch (e) {}
    }, Math.max(0, MIN - (Date.now() - T0)));
  }
  document.addEventListener("keydown", function (e) { if (active && ready && (e.key === "Enter" || e.key === " ") && document.activeElement === document.body) { e.preventDefault(); leave("play"); } });

  function leave(action) {
    if (!active || !ready) return; active = false;
    try { if (window.ESAudio) ESAudio.play(action === "play" ? "start" : "tap"); } catch (e) {}
    setTimeout(function () { root.classList.add("out"); try { if (window.ESAudio) ESAudio.title(false); } catch (e) {} }, action === "play" ? 700 : 150);
    setTimeout(function () {
      root.remove(); document.dispatchEvent(new Event("es-splash-done"));
      setTimeout(function () {
        try {
          if (action === "profile") { var p = document.getElementById("mpProfile"); if (p) p.click(); }
          else if (action === "rewards") { if (window.ESLoginReward) ESLoginReward.open(); }
          else if (action !== "play" && window.ESDrawer) ESDrawer.go(action);
        } catch (e) {}
      }, 350);
    }, action === "play" ? 1300 : 750);
  }
  window.ESSplash = { active: function () { return active || !!document.getElementById("splash"); }, skip: function () { leave("play"); } };
})();
