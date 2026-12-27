/*
 * Aurora Portfolio v1.0.0 — main script
 * Renders js/content.js into the page and runs the animations.
 * You normally only edit js/content.js. Settings you may change:
 */
var AURORA_SETTINGS = {
  motion: true,          // false = switch off every animation for all visitors
  particles: true,       // false = no particle network in the hero (aurora glow stays)
  typeSpeed: 70,         // ms per typed character
  holdTime: 1800         // ms a typed phrase stays before it is erased
};

(function () {
  "use strict";

  var C = window.PORTFOLIO || {};
  var root = document.documentElement;
  root.classList.add("js");

  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function motionOK() {
    return AURORA_SETTINGS.motion && !(mqReduce && mqReduce.matches);
  }
  if (!AURORA_SETTINGS.motion) root.classList.add("no-motion");

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") node.textContent = attrs[k];
        else if (k === "className") node.className = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function safeUrl(url) {
    // Only allow web and mail links from content.js.
    return /^(https?:|mailto:)/i.test(String(url || "").trim()) ? String(url).trim() : "";
  }
  function list(v) { return Array.isArray(v) ? v : []; }

  /* ---------- text bindings ---------- */
  if (C.pageTitle) document.title = C.pageTitle;
  if (C.pageDescription) {
    var meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", C.pageDescription);
  }
  $all("[data-bind]").forEach(function (node) {
    var key = node.getAttribute("data-bind");
    if (C[key] != null && typeof C[key] === "string") node.textContent = C[key];
  });
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- accent colour ---------- */
  if (C.accent) {
    if (C.accent.dark) root.style.setProperty("--accent-dark", C.accent.dark);
    if (C.accent.light) root.style.setProperty("--accent-light", C.accent.light);
  }

  /* ---------- hero stats ---------- */
  var statsEl = $("#hero-stats");
  list(C.stats).forEach(function (s) {
    statsEl.appendChild(el("div", { className: "stat" }, [
      el("dt", { text: s.label }),
      el("dd", { text: s.value })
    ]));
  });

  /* ---------- about ---------- */
  var aboutEl = $("#about-body");
  list(C.about).forEach(function (p) { aboutEl.appendChild(el("p", { text: p })); });
  if (list(C.facts).length) {
    var facts = el("dl", { className: "facts" });
    C.facts.forEach(function (f) {
      facts.appendChild(el("div", { className: "fact" }, [el("dt", { text: f.label }), el("dd", { text: f.value })]));
    });
    aboutEl.appendChild(facts);
  }

  /* ---------- skills ---------- */
  var skillsEl = $("#skills-list");
  var groups = {};
  var order = [];
  list(C.skills).forEach(function (s) {
    var g = s.group || "Skills";
    if (!groups[g]) { groups[g] = []; order.push(g); }
    groups[g].push(s);
  });
  order.forEach(function (g, i) {
    var box = el("div", { className: "skill-group reveal", style: "--delay:" + (i * 0.08) + "s" }, [el("h3", { text: g })]);
    groups[g].forEach(function (s) {
      var lvl = Math.max(0, Math.min(100, Number(s.level) || 0));
      var bar = el("div", {
        className: "bar", role: "meter", "aria-valuemin": "0", "aria-valuemax": "100",
        "aria-valuenow": String(lvl), "aria-label": s.name + " proficiency"
      }, [el("div", { className: "bar-fill", style: "--level:" + (lvl / 100) })]);
      box.appendChild(el("div", { className: "skill" }, [
        el("div", { className: "skill-head" }, [el("span", { text: s.name }), el("span", { text: lvl + "%" })]),
        bar
      ]));
    });
    skillsEl.appendChild(box);
  });

  /* ---------- projects + filters ---------- */
  var projectsEl = $("#projects-list");
  var filtersEl = $("#project-filters");
  var statusEl = $("#filter-status");
  var allTags = [];
  list(C.projects).forEach(function (p, i) {
    var tags = list(p.tags);
    tags.forEach(function (t) { if (allTags.indexOf(t) === -1) allTags.push(t); });
    var tagList = el("ul", { className: "tags", "aria-label": "Tags" });
    tags.forEach(function (t) { tagList.appendChild(el("li", { className: "tag", text: t })); });
    var url = safeUrl(p.link);
    var link = url ? el("a", { className: "project-link", href: url, target: "_blank", rel: "noopener noreferrer" }, [
      document.createTextNode("View project"),
      el("span", { "aria-hidden": "true", text: "\u2197" }),
      el("span", { className: "sr-only", text: " (" + p.title + ", opens in a new tab)" })
    ]) : null;
    var card = el("li", {
      className: "project reveal", "data-tags": JSON.stringify(tags),
      style: "--delay:" + ((i % 3) * 0.08) + "s"
    }, [
      el("p", { className: "project-num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
      el("h3", { text: p.title }),
      el("p", { text: p.description }),
      tagList,
      link
    ]);
    projectsEl.appendChild(card);
  });

  function applyFilter(tag) {
    var shown = 0;
    $all(".project", projectsEl).forEach(function (card) {
      var tags = JSON.parse(card.getAttribute("data-tags") || "[]");
      var match = tag === "*" || tags.indexOf(tag) !== -1;
      card.hidden = !match;
      if (match) { shown++; card.classList.add("is-visible"); }
    });
    $all(".filter-btn", filtersEl).forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tag") === tag ? "true" : "false");
    });
    statusEl.textContent = "Showing " + shown + (shown === 1 ? " project" : " projects") + (tag === "*" ? "" : " tagged " + tag);
  }
  if (allTags.length) {
    ["*"].concat(allTags).forEach(function (t) {
      var b = el("button", { type: "button", className: "filter-btn", "data-tag": t, "aria-pressed": t === "*" ? "true" : "false", text: t === "*" ? "All" : t });
      b.addEventListener("click", function () { applyFilter(t); });
      filtersEl.appendChild(b);
    });
  } else {
    filtersEl.hidden = true;
  }

  /* ---------- experience ---------- */
  var tl = $("#timeline");
  list(C.experience).forEach(function (x, i) {
    tl.appendChild(el("li", { className: "timeline-item reveal", style: "--delay:" + (i * 0.06) + "s" }, [
      el("p", { className: "timeline-period", text: x.period }),
      el("h3", { text: x.role }),
      el("p", { className: "timeline-company", text: x.company }),
      el("p", { text: x.summary })
    ]));
  });

  /* ---------- contact ---------- */
  var emailLink = $("#email-link");
  var copyBtn = $("#copy-email");
  var copyStatus = $("#copy-status");
  if (C.email) {
    emailLink.textContent = C.email;
    emailLink.href = "mailto:" + C.email;
  } else {
    $(".email-row").hidden = true;
  }
  function fallbackCopy(text) {
    var ta = el("textarea", { readonly: "", "aria-hidden": "true" });
    ta.value = text;
    ta.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  var copyTimer;
  function showCopy(msg) {
    copyStatus.textContent = msg;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () { copyStatus.textContent = ""; }, 3500);
  }
  copyBtn.addEventListener("click", function () {
    var text = C.email || "";
    var done = function () { copyBtn.textContent = "Copied!"; showCopy("Email address copied to clipboard."); setTimeout(function () { copyBtn.textContent = "Copy email"; }, 2000); };
    var fail = function () { showCopy("Couldn't copy automatically. The address is: " + text); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) ? done() : fail(); });
    } else {
      fallbackCopy(text) ? done() : fail();
    }
  });
  var socialEl = $("#social-links");
  list(C.links).forEach(function (l) {
    var url = safeUrl(l.url);
    if (!url) return;
    socialEl.appendChild(el("li", null, [el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, [
      document.createTextNode(l.label),
      el("span", { className: "sr-only", text: " (opens in a new tab)" })
    ])]));
  });

  /* ---------- theme toggle ---------- */
  var themeBtn = $(".theme-toggle");
  function currentTheme() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function labelTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    themeBtn.setAttribute("aria-label", "Switch to " + next + " theme");
    themeBtn.setAttribute("title", "Switch to " + next + " theme");
  }
  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("aurora-theme", next); } catch (e) { /* storage blocked: choice lasts this visit only */ }
    labelTheme();
    if (network) network.refreshColour();
  });
  labelTheme();
  // Follow the system while the visitor hasn't picked a theme.
  if (window.matchMedia) {
    var mqLight = window.matchMedia("(prefers-color-scheme: light)");
    var onScheme = function () {
      var saved = null;
      try { saved = localStorage.getItem("aurora-theme"); } catch (e) {}
      if (saved) return;
      root.setAttribute("data-theme", mqLight.matches ? "light" : "dark");
      labelTheme();
      if (network) network.refreshColour();
    };
    if (mqLight.addEventListener) mqLight.addEventListener("change", onScheme);
    else if (mqLight.addListener) mqLight.addListener(onScheme);
  }

  /* ---------- nav: mobile menu, scrolled state, active link ---------- */
  var navToggle = $(".nav-toggle");
  var navLinks = $("#nav-links");
  function setMenu(open) {
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navLinks.classList.toggle("is-open", open);
  }
  navToggle.addEventListener("click", function () { setMenu(navToggle.getAttribute("aria-expanded") !== "true"); });
  $all("a", navLinks).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") { setMenu(false); navToggle.focus(); }
  });

  var header = $(".site-header");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Smooth scroll is done in CSS (scroll-behavior). Move focus to the target for keyboard users.
  $all('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function () {
      var id = a.getAttribute("href").slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      setTimeout(function () { target.focus({ preventScroll: true }); }, motionOK() ? 400 : 0);
    });
  });

  var sectionLinks = {};
  $all("a", navLinks).forEach(function (a) { sectionLinks[a.getAttribute("href").slice(1)] = a; });

  /* ---------- IntersectionObserver: reveal + active section ---------- */
  var reveals = $all(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); revealObs.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (r) { revealObs.observe(r); });

    var activeObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = sectionLinks[en.target.id];
        if (!link) return;
        if (en.isIntersecting) {
          Object.keys(sectionLinks).forEach(function (k) { sectionLinks[k].removeAttribute("aria-current"); });
          link.setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $all("main section[id]").forEach(function (s) { activeObs.observe(s); });
  } else {
    reveals.forEach(function (r) { r.classList.add("is-visible"); });
  }

  /* ---------- typed role ---------- */
  var typedEl = $(".typed");
  var phrases = list(C.typedRoles).length ? C.typedRoles : [C.role || ""];
  var typeTimer = null;
  function typeLoop() {
    var p = 0, i = 0, deleting = false;
    function tick() {
      if (!motionOK()) { typedEl.textContent = phrases[0]; return; }
      var word = phrases[p];
      if (!deleting) {
        i++;
        typedEl.textContent = word.slice(0, i);
        if (i >= word.length) { deleting = true; typeTimer = setTimeout(tick, AURORA_SETTINGS.holdTime); return; }
        typeTimer = setTimeout(tick, AURORA_SETTINGS.typeSpeed);
      } else {
        i--;
        typedEl.textContent = word.slice(0, i);
        if (i <= 0) { deleting = false; p = (p + 1) % phrases.length; typeTimer = setTimeout(tick, 350); return; }
        typeTimer = setTimeout(tick, AURORA_SETTINGS.typeSpeed / 2);
      }
    }
    clearTimeout(typeTimer);
    if (!motionOK() || phrases.length === 0) { typedEl.textContent = phrases[0] || ""; return; }
    tick();
  }
  typeLoop();
  if (mqReduce) {
    if (mqReduce.addEventListener) mqReduce.addEventListener("change", typeLoop);
    else if (mqReduce.addListener) mqReduce.addListener(typeLoop);
  }

  /* ---------- hero particle network (canvas) ---------- */
  var network = null;
  var canvas = $(".hero-canvas");
  var hero = $("#hero");
  if (canvas && canvas.getContext && AURORA_SETTINGS.particles) {
    network = (function () {
      var ctx = canvas.getContext("2d");
      var w = 0, h = 0, dpr = 1, pts = [], raf = 0, running = false, inView = true;
      var colour = "62,230,176";
      var LINK = 140;

      function hexToRgb(hex) {
        var m = String(hex).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
        if (!m) return null;
        var s = m[1];
        if (s.length === 3) s = s.replace(/./g, "$&$&");
        var n = parseInt(s, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(",");
      }
      function refreshColour() {
        var key = currentTheme() === "light" ? "--accent-light" : "--accent-dark";
        var v = getComputedStyle(root).getPropertyValue(key);
        colour = hexToRgb(v) || colour;
        if (!running) draw();
      }
      function resize() {
        var r = hero.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = r.width; h = r.height;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.round(Math.min(80, Math.max(24, (w * h) / 16000)));
        pts = [];
        for (var i = 0; i < count; i++) {
          pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.6 + 0.8 });
        }
        draw();
      }
      function draw() {
        ctx.clearRect(0, 0, w, h);
        var alphaBase = currentTheme() === "light" ? 0.35 : 0.5;
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i];
          for (var j = i + 1; j < pts.length; j++) {
            var b = pts[j];
            var dx = a.x - b.x, dy = a.y - b.y;
            var d2 = dx * dx + dy * dy;
            if (d2 < LINK * LINK) {
              ctx.strokeStyle = "rgba(" + colour + "," + (alphaBase * (1 - Math.sqrt(d2) / LINK)).toFixed(3) + ")";
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
          ctx.fillStyle = "rgba(" + colour + "," + (alphaBase + 0.3) + ")";
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      function step() {
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          p.x += p.vx; p.y += p.vy;
          if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
        }
        draw();
        raf = requestAnimationFrame(step);
      }
      function start() {
        if (running || !motionOK() || document.hidden || !inView) return;
        running = true; raf = requestAnimationFrame(step);
      }
      function stop() { running = false; cancelAnimationFrame(raf); }

      var rt;
      window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
      document.addEventListener("visibilitychange", function () {
        root.classList.toggle("is-hidden-tab", document.hidden);
        if (document.hidden) stop(); else start();
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) start(); else stop(); }).observe(hero);
      }
      if (mqReduce) {
        var onReduce = function () { if (motionOK()) start(); else { stop(); draw(); } };
        if (mqReduce.addEventListener) mqReduce.addEventListener("change", onReduce);
        else if (mqReduce.addListener) mqReduce.addListener(onReduce);
      }

      resize();
      refreshColour();
      start();
      return { refreshColour: refreshColour };
    })();
  }
})();
