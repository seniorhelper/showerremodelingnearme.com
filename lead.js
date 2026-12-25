/* Quote forms: each one posts to our own lead server, which saves the request and then alerts by email.
   Only a filled honeypot is ignored. Nothing is ever dropped silently: if sending fails the visitor is told. */
(function () {
  "use strict";
  var LEAD = "https://clients.eyetoad.com/lead/send.php", shown = Date.now();
  Array.prototype.forEach.call(document.querySelectorAll("form[data-lead]"), function (form) {
    var msg = form.querySelector(".msg"), btn = form.querySelector("button[type=submit]"), busy = false;
    var saved = null; try { saved = sessionStorage.getItem("srnm_pick"); } catch (e) { /* fine */ }
    var pick = form.querySelector("[name=shower_type]");
    if (saved && pick) { Array.prototype.forEach.call(pick.options, function (o) { if (o.text === saved) { o.selected = true; } }); }
    function say(t, bad) { msg.textContent = t; msg.className = bad ? "msg bad" : "msg ok"; msg.focus(); }
    function body() {
      var fd = new FormData(form), site = location.hostname.replace(/^www\./, ""), note = document.getElementById("consent-text");
      fd.delete("_honey");
      fd.append("site", site); fd.append("page", location.pathname.slice(0, 200)); fd.append("_t", String(shown));
      fd.append("_subject", (/[?&]leadtest=1\b/.test(location.search) ? "[TEST] " : "") + "New lead - " + site);
      if (note) { fd.append("consent_text", note.textContent.replace(/\s+/g, " ").trim()); }
      fd.append("consent_at", new Date().toISOString());
      return fd;
    }
    function post() {
      return fetch(LEAD, { method: "POST", body: body(), headers: { "Accept": "application/json" }, credentials: "omit" }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { if (r.ok && j && j.ok) { return j; } throw new Error("status " + r.status); });
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) { return; }
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (String(new FormData(form).get("_honey") || "").trim()) { return; }
      busy = true; btn.disabled = true; btn.textContent = "Sending..."; msg.textContent = "";
      post().catch(function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(post); })
        .then(function () { location.href = "/thank-you/"; })
        .catch(function () { busy = false; btn.disabled = false; btn.textContent = "Try again"; say("Sorry, that did not go through and nothing was sent. Tap Try again, or call 1-888-779-2284 and we will take it by phone.", true); });
    });
  });
})();
