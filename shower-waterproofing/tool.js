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
  ["f-p", "f-c"].forEach(function (id) {
    for (var i = 0; i <= 16; i++) { var o = document.createElement("option"); o.value = i / 16; o.textContent = i ? inch(i / 16) + " inch" : "None I can see"; $(id).appendChild(o); }
  });
  live("flood-form", function () {
    var w = num("f-w"), d = num("f-d"), h = num("f-h"), p = +$("f-p").value, c = +$("f-c").value;
    if (!(w > 0 && d > 0)) { show("flood-out", "", "Enter the floor size."); return; }
    var gal = w * d * 2 / 231, fill = "To fill 2 inches deep: about " + gal.toFixed(1) + " gallons, or " + Math.round(gal * 8.34) + " pounds of water. The slope adds a little.";
    var net = p - c, lost = w * d * net / 231;
    if (!(h > 0)) { show("flood-out", "Test not started", fill); return; }
    if (net > 0) { show("flood-out", "Water is going somewhere: about " + lost.toFixed(1) + " gallons", ["The floor fell " + inch(net) + " inch more than the cup. Check the test plug first, refill, and run it again. If it falls again, find the leak before any tile goes on.", fill]); return; }
    if (h < 0.25) { show("flood-out", "Too short to count", ["The model code's minimum is 15 minutes, and your membrane's manual may ask for a full day.", fill]); return; }
    show("flood-out", h < 24 ? "Nothing lost so far" : "No loss you can measure", [h < 24 ? "You've held it " + h + " hours. That meets the model code's 15 minutes. Many membrane makers want longer, so check the manual before you drain it." : "The floor fell no more than the cup. Look below with a flashlight, take the second photo, then drain it.", fill]);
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
