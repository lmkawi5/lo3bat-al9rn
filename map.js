/* Emoji Secret - Level map: 3 sequential lands, each a mountain climb from the bottom (stage 1) to the peak.
   300 stages in total (100 per land). Each stage is one existing puzzle, no puzzle is used twice (riddle, emoji, quiz, word, math in rotation);
   the first stages of every land are the lighter ones, blending into harder ones towards the peak.
   Progress is derived from state.done, so it can never disagree with the game. The only saved field this file adds is
   state.mapLands3 (lands whose +50 star bonus was already paid). Loaded after the game scripts. */
(function () {
  "use strict";
  if (typeof puzzles === "undefined" || typeof state === "undefined" || typeof showPuzzle !== "function" || typeof setView !== "function") return;

  var LANDS = 7, COUNTS = [100, 100, 100, 100, 100, 100, 100], TOTAL = 700, BONUS = 50, SEASON1 = 300;
  var SPACING = 46, SP_PC = 46, SP_PHONE = 26, AMP = 30, WAVE = 140, CLOUD_H = 420;   // stages are spaced SPACING px apart along a gently snaking line over the stone path
  var CYCLE = ["riddle", "emoji", "quiz", "word", "math"];            // every land mixes all modes
  var IMG = ["./land1.webp", "./land2.webp", "./land3.webp", "./land4.webp", "./land5.webp", "./land6.webp", "./land7.webp"];
  var DIM = [[1024, 1536], [1024, 1536], [1024, 1536], [887, 1774], [941, 1672], [941, 1672], [856, 1836]];   // picture size of each land (w, h)
  // stone path of each backdrop (pixels of the 1024x1536 picture), bottom -> peak; stages are spaced evenly along it
  var PATHS = [
    [[560,1345],[558,1300],[500,1250],[435,1215],[395,1170],[405,1125],[470,1085],[560,1040],[640,990],[700,950],[715,900],[680,860],[610,805],[540,765],[430,710],[405,660],[450,620],[530,590],[610,560],[690,520],[680,490],[630,470],[560,440],[500,400],[450,360],[430,335],[500,320],[570,295],[610,270]],
    [[390,1450],[430,1345],[445,1250],[470,1180],[540,1120],[600,1060],[580,1000],[520,950],[520,890],[555,830],[620,790],[700,765],[745,710],[720,650],[650,600],[590,560],[580,510],[615,460],[560,425],[490,390],[430,350],[395,300],[370,240],[345,185]],
    [[505,1335],[530,1245],[560,1170],[620,1110],[580,1050],[500,1010],[420,960],[360,910],[345,860],[420,815],[480,780],[525,735],[525,690],[520,650],[500,600],[500,550],[480,500],[500,450],[520,400],[500,360],[430,320],[370,280],[340,235]],
    [[600,1740],[580,1650],[520,1570],[470,1500],[400,1440],[330,1390],[400,1330],[500,1290],[600,1240],[650,1200],[600,1140],[520,1100],[450,1060],[440,1020],[520,985],[600,960],[700,930],[760,870],[770,830],[700,800],[620,765],[540,730],[460,690],[410,655],[470,625],[540,590],[570,560],[500,520],[420,490],[360,455],[430,425],[520,405],[610,385],[640,340],[600,300]],
    [[700,1635],[620,1585],[540,1545],[430,1500],[340,1450],[300,1400],[350,1330],[370,1265],[460,1235],[540,1215],[600,1170],[700,1140],[740,1080],[680,1030],[600,1000],[540,960],[470,930],[400,900],[360,870],[380,840],[440,820],[520,780],[600,760],[690,740],[720,700],[660,660],[590,630],[540,600],[520,570],[580,540],[660,520],[720,490],[740,460],[700,440],[640,420],[650,385]],
    [[700,1640],[580,1590],[470,1530],[400,1470],[340,1420],[280,1380],[260,1315],[330,1275],[420,1230],[520,1200],[600,1150],[680,1120],[650,1060],[560,1030],[470,1010],[400,970],[340,925],[410,895],[480,870],[560,830],[610,785],[690,745],[740,700],[690,670],[600,640],[520,610],[470,570],[440,540],[520,505],[600,490],[690,465],[760,440],[700,410],[620,385],[580,360],[630,330]],
    [[430,1700],[440,1600],[430,1540],[380,1490],[300,1440],[270,1385],[330,1345],[420,1310],[500,1280],[560,1240],[610,1200],[560,1160],[480,1130],[400,1090],[340,1050],[310,1010],[370,980],[440,950],[520,920],[580,890],[640,845],[620,790],[590,740],[560,700],[480,670],[400,640],[330,610],[290,580],[350,560],[430,545],[520,525],[600,500],[660,470],[630,430],[560,400],[480,370],[430,345],[500,325],[540,300]]
  ];
  // each land's stage line: the stone path (smoothed) with a gentle sideways wiggle that fades in/out at both ends
  function smooth(p) {                                                  // Catmull-Rom through the hand-placed points
    var q = [p[0]].concat(p, [p[p.length - 1]]), out = [], i, k;
    for (i = 1; i < q.length - 2; i++) {
      var p0 = q[i - 1], p1 = q[i], p2 = q[i + 1], p3 = q[i + 2], n = Math.max(2, Math.floor(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
      for (k = 0; k < n; k++) {
        var t = k / n, t2 = t * t, t3 = t2 * t, pt = [];
        for (var j = 0; j < 2; j++) pt.push(.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3));
        out.push(pt);
      }
    }
    out.push(p[p.length - 1]); return out;
  }
  var CURVE = PATHS.map(function (p) {
    var base = smooth(p), cum = [0], i, pts = [], W = 7;
    for (i = 1; i < base.length; i++) cum.push(cum[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]));
    var L = cum[cum.length - 1];
    for (i = 0; i < base.length; i++) {
      var a = Math.max(0, i - W), b = Math.min(base.length - 1, i + W), dx = base[b][0] - base[a][0], dy = base[b][1] - base[a][1], dl = Math.hypot(dx, dy) || 1;
      var env = Math.min(1, cum[i] / 70, (L - cum[i]) / 70), off = AMP * env * Math.sin(2 * Math.PI * cum[i] / WAVE);
      pts.push([base[i][0] - dy / dl * off, base[i][1] + dx / dl * off]);
    }
    var c = [0]; for (i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts: pts, cum: c, len: c[c.length - 1] };
  });
  function spot(l, k) {                                                // k-th stage of land l -> point on its line (equal arc length)
    var c = CURVE[l], d = c.len * k / (COUNTS[l] - 1), lo = 0, hi = c.cum.length - 1;
    while (lo < hi - 1) { var mid = (lo + hi) >> 1; if (c.cum[mid] <= d) lo = mid; else hi = mid; }
    var seg = c.cum[hi] - c.cum[lo] || 1, t = Math.min(1, Math.max(0, (d - c.cum[lo]) / seg));
    return [c.pts[lo][0] + (c.pts[hi][0] - c.pts[lo][0]) * t, c.pts[lo][1] + (c.pts[hi][1] - c.pts[lo][1]) * t];
  }

  /* ---------- text (EN / AR / FR) ---------- */
  var TX = {
    en: { play: "Play level", title: "Level map", land: "Land", locked: "Finish the previous level to unlock this one.", done: "You already solved this level ✓",
      cleared: "{z} cleared! +{n} ⭐", unlocked: "Land {n} unlocked 🔓", llocked: "Complete Land {n} first to unlock this land.", all: "You finished every level! 🏆", lands: "Lands",
      level: "Level", state_locked: "locked", state_done: "done", state_now: "current", stars: "Stars", reveals: "Reveal uses", account: "Profile", menu: "Menu",
      prev: "Previous land", next: "Next land", close: "Close",
      hop: "Show the map between puzzles", swap: "Change puzzle", swapNone: "No changes left today. Come back tomorrow!", swapSolved: "Change the puzzle? It will not count as solved." },
    ar: { play: "العب المرحلة", title: "خريطة المراحل", land: "المنطقة", locked: "أكمل المرحلة السابقة لفتح هذه المرحلة.", done: "لقد أنجزت هذه المرحلة ✓",
      cleared: "اكتملت {z}! +{n} ⭐", unlocked: "تم فتح المنطقة {n} 🔓", llocked: "أكمل المنطقة {n} أولاً لفتح هذه المنطقة.", all: "أنهيت جميع المراحل! 🏆", lands: "المناطق",
      level: "المرحلة", state_locked: "مقفلة", state_done: "مكتملة", state_now: "الحالية", stars: "النجوم", reveals: "مرات كشف الحل", account: "الحساب", menu: "القائمة",
      prev: "المنطقة السابقة", next: "المنطقة التالية", close: "إغلاق",
      hop: "إظهار الخريطة بين الألغاز", swap: "تغيير اللغز", swapNone: "انتهت محاولات التغيير لهذا اليوم. عُد غداً!", swapSolved: "" },
    fr: { play: "Jouer le niveau", title: "Carte des niveaux", land: "Région", locked: "Terminez le niveau précédent pour débloquer celui-ci.", done: "Vous avez déjà réussi ce niveau ✓",
      cleared: "{z} terminée ! +{n} ⭐", unlocked: "Région {n} débloquée 🔓", llocked: "Terminez d'abord la région {n} pour débloquer celle-ci.", all: "Vous avez terminé tous les niveaux ! 🏆", lands: "Régions",
      level: "Niveau", state_locked: "verrouillé", state_done: "terminé", state_now: "en cours", stars: "Étoiles", reveals: "Révélations", account: "Profil", menu: "Menu",
      prev: "Région précédente", next: "Région suivante", close: "Fermer",
      hop: "Afficher la carte entre les énigmes", swap: "Changer l'énigme", swapNone: "Plus de changements aujourd'hui. Revenez demain !", swapSolved: "" }
  };
  var LN = [["Moonlit Citadel", "قلعة ضوء القمر", "Citadelle Lunaire"], ["Sunrise Highlands", "مرتفعات الشروق", "Hauts de l'Aube"], ["Golden Sands", "الرمال الذهبية", "Sables Dorés"],
    ["Enchanted Meadow", "المرج المسحور", "Prairie Enchantée"], ["Frost Kingdom", "مملكة الصقيع", "Royaume de Givre"], ["Coral Depths", "أعماق المرجان", "Abysses de Corail"], ["Starlight Realm", "عالم النجوم", "Royaume Stellaire"]];
  function lg() { return (typeof lang === "string" && TX[lang]) ? lang : "en"; }
  function tx(k, v) { var s = TX[lg()][k] || TX.en[k] || k; if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x])); return s; }
  function lname(l) { return LN[l][{ en: 0, ar: 1, fr: 2 }[lg()]]; }
  function isRtl() { return lg() === "ar"; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  /* ---------- the 100 stages ---------- */
  function levelFor(k, n) {                                            // light stages first, blending into harder ones towards the peak
    var p = k / (n - 1), base = p < .34 ? 1 : p < .67 ? 2 : 3;
    if (Math.abs(p - .34) < .07) return k % 2 ? 2 : 1;
    if (Math.abs(p - .67) < .07) return k % 2 ? 3 : 2;
    return base;
  }
  function buildNodes() {
    var counters = {}, out = [], g = 0;
    for (var l = 0; l < LANDS; l++) for (var k = 0; k < COUNTS[l]; k++, g++) {
      var lvl = levelFor(k, COUNTS[l]), c = CYCLE[g % CYCLE.length], key = c + lvl;
      var n = counters[key] = (counters[key] || 0) + 1, pool = [];
      for (var j = 0; j < puzzles.length; j++) if (puzzles[j].c === c && puzzles[j].l === lvl) pool.push(j);
      if (!pool.length) continue;
      out.push({ i: out.length, land: l, k: k, cat: c, lvl: lvl, id: pool[(n - 1) % pool.length] });
    }
    return out;
  }
  function status(nodes) {
    var cur = -1;
    for (var i = 0; i < nodes.length; i++) if (state.done.indexOf(nodes[i].id) < 0) { cur = i; break; }
    return { cur: cur, isDone: function (n) { return state.done.indexOf(n.id) >= 0; } };
  }
  function curLand(st, nodes) { return st.cur < 0 ? LANDS - 1 : nodes[st.cur].land; }
  function landNodes(l) { return nodes.filter(function (n) { return n.land === l; }); }
  function landDone(l) { var c = 0; landNodes(l).forEach(function (n) { if (state.done.indexOf(n.id) >= 0) c++; }); return c; }

  /* ---------- view ---------- */
  var view = null, stage = null, scroller = null, world = null, pill = null, sheet = null, banner = null, hud = null, prevB = null, nextB = null;
  var playB = null, nodes = [], nodePuz = null, target = null, land = 0, SC = [], TOP = [], SW = [], SH = [], SL = [], segs = [], colW = 0, colH = 0;

  function ensureView() {
    if (view) return;
    view = el("section", "view hidden mp-view"); view.id = "mapView";
    stage = el("div", "mp-stage");
    scroller = el("div", "mp-scroll"); scroller.setAttribute("dir", "ltr"); scroller.tabIndex = 0;
    world = el("div", "mp-col"); scroller.appendChild(world);
    // swipe past the edge of a land to change land
    var sx0 = 0, sy0 = 0, sl0 = 0;
    scroller.addEventListener("touchstart", function (e) { var t = e.touches[0]; sx0 = t.clientX; sy0 = t.clientY; sl0 = scroller.scrollLeft; }, { passive: true });
    scroller.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx0, dy = t.clientY - sy0;
      if (Math.abs(dx) < 90 || Math.abs(dx) < 1.6 * Math.abs(dy)) return;
      var max = scroller.scrollWidth - scroller.clientWidth, atEdge = max <= 2 || (dx < 0 ? scroller.scrollLeft >= max - 2 && sl0 >= max - 2 : scroller.scrollLeft <= 2 && sl0 <= 2);
      if (!atEdge) return;
      var fwd = isRtl() ? dx > 0 : dx < 0; goLand(land + (fwd ? 1 : -1));
    }, { passive: true });
    hud = el("div", "mp-hud");
    var menu = el("button", "mp-hb mp-hmenu", "☰"); menu.type = "button"; menu.id = "mpMenu"; menu.onclick = function () { if (window.ESDrawer) window.ESDrawer.open(); };
    var right = el("div", "mp-hright");
    var chS = el("span", "mp-chip"), chR = el("button", "mp-chip"), prof = el("button", "mp-hb mp-hprof", "👤");
    chR.type = prof.type = "button"; chS.id = "mpStars"; chR.id = "mpReveals"; prof.id = "mpProfile";
    chR.onclick = function () { if (window.ESDrawer) window.ESDrawer.go("store"); };
    prof.onclick = function () { var a = document.querySelector(".acct-btn"); if (a) a.click(); };
    right.append(chS, chR, prof); if (window.ESAudio && window.ESAudio.button) right.prepend(window.ESAudio.button()); hud.append(menu, right);
    var bar = el("div", "mp-bottom");
    prevB = el("button", "mp-hb mp-prev"); nextB = el("button", "mp-hb mp-next"); prevB.type = nextB.type = "button";
    prevB.onclick = function () { goLand(land - 1); }; nextB.onclick = function () { goLand(land + 1); };
    pill = el("button", "mp-pill"); pill.type = "button"; pill.onclick = function () { toggleSheet(); };
    playB = el("button", "mp-play"); playB.type = "button";
    playB.onclick = function () { var st = status(nodes); if (st.cur >= 0) start(nodes[st.cur]); };
    bar.append(prevB, pill, nextB); stage.appendChild(playB);
    sheet = el("div", "mp-sheet hidden");
    banner = el("div", "mp-banner hidden"); banner.setAttribute("role", "status");
    stage.append(scroller, hud, bar, banner, sheet);
    view.appendChild(stage);
    var anchor = $("playView"); (anchor && anchor.parentNode ? anchor.parentNode : document.querySelector("main.shell")).appendChild(view);
    // any main tab leaves the map
    document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { if (view) view.classList.add("hidden"); nodePuz = null; lvl = 0; }); });
    world.addEventListener("click", function (e) {                          // smart tap: the stage nearest to the finger wins (stage dots are small on phones)
      var best = null, bd = 1e9, near = view.querySelectorAll(".mp-world.mp-live .mp-node"), reach = stage.classList.contains("mp-phone") ? 30 : 26, i;
      for (i = 0; i < near.length; i++) {
        var r = near[i].getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
        if (near[i].classList.contains("now")) d = d <= 40 ? -1 : d - 14;       // the current stage gets a bigger target
        if (d < bd) { bd = d; best = near[i]; }
      }
      if (!best || bd > reach) return;
      var st = status(nodes), n = nodes[+best.dataset.i], done = st.isDone(n), now = n.i === st.cur;
      tap(n, !done && !now, done);
    });
    var rz = 0;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (view && !view.classList.contains("hidden")) { layout(); scrollToGoal(false); } }, 120); });
    var top = document.querySelector(".top-actions");                    // keep the HUD profile button in step with the header's account button
    if (top && window.MutationObserver) new MutationObserver(paintHud).observe(top, { subtree: true, childList: true, characterData: true });
  }

  function layout() {                                                       // one land at a time: the picture always covers the screen, stages are never closer than SPACING px
    var vw = stage.clientWidth || window.innerWidth, vh = stage.clientHeight || window.innerHeight, l = land, phone = vw < 700;
    SPACING = phone ? SP_PHONE : SP_PC; stage.classList.toggle("mp-phone", phone);          // phone: land zoomed out (about 3 screens wide) with small stage dots
    var s = Math.max(vw / DIM[l][0], vh / DIM[l][1], SPACING * (COUNTS[l] - 1) / CURVE[l].len);
    SC[l] = s; SW[l] = Math.round(DIM[l][0] * s); SH[l] = Math.round(DIM[l][1] * s); TOP[l] = 0; SL[l] = 0; colW = SW[l]; colH = SH[l];
    world.style.width = colW + "px"; world.style.height = colH + "px";
    var sg = segs[l]; if (sg) { sg.style.top = "0px"; sg.style.left = "0px"; sg.style.width = colW + "px"; sg.style.height = colH + "px"; }
  }
  function nodePos(n) { var s = spot(n.land, n.k); return { x: isRtl() ? DIM[n.land][0] - s[0] : s[0], y: s[1] }; }
  function scrollToNode(i, smooth) {
    var n = nodes[Math.max(0, Math.min(nodes.length - 1, i))]; if (!n || !colH) return;
    var p = nodePos(n), l = n.land;
    scroller.scrollTo({ left: Math.max(0, SL[l] + p.x * SC[l] - scroller.clientWidth / 2), top: Math.max(0, TOP[l] + p.y * SC[l] - scroller.clientHeight * .6), behavior: smooth ? "smooth" : "auto" });
  }
  function goalIn(l) {                                                      // where to look in land l: its current stage, else its start / peak
    var st = status(nodes), ln = landNodes(l);
    if (st.cur >= 0 && nodes[st.cur].land === l) return st.cur;
    return l < curLand(st, nodes) || st.cur < 0 ? ln[ln.length - 1].i : ln[0].i;
  }
  function scrollToGoal(smooth) { live(); scrollToNode(goalIn(land), smooth); }
  function live() { var sg = segs[land]; if (!sg) return; var img = sg.firstChild; if (!img.getAttribute("src")) img.src = IMG[land]; sg.classList.add("mp-live"); }

  function paintHud() {
    if (!hud) return;
    $("mpStars").innerHTML = '⭐ <b>' + state.points + '</b>'; $("mpStars").setAttribute("aria-label", tx("stars"));
    $("mpReveals").innerHTML = '👀 <b>' + (state.reveals | 0) + '</b>'; $("mpReveals").setAttribute("aria-label", tx("reveals"));
    $("mpMenu").setAttribute("aria-label", tx("menu"));
    var a = document.querySelector(".acct-btn"), mini = a && a.querySelector(".acct-mini"), p = $("mpProfile");
    p.innerHTML = mini ? mini.outerHTML : "👤"; p.setAttribute("aria-label", a ? (a.getAttribute("aria-label") || tx("account")) : tx("account"));
  }
  function paintBottom() {
    if (!nodes.length) return;
    var st = status(nodes), locked = land > curLand(st, nodes);
    pill.innerHTML = '<span class="mp-pz">' + (locked ? "🔒 " : "") + tx("land") + ' ' + (land + 1) + '/' + LANDS + '</span><b>' + lname(land) + '</b><i>' + landDone(land) + '/' + COUNTS[land] + '</i>';
    var rtl = isRtl();
    prevB.textContent = rtl ? "▶" : "◀"; nextB.textContent = rtl ? "◀" : "▶";
    prevB.setAttribute("aria-label", tx("prev")); nextB.setAttribute("aria-label", tx("next"));
    prevB.disabled = land <= 0; nextB.disabled = land >= LANDS - 1;
    playB.hidden = st.cur < 0; if (st.cur >= 0) playB.innerHTML = "▶ " + tx("play", { n: nodes[st.cur].k + 1 }) + " <b>" + (nodes[st.cur].land + 1) + "·" + (nodes[st.cur].k + 1) + "</b>";
  }
  function toggleSheet(force) {
    var open = force !== undefined ? force : sheet.classList.contains("hidden");
    sheet.classList.toggle("hidden", !open);
    if (!open) return;
    var st = status(nodes), cl = curLand(st, nodes), html = '<div class="mp-sh-head"><strong>' + tx("lands") + '</strong><button type="button" class="mp-x" aria-label="' + tx("close") + '">✕</button></div>';
    for (var l = 0; l < LANDS; l++) {
      var off = l > cl, d = landDone(l);
      html += '<button type="button" class="mp-zrow' + (off ? " off" : "") + (l === land ? " on" : "") + '" data-l="' + l + '"><span class="mp-zn">' + (off ? "🔒" : l + 1) + '</span><span class="mp-zt">' + lname(l) + '</span><span class="mp-zp">' + (d === COUNTS[l] ? "✓" : d + "/" + COUNTS[l]) + '</span></button>';
    }
    html += '<button type="button" class="mp-hoprow" aria-pressed="' + hopOn() + '"><span>🎬 ' + tx("hop") + '</span><b>' + (hopOn() ? "ON" : "OFF") + '</b></button>';
    sheet.innerHTML = html;
    sheet.querySelector(".mp-hoprow").onclick = function () { try { localStorage.setItem("es_hop", hopOn() ? "0" : "1"); } catch (e) {} toggleSheet(true); };
    sheet.querySelector(".mp-x").onclick = function () { toggleSheet(false); };
    sheet.querySelectorAll(".mp-zrow").forEach(function (b) { b.onclick = function () { toggleSheet(false); goLand(+b.dataset.l); }; });
  }
  function goLand(l) {
    if (l < 0 || l >= LANDS || l === land) return;
    var st = status(nodes), cl = curLand(st, nodes);
    land = l; render(); scrollToGoal(false);
    world.classList.remove("mp-swap"); void world.offsetWidth; world.classList.add("mp-swap");
    if (l > cl) toast(tx("llocked", { n: l }));
  }

  function render() {
    var st = status(nodes), cl = curLand(st, nodes), rtl = isRtl(), l = land;
    world.innerHTML = ""; segs = [];
    var seg = el("div", "mp-world" + (l > cl ? " zlock" : "")); seg.dataset.land = l;
    var img = el("img", "mp-img"); img.alt = ""; img.draggable = false; img.decoding = "async";
    img.style.transform = rtl ? "scaleX(-1)" : "";
    seg.append(img, el("div", "mp-veil"));
    landNodes(l).forEach(function (n) {
      var done = st.isDone(n), now = n.i === st.cur, lock = !done && !now, p = nodePos(n);
      var b = el("button", "mp-node " + (done ? "done" : now ? "now" : "locked"));
      b.type = "button"; b.dataset.i = n.i;
      b.style.left = (p.x / DIM[l][0] * 100) + "%"; b.style.top = (p.y / DIM[l][1] * 100) + "%";
      b.setAttribute("aria-label", tx("level") + " " + (n.k + 1) + " - " + tx(done ? "state_done" : now ? "state_now" : "state_locked"));
      b.innerHTML = (lock ? '<span class="mp-lock">🔒</span>' : "") + '<span class="mp-num">' + (n.k + 1) + '</span>';
      seg.appendChild(b);
    });
    segs[l] = seg; world.appendChild(seg);
    if (st.cur < 0) { banner.textContent = tx("all"); banner.classList.remove("hidden"); }
    layout(); live(); paintHud(); paintBottom();
  }

  function tap(n, locked, done) {
    if (locked) { toast(tx("locked")); return; }
    if (done) { toast(tx("done")); return; }
    start(n);
  }
  function start(n) {
    var t = document.querySelector('.tab[data-view="play"]'); if (t) t.click();       // shows the Play section (and clears any old level)
    target = n.id; nodePuz = puzzles[altOf(n.id)];
    cat = n.cat; lvl = n.lvl; sharedMode = false;
    var ls = list(); pos = Math.max(0, ls.indexOf(nodePuz));
    showPuzzle();
    window.scrollTo(0, 0);
  }

  function bonus() {
    if (!Array.isArray(state.mapLands3)) state.mapLands3 = [];
    var got = [];
    for (var l = 0; l < LANDS; l++) {
      if (state.mapLands3.indexOf(l) >= 0 || landDone(l) < COUNTS[l]) continue;
      state.mapLands3.push(l); state.points += BONUS; state.earned = (state.earned || 0) + BONUS; state.best = Math.max(state.best, state.points); got.push(l);
    }
    if (got.length) {
      try { save(); } catch (e) {}
      var l0 = got[got.length - 1], msg = "🎉 " + tx("cleared", { z: lname(l0), n: BONUS * got.length });
      if (l0 + 1 < LANDS) msg += " · " + tx("unlocked", { n: l0 + 2 });
      banner.textContent = msg;
      banner.classList.remove("hidden", "mp-fade"); void banner.offsetWidth; banner.classList.add("mp-fade");
      setTimeout(function () { banner.classList.add("hidden"); }, 4600);
    }
    return got.length > 0;
  }

  /* ---------- the little traveller: after a correct answer the map shows the player hopping to the next stage, then the next puzzle opens ---------- */
  function hopOn() { try { return localStorage.getItem("es_hop") !== "0"; } catch (e) { return true; } }
  var hopT = [], hopCb = null;
  function hopStop(runCb) {
    hopT.forEach(clearTimeout); hopT = [];
    var h = world && world.querySelector(".mp-hero"); if (h) h.remove();
    var cb = hopCb; hopCb = null; if (runCb && cb) cb();
  }
  function hop(prev, next, cb) {
    hopStop(false); hopCb = cb;
    var a = nodes[prev], b = nodes[next], seg = segs[land];
    if (!a || !b || !seg || a.land !== land || b.land !== land) { hopStop(true); return; }
    var pa = nodePos(a), pb = nodePos(b), d = DIM[land];
    var me = $("mpProfile"), hero = el("div", "mp-hero");
    hero.innerHTML = me && me.innerHTML && me.firstElementChild ? me.innerHTML : "🧭";
    hero.style.left = (pa.x / d[0] * 100) + "%"; hero.style.top = (pa.y / d[1] * 100) + "%";
    seg.appendChild(hero); void hero.offsetWidth;
    var skip = function () { view.removeEventListener("pointerdown", skip, true); hopStop(true); };
    view.addEventListener("pointerdown", skip, true);
    hopT.push(setTimeout(function () { hero.style.left = (pb.x / d[0] * 100) + "%"; hero.style.top = (pb.y / d[1] * 100) + "%"; hero.classList.add("go"); }, 350));
    hopT.push(setTimeout(function () { var nn = world.querySelector('.mp-node[data-i="' + next + '"]'); if (nn) { nn.classList.remove("pop"); void nn.offsetWidth; nn.classList.add("pop"); } hero.classList.add("arrived"); }, 1350));
    hopT.push(setTimeout(function () { view.removeEventListener("pointerdown", skip, true); hopStop(true); }, 1750));
  }

  function open(opts) {
    opts = opts || {}; ensureView(); if (hopCb && !opts.from) hopStop(false);
    nodes = buildNodes();
    banner.classList.add("hidden"); sheet.classList.add("hidden");
    setView("map");                                          // hides the built-in sections; Store/Community hide themselves on their own tabs
    ["communityView", "leaderboardView", "storeView"].forEach(function (id) { var e = $(id); if (e) e.classList.add("hidden"); });
    view.classList.remove("hidden");
    var prev = opts.from;
    bonus();
    if (landDone(0) + landDone(1) + landDone(2) >= SEASON1 && window.ESSeason && !window.ESSeason.has("s1")) setTimeout(function () { window.ESSeason.celebrate("s1"); }, prev !== undefined ? 700 : 300);   // Season 1 finale reward
    var st = status(nodes), gl = curLand(st, nodes), goal = st.cur < 0 ? TOTAL - 1 : st.cur;
    var fromLand = prev !== undefined && prev >= 0 && nodes[prev] ? nodes[prev].land : -1;
    if (fromLand >= 0 && fromLand !== gl) {                  // a land was just completed: show its last stage, then climb into the next land
      land = fromLand; render(); scrollToNode(prev, false);
      var pn = world.querySelector('.mp-node[data-i="' + prev + '"]'); if (pn) pn.classList.add("pop");
      setTimeout(function () { land = gl; render(); scrollToGoal(false); world.classList.remove("mp-swap"); void world.offsetWidth; world.classList.add("mp-swap"); }, 1500);
    } else {
      land = gl; render();
      if (fromLand >= 0 && prev !== goal) {
        scrollToNode(prev, false);
        var pn2 = world.querySelector('.mp-node[data-i="' + prev + '"]'); if (pn2) pn2.classList.add("pop");
        setTimeout(function () { scrollToNode(goal, true); }, 600);
      } else scrollToGoal(false);
    }
  }

  /* ---------- hooks (wrap the game's own functions; nothing in app.js changes) ---------- */
  // Level play: the Play card is headed "Land n - name / Category / Level k"
  /* ---------- change puzzle: 3 swaps per day ---------- */
  var SWAPS = 3;
  function swapUsed() { return state.swapDay === todayKey ? (state.swapUsed | 0) : 0; }
  function swapLeft() { return Math.max(0, SWAPS - swapUsed()); }
  function altOf(id) { var m = state.swapMap; return (m && typeof m[id] === "number" && puzzles[m[id]]) ? m[id] : id; }
  function pickSpare(n) {
    var cur0 = altOf(n.id), used = {}, ns = nodes.length ? nodes : (nodes = buildNodes()), a = [], b = [];
    ns.forEach(function (x) { used[x.id] = 1; });
    for (var j = 0; j < puzzles.length; j++) {
      var q = puzzles[j]; if (j === cur0 || q.c !== n.cat || q.l !== n.lvl || state.done.indexOf(j) >= 0) continue;
      (used[j] ? b : a).push(j);                                       // spare puzzles first; otherwise borrow a later stage's puzzle of the same kind
    }
    var pool = a.length ? a : b; return pool.length ? pool[Math.floor(Math.random() * pool.length)] : -1;
  }
  function swapNow() {
    if (!(nodePuz && cur === nodePuz) || target === null) return;
    if (swapLeft() <= 0) { toast(tx("swapNone")); return; }
    var n = null, ns = nodes.length ? nodes : (nodes = buildNodes()); ns.forEach(function (x) { if (x.id === target) n = x; });
    if (!n) return; var alt = pickSpare(n); if (alt < 0) { toast(tx("swapNone")); return; }
    if (state.swapDay !== todayKey) { state.swapDay = todayKey; state.swapUsed = 0; }
    state.swapUsed = (state.swapUsed | 0) + 1;
    if (!state.swapMap || typeof state.swapMap !== "object") state.swapMap = {};
    state.swapMap[n.id] = alt; save();
    nodePuz = puzzles[alt]; var ls = list(); pos = Math.max(0, ls.indexOf(nodePuz));
    showPuzzle(); window.scrollTo(0, 0);
  }
  function swapButton() {
    var b = $("swapBtn"), tools = document.querySelector("#playView .game-tools"); if (!tools) return null;
    if (!b) {
      b = el("button", "soft-btn swap-btn"); b.id = "swapBtn"; b.type = "button";
      b.addEventListener("click", swapNow);
      var h = $("hintBtn"); tools.insertBefore(b, h && h.nextSibling);
    }
    return b;
  }
  function paintSwap() {
    var b = swapButton(); if (!b) return;
    var inL = !!(nodePuz && cur === nodePuz); b.classList.toggle("hidden", !inL); b.style.display = inL ? "" : "none";
    b.disabled = swapLeft() <= 0; b.innerHTML = "🔄 " + tx("swap") + ' <b class="rv-count">' + swapLeft() + "/" + SWAPS + "</b>";
  }

  function levelHeader() {
    var eb = document.querySelector("#playView .section-heading .eyebrow"), num = $("puzzleNumber"); if (!eb || !num) return;
    if (nodePuz && cur === nodePuz) {
      var ni = -1, ns = nodes.length ? nodes : (nodes = buildNodes());
      for (var i = 0; i < ns.length; i++) if (ns[i].id === target) ni = i;
      if (ni >= 0) { eb.textContent = tx("land") + " " + (ns[ni].land + 1) + " · " + lname(ns[ni].land); num.textContent = tx("level") + " " + (ns[ni].k + 1) + "/" + COUNTS[ns[ni].land]; }
    } else if (typeof t === "function") eb.textContent = t("dailyLabel");
    paintSwap();
  }
  // climbing stages: no direct answer reveal (hints still work). Free play / daily keep the Reveal button.
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("#revealBtn");
    if (b && window.ESMap && window.ESMap.inLevel()) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  var _show = window.showPuzzle;
  window.showPuzzle = function () {
    var r = _show.apply(this, arguments);
    try {
      if (nodePuz && cur !== nodePuz) { nodePuz = null; target = null; lvl = 0; }
      levelHeader();
      if (view && !view.classList.contains("hidden")) open({});
    } catch (e) { /* never break the game */ }
    return r;
  };
  var _check = window.checkAnswer;
  window.checkAnswer = function () {
    var id = target, alt = id !== null ? altOf(id) : null, before = id !== null && state.done.indexOf(alt) >= 0;
    var r = _check.apply(this, arguments);
    try {
      if (id !== null && !before && state.done.indexOf(alt) >= 0 && cur === puzzles[alt]) {
        if (alt !== id) { if (state.done.indexOf(id) < 0) state.done.push(id); delete state.swapMap[id]; save(); }   // a swapped stage is completed by its replacement puzzle
        var prev = -1; for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) prev = i;
        target = null;
        setTimeout(function () {
          // solving a stage unlocks the next one and moves straight to it; a finished land goes back to the map (bonus + next land unlocked)
          var st = status(nodes);
          if (st.cur >= 0 && nodes[st.cur].land === nodes[prev].land) {
            var nx = st.cur;
            if (!hopOn()) { start(nodes[nx]); return; }
            var tries = 0, go = function () {                                      // wait until the "Well done" window is closed, then show the map and the hop, then open the next puzzle
              if (document.querySelector(".ok-modal") && ++tries < 400) { setTimeout(go, 120); return; }
              if ((view && !view.classList.contains("hidden")) || target !== null || ($("playView") && $("playView").classList.contains("hidden"))) return;      // the player went elsewhere meanwhile
              open({ from: prev }); hop(prev, nx, function () { start(nodes[nx]); });
            };
            go();
          }
          else open({ from: prev });
        }, 1100);
      }
    } catch (e) { /* never break the game */ }
    return r;
  };

  window.ESMap = { open: open, inLevel: function () { return !!nodePuz && cur === nodePuz; }, owns: function (p) { return !!nodePuz && p === nodePuz; }, nodes: function () { return nodes.length ? nodes : (nodes = buildNodes()); }, land: function () { return land; }, goLand: goLand };
})();
