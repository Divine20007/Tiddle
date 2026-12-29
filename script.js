document.addEventListener("DOMContentLoaded", () => {
  const validRoutes = [
    "home",
    "vibe",
    "projects",
    "skills",
    "about",
    "origin",
    "now",
    "project-stories",
    "principles",
    "catalogue",
    "garden",
    "contact",
    "goals"
  ];

  const views = Array.from(document.querySelectorAll("[data-view]"));
  const routeLinks = Array.from(document.querySelectorAll("[data-route]"));
  const mobileMenu = document.getElementById("mobileMenu");
  const menuToggle = document.getElementById("menuToggle");
  const year = document.getElementById("year");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  year.textContent = new Date().getFullYear();

  function getRouteFromHash() {
    const route = window.location.hash.replace("#", "").trim();
    return validRoutes.includes(route) ? route : "home";
  }

  function resetEnterAnimations(view) {
    const animatedItems = view.querySelectorAll(".reveal-on-enter");

    animatedItems.forEach((item) => {
      item.style.animation = "none";
      item.offsetHeight;
      item.style.animation = "";
    });
  }

  function closeMobileMenu() {
    mobileMenu.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  }

  function showRoute(route) {
    const nextRoute = validRoutes.includes(route) ? route : "home";
    const nextView = document.querySelector(`[data-view="${nextRoute}"]`);

    if (!nextView) return;

    const switchView = () => {
      views.forEach((view) => {
        const isTarget = view === nextView;

        view.hidden = !isTarget;
        view.classList.toggle("is-active", isTarget);
      });

     resetEnterAnimations(nextView);
closeMobileMenu();

requestAnimationFrame(() => {
  const activeWheel = nextView.querySelector("[data-wheel]");

  if (!activeWheel) return;

  const wheelInstance = navigationWheels.find(
    (wheel) => wheel.element === activeWheel
  );

  wheelInstance?.render();
});

if (nextView.classList.contains("view--page")) {
  window.scrollTo({
    top: 0,
    behavior: reducedMotion.matches ? "auto" : "smooth"
  });
} else {
  window.scrollTo({ top: 0, behavior: "auto" });
}
      document.title =
        nextRoute === "home"
          ? "The Universe of Tiddle"
          : `${nextRoute.replace(/-/g, " ")} — The Universe of Tiddle`;

              // Mark the active route link for screen readers + QA CSS
    document.querySelectorAll("[data-route]").forEach((link) => {
      if (link.dataset.route === nextRoute) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    };

    if (
      !reducedMotion.matches &&
      typeof document.startViewTransition === "function"
    ) {
      document.startViewTransition(switchView);
    } else {
      switchView();
    }
  }

  function navigateTo(route) {
    const nextRoute = validRoutes.includes(route) ? route : "home";

    if (window.location.hash === `#${nextRoute}`) {
      showRoute(nextRoute);
      return;
    }

    window.location.hash = nextRoute;
  }

    // Event delegation for [data-route] links — also handles dynamically added links
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-route]");
    if (!link) return;

    const route = link.dataset.route;
    if (!route) return;

    event.preventDefault();
    navigateTo(route);
  });

  window.addEventListener("hashchange", () => {
    showRoute(getRouteFromHash());
  });

  menuToggle.addEventListener("click", () => {
    const willOpen = mobileMenu.hidden;

    mobileMenu.hidden = !willOpen;
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    menuToggle.setAttribute(
      "aria-label",
      willOpen ? "Close navigation" : "Open navigation"
    );
  });

  document.addEventListener("click", (event) => {
    if (
      !mobileMenu.hidden &&
      !mobileMenu.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMobileMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  class NavigationWheel {
  constructor(element) {
    this.element = element;
    this.rotor = element.querySelector(".wheel-rotor");
    this.nodes = Array.from(element.querySelectorAll(".wheel-node"));
    this.openButton = element.querySelector(".wheel-open");

    this.rotation = 20;
    this.dragging = false;
    this.pointerId = null;
    this.lastAngle = 0;
    this.startX = 0;
    this.startY = 0;
    this.dragDistance = 0;
    this.frame = null;
    this.pendingWheelDelta = 0;

        this.selectedNode = null;

    this.velocity = 0;
    this.lastMoveTime = 0;
    this.momentumFrame = null;

    this.idleTimer = null;
    this.idleFrame = null;
    this.isIdle = false;
    this.tiltEnabled =
      window.matchMedia("(pointer: fine)").matches && !reducedMotion.matches;

    /*
      -90 degrees means the top of the circle: 12 o'clock.
      That is where your fixed arrow points.
    */
    this.selectorAngle = -90;

    /*
      How close a node must be to the arrow before it glows.
      22 feels forgiving without selecting the wrong node.
    */
    this.selectionThreshold = 12;

        this.bindEvents();
    this.render();
    this.resetIdleTimer();
  }

  getPointerAngle(clientX, clientY) {
    const rect = this.element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    return Math.atan2(clientY - centerY, clientX - centerX) * (180 / Math.PI);
  }

  normalizeAngle(angle) {
    let value = angle;

    while (value > 180) value -= 360;
    while (value < -180) value += 360;

    return value;
  }

  getRadius() {
    const computedStyle = window.getComputedStyle(this.element);
    const radius = parseFloat(computedStyle.getPropertyValue("--node-radius"));

    if (Number.isFinite(radius)) return radius;

    return this.element.getBoundingClientRect().width * 0.38;
  }

  updateSelectedNode() {
    let closestNode = null;
    let closestDistance = Infinity;

    this.nodes.forEach((node) => {
      const baseAngle = Number(node.dataset.angle);
      const actualAngle = baseAngle + this.rotation;

      const distance = Math.abs(
        this.normalizeAngle(actualAngle - this.selectorAngle)
      );

      if (distance < closestDistance) {
        closestDistance = distance;
        closestNode = node;
      }
    });

    const hasSelection =
      closestNode && closestDistance <= this.selectionThreshold;

        this.nodes.forEach((node) => {
      const isSelected = node === closestNode && hasSelection;
      node.classList.toggle("is-selected", isSelected);
      node.setAttribute("aria-current", isSelected ? "true" : "false");
      node.removeAttribute("aria-disabled");
      node.setAttribute("tabindex", "0");
    });

        const previousSelected = this.selectedNode;
    this.selectedNode = hasSelection ? closestNode : null;

    if (this.selectedNode && this.selectedNode !== previousSelected) {
      this.triggerBurst();
      this.triggerWake(this.selectedNode);
    }

    if (this.openButton) {
      this.openButton.disabled = !this.selectedNode;
      this.openButton.classList.toggle(
        "is-visible",
        Boolean(this.selectedNode)
      );

      if (this.selectedNode) {
        const label = this.selectedNode.textContent.trim();

        this.openButton.setAttribute("aria-label", `Open ${label}`);
      } else {
        this.openButton.setAttribute("aria-label", "Open selected menu");
      }
    }

        this.element.classList.toggle("has-selection", Boolean(this.selectedNode));

            const hud = this.element.closest(".view")?.querySelector(".wheel-hud-label");
    if (hud) {
      if (this.selectedNode) {
        hud.textContent = `${this.selectedNode.querySelector(".node-number")?.textContent || ""} · ${this.selectedNode.querySelector(".node-label")?.textContent || "Open"}`;
      } else {
        hud.textContent = "Drag the orbit";
      }
    }
  }


  triggerBurst() {
    const burst = this.element.querySelector(".wheel-burst");
    if (!burst) return;
    burst.classList.remove("is-bursting");
    void burst.offsetWidth;
    burst.classList.add("is-bursting");
  }

  triggerWake(node) {
    node.classList.remove("is-waking");
    void node.offsetWidth;
    node.classList.add("is-waking");
    node.addEventListener(
      "animationend",
      () => node.classList.remove("is-waking"),
      { once: true }
    );
  }

    render(idleOffset = 0) {
    const radius = this.getRadius();
    const displayRotation = this.rotation + idleOffset;

    this.rotor.style.transform = `rotate(${displayRotation}deg)`;

    this.nodes.forEach((node) => {
      const baseAngle = Number(node.dataset.angle);
      const radians = baseAngle * (Math.PI / 180);
      const x = Math.cos(radians) * radius;
      const y = Math.sin(radians) * radius;

      node.style.transform =
        `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${-displayRotation}deg)`;
    });

    this.updateSelectedNode();
  }

  getNearestNodeAngle() {
    let best = null;
    let bestDist = Infinity;

    this.nodes.forEach((node) => {
      const baseAngle = Number(node.dataset.angle);
      const targetRotation = this.selectorAngle - baseAngle;
      const dist = Math.abs(this.normalizeAngle(targetRotation - this.rotation));

      if (dist < bestDist) {
        bestDist = dist;
        best = this.normalizeAngle(targetRotation);
      }
    });

    return best;
  }

  startMomentum() {
    const friction = 0.94;
    const minVelocity = 0.02;
    const snapStrength = 0.18;

    const step = () => {
      this.rotation += this.velocity * 16;
      this.velocity *= friction;

      if (Math.abs(this.velocity) < minVelocity) {
        const nearest = this.getNearestNodeAngle();
        if (nearest !== null) {
          const diff = this.normalizeAngle(nearest - this.rotation);
          if (Math.abs(diff) < 0.3) {
            this.rotation = nearest;
            this.render();
            this.momentumFrame = null;
            return;
          }
          this.rotation += diff * snapStrength;
        } else {
          this.render();
          this.momentumFrame = null;
          return;
        }
      }

      this.render();
      this.momentumFrame = requestAnimationFrame(step);
    };

    this.momentumFrame = requestAnimationFrame(step);
  }

  queueRender() {
    if (this.frame) return;

    this.frame = requestAnimationFrame(() => {
      this.render();
      this.frame = null;
    });
  }

  startDrag(event) {
    if (
      event.target.closest(".wheel-open") ||
      event.target.closest(".wheel-node")
    ) {
      return;
    }
         if (this.momentumFrame) {
      cancelAnimationFrame(this.momentumFrame);
      this.momentumFrame = null;
    }
    this.velocity = 0;
    this.lastMoveTime = 0;

    this.resetIdleTimer();
    this.resetTilt();

    this.dragging = true;
    this.pointerId = event.pointerId;
    this.lastAngle = this.getPointerAngle(event.clientX, event.clientY);
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.dragDistance = 0;

    this.element.classList.add("is-dragging");

    if (this.element.setPointerCapture) {
      this.element.setPointerCapture(event.pointerId);
    }
  }

  moveDrag(event) {
    if (!this.dragging || event.pointerId !== this.pointerId) return;

    const nextAngle = this.getPointerAngle(event.clientX, event.clientY);
    const delta = this.normalizeAngle(nextAngle - this.lastAngle);

    const now = performance.now();
  const dt = now - (this.lastMoveTime || now);
  if (dt > 0) this.velocity = delta / dt;
  this.lastMoveTime = now;

    this.rotation += delta;
    this.lastAngle = nextAngle;

    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;
    this.dragDistance = Math.sqrt(dx * dx + dy * dy);

    this.queueRender();
  }

  endDrag(event) {
    if (event.pointerId !== this.pointerId) return;

    this.dragging = false;
    this.pointerId = null;
    this.element.classList.remove("is-dragging");

    if (
      this.element.hasPointerCapture &&
      this.element.hasPointerCapture(event.pointerId)
    ) {
      this.element.releasePointerCapture(event.pointerId);
    }
        this.startMomentum();
  }

    handleTilt(event) {
    if (this.dragging) return;

    const rect = this.element.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    const maxTilt = 25;

    const rotateY = relX * maxTilt * 2;
    const rotateX = -relY * maxTilt * 2;

    this.element.style.transform =
      `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  }

  resetTilt() {
    this.element.style.transform = "";
  }

  resetIdleTimer() {
    clearTimeout(this.idleTimer);

    if (this.isIdle) {
      this.stopIdleBreathing();
    }

    this.idleTimer = setTimeout(() => this.startIdleBreathing(), 4000);
  }

  startIdleBreathing() {
    if (this.dragging || reducedMotion.matches) return;

    this.isIdle = true;
    const start = performance.now();

    const loop = (now) => {
      if (!this.isIdle) return;

      const elapsed = now - start;
      const offset = Math.sin(elapsed / 1400) * 2.5;

      this.render(offset);
      this.idleFrame = requestAnimationFrame(loop);
    };

    this.idleFrame = requestAnimationFrame(loop);
  }

  stopIdleBreathing() {
    this.isIdle = false;

    if (this.idleFrame) {
      cancelAnimationFrame(this.idleFrame);
      this.idleFrame = null;
    }

    this.render();
  }

    rotateFromScroll(event) {
    event.preventDefault();

    this.resetIdleTimer();

    this.pendingWheelDelta += event.deltaY * 0.15;

    if (this.frame) return;

    this.frame = requestAnimationFrame(() => {
      this.rotation += this.pendingWheelDelta;
      this.pendingWheelDelta = 0;
      this.render();
      this.frame = null;
    });
  }

  openSelectedNode() {
    if (!this.selectedNode) return;

    const route = this.selectedNode.dataset.route;

    if (!route || !validRoutes.includes(route)) return;

    navigateTo(route);
  }

  bindEvents() {
    this.element.addEventListener("pointerdown", (event) =>
      this.startDrag(event)
    );

    this.element.addEventListener("pointermove", (event) =>
      this.moveDrag(event)
    );

    this.element.addEventListener("pointerup", (event) =>
      this.endDrag(event)
    );

    this.element.addEventListener("pointercancel", (event) =>
      this.endDrag(event)
    );

    this.element.addEventListener(
      "wheel",
      (event) => this.rotateFromScroll(event),
      { passive: false }
    );

        this.nodes.forEach((node) => {
      node.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        const route = node.dataset.route;
        if (!route) return;

        if (node.classList.contains("is-selected")) {
          navigateTo(route);
          return;
        }

        const baseAngle = Number(node.dataset.angle);
        const targetRotation = this.selectorAngle - baseAngle;
        const delta = this.normalizeAngle(targetRotation - this.rotation);

        this.rotation += delta;
        this.velocity = 0;
        this.render();
        this.triggerBurst();
        this.triggerWake(node);
        this.resetIdleTimer();
      });

      node.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          node.click();
        }
      });
    });

        if (this.openButton) {
      this.openButton.addEventListener("click", () => {
        this.openSelectedNode();
      });
    }

    if (this.tiltEnabled) {
      this.element.addEventListener("mousemove", (event) =>
        this.handleTilt(event)
      );
      this.element.addEventListener("mouseleave", () => this.resetTilt());
    }

        this.element.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 15 : -15;
      this.rotation += step;
      this.velocity = 0;
      this.render();
      this.resetIdleTimer();
    });

    window.addEventListener("resize", () => this.queueRender());
  }
}
  const navigationWheels = Array.from(
  document.querySelectorAll("[data-wheel]")
).map((wheel) => new NavigationWheel(wheel));

  // Auto-inject prev/next chapter nav on About sub-pages
  (function injectChapterNav() {
    const chapters = [
      "origin",
      "now",
      "project-stories",
      "principles",
      "catalogue",
      "garden",
      "contact",
      "goals"
    ];
    const labelFor = (route) =>
      route
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    chapters.forEach((route, idx) => {
      const view = document.querySelector(`[data-view="${route}"]`);
      if (!view) return;

      const shell = view.querySelector(".page-shell");
      if (!shell || shell.querySelector(".chapter-nav")) return;

      const prev = idx > 0 ? chapters[idx - 1] : null;
      const next = idx < chapters.length - 1 ? chapters[idx + 1] : null;

      const nav = document.createElement("nav");
      nav.className = "chapter-nav";
      nav.setAttribute("aria-label", "About chapter navigation");

      nav.innerHTML = `
        ${
          prev
            ? `<a href="#${prev}" data-route="${prev}" class="chapter-nav-link">
                 <span class="chapter-nav-kicker">← Previous chapter</span>
                 <span class="chapter-nav-label">${labelFor(prev)}</span>
               </a>`
            : `<span class="chapter-nav-spacer"></span>`
        }
        ${
          next
            ? `<a href="#${next}" data-route="${next}" class="chapter-nav-link chapter-nav-link--next">
                 <span class="chapter-nav-kicker">Next chapter →</span>
                 <span class="chapter-nav-label">${labelFor(next)}</span>
               </a>`
            : `<span class="chapter-nav-spacer"></span>`
        }
      `;

      const backLink = shell.querySelector(".back-link");
      if (backLink) backLink.after(nav);
      else shell.prepend(nav);
    });
  })();

  if (!window.location.hash || !validRoutes.includes(getRouteFromHash())) {
    window.location.hash = "home";
  } else {
    showRoute(getRouteFromHash());
  }

    /* =====================================================
     PROJECT STORY ROUTING
     Opens Project Stories and highlights the right story.
     ===================================================== */

  const storyLinks = document.querySelectorAll("[data-story]");
  const storyCards = document.querySelectorAll("[data-story-card]");

  storyLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const storyName = link.dataset.story;

      sessionStorage.setItem("tiddleSelectedStory", storyName);
    });
  });

  function highlightSelectedStory() {
    const selectedStory = sessionStorage.getItem("tiddleSelectedStory");

    if (!selectedStory) return;

    const targetCard = document.querySelector(
      `[data-story-card="${selectedStory}"]`
    );

    if (!targetCard) return;

    storyCards.forEach((card) => {
      card.classList.remove("is-highlighted");
    });

    window.setTimeout(() => {
      targetCard.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      targetCard.classList.add("is-highlighted");

      window.setTimeout(() => {
        targetCard.classList.remove("is-highlighted");
      }, 3000);

      sessionStorage.removeItem("tiddleSelectedStory");
    }, 500);
  }

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#project-stories") {
      highlightSelectedStory();
    }
  });

  if (window.location.hash === "#project-stories") {
    highlightSelectedStory();
  }

    // Close mobile menu when any link inside it is tapped (routes + socials)
  mobileMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    closeMobileMenu();
  });

    // Background video: respect reduced-motion + save battery when hidden
  (function handleBackgroundVideo() {
    const video = document.querySelector(".background-video");
    if (!video) return;

    const applyMotionPref = () => {
      if (reducedMotion.matches) {
        video.pause();
        video.removeAttribute("autoplay");
        document.body.classList.add("video-paused");
      } else {
        document.body.classList.remove("video-paused");
        video.play().catch(() => {});
      }
    };

    applyMotionPref();
    reducedMotion.addEventListener?.("change", applyMotionPref);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        video.pause();
      } else if (!reducedMotion.matches) {
        video.play().catch(() => {});
      }
    });
  })();
});