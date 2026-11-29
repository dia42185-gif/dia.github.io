/* Rend le CV depuis data/content.js et data/certificates.js (mêmes sources que le portfolio). */
(function () {
  var S = window.SITE || {}, C = window.PORTFOLIO_DATA || { domains: [], certificates: [] };
  var TYPES = { certificat: "Certificat", attestation: "Attestation", badge: "Badge" };
  var months = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function fmt(d) { if (!d) return ""; var m = /^(\d{4})(?:-(\d{2}))?$/.exec(d); return m ? (m[2] ? months[+m[2] - 1] + " " + m[1] : m[1]) : d; }
  function row(when, what, where, extra) {
    var r = el("div", "row"); r.appendChild(el("p", "when", when));
    var d = el("div"); d.appendChild(el("p", "what", what));
    if (where) d.appendChild(el("p", "where", where));
    if (extra) d.appendChild(extra);
    r.appendChild(d); return r;
  }

  var P = S.person || {};
  if (P.name) { $("cv-name").textContent = P.name; document.title = "CV — " + P.name; }
  if (P.role) $("cv-role").textContent = P.role;
  var ct = $("cv-contact");
  [P.email, P.phone, P.city, P.githubLabel].filter(Boolean).forEach(function (v) { ct.appendChild(el("span", null, v)); });

  var xp = $("cv-xp");
  (S.experiences || []).forEach(function (x) {
    var ul = null;
    if (x.missions && x.missions.length) { ul = el("ul", "missions"); x.missions.forEach(function (m) { ul.appendChild(el("li", null, m)); }); }
    var where = x.organization + (x.place ? ", " + x.place : "");
    xp.appendChild(row(x.period || "", x.role, where, ul));
  });
  if (!(S.experiences || []).length) $("cv-xp-sec").hidden = true;

  var edu = $("cv-edu");
  (S.education || []).forEach(function (e) { edu.appendChild(row(e.period + (e.note ? " – " + e.note : ""), e.title, e.place)); });

  var pr = $("cv-projects");
  (S.projects || []).forEach(function (p) {
    var link = null;
    if (p.repo) { link = el("p", "where"); link.appendChild(document.createTextNode("Code source : ")); var a = el("a", null, p.repo.replace(/^https?:\/\//, "")); a.href = p.repo; link.appendChild(a); }
    pr.appendChild(row("Projet personnel", p.title + (p.kind ? ", " + p.kind.toLowerCase() : "") + (p.stack && p.stack.length ? " (" + p.stack.join(", ") + ")" : ""), p.summary, link));
  });
  if (!(S.projects || []).length) $("cv-pr-sec").hidden = true;

  var sk = $("cv-skills");
  (S.skills || []).forEach(function (g) {
    var d = el("div"); d.appendChild(el("dt", null, g.group));
    d.appendChild(el("dd", null, g.items.map(function (i) { return typeof i === "string" ? i : i.n + (i.note ? " (" + i.note + ")" : ""); }).join(", ")));
    sk.appendChild(d);
  });

  var host = $("cv-certs");
  C.domains.forEach(function (dom) {
    var items = C.certificates.filter(function (c) { return c.domain === dom.key; });
    if (!items.length) return;
    var g = el("div", "cert-group"); g.appendChild(el("h3", null, dom.label));
    var ul = el("ul");
    items.forEach(function (c) {
      var li = el("li"); li.appendChild(el("strong", null, c.title));
      var tail = " — " + c.issuer + (c.program ? " (" + c.program + ")" : "") + " · " + (TYPES[c.type] || "Certificat");
      var d = fmt(c.date); if (d) tail += " · " + d;
      li.appendChild(document.createTextNode(tail)); ul.appendChild(li);
    });
    g.appendChild(ul); host.appendChild(g);
  });
  document.querySelectorAll("[data-cert-count]").forEach(function (n) { n.textContent = C.certificates.length; });

  $("cv-langs").textContent = (S.languages || []).map(function (l) { return l.name + " (" + l.level.toLowerCase() + ")"; }).join(", ") + ".";
  $("cv-interests").textContent = (S.interests || []).join(", ").replace(/^./, function (c) { return c; }) + ".";
})();
