/* Emoji Secret - title screen: logo, real loading bar (pre-loads the big images), "Tap to start" (which also unlocks the sound),
   title theme + start stinger from audio.js. Shown on every launch except: shared-puzzle links (?p=), and automated browsers
   (navigator.webdriver) unless the address has ?splash=1. Fires the "es-splash-done" event when it leaves. */
(function () {
  "use strict";
  var root = document.getElementById("splash");
  if (!root) return;
  var skip = /[?&]p=/.test(location.search) || /[?&]nosplash/.test(location.search) || (navigator.webdriver && !/[?&]splash=1/.test(location.search));
  if (skip) { root.remove(); window.ESSplash = { active: function () { return false; } }; return; }

  var TX = {
    en: { t1: "Emoji", t2: "Secret", tag: "Decode the emojis. Unlock the secret.", load: "Loading…", go: "Tap to start", snd: "Sound" },
    ar: { t1: "إيموجي", t2: "سيكريت", tag: "فكّ رموز الإيموجي واكتشف السر.", load: "جاري التحميل…", go: "اضغط للبدء", snd: "الصوت" },
    fr: { t1: "Emoji", t2: "Secret", tag: "Décode les emojis. Découvre le secret.", load: "Chargement…", go: "Appuie pour jouer", snd: "Son" }
  };
  var l = "en"; try { l = localStorage.getItem("es_lang") || "en"; } catch (e) {} if (!TX[l]) l = "en";
  var t = TX[l], active = true, ready = false, T0 = Date.now(), MIN = 1500;
  root.setAttribute("translate", "no"); root.classList.add("notranslate"); root.dir = l === "ar" ? "rtl" : "ltr";
  root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Emoji Secret");
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  var rays = el("div", "sp-rays"), fl = el("div", "sp-float");
  [["❓", 6, 12, 38], ["🤫", 82, 18, 44], ["💡", 14, 70, 40], ["🧩", 78, 74, 42], ["🔒", 48, 8, 30], ["✨", 90, 46, 30], ["❔", 4, 44, 34]].forEach(function (a, i) {
    var s = el("i", null, a[0]); s.style.cssText = "left:" + a[1] + "%;top:" + a[2] + "%;font-size:" + a[3] + "px;animation-delay:-" + (i * 1.3) + "s"; fl.appendChild(s);
  });
  var logo = el("div", "sp-logo"), li = new Image(); li.src = "icon-512.png"; li.alt = ""; li.width = 148; li.height = 148; li.decoding = "async"; logo.appendChild(li);
  var title = el("h1", "sp-title"); title.append(document.createTextNode(t.t1), el("b", null, t.t2));
  var tag = el("p", "sp-tag", t.tag);
  var cast = el("div", "sp-cast"); ["ghost", "panda", "cat", "cow", "king"].forEach(function (n) { var i = new Image(); i.src = "avatars/" + n + ".webp"; i.alt = ""; i.width = 56; i.height = 56; i.decoding = "async"; cast.appendChild(i); });
  var bottom = el("div", "sp-bottom"), bar = el("div", "sp-bar"), fill = el("i"), msg = el("div", "sp-load", t.load);
  bar.appendChild(fill); bottom.append(bar, msg);
  var snd = el("button", "sp-snd"); snd.type = "button"; snd.setAttribute("aria-label", t.snd);
  function paintSnd() { var on = true; try { var g = window.ESAudio && ESAudio.get(); on = !g || g.music || g.sfx; } catch (e) {} snd.textContent = on ? "🔊" : "🔇"; }
  snd.onclick = function (e) {
    e.stopPropagation(); try { var g = ESAudio.get(), on = g.music || g.sfx; ESAudio.set({ music: !on, sfx: !on }); } catch (er) {} paintSnd();
  };
  var burst = el("div", "sp-burst"), ver = el("div", "sp-ver", "© Emoji Secret");
  root.append(rays, fl, snd, logo, title, tag, cast, bottom, burst, ver); paintSnd();
  try { if (window.ESAudio) ESAudio.title(true); } catch (e) {}                         // title theme (starts now if the browser allows, otherwise on the first tap)

  /* real progress: the big images the map and store need right away */
  var list = ["land1.webp", "land2.webp", "land3.webp", "season1-avatar.webp", "avatars/boy.webp", "avatars/girl1.webp", "rewards/mascot.webp", "rewards/chest3.webp"], done = 0;
  function tickLoad() { done++; fill.style.width = Math.min(100, Math.round(done / (list.length + 1) * 100)) + "%"; if (done >= list.length + 1) finishLoad(); }
  list.forEach(function (u) { var i = new Image(); i.onload = i.onerror = tickLoad; i.src = u; });
  if (document.readyState === "complete") tickLoad(); else window.addEventListener("load", tickLoad);
  setTimeout(function () { if (!ready) { done = list.length; tickLoad(); } }, 6000);      // never wait more than 6 s (slow network)
  function finishLoad() {
    if (ready) return; ready = true;
    var wait = Math.max(0, MIN - (Date.now() - T0));
    setTimeout(function () {
      fill.style.width = "100%"; bar.remove(); msg.remove();
      var b = el("button", "sp-go", t.go); b.type = "button"; b.onclick = go; bottom.appendChild(b);
      try { b.focus({ preventScroll: true }); } catch (e) {}
    }, wait);
  }
  document.addEventListener("keydown", function k(e) { if (active && ready && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(); } });

  function go() {
    if (!active) return; active = false;
    root.classList.add("go");
    try { if (window.ESAudio) { ESAudio.play("start"); } } catch (e) {}
    setTimeout(function () { root.classList.add("out"); try { if (window.ESAudio) ESAudio.title(false); } catch (e) {} }, 1100);
    setTimeout(function () { root.remove(); document.dispatchEvent(new Event("es-splash-done")); }, 1850);
  }
  window.ESSplash = { active: function () { return active || !!document.getElementById("splash"); }, skip: go };
})();
