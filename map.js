/* Emoji Secret - Level map (original artwork, drawn with SVG + CSS).
   100 levels in 10 zones. Each level is one existing puzzle (riddle, emoji, quiz, word, math in a fixed rotation,
   easier zones first). Progress is derived from state.done, so it can never disagree with the game; the only new
   saved field is state.mapZones (zones whose +20 star bonus was already paid). Loaded last. */
(function () {
  "use strict";
  if (typeof puzzles === "undefined" || typeof state === "undefined" || typeof showPuzzle !== "function" || typeof setView !== "function") return;

  var NODES_PER_ZONE = 10, ZONES = 10, TOTAL = NODES_PER_ZONE * ZONES, BONUS = 20;
  var ZW = 620, WH = 440, WW = ZW * ZONES;
  var CYCLE = ["riddle", "emoji", "quiz", "word", "math"];
  var ICON = { riddle: "🧩", emoji: "😂", quiz: "❓", word: "🔤", math: "➗" };

  /* ---------- text (EN / AR / FR) ---------- */
  var TX = {
    en: { title: "Level map", eyebrow: "YOUR JOURNEY", btn: "Map", back: "Back to map", locked: "Finish the previous level to unlock this one.",
      done: "You already solved this level ✓", zone: "Zone", cleared: "{z} cleared! +{n} ⭐", all: "You finished every level! 🏆", zones: "Zones",
      level: "Level", state_locked: "locked", state_done: "done", state_now: "current", stars: "Stars", reveals: "Reveal uses", prev: "Scroll left", next: "Scroll right", close: "Close" },
    ar: { title: "خريطة المراحل", eyebrow: "رحلتك", btn: "الخريطة", back: "العودة للخريطة", locked: "أكمل المرحلة السابقة لفتح هذه المرحلة.",
      done: "لقد أنجزت هذه المرحلة ✓", zone: "المنطقة", cleared: "اكتملت {z}! +{n} ⭐", all: "أنهيت جميع المراحل! 🏆", zones: "المناطق",
      level: "المرحلة", state_locked: "مقفلة", state_done: "مكتملة", state_now: "الحالية", stars: "النجوم", reveals: "مرات كشف الحل", prev: "تمرير لليسار", next: "تمرير لليمين", close: "إغلاق" },
    fr: { title: "Carte des niveaux", eyebrow: "VOTRE AVENTURE", btn: "Carte", back: "Retour à la carte", locked: "Terminez le niveau précédent pour débloquer celui-ci.",
      done: "Vous avez déjà réussi ce niveau ✓", zone: "Zone", cleared: "{z} terminée ! +{n} ⭐", all: "Vous avez terminé tous les niveaux ! 🏆", zones: "Zones",
      level: "Niveau", state_locked: "verrouillé", state_done: "terminé", state_now: "en cours", stars: "Étoiles", reveals: "Révélations", prev: "Défiler à gauche", next: "Défiler à droite", close: "Fermer" }
  };
  var ZN = [
    ["Whisper Forest", "غابة الهمس", "Forêt des Murmures", "#3b7a6b", "#1d4a4a", "#65e6b1"],
    ["Golden Dunes", "الكثبان الذهبية", "Dunes Dorées", "#b98a3e", "#6e4b1f", "#ffd166"],
    ["Crystal Lake", "بحيرة الكريستال", "Lac de Cristal", "#3f6fb5", "#23386b", "#7dd3fc"],
    ["Moonlit Village", "قرية ضوء القمر", "Village Clair de Lune", "#6d4bb5", "#3a2570", "#e879f9"],
    ["Cloud Bridge", "جسر الغيوم", "Pont des Nuages", "#8a8fd6", "#4b4a8f", "#c4b5fd"],
    ["Ember Hills", "تلال الجمر", "Collines de Braise", "#b5533f", "#6b2a2a", "#ff8eaa"],
    ["Frost Peak", "قمة الصقيع", "Pic de Givre", "#6aa6c9", "#35607f", "#e0f2fe"],
    ["Mystic Harbor", "ميناء الأسرار", "Port Mystique", "#2f7f8f", "#17434f", "#5eead4"],
    ["Twilight Castle", "قلعة الغسق", "Château du Crépuscule", "#7a3fa0", "#3d1d5c", "#d8b4fe"],
    ["Star Summit", "قمة النجوم", "Sommet des Étoiles", "#4b3fb5", "#241a6b", "#facc15"]
  ];
  function lg() { return (typeof lang === "string" && TX[lang]) ? lang : "en"; }
  function tx(k, v) { var s = TX[lg()][k] || TX.en[k] || k; if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x])); return s; }
  function zname(z) { return ZN[z][{ en: 0, ar: 1, fr: 2 }[lg()]]; }
  function isRtl() { return lg() === "ar"; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  /* ---------- the 100 levels ---------- */
  function buildNodes() {
    var counters = {}, out = [];
    for (var i = 0; i < TOTAL; i++) {
      var z = Math.floor(i / NODES_PER_ZONE), lvl = z < 3 ? 1 : z < 7 ? 2 : 3, c = CYCLE[i % CYCLE.length], key = c + lvl;
      var k = counters[key] = (counters[key] || 0) + 1;
      var pool = [];
      for (var j = 0; j < puzzles.length; j++) if (puzzles[j].c === c && puzzles[j].l === lvl) pool.push(j);
      if (!pool.length) continue;
      out.push({ i: out.length, zone: z, cat: c, lvl: lvl, id: pool[(k - 1) % pool.length] });
    }
    out.forEach(function (n, idx) { n.i = idx; n.zone = Math.floor(idx / NODES_PER_ZONE); });
    return out;
  }
  function status(nodes) {
    var cur = -1;
    for (var i = 0; i < nodes.length; i++) if (state.done.indexOf(nodes[i].id) < 0) { cur = i; break; }
    return { cur: cur, isDone: function (n) { return state.done.indexOf(n.id) >= 0; } };
  }
  function doneCount(nodes) { var c = 0; nodes.forEach(function (n) { if (state.done.indexOf(n.id) >= 0) c++; }); return c; }

  /* ---------- geometry ---------- */
  function pt(i) {
    var z = Math.floor(i / NODES_PER_ZONE), k = i % NODES_PER_ZONE;
    var x = z * ZW + 70 + k * 52, y = 245 + 92 * Math.sin(k * 0.8 + z * 1.3);
    return { x: x, y: Math.max(120, Math.min(365, y)) };
  }
  function sx(x) { return isRtl() ? WW - x : x; }               // mirrored in Arabic: the journey runs right to left
  function pathD(upTo) {
    var P = []; for (var i = 0; i <= upTo; i++) P.push(pt(i));
    if (P.length < 2) return "";
    var d = "M" + P[0].x.toFixed(1) + " " + P[0].y.toFixed(1);
    for (var j = 1; j < P.length; j++) {
      var m = j < P.length - 1 ? { x: (P[j].x + P[j + 1].x) / 2, y: (P[j].y + P[j + 1].y) / 2 } : P[j];
      d += " Q" + P[j].x.toFixed(1) + " " + P[j].y.toFixed(1) + " " + m.x.toFixed(1) + " " + m.y.toFixed(1);
    }
    return d;
  }
  function rnd(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

  function art() {
    var s = '<svg class="mp-art" viewBox="0 0 ' + WW + ' ' + WH + '" width="' + WW + '" height="' + WH + '" aria-hidden="true">';
    s += '<defs><linearGradient id="mpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b52"/><stop offset=".55" stop-color="#47306f"/><stop offset="1" stop-color="#6b4a86"/></linearGradient>' +
      '<filter id="mpBlur"><feGaussianBlur stdDeviation="6"/></filter></defs>';
    s += '<rect width="' + WW + '" height="' + WH + '" fill="url(#mpSky)"/>';
    var r0 = rnd(77), i;
    for (i = 0; i < 70; i++) s += '<circle cx="' + (r0() * WW).toFixed(0) + '" cy="' + (r0() * 150).toFixed(0) + '" r="' + (0.6 + r0() * 1.3).toFixed(1) + '" fill="#fff" opacity="' + (0.25 + r0() * 0.5).toFixed(2) + '"/>';
    for (i = 0; i < ZONES * 2; i++) s += '<ellipse cx="' + (60 + i * 300 + r0() * 100).toFixed(0) + '" cy="' + (60 + r0() * 90).toFixed(0) + '" rx="' + (70 + r0() * 60).toFixed(0) + '" ry="' + (14 + r0() * 10).toFixed(0) + '" fill="#e9d5ff" opacity=".13" filter="url(#mpBlur)"/>';
    for (var z = 0; z < ZONES; z++) {
      var c = ZN[z], cx = z * ZW + 300, cy = 268, r = rnd(z * 31 + 5);
      s += '<defs><linearGradient id="mpI' + z + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[3] + '"/><stop offset="1" stop-color="' + c[4] + '"/></linearGradient>' +
        '<linearGradient id="mpR' + z + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[4] + '"/><stop offset="1" stop-color="#140d26"/></linearGradient></defs>';
      s += '<path d="M' + (cx - 262) + ' ' + (cy + 14) + ' Q' + cx + ' ' + (cy + 250) + ' ' + (cx + 262) + ' ' + (cy + 14) + ' Z" fill="url(#mpR' + z + ')"/>';
      s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="288" ry="92" fill="url(#mpI' + z + ')" stroke="#ffffff22" stroke-width="2"/>';
      s += '<ellipse cx="' + cx + '" cy="' + (cy - 10) + '" rx="250" ry="62" fill="#ffffff" opacity=".07"/>';
      for (i = 0; i < 8; i++) {
        var tx0 = cx - 230 + r() * 460, ty = cy - 52 + r() * 80, sc = 0.7 + r() * 0.7;
        s += '<g transform="translate(' + tx0.toFixed(0) + ' ' + ty.toFixed(0) + ') scale(' + sc.toFixed(2) + ')" opacity=".92">' +
          '<rect x="-2" y="0" width="4" height="12" fill="#1a1030"/><polygon points="0,-30 14,2 -14,2" fill="' + c[5] + '"/><polygon points="0,-42 10,-16 -10,-16" fill="' + c[5] + '" opacity=".75"/></g>';
      }
      for (i = 0; i < 3; i++) s += '<ellipse cx="' + (cx - 200 + r() * 400).toFixed(0) + '" cy="' + (cy + 105 + r() * 60).toFixed(0) + '" rx="' + (12 + r() * 14).toFixed(0) + '" ry="' + (6 + r() * 6).toFixed(0) + '" fill="' + c[4] + '" opacity=".8"/>';
      s += '<text x="' + cx + '" y="' + (cy + 78) + '" text-anchor="middle" font-size="26" opacity=".35" fill="#fff">' + ["🌲", "🏜️", "💎", "🏘️", "☁️", "🌋", "🏔️", "⚓", "🏰", "⭐"][z] + '</text>';
    }
    return s + '</svg>';
  }

  /* ---------- view ---------- */
  var view = null, scroller = null, world = null, pill = null, sheet = null, banner = null, entry = null, entryBtn = null;
  var nodes = [], nodePuz = null, target = null, built = false, leaving = false;

  function ensureView() {
    if (view) return;
    view = el("section", "view hidden mp-view"); view.id = "mapView";
    var head = el("div", "section-heading");
    head.innerHTML = '<div><span class="eyebrow" id="mpEyebrow"></span><h2 id="mpTitle"></h2></div><span class="level-chip" id="mpCount">0/100</span>';
    var bar = el("div", "mp-bar"); bar.id = "mpBar";
    banner = el("div", "mp-banner hidden"); banner.setAttribute("role", "status");
    var stage = el("div", "mp-stage");
    scroller = el("div", "mp-scroll"); scroller.setAttribute("dir", "ltr"); scroller.tabIndex = 0;
    world = el("div", "mp-world"); world.style.width = WW + "px"; world.style.height = WH + "px";
    scroller.appendChild(world);
    var L = el("button", "mp-arrow mp-l", "◀"), R = el("button", "mp-arrow mp-r", "▶");
    L.type = R.type = "button";
    L.onclick = function () { scroller.scrollBy({ left: -280, behavior: "smooth" }); };
    R.onclick = function () { scroller.scrollBy({ left: 280, behavior: "smooth" }); };
    pill = el("button", "mp-pill"); pill.type = "button"; pill.onclick = function () { toggleSheet(); };
    sheet = el("div", "mp-sheet hidden");
    stage.append(scroller, L, R, pill, sheet);
    var back = el("button", "soft-btn mp-back"); back.type = "button"; back.id = "mpBack";
    back.onclick = function () { var t = document.querySelector('.tab[data-view="play"]'); if (t) t.click(); };
    view.append(head, bar, banner, stage, back);
    var anchor = $("playView"); (anchor && anchor.parentNode ? anchor.parentNode : document.querySelector("main.shell")).appendChild(view);
    scroller.addEventListener("scroll", function () { if (!scroller._raf) scroller._raf = requestAnimationFrame(function () { scroller._raf = 0; paintPill(); }); });
    // any main tab leaves the map
    document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { if (view) view.classList.add("hidden"); nodePuz = null; }); });
  }

  function zoneAt() {
    var c = scroller.scrollLeft + scroller.clientWidth / 2, x = isRtl() ? WW - c : c;
    return Math.max(0, Math.min(ZONES - 1, Math.floor(x / ZW)));
  }
  function paintPill() {
    if (!pill) return;
    var z = zoneAt(), done = 0;
    for (var k = 0; k < NODES_PER_ZONE; k++) { var n = nodes[z * NODES_PER_ZONE + k]; if (n && state.done.indexOf(n.id) >= 0) done++; }
    pill.innerHTML = '<span class="mp-pz">' + tx("zone") + ' ' + (z + 1) + '</span><b>' + zname(z) + '</b><i>' + done + '/' + NODES_PER_ZONE + '</i><span class="mp-caret">▲</span>';
  }
  function toggleSheet(force) {
    var open = force !== undefined ? force : sheet.classList.contains("hidden");
    sheet.classList.toggle("hidden", !open);
    if (!open) return;
    var st = status(nodes), html = '<div class="mp-sh-head"><strong>' + tx("zones") + '</strong><button type="button" class="mp-x" aria-label="' + tx("close") + '">✕</button></div>';
    for (var z = 0; z < ZONES; z++) {
      var d = 0; for (var k = 0; k < NODES_PER_ZONE; k++) { var n = nodes[z * NODES_PER_ZONE + k]; if (n && st.isDone(n)) d++; }
      var reached = st.cur < 0 || st.cur >= z * NODES_PER_ZONE;
      html += '<button type="button" class="mp-zrow' + (reached ? "" : " off") + '" data-z="' + z + '"><span class="mp-zn">' + (z + 1) + '</span><span class="mp-zt">' + zname(z) + '</span><span class="mp-zp">' + (d === NODES_PER_ZONE ? "✓" : d + "/" + NODES_PER_ZONE) + '</span></button>';
    }
    sheet.innerHTML = html;
    sheet.querySelector(".mp-x").onclick = function () { toggleSheet(false); };
    sheet.querySelectorAll(".mp-zrow").forEach(function (b) {
      b.onclick = function () { var z = +b.dataset.z; toggleSheet(false); scrollToNode(z * NODES_PER_ZONE, true); };
    });
  }
  function scrollToNode(i, smooth) {
    var p = pt(Math.max(0, Math.min(TOTAL - 1, i)));
    scroller.scrollTo({ left: Math.max(0, sx(p.x) - scroller.clientWidth / 2), behavior: smooth ? "smooth" : "auto" });
  }

  function render() {
    nodes = buildNodes();
    var st = status(nodes);
    $("mpEyebrow").textContent = tx("eyebrow"); $("mpTitle").textContent = "🗺️ " + tx("title");
    $("mpCount").textContent = doneCount(nodes) + "/" + nodes.length;
    $("mpBack").textContent = "← " + (document.querySelector('.tab[data-view="play"]') ? document.querySelector('.tab[data-view="play"]').textContent : "Play");
    $("mpBar").innerHTML = '<span class="mp-chip">⭐ <b>' + state.points + '</b></span><span class="mp-chip">👀 <b>' + (state.reveals | 0) + '</b></span><span class="mp-chip">🏁 <b>' + (st.cur < 0 ? ZONES : Math.floor(st.cur / NODES_PER_ZONE) + 1) + '/' + ZONES + '</b></span>';
    world.innerHTML = art();
    var svg = world.querySelector(".mp-art");
    var path = '<path d="' + pathD(nodes.length - 1) + '" fill="none" stroke="#e9d5ff" stroke-opacity=".55" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>';
    var upTo = st.cur < 0 ? nodes.length - 1 : st.cur;
    if (upTo > 0) path += '<path d="' + pathD(upTo) + '" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
    svg.insertAdjacentHTML("beforeend", path);
    if (isRtl()) svg.style.transform = "scaleX(-1)"; else svg.style.transform = "";
    nodes.forEach(function (n) {
      var p = pt(n.i), done = st.isDone(n), now = n.i === st.cur, locked = !done && !now;
      var b = el("button", "mp-node " + (done ? "done" : now ? "now" : "locked"));
      b.type = "button"; b.dataset.i = n.i;
      b.style.left = sx(p.x) + "px"; b.style.top = p.y + "px";
      b.setAttribute("aria-label", tx("level") + " " + (n.i + 1) + " - " + tx(done ? "state_done" : now ? "state_now" : "state_locked"));
      b.innerHTML = '<span class="mp-num">' + (locked ? "🔒" : done ? "✓" : (n.i + 1)) + '</span><span class="mp-cat">' + ICON[n.cat] + '</span>' +
        (now ? '<span class="mp-balloon">🎈</span>' : '<span class="mp-no">' + (n.i + 1) + '</span>');
      b.onclick = function () { tap(n, locked, done); };
      world.appendChild(b);
    });
    if (st.cur < 0) { banner.textContent = tx("all"); banner.classList.remove("hidden"); }
    paintPill();
  }

  function tap(n, locked, done) {
    if (locked) { toast(tx("locked")); return; }
    if (done) { toast(tx("done")); return; }
    start(n);
  }
  function start(n) {
    var t = document.querySelector('.tab[data-view="play"]'); if (t) t.click();       // shows the Play section (and clears any old level)
    target = n.id; nodePuz = puzzles[n.id];
    cat = n.cat; lvl = n.lvl; sharedMode = false;
    var ls = list(); pos = Math.max(0, ls.indexOf(puzzles[n.id]));
    showPuzzle();
    var pv = $("playView"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ block: "start" });
  }

  function bonus() {
    if (!Array.isArray(state.mapZones)) state.mapZones = [];
    var got = [];
    for (var z = 0; z < ZONES; z++) {
      if (state.mapZones.indexOf(z) >= 0) continue;
      var all = true;
      for (var k = 0; k < NODES_PER_ZONE; k++) { var n = nodes[z * NODES_PER_ZONE + k]; if (!n || state.done.indexOf(n.id) < 0) { all = false; break; } }
      if (all) { state.mapZones.push(z); state.points += BONUS; state.best = Math.max(state.best, state.points); got.push(z); }
    }
    if (got.length) {
      try { save(); } catch (e) {}
      var z0 = got[got.length - 1];
      banner.textContent = "🎉 " + tx("cleared", { z: zname(z0), n: BONUS * got.length });
      banner.classList.remove("hidden", "mp-fade"); void banner.offsetWidth; banner.classList.add("mp-fade");
      setTimeout(function () { banner.classList.add("hidden"); }, 4200);
    }
    return got.length > 0;
  }

  function open(opts) {
    opts = opts || {}; ensureView();
    nodes = buildNodes();
    banner.classList.add("hidden");
    setView("map");                                          // hides the built-in sections; Store/Community hide themselves on their own tabs
    ["communityView", "leaderboardView", "storeView"].forEach(function (id) { var e = $(id); if (e) e.classList.add("hidden"); });
    view.classList.remove("hidden");
    var prev = opts.from;
    bonus();
    render();
    var st = status(nodes), goal = st.cur < 0 ? TOTAL - 1 : st.cur;
    if (prev !== undefined && prev >= 0 && prev !== goal) {
      scrollToNode(prev, false);
      var pn = world.querySelector('.mp-node[data-i="' + prev + '"]'); if (pn) pn.classList.add("pop");
      setTimeout(function () { scrollToNode(goal, true); }, 450);
    } else scrollToNode(goal, false);
    requestAnimationFrame(paintPill);
    paintEntry();
  }

  /* ---------- entry button on the Play screen ---------- */
  function paintEntry() {
    if (!entryBtn) return;
    var n = nodes.length ? nodes : (nodes = buildNodes());
    entryBtn.innerHTML = '🗺️ <span>' + tx(target !== null && nodePuz ? "back" : "btn") + '</span> <b class="mp-prog">' + doneCount(n) + '/' + n.length + '</b>';
  }
  function initEntry() {
    var cc = $("catChips"); if (!cc || entry) return;
    entry = el("div", "map-entry");
    entryBtn = el("button", "soft-btn map-open"); entryBtn.type = "button";
    entryBtn.onclick = function () { open({}); };
    entry.appendChild(entryBtn); cc.parentNode.insertBefore(entry, cc);
    paintEntry();
  }

  /* ---------- hooks (wrap the game's own functions; nothing in app.js changes) ---------- */
  var _show = window.showPuzzle;
  window.showPuzzle = function () {
    var r = _show.apply(this, arguments);
    try {
      if (nodePuz && cur !== nodePuz) { nodePuz = null; target = null; }
      paintEntry();
      if (view && !view.classList.contains("hidden")) open({});
    } catch (e) { /* never break the game */ }
    return r;
  };
  var _check = window.checkAnswer;
  window.checkAnswer = function () {
    var id = target, before = id !== null && state.done.indexOf(id) >= 0;
    var r = _check.apply(this, arguments);
    try {
      if (id !== null && !before && state.done.indexOf(id) >= 0 && cur === puzzles[id]) {
        var prev = -1; for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) prev = i;
        target = null;
        setTimeout(function () { open({ from: prev }); }, 1100);   // celebrate, then back to the map
      }
    } catch (e) { /* never break the game */ }
    return r;
  };

  window.ESMap = { open: open, owns: function (p) { return !!nodePuz && p === nodePuz; }, nodes: function () { return nodes.length ? nodes : (nodes = buildNodes()); } };
  initEntry();
})();
