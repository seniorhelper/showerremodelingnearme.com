/* Shower remodel planner: saves in this browser only, sends nothing. */
(function () {
  "use strict";
  var KEY = "shower-plan-v1", $ = function (id) { return document.getElementById(id); };
  var fields = [].slice.call(document.querySelectorAll("[data-save]"));
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); }
  function work(d, n) { var x = d; while (n > 0) { x = add(x, 1); if (x.getDay() % 6) { n--; } } return x; }
  function show(d) { return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12); }

  /* defaults: a Monday about six weeks out */
  function defaults() {
    var d = add(today(), 42); while (d.getDay() !== 1) { d = add(d, 1); }
    $("demo").value = iso(d);
  }
  function save() {
    var o = {}; fields.forEach(function (f) { o[f.dataset.save] = f.type === "checkbox" ? f.checked : f.value; });
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private mode: still works, just not saved */ }
  }
  function load() {
    var o; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { o = null; }
    if (!o || typeof o !== "object") { return; }
    fields.forEach(function (f) {
      var v = o[f.dataset.save];
      if (f.type === "checkbox") { f.checked = v === true; } else if (typeof v === "string") { f.value = v; if (f.tagName === "SELECT" && f.selectedIndex < 0) { f.selectedIndex = 0; } }
    });
  }

  function dates() {
    var out = $("dout"), m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($("demo").value), msg = [];
    ["lead", "permit", "people"].forEach(function (k) {
      var x = $(k), n = x.valueAsNumber, no = !(n >= +x.min && n <= +x.max); x.setAttribute("aria-invalid", no ? "true" : "false");
      if (no) { msg.push(k === "people" ? "People: 0 to 20." : (k === "lead" ? "Delivery" : "Permit") + " time: 0 to 52 weeks."); }
    });
    if (!m || +m[1] < 2020 || +m[1] > 2100) { msg.unshift("Pick a demolition day."); }
    if (msg.length) { out.textContent = msg.join(" "); return; }
    var D = new Date(+m[1], m[2] - 1, +m[3], 12), tile = $("type").value === "tile", cust = $("gl").value === "custom";
    var wait = Math.ceil(Math.max($("lead").valueAsNumber, $("permit").valueAsNumber) * 7);
    var order = add(D, -(wait + 7)), decide = add(order, -7), now = today();
    var walls = work(D, tile ? 14 : 1), use = add(walls, tile ? 7 : 1), glass = work(walls, 13);
    var wk = Math.round((use - D) / 864e5), ppl = Math.round($("people").valueAsNumber);
    var L = [[decide, "All twelve decisions made"], [order, "Everything ordered, permit or board request filed"], [add(D, -7), "Deliveries checked and boxes opened. No base or valve, no demolition"], [D, "Demolition. Take the open-wall photos"], [walls, tile ? "Tile set and grouted, at the slow end" : "Walls and fixtures in, at the slow end of 1 to 2 days"]];
    if (tile) { L.push([use, "First shower, if your grout needs 7 days"]); } else { L.push([use, "First shower. Follow the sealant label"]); }
    if (cust) { L.push([glass, "Custom glass fitted, allowing 3 business days to measure and 10 to make"]); }
    L.push([work(cust && glass > use ? glass : use, 2), "Final checklist, then final payment"]);
    var h = '<span class="big">Plan on ' + wk + (wk === 1 ? " day" : " days") + " without this shower</span>";
    if (cust) { h += "Longer if you won&rsquo;t use it with a temporary curtain. "; }
    if (ppl > 0) { h += "Once a day for " + ppl + (ppl === 1 ? " person" : " people") + ", that&rsquo;s " + wk * ppl + " showers to take somewhere else. "; }
    if (decide < now) { h += "<p><b>" + (D < now ? "That demolition day has passed." : "This is tight. Your decision date has already passed, so push the start back or choose items that are in stock.") + "</b></p>"; }
    if (D.getDay() % 6 === 0) { h += "<p>That day is a weekend. Check your crew, city or building allows it.</p>"; }
    h += '<ul class="dates">' + L.map(function (x) { return "<li><b>" + show(x[0]) + "</b><span>" + x[1] + "</span></li>"; }).join("") + "</ul>";
    out.innerHTML = h;
  }

  function cash(f) {
    var s = f.value.replace(/[$,\s]/g, ""), ok = s === "" || /^\d{1,8}(\.\d{0,2})?$/.test(s);
    f.setAttribute("aria-invalid", ok ? "false" : "true"); return ok ? (s === "" ? 0 : parseFloat(s)) : NaN;
  }
  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function money() {
    var out = $("mout"), q = 0, a = 0, c = $("cont").valueAsNumber;
    document.querySelectorAll(".bud .q").forEach(function (f) { q += cash(f); });
    document.querySelectorAll(".bud .a").forEach(function (f) { a += cash(f); });
    if (isNaN(q) || isNaN(a) || !(c >= 0 && c <= 100)) { out.textContent = "Use plain dollar amounts like 1,250 and a percentage from 0 to 100."; return; }
    if (!q && !a) { out.textContent = "Type your quotes to see the real total to plan for."; return; }
    var r = q * c / 100, left = q + r - a, h = '<span class="big">Plan for ' + usd(q + r) + "</span> " + usd(q) + " quoted plus " + usd(r) + " set aside. ";
    if (a) { h += "Paid so far: " + usd(a) + ". " + (left >= 0 ? usd(left) + " left in the plan." : "<b>" + usd(-left) + " over the plan.</b> Stop and price the rest of the work before you approve more."); }
    if (q && c < 10) { h += " Under 10 percent leaves little room for a wet wall."; }
    out.innerHTML = h;
  }
  function all() { dates(); money(); }
  defaults(); load(); all();
  document.addEventListener("input", function (e) { if (e.target.dataset && e.target.dataset.save) { $("clearmsg").textContent = ""; save(); all(); } });
  document.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.save) { save(); all(); } });
  ["when", "money"].forEach(function (k) { $(k).addEventListener("submit", function (e) { e.preventDefault(); }); });
  $("printit").addEventListener("click", function () { window.print(); });
  $("clear").addEventListener("click", function () {
    if (!window.confirm("Clear every tick, date and number on this page?")) { return; }
    try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ }
    fields.forEach(function (f) { if (f.type === "checkbox") { f.checked = false; } else if (f.tagName === "SELECT") { f.selectedIndex = 0; } else { f.value = f.defaultValue; } });
    defaults(); all(); $("clearmsg").textContent = "Cleared.";
  });
})();
