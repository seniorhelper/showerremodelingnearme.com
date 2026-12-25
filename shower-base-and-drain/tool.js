(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) ? v : NaN; }
  // inches to the nearest 1/16, written the way a tape measure reads
  function inch(v) {
    var n = Math.round(Math.abs(v) * 16), w = Math.floor(n / 16), r = n % 16, d = 16;
    while (r && r % 2 === 0) { r /= 2; d /= 2; }
    return (w || !r ? w : "") + (w && r ? " " : "") + (r ? r + "/" + d : "");
  }
  function unit(v) { return Math.round(Math.abs(v) * 16) <= 16 ? " inch" : " inches"; }
  function show(id, big, text) {
    var o = $(id); o.textContent = "";
    if (big) { var b = document.createElement("span"); b.className = "big"; b.textContent = big; o.appendChild(b); }
    [].concat(text || []).forEach(function (t) { var p = document.createElement("p"); p.textContent = t; o.appendChild(p); });
  }
  function live(form, fn) {
    var f = $(form); if (!f) { return; }
    f.addEventListener("submit", function (e) { e.preventDefault(); });
    f.addEventListener("input", fn); f.addEventListener("change", fn); fn();
  }
  live("match-form", function () {
    var ex = num("m-ex"), ey = num("m-ey"), nx = num("m-nx"), ny = num("m-ny");
    if ([ex, ey, nx, ny].some(isNaN)) { show("match-out", "", "Enter all four measurements."); return; }
    var dx = nx - ex, dy = ny - ey, off = Math.sqrt(dx * dx + dy * dy), way = [];
    if (Math.abs(dx) >= 0.0625) { way.push(inch(dx) + unit(dx) + " to the " + (dx > 0 ? "right" : "left")); }
    if (Math.abs(dy) >= 0.0625) { way.push(inch(dy) + unit(dy) + " toward the " + (dy > 0 ? "front" : "back")); }
    if (off < 0.0625) { show("match-out", "Lined up", "The base matches the drain on paper. Dry fit it before anyone opens the sealant."); return; }
    show("match-out", "Off by " + inch(off) + unit(off), ["The drain would have to move " + way.join(" and ") + ".",
      off <= 0.25 ? "That is close to measuring error. Measure again from the studs, then check how much play the base's drain hole has." :
      off <= 1 ? "Don't assume it will reach. Ask the base maker how far the fitting can sit off center, and expect some pipe work underneath." :
      "The pipe has to move. Plan on opening the floor or reaching it from below, or look for a base with a different drain position first."]);
  });
  function set(id, a) { for (var k in a) { $(id).setAttribute(k, a[k]); } }
  live("slope-form", function () {
    var w = num("s-w"), d = num("s-d"), t = $("s-t").value, x = num("s-x"), y = num("s-y");
    $("s-xy").hidden = t !== "point";
    if (!(w > 0 && d > 0)) { show("slope-out", "", "Enter the floor size."); return; }
    var k = Math.min(300 / w, 160 / d), W = w * k, D = d * k, X0 = 170 - W / 2, Y0 = 16 + (160 - D) / 2, run, x1, y1, x2, y2;
    set("sv-floor", { x: X0, y: Y0, width: W, height: D }); set("sv-front", { y: Y0 + D + 18 });
    $("sv-fold").textContent = "";
    if (t === "point") {
      if (!(x > 0 && x < w && y > 0 && y < d)) { show("slope-out", "", "The drain has to be inside the floor. Check the two drain distances."); return; }
      var best = 0, cx, cy;
      [[0, 0], [w, 0], [0, d], [w, d]].forEach(function (c) {
        var L = Math.sqrt(Math.pow(c[0] - x, 2) + Math.pow(c[1] - y, 2)); if (L > best) { best = L; cx = c[0]; cy = c[1]; }
        var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("x1", X0 + x * k); l.setAttribute("y1", Y0 + y * k); l.setAttribute("x2", X0 + c[0] * k); l.setAttribute("y2", Y0 + c[1] * k); $("sv-fold").appendChild(l);
      });
      run = best; x1 = x; y1 = y; x2 = cx; y2 = cy;
      var near = Math.min(x, w - x, y, d - y), drop = run * 0.25 / 12, steep = drop / (near / 12);
      set("sv-drain", { visibility: "visible", cx: X0 + x * k, cy: Y0 + y * k }); set("sv-linear", { visibility: "hidden" });
      show("slope-out", inch(drop) + unit(drop) + " of fall", ["Over a " + inch(run) + " inch run to the farthest corner.",
        "If the edge of the floor stays level all around, the shortest side (" + inch(near) + unit(near) + " from drain to wall) falls at " + inch(steep) + unit(steep) + " per foot." +
        (steep > 0.75 ? " That is steep. Ask your tile setter about a linear drain, a more central drain, or an edge that isn't level." : steep > 0.505 ? " That is a touch over the model code's 1/2 inch per foot, so ask how the setter will handle that side." : " That is inside the usual 1/4 to 1/2 inch range.")]);
    } else {
      var end = t === "end"; run = end ? w : d; drop = run * 0.25 / 12;
      set("sv-drain", { visibility: "hidden" });
      set("sv-linear", end ? { visibility: "visible", x: X0, y: Y0, width: 8, height: D } : { visibility: "visible", x: X0, y: Y0, width: W, height: 8 });
      x1 = end ? 0 : w / 2; y1 = end ? d / 2 : 0; x2 = end ? w : w / 2; y2 = end ? d / 2 : d;
      show("slope-out", inch(drop) + unit(drop) + " of fall", ["One flat plane, " + inch(run) + " inches long, falling to the drain. No folds, so large floor tile works.",
        "The wall opposite the drain starts " + inch(drop) + unit(drop) + " higher. Check that against your curb height."]);
    }
    set("sv-run", { x1: X0 + x1 * k, y1: Y0 + y1 * k, x2: X0 + x2 * k, y2: Y0 + y2 * k });
  });
})();
