/* Emoji Secret - "Words" mode: complete the word that starts with the letter you are given.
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
  var order = ["daily", "word", "riddle", "emoji", "quiz", "logic", "picture"], old = Object.assign({}, CATS);
  Object.keys(CATS).forEach(function (k) { delete CATS[k]; });
  order.forEach(function (k) { if (k === "word") CATS.word = "🔤"; else if (old[k] !== undefined) CATS[k] = old[k]; });
  Object.keys(old).forEach(function (k) { if (CATS[k] === undefined) CATS[k] = old[k]; });

  var Q = "Complete the word~أكمل الكلمة~Complétez le mot";
  W.forEach(function (w) {
    puzzles.push({ c: "word", l: w[0], e: w[1], q: Q, a: w[3] + "~" + w[2] + "~" + w[4], h: w[6] + "~" + w[5] + "~" + w[7] });
  });

  var X = {
    en: { cat_word: "Words", lead: "Complete the word that starts with “{l}”", tip: "Tap letters or type them. The first letter is given." },
    ar: { cat_word: "كلمات", lead: "أكمل الكلمة التي تبدأ بحرف «{l}»", tip: "اضغط على الحروف أو اكتبها. الحرف الأول معطى." },
    fr: { cat_word: "Mots", lead: "Complétez le mot qui commence par « {l} »", tip: "Touchez les lettres ou tapez-les. La première lettre est donnée." }
  };
  ["en", "ar", "fr"].forEach(function (l) { Object.assign(translations[l], { cat_word: X[l].cat_word }); });
  function tx(k, v) { var s = X[lang][k]; if (v) for (var x in v) s = s.split("{" + x + "}").join(v[x]); return s; }

  /* ---------- letter picker ---------- */
  var KEYS = {
    ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهويةىئؤء".split(""),
    en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
    fr: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
  };
  var box = null, word = [], typed = [];

  function first() { return word[0]; }
  function isWordPuzzle() { return cur && cur.c === "word" && !$("answerForm").classList.contains("hidden"); }
  function norm(s) { return typeof normalize === "function" ? normalize(s) : s.toLowerCase(); }
  function value() { return [first()].concat(typed).join(""); }

  function paint() {
    if (!box) return;
    var slots = box.querySelectorAll(".wc-slot");
    slots.forEach(function (el, i) {
      el.textContent = i === 0 ? first() : (typed[i - 1] || "");
      el.classList.toggle("next", i === typed.length + 1);
    });
    $("answerInput").value = value();
  }
  function press(ch) { if (typed.length < word.length - 1 && !$("answerInput").disabled) { typed.push(ch); paint(); } }
  function back() { if (typed.length && !$("answerInput").disabled) { typed.pop(); paint(); } }

  function remove() { if (box) { box.remove(); box = null; } }

  function build() {
    remove();
    if (!isWordPuzzle()) return;
    word = Array.from(shown(cur).replace(/\s+/g, "")); typed = [];
    var slots = word.map(function (_, i) { var d = document.createElement("div"); d.className = "wc-slot" + (i === 0 ? " first" : ""); return d; });
    var row = document.createElement("div"); row.className = "wc-slots"; slots.forEach(function (s) { row.appendChild(s); });
    var keys = document.createElement("div"); keys.className = "wc-keys" + (lang === "ar" ? " ar" : "");
    KEYS[lang].forEach(function (ch) {
      var b = document.createElement("button"); b.type = "button"; b.className = "wc-key"; b.textContent = ch;
      b.setAttribute("aria-label", ch); b.addEventListener("click", function () { press(ch); }); keys.appendChild(b);
    });
    var bk = document.createElement("button"); bk.type = "button"; bk.className = "wc-key wc-back"; bk.textContent = "⌫"; bk.setAttribute("aria-label", "Backspace");
    bk.addEventListener("click", back); keys.appendChild(bk);
    var tip = document.createElement("p"); tip.className = "wc-tip"; tip.textContent = tx("tip");
    box = document.createElement("div"); box.className = "wc"; box.id = "wcBox"; box.append(row, keys, tip);
    $("answerForm").parentNode.insertBefore(box, $("answerForm"));
    $("qText").textContent = tx("lead", { l: first() });
    paint();
  }

  // typing straight into the answer box keeps the slots in sync (the first letter is always kept)
  $("answerInput").addEventListener("input", function () {
    if (!box) return;
    var v = Array.from($("answerInput").value.replace(/\s+/g, ""));
    if (lang !== "ar") v = v.map(function (c) { return c.toUpperCase(); });
    if (!v.length || norm(v[0]) !== norm(first())) v.unshift(first());
    typed = v.slice(1, word.length);
    paint();
  });

  // keep the Daily Challenge exactly as it was: same seed, same order, built from the original puzzles only
  window.dailyList = function () {
    var seed = +todayKey.replace(/-/g, "");
    var rnd = function () { return (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; };
    return puzzles.filter(function (p) { return p.c !== "word"; }).map(function (p) { return [rnd(), p]; })
      .sort(function (a, b) { return a[0] - b[0]; }).slice(0, 5).map(function (x) { return x[1]; });
  };

  /* ---------- hook into the game (outermost wrappers; the original functions still run first) ---------- */
  var _show = window.showPuzzle;
  window.showPuzzle = function () { _show.apply(this, arguments); try { build(); } catch (e) { remove(); } };

  var _check = window.checkAnswer;
  window.checkAnswer = function () {
    var r = _check.apply(this, arguments);
    if (box) {
      var fb = $("feedback").className, locked = $("answerInput").disabled;
      box.classList.toggle("done", locked);
      box.querySelectorAll(".wc-key").forEach(function (k) { k.disabled = locked; });
      if (/good/.test(fb)) box.classList.add("good");
      if (/bad/.test(fb)) { box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
    }
    return r;
  };

  // the chips were drawn once before this file loaded: redraw them (and the current puzzle's extras)
  if (typeof renderFilters === "function") renderFilters();
  build();
})();
