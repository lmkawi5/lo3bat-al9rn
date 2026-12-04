/* Emoji Secret - synthesized audio (Web Audio API): background music that builds tension, and short sound effects.
   No audio files. Nothing plays before the first tap/keypress. Settings live in localStorage "es_audio".
   If Web Audio is missing or anything throws, every call quietly does nothing. */
(function () {
  "use strict";
  var KEY = "es_audio";
  var AC = window.AudioContext || window.webkitAudioContext;
  var TUNE = { master: 0.50, musicLevel: 0.85, sfxLevel: 1.0, duck: 0.55 };   // tuning knobs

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
  var dly = null, ctx = null, master = null, musicG = null, sfxG = null, noiseBuf = null, layers = {}, ok = !!AC, started = false;
  var intensity = 1, wantI = 1, wrongStreak = 0;
  function build() {
    if (ctx || !ok) return;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
      master = ctx.createGain(); musicG = ctx.createGain(); sfxG = ctx.createGain();
      musicG.connect(master); sfxG.connect(master); master.connect(comp); comp.connect(ctx.destination);
      ["pad", "arp", "lead", "bass", "kick", "snare", "hat"].forEach(function (n) { var g = ctx.createGain(); g.gain.value = 0; g.connect(musicG); layers[n] = g; });
      dly = ctx.createDelay(1); var fb = ctx.createGain(), wet = ctx.createGain(), dl = ctx.createBiquadFilter(), snd = ctx.createGain();   // soft echo on lead + arp
      dly.delayTime.value = 0.45; fb.gain.value = 0.3; wet.gain.value = 0.28; dl.type = "lowpass"; dl.frequency.value = 2400; snd.gain.value = 0.5;
      layers.lead.connect(snd); layers.arp.connect(snd); snd.connect(dly); dly.connect(dl); dl.connect(fb); fb.connect(dly); dl.connect(wet); wet.connect(musicG);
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

  /* ---------- music: four short themes written note by note (title, map, quest, rush) ---------- */
  function P(x) { return x.split(" ").map(function (e) { var a = e.split(":"); return [+a[0], +a[1], +a[2]]; }); }   // "step:midi:length(16ths)"
  var TRACKS = {
    title: { bpm: 100, wave: "sawtooth", lp: 2600, peak: .17, vib: 5, arpRate: 0, bass: [0, 8], bassLen: 6, kick: [0, 8], kickLen: .3, snare: [4, 12], hat: 0, fill: true,
      mix: { pad: .5, arp: 0, lead: .6, bass: .42, kick: .6, snare: .2, hat: 0 },
      chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]], roots: [45, 41, 36, 43, 45, 41, 36, 43],
      lead: ["0:69:6 6:72:2 8:76:8", "0:77:6 6:76:2 8:72:8", "0:72:4 4:76:4 8:79:8", "0:74:6 6:71:2 8:67:8", "0:81:6 6:79:2 8:76:8", "0:77:4 4:81:4 8:84:8", "0:83:4 4:79:4 8:84:4 12:88:4", "0:86:8 8:83:4 12:79:4"].map(P) },
    map: { bpm: 90, wave: "triangle", lp: 3000, peak: .30, vib: 4.5, arpRate: 2, bass: [0, 8], bassLen: 6, oct: false, kick: [], snare: [], hat: 0,
      mix: { pad: .5, arp: .18, lead: .55, bass: .3, kick: 0, snare: 0, hat: 0 },
      chords: [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65], [60, 64, 67], [59, 62, 67], [57, 60, 65], [59, 62, 67]], roots: [36, 43, 45, 41, 36, 43, 41, 43],
      lead: ["0:76:4 4:79:2 6:76:2 8:74:4 12:72:4", "0:74:4 4:71:2 6:74:2 8:79:6", "0:72:2 2:76:2 4:81:4 8:79:2 10:76:2 12:72:4", "0:69:2 2:72:2 4:77:4 8:76:4 12:74:4", "0:76:4 4:79:2 6:84:2 8:83:4 12:79:4", "0:81:4 4:79:2 6:74:2 8:71:8", "0:77:2 2:81:2 4:84:4 8:81:2 10:77:2 12:76:4", "0:74:2 2:76:2 4:74:2 6:71:2 8:67:8"].map(P) },
    quest: { bpm: 104, wave: "square", lp: 2200, peak: .15, vib: 5, arpRate: 2, bass: [0, 6, 8, 12], bassLen: 1.8, kick: [0, 8], snare: [4, 12], hat: 8, fill: true,
      mix: { pad: .34, arp: .2, lead: .5, bass: .4, kick: .5, snare: .3, hat: .12 },
      chords: [[62, 65, 69], [58, 62, 65], [60, 65, 69], [60, 64, 67], [62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]], roots: [38, 46, 41, 36, 38, 46, 36, 45],
      lead: ["0:69:2 2:74:2 4:77:2 6:81:2 8:79:4 12:77:4", "0:77:2 2:74:2 4:70:4 8:74:4 12:77:4", "0:72:2 2:77:2 4:81:4 8:77:2 10:72:2 12:69:4", "0:67:2 2:72:2 4:76:4 8:79:4 12:76:4", "0:74:2 2:77:2 4:81:2 6:86:2 8:84:4 12:81:4", "0:82:4 4:79:2 6:77:2 8:74:4 12:70:4", "0:72:2 2:76:2 4:79:2 6:84:2 8:83:4 12:79:4", "0:81:4 4:85:4 8:81:2 10:76:2 12:73:4"].map(P) },
    rush: { bpm: 126, wave: "sawtooth", lp: 3200, peak: .14, vib: 6, arpRate: 1, bass: [0, 2, 4, 6, 8, 10, 12, 14], bassLen: 1.2, oct: true, kick: [0, 4, 8, 12], snare: [4, 12], hat: 1, fill: true,
      mix: { pad: .26, arp: .24, lead: .5, bass: .42, kick: .6, snare: .35, hat: .16 },
      chords: [[64, 67, 71], [60, 64, 67], [59, 62, 67], [62, 66, 69], [64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 63, 66]], roots: [40, 36, 43, 38, 40, 36, 38, 47],
      lead: ["0:76:2 2:79:2 4:83:2 6:79:2 8:76:2 10:79:2 12:83:4", "0:76:2 2:79:2 4:84:2 6:79:2 8:76:2 10:72:2 12:76:4", "0:74:2 2:79:2 4:83:2 6:86:2 8:83:2 10:79:2 12:74:4", "0:74:2 2:78:2 4:81:2 6:86:2 8:81:2 10:78:2 12:74:4", "0:83:2 2:86:2 4:88:2 6:86:2 8:83:2 10:79:2 12:76:4", "0:84:2 2:79:2 4:76:2 6:79:2 8:84:4 12:88:4", "0:86:2 2:81:2 4:78:2 6:81:2 8:86:4 12:90:4", "0:83:2 2:87:2 4:90:2 6:87:2 8:83:8"].map(P) }
  };
  var TR = TRACKS.map, trackName = "map", forced = false, timer = 0, nextT = 0, step = 0, bar = 0;
  function wantTrack() { return forced ? "title" : ["map", "quest", "rush"][wantI - 1]; }
  function layerTargets() {
    var t = ctx.currentTime, m = TR.mix; for (var n in m) if (layers[n]) layers[n].gain.setTargetAtTime(m[n], t, 0.6);
    if (dly) dly.delayTime.setTargetAtTime(60 / TR.bpm * 0.75, t, 0.1);
  }
  function setTrack(name) { trackName = name; TR = TRACKS[name]; bar = 0; step = 0; layerTargets(); }
  function hold(dest, type, f, t, dur, peak, lp, vib) {                // sustained note with vibrato
    var o = ctx.createOscillator(), g = ctx.createGain(), out = o; o.type = type; o.frequency.setValueAtTime(f, t);
    if (vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib; lg.gain.value = f * 0.005; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); }
    if (lp) { var fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; o.connect(fl); out = fl; }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.015); g.gain.setValueAtTime(peak * 0.85, t + Math.max(0.02, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    out.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.1);
  }
  function scheduleStep(s, t, spb) {                                    // s = 16th step 0..15 inside the bar
    var T = TR, b8 = bar % 8, chord = T.chords[b8], root = T.roots[b8];
    if (s === 0) chord.forEach(function (m) {
      note(layers.pad, "triangle", hz(m), t, 0.3, .12, spb * 15, null, 1100);
      if (T === TRACKS.title || T === TRACKS.rush) note(layers.pad, "sawtooth", hz(m) * 1.004, t, 0.4, .05, spb * 15, null, 800);
    });
    T.lead[b8].forEach(function (e) { if (e[0] === s) hold(layers.lead, T.wave, hz(e[1]), t, e[2] * spb * 0.92, T.peak, T.lp, T.vib); });
    if (T.arpRate && s % T.arpRate === 0) note(layers.arp, "triangle", hz(chord[[0, 1, 2, 1][(s / T.arpRate) % 4 | 0]] + 12), t, 0.004, .2, spb * T.arpRate * 1.3, null, 3200);
    if (T.bass.indexOf(s) >= 0) note(layers.bass, "sawtooth", hz(root + (T.oct && s % 4 === 2 ? 12 : 0)), t, 0.01, .26, spb * T.bassLen, null, 380);
    if (T.kick.indexOf(s) >= 0) note(layers.kick, "sine", T.kickLen ? 95 : 120, t, 0.002, .6, T.kickLen || 0.16, T.kickLen ? 36 : 42);
    if (T.snare.indexOf(s) >= 0 || (T.fill && b8 === 7 && s >= 12 && s % 2 === 0)) noise(layers.snare, t, 0.12, .3, 1700, .8);
    if (T.hat === 1 || (T.hat === 8 && s % 4 === 2)) noise(layers.hat, t, 0.04, (T.hat === 1 && s % 2 === 1) ? .1 : .07, 7000, 2);
  }
  function tick() {
    if (!ctx || ctx.state !== "running") return;
    try {
      while (nextT < ctx.currentTime + 0.18) {
        var spb = 60 / TR.bpm / 4;                                       // seconds per 16th
        scheduleStep(step, nextT, spb); nextT += spb; step++;
        if (step === 16) {
          step = 0; bar++;
          var w = wantTrack(); if (w !== trackName) setTrack(w);         // themes change on a bar line
          intensity = wantI;
        }
      }
    } catch (e) { stopMusic(); }
  }
  function startMusic() {
    if (!ctx || timer || !cfg.music) return;
    intensity = wantI; setTrack(wantTrack()); nextT = ctx.currentTime + 0.1;
    timer = setInterval(tick, 40);
  }
  function stopMusic() { if (timer) { clearInterval(timer); timer = 0; } }
  function setForced(on) { forced = !!on; if (!timer && ctx && started && cfg.music) startMusic(); }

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
    start: function (t) { [196, 294, 392, 587, 784].forEach(function (f, i) { note(sfxG, "sawtooth", f, t + i * 0.05, 0.01, .16, 1.1, null, 2200); }); note(sfxG, "sine", 110, t, 0.002, .6, 0.4, 38); noise(sfxG, t, 0.25, .12, 3000, .6); },
    alert: function (t) { note(sfxG, "square", 880, t, 0.003, .12, 0.07, null, 3000); note(sfxG, "square", 880, t + 0.12, 0.003, .12, 0.07, null, 3000); }
  };
  function sfx(name) {
    if (!cfg.sfx || !ok) return;
    try { if (!ctx) return; if (ctx.state !== "running") ctx.resume(); var f = SFX[name]; if (!f) return; f(ctx.currentTime + 0.005); if (name === "correct" || name === "fanfare" || name === "jingle" || name === "start") duck(); } catch (e) {}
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
    play: sfx, intensity: function () { return intensity; }, track: function () { return trackName; }, title: setForced, supported: ok, onChange: function (f) { listeners.push(f); }
  };
})();
