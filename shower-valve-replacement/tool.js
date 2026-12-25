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
  live("depth-form", function () {
    var b = +$("d-b").value + +$("d-m").value + +$("d-s").value, lo = num("d-lo"), hi = num("d-hi"), st = +$("d-w").value;
    if (!(lo > 0 && hi >= lo)) { show("depth-out", "", "Enter both depths from the valve sheet, smaller one first."); return; }
    var a = lo - b, c = hi - b, mid = (a + c) / 2;
    if (c < 0) { show("depth-out", "Wall is too thick for this valve", "The wall adds " + inch(b) + unit(b) + ", more than the valve's deepest setting. Ask the maker about an extension kit."); return; }
    a = Math.max(a, 0);
    show("depth-out", inch(a) + " to " + inch(c) + unit(c) + " behind the stud face", ["Aim for " + inch(mid) + ". The finished wall adds " + inch(b) + unit(b) + ".",
      st - mid < 1 ? "That leaves only " + inch(st - mid) + unit(st - mid) + " between the pipe center and the back of the wall. Check the body's rear dimension, because it may not fit without a thicker wall." : "That leaves " + inch(st - mid) + unit(st - mid) + " from the pipe center to the back of a " + (st > 4 ? "2x6" : "2x4") + " wall.",
      "If the wall material changes, run this again before the valve is fastened."]);
  });
  // print one block: hide its surroundings, print, put everything back
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-print]"); if (!b) { return; }
    var keep = $(b.getAttribute("data-print")), tool = keep.closest(".tool"), hidden = [];
    var node = tool;
    b.hidden = true;
    while (node && node !== document.body) {
      Array.prototype.forEach.call(node.parentNode.children, function (s) {
        if (s !== node && !s.hidden && s.tagName !== "SCRIPT") { s.setAttribute("data-was", s.style.display); s.style.display = "none"; hidden.push(s); }
      });
      node = node.parentNode;
    }
    function back() {
      hidden.forEach(function (s) { s.style.display = s.getAttribute("data-was") || ""; s.removeAttribute("data-was"); });
      hidden = []; b.hidden = false; window.removeEventListener("afterprint", back); b.focus({ preventScroll: true }); tool.scrollIntoView({ block: "start" });
    }
    window.addEventListener("afterprint", back);
    window.print();
  });
})();
