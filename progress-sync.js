/* Emoji Secret - keeps the player's puzzle / map progress with their account (Supabase), so a new phone, a reinstall
   or cleared app data restores it after login. Needs auth-api.js (ESAuth) and app.js (state, save). Never throws; does
   nothing when logged out / offline. Merge: solved puzzles are only ever ADDED, never removed. */
(function () {
  "use strict";
  var A = window.ESAuth; if (!A || !A.call || typeof state === "undefined") return;
  var KEYS = ["done", "mapLands3", "points", "solved", "best", "earned", "streak", "lastSolved", "reveals", "v"];
  var OWNER = "es_prog_owner", timer = 0, busy = false, pulled = false;

  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function who() { var p = A.getProfile && A.getProfile(); return p ? String(p.id || p.username || "") : ""; }
  function snapshot() { var o = {}; KEYS.forEach(function (k) { if (state[k] !== undefined) o[k] = state[k]; }); return o; }
  function union(a, b) { var s = {}, out = []; (a || []).concat(b || []).forEach(function (x) { if (Number.isInteger(x) && x >= 0 && !s[x]) { s[x] = 1; out.push(x); } }); return out.sort(function (x, y) { return x - y; }); }

  // merge remote progress into the local state; returns true when the local state changed
  function mergeIn(remote, replaceLocal) {
    if (!remote || typeof remote !== "object") return false;
    if (remote.v && state.v && remote.v !== state.v) return false;           // different puzzle numbering: do not mix
    var before = JSON.stringify(snapshot());
    var localE = Number(state.earned) || 0, remoteE = Number(remote.earned) || 0;
    var base = replaceLocal ? { done: [], mapLands3: [] } : state;
    var done = union(base.done, remote.done), lands = union(base.mapLands3, remote.mapLands3);
    if (replaceLocal || remoteE > localE) {
      ["points", "solved", "best", "earned", "streak", "lastSolved", "reveals"].forEach(function (k) { if (remote[k] !== undefined) state[k] = remote[k]; });
    }
    state.done = done; state.mapLands3 = lands;
    return JSON.stringify(snapshot()) !== before;
  }

  function push() {
    timer = 0;
    if (busy || !A.isLoggedIn() || !pulled || navigator.onLine === false) return;
    busy = true;
    A.call("save_progress", { p_session_token: A.getToken(), p_data: snapshot() }).then(function (r) {
      busy = false;
      if (r && r.ok && r.data && mergeIn(r.data, false)) { try { save(); } catch (e) {} }
    }).catch(function () { busy = false; });
  }
  function kick(now) { if (timer) clearTimeout(timer); timer = setTimeout(push, now ? 50 : 4000); }

  function pull() {
    if (!A.isLoggedIn()) { pulled = false; return; }
    var me = who(), owner = lsGet(OWNER), switched = !!owner && owner !== me;      // another account on this device?
    A.call("load_progress", { p_session_token: A.getToken() }).then(function (r) {
      if (!r || !r.ok) return;                                                       // offline / expired: try again later
      var changed = false;
      if (switched) {                                                                // never mix two accounts: show the new account's own progress
        state.done = []; state.mapLands3 = []; state.points = 0; state.solved = 0; state.best = 0; state.earned = 0; state.streak = 0; state.lastSolved = "";
        changed = true;
      }
      if (r.data && mergeIn(r.data, false)) changed = true;
      lsSet(OWNER, me); pulled = true;
      if (changed) {
        try { save(); } catch (e) {}
        // no page reload (it threw the player back to the title screen): refresh what is on screen instead
        try { if (typeof renderStats === "function") renderStats(); } catch (e) {}
        try { document.dispatchEvent(new Event("es-progress-merged")); } catch (e) {}
      }
      kick(true);                                                                     // send what only this device had
    }).catch(function () {});
  }

  // every save() of the game also schedules a (debounced) upload
  var _save = window.save;
  if (typeof _save === "function") window.save = function () { var r = _save.apply(this, arguments); try { kick(); } catch (e) {} return r; };

  // only a login / account switch needs a pull; coin updates (store, helps) fire the same event and must not trigger one
  var lastWho = who();
  document.addEventListener("emojisecret:auth", function () { var w = who(); if (w === lastWho && pulled) return; lastWho = w; pulled = false; pull(); });
  window.addEventListener("online", function () { kick(true); });
  window.ESProgressSync = { kick: kick, pull: pull };
  setTimeout(pull, 1800);
})();
