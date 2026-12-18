/* Emoji Secret - living level map. Adds a decoration layer (.mp-fx) between each land picture and its dark "locked" veil.
   Nothing in map.js changes: we watch the map world and (re)build the layer whenever the game redraws a land.
   Positions are percentages of the land picture, so they scale with it; x is mirrored for Arabic (the picture is mirrored).

   Weak-phone protection:
     levels  3 = full, 2 = medium, 1 = light (a few clouds + one bird), 0 = off
     Auto    start level from the device (memory / cores / battery saver / data saver), then a 3 s frame-rate check on the real map:
             if it is slower than ~40 fps the level drops one step and is checked again; the result is remembered on this phone.
     Manual  a "Map animation" row in the map menu: Auto / Full / Light / Off.                                                       */
(function () {
  "use strict";
  var KP = "es_fx_pref", KA = "es_fx_auto";
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  var reduce = false; try { reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}
  if (reduce) return;
  var P = "fx/";
  var STRIP = { bird1: [150, 112], bird2: [150, 109], bird3: [150, 103], falcon: [190, 117], dragonfly: [110, 86] };

  /* ---------- level ---------- */
  function guess() {
    var mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency, c = navigator.connection || {};
    if ((mem && mem <= 1) || (cores && cores <= 2)) return 1;
    if ((mem && mem <= 2) || (cores && cores <= 4) || c.saveData) return 2;
    return 3;
  }
  function pref() { var p = ls(KP); return p === "0" || p === "1" || p === "3" ? p : "auto"; }
  function level() {
    var p = pref(); if (p !== "auto") return +p;
    var a = ls(KA); return a !== null && /^[0-3]$/.test(a) ? Math.min(+a, guess()) : guess();
  }

  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build(land, rtl, L) {
    var R = rnd(1000 + land * 77), root = document.createElement("div"); root.className = "mp-fx"; root.setAttribute("aria-hidden", "true");
    var mx = function (x) { return rtl ? 100 - x : x; };
    var nCloud = 0, nCross = 0, nWander = 0;
    function box(cls, x, y, w, vars) {                         // absolutely placed wrapper; x,y,w are % of the land picture
      var d = document.createElement("div"); d.className = "fx-a " + cls;
      d.style.top = y + "%"; d.style.width = w + "%"; if (x !== null) d.style.left = x + "%";
      for (var k in vars) d.style.setProperty("--" + k, vars[k]);
      root.appendChild(d); return d;
    }
    function img(parent, name) { var i = document.createElement("img"); i.src = P + name + ".webp"; i.alt = ""; i.draggable = false; i.decoding = "async"; parent.appendChild(i); return i; }
    function strip(parent, name, cls, fd) {                    // flipbook sprite: frames side by side in one image
      var s = STRIP[name], d = document.createElement("div"); d.className = "fx-strip " + (cls || "");
      d.style.aspectRatio = s[0] + " / " + s[1]; d.style.backgroundImage = "url(" + P + name + ".webp)"; d.style.setProperty("--fd", fd + "s"); parent.appendChild(d); return d;
    }
    function dly(d) { return "-" + (R() * d).toFixed(1) + "s"; }

    // ---- building blocks (each one checks the level) ----
    function cloud(n, y, w, d, o) {
      if (++nCloud > (L >= 3 ? 9 : L === 2 ? 3 : 2)) return;
      var b = box("fx-cloud", null, y, w, { d: d + "s", dl: dly(d), o: o, tr: ((100 + w) / w * 100).toFixed(0) + "%" }); img(b, "cloud_0" + n);
    }
    function cross(kind, y, w, d, dy, bd) {                    // something flying left -> right once per cycle
      if (++nCross > (L >= 3 ? 9 : L === 2 ? 2 : 1)) return;
      var b = box("fx-fly", null, y, w, { d: d + "s", dl: dly(d), tr: ((100 + w) / w * 100).toFixed(0) + "%", dy: dy + "%" }), h = document.createElement("div");
      h.className = "fx-bob"; h.style.setProperty("--bd", (bd || 2.4) + "s"); b.appendChild(h);
      if (STRIP[kind]) strip(h, kind, "", kind === "falcon" ? .8 : .5); else img(h, kind);
    }
    function wander(kind, x, y, w, d, r) {                     // butterflies, dragonflies
      if (L < 2 || ++nWander > (L >= 3 ? 9 : 1)) return;
      var vars = { d: d + "s", dl: dly(d) }, s = r || 4;
      ["a", "b", "c"].forEach(function (k) { vars[k + "x"] = ((R() - .5) * s * 100).toFixed(0) + "%"; vars[k + "y"] = ((R() - .5) * s * 70).toFixed(0) + "%"; });
      var b = box("fx-wander", mx(x), y, w, vars);
      if (STRIP[kind]) strip(b, kind, "n2", .14); else { var f = document.createElement("div"); f.className = "fx-flap"; b.appendChild(f); img(f, kind); }
    }
    function twinkle(kind, x, y, w, d) {
      var b = box("fx-tw", mx(x), y, w, { d: d + "s", dl: dly(d), fx: ((R() - .5) * 120).toFixed(0) + "%", fy: (-40 - R() * 80).toFixed(0) + "%" }); img(b, kind);
    }
    function ray(kind, x, w, d) { if (L < 3) return; var b = box("fx-ray", mx(x), -3, w, { d: d + "s", dl: dly(d) }); img(b, kind); }
    function floatBy(kind, x, y, w, d) { if (L < 2) return; var b = box("fx-float", mx(x), y, w, { d: d + "s", dl: dly(d) }); img(b, kind); }
    function rise(kind, x, y, w, d, dx, dy, o, minL) {
      if (L < (minL || 3)) return;
      var b = box("fx-rise", mx(x), y, w, { d: d + "s", dl: dly(d), dx: (rtl ? -dx : dx) + "%", dy: dy + "%", o: o || .85 }); img(b, kind);
    }
    function fall(kind, x, y, w, d, dx, dy) {
      var b = box("fx-fall", mx(x), y, w, { d: d + "s", dl: dly(d), dx: (rtl ? -dx : dx) + "%", dy: dy + "%", rot: (R() > .5 ? 1 : -1) * (180 + R() * 200) + "deg" });
      var s = document.createElement("div"); s.className = "fx-sway"; s.style.animationDuration = (2 + R() * 2).toFixed(1) + "s"; b.appendChild(s); img(s, kind);
    }
    function scatter(n, kinds, box0, wRange, dRange) {         // n random twinkles inside [x0,y0,x1,y1]
      n = L >= 3 ? n : L === 2 ? Math.ceil(n * .4) : 0;
      for (var i = 0; i < n; i++) twinkle(kinds[i % kinds.length], box0[0] + R() * (box0[2] - box0[0]), box0[1] + R() * (box0[3] - box0[1]), wRange[0] + R() * (wRange[1] - wRange[0]), dRange[0] + R() * (dRange[1] - dRange[0]));
    }

    // ---- the three lands ----
    if (land === 0) {                                          // moonlit citadel: purple night, crystals, wisps
      cloud(3, 7, 30, 110, .75); cloud(7, 33, 26, 140, .6); cloud(4, 58, 28, 125, .6); cloud(1, 86, 34, 100, .7);
      cross("owl", 12, 13, 70, 8, 3); cross("bird2", 30, 7, 55, -6, 2.2);
      ray("rays_cool", 6, 30, 11);
      floatBy("crystal_2", 5, 24, 6, 6); floatBy("crystal_1", 90, 55, 6, 7); floatBy("crystal_4", 8, 79, 6, 5.5); floatBy("crystal_3", 91, 15, 7, 6.5);
      rise("wisp_1", 23, 27, 5, 8, 20, -170); rise("wisp_2", 61, 34, 5, 9, -15, -160); rise("wisp_3", 87, 81, 5, 7.5, 10, -150);
      scatter(10, ["orb_blue", "orb_white", "sparkle_blue", "sparkle_pink"], [4, 8, 96, 92], [2.6, 4.6], [2.5, 5]);
      wander("butterfly2", 44, 70, 5, 24, 4); wander("butterfly2", 76, 46, 5, 28, 3.5);
    } else if (land === 1) {                                   // sunrise highlands: green valley, blossom tree, river
      cloud(1, 5, 28, 105, .8); cloud(8, 24, 24, 130, .55); cloud(6, 66, 26, 115, .5); cloud(4, 92, 32, 100, .65);
      cross("bird1", 13, 7, 48, -5, 2.2); cross("bird3", 38, 6.5, 62, 7, 2);
      ray("rays_warm", -2, 34, 10);
      wander("butterfly1", 30, 82, 4.5, 20, 4); wander("butterfly3", 57, 68, 4.5, 24, 4); wander("butterfly2", 20, 62, 4.5, 26, 3.5);
      var pet = ["petal_1", "petal_2", "petal_3", "petal_4", "petal_6", "leaf_1"], np = L >= 3 ? 7 : L === 2 ? 3 : 0;
      for (var i = 0; i < np; i++) fall(pet[i % pet.length], 5 + R() * 12, 28 + R() * 6, i % 6 === 5 ? 2.4 : 3.4, 10 + R() * 5, 500 + R() * 400, 1000 + R() * 600);
      rise("smoke", 83, 17, 3.6, 6, 40, -260, .75, 2); rise("smoke", 83, 17, 3.6, 6, 40, -260, .75, 3); rise("smoke", 66.5, 21, 3, 7, 40, -240, .7, 3);
      wander("dragonfly", 84, 63, 7, 14, 3);
      scatter(9, ["orb_gold", "sparkle_gold", "orb_gold"], [6, 55, 94, 96], [2.2, 4], [2.5, 5]);
    } else {                                                   // golden sands: desert island above the clouds
      cloud(5, 13, 30, 115, .75); cloud(2, 30, 26, 135, .6); cloud(6, 55, 28, 125, .55); cloud(8, 82, 34, 105, .7); cloud(3, 92, 32, 120, .65);
      cross("falcon", 9, 11, 60, 6, 3); cross("carpet", 19, 13, 85, -4, 3.4); cross("bird3", 33, 6.5, 58, 7, 2);
      ray("rays_warm", 52, 36, 11);
      wander("butterfly3", 80, 36, 4.2, 22, 3); wander("butterfly3", 30, 52, 4.2, 26, 3);
      scatter(11, ["sparkle_gold", "orb_gold", "sparkle_gold", "orb_white"], [18, 3, 92, 80], [2.4, 4.4], [2.5, 5]);
    }
    root.dataset.level = L;
    return root;
  }

  /* ---------- attach to the map ---------- */
  var probing = false, passed = false;
  function apply(w) {
    var im = w.querySelector(".mp-img"); if (!im || w.querySelector(".mp-fx")) return;
    var L = level(); if (L <= 0) return;
    var m = /land(\d)/.exec(im.getAttribute("src") || ""); if (!m) return;
    var rtl = /-1/.test(im.style.transform || ""), veil = w.querySelector(".mp-veil"), fx;
    try { fx = build(+m[1] - 1, rtl, L); } catch (e) { return; }
    if (veil) w.insertBefore(fx, veil); else im.after(fx);
    if (pref() === "auto") setTimeout(function () { probe(w); }, 900);
  }
  function rebuild(w) { var o = w.querySelector(".mp-fx"); if (o) o.remove(); apply(w); }

  /* frame-rate check: median frame time over ~3 s while the map is on screen */
  function probe(w) {
    if (probing || passed || pref() !== "auto" || !w.querySelector(".mp-fx")) return;
    probing = true;
    var last = 0, dts = [], t0 = 0, tries = 0;
    function done(ok, slow) {
      probing = false;
      if (!ok) return;                                         // tab hidden / map closed: try again next time the map opens
      if (slow) { var n = Math.max(0, level() - 1); ls(KA, String(n)); rebuild(w); } else passed = true;
    }
    function tick(t) {
      var view = document.querySelector(".mp-view");
      if (document.hidden || !view || view.classList.contains("hidden") || !w.querySelector(".mp-fx")) return done(false);
      if (!t0) t0 = t;
      if (last) { var d = t - last; if (d < 250) dts.push(d); }   // ignore long gaps (scroll start, tab switch)
      last = t;
      if (t - t0 < 3000) return requestAnimationFrame(tick);
      if (dts.length < 25) { if (++tries < 3) { last = 0; t0 = 0; dts = []; return requestAnimationFrame(tick); } return done(false); }
      dts.sort(function (a, b) { return a - b; });
      var med = dts[Math.floor(dts.length / 2)], p90 = dts[Math.floor(dts.length * .9)];
      done(true, med > 25 || p90 > 45);                        // below ~40 fps typical, or frequent long frames
    }
    requestAnimationFrame(tick);
  }

  /* ---------- "Map animation" row in the map menu ---------- */
  var TX = {
    en: { t: "Map animation", auto: "Auto", "3": "Full", "1": "Light", "0": "Off" },
    ar: { t: "حركة الخريطة", auto: "تلقائي", "3": "كاملة", "1": "خفيفة", "0": "متوقفة" },
    fr: { t: "Animation de la carte", auto: "Auto", "3": "Complète", "1": "Légère", "0": "Désactivée" }
  };
  function lg() { return (typeof lang === "string" && TX[lang]) ? lang : "en"; }
  var ORDER = ["auto", "3", "1", "0"];
  function prefRow(sheet, w) {
    if (!sheet.querySelector(".mp-sh-head") || sheet.querySelector(".fx-pref")) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "fx-pref";
    function paint() { var t = TX[lg()]; b.innerHTML = '<span class="fx-pi">✨</span><span class="fx-pt">' + t.t + '</span><b class="fx-pv">' + t[pref()] + "</b>"; }
    b.onclick = function () {
      var next = ORDER[(ORDER.indexOf(pref()) + 1) % ORDER.length];
      ls(KP, next === "auto" ? null : next); if (next === "auto") ls(KA, null);   // choosing Auto starts a fresh check
      paint(); rebuild(w);
    };
    paint(); sheet.appendChild(b);
  }

  function hook() {
    var w = document.querySelector(".mp-world"), sh = document.querySelector(".mp-sheet"); if (!w || !sh) return false;
    if (!w._fxOn) {
      w._fxOn = 1;
      new MutationObserver(function () { apply(w); }).observe(w, { childList: true });
      new MutationObserver(function () { prefRow(sh, w); }).observe(sh, { childList: true });
    }
    apply(w); return true;
  }
  if (!hook()) { var mo = new MutationObserver(function () { if (hook()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
