/* Emoji Secret - living level map. Adds a decoration layer (.mp-fx) between each land picture and its dark "locked" veil.
   Nothing in map.js changes: we watch the map world and (re)build the layer whenever the game redraws a land.
   Positions are percentages of the land picture, so they scale with it; x is mirrored for Arabic (the picture is mirrored). */
(function () {
  "use strict";
  try { if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
  var P = "fx/";
  var lite = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3);
  var STRIP = { bird1: [150, 112], bird2: [150, 109], bird3: [150, 103], falcon: [190, 117], dragonfly: [110, 86] };

  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build(land, rtl) {
    var R = rnd(1000 + land * 77), root = document.createElement("div"); root.className = "mp-fx"; root.setAttribute("aria-hidden", "true");
    var mx = function (x) { return rtl ? 100 - x : x; };
    function box(cls, x, y, w, vars, anchorRight) {            // absolutely placed wrapper; x,y,w are % of the land picture
      var d = document.createElement("div"); d.className = "fx-a " + cls;
      d.style.top = y + "%"; d.style.width = w + "%";
      if (x !== null) d.style.left = (anchorRight ? x - w : x) + "%";
      for (var k in vars) d.style.setProperty("--" + k, vars[k]);
      root.appendChild(d); return d;
    }
    function img(parent, name, cls) { var i = document.createElement("img"); i.src = P + name + ".webp"; i.alt = ""; i.draggable = false; i.decoding = "async"; if (cls) i.className = cls; parent.appendChild(i); return i; }
    function strip(parent, name, cls, fd) {                    // flipbook sprite: frames side by side in one image
      var s = STRIP[name], d = document.createElement("div"); d.className = "fx-strip " + (cls || "");
      d.style.aspectRatio = s[0] + " / " + s[1]; d.style.backgroundImage = "url(" + P + name + ".webp)"; d.style.setProperty("--fd", fd + "s"); parent.appendChild(d); return d;
    }
    function dly(d) { return "-" + (R() * d).toFixed(1) + "s"; }

    // ---- building blocks ----
    function cloud(n, y, w, d, o) {
      var b = box("fx-cloud", null, y, w, { d: d + "s", dl: dly(d), o: o, tr: ((100 + w) / w * 100).toFixed(0) + "%" }); img(b, "cloud_0" + n);
    }
    function cross(kind, y, w, d, dy, bd) {                    // something flying left -> right once per cycle
      var b = box("fx-fly", null, y, w, { d: d + "s", dl: dly(d), tr: ((100 + w) / w * 100).toFixed(0) + "%", dy: dy + "%" }), h = document.createElement("div");
      h.className = "fx-bob"; h.style.setProperty("--bd", (bd || 2.4) + "s"); b.appendChild(h);
      if (STRIP[kind]) strip(h, kind, "", kind === "falcon" ? .8 : .5); else img(h, kind);
    }
    function wander(kind, x, y, w, d, r) {                     // butterflies, dragonflies
      var vars = { d: d + "s", dl: dly(d) }, s = r || 4;
      ["a", "b", "c"].forEach(function (k) { vars[k + "x"] = ((R() - .5) * s * 100).toFixed(0) + "%"; vars[k + "y"] = ((R() - .5) * s * 70).toFixed(0) + "%"; });
      var b = box("fx-wander", mx(x), y, w, vars);
      if (STRIP[kind]) strip(b, kind, "n2", .14); else { var f = document.createElement("div"); f.className = "fx-flap"; b.appendChild(f); img(f, kind); }
    }
    function twinkle(kind, x, y, w, d) {
      var b = box("fx-tw", mx(x), y, w, { d: d + "s", dl: dly(d), fx: ((R() - .5) * 120).toFixed(0) + "%", fy: (-40 - R() * 80).toFixed(0) + "%" }); img(b, kind);
    }
    function ray(kind, x, w, d) { var b = box("fx-ray", mx(x), -3, w, { d: d + "s", dl: dly(d) }); img(b, kind); }
    function floatBy(kind, x, y, w, d) { var b = box("fx-float", mx(x), y, w, { d: d + "s", dl: dly(d) }); img(b, kind); }
    function rise(kind, x, y, w, d, dx, dy, o) { var b = box("fx-rise", mx(x), y, w, { d: d + "s", dl: dly(d), dx: (rtl ? -dx : dx) + "%", dy: dy + "%", o: o || .85 }); img(b, kind); }
    function fall(kind, x, y, w, d, dx, dy) {
      var b = box("fx-fall", mx(x), y, w, { d: d + "s", dl: dly(d), dx: (rtl ? -dx : dx) + "%", dy: dy + "%", rot: (R() > .5 ? 1 : -1) * (180 + R() * 200) + "deg" });
      var s = document.createElement("div"); s.className = "fx-sway"; s.style.animationDuration = (2 + R() * 2).toFixed(1) + "s"; b.appendChild(s); img(s, kind);
    }
    function scatter(n, kinds, box0, wRange, dRange) {         // n random twinkles inside [x0,y0,x1,y1]
      n = lite ? Math.ceil(n * .55) : n;
      for (var i = 0; i < n; i++) twinkle(kinds[i % kinds.length], box0[0] + R() * (box0[2] - box0[0]), box0[1] + R() * (box0[3] - box0[1]), wRange[0] + R() * (wRange[1] - wRange[0]), dRange[0] + R() * (dRange[1] - dRange[0]));
    }

    // ---- the three lands ----
    if (land === 0) {                                          // moonlit citadel: purple night, crystals, wisps
      cloud(3, 7, 30, 110, .75); cloud(7, 33, 26, 140, .6); cloud(4, 58, 28, 125, .6); cloud(1, 86, 34, 100, .7);
      ray("rays_cool", 6, 30, 11);
      floatBy("crystal_2", 5, 24, 6, 6); floatBy("crystal_1", 90, 55, 6, 7); floatBy("crystal_4", 8, 79, 6, 5.5); floatBy("crystal_3", 91, 15, 7, 6.5);
      rise("wisp_1", 23, 27, 5, 8, 20, -170); rise("wisp_2", 61, 34, 5, 9, -15, -160); rise("wisp_3", 87, 81, 5, 7.5, 10, -150);
      scatter(10, ["orb_blue", "orb_white", "sparkle_blue", "sparkle_pink"], [4, 8, 96, 92], [2.6, 4.6], [2.5, 5]);
      cross("owl", 12, 13, 70, 8, 3); cross("bird2", 30, 7, 55, -6, 2.2);
      if (!lite) { wander("butterfly2", 44, 70, 5, 24, 4); wander("butterfly2", 76, 46, 5, 28, 3.5); }
    } else if (land === 1) {                                   // sunrise highlands: green valley, blossom tree, river
      cloud(1, 5, 28, 105, .8); cloud(8, 24, 24, 130, .55); cloud(6, 66, 26, 115, .5); cloud(4, 92, 32, 100, .65);
      ray("rays_warm", -2, 34, 10);
      cross("bird1", 13, 7, 48, -5, 2.2); cross("bird3", 38, 6.5, 62, 7, 2);
      wander("butterfly1", 30, 82, 4.5, 20, 4); wander("butterfly3", 57, 68, 4.5, 24, 4); if (!lite) wander("butterfly2", 20, 62, 4.5, 26, 3.5);
      var pet = ["petal_1", "petal_2", "petal_3", "petal_4", "petal_6", "leaf_1"];
      for (var i = 0; i < (lite ? 4 : 7); i++) fall(pet[i % pet.length], 5 + R() * 12, 28 + R() * 6, i % 6 === 5 ? 2.4 : 3.4, 10 + R() * 5, 500 + R() * 400, 1000 + R() * 600);
      rise("smoke", 83, 17, 3.6, 6, 40, -260, .75); rise("smoke", 83, 17, 3.6, 6, 40, -260, .75); rise("smoke", 66.5, 21, 3, 7, 40, -240, .7);
      wander("dragonfly", 84, 63, 7, 14, 3);
      scatter(9, ["orb_gold", "sparkle_gold", "orb_gold"], [6, 55, 94, 96], [2.2, 4], [2.5, 5]);
    } else {                                                   // golden sands: desert island above the clouds
      cloud(5, 13, 30, 115, .75); cloud(2, 30, 26, 135, .6); cloud(6, 55, 28, 125, .55); cloud(8, 82, 34, 105, .7); cloud(3, 92, 32, 120, .65);
      ray("rays_warm", 52, 36, 11);
      cross("falcon", 9, 11, 60, 6, 3); cross("carpet", 19, 13, 85, -4, 3.4); cross("bird3", 33, 6.5, 58, 7, 2);
      wander("butterfly3", 80, 36, 4.2, 22, 3); if (!lite) wander("butterfly3", 30, 52, 4.2, 26, 3);
      scatter(11, ["sparkle_gold", "orb_gold", "sparkle_gold", "orb_white"], [18, 3, 92, 80], [2.4, 4.4], [2.5, 5]);
    }
    return root;
  }

  function apply(w) {
    var im = w.querySelector(".mp-img"); if (!im || w.querySelector(".mp-fx")) return;
    var m = /land(\d)/.exec(im.getAttribute("src") || ""); if (!m) return;
    var rtl = /-1/.test(im.style.transform || ""), veil = w.querySelector(".mp-veil"), fx;
    try { fx = build(+m[1] - 1, rtl); } catch (e) { return; }
    if (veil) w.insertBefore(fx, veil); else im.after(fx);
  }
  function hook() {
    var w = document.querySelector(".mp-world"); if (!w) return false;
    if (!w._fxOn) { w._fxOn = 1; new MutationObserver(function () { apply(w); }).observe(w, { childList: true }); }
    apply(w); return true;
  }
  if (!hook()) { var mo = new MutationObserver(function () { if (hook()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
