/* Leak finder and water-loss calculator: runs in the browser, sends nothing. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var C = {
    pipe: ["Supply pipe or valve body", "It holds pressure all day, so it leaks whether or not you shower.", "Test 1, the water meter", "Usually a plumbing repair, not a remodel."],
    trim: ["Shower arm or valve trim", "Water slips behind the plate or the arm and runs down inside the wall.", "Test 2, watch the trim", "Usually a repair from the front."],
    door: ["Door, curtain or splash", "Water gets out past the glass, then under the edge of the floor.", "Test 3, splash the door", "Repair: sweep, silicone or a better spray angle."],
    drain: ["Drain fitting or trap", "It only leaks while water is going down it.", "Test 4, bucket down the drain", "Repair if you can reach it from below."],
    pan: ["Pan, liner or cracked base", "Water sits on the floor, finds a crack or a tired liner and soaks the subfloor.", "Test 5, plug and mark", "Usually a new base, and often a remodel."],
    wall: ["Wall corners, grout and the board behind", "Failed corners feed the wall a little at every shower.", "Test 6, wet one wall at a time", "One bad joint is a repair. Loose tile in several places is a remodel."],
    damp: ["Moist air with nowhere to go", "Smell without wet spots can be steam, not a leak.", "Fan on for 30 minutes after each shower for a week, then smell again", "Often a fan or duct fix."]
  };
  var W = {
    stain: { drain: 3, pan: 3, door: 2, pipe: 2, trim: 1, wall: 1 }, tile: { wall: 5, pan: 1, trim: 1 }, soft: { pan: 5, door: 2, drain: 1 },
    musty: { wall: 2, pan: 2, damp: 2, pipe: 1 }, drip: { trim: 6, pipe: 1 }, outside: { door: 6, pan: 1 }, grout: { wall: 4, damp: 1 }, other: { trim: 3, pipe: 3, wall: 2 }
  };
  var T = {
    always: { pipe: 6, trim: -1, door: -3, drain: -3, wall: -2, pan: -1 }, during: { pipe: -4, door: 1, drain: 1, pan: 1, wall: 1, trim: 1 },
    weight: { pan: 5, drain: 5, pipe: -4, door: -1, damp: -3 }, unsure: {}
  };
  var ORDER = ["pipe", "trim", "door", "drain", "pan", "wall", "damp"];
  var f = $("finder"), out = $("out");

  function find() {
    var s = [].map.call(f.querySelectorAll("input[name=s]:checked"), function (x) { return x.value; });
    if (!s.length) { out.textContent = "Tick a symptom to see the likely sources, most likely first."; return; }
    var t = (f.querySelector("input[name=t]:checked") || {}).value || "unsure", sc = {};
    ORDER.forEach(function (k) {
      sc[k] = 0;
      s.forEach(function (x) { sc[k] += W[x][k] || 0; });
      if (sc[k] > 0 || (T[t][k] || 0) >= 5) { sc[k] += T[t][k] || 0; }
    });
    var top = ORDER.filter(function (k) { return sc[k] > 0; })
      .sort(function (a, b) { return sc[b] - sc[a] || ORDER.indexOf(a) - ORDER.indexOf(b); }).slice(0, 3);
    var h = "";
    top.forEach(function (k, i) {
      var c = C[k];
      h += (i ? "<h3>" + (i + 1) + ". " + c[0] + "</h3>" : '<span class="big">1. ' + c[0] + "</span>") + "<p>" + c[1] + " <b>Check it with:</b> " + c[2] + ". " + c[3] + "</p>";
    });
    if (s.indexOf("soft") > -1) { h = "<p><b>The soft floor comes first.</b> Stop using this shower and have the floor looked at. Skip the plug test.</p>" + h; }
    h += '<p class="note">Still run the <a href="#tests">tests in order</a>. There can be two leaks at once.</p>';
    out.innerHTML = h;
  }
  f.addEventListener("change", find);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  find();

  var L = $("loss"), lo = $("lossout");
  function loss() {
    var el = [$("lw"), $("ld"), $("lr"), $("lt")];
    var bad = el.filter(function (x) {
      var n = x.valueAsNumber, no = !(n >= +x.min && n <= +x.max);
      x.setAttribute("aria-invalid", no ? "true" : "false"); return no;
    });
    if (bad.length) { lo.textContent = "Enter a floor from 12 to 144 inches, a drop from 0 to 9 inches and a time from 1 to 2,880 minutes."; return; }
    var drop = el[2].valueAsNumber, m = el[3].valueAsNumber, g = el[0].valueAsNumber * el[1].valueAsNumber * drop / 231, ph = g / m * 60;
    if (drop === 0) {
      lo.innerHTML = '<span class="big">No loss</span> ' + (m < 60 ? "Give it at least an hour before you trust that." : "The pan and drain seal held. Move on to the walls.");
      return;
    }
    lo.innerHTML = '<span class="big">' + (g < 0.1 ? "Under 0.1" : g.toFixed(1)) + " gallons lost</span> " + (ph < 0.1 ? "Under 0.1" : "About " + ph.toFixed(1)) + " gallons an hour. " +
      (drop < 0.125 ? "A drop under 1/8 inch can be dry grout soaking up water. Top it up and test again for longer."
        : ph >= 0.5 ? "That isn&rsquo;t evaporation. Check that the plug is tight and repeat it once. If it drops again, stop using the shower."
          : "Slow, but real if the plug is tight. Repeat it over a few hours while someone is home.");
  }
  L.addEventListener("input", loss);
  L.addEventListener("submit", function (e) { e.preventDefault(); });
  loss();
  $("printit").addEventListener("click", function () { window.print(); });
})();
