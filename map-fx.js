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
    } else if (land === 2) {                                   // golden sands: desert island above the clouds
      cloud(5, 13, 30, 115, .75); cloud(2, 30, 26, 135, .6); cloud(6, 55, 28, 125, .55); cloud(8, 82, 34, 105, .7); cloud(3, 92, 32, 120, .65);
      cross("falcon", 9, 11, 60, 6, 3); cross("carpet", 19, 13, 85, -4, 3.4); cross("bird3", 33, 6.5, 58, 7, 2);
      ray("rays_warm", 52, 36, 11);
      wander("butterfly3", 80, 36, 4.2, 22, 3); wander("butterfly3", 30, 52, 4.2, 26, 3);
      scatter(11, ["sparkle_gold", "orb_gold", "sparkle_gold", "orb_white"], [18, 3, 92, 80], [2.4, 4.4], [2.5, 5]);
    } else if (land === 3) {                                   // enchanted meadow: pink blossom tree, portal, floating islands
      cloud(3, 22, 30, 120, .7); cloud(7, 40, 26, 150, .55); cloud(8, 63, 28, 130, .5); cloud(4, 82, 32, 110, .6);
      cross("bird1", 9, 8, 52, -6, 2.2); cross("bird3", 15, 7, 66, 6, 2);
      cross("fox", 90, 12, 75, 0, 1.4); cross("squirrel", 96, 9, 62, 0, 1.2);
      ray("rays_cool", 38, 36, 12);
      wander("butterfly1", 28, 80, 4.5, 22, 4); wander("butterfly3", 62, 58, 4.5, 24, 4); wander("butterfly2", 18, 52, 4.5, 26, 3.5);
      wander("bee", 40, 70, 3.2, 18, 3); wander("fairy_1", 72, 36, 6, 26, 4); wander("fairy_2", 14, 38, 6, 28, 4);
      var mp = ["petal_1", "petal_2", "petal_3", "petal_6", "flower_pink", "flower_white", "flower_purple", "leaf_1"], nm = L >= 3 ? 9 : L === 2 ? 4 : 0;
      for (var i3 = 0; i3 < nm; i3++) fall(mp[i3 % mp.length], 4 + R() * 40, 24 + R() * 8, i3 % 4 === 3 ? 4 : 3, 10 + R() * 6, 400 + R() * 500, 900 + R() * 500);
      floatBy("crystal_1", 7, 36, 5, 6); floatBy("crystal_3", 88, 58, 5, 7);
      scatter(10, ["sparkle_pink", "sparkle_gold", "orb_white", "sparkle_blue"], [6, 24, 94, 90], [2.4, 4.4], [2.5, 5]);
    } else if (land === 4) {                                   // frost kingdom: aurora, ice castle, snowfall
      cloud(7, 24, 26, 160, .35); cloud(3, 52, 30, 190, .3);
      cross("owl_snow", 10, 14, 60, 5, 2.4); cross("penguin_slide", 95, 13, 80, 0, 1.6); cross("bear_run", 91, 13, 95, 0, .7); cross("reindeer", 97, 15, 110, 0, .9);
      ray("rays_cool", 44, 40, 11);
      var ns = L >= 3 ? 16 : L === 2 ? 7 : 0;
      for (var i4 = 0; i4 < ns; i4++) fall(i4 % 3 === 0 ? "snow_flake" : i4 % 3 === 1 ? "snow_1" : "snow_2", 2 + R() * 92, -2 + R() * 12, i4 % 3 === 0 ? 2.8 : i4 % 3 === 1 ? 2.2 : 1.6, 9 + R() * 7, -300 + R() * 700, 1100 + R() * 700);
      scatter(12, ["sparkle_blue", "orb_white", "sparkle_blue", "sparkle_pink"], [6, 3, 96, 92], [2.2, 4], [2.5, 5]);
      floatBy("polar_wave", 6, 74, 12, 5);
    } else if (land === 5) {                                   // coral depths: sunken ship, shell palace, sea life
      cross("fish_angel", 18, 11, 70, -3, 1.6); cross("fish_gold", 30, 12, 48, 4, 1.4); cross("fish_blue", 56, 11, 62, -5, 1.5); cross("fish_pink", 76, 12, 54, 5, 1.6);
      cross("turtle", 44, 15, 105, 3, 3); cross("manta", 11, 18, 115, 4, 3.4); cross("dolphin", 66, 16, 90, -8, 1.8); cross("fish_glass", 88, 11, 66, -4, 1.5);
      ray("rays_cool", 4, 58, 10); ray("rays_cool", 48, 44, 13);
      floatBy("jelly_1", 50, 40, 9, 7); floatBy("jelly_2", 86, 55, 9, 8); floatBy("jelly_1", 8, 66, 8, 9); floatBy("seahorse", 46, 90, 5, 6);
      var nb = L >= 3 ? 12 : L === 2 ? 5 : 0, bu = ["bub_1", "bub_2", "bub_3", "bub_4", "bub_5"];
      for (var i5 = 0; i5 < nb; i5++) rise(bu[i5 % bu.length], 4 + R() * 90, 55 + R() * 40, 2.2 + R() * 2.4, 7 + R() * 6, (R() - .5) * 120, -380 - R() * 300, .8, 2);
      scatter(10, ["sparkle_blue", "orb_white", "sparkle_pink"], [6, 3, 96, 92], [2, 3.6], [2.5, 5]);
    } else {                                                   // starlight realm: planets, observatory, floating crystals
      cross("comet_blue", 6, 14, 38, -28, 3); cross("comet_pink", 20, 12, 54, -24, 3);
      ray("rays_cool", 22, 50, 12);
      wander("fairy_1", 16, 46, 6, 24, 4); wander("fairy_2", 78, 62, 6, 26, 4); wander("fairy_1", 45, 22, 5.5, 22, 4);
      floatBy("crystal_2", 8, 30, 5, 6); floatBy("crystal_4", 90, 40, 5, 7); floatBy("crystal_1", 6, 62, 5, 6.5); floatBy("crystal_3", 91, 74, 5, 7);
      rise("wisp_1", 24, 82, 5, 8, 20, -170); rise("wisp_2", 70, 70, 5, 9, -15, -160); rise("wisp_3", 50, 52, 5, 7.5, 10, -150);
      scatter(16, ["star_gold", "sparkle_gold", "orb_white", "sparkle_blue", "sparkle_pink", "orb_blue"], [3, 2, 97, 80], [1.6, 4.2], [2, 5]);
    }
    root.dataset.level = L;
    return root;
  }

  /* ---------- attach to the map ---------- */
  var probing = false, passed = false;
  function apply(w) {
    var im = w.querySelector(".mp-img"); if (!im) return;
    var has = w.querySelector(".mp-fx"), live = w.classList.contains("mp-live");
    if (!live) { if (has) has.remove(); return; }                  // only the land in view is animated
    if (has) return;
    var L = level(); if (L <= 0) return;
    var rtl = /-1/.test(im.style.transform || ""), veil = w.querySelector(".mp-veil"), fx;
    try { fx = build(+w.dataset.land, rtl, L); } catch (e) { return; }
    if (veil) w.insertBefore(fx, veil); else im.after(fx);
    if (pref() === "auto") setTimeout(function () { probe(w); }, 900);
  }
  function applyAll(col) { var ws = col.querySelectorAll(".mp-world"); for (var i = 0; i < ws.length; i++) apply(ws[i]); }
  function rebuild(w) { var c = w.classList.contains("mp-col") ? w : w.parentNode; c.querySelectorAll(".mp-fx").forEach(function (o) { o.remove(); }); applyAll(c); }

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
    var col = document.querySelector(".mp-col"), sh = document.querySelector(".mp-sheet"); if (!col || !sh) return false;
    if (!col._fxOn) {
      col._fxOn = 1;
      new MutationObserver(function () { applyAll(col); }).observe(col, { childList: true, attributes: true, attributeFilter: ["class"], subtree: true });
      new MutationObserver(function () { prefRow(sh, col); }).observe(sh, { childList: true });
    }
    applyAll(col); return true;
  }
  if (!hook()) { var mo = new MutationObserver(function () { if (hook()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
