/* Emoji Secret - full profile-card frames (Store item type "profile_frame").
   The art is a 9-slice border-image: corners/sides keep their art, the middle is transparent so the real profile fits inside. */
(function () {
  "use strict";
  //            width, then the transparent hole's distance from top/right/bottom/left (px of the source image)
  var F = { pframe_crown: ["crown", 720, 119, 122, 121, 124], pframe_dragon: ["dragon", 640, 158, 132, 79, 158], pframe_cat: ["cat", 614, 150, 109, 83, 112],
            pframe_wolf: ["wolf", 426, 172, 76, 71, 72], pframe_ghost: ["ghost", 427, 160, 94, 69, 57], pframe_panda: ["panda", 401, 180, 77, 71, 50],
            pframe_hood: ["hood", 720, 114, 110, 78, 116] };
  function season(slug) { var Z = window.ES_FRAMES; return typeof slug === "string" && Z && Z.card && Object.prototype.hasOwnProperty.call(Z.card, slug) ? Z.card[slug] : null; }   // season prize cards: [file,W,H,top,right,bottom,left]
  function known(slug) { return typeof slug === "string" && (Object.prototype.hasOwnProperty.call(F, slug) || !!season(slug)); }
  function src(slug) { var z = season(slug); return z ? "frames/" + z[0] : (known(slug) ? "rewards/pf-" + F[slug][0] + ".webp" : ""); }
  function lay(card, slug) {
    var z = season(slug), c = z ? [z[0], z[1], z[3], z[4], z[5], z[6]] : F[slug];
    var big = z && z[1] >= 300;                    // big animal/nature frames scale to the card width, the thin season cards keep a fixed scale
    var k = z && !big ? 1.35 : card.offsetWidth / c[1], side = z && !big ? 40 : Math.max(14, Math.round(card.offsetWidth * 0.13));
    var T = Math.round(c[2] * k), R = Math.min(Math.round(c[3] * k), side), B = Math.round(c[4] * k), L = Math.min(Math.round(c[5] * k), side);
    var s = card.style;
    s.borderStyle = "solid"; s.borderColor = "transparent"; s.borderWidth = T + "px " + R + "px " + B + "px " + L + "px";
    s.borderImage = "url(" + src(slug) + ") " + c[2] + " " + c[3] + " " + c[4] + " " + c[5] + " / " + T + "px " + R + "px " + B + "px " + L + "px stretch";
  }
  function remove(card) {
    if (!card) return;
    if (card._pfRO) { try { card._pfRO.disconnect(); } catch (e) {} card._pfRO = null; }
    card.classList.remove("pf-on"); card.removeAttribute("data-pf");
    ["borderStyle", "borderColor", "borderWidth", "borderImage"].forEach(function (p) { card.style[p] = ""; });
  }
  function apply(card, slug) {
    if (!card) return; remove(card);
    if (!known(slug)) return;
    card.classList.add("pf-on"); card.setAttribute("data-pf", slug);
    lay(card, slug);
    if (window.ResizeObserver) { card._pfRO = new ResizeObserver(function () { if (card.isConnected) lay(card, slug); }); card._pfRO.observe(card); }
  }
  window.ESProfileFrame = { apply: apply, remove: remove, known: known, src: src };
})();
