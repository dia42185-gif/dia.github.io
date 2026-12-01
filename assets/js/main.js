/* Portfolio — Abdou Latif Dia
   Le contenu vient de data/content.js et data/certificates.js : rien à modifier ici pour
   ajouter un projet, une expérience, une compétence, une formation ou une certification. */
(function () {
  "use strict";

  var SITE = window.SITE || {};
  var CERT = window.PORTFOLIO_DATA || { domains: [], certificates: [] };
  var TYPES = { certificat: "Certificat", attestation: "Attestation", badge: "Badge" };
  var MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(d) {
    if (!d) return "";
    var m = /^(\d{4})(?:-(\d{2}))?$/.exec(d);
    return m ? (m[2] ? MONTHS[+m[2] - 1] + " " + m[1] : m[1]) : d;
  }

  /* ---------- Parcours : faits clés ---------- */
  var facts = $("facts");
  if (facts && SITE.education) {
    var cur = SITE.education[0];
    var langs = (SITE.languages || []).map(function (l) { return l.name + " (" + l.level.toLowerCase() + ")"; }).join(", ");
    [["Formation en cours", cur.title], ["Établissement", cur.place], ["Langues", langs], ["Recherche", SITE.person && SITE.person.seeking]]
      .forEach(function (r) {
        if (!r[1]) return;
        var d = el("div"); d.appendChild(el("dt", null, r[0])); d.appendChild(el("dd", null, r[1])); facts.appendChild(d);
      });
  }

  /* ---------- Expériences ---------- */
  var xpHost = $("xp-list");
  if (xpHost) {
    (SITE.experiences || []).forEach(function (x) {
      var art = el("article", "xp"); art.setAttribute("data-rise", "");
      var top = el("div", "xp-top");
      top.appendChild(el("h3", "xp-role", x.role));
      if (x.period) top.appendChild(el("p", "xp-period", x.period));
      art.appendChild(top);
      var org = el("p", "xp-org", x.organization);
      if (x.place) { var s = el("span", null, " · " + x.place); org.appendChild(s); }
      art.appendChild(org);
      if (x.note) art.appendChild(el("p", "xp-note", x.note));
      if (x.missions && x.missions.length) {
        var ul = el("ul");
        x.missions.forEach(function (m) { ul.appendChild(el("li", null, m)); });
        art.appendChild(ul);
      }
      xpHost.appendChild(art);
    });
  }

  /* ---------- Projets ---------- */
  var pHost = $("projects-list");
  if (pHost) {
    (SITE.projects || []).forEach(function (p, i) {
      var art = el("article", "project"); art.setAttribute("data-rise", "");
      var head = el("header", "project-head");
      head.appendChild(el("span", "p-num", pad(i + 1)));
      head.appendChild(el("h3", null, p.title));
      var kind = [p.kind].concat(p.stack || []).filter(Boolean).join(" · ");
      head.appendChild(el("p", "p-kind mono", kind));
      art.appendChild(head);
      if (p.summary) art.appendChild(el("p", "p-summary", p.summary));
      if (p.modules && p.modules.length) {
        art.appendChild(el("p", "modules-label mono", "Ce que l'application gère"));
        var ol = el("ol", "modules");
        p.modules.forEach(function (m) { ol.appendChild(el("li", null, m)); });
        art.appendChild(ol);
      }
      var links = el("p", "p-links");
      if (p.repo) {
        var a = el("a", "btn", "Code source sur GitHub ↗");
        a.href = p.repo; a.target = "_blank"; a.rel = "noopener";
        links.appendChild(a);
      }
      if (p.demo) {
        var b = el("a", "link-arrow", "Voir la démo");
        b.href = p.demo; b.target = "_blank"; b.rel = "noopener";
        links.appendChild(b);
      }
      if (links.childNodes.length) art.appendChild(links);
      pHost.appendChild(art);
    });
  }

  /* ---------- Compétences ---------- */
  var sHost = $("skills-list");
  if (sHost) {
    (SITE.skills || []).forEach(function (g) {
      var row = el("div"); row.appendChild(el("dt", null, g.group));
      var dd = el("dd");
      g.items.forEach(function (it, k) {
        if (k) dd.appendChild(el("span", "sep", "/"));
        var name = typeof it === "string" ? it : it.n;
        dd.appendChild(document.createTextNode(name));
        if (it.note) dd.appendChild(el("i", null, "(" + it.note + ")"));
      });
      row.appendChild(dd); sHost.appendChild(row);
    });
  }

  /* ---------- Certifications ---------- */
  var cHost = $("cert-groups");
  if (cHost) {
    CERT.domains.forEach(function (dom) {
      var items = CERT.certificates.filter(function (c) { return c.domain === dom.key; });
      if (!items.length) return;
      var group = el("div", "cert-group");
      var h3 = el("h3", null, dom.label);
      // h3.appendChild(el("small", null, items.length + (items.length > 1 ? " documents" : " document")));
      group.appendChild(h3);
      var ul = el("ul", "cert-list");
      items.forEach(function (c) {
        var li = el("li"); var left = el("div");
        left.appendChild(el("p", "cert-title", c.title));
        left.appendChild(el("p", "cert-issuer", c.issuer + (c.program ? " · " + c.program : "")));
        li.appendChild(left);
        var meta = el("div", "cert-meta");
        meta.appendChild(el("span", "t", TYPES[c.type] || "Certificat"));
        var d = fmtDate(c.date); if (d) meta.appendChild(el("span", null, d));
        if (c.file) {
          var a = el("a", null, "Voir le document");
          a.href = c.file; a.target = "_blank"; a.rel = "noopener";
          meta.appendChild(document.createElement("br")); meta.appendChild(a);
        }
        li.appendChild(meta);
        if (c.summary) li.appendChild(el("p", "cert-summary", c.summary));
        ul.appendChild(li);
      });
      group.appendChild(ul); cHost.appendChild(group);
    });
    var cnt = $("cert-count"); if (cnt) cnt.textContent = CERT.certificates.length;
  }

  /* ---------- Formation ---------- */
  var eHost = $("edu-list");
  if (eHost) {
    (SITE.education || []).forEach(function (e) {
      var li = el("li"); li.setAttribute("data-rise", "");
      var yr = el("p", "yr", e.period);
      if (e.note) yr.appendChild(el("small", null, e.note));
      li.appendChild(yr);
      var d = el("div"); d.appendChild(el("p", "dg", e.title)); if (e.place) d.appendChild(el("p", "pl", e.place));
      li.appendChild(d); eHost.appendChild(li);
    });
  }

  var year = $("year"); if (year) year.textContent = new Date().getFullYear();

  /* ---------- En-tête, progression, révélations ---------- */
  var header = document.querySelector(".site-header");
  var bar = $("progress");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || 0;
    header.classList.toggle("scrolled", y > 24);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ")";
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  var targets = document.querySelectorAll(".h2, [data-rise]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (t) { io.observe(t); });
  } else { targets.forEach(function (t) { t.classList.add("in"); }); }

  /* ---------- Menu mobile ---------- */
  var btn = document.querySelector(".menu-btn"), nav = $("nav"), backdrop = $("backdrop");
  function setMenu(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "Fermer" : "Menu";
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    if (backdrop) backdrop.classList.toggle("show", open);
    document.body.classList.toggle("menu-locked", open);
  }
  if (btn && nav) {
    btn.addEventListener("click", function () { setMenu(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
    if (backdrop) backdrop.addEventListener("click", function () { setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    window.matchMedia("(min-width:721px)").addEventListener("change", function () { setMenu(false); });
  }

  /* ---------- Lien actif ---------- */
  var links = {};
  document.querySelectorAll('.nav a[href^="#"]').forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = links[en.target.id];
        if (a && en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); });
          a.setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }
})();
