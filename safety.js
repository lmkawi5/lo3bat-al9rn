/* Emoji Secret - Stage 8: safety tools. Report content, block users, delete my account.
   Needs auth-api.js and community.js (window.ESAuth, window.ESUI). All text is set with textContent.
   The database enforces everything (see database/stage-8-safety.sql); this file is only the interface. */
(function () {
  "use strict";
  var A = window.ESAuth, U = window.ESUI;
  if (!A || !A.call || !U) return;
  var h = U.h;

  var S = {
    en: {
      reportTitle: "Report", reportWhy: "Why are you reporting this?", r_spam: "Spam or advertising", r_inappropriate: "Inappropriate or offensive",
      r_harassment: "Harassment or bullying", r_other: "Something else", note: "Add details (optional)", alsoBlock: "Also block @{u}",
      send: "Send report", cancel: "Cancel", reported: "Thanks, we received your report.", blockedUsers: "Blocked users", noBlocked: "You have not blocked anyone.",
      unblock: "Unblock", block: "Block user", blockAsk: "Block @{u}? You will no longer see each other's puzzles or comments, and any follow or friendship between you ends.",
      blockedOk: "@{u} is blocked.", unblockedOk: "@{u} is unblocked.", close: "Close", loading: "Loading…",
      delAccount: "Delete my account", delTitle: "Delete account", delWarn: "This permanently deletes your account and everything linked to it:",
      delList: ["Your profile, avatar, coins, points and Store items", "Your friends, follows, likes and notifications", "Your puzzles and comments (puzzles you created disappear for everyone)"],
      delNoUndo: "This cannot be undone.", delPassword: "Enter your password to confirm", delSure: "I understand this is permanent",
      delGo: "Delete permanently", delDone: "Your account was deleted.", delWait: "Please wait…",
      err_invalid_credentials: "Wrong password.", err_invalid_session: "Your session expired. Please log in again.", err_blocked: "This is not possible because of a block.",
      err_own_puzzle: "You cannot report your own puzzle.", err_own_comment: "You cannot report your own comment.", err_not_found: "Not found.",
      err_rate_limited: "Too many reports. Try again later.", err_network: "No connection. Please try again.", err_server: "Something went wrong. Please try again.", privacy: "Privacy policy"
    },
    ar: {
      reportTitle: "إبلاغ", reportWhy: "لماذا تبلّغ عن هذا المحتوى؟", r_spam: "سبام أو إعلانات", r_inappropriate: "محتوى غير لائق أو مسيء",
      r_harassment: "مضايقة أو تنمّر", r_other: "سبب آخر", note: "أضف تفاصيل (اختياري)", alsoBlock: "احظر @{u} أيضاً",
      send: "إرسال البلاغ", cancel: "إلغاء", reported: "شكراً، تم استلام بلاغك.", blockedUsers: "المستخدمون المحظورون", noBlocked: "لم تحظر أي مستخدم.",
      unblock: "إلغاء الحظر", block: "حظر المستخدم", blockAsk: "حظر @{u}؟ لن ترى ألغازه أو تعليقاته ولن يراها، وتنتهي أي متابعة أو صداقة بينكما.",
      blockedOk: "تم حظر @{u}.", unblockedOk: "تم إلغاء حظر @{u}.", close: "إغلاق", loading: "جارٍ التحميل…",
      delAccount: "حذف حسابي", delTitle: "حذف الحساب", delWarn: "سيتم حذف حسابك نهائياً مع كل ما يرتبط به:",
      delList: ["ملفك الشخصي وصورتك والعملات والنقاط وعناصر المتجر", "أصدقاؤك ومتابعاتك وإعجاباتك وإشعاراتك", "ألغازك وتعليقاتك (الألغاز التي أنشأتها تختفي للجميع)"],
      delNoUndo: "لا يمكن التراجع عن هذا.", delPassword: "أدخل كلمة المرور للتأكيد", delSure: "أفهم أن الحذف نهائي",
      delGo: "حذف نهائي", delDone: "تم حذف حسابك.", delWait: "يرجى الانتظار…",
      err_invalid_credentials: "كلمة المرور غير صحيحة.", err_invalid_session: "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.", err_blocked: "هذا غير ممكن بسبب الحظر.",
      err_own_puzzle: "لا يمكنك الإبلاغ عن لغزك.", err_own_comment: "لا يمكنك الإبلاغ عن تعليقك.", err_not_found: "غير موجود.",
      err_rate_limited: "بلاغات كثيرة. حاول لاحقاً.", err_network: "لا يوجد اتصال. حاول مرة أخرى.", err_server: "حدث خطأ. حاول مرة أخرى.", privacy: "سياسة الخصوصية"
    },
    fr: {
      reportTitle: "Signaler", reportWhy: "Pourquoi signalez-vous ce contenu ?", r_spam: "Spam ou publicité", r_inappropriate: "Inapproprié ou offensant",
      r_harassment: "Harcèlement ou intimidation", r_other: "Autre raison", note: "Ajoutez des détails (facultatif)", alsoBlock: "Bloquer aussi @{u}",
      send: "Envoyer le signalement", cancel: "Annuler", reported: "Merci, votre signalement a été reçu.", blockedUsers: "Utilisateurs bloqués", noBlocked: "Vous n'avez bloqué personne.",
      unblock: "Débloquer", block: "Bloquer l'utilisateur", blockAsk: "Bloquer @{u} ? Vous ne verrez plus ses énigmes ni ses commentaires (et inversement), et tout abonnement ou amitié entre vous prend fin.",
      blockedOk: "@{u} est bloqué.", unblockedOk: "@{u} est débloqué.", close: "Fermer", loading: "Chargement…",
      delAccount: "Supprimer mon compte", delTitle: "Supprimer le compte", delWarn: "Cela supprime définitivement votre compte et tout ce qui y est lié :",
      delList: ["Votre profil, avatar, pièces, points et objets de la boutique", "Vos amis, abonnements, mentions j'aime et notifications", "Vos énigmes et commentaires (les énigmes que vous avez créées disparaissent pour tous)"],
      delNoUndo: "Cette action est irréversible.", delPassword: "Saisissez votre mot de passe pour confirmer", delSure: "Je comprends que c'est définitif",
      delGo: "Supprimer définitivement", delDone: "Votre compte a été supprimé.", delWait: "Veuillez patienter…",
      err_invalid_credentials: "Mot de passe incorrect.", err_invalid_session: "Votre session a expiré. Reconnectez-vous.", err_blocked: "Impossible à cause d'un blocage.",
      err_own_puzzle: "Vous ne pouvez pas signaler votre propre énigme.", err_own_comment: "Vous ne pouvez pas signaler votre propre commentaire.", err_not_found: "Introuvable.",
      err_rate_limited: "Trop de signalements. Réessayez plus tard.", err_network: "Pas de connexion. Réessayez.", err_server: "Une erreur est survenue. Réessayez.", privacy: "Politique de confidentialité"
    }
  };
  function t(k, v) {
    var l = U.lang(), s = (S[l] && S[l][k] !== undefined) ? S[l][k] : S.en[k];
    if (s === undefined) return k;
    if (typeof s !== "string") return s;
    if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x]));
    return s;
  }
  function err(c) { var k = "err_" + c; return S.en[k] ? t(k) : t("err_server"); }

  /* ---------- server call ---------- */
  function rpc(name, args) {
    args = args || {}; args.p_session_token = A.getToken();
    return A.call(name, args).then(function (r) {
      if (!r || !r.ok) { var c = r && r.error ? r.error : "network"; if (c === "invalid_session") U.sessionLost(); return { ok: false, error: c }; }
      return r;
    });
  }

  /* ---------- block list (cached so comments can be filtered without a request each time) ---------- */
  var blocked = {}, blockedList = [], loadedFor = null;
  function me() { return A.isLoggedIn() && A.getProfile() ? A.getProfile().id : null; }
  function announce() { try { document.dispatchEvent(new CustomEvent("emojisecret:blocks")); } catch (e) {} }
  function refresh() {
    var id = me();
    if (!id) { blocked = {}; blockedList = []; loadedFor = null; return Promise.resolve(); }
    return rpc("list_blocks", {}).then(function (r) {
      if (!r.ok) return;
      blocked = {}; blockedList = r.items || [];
      blockedList.forEach(function (b) { blocked[b.id] = true; });
      loadedFor = id;
    });
  }
  document.addEventListener("emojisecret:auth", function () { if (me() !== loadedFor) { refresh().then(announce); } });
  if (me()) refresh();

  /* ---------- modal plumbing (reuses the account modal look) ---------- */
  var overlay = null;
  function close() {
    if (overlay) { overlay.remove(); overlay = null; }
    if (!document.querySelector(".acct-overlay")) document.body.style.overflow = "";
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overlay) close(); });
  function modal(title, body) {
    close();
    overlay = h("div", { class: "acct-overlay sf-overlay", role: "dialog", "aria-modal": "true", "aria-label": title,
      onclick: function (e) { if (e.target === overlay) close(); } },
      h("div", { class: "game-card acct-card sf-card" },
        h("button", { class: "acct-close", type: "button", "aria-label": t("close"), onclick: close }, "✕"),
        h("h2", { class: "acct-title" }, title), body));
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    return overlay;
  }
  function note(out, msg, good) { out.textContent = msg || ""; out.className = "feedback" + (good ? " good" : msg ? " bad" : ""); }

  /* ---------- report dialog ---------- */
  var REASONS = ["spam", "inappropriate", "harassment", "other"];
  function report(opts) {
    if (!A.isLoggedIn()) { A.open("login"); return; }
    var reason = "inappropriate", out = h("div", { class: "feedback", "aria-live": "polite" });
    var radios = REASONS.map(function (r) {
      var input = h("input", { type: "radio", name: "sf-reason", value: r, onchange: function () { reason = r; } });
      if (r === reason) input.checked = true;
      return h("label", { class: "sf-opt" }, input, h("span", null, t("r_" + r)));
    });
    var noteIn = h("textarea", { class: "creator-input", rows: 2, maxlength: 300, placeholder: t("note"), "aria-label": t("note") });
    var blockBox = h("input", { type: "checkbox" });
    var send = h("button", { class: "primary-btn full-btn", type: "button" }, "⚑ " + t("send"));
    send.addEventListener("click", function () {
      send.disabled = true; note(out, t("delWait"));
      rpc("report_content", { p_type: opts.type, p_target_id: opts.id, p_reason: reason, p_note: noteIn.value || null,
        p_also_block: !!(opts.author && blockBox.checked) }).then(function (r) {
        send.disabled = false;
        if (!r.ok) { note(out, err(r.error)); return; }
        close(); U.toast(t("reported"));
        var go = function () { if (opts.onDone) opts.onDone(!!(opts.author && blockBox.checked)); };
        if (opts.author && blockBox.checked) refresh().then(function () { announce(); go(); }); else go();
      });
    });
    modal("⚑ " + t("reportTitle"), h("div", { class: "sf-body" },
      h("p", { class: "sf-lead" }, t("reportWhy")), h("div", { class: "sf-opts" }, radios), noteIn,
      opts.author ? h("label", { class: "sf-opt" }, blockBox, h("span", null, t("alsoBlock", { u: opts.author }))) : null,
      send, out,
      h("button", { class: "acct-link", type: "button", onclick: close }, t("cancel"))));
  }

  /* ---------- block / unblock ---------- */
  function setBlocked(username, id, on) {
    return rpc(on ? "block_user" : "unblock_user", { p_username: username }).then(function (r) {
      if (!r.ok) { U.toast(err(r.error)); return false; }
      return refresh().then(function () { announce(); U.toast(t(on ? "blockedOk" : "unblockedOk", { u: username })); return true; });
    });
  }
  function profileButton(username, id, onChange) {
    if (!A.isLoggedIn()) return null;
    var isB = !!blocked[id];
    return h("button", { class: "soft-btn full-btn sf-danger", type: "button", onclick: function () {
      if (!isB && !window.confirm(t("blockAsk", { u: username }))) return;
      setBlocked(username, id, !isB).then(function (ok) { if (ok && onChange) onChange(!isB); });
    } }, (isB ? "✅ " + t("unblock") : "🚫 " + t("block")));
  }
  function openBlocked() {
    if (!A.isLoggedIn()) { A.open("login"); return; }
    var box = h("div", { class: "sf-body" }, h("p", { class: "cm-note" }, t("loading")));
    modal("🚫 " + t("blockedUsers"), box);
    function paint() {
      if (!blockedList.length) { box.replaceChildren(h("p", { class: "cm-note" }, t("noBlocked"))); return; }
      box.replaceChildren(h("div", { class: "sf-list" }, blockedList.map(function (b) {
        return h("div", { class: "sf-row" },
          h("span", { class: "sf-av" }, U.avatar(b.avatar_url, b.display_name || b.username)),
          h("span", { class: "sf-name" }, h("strong", null, b.display_name || b.username), h("small", null, "@" + b.username)),
          h("button", { class: "soft-btn", type: "button", onclick: function (e) {
            e.currentTarget.disabled = true;
            setBlocked(b.username, b.id, false).then(function () { if (overlay) paint(); });
          } }, t("unblock")));
      })));
    }
    refresh().then(function () { if (overlay) paint(); });
  }

  /* ---------- delete my account ---------- */
  function openDelete() {
    if (!A.isLoggedIn()) { A.open("login"); return; }
    var out = h("div", { class: "feedback", "aria-live": "polite" });
    var pw = h("input", { type: "password", class: "creator-input", autocomplete: "current-password", maxlength: 72, placeholder: t("delPassword"), "aria-label": t("delPassword") });
    var sure = h("input", { type: "checkbox" });
    var go = h("button", { class: "soft-btn full-btn sf-danger sf-final", type: "submit", disabled: true }, "🗑 " + t("delGo"));
    function sync() { go.disabled = !(sure.checked && pw.value.length > 0); }
    sure.addEventListener("change", sync); pw.addEventListener("input", sync);
    var form = h("form", { class: "sf-body", onsubmit: function (e) {
      e.preventDefault();
      if (go.disabled) return;
      go.disabled = true; note(out, t("delWait"));
      rpc("delete_account", { p_password: pw.value }).then(function (r) {
        if (!r.ok) { go.disabled = false; sync(); note(out, err(r.error)); return; }
        close();
        var acct = document.querySelector(".acct-overlay"); if (acct) acct.remove();
        document.body.style.overflow = "";
        A.logout().then(function () { blocked = {}; blockedList = []; loadedFor = null; announce(); U.toast(t("delDone")); });
      });
    } },
      h("p", { class: "sf-lead" }, t("delWarn")),
      h("ul", { class: "sf-list-text" }, t("delList").map(function (x) { return h("li", null, x); })),
      h("p", { class: "sf-warn" }, t("delNoUndo")),
      pw, h("label", { class: "sf-opt" }, sure, h("span", null, t("delSure"))),
      go, out,
      h("button", { class: "acct-link", type: "button", onclick: close }, t("cancel")));
    modal("🗑 " + t("delTitle"), form);
  }

  var langSel = document.getElementById("language");
  if (langSel) langSel.addEventListener("change", close);

  window.ESSafety = {
    report: report, profileButton: profileButton, openBlocked: openBlocked, openDelete: openDelete,
    isBlocked: function (id) { return !!blocked[id]; }, refresh: refresh, t: t
  };
})();
