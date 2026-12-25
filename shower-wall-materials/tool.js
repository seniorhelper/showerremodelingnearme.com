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
  var F = ["clean", "budget", "look", "diy", "flat"];
  var WHY = {
    clean: ["it wipes down easily", "it needs regular scrubbing"],
    budget: ["it usually costs less installed", "it usually costs more installed"],
    look: ["it gives you the most say over the design", "you choose from the maker's patterns"],
    diy: ["a careful amateur can handle it", "it wants someone who has done it before"],
    flat: ["it copes with an uneven wall", "it needs a flat wall"]
  };
  var SAID = {
    clean: ["You don't mind grout", "Some upkeep is fine", "", "Easy cleaning matters most"],
    budget: ["Budget is flexible", "Budget is middling", "", "Budget is tight"],
    look: ["Plain is fine", "A stone look is enough", "", "You want your own pattern"],
    diy: ["A crew is installing", "A handy friend is installing", "", "You're installing"],
    flat: ["Walls are flat or being rebuilt", "You haven't checked the walls", "The walls are wavy and staying"]
  };
  var M = [];
  document.querySelectorAll("#chooser-math tr[data-m]").forEach(function (r) {
    var td = r.querySelectorAll("td"), m = { name: r.querySelector("th").textContent, s: {} };
    F.forEach(function (f, i) { m.s[f] = +td[i].textContent; });
    M.push(m);
  });
  function rank(w) {
    return M.map(function (m) {
      return { m: m, t: F.reduce(function (a, f) { return a + w[f] * m.s[f]; }, 0) };
    }).sort(function (a, b) { return b.t - a.t; });
  }
  function names(r) { return r.filter(function (x) { return x.t === r[0].t; }).map(function (x) { return x.m.name; }); }
  function choose() {
    var w = {}; F.forEach(function (f) { w[f] = +document.querySelector('input[name="' + f + '"]:checked').value; });
    var sum = F.reduce(function (a, f) { return a + w[f]; }, 0), o = $("chooser-out");
    if (!sum) { show("chooser-out", "Pick by eye", "Nothing you chose rules a material out. Order samples of the two you like and run the one-week test below."); return; }
    var r = rank(w), top = names(r), lead = r[0], best = sum * 5;
    show("chooser-out", top.length > 1 ? "Tie: " + top.join(" and ") : top[0], []);
    var ps = document.createElement("p"), used = F.filter(function (f) { return w[f]; }).sort(function (a, b) { return w[b] * lead.m.s[b] - w[a] * lead.m.s[a]; });
    var good = used.filter(function (f) { return lead.m.s[f] >= 3; }).slice(0, 2), bad = used.filter(function (f) { return lead.m.s[f] <= 2; });
    ps.textContent = (good.length ? "Why " + lead.m.name.toLowerCase().replace("pvc", "PVC") + ": " + good.map(function (f) { return SAID[f][w[f]].charAt(0).toLowerCase() + SAID[f][w[f]].slice(1) + ", and " + WHY[f][0]; }).join("; ") + "." : "No material is a strong match for those answers.") +
      (bad.length ? " The catch: " + bad.map(function (f) { return WHY[f][1]; }).join(", and ") + "." : "");
    o.appendChild(ps);
    var ol = document.createElement("ol");
    r.forEach(function (x) {
      var li = document.createElement("li"), b = document.createElement("b");
      b.textContent = x.m.name + ": " + x.t + " of " + best; li.appendChild(b);
      li.appendChild(document.createTextNode(" (" + F.filter(function (f) { return w[f]; }).map(function (f) { return ({ clean: "cleaning", budget: "cost", look: "design", diy: "DIY", flat: "wall" })[f] + " " + w[f] + " x " + x.m.s[f]; }).join(" + ") + ")"));
      ol.appendChild(li);
    });
    o.appendChild(ol);
    // which single answer would change the winner?
    var flips = [];
    F.forEach(function (f) {
      document.querySelectorAll('input[name="' + f + '"]').forEach(function (i) {
        if (i.checked) { return; }
        var w2 = Object.assign({}, w); w2[f] = +i.value;
        var n = names(rank(w2));
        if (n.indexOf(top[0]) < 0) { flips.push('"' + i.parentNode.textContent.trim() + '" would put ' + n.join(" and ") + " first"); }
      });
    });
    var pf = document.createElement("p");
    pf.textContent = flips.length ? "What would change it: " + flips.join("; ") + "." : "No single answer would change the winner, so this one is steady.";
    o.appendChild(pf);
  }
  live("chooser-form", choose);
  live("grout-form", function () {
    var w = num("g-w"), d = num("g-d"), h = num("g-h"), t = $("g-t").value.split("x").map(Number);
    if (!(w > 0 && d > 0 && h > 0)) { show("grout-out", "", "Enter the three wall sizes."); return; }
    var a = (w + 2 * d) * h / 144, g = a * (12 / t[0] + 12 / t[1]), s = (2 * h + w + 2 * d) / 12;
    show("grout-out", "About " + Math.round(g) + " feet of grout", "On " + Math.round(a) + " square feet of wall. Large sheets in the same shower would have about " + Math.round(s) + " feet of sealed joint: two corners plus the line above the base.");
  });
})();
