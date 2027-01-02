/* Emoji Secret - Level map (3D). One long road through 8 worlds; every puzzle of the game is a stage, no free play.
   The first 700 stages keep exactly the order of the old 7 lands (so nobody's progress moves); all other puzzles follow in blocks of ~100,
   mixing the five modes in proportion to how many puzzles each one has, easy -> hard inside every block.
   Progress is derived from state.done, so it can never disagree with the game. The only saved field this file adds is
   state.mapLands3 (blocks of ~100 stages whose +50 star bonus was already paid). The 3D scene lives in map3d.js (Three.js);
   without WebGL the same stages are shown as a plain grid. Loaded after the game scripts. */
(function () {
  "use strict";
  if (typeof puzzles === "undefined" || typeof state === "undefined" || typeof showPuzzle !== "function" || typeof setView !== "function") return;

  var BONUS = 50, SEASON1 = 300, OLD_LANDS = 3, NW = 8;
  var BATCH_ENDS = [1876];                 // puzzles with an index below this were on the map from the start; every later batch of puzzles is appended as new blocks (add the new total here when you add puzzles)
  var CYCLE = ["riddle", "emoji", "quiz", "word", "math"];
  var LANDS = 0, TOTAL = 0;

  /* ---------- text (EN / AR / FR) ---------- */
  var TX = {
    en: { play: "Play level", title: "Level map", world: "World", locked: "Finish the previous level to unlock this one.", done: "You already solved this level ✓",
      cleared: "{z} cleared! +{n} ⭐", coinsWon: "+{n} 🪙 coins for clearing {z}!", loginNeed: "Log in to collect your coin reward", all: "You finished every level! 🏆", lands: "Worlds", levels: "Levels",
      level: "Level", state_locked: "locked", state_done: "done", state_now: "current", stars: "Stars", reveals: "Reveal uses", account: "Profile", menu: "Menu",
      here: "Go to my level", close: "Close",
      hop: "Show the map between puzzles", fx: "Light mode (for slow phones)", swap: "Change puzzle", swapNone: "No changes left today. Come back tomorrow!", swapSolved: "Change the puzzle? It will not count as solved." },
    ar: { play: "العب المرحلة", title: "خريطة المراحل", world: "العالم", locked: "أكمل المرحلة السابقة لفتح هذه المرحلة.", done: "لقد أنجزت هذه المرحلة ✓",
      cleared: "اكتملت {z}! +{n} ⭐", coinsWon: "+{n} 🪙 عملة لإكمال {z}!", loginNeed: "سجّل الدخول لتستلم مكافأة العملات", all: "أنهيت جميع المراحل! 🏆", lands: "العوالم", levels: "المراحل",
      level: "المرحلة", state_locked: "مقفلة", state_done: "مكتملة", state_now: "الحالية", stars: "النجوم", reveals: "مرات كشف الحل", account: "الحساب", menu: "القائمة",
      here: "اذهب إلى مرحلتي", close: "إغلاق",
      hop: "إظهار الخريطة بين الألغاز", fx: "الوضع الخفيف (للهواتف البطيئة)", swap: "تغيير اللغز", swapNone: "انتهت محاولات التغيير لهذا اليوم. عُد غداً!", swapSolved: "" },
    fr: { play: "Jouer le niveau", title: "Carte des niveaux", world: "Monde", locked: "Terminez le niveau précédent pour débloquer celui-ci.", done: "Vous avez déjà réussi ce niveau ✓",
      cleared: "{z} terminés ! +{n} ⭐", coinsWon: "+{n} 🪙 pièces pour avoir terminé {z} !", loginNeed: "Connectez-vous pour recevoir vos pièces", all: "Vous avez terminé tous les niveaux ! 🏆", lands: "Mondes", levels: "Niveaux",
      level: "Niveau", state_locked: "verrouillé", state_done: "terminé", state_now: "en cours", stars: "Étoiles", reveals: "Révélations", account: "Profil", menu: "Menu",
      here: "Aller à mon niveau", close: "Fermer",
      hop: "Afficher la carte entre les énigmes", fx: "Mode léger (téléphones lents)", swap: "Changer l'énigme", swapNone: "Plus de changements aujourd'hui. Revenez demain !", swapSolved: "" }
  };
  var WN = [["Spring Village", "قرية الربيع", "Village du Printemps"], ["Kiosk Meadow", "مرج الكشك", "Prairie des Kiosques"], ["Temples", "المعابد", "Temples"], ["Volcano", "البركان", "Volcan"],
    ["Snow", "الثلج", "Neige"], ["Crystal Garden", "حديقة الكريستال", "Jardin de Cristal"], ["Purple City", "المدينة البنفسجية", "Ville Violette"], ["Star Palace", "قصر النجوم", "Palais des Étoiles"]];
  function lg() { return (typeof lang === "string" && TX[lang]) ? lang : "en"; }
  function tx(k, v) { var s = TX[lg()][k] || TX.en[k] || k; if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x])); return s; }
  function wname(w) { return WN[Math.max(0, Math.min(NW - 1, w))][{ en: 0, ar: 1, fr: 2 }[lg()]]; }
  function zone() { return Math.max(1, Math.ceil(TOTAL / NW)); }            // the 8 worlds split the road into equal parts (same rule as the 3D scene)
  function worldOf(i) { return Math.min(NW - 1, Math.floor(i / zone())); }
  function isRtl() { return lg() === "ar"; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  /* ---------- the stages ---------- */
  function levelFor(k, n) {                                            // light stages first, blending into harder ones towards the end of a block
    var p = k / (n - 1), base = p < .34 ? 1 : p < .67 ? 2 : 3;
    if (Math.abs(p - .34) < .07) return k % 2 ? 2 : 1;
    if (Math.abs(p - .67) < .07) return k % 2 ? 3 : 2;
    return base;
  }
  function hash01(n) { var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  function schedule(ids, land0, out) {                                 // blocks of ~100 stages; easy / medium / hard are mixed everywhere, the mix getting harder from world to world
    var n = ids.length; if (!n) return land0;
    var q = {}, tot = {}, given = {}, rem = {}, cnt = [0, 0, 0, 0];
    CYCLE.forEach(function (c) { tot[c] = 0; given[c] = 0; rem[c] = 0; });
    ids.forEach(function (id) { var p = puzzles[id], key = p.c + p.l; (q[key] = q[key] || []).push(id); tot[p.c]++; rem[p.c]++; cnt[p.l]++; });
    var s0 = out.length, span = s0 + n, seq = [], pos, k;
    for (pos = 0; pos < n; pos++) seq.push({ pos: pos, key: (s0 + pos) / span + (hash01(s0 + pos + 1) - .5) * 1.4 });   // rank by "position + noise": early stages mostly easy, late ones mostly hard, everything mixed
    seq.slice().sort(function (x, y) { return x.key - y.key; }).forEach(function (o, r) { o.lvl = r < cnt[1] ? 1 : r < cnt[1] + cnt[2] ? 2 : 3; });
    var nb = Math.max(1, Math.round(n / 100)), b;
    for (b = 0, pos = 0; b < nb; b++) {
      var m = Math.floor(n * (b + 1) / nb) - Math.floor(n * b / nb);
      for (k = 0; k < m; k++, pos++) {
        var lvl = seq[pos].lvl, best = null, bd = -1e9, got = -1, offs = [0, 1, -1, 2, -2], oi, tries = 0;
        var order = CYCLE.filter(function (c) { return rem[c]; }).sort(function (x, y) { return ((tot[y] * (pos + 1) / n - given[y]) - (tot[x] * (pos + 1) / n - given[x])); });
        for (oi = 0; oi < offs.length && got < 0; oi++) {
          var L = lvl + offs[oi]; if (L < 1 || L > 3) continue;
          for (var ci = 0; ci < order.length && got < 0; ci++) { var c = order[ci]; if (q[c + L] && q[c + L].length) { got = q[c + L].shift(); best = c; } }
        }
        if (got < 0) continue;
        given[best]++; rem[best]--;
        out.push({ i: out.length, land: land0 + b, k: k, cat: best, lvl: puzzles[got].l, id: got });
      }
    }
    return land0 + nb;
  }
  function buildNodes() {
    var out = [], used = {}, counters = {}, pools = {}, g = 0, l, k, j;
    for (j = 0; j < puzzles.length; j++) { var kk = puzzles[j].c + puzzles[j].l; (pools[kk] = pools[kk] || []).push(j); }
    for (l = 0; l < OLD_LANDS; l++) for (k = 0; k < 100; k++, g++) {       // stages 1-300: exactly the old first 3 lands
      var lvl = levelFor(k, 100), c = CYCLE[g % CYCLE.length], key = c + lvl, pool = pools[key] || [];
      var n = counters[key] = (counters[key] || 0) + 1;
      if (!pool.length) continue;
      var id = pool[(n - 1) % pool.length]; used[id] = 1;
      out.push({ i: out.length, land: l, k: k, cat: c, lvl: lvl, id: id });
    }
    var land0 = OLD_LANDS, prevEnd = 0, ends = BATCH_ENDS.concat([Infinity]);
    ends.forEach(function (e) {
      var ids = []; for (var x = 0; x < puzzles.length; x++) if (x >= prevEnd && x < e && !used[x]) ids.push(x);
      land0 = schedule(ids, land0, out); prevEnd = e;
    });
    TOTAL = out.length; LANDS = out.length ? out[out.length - 1].land + 1 : 0;
    return out;
  }
  function doneSet() { var s = {}, d = state.done || []; for (var i = 0; i < d.length; i++) s[d[i]] = 1; return s; }
  function status(ns) {
    var ds = doneSet(), cur = -1;
    for (var i = 0; i < ns.length; i++) if (!ds[ns[i].id]) { cur = i; break; }
    return { cur: cur, isDone: function (n) { return !!ds[n.id]; } };
  }
  function landNodes(l) { return nodes.filter(function (n) { return n.land === l; }); }
  function landDone(l) { var ds = doneSet(), c = 0; nodes.forEach(function (n) { if (n.land === l && ds[n.id]) c++; }); return c; }
  function landSize(l) { var c = 0; nodes.forEach(function (n) { if (n.land === l) c++; }); return c; }

  /* ---------- view ---------- */
  var view = null, stage = null, box = null, layer = null, hud = null, pill = null, sheet = null, banner = null, locB = null, playB = null, heroEl = null, grid = null;
  var nodes = [], nodePuz = null, target = null, eng = null, live = {}, moved = false, shownWorld = -1, zonesEl = null;
  function hopOn() { try { return localStorage.getItem("es_hop") !== "0"; } catch (e) { return true; } }

  function ensureView() {
    if (view) return;
    view = el("section", "view hidden mp-view"); view.id = "mapView";
    stage = el("div", "mp-stage");
    box = el("div", "mp3"); stage.appendChild(box);
    try { if (window.ESMap3D) eng = window.ESMap3D.create(box, { total: TOTAL }); } catch (e) { eng = null; }
    if (eng) {
      layer = el("div", "m3layer"); box.appendChild(layer);
      heroEl = el("div", "mp-hero m3hero"); layer.appendChild(heroEl);
      var drag = null;                                                   // drag up/down = fly along the road
      box.addEventListener("pointerdown", function (e) { drag = e.clientY; moved = false; });
      window.addEventListener("pointermove", function (e) {
        if (drag === null) return; var d = e.clientY - drag;
        if (moved || Math.abs(d) > 8) { moved = true; drag = e.clientY; eng.nudge(d * .015); }
      });
      var end = function () { drag = null; setTimeout(function () { moved = false; }, 60); };
      window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
      box.addEventListener("wheel", function (e) { eng.nudge(-e.deltaY * .005); }, { passive: true });
      eng.onFrame(onFrame);
      zonesEl = el("div", "m3zones"); stage.appendChild(zonesEl);             // 1..8 = jump to that world
      for (var zi = 0; zi < NW; zi++) (function (w) {
        var zb = el("button", "m3z", String(w + 1)); zb.type = "button"; zb.dataset.w = w;
        zb.onclick = function () { eng.setTarget(w * zone() + 6, true); };
        zonesEl.prepend(zb);
      })(zi);
    } else {
      grid = el("div", "mp-gridwrap"); stage.appendChild(grid);
    }
    hud = el("div", "mp-hud");
    var menu = el("button", "mp-hb mp-hmenu", "☰"); menu.type = "button"; menu.id = "mpMenu"; menu.onclick = function () { if (window.ESDrawer) window.ESDrawer.open(); };
    var right = el("div", "mp-hright");
    var chS = el("span", "mp-chip"), chR = el("button", "mp-chip"), prof = el("button", "mp-hb mp-hprof", "👤");
    chR.type = prof.type = "button"; chS.id = "mpStars"; chR.id = "mpReveals"; prof.id = "mpProfile";
    chR.onclick = function () { if (window.ESDrawer) window.ESDrawer.go("store"); };
    prof.onclick = function () { var a = document.querySelector(".acct-btn"); if (a) a.click(); };
    right.append(chS, chR, prof); if (window.ESAudio && window.ESAudio.button) right.prepend(window.ESAudio.button()); hud.append(menu, right);
    var bar = el("div", "mp-bottom");
    locB = el("button", "mp-hb mp-loc", "📍"); locB.type = "button"; locB.onclick = function () { var st = status(nodes); goTo(st.cur >= 0 ? st.cur : TOTAL - 1); };
    pill = el("button", "mp-pill"); pill.type = "button"; pill.onclick = function () { toggleSheet(); };
    playB = el("button", "mp-play"); playB.type = "button";
    playB.onclick = function () { var st = status(nodes); if (st.cur >= 0) start(nodes[st.cur]); };
    bar.append(locB, pill); stage.appendChild(playB);
    sheet = el("div", "mp-sheet hidden");
    banner = el("div", "mp-banner hidden"); banner.setAttribute("role", "status");
    stage.append(hud, bar, banner, sheet);
    view.appendChild(stage);
    var anchor = $("playView"); (anchor && anchor.parentNode ? anchor.parentNode : document.querySelector("main.shell")).appendChild(view);
    document.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { if (view) view.classList.add("hidden"); nodePuz = null; lvl = 0; }); });   // any main tab leaves the map
    if (window.MutationObserver) new MutationObserver(syncEngine).observe(view, { attributes: true, attributeFilter: ["class"] });
    var rz = 0;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (eng && view && !view.classList.contains("hidden")) eng.resize(); }, 120); });
    var top = document.querySelector(".top-actions");                    // keep the HUD profile button in step with the header's account button
    if (top && window.MutationObserver) new MutationObserver(paintHud).observe(top, { subtree: true, childList: true, characterData: true });
  }
  function syncEngine() {
    if (!eng || !view) return;
    if (view.classList.contains("hidden")) eng.stop(); else { eng.start(); requestAnimationFrame(function () { eng.resize(); }); }   // the 3D scene only runs while the map is on screen
  }
  function goTo(i) { if (eng) eng.setTarget(i); else gridScroll(i); }

  /* stage buttons floating over the 3D road: only the ~14 nearest are in the page */
  var RANGE = 15, stSnap = null;
  function makeNode(i) {
    var n = nodes[i], b = el("button", "m3n"); b.type = "button"; b.dataset.i = i;
    b.innerHTML = '<span class="m3t">' + (i + 1) + "</span>"; if (i >= 999) b.classList.add("m3-4");
    b.addEventListener("click", function () { if (moved) return; var st = status(nodes); tap(nodes[i], !st.isDone(nodes[i]) && i !== st.cur, st.isDone(nodes[i])); });
    layer.appendChild(b); live[i] = b; paintNode(b, i); return b;
  }
  function paintNode(b, i) {
    var st = stSnap || (stSnap = status(nodes)), d = st.isDone(nodes[i]), now = i === st.cur;
    b.classList.toggle("done", d); b.classList.toggle("now", now); b.classList.toggle("locked", !d && !now);
    b.setAttribute("aria-label", tx("level") + " " + (i + 1) + " - " + tx(d ? "state_done" : now ? "state_now" : "state_locked"));
  }
  function refreshNodes() { stSnap = status(nodes); for (var k in live) paintNode(live[k], +k); }
  function onFrame(wid) {
    if (!nodes.length) return;
    var v = eng.view(), first = Math.max(0, Math.floor(v) - 1), last = Math.min(TOTAL - 1, first + RANGE), i;
    for (var k in live) if (+k < first || +k > last) { live[k].remove(); delete live[k]; }
    for (i = first; i <= last; i++) {
      var b = live[i] || makeNode(i), p = eng.project(i, .3);
      var dia = Math.max(20, 140 * p.s), sc = dia / 64;
      b.style.display = (p.behind || p.y < 64 || p.y > stage.clientHeight + 40) ? "none" : "";
      b.style.transform = "translate(" + (p.x - 32).toFixed(1) + "px," + (p.y - 32).toFixed(1) + "px) scale(" + sc.toFixed(3) + ")";
      b.style.zIndex = String(2000 - Math.round(p.d * 10));
    }
    var hv = eng.hero(), f = hv - Math.floor(hv), hp = eng.project(hv, .3 + Math.sin(f * Math.PI) * 1.5), hd = Math.max(28, 90 * hp.s), hdia = Math.max(20, 140 * hp.s);
    heroEl.style.display = hp.behind ? "none" : "";
    heroEl.style.width = heroEl.style.height = hd + "px"; heroEl.style.margin = "0";
    heroEl.style.transform = "translate(" + (hp.x - hd / 2).toFixed(1) + "px," + (hp.y - hdia * .42 - hd * .95).toFixed(1) + "px)";
    heroEl.style.zIndex = "2100";
    if (wid !== shownWorld) { shownWorld = wid; paintBottom(); }
  }

  /* fallback without WebGL: the same stages as a plain grid, world by world */
  function renderGrid() {
    var st = status(nodes), html = "";
    for (var w = 0; w < NW; w++) {
      var a = w * zone(), z = Math.min(TOTAL, (w + 1) * zone()); if (a >= TOTAL) break;
      html += '<h3 class="mp-gh">' + wname(w) + '</h3><div class="mp-grid">';
      for (var i = a; i < z; i++) { var d = st.isDone(nodes[i]), now = i === st.cur; html += '<button type="button" class="mp-gb ' + (d ? "done" : now ? "now" : "locked") + '" data-i="' + i + '">' + (i + 1) + "</button>"; }
      html += "</div>";
    }
    grid.innerHTML = html;
    grid.onclick = function (e) { var b = e.target.closest("[data-i]"); if (!b) return; var n = nodes[+b.dataset.i], s2 = status(nodes); tap(n, !s2.isDone(n) && n.i !== s2.cur, s2.isDone(n)); };
  }
  function gridScroll(i) { var b = grid && grid.querySelector('[data-i="' + i + '"]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: "center" }); }

  function paintHud() {
    if (!hud) return;
    $("mpStars").innerHTML = '⭐ <b>' + state.points + '</b>'; $("mpStars").setAttribute("aria-label", tx("stars"));
    $("mpReveals").innerHTML = '👀 <b>' + (state.reveals | 0) + '</b>'; $("mpReveals").setAttribute("aria-label", tx("reveals"));
    $("mpMenu").setAttribute("aria-label", tx("menu"));
    var a = document.querySelector(".acct-btn"), mini = a && a.querySelector(".acct-mini"), p = $("mpProfile");
    p.innerHTML = mini ? mini.outerHTML : "👤"; p.setAttribute("aria-label", a ? (a.getAttribute("aria-label") || tx("account")) : tx("account"));
    if (heroEl) heroEl.innerHTML = mini ? mini.outerHTML : "🧭";
  }
  function paintBottom() {
    if (!nodes.length) return;
    var st = status(nodes), w = eng ? eng.worldId(Math.floor(eng.view())) : (st.cur >= 0 ? worldOf(st.cur) : NW - 1);
    var a = w * zone(), z = Math.min(TOTAL, (w + 1) * zone()), ds = doneSet(), d = 0;
    for (var i = a; i < z; i++) if (ds[nodes[i].id]) d++;
    pill.innerHTML = '<span class="mp-pz">' + tx("world") + ' ' + (w + 1) + '/' + NW + '</span><b>' + wname(w) + '</b><i>' + d + '/' + (z - a) + '</i>';
    if (zonesEl) zonesEl.querySelectorAll(".m3z").forEach(function (b) { b.title = wname(+b.dataset.w); b.setAttribute("aria-label", wname(+b.dataset.w)); b.classList.toggle("on", +b.dataset.w === w); });
    locB.setAttribute("aria-label", tx("here"));
    playB.hidden = st.cur < 0; if (st.cur >= 0) playB.innerHTML = "▶ " + tx("play") + " <b>" + (st.cur + 1) + "</b>";
  }
  function toggleSheet(force) {
    var open = force !== undefined ? force : sheet.classList.contains("hidden");
    sheet.classList.toggle("hidden", !open);
    if (!open) return;
    var st = status(nodes), ds = doneSet(), html = '<div class="mp-sh-head"><strong>' + tx("lands") + ' · ' + (st.cur < 0 ? TOTAL : st.cur) + "/" + TOTAL + ' ' + tx("levels") + '</strong><button type="button" class="mp-x" aria-label="' + tx("close") + '">✕</button></div>';
    for (var w = 0; w < NW; w++) {
      var a = w * zone(), z = Math.min(TOTAL, (w + 1) * zone()); if (a >= TOTAL) break;
      var d = 0; for (var i = a; i < z; i++) if (ds[nodes[i].id]) d++;
      var off = st.cur >= 0 && a > st.cur;
      html += '<button type="button" class="mp-zrow' + (off ? " off" : "") + '" data-i="' + a + '"><span class="mp-zn">' + (off ? "🔒" : w + 1) + '</span><span class="mp-zt">' + wname(w) + '</span><span class="mp-zp">' + (d === z - a ? "✓" : d + "/" + (z - a)) + '</span></button>';
    }
    html += '<button type="button" class="mp-hoprow" aria-pressed="' + hopOn() + '"><span>🎬 ' + tx("hop") + '</span><b>' + (hopOn() ? "ON" : "OFF") + '</b></button>';
    if (eng && eng.setLow) html += '<button type="button" class="mp-hoprow mp-fxrow" aria-pressed="' + eng.isLow() + '"><span>⚡ ' + tx("fx") + '</span><b>' + (eng.isLow() ? "ON" : "OFF") + '</b></button>';
    sheet.innerHTML = html;
    sheet.querySelector(".mp-hoprow").onclick = function () { try { localStorage.setItem("es_hop", hopOn() ? "0" : "1"); } catch (e) {} toggleSheet(true); };
    var fxr = sheet.querySelector(".mp-fxrow"); if (fxr) fxr.onclick = function () { eng.setLow(!eng.isLow()); toggleSheet(true); };
    sheet.querySelector(".mp-x").onclick = function () { toggleSheet(false); };
    sheet.querySelectorAll(".mp-zrow").forEach(function (b) { b.onclick = function () { toggleSheet(false); goTo(+b.dataset.i); }; });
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
    var got = [], last = null;
    for (var l = 0; l < LANDS; l++) {
      if (state.mapLands3.indexOf(l) >= 0 || landDone(l) < landSize(l)) continue;
      state.mapLands3.push(l); state.points += BONUS; state.earned = (state.earned || 0) + BONUS; state.best = Math.max(state.best, state.points); got.push(l); last = l;
    }
    if (got.length) {
      try { save(); } catch (e) {}
      var ln = landNodes(last), msg = "🎉 " + tx("cleared", { z: tx("levels") + " " + (ln[0].i + 1) + "–" + (ln[ln.length - 1].i + 1), n: BONUS * got.length });
      banner.textContent = msg;
      banner.classList.remove("hidden", "mp-fade"); void banner.offsetWidth; banner.classList.add("mp-fade");
      setTimeout(function () { banner.classList.add("hidden"); }, 4600);
    }
    setTimeout(claimPending, got.length ? 4800 : 1500);
    return got.length > 0;
  }

  /* ---------- 500 coins for every cleared block (the server decides the amount and pays each block once per account) ---------- */
  var paying = false;
  function rangeText(l) { var ln = landNodes(l); return tx("levels") + " " + (ln[0].i + 1) + "–" + (ln[ln.length - 1].i + 1); }
  function claimPending() {
    var A = window.ESAuth; if (paying || !A || !A.call || !A.isLoggedIn() || !nodes.length) return;
    if (!Array.isArray(state.mapPaid)) state.mapPaid = [];
    var l = -1; for (var x = 0; x < LANDS; x++) if (state.mapPaid.indexOf(x) < 0 && landDone(x) >= landSize(x)) { l = x; break; }
    if (l < 0) return;
    paying = true;
    A.call("claim_stage_block_reward", { p_session_token: A.getToken(), p_block: l }).then(function (r) {
      paying = false;
      if (r && (r.ok || r.error === "already_claimed")) {
        state.mapPaid.push(l); try { save(); } catch (e) {}
        if (r.ok) {
          try { if (A.refresh) A.refresh(); } catch (e) {}
          if (banner) { banner.textContent = "🪙 " + tx("coinsWon", { n: r.coins, z: rangeText(l) }); banner.classList.remove("hidden", "mp-fade"); void banner.offsetWidth; banner.classList.add("mp-fade"); setTimeout(function () { banner.classList.add("hidden"); }, 4600); }
        }
        setTimeout(claimPending, r && r.ok ? 5000 : 0);
      }
    }).catch(function () { paying = false; });
  }
  document.addEventListener("emojisecret:auth", function () { setTimeout(claimPending, 2000); });

  /* ---------- the little traveller: after a correct answer the map shows the player hopping to the next stage, then the next puzzle opens ---------- */
  var hopT = [], hopCb = null;
  function hopStop(runCb) {
    hopT.forEach(clearTimeout); hopT = [];
    if (heroEl) heroEl.classList.remove("arrived");
    var cb = hopCb; hopCb = null;
    if (eng && runCb) { var st = status(nodes); eng.heroTo(st.cur >= 0 ? st.cur : TOTAL - 1, true); }   // a skipped hop: the traveller is already at the new stage
    if (runCb && cb) cb();
  }
  function hop(prev, next, cb) {
    hopStop(false); hopCb = cb;
    if (!eng || !nodes[prev] || !nodes[next]) { hopStop(true); return; }
    eng.heroTo(prev, true);
    var skip = function () { view.removeEventListener("pointerdown", skip, true); hopStop(true); };
    view.addEventListener("pointerdown", skip, true);
    hopT.push(setTimeout(function () { eng.heroTo(next); eng.setTarget(next); }, 350));
    hopT.push(setTimeout(function () { var nn = live[next]; if (nn) { nn.classList.remove("pop"); void nn.offsetWidth; nn.classList.add("pop"); } heroEl.classList.add("arrived"); }, 1350));
    hopT.push(setTimeout(function () { view.removeEventListener("pointerdown", skip, true); hopStop(true); }, 1750));
  }

  function open(opts) {
    opts = opts || {}; nodes = buildNodes(); ensureView(); if (hopCb && !opts.from) hopStop(false);
    banner.classList.add("hidden"); sheet.classList.add("hidden");
    setView("map");                                          // hides the built-in sections; Store/Community hide themselves on their own tabs
    ["communityView", "leaderboardView", "storeView"].forEach(function (id) { var e = $(id); if (e) e.classList.add("hidden"); });
    view.classList.remove("hidden");
    var prev = opts.from;
    bonus();
    if (landDone(0) + landDone(1) + landDone(2) >= SEASON1 && window.ESSeason && !window.ESSeason.has("s1")) setTimeout(function () { window.ESSeason.celebrate("s1"); }, prev !== undefined ? 700 : 300);   // Season 1 finale reward
    var st = status(nodes), goal = st.cur < 0 ? TOTAL - 1 : st.cur;
    if (st.cur < 0) { banner.textContent = tx("all"); banner.classList.remove("hidden"); }
    paintHud(); paintBottom();
    if (eng) {
      eng.setTotal(TOTAL); stSnap = null; for (var k in live) { live[k].remove(); delete live[k]; } syncEngine();
      if (prev !== undefined && prev >= 0 && nodes[prev]) {
        eng.setTarget(prev, true); eng.heroTo(prev, true);
        setTimeout(function () { eng.setTarget(goal); }, 600);
      } else { eng.setTarget(goal, true); eng.heroTo(goal, true); }
    } else { renderGrid(); setTimeout(function () { gridScroll(goal); }, 50); }
  }

  /* ---------- hooks (wrap the game's own functions; nothing in app.js changes) ---------- */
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
      if (ni >= 0) { eb.textContent = tx("world") + " " + (worldOf(ni) + 1) + " · " + wname(worldOf(ni)); num.textContent = tx("level") + " " + (ni + 1) + "/" + ns.length; }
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
          // solving a stage unlocks the next one and moves straight to it (after the map hop); the last stage of a block of 100 returns to the map (bonus banner)
          var st = status(nodes);
          if (st.cur >= 0 && nodes[prev] && nodes[st.cur].land === nodes[prev].land) {
            var nx = st.cur;
            if (!hopOn()) { start(nodes[nx]); return; }
            var tries = 0, go = function () {                                      // wait until the "Well done" window is closed, then show the map and the hop, then open the next puzzle
              if (document.querySelector(".ok-modal") && ++tries < 400) { setTimeout(go, 120); return; }
              if ((view && !view.classList.contains("hidden")) || target !== null || ($("playView") && $("playView").classList.contains("hidden"))) return;      // the player went elsewhere meanwhile
              open({ from: prev }); hop(prev, nx, function () { start(nodes[nx]); });
            };
            go();
          }
          else { open({ from: prev }); if (st.cur >= 0) hop(prev, st.cur, null); }
        }, 1100);
      }
    } catch (e) { /* never break the game */ }
    return r;
  };

  window.ESMap = { open: open, inLevel: function () { return !!nodePuz && cur === nodePuz; }, owns: function (p) { return !!nodePuz && p === nodePuz; }, nodes: function () { return nodes.length ? nodes : (nodes = buildNodes()); }, land: function () { return eng ? eng.worldId(Math.floor(eng.view())) : 0; }, goTo: goTo, engine: function () { return eng; } };
})();
