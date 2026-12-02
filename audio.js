/* Emoji Secret - synthesized audio (Web Audio API): background music that builds tension, and short sound effects.
   No audio files. Nothing plays before the first tap/keypress. Settings live in localStorage "es_audio".
   If Web Audio is missing or anything throws, every call quietly does nothing. */
(function () {
  "use strict";
  var KEY = "es_audio";
  var AC = window.AudioContext || window.webkitAudioContext;
  var TUNE = { master: 0.30, musicLevel: 0.85, sfxLevel: 1.0, bpm: [78, 96, 116], duck: 0.55 };   // tuning knobs

  var TX = {
    en: { sound: "Sound", music: "Music", sfx: "Sound effects", on: "On", off: "Off", volume: "Volume", mute: "Mute sound", unmute: "Turn sound on" },
    ar: { sound: "الصوت", music: "الموسيقى", sfx: "المؤثرات الصوتية", on: "تشغيل", off: "إيقاف", volume: "مستوى الصوت", mute: "كتم الصوت", unmute: "تشغيل الصوت" },
    fr: { sound: "Son", music: "Musique", sfx: "Effets sonores", on: "Oui", off: "Non", volume: "Volume", mute: "Couper le son", unmute: "Activer le son" }
  };
  function L() { var l = typeof lang === "string" ? lang : (function () { try { return localStorage.getItem("es_lang"); } catch (e) { return "en"; } })(); return TX[l] ? l : "en"; }
  function tr(k) { return TX[L()][k] || TX.en[k]; }

  /* ---------- settings ---------- */
  var cfg = { music: true, sfx: true, vol: 0.5 };
  try { var d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d) { if (typeof d.music === "boolean") cfg.music = d.music; if (typeof d.sfx === "boolean") cfg.sfx = d.sfx; if (typeof d.vol === "number") cfg.vol = Math.max(0, Math.min(1, d.vol)); } } catch (e) {}
  function saveCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  var listeners = [];
  function changed() { listeners.forEach(function (f) { try { f(cfg); } catch (e) {} }); paintButton(); }

  /* ---------- engine ---------- */
  var ctx = null, master = null, musicG = null, sfxG = null, noiseBuf = null, layers = {}, ok = !!AC, started = false;
  var intensity = 1, wantI = 1, wrongStreak = 0;
  function build() {
    if (ctx || !ok) return;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
      master = ctx.createGain(); musicG = ctx.createGain(); sfxG = ctx.createGain();
      musicG.connect(master); sfxG.connect(master); master.connect(comp); comp.connect(ctx.destination);
      ["pad", "arp", "bass", "pulse", "hat"].forEach(function (n) { var g = ctx.createGain(); g.gain.value = 0; g.connect(musicG); layers[n] = g; });
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
      var ch = noiseBuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      applyVolumes();
    } catch (e) { ok = false; ctx = null; }
  }
  function applyVolumes() {
    if (!ctx) return; var t = ctx.currentTime;
    master.gain.setTargetAtTime(cfg.vol * TUNE.master, t, 0.05);
    musicG.gain.setTargetAtTime(cfg.music ? TUNE.musicLevel : 0, t, 0.15);
    sfxG.gain.setTargetAtTime(cfg.sfx ? TUNE.sfxLevel : 0, t, 0.03);
  }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function env(g, t, a, peak, d) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function note(dest, type, f, t, a, peak, d, slideTo, lp) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + a + d);
    var out = o;
    if (lp) { var fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; o.connect(fl); out = fl; }
    env(g, t, a, peak, d); out.connect(g); g.connect(dest); o.start(t); o.stop(t + a + d + 0.05);
  }
  function noise(dest, t, dur, peak, freq, q) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q || 1;
    env(g, t, 0.005, peak, dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.05);
  }

  /* ---------- music: A minor, Am - F - C - G, three layers of tension ---------- */
  var CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  var timer = 0, nextT = 0, step = 0, bar = 0, curBpm = 78;
  function layerTargets() {
    var i = intensity, v = [
      { pad: .55, arp: .12, bass: 0, pulse: 0, hat: 0 },
      { pad: .40, arp: .22, bass: .32, pulse: 0, hat: 0 },
      { pad: .30, arp: .26, bass: .38, pulse: .5, hat: .1 }][i - 1];
    var t = ctx.currentTime; for (var n in v) layers[n].gain.setTargetAtTime(v[n], t, 0.8);
  }
  function scheduleStep(s, t, spb) {                                  // s = 16th step 0..15 within a bar
    var chord = CH[bar % 4], i = intensity;
    if (s === 0) { chord.forEach(function (m) { note(layers.pad, "triangle", hz(m), t, 0.35, .13, spb * 4 * 0.95, null, 900); }); }
    var eighth = s % 2 === 0, sixteenth = i === 3;
    if ((i === 1 && s % 4 === 0) || (i === 2 && eighth) || (i === 3 && (eighth || s % 2 === 1))) {
      var m = chord[(s / (i === 3 ? 1 : 2)) % 3 | 0] + (s % 8 >= 4 ? 12 : 0);
      note(layers.arp, "triangle", hz(m + 12), t, 0.005, .20, spb * (sixteenth ? 0.9 : 1.6), null, 3200);
    }
    if (i >= 2 && s % 4 === 0) note(layers.bass, "sawtooth", hz(chord[0] - 12), t, 0.01, .26, spb * 0.9, null, 380);
    if (i === 3 && (s === 6 || s === 14)) note(layers.bass, "sawtooth", hz(chord[0] - 12), t, 0.01, .20, spb * 0.5, null, 380);
    if (i === 3 && s % 4 === 0) note(layers.pulse, "sine", 120, t, 0.002, .5, 0.16, 42);          // heartbeat kick
    if (i === 3 && s % 2 === 1) noise(layers.hat, t, 0.04, .08, 7000, 2);
  }
  function tick() {
    if (!ctx || ctx.state !== "running") return;
    try {
      while (nextT < ctx.currentTime + 0.18) {
        var spb = 60 / curBpm / 4;                                       // seconds per 16th
        scheduleStep(step, nextT, spb); nextT += spb; step++;
        if (step === 16) { step = 0; bar++; if (wantI !== intensity) { intensity = wantI; layerTargets(); } curBpm += (TUNE.bpm[intensity - 1] - curBpm) * 0.6; }
      }
    } catch (e) { stopMusic(); }
  }
  function startMusic() {
    if (!ctx || timer || !cfg.music) return;
    intensity = wantI; curBpm = TUNE.bpm[intensity - 1]; step = 0; bar = 0; nextT = ctx.currentTime + 0.1; layerTargets();
    timer = setInterval(tick, 40);
  }
  function stopMusic() { if (timer) { clearInterval(timer); timer = 0; } }

  /* ---------- sound effects ---------- */
  function duck() { if (!ctx) return; var t = ctx.currentTime; musicG.gain.cancelScheduledValues(t); musicG.gain.setTargetAtTime(cfg.music ? TUNE.musicLevel * TUNE.duck : 0, t, 0.02); musicG.gain.setTargetAtTime(cfg.music ? TUNE.musicLevel : 0, t + 0.35, 0.25); }
  var SFX = {
    tap: function (t) { note(sfxG, "triangle", 760, t, 0.003, .22, 0.05, 560); },
    open: function (t) { noise(sfxG, t, 0.16, .16, 1400, 1.2); },
    close: function (t) { noise(sfxG, t, 0.12, .12, 900, 1.2); },
    locked: function (t) { note(sfxG, "sine", 170, t, 0.004, .38, 0.11, 90); },
    hint: function (t) { note(sfxG, "sine", 659, t, 0.004, .26, 0.16); note(sfxG, "sine", 988, t + 0.09, 0.004, .24, 0.22); },
    correct: function (t) { [523, 659, 784, 1047].forEach(function (f, i) { note(sfxG, "triangle", f, t + i * 0.07, 0.004, .28, 0.2); }); },
    wrong: function (t) { note(sfxG, "sawtooth", 230, t, 0.004, .20, 0.16, 150, 900); },
    store: function (t) { note(sfxG, "square", 988, t, 0.003, .13, 0.08, null, 4000); note(sfxG, "square", 1319, t + 0.08, 0.003, .13, 0.2, null, 4000); },
    fanfare: function (t) { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { note(sfxG, "triangle", f, t + i * 0.09, 0.005, .3, 0.35); note(sfxG, "sine", f / 2, t + i * 0.09, 0.005, .2, 0.35); }); },
    jingle: function (t) { [784, 988, 1175, 1568, 1319, 1568, 1976].forEach(function (f, i) { note(sfxG, "triangle", f, t + i * 0.11, 0.005, .28, 0.4); }); noise(sfxG, t + 0.7, 0.5, .05, 6000, 1); },
    alert: function (t) { note(sfxG, "square", 880, t, 0.003, .12, 0.07, null, 3000); note(sfxG, "square", 880, t + 0.12, 0.003, .12, 0.07, null, 3000); }
  };
  function sfx(name) {
    if (!cfg.sfx || !ok) return;
    try { if (!ctx) return; if (ctx.state !== "running") ctx.resume(); var f = SFX[name]; if (!f) return; f(ctx.currentTime + 0.005); if (name === "correct" || name === "fanfare" || name === "jingle") duck(); } catch (e) {}
  }

  /* ---------- start / pause ---------- */
  function start() {
    if (!ok || started && ctx && ctx.state === "running") return;
    if (!(cfg.music || cfg.sfx)) return;
    build(); if (!ctx) return;
    started = true; applyVolumes();
    var go = function () { if (cfg.music) startMusic(); };
    if (ctx.state === "running") go(); else { var p = ctx.resume(); if (p && p.then) p.then(go, function () {}); else go(); }
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, function once() { start(); if (started) ["pointerdown", "keydown", "touchstart"].forEach(function (e2) { document.removeEventListener(e2, once, true); }); }, true); });
  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    try { if (document.hidden) { stopMusic(); ctx.suspend(); } else if (cfg.music || cfg.sfx) { ctx.resume().then(function () { if (cfg.music) startMusic(); }); } } catch (e) {}
  });

  /* ---------- how tense is it right now ---------- */
  function auto() {
    var s = document.body && document.body.getAttribute("data-screen"), lv = 1;
    if (s === "level") {
      lv = 2;
      try {
        var nodes = window.ESMap && window.ESMap.nodes(), n = null;
        if (nodes && typeof cur !== "undefined") for (var i = 0; i < nodes.length; i++) if (puzzles[nodes[i].id] === cur) { n = nodes[i]; break; }
        if (n && (n.k / 99 >= 0.67 || n.lvl === 3)) lv = 3;
      } catch (e) {}
      if (wrongStreak >= 2) lv = 3;
    }
    wantI = lv;
    if (ctx && !timer && cfg.music && started) startMusic();
  }

  /* ---------- the button (map HUD) and drawer section ---------- */
  var btn = document.createElement("button"); btn.type = "button"; btn.id = "mpSound"; btn.className = "mp-hb mp-hsound";
  btn.addEventListener("click", function () {
    var anyOn = cfg.music || cfg.sfx;
    if (anyOn) { cfg.music = false; cfg.sfx = false; } else { cfg.music = true; cfg.sfx = true; }
    saveCfg(); start(); applyVolumes(); if (!cfg.music) stopMusic(); else if (ctx) startMusic(); changed(); if (cfg.sfx) sfx("tap");
  });
  function paintButton() {
    var on = cfg.music || cfg.sfx; btn.textContent = on ? "🔊" : "🔇"; btn.classList.toggle("off", !on);
    btn.setAttribute("aria-label", on ? tr("mute") : tr("unmute")); btn.setAttribute("aria-pressed", on ? "true" : "false"); btn.title = on ? tr("mute") : tr("unmute");
    if (!ok) btn.hidden = true;
  }
  function mountDrawer() {
    var dr = document.getElementById("drawer"); if (!dr || dr.querySelector(".dr-audio")) return;
    var box = document.createElement("div"); box.className = "dr-audio";
    var title = document.createElement("small");
    function tog(k, icon) { var b = document.createElement("button"); b.type = "button"; b.className = "dr-tog"; b.dataset.k = k; b.onclick = function () { cfg[k] = !cfg[k]; saveCfg(); start(); applyVolumes(); if (k === "music") { cfg.music ? (ctx && startMusic()) : stopMusic(); } changed(); sfx("tap"); }; b._i = icon; return b; }
    var tm = tog("music", "🎵"), ts = tog("sfx", "🔔");
    var lab = document.createElement("label"); lab.className = "dr-vol"; var ico = document.createElement("span"); ico.textContent = "🔉";
    var rg = document.createElement("input"); rg.type = "range"; rg.min = "0"; rg.max = "100"; rg.step = "5";
    rg.oninput = function () { cfg.vol = rg.value / 100; saveCfg(); start(); applyVolumes(); }; rg.onchange = function () { sfx("tap"); };
    lab.append(ico, rg); box.append(title, tm, ts, lab);
    var ls = dr.querySelector(".dr-lang"); if (ls) dr.insertBefore(box, ls); else dr.appendChild(box);
    function paint() {
      title.textContent = "🔊 " + tr("sound"); rg.setAttribute("aria-label", tr("volume")); rg.value = Math.round(cfg.vol * 100);
      [tm, ts].forEach(function (b) { var k = b.dataset.k; b.innerHTML = ""; var a = document.createElement("span"); a.textContent = b._i + " " + tr(k); var c = document.createElement("i"); c.textContent = cfg[k] ? tr("on") : tr("off"); b.append(a, c); b.setAttribute("aria-pressed", cfg[k] ? "true" : "false"); b.classList.toggle("on", cfg[k]); });
    }
    listeners.push(paint); paint();
    var lsel = document.getElementById("language"); if (lsel) lsel.addEventListener("change", function () { paint(); paintButton(); });
  }

  /* ---------- hooks (nothing in the game's own files is changed) ---------- */
  function hook() {
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button, .opt, a.brand, [role=button]"); if (!b || b.id === "mpSound" || b.classList.contains("dr-tog")) return;
      if (b.classList.contains("mp-node")) sfx(b.classList.contains("locked") ? "locked" : "tap");
      else if (b.id === "hintBtn" || b.id === "revealBtn") sfx("hint");
      else if (b.classList.contains("st-buy")) sfx("store");
      else if (b.classList.contains("wc-key") || b.classList.contains("opt")) { /* answer sounds come from the result */ if (b.classList.contains("wc-key")) sfx("tap"); }
      else sfx("tap");
    }, true);
    if (typeof window.checkAnswer === "function") {
      var _c = window.checkAnswer;
      window.checkAnswer = function (a) {
        var idx = typeof puzzles !== "undefined" && typeof cur !== "undefined" ? puzzles.indexOf(cur) : -1, was = idx >= 0 && state.done.indexOf(idx) >= 0, n0 = state.done.length;
        var r = _c.apply(this, arguments);
        try {
          if (state.done.length > n0) { wrongStreak = 0; sfx("correct"); }
          else if (!was && typeof a === "string" && a.trim()) { wrongStreak++; sfx("wrong"); }
          auto();
        } catch (e) {}
        return r;
      };
    }
    if (typeof window.showPuzzle === "function") { var _s = window.showPuzzle; window.showPuzzle = function () { var r = _s.apply(this, arguments); try { auto(); } catch (e) {} return r; }; }
    if (document.body && window.MutationObserver) {
      new MutationObserver(function (m) {
        for (var i = 0; i < m.length; i++) {
          if (m[i].attributeName === "data-screen") { var sc = document.body.getAttribute("data-screen"); if (sc !== hook.sc) { hook.sc = sc; wrongStreak = 0; } auto(); }
          if (m[i].attributeName === "class" && m[i].target === document.body) { var o = document.body.classList.contains("dr-open"); if (o !== hook.o) { hook.o = o; sfx(o ? "open" : "close"); } }
          for (var j = 0; j < m[i].addedNodes.length; j++) { var a = m[i].addedNodes[j]; if (a.id === "ssModal") sfx("jingle"); }
        }
      }).observe(document.body, { attributes: true, attributeFilter: ["data-screen", "class"], childList: true });
      var bn = document.querySelector(".mp-banner");
      var watchBanner = function (el) { new MutationObserver(function () { if (!el.classList.contains("hidden") && /🎉/.test(el.textContent)) sfx("fanfare"); }).observe(el, { attributes: true, attributeFilter: ["class"] }); };
      if (bn) watchBanner(bn);
    }
    mountDrawer(); paintButton(); auto();
  }
  if (document.readyState === "complete") hook(); else window.addEventListener("load", hook);

  paintButton();
  window.ESAudio = {
    button: function () { return btn; }, get: function () { return { music: cfg.music, sfx: cfg.sfx, vol: cfg.vol }; },
    set: function (o) { if (o) { if ("music" in o) cfg.music = !!o.music; if ("sfx" in o) cfg.sfx = !!o.sfx; if ("vol" in o) cfg.vol = Math.max(0, Math.min(1, +o.vol)); } saveCfg(); applyVolumes(); if (!cfg.music) stopMusic(); else if (ctx) startMusic(); changed(); },
    play: sfx, intensity: function () { return intensity; }, supported: ok, onChange: function (f) { listeners.push(f); }
  };
})();
