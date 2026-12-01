/* Emoji Secret - Level map (original artwork, drawn with SVG + CSS).
   100 levels in 10 zones. Each level is one existing puzzle (riddle, emoji, quiz, word, math in a fixed rotation,
   easier zones first). Progress is derived from state.done, so it can never disagree with the game; the only new
   saved field is state.mapZones (zones whose +20 star bonus was already paid). Loaded last. */
(function () {
  "use strict";
  if (typeof puzzles === "undefined" || typeof state === "undefined" || typeof showPuzzle !== "function" || typeof setView !== "function") return;

  var NODES_PER_ZONE = 10, ZONES = 10, TOTAL = NODES_PER_ZONE * ZONES, BONUS = 20;
  var ZW = 620, WH = 520, WW = ZW * ZONES;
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
    var x = z * ZW + 54 + k * 56;
    var wave = [255, 190, 145, 190, 285, 345, 375, 320, 250, 205];
    var y = wave[k] + 22 * Math.sin(z * 1.1 + k * .8);
    return { x: x, y: Math.max(125, Math.min(405, y)) };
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
    s += '<defs>' +
      '<linearGradient id="mpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#77bce7"/><stop offset=".48" stop-color="#b4b8e6"/><stop offset="1" stop-color="#f3c6d9"/></linearGradient>' +
      '<linearGradient id="mpWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8acde0" stop-opacity=".15"/><stop offset="1" stop-color="#547ea8" stop-opacity=".48"/></linearGradient>' +
      '<linearGradient id="mpRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#426e70"/><stop offset=".48" stop-color="#244b5a"/><stop offset="1" stop-color="#142e43"/></linearGradient>' +
      '<linearGradient id="mpGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#70a77b"/><stop offset="1" stop-color="#285b56"/></linearGradient>' +
      '<filter id="mpCloud"><feGaussianBlur stdDeviation="12"/></filter>' +
      '<filter id="mpGlow"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<filter id="mpShadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="8"/></filter>' +
      '</defs>';
    s += '<rect width="' + WW + '" height="' + WH + '" fill="url(#mpSky)"/>';
    var rnd0 = rnd(741), i, z;
    // distant clouds and soft sunlit haze
    for (i = 0; i < ZONES * 3; i++) {
      var cx0 = i * 205 + rnd0() * 130, cy0 = 35 + rnd0() * 135;
      s += '<g filter="url(#mpCloud)" opacity=".72"><ellipse cx="' + cx0 + '" cy="' + cy0 + '" rx="' + (70 + rnd0()*55) + '" ry="' + (22 + rnd0()*20) + '" fill="' + (i%2 ? '#fff0df' : '#f5d5e4') + '"/></g>';
    }
    // faraway pine silhouettes
    for (i = 0; i < ZONES * 13; i++) {
      var fx = i * 48 + rnd0()*22, fh = 65 + rnd0()*80;
      s += '<g opacity=".46"><path d="M' + fx + ' 295 l18 -' + fh + ' 18 ' + fh + ' Z" fill="#234e59"/><path d="M' + (fx+8) + ' 265 l10 -' + (fh*.65) + ' 10 ' + (fh*.65) + ' Z" fill="#315f63"/></g>';
    }
    for (z = 0; z < ZONES; z++) {
      var base = z * ZW, col = ZN[z], cx = base + 310;
      // floating island shadow and rocky underside
      s += '<ellipse cx="' + cx + '" cy="414" rx="285" ry="55" fill="#263e60" opacity=".22" filter="url(#mpShadow)"/>';
      s += '<path d="M' + (base+18) + ' 284 Q' + (base+38) + ' 190 ' + (base+155) + ' 185 Q' + (base+260) + ' 128 ' + (base+365) + ' 172 Q' + (base+535) + ' 160 ' + (base+600) + ' 260 Q' + (base+625) + ' 322 ' + (base+548) + ' 360 L' + (base+492) + ' 424 Q' + (base+440) + ' 467 ' + (base+370) + ' 427 L' + (base+258) + ' 454 Q' + (base+178) + ' 474 ' + (base+122) + ' 414 L' + (base+45) + ' 370 Q' + (base+5) + ' 345 ' + (base+18) + ' 284Z" fill="url(#mpRock)" stroke="#4b8583" stroke-width="4"/>';
      // irregular green island top
      s += '<path d="M' + (base+20) + ' 282 Q' + (base+40) + ' 210 ' + (base+135) + ' 205 Q' + (base+220) + ' 160 ' + (base+310) + ' 190 Q' + (base+430) + ' 150 ' + (base+520) + ' 205 Q' + (base+605) + ' 225 ' + (base+590) + ' 290 Q' + (base+560) + ' 355 ' + (base+465) + ' 352 Q' + (base+355) + ' 390 ' + (base+265) + ' 358 Q' + (base+160) + ' 390 ' + (base+78) + ' 345 Q' + (base+8) + ' 330 ' + (base+20) + ' 282Z" fill="url(#mpGrass)" stroke="#8bc69a" stroke-width="3"/>';
      // layered meadows
      for (i = 0; i < 12; i++) {
        var gx = base + 45 + rnd0()*520, gy = 220 + rnd0()*130;
        s += '<ellipse cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" rx="' + (20+rnd0()*35).toFixed(1) + '" ry="' + (8+rnd0()*14).toFixed(1) + '" fill="' + (i%2 ? '#a1c98a' : '#4c896f') + '" opacity=".28"/>';
      }
      // little pine trees
      for (i = 0; i < 14; i++) {
        var tx0 = base + 35 + rnd0()*550, ty = 205 + rnd0()*170, sc = .55+rnd0()*.8;
        s += '<g transform="translate(' + tx0.toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + sc.toFixed(2) + ')"><path d="M0 0v28" stroke="#493e39" stroke-width="4"/><path d="M0 -48 L23 -5 H-23Z M0 -67 L17 -29 H-17Z" fill="' + (i%3===0 ? '#174e4b' : '#235b51') + '" stroke="#36745d" stroke-width="2"/></g>';
      }
      // flowering trees and round leafy clusters
      for (i = 0; i < 7; i++) {
        var tx1 = base + 70 + rnd0()*470, ty1 = 245 + rnd0()*95, rr = 17+rnd0()*15;
        var blossom = z===2 || z===3 || z===8;
        s += '<g><path d="M' + tx1 + ' ' + (ty1+rr) + ' q-5 18 -14 24" fill="none" stroke="#60463c" stroke-width="5" stroke-linecap="round"/><circle cx="' + tx1 + '" cy="' + ty1 + '" r="' + rr + '" fill="' + (blossom ? '#c35c9d' : '#276c58') + '"/><circle cx="' + (tx1-rr*.55) + '" cy="' + (ty1+rr*.1) + '" r="' + (rr*.63) + '" fill="' + (blossom ? '#e28ab7' : '#3d8965') + '"/><circle cx="' + (tx1+rr*.55) + '" cy="' + (ty1+rr*.1) + '" r="' + (rr*.62) + '" fill="' + (blossom ? '#a94789' : '#4b9568') + '"/>';
        if (blossom) for (var f=0; f<5; f++) s += '<circle cx="' + (tx1+(rnd0()-.5)*rr*1.6).toFixed(1) + '" cy="' + (ty1+(rnd0()-.5)*rr*1.5).toFixed(1) + '" r="3.2" fill="#ffd2e7"/>';
        s += '</g>';
      }
      // warm glowing lanterns
      for (i = 0; i < 6; i++) {
        var lx = base + 90 + rnd0()*440, ly = 265 + rnd0()*95;
        s += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="13" fill="#ffe58a" opacity=".24" filter="url(#mpGlow)"/><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="4" fill="#ffe68a"/>';
      }
      // small cottages near the outer edge of selected islands
      if (z%2===1 || z===3 || z===8) {
        var hx=base+500, hy=245;
        s += '<g transform="translate(' + hx + ' ' + hy + ')"><rect x="-26" y="0" width="52" height="37" rx="4" fill="#f0d5ad" stroke="#604b54" stroke-width="4"/><path d="M-34 3 L0 -29 L34 3Z" fill="#8e5a63" stroke="#513f55" stroke-width="4"/><rect x="-7" y="17" width="14" height="20" fill="#815c51"/><rect x="-20" y="10" width="9" height="10" fill="#ffe6a2"/><rect x="11" y="10" width="9" height="10" fill="#ffe6a2"/></g>';
      }
      // decorative zone symbol
      s += '<text x="' + cx + '" y="380" text-anchor="middle" font-size="29" opacity=".75">' + ["🌲","🌻","🌸","🏡","☁️","🌋","❄️","⚓","🏰","⭐"][z] + '</text>';
    }
    // timber bridges between the floating islands
    for (z = 0; z < ZONES-1; z++) {
      var bx = z*ZW + 565, by = 330 + 28*Math.sin(z);
      s += '<g opacity=".96"><path d="M' + bx + ' ' + by + ' q28 -38 65 -4" fill="none" stroke="#463d50" stroke-width="13"/><path d="M' + bx + ' ' + (by-7) + ' q28 -38 65 -4" fill="none" stroke="#b88b67" stroke-width="6"/><path d="M' + (bx+14) + ' ' + (by-2) + ' v45 M' + (bx+48) + ' ' + (by-4) + ' v45" stroke="#594b55" stroke-width="7"/></g>';
    }
    // tiny clouds drifting between islands
    for (i = 0; i < ZONES*2; i++) {
      var qx = i*300+120, qy = 445+(i%3)*18;
      s += '<g opacity=".65" fill="#fff4f4"><ellipse cx="' + qx + '" cy="' + qy + '" rx="35" ry="10"/><circle cx="' + (qx-16) + '" cy="' + (qy-6) + '" r="12"/><circle cx="' + (qx+5) + '" cy="' + (qy-9) + '" r="15"/></g>';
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
