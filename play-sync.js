/* Emoji Secret - sends the player's "earned play points" (map stages + all puzzle types) to Supabase so they can be ranked.
   Needs auth-api.js (ESAuth). Safe: never throws, does nothing when logged out/offline, never lowers anything. */
(function () {
  "use strict";
  var A = window.ESAuth; if (!A || !A.call) return;
  var timer = 0, busy = false, lastTry = 0;
  function earned() { try { return Math.max(0, Math.floor(Number(state.earned) || 0)); } catch (e) { return 0; } }
  function sent() { try { return Number(localStorage.getItem("es_play_sent")) || 0; } catch (e) { return 0; } }
  function setSent(n) { try { localStorage.setItem("es_play_sent", String(n)); } catch (e) {} }
  function run() {
    timer = 0;
    if (busy || !A.isLoggedIn() || navigator.onLine === false) return;
    var e = earned(); if (e <= 0 || e <= sent()) return;
    busy = true; lastTry = Date.now();
    A.call("sync_play_points", { p_session_token: A.getToken(), p_points: e }).then(function (r) {
      busy = false;
      if (r && r.ok) { setSent(Math.max(sent(), Number(r.play_points) || 0)); if (e > (Number(r.play_points) || 0)) setTimeout(kick, 65000); }
    }).catch(function () { busy = false; });
  }
  function kick(now) { if (timer) clearTimeout(timer); timer = setTimeout(run, now ? 50 : 3500); }
  document.addEventListener("emojisecret:auth", function () { setSent(0); kick(true); });
  window.addEventListener("online", function () { kick(true); });
  window.ESPlaySync = { kick: kick, earned: earned };
  setTimeout(function () { kick(true); }, 2500);
})();
