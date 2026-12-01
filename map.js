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
      '<linearGradient id="mpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#75bce9"/><stop offset=".48" stop-color="#b4c5eb"/><stop offset="1" stop-color="#f6cddd"/></linearGradient>' +
      '<linearGradient id="mpCliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#527d78"/><stop offset=".42" stop-color="#315d66"/><stop offset="1" stop-color="#18364d"/></linearGradient>' +
      '<linearGradient id="mpMeadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bcf91"/><stop offset=".42" stop-color="#57966d"/><stop offset="1" stop-color="#34745e"/></linearGradient>' +
      '<linearGradient id="mpMeadow2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7d69a"/><stop offset="1" stop-color="#4d946a"/></linearGradient>' +
      '<filter id="mpCloud"><feGaussianBlur stdDeviation="13"/></filter><filter id="mpSoft"><feGaussianBlur stdDeviation="6"/></filter>' +
      '<filter id="mpDrop" x="-35%" y="-35%" width="170%" height="190%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '</defs>';
    s += '<rect width="' + WW + '" height="' + WH + '" fill="url(#mpSky)"/>';
    var r = rnd(20261201), i, z;
    // distant pastel clouds, atmospheric layers and tiny floating cloudlets
    for (i = 0; i < ZONES * 4; i++) {
      var cx = i * 155 + r() * 90, cy = 35 + r() * 145;
      s += '<g opacity=".72" filter="url(#mpCloud)"><ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + (62+r()*55).toFixed(1) + '" ry="' + (17+r()*22).toFixed(1) + '" fill="' + (i%2 ? '#fff0e9' : '#e9dcff') + '"/></g>';
    }
    for (i = 0; i < ZONES * 3; i++) {
      var mx = i*205+80, my = 470+(i%3)*18;
      s += '<g opacity=".72" fill="#fff7fb"><ellipse cx="'+mx+'" cy="'+my+'" rx="47" ry="13"/><circle cx="'+(mx-20)+'" cy="'+(my-7)+'" r="14"/><circle cx="'+(mx+5)+'" cy="'+(my-11)+'" r="18"/><circle cx="'+(mx+25)+'" cy="'+(my-5)+'" r="12"/></g>';
    }
    for (z = 0; z < ZONES; z++) {
      var base = z*ZW, pal = ZN[z], warm = z===1 || z===5, blossom = z===0 || z===2 || z===3 || z===8;
      // Deep floating rock shelf: a chain of three joined, irregular islands
      s += '<ellipse cx="'+(base+310)+'" cy="438" rx="290" ry="46" fill="#284765" opacity=".22" filter="url(#mpDrop)"/>';
      s += '<path d="M'+(base+8)+' 285 Q'+(base+25)+' 220 '+(base+95)+' 218 Q'+(base+125)+' 160 '+(base+210)+' 181 Q'+(base+265)+' 124 '+(base+337)+' 169 Q'+(base+405)+' 135 '+(base+470)+' 180 Q'+(base+570)+' 166 '+(base+612)+' 246 Q'+(base+638)+' 300 '+(base+575)+' 346 L'+(base+530)+' 402 Q'+(base+485)+' 455 '+(base+420)+' 417 Q'+(base+354)+' 469 '+(base+285)+' 419 Q'+(base+220)+' 463 '+(base+164)+' 408 Q'+(base+90)+' 441 '+(base+42)+' 376 Q'+(base-8)+' 346 '+(base+8)+' 285Z" fill="url(#mpCliff)" stroke="#548c8b" stroke-width="4"/>';
      // Individual grassy island lobes create the floating archipelago silhouette
      s += '<path d="M'+(base+12)+' 277 Q'+(base+25)+' 221 '+(base+91)+' 211 Q'+(base+122)+' 168 '+(base+184)+' 190 Q'+(base+228)+' 156 '+(base+278)+' 194 Q'+(base+320)+' 151 '+(base+374)+' 183 Q'+(base+429)+' 147 '+(base+485)+' 190 Q'+(base+575)+' 187 '+(base+606)+' 251 Q'+(base+626)+' 301 '+(base+562)+' 331 Q'+(base+504)+' 365 '+(base+438)+' 337 Q'+(base+372)+' 378 '+(base+312)+' 341 Q'+(base+247)+' 383 '+(base+183)+' 343 Q'+(base+111)+' 381 '+(base+57)+' 337 Q'+(base+2)+' 322 '+(base+12)+' 277Z" fill="url(#mpMeadow)" stroke="#a8dca0" stroke-width="3"/>';
      // smaller satellite islets above and below the main route
      s += '<path d="M'+(base+28)+' 151 Q'+(base+55)+' 112 '+(base+104)+' 126 Q'+(base+145)+' 105 '+(base+174)+' 143 Q'+(base+181)+' 174 '+(base+146)+' 187 Q'+(base+86)+' 199 '+(base+43)+' 178Z" fill="url(#mpMeadow2)" stroke="#c0e7b2" stroke-width="3"/>';
      s += '<path d="M'+(base+405)+' 126 Q'+(base+444)+' 92 '+(base+488)+' 113 Q'+(base+536)+' 97 '+(base+568)+' 137 Q'+(base+574)+' 169 '+(base+533)+' 180 Q'+(base+464)+' 193 '+(base+421)+' 164Z" fill="url(#mpMeadow2)" stroke="#c0e7b2" stroke-width="3"/>';
      // softly lit clearings
      for (i=0;i<10;i++) {
        var px=base+42+r()*535, py=205+r()*135;
        s += '<ellipse cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" rx="'+(17+r()*35).toFixed(1)+'" ry="'+(7+r()*13).toFixed(1)+'" fill="'+(i%2?'#c5e6a1':'#d4e9a7')+'" opacity=".20"/>';
      }
      // tall layered fir trees, kept toward the back and island edges
      var treeSpots=[ [52,245,.85],[91,220,1.05],[135,265,.75],[185,222,.72],[242,210,.65],[405,215,.8],[468,225,1.05],[525,248,.82],[565,276,.7],[115,315,.62],[485,315,.7] ];
      treeSpots.forEach(function(t,j){
        var x=base+t[0], y=t[1], sc=t[2];
        s += '<g transform="translate('+x+' '+y+') scale('+sc+')"><path d="M0 0v34" stroke="#59443b" stroke-width="5"/><path d="M0 -72 L29 -23 H-29Z M0 -52 L35 -4 H-35Z M0 -91 L21 -48 H-21Z" fill="'+(j%3===0?'#174f4c':'#216454')+'" stroke="#347d65" stroke-width="2"/></g>';
      });
      // rounded broadleaf trees and cherry blossom groves
      for (i=0;i<6;i++) {
        var tx=base+[72,158,230,388,475,548][i], ty=[286,302,255,292,270,315][i], rr=16+(i%3)*4;
        var leaf=blossom && (i===1 || i===2 || i===4);
        s += '<g><path d="M'+tx+' '+(ty+rr)+' q-4 19 -13 25" fill="none" stroke="#674a3b" stroke-width="5" stroke-linecap="round"/><circle cx="'+tx+'" cy="'+ty+'" r="'+rr+'" fill="'+(leaf?'#a94d8d':'#287354')+'"/><circle cx="'+(tx-rr*.58)+'" cy="'+(ty+rr*.08)+'" r="'+(rr*.68)+'" fill="'+(leaf?'#d875ad':'#459667')+'"/><circle cx="'+(tx+rr*.58)+'" cy="'+(ty+rr*.08)+'" r="'+(rr*.64)+'" fill="'+(leaf?'#c35c9e':'#39885e')+'"/>';
        if(leaf) for(var f=0;f<6;f++) s+='<circle cx="'+(tx+(r()-.5)*rr*1.7).toFixed(1)+'" cy="'+(ty+(r()-.5)*rr*1.5).toFixed(1)+'" r="3" fill="#ffe0ed"/>';
        s += '</g>';
      }
      // tiny flowers, mushrooms and glowing fireflies
      for(i=0;i<18;i++) {
        var fx=base+35+r()*545, fy=230+r()*125;
        s += '<circle cx="'+fx.toFixed(1)+'" cy="'+fy.toFixed(1)+'" r="'+(i%4===0?3:1.8)+'" fill="'+(i%3===0?'#ffe9a1':'#f8d8ec')+'" opacity=".9"/>';
      }
      for(i=0;i<5;i++) {
        var lx=base+85+i*105, ly=320+(i%2)*24;
        s += '<circle cx="'+lx+'" cy="'+ly+'" r="12" fill="#ffe68b" opacity=".22" filter="url(#mpSoft)"/><circle cx="'+lx+'" cy="'+ly+'" r="3.5" fill="#fff0a4"/>';
      }
      // charming cottages / towers at the edge of the forest
      if(z%2===0 || z===3 || z===8) {
        var hx=base+505, hy=211;
        s += '<g transform="translate('+hx+' '+hy+')"><rect x="-25" y="-1" width="50" height="38" rx="5" fill="#f4d6ad" stroke="#76515a" stroke-width="3"/><path d="M-32 3 L0 -30 L32 3Z" fill="#9b5964" stroke="#664650" stroke-width="3"/><rect x="-7" y="17" width="14" height="20" rx="2" fill="#87594c"/><rect x="-19" y="10" width="9" height="10" rx="1" fill="#ffe9a4"/><rect x="10" y="10" width="9" height="10" rx="1" fill="#ffe9a4"/><path d="M18 -22v-16" stroke="#684a50" stroke-width="3"/><path d="M18 -38l12 5-12 5Z" fill="#f6d36e"/></g>';
      }
      // landmark per zone
      s += '<text x="'+(base+310)+'" y="392" text-anchor="middle" font-size="31" opacity=".8">'+["🌲","🌻","💎","🏘️","🌉","🌋","❄️","⚓","🏰","⭐"][z]+'</text>';
    }
    // wooden rope bridges between island groups, with planks and hanging supports
    for(z=0;z<ZONES-1;z++) {
      var bx=z*ZW+575, by=302+18*Math.sin(z*1.4);
      s += '<g><path d="M'+bx+' '+(by-12)+' Q'+(bx+25)+' '+(by-45)+' '+(bx+65)+' '+(by-12)+'" fill="none" stroke="#51414a" stroke-width="12"/><path d="M'+bx+' '+(by-17)+' Q'+(bx+25)+' '+(by-50)+' '+(bx+65)+' '+(by-17)+'" fill="none" stroke="#d6ad79" stroke-width="5"/><path d="M'+(bx+4)+' '+by+' Q'+(bx+31)+' '+(by+13)+' '+(bx+62)+' '+by+'" fill="none" stroke="#8e634b" stroke-width="9"/><path d="M'+(bx+13)+' '+(by-22)+'v47 M'+(bx+52)+' '+(by-22)+'v47" stroke="#634c49" stroke-width="6"/>';
      for(i=0;i<5;i++) s+='<path d="M'+(bx+8+i*12)+' '+(by-1)+'l3 7" stroke="#e8c18c" stroke-width="2"/>';
      s += '</g>';
    }
    return s+'</svg>';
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
  // Level play: the Play card is headed "Zone n - name / Category / Level k" (the category + level chips are hidden by drawer.css)
  function levelHeader() {
    var eb = document.querySelector("#playView .section-heading .eyebrow"), num = $("puzzleNumber"); if (!eb || !num) return;
    if (nodePuz && cur === nodePuz) {
      var ni = -1, ns = nodes.length ? nodes : (nodes = buildNodes());
      for (var i = 0; i < ns.length; i++) if (puzzles[ns[i].id] === nodePuz) ni = i;
      if (ni >= 0) { var z = Math.floor(ni / NODES_PER_ZONE); eb.textContent = tx("zone") + " " + (z + 1) + " · " + zname(z); num.textContent = tx("level") + " " + (ni + 1); }
    } else if (typeof t === "function") eb.textContent = t("dailyLabel");
  }
  var _show = window.showPuzzle;
  window.showPuzzle = function () {
    var r = _show.apply(this, arguments);
    try {
      if (nodePuz && cur !== nodePuz) { nodePuz = null; target = null; }
      paintEntry();
      levelHeader();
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

  window.ESMap = { open: open, inLevel: function () { return !!nodePuz && cur === nodePuz; }, owns: function (p) { return !!nodePuz && p === nodePuz; }, nodes: function () { return nodes.length ? nodes : (nodes = buildNodes()); } };
  initEntry();
})();
