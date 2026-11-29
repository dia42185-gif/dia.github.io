/* ==========================================================================
   Scène 3D : la pile applicative.
   Chaque feuille est une couche d'une application web, de l'interface (haut)
   au réseau (bas) : maquette d'écran, code, tableau de données, conteneurs,
   graphe réseau. Des impulsions descendent le long des colonnes : ce sont
   les requêtes qui traversent la pile.

   Pilotage par le défilement : un état clé par section (KEYS) ; la position
   dans la page interpole l'écartement des couches, l'angle de vue et la
   couche mise en avant. Dans « Compétences », la couche active descend de
   l'interface au réseau au fil du défilement.
   Les couches viennent de data/content.js (SITE.stack). WebGL2 pur, sans
   bibliothèque.
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("scene");
  if (!canvas) return;
  var root = document.documentElement;
  var reduce = root.classList.contains("rm");

  var gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) { root.classList.add("no-webgl"); return; }

  var mobile = window.matchMedia("(max-width:720px)").matches;
  var STACK = (window.SITE && window.SITE.stack) || [];
  var N = Math.max(3, Math.min(7, STACK.length || 5));
  var HX = 2.3, HZ = 1.55;                       /* demi-dimensions d'une couche (unités monde) */

  /* ---------- Shaders des couches ---------- */
  var VS = "#version 300 es\n" +
    "in vec2 aPos; uniform mat4 uVP,uModel; uniform vec2 uHalf,uShift; out vec2 vUv;\n" +
    "void main(){ vUv=aPos; vec4 p=uVP*(uModel*vec4(aPos.x*uHalf.x,0.,aPos.y*uHalf.y,1.)); p.xy+=uShift*p.w; gl_Position=p; }";

  var FS = "#version 300 es\nprecision highp float;\n" +
    "in vec2 vUv; out vec4 o;\n" +
    "uniform vec2 uHalf; uniform int uType; uniform vec3 uTint; uniform float uAlpha,uGlow,uSeed;\n" +
    "float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n" +
    "float sdBox(vec2 p,vec2 c,vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }\n" +
    "float sdRound(vec2 p,vec2 h,float r){ vec2 d=abs(p)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }\n" +
    "float stroke(float d){ float w=fwidth(d); return 1.-smoothstep(0.,w*1.5,abs(d)); }\n" +
    "float fillm(float d){ float w=fwidth(d); return 1.-smoothstep(-w,w,d); }\n" +
    "float seg(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return stroke(length(pa-ba*h)); }\n" +
    /* 0 : maquette d'interface */
    "float pUI(vec2 p){ float k=0.;\n" +
    "  k=max(k,stroke(sdBox(p,vec2(0.,1.2),vec2(2.,.13))));\n" +
    "  k=max(k,fillm(sdBox(p,vec2(-1.78,1.2),vec2(.07,.05)))*.9);\n" +
    "  k=max(k,stroke(sdBox(p,vec2(-1.55,-.15),vec2(.4,.95))));\n" +
    "  for(int i=0;i<4;i++) k=max(k,fillm(sdBox(p,vec2(-1.62,.55-float(i)*.3),vec2(.2,.03)))*.75);\n" +
    "  k=max(k,stroke(sdBox(p,vec2(-.2,.45),vec2(.75,.42))));\n" +
    "  k=max(k,stroke(sdBox(p,vec2(1.3,.45),vec2(.55,.42))));\n" +
    "  k=max(k,stroke(sdBox(p,vec2(.55,-.65),vec2(1.3,.4))));\n" +
    "  k=max(k,fillm(sdBox(p,vec2(1.5,-.88),vec2(.26,.09)))*.95);\n" +
    "  return k; }\n" +
    /* 1 : lignes de code */
    "float pCode(vec2 p){ float k=0.;\n" +
    "  for(int r=0;r<11;r++){ float fr=float(r);\n" +
    "    float ind=floor(hash(vec2(fr,uSeed))*3.)*.28; float len=.35+hash(vec2(fr*3.1,7.7))*1.45;\n" +
    "    float y=1.15-fr*.215; float x0=-1.9+ind;\n" +
    "    float bright=.4+.55*step(.68,hash(vec2(fr,2.2)));\n" +
    "    k=max(k,fillm(sdBox(p,vec2(x0+len*.5,y),vec2(len*.5,.03)))*bright);\n" +
    "    k=max(k,fillm(sdBox(p,vec2(-2.03,y),vec2(.03,.022)))*.5); }\n" +
    "  return k; }\n" +
    /* 2 : table de données */
    "float pTable(vec2 p){ vec2 tc=vec2(0.,-.02),th=vec2(1.95,1.22); float d=sdBox(p,tc,th); float k=stroke(d); float in_=step(d,0.);\n" +
    "  vec2 cell=vec2(2.*th.x/4.,2.*th.y/7.); vec2 t=p-tc+th; vec2 u=t/cell;\n" +
    "  vec2 g=abs(fract(u+.5)-.5)*cell; k=max(k,min(stroke(g.x),1.)*in_*.55); k=max(k,stroke(g.y)*in_*.55);\n" +
    "  vec2 id=floor(u); float head=step(6.,id.y); float hi=step(.84,hash(id+uSeed))*(1.-head);\n" +
    "  k=max(k,(head*.3+hi*.4)*in_); return k; }\n" +
    /* 3 : conteneurs */
    "float pBox(vec2 p){ float cs=.62; vec2 id=floor(p/cs); vec2 q=p-(id+.5)*cs; float d=sdBox(q,vec2(0.),vec2(.2));\n" +
    "  float on=step(.58,hash(id+uSeed)); float k=mix(stroke(d)*.6,fillm(d)*.5+stroke(d),on);\n" +
    "  float m=step(abs(p.x),HXX-.3)*step(abs(p.y),HZZ-.3); return k*m; }\n" +
    /* 4 : graphe réseau */
    "vec2 node(vec2 c){ return (c+.2+.6*vec2(hash(c),hash(c+9.1)))*.8; }\n" +
    "float pNet(vec2 p){ vec2 base=floor(p/.8); float k=0.;\n" +
    "  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=base+vec2(float(i),float(j)); vec2 n0=node(c);\n" +
    "    k=max(k,fillm(length(p-n0)-.045));\n" +
    "    if(hash(c+3.3)>.25) k=max(k,seg(p,n0,node(c+vec2(1,0)))*.6);\n" +
    "    if(hash(c+5.5)>.25) k=max(k,seg(p,n0,node(c+vec2(0,1)))*.6); }\n" +
    "  float m=step(abs(p.x),HXX-.25)*step(abs(p.y),HZZ-.25); return k*m; }\n" +
    "void main(){\n" +
    "  vec2 p=vUv*uHalf;\n" +
    "  float dO=sdRound(p,uHalf,.14);\n" +
    "  float inside=fillm(dO), edge=stroke(dO), inner=stroke(sdRound(p,uHalf-.12,.08))*.3*inside;\n" +
    "  float ink=0.;\n" +
    "  if(uType==0) ink=pUI(p); else if(uType==1) ink=pCode(p); else if(uType==2) ink=pTable(p); else if(uType==3) ink=pBox(p); else ink=pNet(p);\n" +
    "  vec2 g=abs(fract(p*5.+.5)-.5); float grid=(1.-smoothstep(0.,fwidth(p.x*5.)*1.3,min(g.x,g.y)))*.05*inside;\n" +
    "  float lit=.72+.38*smoothstep(-1.2,1.2,vUv.x-vUv.y);\n" +
    "  float aFill=inside*(.36+.22*uGlow), aEdge=edge*(.7+.3*uGlow), aInk=ink*inside*(.5+.45*uGlow);\n" +
    "  vec3 lineCol=vec3(.77,.91,.54); vec3 inkCol=mix(vec3(.55,.8,.47),lineCol,uGlow);\n" +
    "  float a=clamp(aFill+aEdge+inner+aInk+grid,0.,1.)*uAlpha;\n" +
    "  vec3 rgb=(uTint*lit*aFill+lineCol*(aEdge+inner+grid)+inkCol*aInk)*uAlpha;\n" +
    "  o=vec4(min(rgb,vec3(a)),a);\n" +
    "}";
  FS = FS.replace(/HXX/g, HX.toFixed(2)).replace(/HZZ/g, HZ.toFixed(2));

  /* ---------- Shaders des colonnes et impulsions ---------- */
  var VS2 = "#version 300 es\nin vec3 aP; uniform mat4 uVP; uniform vec2 uShift; uniform float uPt;\n" +
    "void main(){ vec4 p=uVP*vec4(aP,1.); p.xy+=uShift*p.w; gl_Position=p; gl_PointSize=uPt; }";
  var FS2 = "#version 300 es\nprecision mediump float; uniform vec4 uCol; uniform int uPoint; out vec4 o;\n" +
    "void main(){ float a=1.; if(uPoint==1){ a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5)); } o=vec4(uCol.rgb*uCol.a*a,uCol.a*a); }";

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function program(v, f) {
    var a = compile(gl.VERTEX_SHADER, v), b = compile(gl.FRAGMENT_SHADER, f);
    if (!a || !b) return null;
    var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }
  var P1 = program(VS, FS), P2 = program(VS2, FS2);
  if (!P1 || !P2) { root.classList.add("no-webgl"); return; }

  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var dyn = gl.createBuffer();

  function locs(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
  var U1 = locs(P1, ["uVP", "uModel", "uHalf", "uShift", "uType", "uTint", "uAlpha", "uGlow", "uSeed"]);
  var U2 = locs(P2, ["uVP", "uShift", "uPt", "uCol", "uPoint"]);
  var A1 = gl.getAttribLocation(P1, "aPos"), A2 = gl.getAttribLocation(P2, "aP");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);

  /* ---------- Algèbre minimale ---------- */
  function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2), nf = 1 / (n - fa); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) * nf, -1, 0, 0, 2 * fa * n * nf, 0]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function lookAt(e, c, u) {
    var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function modelY(y, a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, y, 0, 1]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- États clés : un par section, dans l'ordre de la page ----------
     spread  écartement des couches      yaw/pitch  angle de vue de la caméra
     dist    distance caméra              twist      éventail entre couches
     op      opacité globale              fAmt       mise en avant d'une couche (0 à 1)
     f       couche mise en avant, de 0 (interface) à 1 (réseau)                    */
  var KEYS = {
    hero:           { spread: .62, yaw: .5,  pitch: .62, dist: 11.5, twist: 0,   op: 1,   fAmt: 0, f: 0 },
    parcours:       { spread: 1.0, yaw: .85, pitch: .46, dist: 12.2, twist: 0,   op: .95, fAmt: 0, f: 0 },
    experience:     { spread: .5,  yaw: 1.1, pitch: .85, dist: 11.5, twist: .08, op: .8,  fAmt: 0, f: 0 },
    projets:        { spread: 1.05, yaw: .7, pitch: .4,  dist: 12.4, twist: 0,   op: 1,   fAmt: 1, f: .25 },
    competences:    { spread: 1.1, yaw: .45, pitch: .5,  dist: 12.6, twist: .1,  op: 1,   fAmt: 1, f: 0 },
    certifications: { spread: 1.1, yaw: .45, pitch: .5,  dist: 12.6, twist: .1,  op: .6,  fAmt: 1, f: 1 },
    formation:      { spread: .45, yaw: .7,  pitch: .8,  dist: 11.5, twist: 0,   op: .9,  fAmt: 0, f: 0 },
    contact:        { spread: .45, yaw: .7,  pitch: .8,  dist: 11.5, twist: 0,   op: .9,  fAmt: 0, f: 0 }
  };
  var PROPS = ["spread", "yaw", "pitch", "dist", "twist", "op", "fAmt", "f"];

  var sections = [].slice.call(document.querySelectorAll("[data-scene]"));
  var cur = {}, tgt = {};
  PROPS.forEach(function (p) { cur[p] = KEYS.hero[p]; tgt[p] = KEYS.hero[p]; });
  var scrollOff = 0, curScroll = 0, mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  var activeIdx = -1, activeLayer = -2;

  var capN = document.getElementById("cap-n"), capT = document.getElementById("cap-t"), caption = document.getElementById("caption");

  /* ---------- Légende : la pile, avec la couche active développée ---------- */
  var legend = document.getElementById("legend"), legendRows = [];
  if (legend && STACK.length) {
    var title = document.createElement("p"); title.className = "lg-title"; title.textContent = "pile applicative"; legend.appendChild(title);
    var ul = document.createElement("ul");
    for (var li = 0; li < N; li++) {
      var s = STACK[li] || { name: "Couche " + (li + 1), tech: [] };
      var row = document.createElement("li");
      var head = document.createElement("span"); head.className = "lg-h";
      var nn = document.createElement("i"); nn.textContent = (li < 9 ? "0" : "") + (li + 1);
      var nm = document.createElement("b"); nm.textContent = s.name;
      head.appendChild(nn); head.appendChild(nm); row.appendChild(head);
      var tc = document.createElement("span"); tc.className = "lg-t"; tc.textContent = s.tech.join(", "); row.appendChild(tc);
      ul.appendChild(row); legendRows.push(row);
    }
    legend.appendChild(ul);
  }
  function setActiveLayer(i) {
    if (i === activeLayer) return;
    activeLayer = i;
    legendRows.forEach(function (r, k) { r.classList.toggle("on", k === i); });
    if (legend) legend.classList.toggle("has-active", i >= 0);
  }

  function computeTarget() {
    var vh = window.innerHeight, probe = vh * 0.5, idx = 0, i;
    var rects = sections.map(function (s) { return s.getBoundingClientRect(); });
    for (i = 0; i < sections.length; i++) if (rects[i].top <= probe) idx = i;
    var r = rects[idx], frac = clamp((probe - r.top) / Math.max(1, r.height), 0, 1);
    var a = KEYS[sections[idx].getAttribute("data-scene")] || KEYS.hero;
    var nextEl = sections[Math.min(idx + 1, sections.length - 1)];
    var b = KEYS[nextEl.getAttribute("data-scene")] || a;
    var t = smooth(frac);
    PROPS.forEach(function (p) { tgt[p] = lerp(a[p], b[p], t); });
    scrollOff = (window.scrollY || 0) * 0.0009;
    if (idx !== activeIdx) {
      activeIdx = idx;
      if (capN) capN.textContent = (idx < 10 ? "0" : "") + (idx + 1);
      if (capT) capT.textContent = sections[idx].getAttribute("data-label") || "";
    }
    var covered = false;
    for (i = 0; i < sections.length; i++) if (sections[i].hasAttribute("data-opaque") && rects[i].top <= 0 && rects[i].bottom >= vh) covered = true;
    return covered;
  }

  /* ---------- Taille et qualité ---------- */
  var dprCap = mobile ? 1.25 : 1.75, dprScale = 1, W = 0, H = 0;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, dprCap) * dprScale;
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; gl.viewport(0, 0, W, H); }
    return dpr;
  }

  /* Teintes : couches hautes claires, couches basses profondes */
  var C0 = [.07, .26, .16], C1 = [.2, .56, .34], C2 = [.64, .86, .46];
  function tint(t) {
    return t < .5 ? [lerp(C0[0], C1[0], t * 2), lerp(C0[1], C1[1], t * 2), lerp(C0[2], C1[2], t * 2)]
                  : [lerp(C1[0], C2[0], (t - .5) * 2), lerp(C1[1], C2[1], (t - .5) * 2), lerp(C1[2], C2[2], (t - .5) * 2)];
  }
  var tints = [];
  for (var k = 0; k < N; k++) tints.push(tint(.25 + .6 * (1 - k / (N - 1))));

  /* Colonnes de liaison aux quatre coins */
  var CORNERS = [[HX - .32, HZ - .32], [-HX + .32, HZ - .32], [-HX + .32, -HZ + .32], [HX - .32, -HZ + .32]];
  function corner(ci, i, spread, twist) {
    var c = i - (N - 1) / 2, a = c * twist, cs = Math.cos(a), sn = Math.sin(a), x = CORNERS[ci][0], z = CORNERS[ci][1];
    return [cs * x + sn * z, ((N - 1) / 2 - i) * spread, -sn * x + cs * z];
  }

  /* ---------- Rendu ---------- */
  var introStart = performance.now(), last = introStart, slow = 0;

  function draw(now, dpr) {
    var introT = reduce ? 1 : clamp((now - introStart) / 2200, 0, 1);
    var ie = 1 - Math.pow(1 - introT, 3);
    var aspect = W / H, wide = canvas.clientWidth >= 1000;

    var yaw = cur.yaw + (1 - ie) * .8 + mouse.cx * .16;
    var pitch = clamp(cur.pitch + mouse.cy * .05, .2, 1.4);
    var d = cur.dist * clamp(1.1 / aspect, 1, 2.3) * (wide ? 1.18 : 1);
    var eye = [d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw)];
    var vp = new Float32Array(mul(persp(.62, aspect, .1, 80), lookAt(eye, [0, 0, 0], [0, 1, 0])));
    var shiftX = wide ? .25 : 0, shiftY = wide ? 0 : .3;
    var op = cur.op * (wide ? 1 : .55);
    var spread = cur.spread * (1 + (1 - ie) * 1.8);
    var fIdx = cur.f * (N - 1);

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);

    /* Couches : du bas vers le haut */
    gl.useProgram(P1);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(A1); gl.vertexAttribPointer(A1, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(U1.uVP, false, vp);
    gl.uniform2f(U1.uHalf, HX, HZ); gl.uniform2f(U1.uShift, shiftX, shiftY);
    for (var i = N - 1; i >= 0; i--) {
      var c = i - (N - 1) / 2;
      var y = -c * spread;
      var intro = smooth(clamp((introT - (N - 1 - i) * .07) / .5, 0, 1));
      var near = Math.exp(-Math.pow(i - fIdx, 2) / .5);            /* 1 sur la couche active */
      var glow = cur.fAmt * near;
      var focus = lerp(1, .38 + .62 * near, cur.fAmt);
      gl.uniformMatrix4fv(U1.uModel, false, new Float32Array(modelY(y, c * cur.twist)));
      gl.uniform1i(U1.uType, i % 5);
      gl.uniform3fv(U1.uTint, tints[i]);
      gl.uniform1f(U1.uAlpha, op * intro * focus);
      gl.uniform1f(U1.uGlow, glow);
      gl.uniform1f(U1.uSeed, i * 1.7 + 3.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* Colonnes et impulsions (requêtes qui traversent la pile) */
    gl.useProgram(P2);
    gl.bindBuffer(gl.ARRAY_BUFFER, dyn);
    gl.enableVertexAttribArray(A2); gl.vertexAttribPointer(A2, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(U2.uVP, false, vp); gl.uniform2f(U2.uShift, shiftX, shiftY);

    var lines = [], ci, j;
    for (ci = 0; ci < 4; ci++) for (j = 0; j < N - 1; j++) {
      var a = corner(ci, j, spread, cur.twist), b = corner(ci, j + 1, spread, cur.twist);
      lines.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.DYNAMIC_DRAW);
    gl.uniform1i(U2.uPoint, 0); gl.uniform4f(U2.uCol, .77, .91, .54, .32 * op * ie);
    gl.drawArrays(gl.LINES, 0, lines.length / 3);

    var pts = [], travel = curScroll * 1.5 + (reduce ? 0 : now * 0.00005);
    for (ci = 0; ci < 4; ci++) for (j = 0; j < 2; j++) {
      var s = ((travel + ci * .23 + j * .5) % 1 + 1) % 1 * (N - 1);
      var i0 = Math.min(N - 2, Math.floor(s)), fr = s - i0;
      var p0 = corner(ci, i0, spread, cur.twist), p1 = corner(ci, i0 + 1, spread, cur.twist);
      pts.push(lerp(p0[0], p1[0], fr), lerp(p0[1], p1[1], fr), lerp(p0[2], p1[2], fr));
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.DYNAMIC_DRAW);
    gl.uniform1i(U2.uPoint, 1); gl.uniform4f(U2.uCol, .86, 1, .62, op * ie);
    gl.uniform1f(U2.uPt, 9 * dpr);
    gl.drawArrays(gl.POINTS, 0, pts.length / 3);

    setActiveLayer(cur.fAmt > .5 ? Math.round(fIdx) : -1);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    var covered = computeTarget();
    if (caption) caption.classList.toggle("hidden", covered);
    if (legend) legend.classList.toggle("hidden", covered);
    if (covered) return;

    var a = 1 - Math.exp(-dt * 4.2);
    PROPS.forEach(function (p) { cur[p] += (tgt[p] - cur[p]) * a; });
    curScroll += (scrollOff - curScroll) * a;
    mouse.cx += (mouse.x - mouse.cx) * a; mouse.cy += (mouse.y - mouse.cy) * a;

    var dpr = resize();
    draw(now, dpr);

    slow = dt > .034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && dprScale > .6) { dprScale -= .2; slow = 0; }
  }

  if (reduce) {
    PROPS.forEach(function (p) { cur[p] = KEYS.hero[p]; });
    var still = function () { var dpr = resize(); draw(performance.now(), dpr); };
    window.addEventListener("resize", still);
    still();
  } else {
    if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      window.addEventListener("pointermove", function (e) {
        mouse.x = e.clientX / window.innerWidth - .5; mouse.y = e.clientY / window.innerHeight - .5;
      }, { passive: true });
    }
    requestAnimationFrame(frame);
  }
})();
