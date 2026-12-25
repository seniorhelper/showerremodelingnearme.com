/* Hero: two renders of one shower, taken from the same camera. Water is simulated live, and wherever it
   runs the old render gives way to the new one. After the first rinse the visitor holds the hand shower. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero"); if (!hero) { return; }
  var stage = hero.querySelector(".stage"), still = stage.querySelector("img"), cv = stage.querySelector("canvas");
  var hint = hero.querySelector(".hint"), again = hero.querySelector(".again");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
  /* cameras: distance, position x z, view width at the opening, centre x z, aspect */
  var DESK = { k: "desk", d: 4.3, cx: -0.55, cz: 1.25, w: 4.40, mx: -0.72, mz: 1.02, a: 2.0, mw: 512, mh: 256, ay: 1 };
  var PHONE = { k: "phone", d: 4.3, cx: -0.05, cz: 1.30, w: 2.10, mx: 0.03, mz: 1.12, a: 0.6, mw: 240, mh: 400, ay: 0.5 };
  var cam = null, gl, pic, wat, buf, count = 0, tex = {}, W = 0, H = 0, dpr = 1, fit = [1, 1, 0, 0];
  var M, F, mc, fc, dot, runs = [], grid, gw = 32, gh = 20, wet = 0, t0 = 0, last = 0, raf = 0, seen = true, ready = false, T = 0;
  var hold = null, touched = 0, state = "rinse", jet = 0, slow = 0, frames = 0, drops = 1, head = 0;

  function project(x, y, z) { var q = y + cam.d; return [0.5 + ((x - cam.cx) * cam.d / q - (cam.mx - cam.cx)) / cam.w, 0.5 - ((z - cam.cz) * cam.d / q - (cam.mz - cam.cz)) / (cam.w / cam.a)]; }

  var VQ = "attribute vec2 p;varying vec2 v;uniform vec4 fit;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5)*fit.xy+fit.zw;gl_Position=vec4(p,0.,1.);}";
  var FQ = "precision highp float;varying vec2 v;uniform sampler2D o,n,m,f;uniform vec2 px;uniform float t,asp,steam;uniform vec2 hd;" +
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float ns(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}" +
    "float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}" +
    "float W(vec2 u){return max(0.,texture2D(f,u).r-.05);}" +
    "void main(){float w=W(v);vec2 g=vec2(W(v+vec2(px.x,0.))-W(v-vec2(px.x,0.)),W(v+vec2(0.,px.y))-W(v-vec2(0.,px.y)));" +
    "float rip=ns(vec2(v.x*asp*95.,v.y*26.-t*7.))-.5;g+=vec2(rip,rip*.3)*w*.22;" +
    "vec2 u=v-g*vec2(.0045/asp,.0045);float mm=texture2D(m,v).r+(ns(vec2(v.x*asp*120.,v.y*20.))-.5)*.30+(ns(vec2(v.x*asp*34.,v.y*7.))-.5)*.26;float r=smoothstep(.42,.52,mm);" +
    "vec3 a=texture2D(o,u).rgb,b=texture2D(n,u).rgb;vec3 c=mix(a,b,r);" +
    "float e=smoothstep(.34,.45,mm)*(1.-smoothstep(.50,.60,mm));float live=smoothstep(.02,.3,w);c*=1.-.30*e*(.35+.65*live);" +
    "float s=pow(clamp(dot(normalize(vec3(-g*3.4,.42)),normalize(vec3(-.45,-.62,.66))),0.,1.),26.);c+=vec3(1.,.97,.92)*s*live*(.18+.42*e);" +
    "c+=vec3(.10,.11,.11)*e*live;" +
    "vec2 q=vec2(v.x*asp,v.y);float d=length((q-vec2(hd.x*asp,hd.y+.30))*vec2(1.25,.95));float st=fb(vec2(q.x*2.6+sin(t*.11)*.3,q.y*2.1+t*.16)+fb(q*3.1+t*.07));" +
    "c=mix(c,vec3(.96,.955,.94),steam*smoothstep(.36,.80,st)*smoothstep(.80,.05,d)*.55);" +
    "gl_FragColor=vec4(c,1.);}";
  /* s: random numbers, c: corner and kind. kind 0 falls from the head, 1 bounces off the floor, 2 leaves the hand shower */
  var VW = "attribute vec4 s;attribute vec3 c;uniform vec4 fit,cm;uniform vec3 ce;uniform float t,flow,head,jet;uniform vec2 res,tg,src;varying vec3 k;" +
    "vec2 P(vec3 p){float q=p.y+ce.z;return vec2(.5+((p.x-cm.x)*ce.z/q-(cm.z-cm.x))/ce.x,.5-((p.z-cm.y)*ce.z/q-(cm.w-cm.y))/(ce.x/ce.y));}" +
    "vec2 S(vec2 u){vec2 q=(u-fit.zw)/fit.xy;return vec2(q.x*2.-1.,1.-q.y*2.);}" +
    "void main(){float on=1.,al=.5,wd=1.;vec2 A,B;" +
    "if(c.z<.5){float T=.45+s.y*.02;float a=fract(t/T*.98+s.x*7.+s.w)*T;float R=mix(.030,.122,head)*sqrt(s.z);float an=s.w*6.2832*13.;vec3 o=vec3(.12+cos(an)*R,.44+sin(an)*R,mix(1.92,1.99,head));" +
    "vec3 vl=vec3(cos(an)*R*mix(3.6,.55,head)+(s.y-.5)*.10,sin(an)*R*1.2,-2.1);float b=max(0.,a-.0105);vec3 p=o+vl*a-vec3(0.,0.,4.9*a*a),q=o+vl*b-vec3(0.,0.,4.9*b*b);A=P(p);B=P(q);on=step(s.x,flow)*step(.03,p.z);al=.46+.40*s.y;wd=.0024+.0016*s.w;}" +
    "else if(c.z<1.5){float L=.16+.22*s.y;float a=fract(t/L+s.x*9.)*L;float an=s.w*6.2832*7.,R=mix(.10,.24,head)*sqrt(s.z);vec3 o=vec3(.12+cos(an)*R,.44+sin(an)*R*.8,.04);vec3 vl=vec3(cos(an*3.)*.75,sin(an*2.)*.5,.9+1.3*s.z);float b=max(0.,a-.010);" +
    "A=P(o+vl*a-vec3(0.,0.,4.9*a*a));B=P(o+vl*b-vec3(0.,0.,4.9*b*b));on=step(s.x,flow);al=.55*(1.-a/L);wd=.0026;}" +
    "else{float sp=.20+.05*s.y,a=fract(t/sp+s.x*11.);float an=s.w*6.2832*5.;vec2 j=vec2(cos(an),sin(an))*sqrt(s.z);vec2 o=src+j*vec2(.060/ce.y,.060),e=tg+j*vec2(.030/ce.y,.034);float b=max(0.,a-.11);" +
    "vec2 l=vec2(0.,-.10);A=mix(o,e,a)+l*a*(1.-a);B=mix(o,e,b)+l*b*(1.-b);on=step(s.x,jet)*step(.02,jet);al=.42;wd=mix(.0100,.0030,a);}" +
    "vec2 a=S(A),b=S(B);vec2 d=(a-b)*res;float ln=max(length(d),.001);d/=ln;vec2 nr=vec2(-d.y,d.x);float px=wd*(c.z>1.5?res.y/fit.y*.5:ce.z/(ce.z+.44)*res.x/fit.x/ce.x)*1.0;float w=max(px,.95);al*=min(1.,px/w+.25);" +
    "vec2 pos=mix(b,a,c.y*.5+.5)+(nr*c.x*w+d*c.y*w)/res*2.;k=vec3(c.x,c.y,al*on);gl_Position=on<.5?vec4(2.,2.,2.,1.):vec4(pos,0.,1.);}";
  var FW = "precision mediump float;varying vec3 k;void main(){float e=(1.-k.x*k.x)*smoothstep(-1.,.1,k.y)*(1.-smoothstep(.75,1.,k.y));vec3 c=mix(vec3(.30,.36,.38),vec3(1.),smoothstep(-.75,.05,k.x));gl_FragColor=vec4(c,1.)*e*k.z;}";

  function prog(v, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { throw new Error(gl.getShaderInfoLog(s)); } gl.attachShader(p, s); });
    gl.linkProgram(p); var o = { p: p, u: {} }, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name; o.u[a] = gl.getUniformLocation(p, a); } return o;
  }
  function texture(unit) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); return t; }
  function put(unit, im) { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function sheets() {
    M = canvas(cam.mw, cam.mh); F = canvas(cam.mw, cam.mh); mc = M.getContext("2d"); fc = F.getContext("2d");
    [mc, fc].forEach(function (c) { c.fillStyle = "#000"; c.fillRect(0, 0, cam.mw, cam.mh); c.globalCompositeOperation = "lighter"; });
    dot = canvas(64, 64); var g = dot.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.45, "rgba(255,255,255,.62)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    grid = new Uint8Array(gw * gh); wet = 0; runs.length = 0;
  }
  function run(x, y, r, v, l) { if (runs.length < 420) { runs.push({ x: x, y: y, r: r, v: v, l: l || 9, p: Math.random() * 6.3, q: 20 + Math.random() * 26 }); } }
  function stamp(x, y, r, am, af) {
    var h = cam.mh, w = cam.mw, X = x * w, Y = y * h, R = r * h;
    mc.globalAlpha = am; mc.drawImage(dot, X - R, Y - R * 1.3, R * 2, R * 2.6);
    fc.globalAlpha = af; fc.drawImage(dot, X - R * .62, Y - R * .9, R * 1.24, R * 1.8);
    var i = Math.floor(x * gw), j = Math.floor(y * gh); if (i >= 0 && j >= 0 && i < gw && j < gh && !grid[j * gw + i]) { grid[j * gw + i] = 1; wet++; }
  }
  function flowOver(dt, x0, x1, y, rate, r) { var n = rate * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); while (n--) { run(x0 + Math.random() * (x1 - x0), y + Math.random() * .03, r * (.6 + Math.random() * .9), .55 + Math.random() * .75); } }
  function ease(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }

  function sim(dt) {
    var hd = project(.12, .44, 1.99), l = project(-.8, 0, 2)[0], r = project(.8, 0, 2)[0], wide = cam.a > 1, k = 1;
    if (ready) {
      T += dt; head = ease(.35, .8, T);
      if (T > .35 && T < 1.1) { stamp(hd[0] + (Math.random() - .5) * .09 / cam.a, hd[1] - .03 + (Math.random() - .5) * .10, .05, .30, .10); }
      var edge = hd[0] + .055 / cam.a, bt = project(0, .86, 1.95)[1];
      if (T > .55 && T < 4.6) { var s = ease(.5, 2.0, T), a = hd[0] - (hd[0] - l) * s, b = hd[0] + (edge - hd[0]) * s; flowOver(dt, a, b, bt * (T < 1.3 ? 1 : .55), wide ? 190 : 210, wide ? .021 : .017); }
      if (T > 1.3 && T < 5.6) { var f = ease(1.3, 4.6, T); flowOver(dt, l - f * (l + .03), Math.min(l + .05, l - f * (l + .03) + .22), -.02, wide ? 190 : 50, wide ? .025 : .02); }
      if (T > 1.0 && T < 3.6) { flowOver(dt, wide ? l : -.02, edge, -.02, 80, .026); }
      if (T > 5.2 && state === "rinse") { state = "yours"; hint.classList.add("on"); }
      if (state === "yours" && !touched && T > 14) { state = "finish"; T = 14; }
      if (state === "finish") { var z = T - 14, ff = ease(0, 3.6, z); flowOver(dt, Math.max(-.02, edge - .1 + ff * (1 - edge) - .10), edge + ff * (1.04 - edge), -.02, wide ? 95 : 90, wide ? .036 : .028); if (z > 1) { flowOver(dt, -.02, 1.02, -.02, 60, .04); } if (z > 5.4) { done(); } }
      if (Math.random() < dt * 16) { run(l + Math.random() * (hd[0] + .12 / cam.a - l), bt + Math.random() * .2, .010 + Math.random() * .006, .35 + Math.random() * .4); }
      if (hold) {
        jet = Math.min(1, jet + dt * 7); hold.x += (hold.tx - hold.x) * Math.min(1, dt * 16); hold.y += (hold.ty - hold.y) * Math.min(1, dt * 16);
        for (k = 0; k < 5; k++) { var an = Math.random() * 6.3, q = Math.sqrt(Math.random()) * .062; stamp(hold.x + Math.cos(an) * q / cam.a, hold.y + Math.sin(an) * q, .046, .22, .16); }
        flowOver(dt, hold.x - .05 / cam.a, hold.x + .05 / cam.a, hold.y, 26, .024);
        if (performance.now() - hold.t > 1100 && !hold.down) { hold = null; }
      } else { jet = Math.max(0, jet - dt * 5); }
      if (state === "yours" && touched && wet > gw * gh * .93) { state = "finish"; T = 15; }
    }
    fc.globalCompositeOperation = "source-over"; fc.globalAlpha = Math.min(.5, dt * 3.4); fc.fillStyle = "#000"; fc.fillRect(0, 0, cam.mw, cam.mh); fc.globalCompositeOperation = "lighter";
    for (var i = runs.length - 1; i >= 0; i--) {
      var o = runs[i], hop = Math.max(1, Math.ceil(o.v * dt / (o.r * .8)));
      for (k = 0; k < hop; k++) { o.y += o.v * dt / hop; o.x += Math.sin(o.y * o.q + o.p) * .16 * o.v * dt / hop / cam.a * .55; stamp(o.x, o.y, o.r, .34, .30); }
      o.l -= dt; if (o.y > 1.06 || o.l < 0) { runs.splice(i, 1); }
    }
  }
  function done() { if (state === "clean") { return; } state = "clean"; mc.globalAlpha = 1; mc.fillStyle = "#fff"; mc.fillRect(0, 0, cam.mw, cam.mh); hint.classList.remove("on"); again.hidden = false; }

  function size() {
    var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) { return; }
    dpr = Math.min(slow ? 1 : 1.75, window.devicePixelRatio || 1); W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr);
    var ca = w / h, sx = 1, sy = 1; if (ca > cam.a) { sy = cam.a / ca; } else { sx = ca / cam.a; }
    fit = [sx, sy, (1 - sx) * (cam.a > 1 ? .45 : .5), (1 - sy) * cam.ay];
  }
  function draw(t) {
    gl.viewport(0, 0, W, H); put(2, M); put(3, F);
    gl.disable(gl.BLEND); gl.useProgram(pic.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf.q); gl.disableVertexAttribArray(1); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var u = pic.u, hd = project(.12, .44, 1.99); gl.uniform4fv(u.fit, fit); gl.uniform1i(u.o, 0); gl.uniform1i(u.n, 1); gl.uniform1i(u.m, 2); gl.uniform1i(u.f, 3); gl.uniform2f(u.px, 1.2 / cam.mw, 1.2 / cam.mh); gl.uniform1f(u.t, t % 900); gl.uniform1f(u.asp, cam.a); gl.uniform1f(u.steam, ease(1.5, 7, T)); gl.uniform2fv(u.hd, hd);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(wat.p); u = wat.u; gl.bindBuffer(gl.ARRAY_BUFFER, buf.w); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    var early = T < .35 ? .05 + .05 * Math.max(0, Math.sin(t * 9)) : .10 + .90 * ease(.35, 1.1, T);
    gl.uniform4fv(u.fit, fit); gl.uniform4f(u.cm, cam.cx, cam.cz, cam.mx, cam.mz); gl.uniform3f(u.ce, cam.w, cam.a, cam.d); gl.uniform1f(u.t, t % 600); gl.uniform1f(u.flow, early * drops); gl.uniform1f(u.head, head); gl.uniform1f(u.jet, jet); gl.uniform2f(u.res, W, H);
    var a = hold || draw.h || { x: .5, y: .5 }; if (hold) { draw.h = { x: hold.x, y: hold.y }; } gl.uniform2f(u.tg, a.x, a.y); gl.uniform2f(u.src, a.x + (.5 - (a.x - fit[2]) / fit[0]) * .30 * fit[0] + .05 / cam.a, fit[3] + fit[1] * 1.10);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  function frame(now) {
    raf = 0; if (!seen || document.hidden) { return; }
    var ms = now - last, dt = Math.min(.4, Math.max(.001, ms / 1000)), st = Math.ceil(dt / .034), i; last = now;
    if (ready && ms < 400) { frames++; if (ms > 34) { draw.bad = (draw.bad || 0) + 1; } if (frames === 45 && draw.bad > 24 && !slow) { slow = 1; drops = .55; size(); } }
    for (i = 0; i < st; i++) { sim(dt / st); } draw(now / 1000); if (!cv.classList.contains("on")) { cv.classList.add("on"); }
    raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && cam && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function load(src, f) { var i = new Image(); i.decoding = "async"; i.onload = function () { f(i); }; i.src = src; }

  function pick() {
    var want = matchMedia("(max-width:760px)").matches ? PHONE : DESK; if (want === cam) { size(); return; }
    cam = want; ready = false; T = 0; state = "rinse"; touched = 0; hold = null; head = 0; hint.classList.remove("on"); again.hidden = true; sheets(); size();
    load("/assets/img/shower-old-" + cam.k + ".webp", function (a) { if (cam !== want) { return; } put(0, a); put(1, a); go(); load("/assets/img/shower-new-" + want.k + ".webp", function (b) { if (cam !== want) { return; } put(1, b); ready = true; T = 0; }); });
  }
  function init() {
    gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: /[?&]shot\b/.test(location.search) });
    if (!gl) { fallback(); return; }
    try { pic = prog(VQ, FQ); wat = prog(VW, FW); } catch (e) { fallback(); return; }
    [pic, wat].forEach(function (p, i) { gl.bindAttribLocation(p.p, 0, i ? "s" : "p"); if (i) { gl.bindAttribLocation(p.p, 1, "c"); } gl.linkProgram(p.p); Object.keys(p.u).forEach(function (k) { p.u[k] = gl.getUniformLocation(p.p, k); }); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); [0, 1, 2, 3].forEach(texture);
    buf = { q: gl.createBuffer(), w: gl.createBuffer() };
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var small = innerWidth < 760, n = [small ? 1300 : 2000, 260, 260], d = [];
    n.forEach(function (m, k) { for (var i = 0; i < m; i++) { var s = [Math.random(), Math.random(), Math.random(), Math.random()]; [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) { d.push(s[0], s[1], s[2], s[3], q[0], q[1], k); }); } });
    count = d.length / 7; gl.bindBuffer(gl.ARRAY_BUFFER, buf.w); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    cv.addEventListener("webglcontextlost", function () { cv.classList.remove("on"); cam = null; fallback(); });
    pick(); addEventListener("resize", pick);
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (e) { seen = e[0].isIntersecting; go(); }, { threshold: .02 }).observe(hero); }
    document.addEventListener("visibilitychange", go);
    controls();
  }
  function fallback() { var p = still.closest("picture"); hint.hidden = true; if (p) { p.querySelectorAll("source").forEach(function (s) { s.srcset = s.getAttribute("data-mix") || s.srcset; }); } still.src = still.getAttribute("data-mix"); }

  function controls() {
    function at(e, down) {
      if (!cam || !ready || T < 1.2) { return; } var r = stage.getBoundingClientRect(), x = fit[2] + (e.clientX - r.left) / r.width * fit[0], y = fit[3] + (e.clientY - r.top) / r.height * fit[1];
      if (!hold) { hold = { x: x, y: y }; } hold.tx = x; hold.ty = y; hold.t = performance.now(); if (down !== undefined) { hold.down = down; } touched++; if (touched === 40) { hint.classList.remove("on"); }
    }
    var press = false;
    hero.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button")) { return; } press = true; at(e, true); });
    hero.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" ? e.target.closest("a,button") : !press) { return; } at(e); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { hero.addEventListener(n, function () { press = false; if (hold) { hold.down = false; hold.t = performance.now() - 700; } }); });
    again.addEventListener("click", function () { sheets(); T = 0; head = 0; state = "rinse"; touched = 0; hold = null; again.hidden = true; });
  }
  if (document.readyState === "complete") { init(); } else { addEventListener("DOMContentLoaded", init); }
})();
