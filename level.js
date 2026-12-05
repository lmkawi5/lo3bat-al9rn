/* Emoji Secret - decorative art for the question screen (castle, floating ? cubes, peeking emoji). Pure decoration. */
(function () {
  "use strict";
  if (document.querySelector(".lv-deco")) return;
  var d = document.createElement("div"); d.className = "lv-deco"; d.setAttribute("aria-hidden", "true"); d.setAttribute("translate", "no");
  [["lv-castle", "castle", 80, 168], ["lv-cube1", "cube1", 105, 87], ["lv-cube2", "cube2", 101, 87], ["lv-el", "emoji-l", 62, 128], ["lv-er", "emoji-r", 60, 130]].forEach(function (a) {
    var i = new Image(); i.className = a[0]; i.src = "rewards/lv-" + a[1] + ".webp"; i.alt = ""; i.width = a[2]; i.height = a[3]; i.decoding = "async"; i.loading = "lazy"; i.draggable = false; d.appendChild(i);
  });
  document.body.insertBefore(d, document.body.firstChild);
})();
