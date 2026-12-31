/* =====================================================
   THE UNIVERSE OF TIDDLE — engine
   1. star maps (the navigation instrument)
   2. router (hash views + focus + per-route meta)
   3. chapter nav (auto-injected prev/next)
   4. small utilities (toast, year, story highlight)
   ===================================================== */

(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    for (var key in attrs) { node.setAttribute(key, attrs[key]); }
    return node;
  }

  /* =====================================================
     1. STAR MAP
     Idle: the arm sweeps slowly. Pointing at (or focusing) a
     star arms it and swings the arm to it. Stars never travel
     on their own — only OPEN at the hub does.
     ===================================================== */

  var DUST = [
    [70, 120, 1.4], [180, 90, 0.9], [420, 70, 1.2], [510, 200, 1],
    [520, 420, 1.5], [60, 500, 1.1], [140, 590, 0.9], [400, 610, 1.3],
    [240, 40, 0.8], [330, 180, 1], [120, 350, 0.9], [480, 350, 1.2],
    [300, 620, 1], [80, 220, 0.8]
  ];

  function StarMap(config) {
    this.starsG = document.getElementById("stars-" + config.id);
    this.needle = document.getElementById("needle-" + config.id);
    this.openG = document.getElementById("open-" + config.id);
    this.hud = document.getElementById("hud-" + config.id);
    this.onTravel = config.onTravel;
    this.stars = config.stars;
    this.idleText = config.idleText;
    this.unit = config.unit || "star";
    this.view = this.starsG.closest(".view");
    this.armed = null;
    this.angle = -90;
    this.target = null; // null = lazy sweep

    this.buildDust(config.id);
    this.buildGauges();
    this.buildTracks();
    this.buildStars();
    this.buildNeedle();
    this.buildOpen();
    this.bindEvents();
    this.tick();
  }

  StarMap.prototype.buildGauges = function () {
    var gauge = el("g", { class: "chart-ticks", "aria-hidden": "true" });
    for (var i = 0; i < 60; i++) {
      var major = i % 5 === 0;
      var a = (i * 6 - 90) * Math.PI / 180;
      var inner = major ? 219 : 222;
      gauge.appendChild(el("line", {
        class: major ? "tick tick--major" : "tick",
        x1: 290 + Math.cos(a) * inner,
        y1: 316 + Math.sin(a) * inner,
        x2: 290 + Math.cos(a) * 232,
        y2: 316 + Math.sin(a) * 232
      }));
    }
    this.starsG.parentNode.insertBefore(gauge, this.starsG);
  };

  StarMap.prototype.buildDust = function (id) {
    var g = document.getElementById("dust-" + id);
    DUST.forEach(function (d) {
      g.appendChild(el("circle", { class: "dust", cx: d[0], cy: d[1], r: d[2] }));
    });
  };

  StarMap.prototype.buildTracks = function () {
    var pts = this.stars.map(function (s) { return [s.x, s.y]; });
    var parent = this.starsG.parentNode;
    var i;
    for (i = 0; i < pts.length - 1; i++) {
      parent.insertBefore(
        el("path", { class: "track-line", d: "M " + pts[i][0] + " " + pts[i][1] + " L " + pts[i + 1][0] + " " + pts[i + 1][1] }),
        this.starsG
      );
    }
    if (pts.length > 2) {
      parent.insertBefore(
        el("path", { class: "track-line", d: "M " + pts[pts.length - 1][0] + " " + pts[pts.length - 1][1] + " L " + pts[0][0] + " " + pts[0][1] }),
        this.starsG
      );
    }
  };

  StarMap.prototype.buildStars = function () {
    var map = this;
    this.stars.forEach(function (s, i) {
      var star = el("g", {
        class: "star",
        role: "img",
        "aria-label": s.name + " — " + s.desc
      });
      star.dataset.name = s.name;
      star.dataset.desc = s.desc;

      star.appendChild(el("circle", { class: "halo", cx: s.x, cy: s.y, r: 28 }));
      star.appendChild(el("circle", { class: "lock-ring", cx: s.x, cy: s.y, r: 19 }));
      star.appendChild(el("circle", { class: "hit", cx: s.x, cy: s.y, r: 34 }));

      var core = el("circle", { class: "core twinkle", cx: s.x, cy: s.y, r: 6 });
      core.style.animationDelay = ((i * 0.7) % 3.6) + "s";
      star.appendChild(core);

      var label = el("text", {
        class: "star-label",
        x: s.x,
        y: s.y + (s.below ? 44 : -34),
        "text-anchor": "middle"
      });
      label.textContent = s.name;
      star.appendChild(label);

      map.starsG.appendChild(star);
      s.el = star;
    });
  };

  StarMap.prototype.buildNeedle = function () {
    this.needle.appendChild(el("line", { class: "tail", x1: 290, y1: 316, x2: 290, y2: 348 }));
    this.needle.appendChild(el("line", { class: "arm", x1: 290, y1: 316, x2: 290, y2: 48 }));
    this.needle.appendChild(el("circle", { class: "tip", cx: 290, cy: 48, r: 2.5 }));
  };

  StarMap.prototype.buildOpen = function () {
    this.openG.appendChild(el("circle", { class: "arm-pulse", cx: 290, cy: 316, r: 44 }));
    this.openG.appendChild(el("circle", { class: "core-disc", cx: 290, cy: 316, r: 34 }));
    var text = el("text", { class: "core-text", x: 290, y: 316, dy: "0.36em" });
    text.textContent = "OPEN";
    this.openG.appendChild(text);
  };

  StarMap.prototype.angleOf = function (star) {
    return Math.atan2(star.y - 316, star.x - 290) * (180 / Math.PI) + 90;
  };

  StarMap.normalize = function (a) {
    var v = a;
    while (v > 180) { v -= 360; }
    while (v < -180) { v += 360; }
    return v;
  };

  StarMap.prototype.pointAt = function (star) {
    this.target = this.angleOf(star);
  };

  StarMap.prototype.say = function (text) {
    this.hud.innerHTML = text;
  };

  StarMap.prototype.bindEvents = function () {
    var map = this;

    this.stars.forEach(function (s) {
      function aim() {
        if (map.armed !== s) { map.arm(s); }
      }
      s.el.addEventListener("pointerenter", aim);
      s.el.addEventListener("click", function (e) {
        e.preventDefault();
        aim();
      });
    });

    this.openG.addEventListener("click", function () { map.travel(); });
    this.openG.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        map.step(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        map.step(-1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (map.armed) { map.travel(); } else { map.arm(map.stars[0]); }
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && map.armed) { map.clearArmed(); }
    });
  };

  StarMap.prototype.arm = function (s) {
    this.clearArmed();
    this.armed = s;
    s.el.classList.add("is-armed");
    this.openG.classList.add("is-armed");
    this.openG.setAttribute("aria-label", "Open " + s.name);
    this.pointAt(s);
    this.say("<strong>" + s.name + "</strong> — " + s.desc + ". Click OPEN in the centre.");
  };

  StarMap.prototype.step = function (delta) {
    var i = this.stars.indexOf(this.armed);
    var next = i === -1
      ? (delta > 0 ? 0 : this.stars.length - 1)
      : (i + delta + this.stars.length) % this.stars.length;
    this.arm(this.stars[next]);
  };

  StarMap.prototype.clearArmed = function () {
    this.stars.forEach(function (o) { o.el.classList.remove("is-armed"); });
    this.target = null;
    if (!this.armed) { return; }
    this.armed = null;
    this.openG.classList.remove("is-armed");
    this.openG.setAttribute("aria-label", "Open a chapter — point at a " + this.unit + ", or use arrow keys");
    this.say(this.idleText);
  };

  StarMap.prototype.travel = function () {
    if (!this.armed) { return; }
    this.onTravel(this.armed.name, this.armed.route);
  };

  StarMap.prototype.tick = function () {
    var map = this;
    var last = null;
    function frame() {
      if (!document.hidden && (!map.view || !map.view.hidden)) {
        if (!reducedMotion) {
          if (map.target !== null) {
            var d = StarMap.normalize(map.target - map.angle);
            map.angle += d * 0.12;
            if (Math.abs(d) < 0.1) { map.angle = map.target; }
          } else {
            map.angle += 0.14; // lazy sweep
          }
        } else if (map.target !== null) {
          map.angle = map.target;
        }
        var rounded = Math.round(map.angle * 100) / 100;
        if (rounded !== last) {
          map.needle.setAttribute("transform", "rotate(" + rounded + " 290 316)");
          last = rounded;
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  /* =====================================================
     2. ROUTER
     ===================================================== */

  var ROUTES = {
    home: {
      title: "The Universe of Tiddle — Divine Godson",
      desc: "Curiosity, loud music, and ideas still cooking. A living record by Divine Godson (Tiddle)."
    },
    vibe: {
      title: "Vibe — The Universe of Tiddle",
      desc: "The songs on repeat, the food that fixes a mood, the colour that never learned to be quiet, and the game that keeps me honest."
    },
    projects: {
      title: "Projects — The Universe of Tiddle",
      desc: "Shipped, broken, fixed, shipped again. Live sites, game experiments and pitch-ready builds by Divine Godson."
    },
    skills: {
      title: "Skills — The Universe of Tiddle",
      desc: "The craft, honestly measured — a live record of what Divine Godson is learning, practicing and using."
    },
    about: {
      title: "The Deep — The Universe of Tiddle",
      desc: "The universe has basement levels. Origin, now, principles, goals — the full house, eight rooms down."
    },
    origin: {
      title: "Origin — The Universe of Tiddle",
      desc: "The long way to the internet — from one question to networking, programming, Web3 and AI."
    },
    now: {
      title: "Now — The Universe of Tiddle",
      desc: "The current chapter, unfiltered. Live sites, real users, real feedback."
    },
    "project-stories": {
      title: "Stories — The Universe of Tiddle",
      desc: "Behind every build — the rough ideas, wrong turns and small wins behind EchoPlex, Wordseek and MoonSloth."
    },
    principles: {
      title: "Principles — The Universe of Tiddle",
      desc: "The lines I don't cross — the things Divine Godson cares about and the boundaries he keeps."
    },
    catalogue: {
      title: "Catalogue — The Universe of Tiddle",
      desc: "Filed under a life in progress — turning points, eras, lessons and quiet shifts."
    },
    garden: {
      title: "Garden — The Universe of Tiddle",
      desc: "Nothing here is finished on purpose. Ideas, questions, research trails and code notes."
    },
    contact: {
      title: "Contact — The Universe of Tiddle",
      desc: "The door, unlocked. Reach Divine Godson for projects, ideas and good conversations."
    },
    goals: {
      title: "Goals — The Universe of Tiddle",
      desc: "Who and what it's all for — real skill, real freedom, and the people who mattered first."
    }
  };

  function validRoute(route) {
    return Object.prototype.hasOwnProperty.call(ROUTES, route) ? route : "home";
  }

  function getRouteFromHash() {
    return validRoute((location.hash || "").replace("#", "").trim());
  }

  function navigateTo(route) {
    route = validRoute(route);
    if (location.hash === "#" + route) {
      showRoute(route);
    } else {
      location.hash = route;
    }
  }

  function showRoute(route) {
    route = validRoute(route);

    document.querySelectorAll(".view").forEach(function (view) {
      var isTarget = view.id === "view-" + route;
      view.classList.toggle("is-active", isTarget);
      view.hidden = !isTarget;
    });

    document.body.dataset.view = route;

    document.title = ROUTES[route].title;

    var meta = document.querySelector('meta[name="description"]');
    if (meta) { meta.setAttribute("content", ROUTES[route].desc); }

    document.querySelectorAll("[data-route]").forEach(function (link) {
      if (link.dataset.route === route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    // keep "the deep" highlighted while browsing any of its rooms
    document.querySelectorAll(".header-nav a").forEach(function (link) {
      var target = link.dataset.route;
      var isCurrent = target === route || (target === "about" && DEEP_ORDER.indexOf(route) !== -1);
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    // move focus to the new page's heading for keyboard + screen reader users
    var heading = document.querySelector("#view-" + route + " h1, #view-" + route + " h2");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }

    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    updateProgress();

    setupReveal(document.getElementById("view-" + route));
  }

  /* =====================================================
     3. CHAPTER NAV (prev / next, auto-injected)
     ===================================================== */

  var SURFACE_ORDER = ["vibe", "projects", "skills", "about"];
  var DEEP_ORDER = ["origin", "now", "project-stories", "principles", "catalogue", "garden", "goals", "contact"];
  var NICE_NAMES = {
    vibe: "Vibe", projects: "Projects", skills: "Skills", about: "The Deep",
    origin: "Origin", now: "Now", "project-stories": "Stories",
    principles: "Principles", catalogue: "Catalogue", garden: "Garden",
    goals: "Goals", contact: "Contact"
  };

  function injectChapterNav() {
    var orders = [SURFACE_ORDER, DEEP_ORDER];

    orders.forEach(function (order) {
      order.forEach(function (route, idx) {
        var view = document.getElementById("view-" + route);
        if (!view) { return; }
        var shell = view.querySelector(".page-shell");
        if (!shell || shell.querySelector(".chapter-nav")) { return; }

        var prev = idx > 0 ? order[idx - 1] : null;
        var next = idx < order.length - 1 ? order[idx + 1] : null;

        var nav = document.createElement("nav");
        nav.className = "chapter-nav";
        nav.setAttribute("aria-label", "Chapter navigation");

        var html = "";

        if (prev) {
          html += '<a href="#' + prev + '" data-route="' + prev + '" class="chapter-nav-link">' +
            '<span class="chapter-nav-kicker">← previous</span>' +
            '<span class="chapter-nav-label">' + NICE_NAMES[prev] + "</span></a>";
        } else {
          html += '<span class="chapter-nav-spacer"></span>';
        }

        if (next) {
          html += '<a href="#' + next + '" data-route="' + next + '" class="chapter-nav-link chapter-nav-link--next">' +
            '<span class="chapter-nav-kicker">next →</span>' +
            '<span class="chapter-nav-label">' + NICE_NAMES[next] + "</span></a>";
        } else {
          html += '<span class="chapter-nav-spacer"></span>';
        }

        nav.innerHTML = html;
        shell.appendChild(nav);
      });
    });
  }

  /* =====================================================
     4. UTILITIES
     ===================================================== */

  var toastTimer = null;

  function showToast(text) {
    var toast = document.getElementById("toast");
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function highlightStory() {
    var selected = sessionStorage.getItem("tiddleSelectedStory");
    if (!selected) { return; }

    var card = document.querySelector('[data-story-card="' + selected + '"]');
    sessionStorage.removeItem("tiddleSelectedStory");
    if (!card) { return; }

    setTimeout(function () {
      card.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      card.classList.add("is-highlighted");
      setTimeout(function () { card.classList.remove("is-highlighted"); }, 3200);
    }, 450);
  }

  /* =====================================================
     5. SCROLL REVEALS
     ===================================================== */

  var revealObserver = null;

  function setupReveal(view) {
    if (reducedMotion || !("IntersectionObserver" in window) || !view) { return; }

    if (!revealObserver) {
      document.documentElement.classList.add("js-reveal");
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) { return; }
          entry.target.classList.add("is-revealed");
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.06, rootMargin: "0px 0px -5% 0px" });
    }

    view.querySelectorAll(
      ".page-shell .paper-card, .page-shell .glass-card, .page-shell .photo-band, .page-shell .chapter-nav, .page-shell .page-ending"
    ).forEach(function (node) {
      if (node.dataset.revealReady) { return; }
      node.dataset.revealReady = "true";
      node.classList.add("reveal-item");
      revealObserver.observe(node);
    });
  }

  /* =====================================================
     6. THE EXPERIENCE LAYER
     imagery for the deep rooms, reveals, tilt, magnetic
     buttons, cursor aura, hero parallax and chrome.
     ===================================================== */

  var DEEP_VISUALS = {
    origin: {
      src: "assets/about-origin.webp",
      alt: "City lights at dusk",
      kicker: "room 01 — origin",
      title: "The long way to the internet",
      text: "One question from my mum, then networking, programming, Web3 curiosity and learning to use AI without letting it do the thinking."
    },
    now: {
      src: "assets/about-now.webp",
      alt: "Laptop open on a tidy desk",
      kicker: "room 02 — now",
      title: "The current chapter, unfiltered",
      text: "Live sites, real users, real feedback — and a lot of small things currently under construction."
    },
    "project-stories": {
      src: "assets/about-stories.webp",
      alt: "Notebook and coffee on a desk",
      kicker: "room 03 — stories",
      title: "Behind every build",
      text: "Rough ideas, broken layouts, wrong turns and the small wins that kept each project moving."
    },
    principles: {
      src: "assets/about-principles.webp",
      alt: "Sunlight breaking over a mountain landscape",
      kicker: "room 04 — principles",
      title: "The lines I don't cross",
      text: "The standards I keep showing up for, and the things I won't trade for a shortcut."
    },
    catalogue: {
      src: "assets/about-catalogue.webp",
      alt: "Rows of books in a library",
      kicker: "room 05 — catalogue",
      title: "Every lesson, catalogued",
      text: "Turning points, eras and quiet shifts — filed under a life in progress."
    },
    garden: {
      src: "assets/about-garden.webp",
      alt: "Green leaves growing toward the light",
      kicker: "room 06 — garden",
      title: "Seeds I haven't planted yet",
      text: "Ideas, questions, research trails and code notes still taking root."
    },
    goals: {
      src: "assets/about-goals.webp",
      alt: "Friends working together around a table",
      kicker: "room 08 — goals",
      title: "Who and what it's all for",
      text: "Real skill, real freedom, and the people who mattered first."
    },
    contact: {
      src: "assets/about-contact.webp",
      alt: "A hand writing in a notebook by warm light",
      kicker: "room 07 — contact",
      title: "The door, unlocked",
      text: "Every good conversation starts with a good question. Bring yours."
    }
  };

  function injectDeepVisuals() {
    Object.keys(DEEP_VISUALS).forEach(function (route) {
      var data = DEEP_VISUALS[route];
      var shell = document.querySelector("#view-" + route + " .page-shell");
      if (!shell || shell.querySelector(".chapter-visual")) { return; }
      var head = shell.querySelector(".page-head");
      if (!head) { return; }

      var figure = document.createElement("figure");
      figure.className = "chapter-visual";
      figure.setAttribute("data-reveal", "");
      figure.innerHTML =
        '<img src="' + data.src + '" width="1200" height="600" alt="' + data.alt + '" loading="lazy" decoding="async" />' +
        '<figcaption class="chapter-visual__copy">' +
          '<span class="chapter-visual__kicker">' + data.kicker + "</span>" +
          "<b>" + data.title + "</b>" +
          "<span>" + data.text + "</span>" +
        "</figcaption>";
      shell.insertBefore(figure, head);
    });
  }

  var experienceObserver = null;

  function initReveals() {
    if (reducedMotion || !("IntersectionObserver" in window)) { return; }

    document.documentElement.classList.add("js-reveal");

    if (!experienceObserver) {
      experienceObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) { return; }
          entry.target.classList.add("is-revealed");
          experienceObserver.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    }

    var nodes = document.querySelectorAll("[data-reveal], .atlas-card, .chapter-visual");
    nodes.forEach(function (node, i) {
      if (node.dataset.expReady) { return; }
      node.dataset.expReady = "true";
      node.style.setProperty("--reveal-delay", ((i % 4) * 70) + "ms");
      experienceObserver.observe(node);
    });
  }

  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function setupTiltFor(card) {
    if (card.dataset.tiltReady) { return; }
    card.dataset.tiltReady = "true";
    card.setAttribute("data-tilt", "");

    var raf = null;
    var max = card.classList.contains("channel") ? 2.5 : (card.matches(".project-card, .case-card") ? 2.2 : 4.5);

    card.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") { return; }
      var rect = card.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;

      card.classList.add("is-tilting");
      if (raf) { return; }

      raf = requestAnimationFrame(function () {
        raf = null;
        card.style.setProperty("--ry", ((px - 0.5) * max * 2).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * max * 2).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
    });

    card.addEventListener("pointerleave", function () {
      card.classList.remove("is-tilting");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "50%");
    });
  }

  function initTilt() {
    if (reducedMotion || !finePointer) { return; }
    document.querySelectorAll("[data-tilt], .project-card, .case-card").forEach(setupTiltFor);
  }

  function initMagnetic() {
    if (reducedMotion || !finePointer) { return; }

    document.querySelectorAll(".magnet-btn").forEach(function (btn) {
      btn.addEventListener("pointermove", function (event) {
        var rect = btn.getBoundingClientRect();
        var x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
        var y = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
        btn.style.setProperty("--tx", x.toFixed(1) + "px");
        btn.style.setProperty("--ty", y.toFixed(1) + "px");
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.setProperty("--tx", "0px");
        btn.style.setProperty("--ty", "0px");
      });
    });
  }

  function initCursorAura() {
    var aura = document.getElementById("cursor-aura");
    if (!aura || reducedMotion || !finePointer) { return; }

    var queued = false;
    var lastX = 0;
    var lastY = 0;

    window.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") { return; }
      lastX = event.clientX;
      lastY = event.clientY;
      if (queued) { return; }
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        aura.style.setProperty("--cx", lastX + "px");
        aura.style.setProperty("--cy", lastY + "px");
      });
    }, { passive: true });
  }

  function initHeroParallax() {
    var stage = document.querySelector(".hero-stage");
    var orbit = document.querySelector("[data-orbit]");
    if (!stage || !orbit || reducedMotion || !finePointer) { return; }

    stage.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") { return; }
      var rect = stage.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width - 0.5;
      var py = (event.clientY - rect.top) / rect.height - 0.5;
      orbit.style.setProperty("--px", (-px * 0.9).toFixed(3));
      orbit.style.setProperty("--py", (-py * 0.9).toFixed(3));
    });

    stage.addEventListener("pointerleave", function () {
      orbit.style.setProperty("--px", "0");
      orbit.style.setProperty("--py", "0");
    });
  }

  var progressQueued = false;

  function updateProgress() {
    var bar = document.getElementById("page-progress-bar");
    if (!bar) { return; }
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.setProperty("--progress", value.toFixed(4));
  }

  function initProgress() {
    updateProgress();
    window.addEventListener("scroll", function () {
      if (progressQueued) { return; }
      progressQueued = true;
      requestAnimationFrame(function () {
        progressQueued = false;
        updateProgress();
      });
    }, { passive: true });
    window.addEventListener("resize", updateProgress);
  }

  function initVeil() {
    var veil = document.getElementById("intro-veil");
    if (!veil || reducedMotion) { return; }

    document.documentElement.classList.add("js-intro");

    function dismiss() {
      if (veil.classList.contains("is-done")) { return; }
      veil.classList.add("is-done");
      window.setTimeout(function () {
        document.documentElement.classList.remove("js-intro");
      }, 850);
    }

    window.setTimeout(dismiss, 700);
    window.addEventListener("load", function () {
      window.setTimeout(dismiss, 250);
    }, { once: true });
    window.addEventListener("keydown", dismiss, { once: true });
    window.addEventListener("pointerdown", dismiss, { once: true });
  }

  function initClock() {
    var node = document.getElementById("signal-clock");
    if (!node) { return; }

    function tick() {
      var now = new Date();
      var hh = String(now.getUTCHours()).padStart(2, "0");
      var mm = String(now.getUTCMinutes()).padStart(2, "0");
      var ss = String(now.getUTCSeconds()).padStart(2, "0");
      node.textContent = "UTC " + hh + ":" + mm + ":" + ss;
    }

    tick();
    window.setInterval(tick, 1000);
  }

  function initScrollTo() {
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-scroll-to]");
      if (!trigger) { return; }
      var target = document.querySelector(trigger.dataset.scrollTo);
      if (!target) { return; }
      event.preventDefault();

      function go() {
        var y = target.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top: y, behavior: reducedMotion ? "auto" : "smooth" });
      }

      if (document.body.dataset.view !== "home") {
        navigateTo("home");
        window.setTimeout(go, 420);
      } else {
        go();
      }
    });
  }

  function initExperience() {
    injectDeepVisuals();
    initReveals();
    initTilt();
    initMagnetic();
    initCursorAura();
    initHeroParallax();
    initProgress();
    initVeil();
    initClock();
    initScrollTo();
  }

  /* =====================================================
     BOOT
     ===================================================== */

  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("year").textContent = new Date().getFullYear();

    /* star maps */
    new StarMap({
      id: "home",
      idleText: "Point at a star — then click OPEN.",
      stars: [
        { name: "Skills", desc: "the craft, honestly measured", x: 290, y: 96, route: "skills", below: true },
        { name: "Vibe", desc: "what the days sound and taste like", x: 96, y: 316, route: "vibe", below: false },
        { name: "Projects", desc: "the things I built — and broke, and fixed", x: 484, y: 316, route: "projects", below: false },
        { name: "About", desc: "the deep end — eight rooms down", x: 290, y: 536, route: "about", below: false }
      ],
      onTravel: function (name, route) {
        showToast("Off to " + name + "…");
        setTimeout(function () { navigateTo(route); }, 320);
      }
    });

    new StarMap({
      id: "about",
      unit: "room",
      idleText: "Point at a room — then click OPEN.",
      stars: [
        { name: "Origin", desc: "the long way to the internet", x: 160, y: 212, route: "origin", below: false },
        { name: "Stories", desc: "behind every build", x: 290, y: 92, route: "project-stories", below: true },
        { name: "Now", desc: "the current chapter, unfiltered", x: 420, y: 212, route: "now", below: false },
        { name: "Principles", desc: "the lines I don't cross", x: 168, y: 404, route: "principles", below: true },
        { name: "Catalogue", desc: "every lesson, catalogued", x: 412, y: 404, route: "catalogue", below: true },
        { name: "Goals", desc: "who and what it's all for", x: 130, y: 512, route: "goals", below: true },
        { name: "Contact", desc: "the door, unlocked", x: 290, y: 560, route: "contact", below: true },
        { name: "Garden", desc: "seeds I haven't planted yet", x: 450, y: 512, route: "garden", below: true }
      ],
      onTravel: function (name, route) {
        showToast("Off to " + name + "…");
        setTimeout(function () { navigateTo(route); }, 320);
      }
    });

    injectChapterNav();
    initExperience();

    /* route links (delegated — also catches the injected chapter nav) */
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-route]");
      if (!link) { return; }
      event.preventDefault();
      navigateTo(link.dataset.route);
    });

    /* story links remember their target, then route */
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-story]");
      if (!link) { return; }
      sessionStorage.setItem("tiddleSelectedStory", link.dataset.story);
    });

    window.addEventListener("hashchange", function () {
      var route = getRouteFromHash();
      showRoute(route);
      if (route === "project-stories") { highlightStory(); }
    });

    var initial = getRouteFromHash();
    if (!location.hash) {
      history.replaceState(null, "", "#home");
    }
    showRoute(initial);
    if (initial === "project-stories") { highlightStory(); }
  });
})();
