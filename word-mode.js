/* Emoji Secret - "Words" mode: crossword-style word clues (no emojis/images); first and last letters are given, you fill the middle.
   Loaded after app.js. It adds a category ("word") to the existing game, so scoring, levels, hints, progress (state.done),
   streaks and the 3 languages all use the normal game code. The answer of each puzzle is stored as "EN~AR~FR". */
(function () {
  "use strict";
  if (typeof puzzles === "undefined" || typeof CATS === "undefined" || typeof showPuzzle !== "function" || typeof $ !== "function") return;

  /* ---------- puzzles: [level, emoji, Arabic, English, French, hint AR, hint EN, hint FR] ---------- */
  var W = [
    // level 1 - 3 Arabic letters
    [1, "🌙", "قمر", "MOON", "LUNE", "يظهر في الليل", "It shines at night.", "Il brille la nuit."],
    [1, "🏠", "بيت", "HOUSE", "MAISON", "نسكن فيه", "You live in it.", "On y habite."],
    [1, "🐘", "فيل", "ELEPHANT", "ÉLÉPHANT", "أكبر حيوان بري", "The biggest land animal.", "Le plus grand animal terrestre."],
    [1, "🦁", "أسد", "LION", "LION", "ملك الغابة", "King of the jungle.", "Le roi de la jungle."],
    [1, "🐱", "قطة", "CAT", "CHAT", "تموء", "It purrs.", "Il ronronne."],
    [1, "🐶", "كلب", "DOG", "CHIEN", "صديق الإنسان ينبح", "It barks.", "Il aboie."],
    [1, "🍞", "خبز", "BREAD", "PAIN", "يُخبز في الفرن", "Baked in an oven.", "Cuit au four."],
    [1, "🐪", "جمل", "CAMEL", "CHAMEAU", "سفينة الصحراء", "Ship of the desert.", "Le vaisseau du désert."],
    [1, "🌊", "بحر", "SEA", "MER", "ماؤه مالح", "Its water is salty.", "Son eau est salée."],
    [1, "🔥", "نار", "FIRE", "FEU", "حارّة ومضيئة", "Hot and bright.", "Chaud et lumineux."],
    [1, "⭐", "نجم", "STAR", "ÉTOILE", "يلمع في السماء", "It twinkles in the sky.", "Il scintille dans le ciel."],
    [1, "🐭", "فأر", "MOUSE", "SOURIS", "يحب الجبن", "It loves cheese.", "Elle aime le fromage."],
    // level 2 - 4 Arabic letters
    [2, "📖", "كتاب", "BOOK", "LIVRE", "نقرأ فيه", "You read it.", "On le lit."],
    [2, "🌹", "وردة", "ROSE", "ROSE", "زهرة جميلة بأشواك", "A flower with thorns.", "Une fleur avec des épines."],
    [2, "🐟", "سمكة", "FISH", "POISSON", "تسبح في الماء", "It swims.", "Il nage."],
    [2, "🏰", "قلعة", "CASTLE", "CHÂTEAU", "يسكنها الملوك", "Kings lived in it.", "Les rois y vivaient."],
    [2, "⌚", "ساعة", "WATCH", "MONTRE", "تعرّفنا بالوقت", "It tells the time.", "Elle donne l'heure."],
    [2, "🐦", "طائر", "BIRD", "OISEAU", "يطير ويغرّد", "It flies and sings.", "Il vole et chante."],
    [2, "🥕", "جزرة", "CARROT", "CAROTTE", "خضار برتقالية", "An orange vegetable.", "Un légume orange."],
    [2, "🥛", "حليب", "MILK", "LAIT", "نشربه أبيض", "A white drink.", "Une boisson blanche."],
    [2, "☕", "قهوة", "COFFEE", "CAFÉ", "مشروب ساخن منبّه", "A hot, energising drink.", "Une boisson chaude et tonique."],
    [2, "🐝", "نحلة", "BEE", "ABEILLE", "تصنع العسل", "It makes honey.", "Elle fait du miel."],
    // level 3 - 5-6 Arabic letters
    [3, "🍎", "تفاحة", "APPLE", "POMME", "فاكهة حمراء", "A red fruit.", "Un fruit rouge."],
    [3, "🚗", "سيارة", "CAR", "VOITURE", "لها أربع عجلات", "It has four wheels.", "Elle a quatre roues."],
    [3, "🍊", "برتقال", "ORANGE", "ORANGE", "فاكهة وعصير", "A fruit and a juice.", "Un fruit et un jus."],
    [3, "✈️", "طائرة", "PLANE", "AVION", "تطير بالمسافرين", "It flies passengers.", "Il transporte des voyageurs."],
    [3, "🦋", "فراشة", "BUTTERFLY", "PAPILLON", "جناحاها ملوّنان", "Colourful wings.", "Des ailes colorées."],
    [3, "🏫", "مدرسة", "SCHOOL", "ÉCOLE", "نتعلم فيها", "You learn there.", "On y apprend."],
    [3, "🚀", "صاروخ", "ROCKET", "FUSÉE", "يصل إلى الفضاء", "It reaches space.", "Elle atteint l'espace."],
    [3, "🐬", "دلفين", "DOLPHIN", "DAUPHIN", "ذكي ويعيش في البحر", "A clever sea animal.", "Un animal marin malin."],
    [3, "🍓", "فراولة", "STRAWBERRY", "FRAISE", "فاكهة حمراء صغيرة", "A small red fruit.", "Un petit fruit rouge."],
    [3, "🐢", "سلحفاة", "TURTLE", "TORTUE", "بطيئة وفي ظهرها درع", "Slow, with a shell.", "Lente, avec une carapace."]
  ];

  /* ---------- register the category + puzzles (appended at the END, so saved progress indexes never move) ---------- */
  var order = ["daily", "word", "riddle", "emoji", "quiz", "math"], old = Object.assign({}, CATS);
  Object.keys(CATS).forEach(function (k) { delete CATS[k]; });
  order.forEach(function (k) { if (k === "word") CATS.word = "🔤"; else if (old[k] !== undefined) CATS[k] = old[k]; });
  Object.keys(old).forEach(function (k) { if (CATS[k] === undefined) CATS[k] = old[k]; });

  // no emoji / image clue: the clue is the sentence (hint text of the table above); the Hint button gives the 2nd letter
  function letters(x) { return Array.from(x.replace(/\s+/g, "")); }
  function hint2(en, ar, fr) {
    return "Letter 2 is “" + letters(en)[1] + "”.~الحرف الثاني «" + letters(ar)[1] + "»~La 2e lettre est « " + letters(fr)[1] + " »";
  }
  var MORE = window.ES_MORE || {};
  (MORE.word || []).forEach(function (w) { W.push(w); });          // Step 2: extra words use the same builder below
  W.forEach(function (w) {
    puzzles.push({ c: "word", l: w[0], e: "", q: w[6] + "~" + w[5] + "~" + w[7], a: w[3] + "~" + w[2] + "~" + w[4], h: hint2(w[3], w[2], w[4]) });
  });

  var X = {
    en: { cat_word: "Words", tipE: "Tap the letters to fill the answer (checked automatically).", tip: "The first and last letters are given. Tap the letters to fill the empty slots (checked automatically)." },
    ar: { cat_word: "كلمات", tipE: "املأ الإجابة بالضغط على الحروف (يتم التحقق تلقائيًا).", tip: "الحرف الأول والأخير معطيان. املأ الخانات الفارغة بالحروف (يتم التحقق تلقائيًا)." },
    fr: { cat_word: "Mots", tipE: "Touchez les lettres pour remplir la réponse (vérification automatique).", tip: "La première et la dernière lettre sont données. Remplissez les cases vides (vérification automatique)." }
  };
  ["en", "ar", "fr"].forEach(function (l) { Object.assign(translations[l], { cat_word: X[l].cat_word }); });
  function tx(k, v) { var s = X[lang][k]; if (v) for (var x in v) s = s.split("{" + x + "}").join(v[x]); return s; }

  /* ---------- letter tiles: the word's own letters (shuffled) + a few decoys ---------- */
  var KEYS = {
    ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهويةى".split(""),
    en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
    fr: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
  };
  var DECOYS = 2;
  var box = null, word = [], pattern = [], pos2 = [], locks = [], free = [], tiles = [], typed = [], busy = false;
  var LETTER = /[\p{L}\p{N}]/u;

  function norm(s) { return typeof normalize === "function" ? normalize(s) : String(s).toLowerCase(); }
  function up(c) { return lang === "ar" ? c : c.toUpperCase(); }
  // tiles are used by Words (always) and by Emoji puzzles (not for shared/community ones)
  function tileKind() { return cur && !cur.shared && (cur.c === "word" || cur.c === "emoji") && !$("answerForm").classList.contains("hidden"); }
  // difficulty: easy = first+last letter given, medium = first letter given, hard = nothing given
  function lockPlan(n) {
    var l = cur.c === "word" ? 1 : (cur.l || 1);
    var a = l <= 1 ? [true, true] : l === 2 ? [true, false] : [false, false];
    if (n - a.filter(Boolean).length < 1) a = [false, false];          // very short answer: nothing given
    return a;
  }
  function decoyCount() { var l = cur.c === "word" ? 1 : (cur.l || 1); return l <= 1 ? 2 : l === 2 ? 3 : 4; }
  // the text typed into the answer box = the shown answer with every letter slot replaced (spaces / hyphens / apostrophes kept)
  function value() {
    var out = pattern.slice();
    word.forEach(function (_, i) {
      var ch = locks[i] ? word[i] : (function () { var k = free.indexOf(i); return typed[k] !== undefined ? tiles[typed[k]].ch : ""; })();
      out[pos2[i]] = ch;
    });
    return out.join("");
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function paint() {
    if (!box) return;
    var slots = box.querySelectorAll(".wc-slot");
    slots.forEach(function (el, i) {
      if (locks[i]) el.textContent = word[i];
      else { var k = free.indexOf(i); el.textContent = typed[k] !== undefined ? tiles[typed[k]].ch : ""; el.classList.toggle("next", k === typed.length); }
    });
    var locked = $("answerInput").disabled;
    tiles.forEach(function (t, i) { t.btn.disabled = locked || typed.indexOf(i) >= 0; t.btn.classList.toggle("used", typed.indexOf(i) >= 0); });
    $("answerInput").value = value();
  }
  function press(i) {
    if ($("answerInput").disabled || busy || typed.indexOf(i) >= 0 || typed.length >= free.length) return;
    typed.push(i); paint(); autoCheck();
  }
  function autoCheck() {                           // all slots filled: check it automatically
    if (typed.length !== free.length || busy) return;
    var b = box; busy = true;
    setTimeout(function () { busy = false; if (box === b && !$("answerInput").disabled) window.checkAnswer($("answerInput").value); }, 220);
  }
  function back() { if (typed.length && !busy && !$("answerInput").disabled) { typed.pop(); paint(); } }

  function remove() { if (box) { box.remove(); box = null; } busy = false; $("answerForm").classList.remove("wc-noform"); }

  function build() {
    remove();
    if (!tileKind()) return;
    pattern = Array.from(shown(cur).trim()).map(up); pos2 = []; word = [];
    pattern.forEach(function (c, i) { if (LETTER.test(c)) { pos2.push(i); word.push(c); } });
    if (word.length < 2) return;
    var plan = lockPlan(word.length);
    locks = word.map(function (_, i) { return (i === 0 && plan[0]) || (i === word.length - 1 && plan[1]); });
    if (cur.c === "emoji") {                       // Emoji: the given letters sit at random places (start, middle or end), like a crossword
      var n = word.length, lv = cur.l || 1, cnt = lv <= 1 ? (n >= 4 ? 2 : n === 3 ? 1 : 0) : lv === 2 ? (n >= 3 ? 1 : 0) : 0;
      var idx = shuffle(word.map(function (_, i) { return i; }));
      locks = word.map(function () { return false; });
      idx.slice(0, cnt).forEach(function (i) { locks[i] = true; });
    }
    free = []; locks.forEach(function (x, i) { if (!x) free.push(i); });
    typed = [];
    var need = free.map(function (i) { return word[i]; }), used = word.map(norm);
    var pool = KEYS[lang].filter(function (k) { return used.indexOf(norm(k)) < 0; });
    var order = shuffle(need.concat(shuffle(pool).slice(0, decoyCount())));
    tiles = order.map(function (ch) { return { ch: ch, btn: null }; });
    var row = document.createElement("div"); row.className = "wc-slots";
    var nn = word.length; row.style.setProperty("--sw", (nn <= 7 ? 42 : nn <= 10 ? 34 : nn <= 14 ? 28 : 24) + "px");
    var slotIdx = 0;
    pattern.forEach(function (c, i) {
      var d = document.createElement("div");
      if (LETTER.test(c)) { d.className = "wc-slot" + (locks[slotIdx] ? " first" : ""); slotIdx++; }
      else { d.className = "wc-gap"; d.textContent = /\s/.test(c) ? "" : c; }
      row.appendChild(d);
    });
    var keys = document.createElement("div"); keys.className = "wc-keys" + (lang === "ar" ? " ar" : "");
    tiles.forEach(function (t, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "wc-key"; b.textContent = t.ch;
      b.setAttribute("aria-label", t.ch); b.addEventListener("click", function () { press(i); }); keys.appendChild(b); t.btn = b;
    });
    var bk = document.createElement("button"); bk.type = "button"; bk.className = "wc-key wc-back"; bk.textContent = "⌫"; bk.setAttribute("aria-label", "Backspace");
    bk.addEventListener("click", back); keys.appendChild(bk);
    var tip = document.createElement("p"); tip.className = "wc-tip"; tip.textContent = tx(cur.c === "word" ? "tip" : "tipE");
    box = document.createElement("div"); box.className = "wc"; box.id = "wcBox"; box.append(row, keys, tip);
    $("answerForm").parentNode.insertBefore(box, $("answerForm"));
    $("answerForm").classList.add("wc-noform");   // letter tiles replace the text box (the hidden input still holds the value)
    if (cur.c === "word") { $("emojiLine").classList.add("hidden"); $("pic").classList.add("hidden"); }
    paint();
  }

  // typing straight into the answer box uses the same tiles (letters not in the bank are ignored; given letters are always kept)
  $("answerInput").addEventListener("input", function () {
    if (!box) return;
    var v = Array.from($("answerInput").value).filter(function (c) { return LETTER.test(c); }).map(up);
    if (v.length === word.length) v = free.map(function (i) { return v[i]; });                 // whole answer typed
    else if (v.length > free.length && locks[0] && norm(v[0]) === norm(word[0])) v.shift();   // typed with the given first letter
    typed = [];
    v.forEach(function (c) {
      if (typed.length >= free.length) return;
      for (var i = 0; i < tiles.length; i++) if (typed.indexOf(i) < 0 && norm(tiles[i].ch) === norm(c)) { typed.push(i); break; }
    });
    paint(); autoCheck();
  });

  // computer keyboard: typing letters fills the tiles too (the text box is hidden for tile puzzles)
  document.addEventListener("keydown", function (e) {
    if (!box || e.ctrlKey || e.metaKey || e.altKey || busy || $("answerInput").disabled) return;
    var tg = e.target, tn = tg && tg.tagName;
    if (tn === "INPUT" || tn === "TEXTAREA" || tn === "SELECT" || (tg && tg.isContentEditable)) return;
    var pv = $("playView"); if (!pv || pv.classList.contains("hidden")) return;
    if (e.key === "Backspace") { e.preventDefault(); back(); return; }
    if (!e.key || e.key.length !== 1 || !LETTER.test(e.key)) return;
    var c = up(e.key);
    for (var i = 0; i < tiles.length; i++) if (typed.indexOf(i) < 0 && norm(tiles[i].ch) === norm(c)) { e.preventDefault(); press(i); return; }
  });

  // Step 2: extra Riddles / Emoji / Quiz puzzles, appended after everything else (existing positions never move)
  ["riddle", "emoji", "quiz"].forEach(function (k) { (MORE[k] || []).forEach(function (p) { puzzles.push(p); }); });
  // Extra riddles / emoji / math (content-data2.js), appended last so no saved position moves
  var EXTRA = window.ES_EXTRA || {};
  ["riddle", "emoji", "math", "quiz"].forEach(function (k) { (EXTRA[k] || []).forEach(function (p) { puzzles.push(p); }); });

  // keep the Daily Challenge exactly as it was: same seed, same order, built from the original puzzles only
  window.dailyList = function () {
    var seed = +todayKey.replace(/-/g, "");
    var rnd = function () { return (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; };
    return puzzles.slice(0, 1644).filter(function (p) { return p.c !== "word"; }).map(function (p) { return [rnd(), p]; })
      .sort(function (a, b) { return a[0] - b[0]; }).slice(0, 5).map(function (x) { return x[1]; });
  };

  /* ---------- hook into the game (outermost wrappers; the original functions still run first) ---------- */
  var _show = window.showPuzzle;
  window.showPuzzle = function () {
    _show.apply(this, arguments);
    try { $("answerInput").setAttribute("inputmode", cur && cur.c === "math" ? "numeric" : "text"); } catch (e) {}   // Math: numeric keyboard
    try { build(); } catch (e) { remove(); }
  };

  var _check = window.checkAnswer;
  window.checkAnswer = function () {
    var wasWord = !!box && cur && cat === cur.c, puz = cur, myBox = box;   // tiles puzzles opened from their own category advance by themselves
    var r = _check.apply(this, arguments);
    if (box) {
      var fb = $("feedback").className, locked = $("answerInput").disabled;
      box.classList.toggle("done", locked);
      tiles.forEach(function (t) { t.btn.disabled = locked || t.btn.classList.contains("used"); });
      if (/good/.test(fb)) box.classList.add("good");
      if (/bad/.test(fb)) { box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
      // solved: go straight to the next puzzle (the game itself shows "level complete" when none are left)
      if (wasWord && /good/.test(fb) && locked) {
        setTimeout(function () {
          if (cur !== puz || box !== myBox) return;      // the player already moved on
          if (window.ESMap && window.ESMap.owns(puz)) return;   // opened from the level map: the map takes the player back
          pos++; sharedMode = false; showPuzzle();
        }, 1100);
      }
    }
    // Riddles / Math / Quiz (no tiles): after a correct answer go straight to the next puzzle, like Words and Emoji
    if (!myBox && puz && !puz.shared && cat === puz.c && /^(riddle|math|quiz)$/.test(puz.c)) {
      var fb2 = $("feedback").className, locked2 = $("answerInput").disabled;
      if (/good/.test(fb2) && locked2) {
        setTimeout(function () {
          if (cur !== puz) return;                         // the player already moved on
          if (window.ESMap && window.ESMap.owns(puz)) return;   // opened from the level map: the map takes the player back
          pos++; sharedMode = false; showPuzzle();
        }, 1500);
      }
    }
    return r;
  };

  // the chips were drawn once before this file loaded: redraw them (and the current puzzle's extras)
  if (typeof renderFilters === "function") renderFilters();
  build();
})();
