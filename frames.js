/* Emoji Secret - season frame prizes: avatar / name / stat-box frames, equip screen, season banner and "congrats" popup.
   Needs frames-data.js (window.ES_FRAMES), auth-api.js (ESAuth) and community.js (ESUI).
   Frames never touch the Follow / Add friend / Block buttons (those are fixed by the game). Text is inserted with textContent only. */
(function () {
  "use strict";
  var A = window.ESAuth, U = window.ESUI, Z = window.ES_FRAMES;
  if (!A || !A.call || !U || !Z) return;
  var h = U.h;

  var S = {
    en: { mine: "My frames", title: "My frames", sub: "Frames you won in seasons. Everyone sees them on your profile.", card: "Card", avatar: "Avatar", name: "Name", s1: "Followers", s2: "Friends", s3: "Stars", s4: "Solved",
          none: "None", close: "Close", saved: "Saved ✓", empty: "No frames yet. Finish in the season's top ranks, or just play it, to win some!", pick: "Choose",
          congrats: "Congratulations!", won: "You won season prizes ({s})", tier_r1: "Rank 1", tier_r2: "Rank 2", tier_r3: "Rank 3", tier_r4_10: "Top 10", tier_part: "Participant", openMine: "Wear them now",
          seasonTitle: "This month's prizes", endsIn: "Ends in {d}d {h}h", top: "Ranks 1-3", top10: "Ranks 4-10", part: "Everyone who played", note: "Prizes are yours forever. Play to take part (50 season points).", err: "Something went wrong. Try again.", login: "Log in to see your frames.", bg: "Background", shop: "Frame shop", shopSub: "Buy frames with your coins. They are yours forever.", buy: "Buy", owned: "Owned ✓", coins: "Your coins", buyAsk: "Buy this frame for {p} coins?", bought: "Bought! Wear it from My frames.", e_insufficient_coins: "Not enough coins.", e_already_owned: "You already own it.", tCard: "Profile cards", tName: "Name plates", tSq: "Avatar frames (also for stat boxes)", tBg: "Profile backgrounds", needLogin: "Log in to buy frames." },
    ar: { mine: "إطاراتي", title: "إطاراتي", sub: "إطارات ربحتها في المواسم. يراها الجميع في ملفك.", card: "البطاقة", avatar: "الصورة", name: "الاسم", s1: "المتابعون", s2: "الأصدقاء", s3: "النجوم", s4: "المحلولة",
          none: "بدون", close: "إغلاق", saved: "تم الحفظ ✓", empty: "لا توجد إطارات بعد. شارك في الموسم أو احتل مرتبة عالية لتربح!", pick: "اختر",
          congrats: "مبروك!", won: "ربحت جوائز الموسم ({s})", tier_r1: "المركز 1", tier_r2: "المركز 2", tier_r3: "المركز 3", tier_r4_10: "أفضل 10", tier_part: "مشارك", openMine: "ارتدها الآن",
          seasonTitle: "جوائز هذا الشهر", endsIn: "ينتهي بعد {d} يوم و{h} ساعة", top: "المراكز 1-3", top10: "المراكز 4-10", part: "كل من لعب", note: "الجوائز ملكك للأبد. العب لتشارك (50 نقطة في الموسم).", err: "حدث خطأ. حاول مرة أخرى.", login: "سجّل الدخول لرؤية إطاراتك.", bg: "الخلفية", shop: "متجر الإطارات", shopSub: "اشترِ إطارات بعملاتك. تبقى لك للأبد.", buy: "شراء", owned: "مملوك ✓", coins: "عملاتك", buyAsk: "شراء هذا الإطار مقابل {p} عملة؟", bought: "تم الشراء! ارتدِه من «إطاراتي».", e_insufficient_coins: "عملاتك غير كافية.", e_already_owned: "تملكه بالفعل.", tCard: "بطاقات الملف", tName: "لوحات الاسم", tSq: "إطارات الصورة (وصناديق الإحصاءات)", tBg: "خلفيات الملف", needLogin: "سجّل الدخول لشراء الإطارات." },
    fr: { mine: "Mes cadres", title: "Mes cadres", sub: "Les cadres gagnés en saison. Tout le monde les voit sur votre profil.", card: "Carte", avatar: "Avatar", name: "Nom", s1: "Abonnés", s2: "Amis", s3: "Étoiles", s4: "Résolues",
          none: "Aucun", close: "Fermer", saved: "Enregistré ✓", empty: "Aucun cadre pour l'instant. Jouez la saison ou visez le haut du classement !", pick: "Choisir",
          congrats: "Bravo !", won: "Vous avez gagné les prix de la saison ({s})", tier_r1: "1re place", tier_r2: "2e place", tier_r3: "3e place", tier_r4_10: "Top 10", tier_part: "Participant", openMine: "Les porter",
          seasonTitle: "Les prix du mois", endsIn: "Fin dans {d} j {h} h", top: "Places 1-3", top10: "Places 4-10", part: "Tous les joueurs", note: "Les prix sont à vous pour toujours. Jouez pour participer (50 points de saison).", err: "Une erreur est survenue. Réessayez.", login: "Connectez-vous pour voir vos cadres.", bg: "Arrière-plan", shop: "Boutique de cadres", shopSub: "Achetez des cadres avec vos pièces. Ils sont à vous pour toujours.", buy: "Acheter", owned: "Possédé ✓", coins: "Vos pièces", buyAsk: "Acheter ce cadre pour {p} pièces ?", bought: "Acheté ! Portez-le depuis Mes cadres.", e_insufficient_coins: "Pas assez de pièces.", e_already_owned: "Vous le possédez déjà.", tCard: "Cartes de profil", tName: "Plaques de nom", tSq: "Cadres d'avatar (et des stats)", tBg: "Arrière-plans du profil", needLogin: "Connectez-vous pour acheter." }
  };
  Object.assign(S.en, { pzTitle: "This month's prizes", pzAll: "Everyone who plays this month wins this avatar and background:", pzCoins: "The best 100 players also share {n} coins", pzRank: "Rank {r}", pzNote: "Prizes are yours forever. Play to take part (50 season points).", pzWon: "You won the {m} prizes!", pzGot: "Avatar + background", pzCoin: "+{n} coins", pzUse: "Wear them now" });
  Object.assign(S.ar, { pzTitle: "جوائز هذا الشهر", pzAll: "كل من يلعب هذا الشهر يربح هذه الشخصية وهذه الخلفية:", pzCoins: "وأفضل 100 لاعب يتقاسمون أيضا {n} عملة", pzRank: "المركز {r}", pzNote: "الجوائز ملكك للأبد. العب لتشارك (50 نقطة في الموسم).", pzWon: "ربحت جوائز {m}!", pzGot: "شخصية + خلفية", pzCoin: "+{n} عملة", pzUse: "ارتدها الآن" });
  Object.assign(S.fr, { pzTitle: "Les prix du mois", pzAll: "Tous ceux qui jouent ce mois-ci gagnent cet avatar et ce fond :", pzCoins: "Les 100 meilleurs se partagent aussi {n} pièces", pzRank: "Rang {r}", pzNote: "Les prix sont à vous pour toujours. Jouez pour participer (50 points de saison).", pzWon: "Vous avez gagné les prix de {m} !", pzGot: "Avatar + fond", pzCoin: "+{n} pièces", pzUse: "Les porter" });
  function t(k, v) {
    var l = U.lang(), s = (S[l] && S[l][k] !== undefined) ? S[l][k] : S.en[k]; if (s === undefined) return k;
    if (v) for (var x in v) s = s.split("{" + x + "}").join(String(v[x]));
    return s;
  }

  /* ---------------- catalogue helpers ---------------- */
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function kind(slug) { return typeof slug !== "string" ? "" : /^bg_(p\d\d|m\d{4})$/.test(slug) ? "bg" : slug.indexOf("fr_card_") === 0 ? "card" : slug.indexOf("fr_sq_") === 0 ? "sq" : slug.indexOf("fr_name_") === 0 ? "name" : ""; }
  function def(slug) { var k = kind(slug); return k && Z[k] && own(Z[k], slug) ? Z[k][slug] : null; }
  function bgFile(slug) { var m = /^bg_m\d\d(\d\d)$/.exec(slug); return m ? "bgm_" + m[1] : slug; }   // monthly backgrounds: 12 images reused every year
  function url(slug) { if (kind(slug) === "bg") return "frames/" + bgFile(slug) + ".webp"; var d = def(slug); return d ? "frames/" + d[0] : ""; }
  function isBg(s) { return typeof s === "string" && (BGS.indexOf(s) >= 0 || /^bg_p(0[1-9]|[1-9]\d)$/.test(s) || /^bg_m\d{4}$/.test(s)); }
  var SLOTS = [["card", "card"], ["avatar", "sq"], ["name", "name"], ["s1", "sq"], ["s2", "sq"], ["s3", "sq"], ["s4", "sq"]];

  /* ---------------- decorating ---------------- */
  function nine(el, slug, maxFrac) {           // 9-slice a square frame around a box (stat boxes)
    var d = def(slug); if (!d || kind(slug) !== "sq") return;
    var w = el.offsetWidth || 80, k = Math.min(0.9, (w * (maxFrac || 0.3)) / Math.max(d[4], d[6], 1));
    var T = Math.max(6, Math.round(d[3] * k)), R = Math.max(6, Math.round(d[4] * k)), B = Math.max(6, Math.round(d[5] * k)), L = Math.max(6, Math.round(d[6] * k));
    var s = el.style;
    el.classList.add("fr-boxed");
    s.borderStyle = "solid"; s.borderColor = "transparent"; s.borderWidth = T + "px " + R + "px " + B + "px " + L + "px";
    s.borderImage = "url(" + url(slug) + ") " + d[3] + " " + d[4] + " " + d[5] + " " + d[6] + " / " + T + "px " + R + "px " + B + "px " + L + "px stretch";
    s.background = "transparent"; s.boxShadow = "none"; s.padding = "2px 0";
  }
  function frameAvatar(av, slug) {             // square frame around the round avatar: avatar sits in the opening
    var d = def(slug); if (!d || kind(slug) !== "sq" || !av || !av.parentNode) return;
    var hole = Math.min(d[1] - d[4] - d[6], d[2] - d[3] - d[5]);
    var size = 84, k = size / Math.max(hole, 20) * 1.0;
    var W = Math.round(d[1] * k), H = Math.round(d[2] * k);
    var wrap = h("div", { class: "fr-av", style: "width:" + W + "px;height:" + H + "px" });
    var img = new Image(); img.className = "fr-av-img"; img.alt = ""; img.decoding = "async"; img.draggable = false; img.src = url(slug);
    var cx = (d[6] + (d[1] - d[4] - d[6]) / 2) * k, cy = (d[3] + (d[2] - d[3] - d[5]) / 2) * k;
    av.parentNode.insertBefore(wrap, av);
    av.style.cssText += ";position:absolute;margin:0;width:" + size + "px;height:" + size + "px;left:" + Math.round(cx - size / 2) + "px;top:" + Math.round(cy - size / 2) + "px";
    wrap.append(av, img);
  }
  function frameName(nameEl, slug) {           // banner plate behind the display name
    var d = def(slug); if (!d || kind(slug) !== "name" || !nameEl) return;
    var W = d[1], H = d[2], x0 = d[3] / W * 100, y0 = d[4] / H * 100, w = (d[5] - d[3]) / W * 100, hh = (d[6] - d[4]) / H * 100;
    var plate = h("div", { class: "fr-name", style: "aspect-ratio:" + W + "/" + H });
    var img = new Image(); img.className = "fr-name-img"; img.alt = ""; img.decoding = "async"; img.draggable = false; img.src = url(slug);
    var txt = h("span", { class: "fr-name-txt", style: "left:" + x0 + "%;top:" + y0 + "%;width:" + w + "%;height:" + hh + "%" });
    nameEl.parentNode.insertBefore(plate, nameEl);
    txt.append(nameEl); plate.append(img, txt);
  }
  var BGS = ["bg_1", "bg_2", "bg_3", "bg_4", "bg_5"];
  function paintBg(card, slug) {
    if (!card) return; var b = isBg(slug) ? slug : "bg_1";
    card.classList.add("fr-bg"); card.style.backgroundImage = (kind(b) === "bg" ? "linear-gradient(rgba(8,5,28,.5),rgba(8,5,28,.5)), " : "") + "url(" + (kind(b) === "bg" ? url(b) : "frames/" + b + ".webp") + ")"; card.style.backgroundSize = "cover"; card.style.backgroundPosition = "center"; card.style.backgroundColor = "#1a0c4a";
  }
  function styleButtons(card) {            // the fixed game buttons share one look (never customizable)
    if (!card) return;
    card.querySelectorAll("button.soft-btn, button.primary-btn, .acct-safety button, .game-tools button").forEach(function (b) {
      if (b.classList.contains("acct-close") || b.classList.contains("fr-pick")) return;
      b.classList.add("fx-btn"); if (b.classList.contains("sf-danger") && b.closest(".acct-safety")) b.classList.add("red");
    });
  }
  function decorate(card, eq) {
    if (!card) return; eq = eq || {};
    paintBg(card, eq.bg); styleButtons(card);
    if (eq.card && window.ESProfileFrame && window.ESProfileFrame.known(eq.card)) window.ESProfileFrame.apply(card, eq.card);
    var av = card.querySelector(".acct-avatar"); if (eq.avatar && av) frameAvatar(av, eq.avatar);
    var nm = card.querySelector(".acct-who > strong"); if (eq.name && nm) frameName(nm, eq.name);
    var boxes = card.querySelectorAll(".acct-stats .stat-card");
    ["s1", "s2", "s3", "s4"].forEach(function (s, i) { if (eq[s] && boxes[i]) nine(boxes[i], eq[s], 0.3); });
  }

  /* ---------------- equipped frames of a player (cached) ---------------- */
  var cache = {}, mineEq = null;
  function eqFor(id, isMe) {
    if (isMe && A.isLoggedIn()) return mine().then(function (m) { return m.eq || {}; });
    if (!id) return Promise.resolve({});
    var c = cache[id]; if (c && Date.now() - c.at < 300000) return Promise.resolve(c.eq);
    return A.call("get_profile_frames", { p_ids: [id] }).then(function (r) {
      var eq = (r && !r.ok && r[id]) ? r[id] : (r && r[id]) || {}; cache[id] = { at: Date.now(), eq: eq }; return eq;
    }).catch(function () { return {}; });
  }
  var mineP = null;
  function mine(force) {
    if (!A.isLoggedIn()) return Promise.resolve({ owned: [], eq: {} });
    if (mineP && !force) return mineP;
    mineP = A.call("get_my_frames", { p_session_token: A.getToken() }).then(function (r) {
      return r && r.ok ? { owned: r.owned || [], eq: r.eq || {} } : { owned: [], eq: {} };
    }).catch(function () { return { owned: [], eq: {} }; });
    return mineP;
  }
  function forProfile(card, id, isMe) { paintBg(card, ""); styleButtons(card); eqFor(id, isMe).then(function (eq) { if (card && card.isConnected) decorate(card, eq); }); }

  /* ---------------- equip screen ---------------- */
  function panel() { var b = h("div", { class: "fr-eq" }); b._vault = true; mine(true).then(function (m) { if (b.isConnected) paintEq(b, m); }); return b; }
  var ov = null;
  function closeEq() { if (ov) { ov.remove(); ov = null; } if (!document.querySelector(".acct-overlay")) document.body.style.overflow = ""; }
  function thumb(slug, k) {
    var i = new Image(); i.className = "fr-th fr-th-" + k; i.alt = ""; i.decoding = "async"; i.draggable = false; i.loading = "lazy"; i.src = k === "bg" ? "frames/" + bgFile(slug) + "_t.webp" : url(slug); var pz = k === "bg" && window.ESAvatarArt && window.ESAvatarArt.prize(slug, U.lang()); if (pz) i.title = pz.label; return i;
  }
  function openEquip() { if (window.ESStore && window.ESStore.openVault) { closeEq(); window.ESStore.openVault("fr"); return; } openEquipOld(); }
  function openEquipOld() {
    if (!A.isLoggedIn()) { A.open("login"); return; }
    closeEq();
    var body = h("div", { class: "fr-eq" }, h("p", { class: "cm-note" }, "…"));
    ov = h("div", { class: "acct-overlay fr-ov", role: "dialog", "aria-modal": "true", "aria-label": t("title"), onclick: function (e) { if (e.target === ov) closeEq(); } },
      h("div", { class: "game-card acct-card" }, h("button", { class: "acct-close", type: "button", "aria-label": t("close"), onclick: closeEq }, "✕"), body));
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    mine(true).then(function (m) { paintEq(body, m); });
  }
  function paintEq(body, m) {
    var shopBtn = h("button", { class: "soft-btn full-btn", type: "button", onclick: openShop }, "🛒 " + t("shop"));
    var parts = body._vault ? [] : [h("h2", { class: "acct-title" }, "🎖️ " + t("title")), h("p", { class: "acct-sub" }, t("sub")), shopBtn];
    var msg = h("div", { class: "feedback", "aria-live": "polite" });
    function pickBg(slug) {
      A.call("equip_frame", { p_session_token: A.getToken(), p_slot: "bg", p_slug: slug }).then(function (r) {
        if (!r || !r.ok) { msg.className = "feedback bad"; msg.textContent = t("err"); return; }
        m.eq = r.eq || {}; cache = {}; mineP = Promise.resolve(m); msg.className = "feedback good"; msg.textContent = t("saved");
        document.dispatchEvent(new CustomEvent("emojisecret:frames")); paintEq(body, m);
      }).catch(function () { msg.className = "feedback bad"; msg.textContent = t("err"); });
    }
    var curBg = isBg(m.eq.bg) ? m.eq.bg : "bg_1";
    var ownBgs = (m.owned || []).filter(function (x) { return kind(x) === "bg"; }).sort();
    parts.push(h("h3", { class: "sc-sub" }, t("bg")), h("div", { class: "fr-row" }, BGS.concat(ownBgs).map(function (b) {
      var i = new Image(); i.className = "fr-bgth"; i.alt = ""; i.decoding = "async"; i.loading = "lazy"; i.src = kind(b) === "bg" ? "frames/" + bgFile(b) + "_t.webp" : "frames/" + b + ".webp";
      return h("button", { class: "fr-pick" + (curBg === b ? " on" : ""), type: "button", "aria-pressed": curBg === b ? "true" : "false", onclick: function () { pickBg(b); } }, i);
    })));
    if (!m.owned.length) { parts.push(h("p", { class: "cm-note" }, t("empty")), msg); body.replaceChildren.apply(body, parts); return; }
    SLOTS.forEach(function (sl) {
      var slot = sl[0], k = sl[1], opts = m.owned.filter(function (s) { return kind(s) === k; });
      if (!opts.length) return;
      var cur = m.eq[slot] || "";
      var row = h("div", { class: "fr-row" });
      function pick(slug) {
        A.call("equip_frame", { p_session_token: A.getToken(), p_slot: slot, p_slug: slug || null }).then(function (r) {
          if (!r || !r.ok) { msg.className = "feedback bad"; msg.textContent = t("err"); return; }
          m.eq = r.eq || {}; cache = {}; mineP = Promise.resolve(m); msg.className = "feedback good"; msg.textContent = t("saved");
          document.dispatchEvent(new CustomEvent("emojisecret:frames"));
          paintEq(body, m);
        }).catch(function () { msg.className = "feedback bad"; msg.textContent = t("err"); });
      }
      row.append(h("button", { class: "fr-pick fr-none" + (cur ? "" : " on"), type: "button", onclick: function () { pick(""); } }, t("none")));
      opts.forEach(function (s) {
        row.append(h("button", { class: "fr-pick" + (cur === s ? " on" : ""), type: "button", "aria-pressed": cur === s ? "true" : "false", onclick: function () { pick(s); } }, thumb(s, k)));
      });
      parts.push(h("h3", { class: "sc-sub" }, t(slot)), row);
    });
    parts.push(msg);
    body.replaceChildren.apply(body, parts);
  }


  /* ---------------- frame shop (frames that are not season prizes) ---------------- */
  function openShop() {
    closeEq();
    var body = h("div", { class: "fr-eq" }, h("p", { class: "cm-note" }, "…"));
    ov = h("div", { class: "acct-overlay fr-ov", role: "dialog", "aria-modal": "true", "aria-label": t("shop"), onclick: function (e) { if (e.target === ov) closeEq(); } },
      h("div", { class: "game-card acct-card" }, h("button", { class: "acct-close", type: "button", "aria-label": t("close"), onclick: closeEq }, "✕"), body));
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    loadShop(body, "");
  }
  function inlineShop() { var box = h("div", { class: "fr-inline" }); box._inline = true; loadShop(box, ""); return box; }
  function loadShop(body, note) {
    A.call("get_frame_shop", { p_session_token: A.getToken() || null }).then(function (r) {
      if (!body.isConnected) return;
      if (!r || !r.ok) { body.replaceChildren(h("p", { class: "cm-note" }, t("err"))); return; }
      paintShop(body, r, note);
    });
  }
  function paintShop(body, r, note) {
    var inl = !!body._inline, parts = inl ? [h("h3", { class: "sh-sub" }, "🛒 " + t("shop"))] : [h("h2", { class: "acct-title" }, "🛒 " + t("shop")), h("p", { class: "acct-sub" }, t("shopSub"))];
    if (!inl) parts.push(h("p", { class: "fr-coins" }, r.coins === null ? t("needLogin") : "🪙 " + t("coins") + ": " + r.coins));
    var msg = h("div", { class: "feedback" + (note ? " good" : ""), "aria-live": "polite" }, note || "");
    parts.push(msg);
    [["sq", "tSq"], ["name", "tName"], ["bg", "tBg"], ["card", "tCard"]].forEach(function (g) {
      var list = (r.items || []).filter(function (i) { return i.kind === g[0]; });
      if (!list.length) return;
      parts.push(h("h3", { class: "sc-sub" }, t(g[1])));
      parts.push(h("div", { class: "fr-shopgrid fr-sg-" + g[0] }, list.map(function (i) {
        var btn = i.owned ? h("span", { class: "fr-owned" }, t("owned"))
          : h("button", { class: "primary-btn fr-buy", type: "button", onclick: function () {
              if (!A.isLoggedIn()) { A.open("login"); return; }
              if (!window.confirm(t("buyAsk", { p: i.price }))) return;
              btn.disabled = true;
              A.call("buy_frame", { p_session_token: A.getToken(), p_slug: i.slug }).then(function (b) {
                if (b && b.ok) { if (b.profile && A.setProfile) A.setProfile(b.profile); mineP = null; if (inl && window.ESStore) { window.ESStore.open("frames"); return; } loadShop(body, t("bought")); return; }
                btn.disabled = false; msg.className = "feedback bad"; msg.textContent = t("e_" + (b && b.error)) !== "e_" + (b && b.error) ? t("e_" + b.error) : t("err");
                if (b && b.error === "invalid_session" && U.sessionLost) U.sessionLost();
              });
            } }, t("buy") + " · " + i.price + " 🪙");
        return h("div", { class: "fr-shopitem fr-" + i.rarity }, thumb(i.slug, g[0]), btn);
      })));
    });
    body.replaceChildren.apply(body, parts);
  }

  /* ---------------- season info (banner in the Ranking tab) ---------------- */
  var info = null, infoAt = 0;
  function seasonInfo() {
    if (info && Date.now() - infoAt < 600000) return Promise.resolve(info);
    return A.call("get_season_info", {}).then(function (r) { if (r && r.ok) { info = r; infoAt = Date.now(); return r; } return null; }).catch(function () { return null; });
  }
  function prizeAv(slug, big) {          // round picture of the monthly avatar
    var AR = window.ESAvatarArt, pz = AR && AR.prize(slug, U.lang()), i = new Image();
    i.className = "pz-av" + (big ? " big" : ""); i.alt = ""; i.decoding = "async"; i.draggable = false; i.src = pz ? "avatars/pm_" + String(pz.month).padStart(2, "0") + ".webp" : ""; return i;
  }
  function banner() {
    var box = h("div", { class: "pz-card" });
    seasonInfo().then(function (r) {
      if (!r) return;
      var AR = window.ESAvatarArt, pz = AR && AR.prize(r.bg, U.lang());
      var left = Math.max(0, new Date(r.ends_at).getTime() - Date.now()), d = Math.floor(left / 864e5), hr = Math.floor(left % 864e5 / 36e5);
      var total = (r.coins || []).reduce(function (n, x) { return n + (x.to - x.from + 1) * x.coins; }, 0);
      var ladder = (r.coins || []).map(function (x) {
        var med = x.from === 1 ? "🥇" : x.from === 2 ? "🥈" : x.from === 3 ? "🥉" : null;
        var coin = new Image(); coin.src = "rewards/ok-coins.webp"; coin.alt = ""; coin.width = 24; coin.height = 21; coin.decoding = "async";
        return h("span", { class: "pz-step" }, h("small", null, med || (x.from + " - " + x.to)), h("b", { dir: "ltr" }, x.coins.toLocaleString(U.lang()), coin));
      });
      var av = prizeAv(r.avatar, true), ring = h("span", { class: "pz-ring" }, av);
      box.replaceChildren(
        h("span", { class: "pz-l pz-m" }), h("img", { class: "pz-l pz-t", src: "rewards/pc-top.webp", alt: "", decoding: "async" }),
        h("img", { class: "pz-l pz-b", src: "rewards/pc-bot.webp", alt: "", decoding: "async" }),
        h("div", { class: "pz-in" },
          h("div", { class: "pz-title" }, h("span", { class: "pz-gift", "aria-hidden": "true" }, "🎁"), h("strong", null, t("pzTitle") + " - ", h("em", null, pz ? pz.label : r.season))),
          h("small", { class: "pz-end" }, t("endsIn", { d: d, h: hr })),
          h("p", { class: "pz-sub" }, h("i", null), t("pzAll"), h("i", null)),
          h("div", { class: "pz-row" }, ring, thumb(r.bg, "bg"), pz ? h("span", { class: "pz-name" }, pz.name) : null),
          h("p", { class: "pz-sub pz-sub2" }, h("u", null, "✦"), t("pzCoins", { n: total.toLocaleString(U.lang()) }), h("u", null, "✦")),
          h("div", { class: "pz-ladder" }, ladder),
          h("small", { class: "pz-note" }, t("pzNote"))));
    });
    return box;
  }

  /* ---------------- congrats popup after a season ends ---------------- */
  var claiming = false;
  function claim() {
    if (claiming || !A.isLoggedIn()) return; claiming = true;
    A.call("claim_season_prizes", { p_session_token: A.getToken() }).then(function (r) {
      claiming = false; if (!r || !r.ok || !r.awards || !r.awards.length) return;
      cache = {}; mineP = null; show(r.awards); try { if (A.refresh) A.refresh(); } catch (e) {}
    }).catch(function () { claiming = false; });
  }
  function show(awards) {
    var q = awards.slice();
    (function next() {
      var a = q.shift(); if (!a) return;
      var o = h("div", { class: "acct-overlay fr-ov", role: "dialog", "aria-modal": "true" });
      function done() { o.remove(); if (!document.querySelector(".acct-overlay")) document.body.style.overflow = ""; next(); }
      var pz = window.ESAvatarArt && window.ESAvatarArt.prize(a.bg || (a.slugs || [])[0], U.lang());
      o.append(h("div", { class: "game-card acct-card fr-congrats" },
        h("div", { class: "fr-conf" }, "🎉"), h("h2", { class: "acct-title" }, t("congrats")),
        h("p", { class: "acct-sub" }, t("pzWon", { m: pz ? pz.label : a.season }) + (a.coins ? " · " + t("pzRank", { r: a.rank }) : "")),
        h("div", { class: "pz-row" }, prizeAv(a.avatar || a.bg, true), a.bg ? thumb(a.bg, "bg") : null),
        pz ? h("p", { class: "pz-line" }, pz.name) : null,
        a.coins ? h("p", { class: "pz-coin", dir: "ltr" }, "🪙 " + t("pzCoin", { n: Number(a.coins).toLocaleString(U.lang()) })) : null,
        h("button", { class: "primary-btn full-btn", type: "button", onclick: function () { done(); openEquip(); } }, "🎖️ " + t("pzUse")),
        h("button", { class: "soft-btn full-btn", type: "button", onclick: done }, t("close"))));
      document.body.appendChild(o); document.body.style.overflow = "hidden";
    })();
  }
  document.addEventListener("emojisecret:auth", function () { mineP = null; cache = {}; setTimeout(claim, 1500); });
  setTimeout(claim, 4000);

  window.ESFrames = { decorate: decorate, forProfile: forProfile, openEquip: openEquip, panel: panel, openShop: openShop, inlineShop: inlineShop, banner: banner, claim: claim, label: function () { return t("mine"); }, vaultLabel: function () { return U.lang() === "ar" ? "خزنتي" : U.lang() === "fr" ? "Mon coffre" : "My vault"; }, shopLabel: function () { return t("shop"); }, known: function (s) { return !!def(s); } };
})();
