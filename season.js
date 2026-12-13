/* Emoji Secret - season avatars. Finishing the last stage of Land 3 unlocks the "Season 1 Completed" avatar.
   Unlocked + equipped avatars are kept in localStorage (es_season). No network, no server fields. */
(function () {
  "use strict";
  var KEY = "es_season";
  var SEASONS = [{ id: "s1", src: "./season1-avatar.webp", name: { en: "Season 1 Completed", ar: "الموسم 1 مكتمل", fr: "Saison 1 terminée" } }];
  var TX = {
    en: { title: "Season 1 Completed!", sub: "You finished all 300 stages across the 3 lands. A golden Season 1 avatar is yours.", equip: "Equip on my profile", later: "Maybe later", equipped: "Season 1 avatar equipped ✓", close: "Close", pick: "Season avatars", mine: "My avatar" },
    ar: { title: "اكتمل الموسم 1!", sub: "أنهيت جميع المراحل الـ300 في المناطق الثلاث. صورة رمزية ذهبية للموسم 1 أصبحت لك.", equip: "استخدمها في ملفي الشخصي", later: "لاحقاً", equipped: "تم تفعيل صورة الموسم 1 ✓", close: "إغلاق", pick: "صور المواسم", mine: "صورتي" },
    fr: { title: "Saison 1 terminée !", sub: "Vous avez fini les 300 niveaux des 3 régions. Un avatar doré de la saison 1 est à vous.", equip: "L'équiper sur mon profil", later: "Plus tard", equipped: "Avatar saison 1 équipé ✓", close: "Fermer", pick: "Avatars de saison", mine: "Mon avatar" }
  };
  function L() { var l = typeof lang === "string" ? lang : (function () { try { return localStorage.getItem("es_lang"); } catch (e) { return "en"; } })(); return TX[l] ? l : "en"; }
  function tr(k) { return TX[L()][k] || TX.en[k]; }
  function load() { try { var d = JSON.parse(localStorage.getItem(KEY) || "{}"); return { unlocked: Array.isArray(d.unlocked) ? d.unlocked.filter(function (x) { return SEASONS.some(function (s) { return s.id === x; }); }) : [], equipped: typeof d.equipped === "string" ? d.equipped : "" }; } catch (e) { return { unlocked: [], equipped: "" }; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function find(id) { for (var i = 0; i < SEASONS.length; i++) if (SEASONS[i].id === id) return SEASONS[i]; return null; }
  function repaint() { try { if (window.ESAuth && window.ESAuth.repaint) window.ESAuth.repaint(); } catch (e) {} }

  var S = {
    list: function () { var d = load(); return SEASONS.filter(function (s) { return d.unlocked.indexOf(s.id) >= 0; }).map(function (s) { return { id: s.id, src: s.src, name: s.name[L()] || s.name.en }; }); },
    has: function (id) { return load().unlocked.indexOf(id) >= 0; },
    unlock: function (id) { var d = load(); if (!find(id)) return false; if (d.unlocked.indexOf(id) < 0) { d.unlocked.push(id); save(d); } return true; },
    equip: function (id) { var d = load(); if (id && d.unlocked.indexOf(id) < 0) return false; d.equipped = id || ""; save(d); repaint(); return true; },
    equipped: function () { var d = load(); return d.equipped && d.unlocked.indexOf(d.equipped) >= 0 ? d.equipped : ""; },
    equippedSrc: function () { var id = S.equipped(), s = id && find(id); return s ? s.src : ""; },
    celebrate: function (id) {
      var s = find(id); if (!s || document.getElementById("ssModal")) return;
      var first = !S.has(id); S.unlock(id);
      var m = document.createElement("div"); m.id = "ssModal"; m.className = "ss-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
      var box = document.createElement("div"); box.className = "ss-box";
      var img = document.createElement("img"); img.className = "ss-img"; img.src = s.src; img.alt = "";
      var h = document.createElement("h2"); h.textContent = tr("title");
      var p = document.createElement("p"); p.textContent = tr("sub");
      var eq = document.createElement("button"); eq.type = "button"; eq.className = "primary-btn ss-equip"; eq.textContent = "🎖️ " + tr("equip");
      var lt = document.createElement("button"); lt.type = "button"; lt.className = "soft-btn ss-later"; lt.textContent = tr("later");
      box.append(img, h, p, eq, lt); m.appendChild(box); document.body.appendChild(m);
      var prev = document.activeElement;
      function close() { document.removeEventListener("keydown", key); m.remove(); if (prev && prev.focus) try { prev.focus(); } catch (e) {} }
      function key(e) { if (e.key === "Escape") close(); else if (e.key === "Tab") { var a = [eq, lt], i = a.indexOf(document.activeElement); e.preventDefault(); a[(i + (e.shiftKey ? a.length - 1 : 1)) % a.length].focus(); } }
      document.addEventListener("keydown", key);
      eq.onclick = function () { S.equip(id); close(); if (typeof toast === "function") toast(tr("equipped")); };
      lt.onclick = close; m.addEventListener("click", function (e) { if (e.target === m) close(); });
      eq.focus();
    },
    text: tr
  };
  window.ESSeason = S;
  /* ---------- account sync (Stage 19): the unlocked / equipped season avatars also live on the account ---------- */
  function A_() { return window.ESAuth; }
  function remote(equipped, fresh) {
    var A = A_(); if (!A || !A.call || !A.isLoggedIn()) return;
    var d = load();
    A.call("sync_season_avatars", { p_session_token: A.getToken(), p_unlocked: d.unlocked, p_equipped: equipped === undefined ? null : equipped }).then(function (r) {
      if (!r || !r.ok) return;
      var l = load(), ch = false;
      (r.unlocked || []).forEach(function (id) { if (find(id) && l.unlocked.indexOf(id) < 0) { l.unlocked.push(id); ch = true; } });
      if (fresh && !l.equipped && r.equipped && l.unlocked.indexOf(r.equipped) >= 0) { l.equipped = r.equipped; ch = true; }
      if (ch) { save(l); repaint(); }
    }).catch(function () {});
  }
  var _unlock = S.unlock, _equip = S.equip;
  S.unlock = function (id) { var ok = _unlock(id); if (ok) remote(); return ok; };
  S.equip = function (id) { var ok = _equip(id); if (ok) remote(id || ""); return ok; };
  document.addEventListener("emojisecret:auth", function () { setTimeout(function () { remote(undefined, true); }, 800); });
  setTimeout(function () { remote(undefined, true); }, 3000);


  // choosing a new avatar in the creator replaces the equipped season avatar
  function watch() {
    var A = window.ESAuth; if (!A || !A.onChange) return;
    var last = null;
    function url() { var p = A.isLoggedIn() ? A.getProfile() : null; return p ? p.id + "|" + (p.avatar_url || "") : null; }
    last = url();
    A.onChange(function () { var u = url(); if (last && u && last.split("|")[0] === u.split("|")[0] && last !== u && S.equipped()) { var d = load(); d.equipped = ""; save(d); } last = u; });
  }
  watch(); repaint();
})();
