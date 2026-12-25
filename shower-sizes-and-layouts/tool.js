/* Shower size planner: runs in the browser, sends nothing. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("plan"); if (!form) { return; }

  /* "59 1/2", 5', 5'6 1/2", "5 ft 6 in", 60.25 -> inches, or NaN */
  function inches(raw) {
    var s = String(raw).toLowerCase().replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d\u2033]/g, '"')
      .replace(/\u00bd/g, " 1/2").replace(/\u00bc/g, " 1/4").replace(/\u00be/g, " 3/4")
      .replace(/feet|foot|ft\.?/g, "'").replace(/inches|inch|in\.?/g, '"').replace(/''/g, '"').trim();
    function num(t) {
      t = t.trim(); if (t === "") { return 0; }
      var m = /^(\d+(?:\.\d+)?|\.\d+)?(?:(?:^|[\s-]+)(\d+)\/(\d+))?$/.exec(t);
      if (!m || (m[1] === undefined && m[2] === undefined) || m[3] === "0") { return NaN; }
      return (m[1] ? parseFloat(m[1]) : 0) + (m[2] ? m[2] / m[3] : 0);
    }
    if (s === "") { return NaN; }
    var p = s.split("'");
    if (p.length > 2) { return NaN; }
    if (p.length === 2) { return p[0].trim() === "" ? NaN : num(p[0]) * 12 + num(p[1].replace(/"$/, "")); }
    return num(s.replace(/"$/, ""));
  }
  /* round down to an eighth so nothing is flattered */
  function fr(n) {
    var e = Math.floor(n * 8 + 1e-6), w = Math.floor(e / 8), r = e % 8;
    return (w || !r ? w : "") + (r ? (w ? " " : "") + ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"][r] : "");
  }
  var BASES = [[32, 32], [36, 32], [36, 36], [42, 36], [42, 42], [48, 32], [48, 34], [48, 36], [48, 48], [54, 36], [60, 30], [60, 32], [60, 34], [60, 36], [60, 42], [72, 36], [72, 42]];
  var LIM = { w: [24, 144, "Width"], d: [24, 96, "Depth"], curb: [0, 8, "Curb width"], c: [48, 180, "Ceiling height"], f: [0, 240, "Open floor in front"] };

  function read() {
    var v = {}, err = [];
    Object.keys(LIM).forEach(function (k) {
      var n = inches($(k).value), L = LIM[k], bad = !(n >= L[0] && n <= L[1]);
      $(k).setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) { err.push(L[2] + " should be between " + L[0] + " and " + L[1] + " inches."); }
      v[k] = n;
    });
    return { v: v, err: err };
  }

  function solve(v, basis, seat) {
    var r = {}, bench = seat === "15" ? 15 : 0;
    r.iw = v.w - 2 * basis; r.id = v.d - basis - v.curb / 2; r.bench = bench;
    r.sw = r.iw - bench; r.area = r.sw * r.id; r.min = Math.min(r.sw, r.id);
    r.irc = r.min >= 30 && r.area >= 900 ? "yes" : (r.min >= 25 && r.area >= 1300 ? "ex" : "no");
    var big = Math.max(v.w, v.d) >= 60 && Math.min(v.w, v.d) >= 30;
    r.upc = r.min >= 30 && r.area >= 1024 ? "yes" : (big && !bench ? "ex" : "no");
    var o = r.iw;
    /* hinged */
    var leaf = o <= 36 ? o : 28;
    if (v.f < leaf && v.f >= 24 && o >= 30) { leaf = 24; }
    r.leaf = leaf; r.hinged = leaf - 1 >= 22 && v.f >= leaf;
    r.slide = o / 2 - 2; r.slider = r.slide >= 22;
    r.panel = Math.min(o - 22, 60); r.panelOk = r.panel >= 22;
    r.bases = BASES.filter(function (b) { return b[0] <= v.w + 0.01 && b[1] <= v.d + 0.01; })
      .sort(function (a, b) { return b[0] * b[1] - a[0] * a[1]; }).slice(0, 3);
    return r;
  }

  function draw(v, basis, r, door) {
    var F = Math.max(24, Math.min(v.f, 60)), W = 640, pad = 14, T = 4;
    var k = Math.min((W - 2 * pad) / (v.w + 2 * T), 9), x0 = (W - v.w * k) / 2, y0 = pad + T * k;
    var X = function (n) { return (x0 + n * k).toFixed(1); }, Y = function (n) { return (y0 + n * k).toFixed(1); }, L = function (n) { return (n * k).toFixed(1); };
    var H = y0 + (v.d + F) * k + 46, s = "", b = basis, front = v.d;
    s += '<rect x="' + X(-T) + '" y="' + Y(-T) + '" width="' + L(v.w + 2 * T) + '" height="' + L(v.d + T) + '" fill="#8fa9b2"/>';
    s += '<rect x="' + X(0) + '" y="' + Y(0) + '" width="' + L(v.w) + '" height="' + L(v.d + 0.1) + '" fill="#c9dfe4"/>';
    s += '<rect x="' + X(b) + '" y="' + Y(b) + '" width="' + L(r.iw) + '" height="' + L(v.d - b) + '" fill="#d3f0f4"/>';
    if (v.curb > 0) { s += '<rect x="' + X(b) + '" y="' + Y(v.d - v.curb) + '" width="' + L(r.iw) + '" height="' + L(v.curb) + '" fill="#fff" stroke="#07485a" stroke-width="1.5"/>'; }
    /* floor in front */
    s += '<rect x="' + X(0) + '" y="' + Y(front) + '" width="' + L(v.w) + '" height="' + L(F) + '" fill="#f6fbfc"/>';
    s += '<path d="M' + X(0) + " " + Y(front + 24) + "H" + X(v.w) + '" stroke="#b45309" stroke-width="2" stroke-dasharray="8 7"/>';
    if (v.f < 24) { s += '<rect x="' + X(0) + '" y="' + Y(front + v.f) + '" width="' + L(v.w) + '" height="' + L(F - v.f) + '" fill="#f3c9c4"/>'; }
    if (r.bench) { s += '<rect x="' + X(b) + '" y="' + Y(b) + '" width="' + L(r.bench) + '" height="' + L(v.d - b - v.curb) + '" fill="#7fc9d3" stroke="#07485a" stroke-width="1.5"/>'; }
    var cx = b + r.bench + r.sw / 2, cy = b + r.id / 2;
    s += '<circle cx="' + X(cx) + '" cy="' + Y(cy) + '" r="' + L(15) + '" fill="none" stroke="#07485a" stroke-width="2" stroke-dasharray="6 5"/>';
    /* person from above: shoulders, raised forearms, head set forward */
    s += '<g fill="#0b7285"><rect x="' + X(cx - 10) + '" y="' + Y(cy - 1.5) + '" width="' + L(20) + '" height="' + L(7) + '" rx="' + L(3.5) + '" opacity=".6"/>' +
      '<path d="M' + X(cx - 8.5) + " " + Y(cy + 1) + "L" + X(cx - 5.5) + " " + Y(cy - 8) + "M" + X(cx + 8.5) + " " + Y(cy + 1) + "L" + X(cx + 5.5) + " " + Y(cy - 8) + '" stroke="#0b7285" stroke-width="' + L(2.6) + '" stroke-linecap="round" opacity=".6"/></g>' +
      '<ellipse cx="' + X(cx) + '" cy="' + Y(cy - 0.5) + '" rx="' + L(3) + '" ry="' + L(3.8) + '" fill="#07485a"/>';
    /* entry */
    var gy = v.d - v.curb / 2, g = 'stroke="#0b7285" stroke-width="5" fill="none"', right = b + r.iw;
    if (door === "hinged") {
      var hx = right, lx = hx - r.leaf;
      if (lx > b + 0.5) { s += '<path d="M' + X(b) + " " + Y(gy) + "H" + X(lx) + '" ' + g + "/>"; }
      s += '<path d="M' + X(hx) + " " + Y(gy) + "V" + Y(gy + r.leaf) + '" ' + g + "/>";
      s += '<path d="M' + X(lx) + " " + Y(gy) + "A" + L(r.leaf) + " " + L(r.leaf) + " 0 0 0 " + X(hx) + " " + Y(gy + r.leaf) + '" fill="none" stroke="' + (r.hinged ? "#0b7285" : "#b42318") + '" stroke-width="2.5" stroke-dasharray="7 5"/>';
    } else if (door === "slider") {
      s += '<path d="M' + X(b) + " " + Y(gy - 0.6) + "h" + L(r.iw / 2 + 1) + "M" + X(b + r.iw / 2 - 1) + " " + Y(gy + 0.6) + "H" + X(right) + '" ' + g + "/>";
    } else if (door === "panel") {
      if (r.panelOk) { s += '<path d="M' + X(b) + " " + Y(gy) + "h" + L(r.panel) + '" ' + g + "/>"; }
    } else {
      var q = "M" + X(b) + " " + Y(gy), i, n = 12;
      for (i = 0; i < n; i++) { q += "q" + L(r.iw / n / 2) + " " + (i % 2 ? 12 : -12) + " " + L(r.iw / n) + " 0"; }
      s += '<path d="' + q + '" stroke="#0b7285" stroke-width="3.5" fill="none"/>';
    }
    var t = 'font-family="Archivo,system-ui,sans-serif" font-size="22" font-weight="700" fill="#0c2430" text-anchor="middle"';
    s += '<text x="' + W / 2 + '" y="' + (H - 14).toFixed(1) + '" ' + t + ">" + fr(r.iw) + " in wide inside, " + fr(r.id) + " in deep</text>";
    if (F * k > 60) { s += '<text x="' + X(b + 1) + '" y="' + (parseFloat(Y(front + 24)) - 8).toFixed(1) + '" ' + t.replace("middle", "start").replace("22", "19") + ">24 in clear floor</text>"; }
    var svg = $("top"); svg.setAttribute("viewBox", "0 0 " + W + " " + H.toFixed(0)); svg.innerHTML = s;
    svg.setAttribute("aria-label", "Top view to scale: shower " + fr(r.iw) + " inches wide and " + fr(r.id) + " inches deep inside, with " + fr(v.f) + " inches of open floor in front.");
    $("draw").hidden = false;
  }

  function row(name, ok, text) {
    var c = ok === "yes" ? "#1d6b3a" : ok === "no" ? "#b42318" : "#8a4b00", w = ok === "yes" ? "Pass" : ok === "no" ? "Short" : "Check";
    return '<tr><th scope="row">' + name + '</th><td><b style="color:' + c + '">' + w + "</b></td><td>" + text + "</td></tr>";
  }
  function update() {
    var a = read(), v = a.v, out = $("out");
    if (a.err.length) {
      out.textContent = a.err.join(" "); $("draw").hidden = true; $("checks").innerHTML = ""; return;
    }
    var basis = parseFloat($("basis").value), seat = $("seat").value, r = solve(v, basis, seat), h = "";
    if (r.irc === "no") {
      var why = r.min < 25 || (r.min < 30 && r.area < 1300) ? "The short side is " + fr(r.min) + " inches." : "The area is " + Math.floor(r.area) + " square inches.";
      out.innerHTML = '<span class="big">Too small for the model code</span> ' + why + " The IRC wants 30 inches and 900 square inches, or 25 inches if you reach 1,300. " + (r.bench ? "Try it without the built-in bench. " : "") + "An existing shower this size may be allowed to stay: ask your building department.";
    } else {
      out.innerHTML = '<span class="big">' + fr(r.sw) + " x " + fr(r.id) + ' inches inside</span> Measured to the middle of the curb. ' + (r.irc === "ex" ? "Under 30 inches on one side, but the area is big enough for the IRC&rsquo;s 25-inch exception." : r.min >= 36 ? "Meets the IRC size rule and NKBA&rsquo;s 36-inch comfort size." : "Meets the IRC size rule. Comfortable starts around 36 inches.");
    }
    h += '<div class="tablewrap" tabindex="0" role="region" aria-label="Checks for your shower"><table><caption>Your checks</caption><thead><tr><th scope="col">Check</th><th scope="col">Result</th><th scope="col">Detail</th></tr></thead><tbody>';
    h += row("IRC size", r.irc === "ex" ? "yes" : r.irc, Math.floor(r.area) + " sq in, short side " + fr(r.min) + " in");
    h += row("UPC-style size", r.upc === "no" ? "no" : "yes", r.upc === "ex" ? "Relies on the 30 by 60 base exception" : "Needs 1,024 sq in and a 30 in circle");
    h += row("Ceiling", v.c >= 80 ? "yes" : "no", v.c >= 80 ? "80 in needed at the showerhead" + (v.c < 84 ? ". Close, so measure up from the new shower floor" : "") : "You have " + fr(v.c) + " in, 80 needed. Minnesota, for one, allows 76 in some existing basements");
    h += row("Floor in front", v.f >= 24 ? "yes" : "no", fr(v.f) + " in. Code 24, NKBA recommends 30");
    h += row("Hinged door", r.hinged ? "yes" : "no", r.leaf - 1 < 22 ? "Opening too narrow for a 22 in way in" : (r.hinged ? "A " + fr(r.leaf) + " in door clears" + (r.iw > r.leaf + 0.5 ? ", with fixed glass beside it" : "") : "A " + fr(r.leaf) + " in door needs " + fr(r.leaf) + " in of open floor"));
    h += row("Sliding door", r.slider ? "yes" : "no", "Leaves about " + fr(Math.max(0, r.slide)) + " in to walk through. No swing");
    if (r.panelOk) {
      h += row("Fixed panel, no door", r.panel >= r.iw * 0.6 ? "yes" : "ex", "Panel up to " + fr(r.panel) + " in keeps a 22 in way in" + (r.panel < r.iw * 2 / 3 ? ". Glass sellers like two thirds of the opening, " + fr(r.iw * 2 / 3) + " in, so expect some splash by the entry" : ""));
    } else { h += row("Fixed panel, no door", "no", "Not enough width for useful glass plus a 22 in way in"); }
    h += "</tbody></table></div>";
    h += "<p><b>Stock bases that fit:</b> " + (r.bases.length ? r.bases.map(function (b) { return b[0] + " x " + b[1]; }).join(", ") + (basis === 0 ? ". You measured finished walls, so the space between studs is wider and a bigger base may fit after tear-out." : ". Sizes are nominal: match the maker&rsquo;s rough opening and drain position.") : "none of the common sizes. Plan on a tiled floor or a base cut to order.") + "</p>";
    $("checks").innerHTML = h;
    draw(v, basis, r, $("door").value);
  }
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
  $("printit").addEventListener("click", function () { window.print(); });
  update();
})();
