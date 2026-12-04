/* Emoji Secret - Stage 10: Weekly Login Rewards modal (coins only).
   Server: database/stage-10-login-rewards.sql (get_login_reward / claim_login_reward). The browser never decides amounts or days.
   Shows automatically once per day when the player is online, logged in and has not claimed today. */
(function () {
  "use strict";
  var A = window.ESAuth;
  if (!A) return;

  var TX = {
    en: { title: "Login Rewards", sub: "Weekly", tag: "Log in every day and get special gifts!", day: "Day {n}", grand: "Grand Prize", claim: "Claim", keep: "Keep logging in", keep2: "to win the Grand Prize at the end of the week!", streak: "days in a row", close: "Close", got: "+{n} coins added!", err: "Could not claim right now. Try again.", already: "Already claimed today.", menu: "Daily rewards", login: "Log in to collect daily rewards." },
    ar: { title: "مكافآت تسجيل الدخول", sub: "الأسبوعية", tag: "سجل الدخول كل يوم واحصل على هدايا مميزة!", day: "اليوم {n}", grand: "الجائزة الكبرى", claim: "استلام", keep: "استمر في تسجيل الدخول", keep2: "لتحصل على الجائزة الكبرى في نهاية الأسبوع!", streak: "أيام متتالية", close: "إغلاق", got: "تمت إضافة +{n} عملة!", err: "تعذّر الاستلام الآن. حاول مرة أخرى.", already: "استلمت مكافأة اليوم بالفعل.", menu: "المكافآت اليومية", login: "سجّل الدخول لاستلام المكافآت اليومية." },
    fr: { title: "Récompenses de connexion", sub: "hebdomadaires", tag: "Connectez-vous chaque jour et gagnez des cadeaux !", day: "Jour {n}", grand: "Grand prix", claim: "Récupérer", keep: "Continuez à vous connecter", keep2: "pour gagner le grand prix en fin de semaine !", streak: "jours d'affilée", close: "Fermer", got: "+{n} pièces ajoutées !", err: "Impossible de récupérer maintenant. Réessayez.", already: "Déjà récupéré aujourd'hui.", menu: "Récompenses quotidiennes", login: "Connectez-vous pour récupérer les récompenses." }
  };
  var AR_DAYS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع"];
  var ICON = ["coins1", "gems1", "chest1", "coins1", "gems1", "chest2", "chest3"];
  var DEFAULT_REWARDS = [5, 5, 10, 15, 20, 25, 100];

  function L() { var l = (window.ESUI && ESUI.lang && ESUI.lang()) || (typeof lang === "string" ? lang : "en"); return TX[l] ? l : "en"; }
  function tr(k, v) { var s = TX[L()][k] || TX.en[k] || k; if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x])); return s; }
  function dayName(n) { return L() === "ar" ? "اليوم " + AR_DAYS[n - 1] : tr("day", { n: n }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function img(name, cls, w, h) { var i = el("img", cls); i.src = "rewards/" + name + ".webp"; i.alt = ""; i.width = w; i.height = h; i.decoding = "async"; i.draggable = false; return i; }
  function toast(m) { if (typeof window.toast === "function") { try { window.toast(m); return; } catch (e) {} } var t = document.getElementById("toast"); if (t) { t.textContent = m; t.classList.add("show"); setTimeout(function () { t.classList.remove("show"); }, 2400); } }
  function sfx(n) { try { if (window.ESAudio && ESAudio.play) ESAudio.play(n); } catch (e) {} }
  function online() { return navigator.onLine !== false; }
  function call(fn) { return fetchRpc(fn); }
  function fetchRpc(fn) {
    var tok = A.getToken();
    if (!tok) return Promise.resolve({ ok: false, error: "invalid_session" });
    var cfg = window.EMOJI_SECRET_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabasePublishableKey) return Promise.resolve({ ok: false, error: "not_configured" });
    return fetch(cfg.supabaseUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: { "apikey": cfg.supabasePublishableKey, "Content-Type": "application/json" }, body: JSON.stringify({ p_session_token: tok }) })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) { return d && typeof d === "object" ? d : { ok: false, error: "server" }; })
      .catch(function () { return { ok: false, error: "network" }; });
  }

  var modal = null, state = null, busy = false, closeTimer = 0, lastFocus = null;

  function close() {
    if (!modal) return;
    clearTimeout(closeTimer); document.removeEventListener("keydown", onKey);
    modal.remove(); modal = null; document.body.classList.remove("lr-open");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function onKey(e) { if (e.key === "Escape") close(); }

  function card(n, st) {
    var rewards = st.rewards && st.rewards.length === 7 ? st.rewards : DEFAULT_REWARDS;
    var done = n <= st.claimed_through, now = !st.claimed_today && st.claim_day === n;
    var c = el("div", "lr-card" + (n === 7 ? " lr-grand" : "") + (done ? " done" : "") + (now ? " now" : ""));
    c.append(el("span", "lr-day", dayName(n)));
    c.append(img(ICON[n - 1], "lr-ic", n === 7 ? 205 : 130, n === 7 ? 200 : 125));
    c.append(el("strong", "lr-amt", "+" + rewards[n - 1]));
    if (done) c.append(el("span", "lr-check", "✓"));
    else if (now) {
      var b = el("button", "lr-claim", tr("claim")); b.type = "button"; b.onclick = claim; c.append(b);
    } else c.append(el("span", "lr-dot"));
    if (n === 7) c.append(el("span", "lr-ribbon", tr("grand")));
    return c;
  }

  function paint() {
    if (!modal) return;
    var box = modal.querySelector(".lr-box"), st = state;
    box.replaceChildren();
    var x = el("button", "lr-x", "✕"); x.type = "button"; x.setAttribute("aria-label", tr("close")); x.onclick = close; box.append(x);
    var head = el("div", "lr-head");
    head.append(img("mascot", "lr-mascot", 364, 280));
    var tt = el("div", "lr-title");
    tt.append(img("crown", "lr-crown", 135, 87));
    var h = el("h2", "lr-h", tr("title")); h.id = "lrTitle"; tt.append(h, el("span", "lr-sub", tr("sub")));
    head.append(tt); box.append(head);
    box.append(el("p", "lr-tag", tr("tag")));
    var grid = el("div", "lr-grid");
    for (var n = 1; n <= 7; n++) grid.append(card(n, st));
    box.append(grid);
    var foot = el("div", "lr-foot");
    foot.append(img("trophy", "lr-trophy", 208, 192));
    var tx = el("div", "lr-ft"); tx.append(el("strong", null, tr("keep")), el("span", null, tr("keep2"))); foot.append(tx);
    var cal = el("div", "lr-cal"); cal.append(img("cal", "lr-calimg", 140, 120), el("b", null, "7"), el("small", null, tr("streak"))); foot.append(cal);
    box.append(foot);
  }

  function show(st) {
    state = st; lastFocus = document.activeElement;
    if (modal) { paint(); return; }
    modal = el("div", "lr-modal"); modal.id = "lrModal";
    modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-labelledby", "lrTitle");
    modal.setAttribute("translate", "no"); modal.classList.add("notranslate");
    modal.dir = L() === "ar" ? "rtl" : "ltr";
    modal.append(el("div", "lr-box"));
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.body.append(modal); document.body.classList.add("lr-open");
    document.addEventListener("keydown", onKey);
    paint(); sfx("jingle");
    var f = modal.querySelector(".lr-claim") || modal.querySelector(".lr-x"); if (f) f.focus();
  }

  function claim() {
    if (busy || !state || state.claimed_today) return;
    if (!online()) { toast(tr("err")); return; }
    busy = true;
    var btn = modal && modal.querySelector(".lr-claim"); if (btn) btn.disabled = true;
    call("claim_login_reward").then(function (r) {
      busy = false;
      if (r && r.ok) {
        state = r; if (r.profile) A.setProfile(r.profile);
        paint(); sfx("fanfare"); toast(tr("got", { n: r.amount }));
        closeTimer = setTimeout(close, 2600);
      } else if (r && r.error === "already_claimed") {
        state = { claimed_today: true, claimed_through: r.claimed_through, claim_day: null, rewards: r.rewards }; paint(); toast(tr("already"));
      } else { if (btn) btn.disabled = false; toast(tr("err")); }
    });
  }

  /* ---- automatic prompt: once per day, only online + logged in + not yet claimed ---- */
  var promptedFor = "", checking = false, lastId = null;
  function maybeShow() {
    if (checking || modal || !online() || !A.isLoggedIn()) return;
    if (window.ESSplash && ESSplash.active()) return;                  // wait for the title screen to leave
    checking = true;
    call("get_login_reward").then(function (r) {
      checking = false;
      if (!r || !r.ok || r.claimed_today !== false || typeof r.claim_day !== "number") return;   // also ignores answers from a database without Stage 10
      if (promptedFor === r.today) return;               // closed without claiming: do not nag again this session/day
      promptedFor = r.today; show(r);
    });
  }
  // manual open (drawer): always shows the current week, even when today is already claimed
  function open() {
    if (!A.isLoggedIn()) { toast(tr("login")); try { A.open && A.open("login"); } catch (e) {} return; }
    if (!online()) { toast(tr("err")); return; }
    call("get_login_reward").then(function (r) { if (r && r.ok && typeof r.claim_day !== "undefined") show(r); else toast(tr("err")); });
  }

  var p0 = A.getProfile && A.getProfile(); lastId = p0 ? p0.id : null;
  A.onChange(function (p) { var id = p ? p.id : null; if (id && id !== lastId) setTimeout(maybeShow, 700); lastId = id; });
  document.addEventListener("es-splash-done", function () { setTimeout(maybeShow, 500); });
  window.addEventListener("online", function () { setTimeout(maybeShow, 500); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) maybeShow(); });
  if (document.readyState === "complete") setTimeout(maybeShow, 600); else window.addEventListener("load", function () { setTimeout(maybeShow, 600); });

  window.ESLoginReward = { open: open, close: close, label: function () { return tr("menu"); } };
})();
