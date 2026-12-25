/* Menu, shower chooser, and the email address (put together here so it never sits in the page source). */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");
  var b = document.querySelector(".menu"), n = document.getElementById("nav");
  if (b && n) {
    var set = function (o) { b.setAttribute("aria-expanded", o ? "true" : "false"); b.setAttribute("aria-label", o ? "Close menu" : "Open menu"); n.classList.toggle("open", o); };
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    n.addEventListener("click", function (e) { if (e.target.closest("a")) { set(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { set(false); b.focus(); } });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".em"), function (s) { var a = document.createElement("a"), m = [s.getAttribute("data-u"), s.getAttribute("data-d")].join(String.fromCharCode(64)); a.href = "mailto:" + m; a.textContent = m; s.replaceWith(a); });

  var box = document.getElementById("picker"); if (!box) { return; }
  var out = document.getElementById("pick-out"), img = out.querySelector("img"), cap = out.querySelector("figcaption");
  var name = out.querySelector(".pick-name"), why = out.querySelector(".pick-why"), ask = out.querySelector(".pick-ask"), go = out.querySelector(".pick-go"), use = out.querySelector(".pick-use");
  var P = JSON.parse(document.getElementById("picks").textContent);
  function show(k) {
    var p = P[k]; if (!p) { return; }
    Array.prototype.forEach.call(box.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-k") === k ? "true" : "false"); });
    img.src = "/assets/img/" + p.img + ".webp"; img.alt = p.alt; cap.textContent = p.cap; name.textContent = p.name; why.textContent = p.why; ask.textContent = p.ask; go.textContent = p.link; go.href = p.url; use.setAttribute("data-type", p.type);
  }
  box.addEventListener("click", function (e) { var x = e.target.closest("button[data-k]"); if (x) { show(x.getAttribute("data-k")); } });
  use.addEventListener("click", function () { var t = use.getAttribute("data-type"), s = document.getElementById("type"); try { sessionStorage.setItem("srnm_pick", t); } catch (e) { /* fine */ } if (s) { Array.prototype.forEach.call(s.options, function (o) { if (o.text === t) { o.selected = true; } }); } });
})();
