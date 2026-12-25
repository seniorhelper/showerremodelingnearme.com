/* Marks which layouts fit a room: runs in the browser, sends nothing. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var f = $("room"), out = $("out"), lay = [].slice.call(document.querySelectorAll(".lay"));
  function fr(n) { return String(Math.round(n * 100) / 100); }
  function val(x, opt) {
    var n = x.valueAsNumber, blank = x.value === "" && !x.validity.badInput;
    var no = !(n >= +x.min && n <= +x.max) && !(opt && blank);
    x.setAttribute("aria-invalid", no ? "true" : "false");
    return no ? null : (blank ? undefined : n);
  }
  function go() {
    var a = val($("rw")), b = val($("rl")), t = val($("tc"), true);
    if (a === null || b === null || t === null) {
      out.textContent = "Enter each side in inches, 30 to 240. A 5 by 8 room is 60 by 96.";
      lay.forEach(function (l) { l.classList.remove("no"); l.querySelector(".fit").hidden = true; }); return;
    }
    var s = Math.min(a, b), g = Math.max(a, b), yes = [];
    lay.forEach(function (l, i) {
      var w = +l.dataset.w, h = +l.dataset.l, p = l.querySelector(".fit"), ds = w - s, dl = h - g, ok = ds <= 0 && dl <= 0, m = [];
      if (ds > 0) { m.push(fr(ds) + " in too narrow"); }
      if (dl > 0) { m.push(fr(dl) + " in too short"); }
      p.textContent = ok ? (ds || dl ? "Fits, with " + fr(-ds) + " in spare width and " + fr(-dl) + " in spare length" : "Fits exactly") : "Your room is " + m.join(" and ");
      p.hidden = false; l.classList.toggle("no", !ok); if (ok) { yes.push(i + 1); }
    });
    var h = yes.length ? '<span class="big">' + (yes.length === 1 ? "Layout " : "Layouts ") + yes.join(", ") + (yes.length === 1 ? " fits" : " fit") + "</span> A " + fr(s) + " by " + fr(g) + " inch room, or " + fr(s / 12) + " by " + fr(g / 12) + " feet. Jump to " +
      yes.map(function (n) { return '<a href="#layout-' + n + '">' + n + "</a>"; }).join(", ") + "."
      : '<span class="big">None of the six fits as drawn</span> ' + (s < 60 ? "All six need a side of at least 60 inches. In a narrower room, look at borrowing space from a closet." : "Move the sink outside the room, or borrow from a closet next door.");
    if (t !== undefined) {
      var d = t - 15;
      h += "<p><b>With your toilet where it is:</b> " + (d < 30 ? "the shower can be at most " + fr(Math.max(0, d)) + " in deep. " + (d >= 25 ? "That can still pass in a 5-foot shower under the 25-inch exception." : "That&rsquo;s too shallow, so check the measurement or plan to move the toilet.") : "the finished shower can be up to " + fr(d) + " in deep.") + "</p>";
    }
    out.innerHTML = h;
  }
  f.addEventListener("input", go);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  go();
})();
