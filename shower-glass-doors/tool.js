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
  ["p-lg", "p-rg"].forEach(function (id) {
    for (var i = 0; i <= 16; i++) { var o = document.createElement("option"); o.value = i / 16; o.textContent = i ? inch(i / 16) + " inch" : "None"; $(id).appendChild(o); }
  });
  $("p-lg").value = "0.25";
  live("plumb-form", function () {
    var l = num("p-l"), h = num("p-h"), w = num("p-w"), a = num("p-a");
    if (!(l > 0 && h > 0 && w > 0 && a >= 0)) { show("plumb-out", "", "Fill in the level length, door height, width and the maker's limit."); return; }
    var L = +$("p-lg").value * h / l, R = +$("p-rg").value * h / l, top = w + L * +$("p-ld").value + R * +$("p-rd").value, m = Math.max(L, R);
    var t = [];
    if (m === 0) { t.push("Both walls read plumb. Check again with the level flipped end for end, in case the level is the one that's off."); }
    else if (m < a - 0.001) { t.push("Inside the " + inch(a) + " inch limit you entered. Confirm the guide says so for this exact model."); }
    else if (m < a + 0.001) { t.push("That's right at the limit. If the guide says \"less than\", it doesn't pass."); }
    else { t.push("Over the " + inch(a) + " inch limit you entered. Look at a framed door, custom-cut glass, a filler, or straightening the wall."); }
    t.push("Left wall " + inch(L) + ", right wall " + inch(R) + ". Opening: " + inch(w) + " at the bottom, about " + inch(top) + " at the top. Order from the narrowest.");
    show("plumb-out", m ? inch(m) + unit(m) + " out over the door's height" : "Plumb, as far as the level can tell", t);
  });
  function set(id, a) { for (var k in a) { $(id).setAttribute(k, a[k]); } }
  live("swing-form", function () {
    var w = num("w-w"), x = num("w-x"), y = num("w-y");
    if (!(w > 0 && x >= 0 && y >= 0)) { show("swing-out", "", "Enter the door width and both distances."); return; }
    var k = Math.min(4, 150 / Math.max(w, y, 1), 200 / Math.max(x, 1)), r = w * k, d = Math.sqrt(x * x + y * y), s = d - w, t = [];
    set("ws-arc", { d: "M40 40H" + (40 + r) + "A" + r + " " + r + " 0 0 1 40 " + (40 + r) + "Z" });
    set("ws-ob", { x: 40 + x * k, y: 40 + y * k, width: Math.max(20, Math.min(70, 326 - 40 - x * k)), height: 34, fill: s <= 0 ? "#b42318" : "#46606b" });
    if (w < 22) { t.push("The door is under 22 inches, so check the clear opening with your building department first."); }
    else if (w < 24) { t.push("Hinges and stops eat into a door this size. Check that at least 22 clear inches remain."); }
    t.push("Hinge to obstacle: " + inch(d) + " inches. Door: " + inch(w) + ".");
    if (s > 0 && s < 2) { t.push("Tight. The handle or a towel may still touch."); }
    if (s <= 0) { t.push("Hinge it on the other side, use a narrower door with a fixed panel, or slide it."); }
    show("swing-out", s > 0 ? "Clears by " + inch(s) + unit(s) : "It hits", t);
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
