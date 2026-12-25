/* Curbless floor drop and glass length: runs in the browser, sends nothing. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function bad(list) {
    return list.filter(function (x) {
      var n = x.valueAsNumber, no = !(n >= +x.min && n <= +x.max);
      x.setAttribute("aria-invalid", no ? "true" : "false"); return no;
    }).length;
  }
  function fr(n) {
    var e = Math.round(n * 16), w = Math.floor(e / 16), r = e % 16, d = 16;
    while (r && r % 2 === 0) { r /= 2; d /= 2; }
    return (w || !r ? w : "") + (r ? (w ? " " : "") + r + "/" + d : "");
  }
  function drop() {
    var out = $("dropout"), el = [$("run"), $("thin"), $("tile"), $("bath")];
    if (bad(el)) { out.textContent = "Check those numbers. The run can be 6 to 144 inches, and a thickness can't be blank or negative."; return; }
    var fall = el[0].valueAsNumber / 12 * 0.25, need = fall + el[1].valueAsNumber + el[2].valueAsNumber - el[3].valueAsNumber;
    var f = $("frame").value, h, t = "The slope alone uses " + fr(fall) + " in. ";
    if (need <= 0.03) {
      out.innerHTML = '<span class="big">No drop needed</span> ' + t + "Your bathroom floor is already high enough for the tray to finish level with it. Confirm the thicknesses before you count on it.";
      return;
    }
    h = '<span class="big">Drop the floor about ' + fr(need) + " in</span> " + t;
    if (f === "slab") { h += "That means cutting or grinding concrete across the whole shower, plus a trench if the drain moves. Have the slab checked for post-tension cables first."; }
    else if (f === "eng") { h += "Don&rsquo;t cut I-joists or trusses. The maker or an engineer has to approve any change. Raising the bathroom floor " + fr(need) + " in, or using a low-rim base, avoids the question."; }
    else if (f === "idk") { h += "Next step: look from the basement or crawlspace, or through a floor register. Write down joist size, spacing and direction."; }
    else {
      var d = parseFloat(f);
      h += need <= 0.76 ? "Setting the subfloor between the joists usually gains about 3/4 in, so this can work without cutting them." :
        need <= 1.51 ? "Setting the subfloor between the joists gains about 3/4 in. Find the other " + fr(need - 0.75) + " in with a thinner tray or a slightly higher bathroom floor." :
          "That&rsquo;s more than a recessed subfloor gives you. Expect an engineer&rsquo;s framing plan, a raised bathroom floor, or a low-curb base instead.";
      h += " Trimming the joists isn&rsquo;t an option: a notch in yours may be at most " + fr(d / 6 - 0.03) + " in deep and " + fr(d / 3 - 0.03) + " in long, and none in the middle third.";
    }
    out.innerHTML = h;
  }
  function glass() {
    var out = $("glassout"), o = $("open"), n, max, goal, p, h;
    if (bad([o])) { out.textContent = "Enter an opening from 24 to 120 inches."; return; }
    n = o.valueAsNumber; max = n - 22; goal = n * 2 / 3;
    var head = $("head").value, near = $("near").value === "yes";
    if (max < 20) { out.innerHTML = '<span class="big">Use a door or a curtain</span> After a 22-inch way in, there&rsquo;s only ' + fr(max) + " in left for glass. That won&rsquo;t stop much."; return; }
    p = Math.min(max, goal);
    h = '<span class="big">Up to ' + fr(p) + " in of glass, " + fr(n - p) + " in to walk through</span> ";
    h += goal > max + 0.5 ? "The two-thirds rule would want " + fr(goal) + " in, which leaves less than a 22-inch entry. " : "That meets the two-thirds rule and keeps a 22-inch entry. ";
    if (p > 60) { h += "One pane that long often needs a brace or thicker glass, so ask about two panels. "; }
    if (head === "multi") { h += "With several heads, one panel usually isn&rsquo;t enough. Plan a full enclosure or a return panel. "; }
    else if (head === "back") { h += "A head that faces the opening throws water straight at the gap. Move it to an end wall if you can, or add a door. "; }
    else if (head === "rain") { h += "Keep a rain head at least a foot inside the glass. It drips after you turn it off. "; }
    else { h += "Put the head on the end wall behind the glass, so the spray runs along the panel. "; }
    if (near) { h += "Something sits within 24 inches of the opening, so add a return panel on that side."; }
    out.innerHTML = h;
  }
  [["drop", drop], ["glass", glass]].forEach(function (x) {
    var f = $(x[0]);
    f.addEventListener("input", x[1]); f.addEventListener("change", x[1]);
    f.addEventListener("submit", function (e) { e.preventDefault(); });
    x[1]();
  });
})();
