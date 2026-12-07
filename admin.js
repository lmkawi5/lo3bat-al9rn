/* Emoji Secret - Stage 14: in-game admin (moderation panel). Only shows for an account flagged is_admin in the database.
   Every call is re-checked on the server (database/stage-14-admin.sql); this file is only the interface.
   All user text is inserted with textContent. Needs auth-api.js + community.js (window.ESAuth, window.ESUI). */
(function () {
  "use strict";
  var A = window.ESAuth, U = window.ESUI;
  if (!A || !A.call || !U) return;
  var h = U.h;

  var S = {
    en: { title: "Moderation", puzzles: "Puzzles", comments: "Comments", users: "People", reportsN: "{n} reports", hidden: "Hidden", by: "By", authorOpen: "{n} open reports on this author",
      onPuzzle: "On puzzle:", itemsN: "{n} reported items", dismiss: "Dismiss", hide: "Hide", del: "Delete", ban: "Ban author", dismissAll: "Dismiss all", banUser: "Delete account",
      cDel: "Delete this permanently?", cBan: "Delete @{u}'s whole account and everything they made? This cannot be undone.", empty: "No open reports 🎉", done: "Done.",
      loading: "Loading…", close: "Close", refresh: "Refresh", noAdmin: "Admin", why: "Reasons:", reporters: "Reported by:", note: "Note:", category: "Category",
      r_spam: "Spam", r_inappropriate: "Inappropriate", r_harassment: "Harassment", r_other: "Other",
      err_forbidden: "Not allowed.", err_network: "No connection. Try again.", err_not_found: "Already gone.", err_invalid_session: "Your session expired. Log in again.", err_server: "Something went wrong." },
    ar: { title: "الإدارة", puzzles: "الألغاز", comments: "التعليقات", users: "الأشخاص", reportsN: "{n} بلاغات", hidden: "مخفي", by: "بواسطة", authorOpen: "{n} بلاغات مفتوحة على هذا الشخص",
      onPuzzle: "على اللغز:", itemsN: "{n} عناصر مبلغ عنها", dismiss: "رفض البلاغ", hide: "إخفاء", del: "حذف", ban: "حظر الكاتب", dismissAll: "رفض كل البلاغات", banUser: "حذف الحساب",
      cDel: "حذف هذا نهائياً؟", cBan: "حذف حساب @{u} بالكامل وكل ما صنعه؟ لا يمكن التراجع.", empty: "لا توجد بلاغات مفتوحة 🎉", done: "تم.",
      loading: "جارٍ التحميل…", close: "إغلاق", refresh: "تحديث", noAdmin: "الإدارة", why: "الأسباب:", reporters: "بلّغ عنه:", note: "ملاحظة:", category: "الفئة",
      r_spam: "سبام", r_inappropriate: "غير لائق", r_harassment: "مضايقة", r_other: "أخرى",
      err_forbidden: "غير مسموح.", err_network: "لا يوجد اتصال. حاول مرة أخرى.", err_not_found: "لم يعد موجوداً.", err_invalid_session: "انتهت الجلسة. سجّل الدخول مرة أخرى.", err_server: "حدث خطأ." },
    fr: { title: "Modération", puzzles: "Énigmes", comments: "Commentaires", users: "Personnes", reportsN: "{n} signalements", hidden: "Masqué", by: "Par", authorOpen: "{n} signalements ouverts sur cet auteur",
      onPuzzle: "Sur l'énigme :", itemsN: "{n} contenus signalés", dismiss: "Rejeter", hide: "Masquer", del: "Supprimer", ban: "Bannir l'auteur", dismissAll: "Tout rejeter", banUser: "Supprimer le compte",
      cDel: "Supprimer définitivement ?", cBan: "Supprimer tout le compte de @{u} et tout ce qu'il a créé ? C'est irréversible.", empty: "Aucun signalement ouvert 🎉", done: "Fait.",
      loading: "Chargement…", close: "Fermer", refresh: "Actualiser", noAdmin: "Admin", why: "Motifs :", reporters: "Signalé par :", note: "Note :", category: "Catégorie",
      r_spam: "Spam", r_inappropriate: "Inapproprié", r_harassment: "Harcèlement", r_other: "Autre",
      err_forbidden: "Non autorisé.", err_network: "Pas de connexion. Réessayez.", err_not_found: "Déjà supprimé.", err_invalid_session: "Session expirée. Reconnectez-vous.", err_server: "Une erreur est survenue." }
  };
  function t(k, v) {
    var l = U.lang(), s = (S[l] && S[l][k] !== undefined) ? S[l][k] : S.en[k];
    if (s === undefined) return k;
    if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x]));
    return s;
  }
  function err(code) { var k = "err_" + code; return (S[U.lang()] && S[U.lang()][k]) || S.en[k] || t("err_server"); }

  /* ---- am I admin? asked once per login; the answer only decides whether the menu entry is shown ---- */
  var st = { pid: null, is: false, n: 0 };
  function rpc(name, args) {
    args = args || {}; args.p_session_token = A.getToken() || null;
    return A.call(name, args).then(function (r) { return (r && r.ok) ? r : { ok: false, error: (r && r.error) || "network" }; });
  }
  function refreshStatus() {
    var p = A.getProfile && A.getProfile();
    if (!p || !A.isLoggedIn()) { st = { pid: null, is: false, n: 0 }; return Promise.resolve(); }
    return rpc("admin_status").then(function (r) {
      st.pid = p.id || p.username || "x"; st.is = !!(r.ok && r.is_admin); st.n = (r.ok && r.open_count) | 0;
    });
  }
  function onAuth() { var p = A.getProfile && A.getProfile(); if (!p) { st = { pid: null, is: false, n: 0 }; close(); return; } refreshStatus(); }
  document.addEventListener("emojisecret:auth", onAuth);
  setTimeout(onAuth, 1200);

  /* ---- panel ---- */
  var overlay = null, tab = "puzzle", data = { puzzle: null, comment: null, user: null }, busy = false;
  var REASONS = ["spam", "inappropriate", "harassment", "other"];

  function chips(list) { return h("div", { class: "ad-chips" }, (list || []).map(function (r) { return h("span", { class: "ad-chip" }, t("r_" + r) === "r_" + r ? r : t("r_" + r)); })); }
  function act(kind, id, action, label, cls, ask) {
    return h("button", { class: "ad-btn " + (cls || ""), type: "button", disabled: busy ? "disabled" : null, onclick: function () {
      if (ask && !window.confirm(ask)) return; doAct(kind, id, action);
    } }, label);
  }
  function who(it) { return it.author ? h("div", { class: "ad-by" }, t("by") + " ", h("b", null, it.author_name || it.author), " @" + it.author) : null; }
  function reps(it) { return (it.reporters && it.reporters.length) ? h("div", { class: "ad-desc" }, t("reporters") + " " + it.reporters.map(function (u) { return "@" + u; }).join(", ")) : null; }
  function notes(it) { return (it.notes && it.notes.length) ? h("div", { class: "ad-notes" }, it.notes.map(function (n) { return h("p", null, "“" + n + "”"); })) : null; }

  function puzzleCard(it) {
    return h("article", { class: "ad-card" + (it.hidden ? " is-hidden" : "") },
      h("div", { class: "ad-meta" }, h("span", { class: "ad-count" }, t("reportsN", { n: it.count })), it.hidden ? h("span", { class: "ad-tag" }, t("hidden")) : null, h("span", { class: "ad-tag soft" }, it.category || "")),
      h("div", { class: "ad-emojis" }, it.emojis || ""), h("h3", null, it.title || ""),
      it.description ? h("p", { class: "ad-desc" }, it.description) : null, it.hint ? h("p", { class: "ad-desc" }, "💡 " + it.hint) : null,
      chips(it.reasons), notes(it), reps(it), who(it),
      it.author_reports > it.count ? h("div", { class: "ad-warn" }, t("authorOpen", { n: it.author_reports })) : null,
      h("div", { class: "ad-acts" }, act("puzzle", it.id, "dismiss", t("dismiss"), "soft"), act("puzzle", it.id, "hide", t("hide"), "mid"),
        act("puzzle", it.id, "delete", t("del"), "red", t("cDel")), it.author_id ? act("user", it.author_id, "ban", t("ban"), "red out", t("cBan", { u: it.author })) : null));
  }
  function commentCard(it) {
    return h("article", { class: "ad-card" + (it.hidden ? " is-hidden" : "") },
      h("div", { class: "ad-meta" }, h("span", { class: "ad-count" }, t("reportsN", { n: it.count })), it.hidden ? h("span", { class: "ad-tag" }, t("hidden")) : null),
      h("blockquote", { class: "ad-quote" }, it.body || ""), it.puzzle_title ? h("div", { class: "ad-desc" }, t("onPuzzle") + " " + it.puzzle_title) : null,
      chips(it.reasons), notes(it), reps(it), who(it),
      it.author_reports > it.count ? h("div", { class: "ad-warn" }, t("authorOpen", { n: it.author_reports })) : null,
      h("div", { class: "ad-acts" }, act("comment", it.id, "dismiss", t("dismiss"), "soft"), act("comment", it.id, "hide", t("hide"), "mid"),
        act("comment", it.id, "delete", t("del"), "red", t("cDel")), it.author_id ? act("user", it.author_id, "ban", t("ban"), "red out", t("cBan", { u: it.author })) : null));
  }
  function userCard(it) {
    return h("article", { class: "ad-card" },
      h("div", { class: "ad-meta" }, h("span", { class: "ad-count" }, t("reportsN", { n: it.count })), h("span", { class: "ad-tag soft" }, t("itemsN", { n: it.items }))),
      h("h3", null, it.author_name || it.author || "?"), h("div", { class: "ad-by" }, "@" + (it.author || "")), chips(it.reasons),
      h("div", { class: "ad-acts" }, act("user", it.id, "dismiss", t("dismissAll"), "soft"),
        it.is_admin ? null : act("user", it.id, "ban", t("banUser"), "red", t("cBan", { u: it.author }))));
  }
  var CARD = { puzzle: puzzleCard, comment: commentCard, user: userCard };
  var TABS = [["puzzle", "puzzles"], ["comment", "comments"], ["user", "users"]];

  function paint() {
    if (!overlay) return;
    var box = overlay.querySelector(".ad-wrap"), list = data[tab];
    var tabs = h("div", { class: "ad-tabs", role: "tablist" }, TABS.map(function (x) {
      var n = data[x[0]] ? data[x[0]].length : 0;
      return h("button", { class: "ad-tab" + (tab === x[0] ? " on" : ""), type: "button", role: "tab", "aria-selected": tab === x[0] ? "true" : "false", onclick: function () { tab = x[0]; paint(); } },
        t(x[1]), n ? h("b", null, String(n)) : null);
    }));
    var body = !list ? h("p", { class: "ad-note" }, t("loading")) : !list.length ? h("p", { class: "ad-empty" }, t("empty")) : h("div", { class: "ad-list" }, list.map(CARD[tab]));
    var top = h("div", { class: "ad-top" }, h("h2", null, "🛡️ " + t("title")),
      h("button", { class: "ad-ic", type: "button", "aria-label": t("refresh"), onclick: load }, "↻"),
      h("button", { class: "ad-ic", type: "button", "aria-label": t("close"), onclick: close }, "✕"));
    box.replaceChildren(top, tabs, body);
  }
  function load() {
    data = { puzzle: null, comment: null, user: null }; paint();
    Promise.all(["puzzle", "comment", "user"].map(function (k) { return rpc("admin_list", { p_kind: k }).then(function (r) { return [k, r]; }); })).then(function (rs) {
      var bad = null;
      rs.forEach(function (x) { if (x[1].ok) data[x[0]] = x[1].items || []; else { data[x[0]] = []; bad = x[1].error; } });
      if (bad) U.toast(err(bad));
      st.n = (data.puzzle.length + data.comment.length) ; paint();
    });
  }
  function doAct(kind, id, action) {
    if (busy) return; busy = true; paint();
    rpc("admin_act", { p_kind: kind, p_id: id, p_action: action }).then(function (r) {
      busy = false;
      if (!r.ok) { U.toast(err(r.error)); paint(); return; }
      st.n = r.open_count | 0; U.toast(t("done")); load();
    });
  }
  function open() {
    if (!st.is) return;
    if (overlay) return;
    overlay = h("div", { class: "ad-overlay", role: "dialog", "aria-modal": "true" }, h("div", { class: "ad-wrap" }));
    overlay.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    document.body.append(overlay); document.body.classList.add("ad-open"); tab = "puzzle"; load();
  }
  function close() { if (!overlay) return; overlay.remove(); overlay = null; document.body.classList.remove("ad-open"); refreshStatus(); }

  window.ESAdmin = {
    isAdmin: function () { return !!st.is; },
    open: open, close: close,
    label: function () { return t("noAdmin") + (st.n ? " (" + st.n + ")" : ""); }
  };
})();
