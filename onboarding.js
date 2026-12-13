/* Emoji Secret - first-time tour (6 short steps + a tiny practice puzzle). Self-contained: it never touches the player's progress or stars.
   Shown once to brand-new players (no progress, never seen). A "Show me around" button in "How to play" replays it. EN/AR/FR. */
(function () {
  "use strict";
  var KEY = "es_tour_done";
  function lang() { var l = document.documentElement.lang; return l === "ar" || l === "fr" ? l : "en"; }
  var T = {
    en: { skip: "Skip", next: "Next", start: "Let's go!", done: "Done", login: "Log in / Sign up", later: "Not now", replay: "🎓 Show me around",
      s1t: "Welcome to Emoji Secret!", s1p: "Decode emojis, solve riddles and climb the ranking. A 1-minute tour and you're ready.",
      s2t: "The map", s2p: "Your journey is a map of levels. Tap a level to play it. Solve it to unlock the next one and earn ⭐ stars.",
      s3t: "Try it now!", s3p: "What do these emojis mean? Tap the letters in the right order.", ok: "Correct! 🎉 +⭐ every time you solve one.", no: "Not quite, try again!",
      s4t: "Stars & help", s4p: "Every solved puzzle gives you ⭐ stars. Stuck? A 💡 Hint costs 5 ⭐, and you can 👀 Reveal the answer up to 3 times a day. Stars also decide your rank!",
      s5t: "There is more", s5p: "🏆 Ranking: compete every month for prizes. 🛒 Store: frames, avatars and more. 👥 Community: play puzzles made by others, or make your own.",
      s6t: "Save your progress", s6p: "Create a free account so your progress and prizes follow you on every phone." },
    ar: { skip: "تخطّي", next: "التالي", start: "هيا نبدأ!", done: "تم", login: "تسجيل الدخول / إنشاء حساب", later: "ليس الآن", replay: "🎓 أرني كيف ألعب",
      s1t: "مرحباً بك في Emoji Secret!", s1p: "فكّ الإيموجي، حلّ الألغاز وتسلّق الترتيب. جولة من دقيقة وتصبح جاهزاً.",
      s2t: "الخريطة", s2p: "رحلتك خريطة من المراحل. اضغط على مرحلة لتلعبها. حلّها لتفتح التالية وتربح نجوماً ⭐.",
      s3t: "جرّب الآن!", s3p: "ماذا تعني هذه الإيموجيات؟ اضغط على الحروف بالترتيب الصحيح.", ok: "صحيح! 🎉 تربح ⭐ مع كل لغز تحلّه.", no: "ليس تماماً، حاول مجدداً!",
      s4t: "النجوم والمساعدة", s4p: "كل لغز تحلّه يمنحك نجوماً ⭐. عالق؟ التلميح 💡 بـ 5 ⭐، ويمكنك 👀 كشف الحل حتى 3 مرات يومياً. والنجوم تحدد ترتيبك!",
      s5t: "وهناك المزيد", s5p: "🏆 الترتيب: تنافس كل شهر على الجوائز. 🛒 المتجر: إطارات وصور وغيرها. 👥 المجتمع: العب ألغازاً صنعها غيرك أو اصنع لغزك.",
      s6t: "احفظ تقدمك", s6p: "أنشئ حساباً مجانياً ليرافقك تقدمك وجوائزك على كل هاتف." },
    fr: { skip: "Passer", next: "Suivant", start: "C'est parti !", done: "Terminé", login: "Se connecter / S'inscrire", later: "Pas maintenant", replay: "🎓 Me montrer comment jouer",
      s1t: "Bienvenue dans Emoji Secret !", s1p: "Décodez des emojis, résolvez des énigmes et grimpez au classement. Une minute et vous êtes prêt.",
      s2t: "La carte", s2p: "Votre aventure est une carte de niveaux. Touchez un niveau pour jouer. Résolvez-le pour débloquer le suivant et gagner des ⭐.",
      s3t: "Essayez !", s3p: "Que signifient ces emojis ? Touchez les lettres dans le bon ordre.", ok: "Bravo ! 🎉 Vous gagnez des ⭐ à chaque énigme.", no: "Pas tout à fait, réessayez !",
      s4t: "Étoiles et aide", s4p: "Chaque énigme résolue vous donne des ⭐. Bloqué ? Un 💡 Indice coûte 5 ⭐ et vous pouvez 👀 Révéler la réponse jusqu'à 3 fois par jour. Les étoiles décident de votre rang !",
      s5t: "Et ce n'est pas tout", s5p: "🏆 Classement : des prix chaque mois. 🛒 Boutique : cadres, avatars et plus. 👥 Communauté : jouez les énigmes des autres ou créez les vôtres.",
      s6t: "Gardez votre progression", s6p: "Créez un compte gratuit pour retrouver progression et prix sur tous vos téléphones." }
  };
  var PRACTICE = { en: { e: "🐱", w: "cat", d: "xo" }, ar: { e: "🐱", w: "قطة", d: "مر" }, fr: { e: "🐱", w: "chat", d: "ul" } };
  function t(k) { return T[lang()][k] || T.en[k]; }
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

  var ov = null, step = 0, solved = false;
  var ICON = ["🎉", "🗺️", "🧩", "⭐", "🏆", "🔐"];
  function close() { if (ov) { ov.remove(); ov = null; } document.removeEventListener("keydown", onKey); if (!document.querySelector(".acct-overlay")) document.body.style.overflow = ""; set(); }
  function onKey(e) { if (e.key === "Escape") close(); }

  function practice() {
    var P = PRACTICE[lang()], letters = (P.w + P.d).split(""), n = P.w.length, filled = [];
    letters = letters.map(function (c, i) { return [c, (i * 7 + 3) % 11]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[0]; });
    var wrap = h("div", "ob-prac"), msg = h("div", "ob-msg"), slots = h("div", "ob-slots"), tiles = h("div", "ob-tiles");
    slots.dir = lang() === "ar" ? "rtl" : "ltr"; tiles.dir = slots.dir;
    wrap.appendChild(h("div", "ob-emoji", P.e));
    var sl = [], tl = [];
    for (var i = 0; i < n; i++) { var s = h("button", "ob-slot"); s.type = "button"; s.setAttribute("aria-label", "slot"); sl.push(s); slots.appendChild(s); }
    function paint() {
      sl.forEach(function (s, i) { s.textContent = filled[i] ? filled[i].c : ""; s.classList.toggle("on", !!filled[i]); });
      tl.forEach(function (b, i) { b.disabled = filled.some(function (f) { return f.i === i; }) || solved; });
      if (filled.length === n && !solved) {
        var ans = filled.map(function (f) { return f.c; }).join("");
        if (ans === P.w) { solved = true; msg.className = "ob-msg good"; msg.textContent = t("ok"); nextBtn && (nextBtn.disabled = false); tl.forEach(function (b) { b.disabled = true; }); }
        else { msg.className = "ob-msg bad"; msg.textContent = t("no"); slots.classList.add("shake"); setTimeout(function () { slots.classList.remove("shake"); filled = []; paint(); }, 600); }
      }
    }
    sl.forEach(function (s, i) { s.addEventListener("click", function () { if (solved || i >= filled.length) return; filled.splice(i, 1); msg.textContent = ""; paint(); }); });
    letters.forEach(function (c, i) {
      var b = h("button", "ob-tile", c); b.type = "button";
      b.addEventListener("click", function () { if (solved || filled.length >= n) return; filled.push({ c: c, i: i }); msg.textContent = ""; paint(); });
      tl.push(b); tiles.appendChild(b);
    });
    wrap.append(slots, tiles, msg); paint(); return wrap;
  }

  var nextBtn = null;
  function render() {
    ov.replaceChildren();
    var card = h("div", "game-card acct-card ob-card");
    card.append(h("div", "ob-icon", ICON[step]), h("h2", "acct-title", t("s" + (step + 1) + "t")), h("p", "acct-sub", t("s" + (step + 1) + "p")));
    if (step === 2) card.appendChild(practice());
    var dots = h("div", "ob-dots"); for (var i = 0; i < 6; i++) dots.appendChild(h("i", i === step ? "on" : ""));
    card.appendChild(dots);
    var row = h("div", "ob-row");
    nextBtn = null;
    if (step < 5) {
      var skip = h("button", "soft-btn", t("skip")); skip.type = "button"; skip.onclick = close;
      nextBtn = h("button", "primary-btn", step === 0 ? t("start") : t("next")); nextBtn.type = "button";
      if (step === 2 && !solved) nextBtn.disabled = true;
      nextBtn.onclick = function () { step++; render(); };
      row.append(skip, nextBtn);
    } else {
      var A = window.ESAuth, logged = A && A.isLoggedIn && A.isLoggedIn();
      var later = h("button", "soft-btn", logged ? t("done") : t("later")); later.type = "button"; later.onclick = close;
      if (!logged && A && A.open) { var lg = h("button", "primary-btn", t("login")); lg.type = "button"; lg.onclick = function () { close(); A.open("login"); }; row.append(later, lg); }
      else row.append(later);
    }
    card.appendChild(row); ov.appendChild(card);
    (nextBtn && !nextBtn.disabled ? nextBtn : row.lastChild).focus();
  }
  function open() {
    if (ov) return; step = 0; solved = false;
    ov = h("div", "acct-overlay ob-ov"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    document.body.appendChild(ov); document.body.style.overflow = "hidden"; document.addEventListener("keydown", onKey); render();
  }
  function isNew() {
    if (get()) return false;
    try {
      if (/[?&#](p|c|play|puzzle)=/.test(location.search + location.hash)) return false;          // opened from a shared challenge link
      var s = JSON.parse(localStorage.getItem("es_state") || "{}");
      if ((s.done && s.done.length) || (s.earned | 0) > 0 || (s.solved | 0) > 0) { set(); return false; }   // an existing player never gets forced into it
    } catch (e) {}
    return !(window.ESAuth && window.ESAuth.isLoggedIn && window.ESAuth.isLoggedIn());
  }
  function addReplay() {
    var how = document.getElementById("howView"), list = how && how.querySelector(".guide-list");
    if (!how || !list || document.getElementById("tourBtn")) return;
    var b = h("button", "soft-btn full-btn", t("replay")); b.id = "tourBtn"; b.type = "button"; b.onclick = open;
    list.parentNode.insertBefore(b, list);
    document.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("select#language")) return; }, true);
    var sel = document.getElementById("language"); if (sel) sel.addEventListener("change", function () { setTimeout(function () { b.textContent = t("replay"); }, 50); });
  }
  addReplay();
  window.ESTour = { open: open };
  setTimeout(function () { if (isNew() && !document.querySelector(".acct-overlay")) open(); }, 2200);
})();
