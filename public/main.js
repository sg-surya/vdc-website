/* ============================================================
   VDC — interaction direction
   Lenis + GSAP + ScrollTrigger
   ============================================================ */

(function () {
  "use strict";

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var docEl = document.documentElement;
  var body = document.body;
  var loader = document.getElementById("loader");
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function showStatic() {
    if (loader) loader.style.display = "none";
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
  }

  if (!gsap || !ScrollTrigger) {
    showStatic();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 1 });

  var lenis = null;
  if (!prefersReduced && window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Navigation / scroll state ---------- */

  var header = document.getElementById("header");
  var progressBar = document.getElementById("progressBar");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));

  function updateScrollUI() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 50);
    if (progressBar) {
      var max = docEl.scrollHeight - window.innerHeight;
      var value = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + value + ")";
    }
    if (header) {
      var lightZones = document.querySelectorAll(".values");
      var isLight = false;
      for (var i = 0; i < lightZones.length; i++) {
        var r = lightZones[i].getBoundingClientRect();
        if (r.top <= 78 && r.bottom >= 78) { isLight = true; break; }
      }
      header.classList.toggle("is-light", isLight);
    }
  }
  if (lenis) {
    lenis.on("scroll", updateScrollUI);
  } else {
    window.addEventListener("scroll", updateScrollUI, { passive: true });
  }
  updateScrollUI();

  /* Active nav state */
  navLinks.forEach(function (link) {
    var id = link.getAttribute("href").replace("#", "");
    var section = document.getElementById(id);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: "top 42%",
      end: "bottom 42%",
      onToggle: function (self) {
        if (self.isActive) {
          navLinks.forEach(function (item) { item.classList.remove("is-active"); });
          link.classList.add("is-active");
        } else {
          link.classList.remove("is-active");
        }
      }
    });
  });

  /* ---------- Smooth anchors ---------- */

  function scrollToTarget(target) {
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 1.5 });
    } else {
      var top = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top, behavior: prefersReduced ? "auto" : "smooth" });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      var target = hash === "#top" ? 0 : document.querySelector(hash);
      if (!target && target !== 0) return;
      event.preventDefault();
      closeMenu();
      setTimeout(function () { scrollToTarget(target); }, 120);
    });
  });

  /* ---------- Mobile menu ---------- */

  var menu = document.getElementById("menu");
  var menuToggle = document.getElementById("menuToggle");
  var menuLabel = menuToggle ? menuToggle.querySelector(".menu-toggle-text") : null;

  function openMenu() {
    if (!menu || !menuToggle) return;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
    if (menuLabel) menuLabel.textContent = "Close";
    if (lenis) lenis.stop();
    body.style.overflow = "hidden";
    var first = menu.querySelector("nav a");
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
  }

  function closeMenu() {
    if (!menu || !menuToggle || !menu.classList.contains("is-open")) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    if (menuLabel) menuLabel.textContent = "Menu";
    body.style.overflow = "";
    if (lenis) lenis.start();
    menuToggle.focus({ preventScroll: true });
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      if (menu.classList.contains("is-open")) closeMenu();
      else openMenu();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  /* ---------- Split helpers ---------- */

  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.trim()) nodes.push(node);
    }
    nodes.forEach(function (textNode) {
      var fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(part));
        } else {
          var span = document.createElement("span");
          span.className = "word";
          span.textContent = part;
          fragment.appendChild(span);
        }
      });
      if (textNode.parentNode) textNode.parentNode.replaceChild(fragment, textNode);
    });
    return el.querySelectorAll(".word");
  }

  /* ---------- First paint / preloader ---------- */

  function heroIntro() {
    if (window.VDCScene) window.VDCScene.intro();
    if (prefersReduced) return;
    gsap.from("[data-hero-line]", {
      yPercent: 118,
      duration: 1.4,
      stagger: 0.12,
      ease: "expo.out",
      delay: 0.05
    });
    gsap.from("[data-hero-meta]", { opacity: 0, y: 12, duration: 1, delay: 0.15 });
    gsap.from("[data-hero-item]", {
      opacity: 0,
      y: 26,
      duration: 1.15,
      stagger: 0.12,
      delay: 0.3
    });
  }

  function beginExperience() {
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
    if (lenis) lenis.start();
    heroIntro();
  }

  if (prefersReduced) {
    if (loader) loader.remove();
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
    if (window.VDCScene) window.VDCScene.intro();
  } else {
    if (lenis) lenis.stop();
    var counter = { value: 0 };
    var countEl = loader ? loader.querySelector(".loader-count") : null;
    var introTimeline = gsap.timeline({
      onComplete: function () {
        if (loader) {
          loader.remove();
          ScrollTrigger.refresh();
        }
        body.classList.remove("is-loading");
        body.classList.add("is-ready");
        if (lenis) lenis.start();
      }
    });

    introTimeline
      .to(counter, {
        value: 100,
        duration: 1.05,
        ease: "power2.inOut",
        onUpdate: function () {
          if (countEl) countEl.textContent = String(Math.round(counter.value)).padStart(3, "0");
        }
      }, 0)
      .from(".loader-brand", { opacity: 0, yPercent: 22, duration: 0.9, ease: "expo.out" }, 0)
      .to(".loader-bar", { scaleX: 1, duration: 1.05, ease: "power2.inOut" }, 0)
      .to(".loader-center", { opacity: 0, y: -18, duration: 0.5, ease: "power2.in" }, 1.05)
      .to(".loader-top, .loader-bottom", { opacity: 0, duration: 0.4 }, 1.08)
      .add(heroIntro, 1.35);
    if (loader) {
      introTimeline.to(loader, { yPercent: -100, duration: 1.05, ease: "expo.inOut" }, 1.42);
    }
  }

  /* ---------- Reveals ---------- */

  if (!prefersReduced) {
    document.querySelectorAll("[data-lines]").forEach(function (heading) {
      var lines = heading.querySelectorAll(".line > span");
      if (!lines.length) return;
      gsap.from(lines, {
        yPercent: 112,
        duration: 1.25,
        stagger: 0.09,
        ease: "expo.out",
        scrollTrigger: { trigger: heading, start: "top 86%", once: true }
      });
    });

    gsap.utils.toArray("[data-reveal]").forEach(function (el) {
      if (el.closest(".hero")) return;
      gsap.from(el, {
        opacity: 0,
        y: 26,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true }
      });
    });

    document.querySelectorAll("[data-words]").forEach(function (el) {
      var words = splitWords(el);
      gsap.fromTo(words, { opacity: 0.12 }, {
        opacity: 1,
        stagger: 0.035,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top 82%",
          end: "bottom 56%",
          scrub: 0.7
        }
      });
    });
  }

  /* ---------- Hero scroll ---------- */

  if (!prefersReduced) {
    ScrollTrigger.create({
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      onUpdate: function (self) {
        if (window.VDCScene) window.VDCScene.setProgress(self.progress);
      }
    });

    gsap.to(".hero-main", {
      yPercent: -8,
      opacity: 0.2,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });
    gsap.to(".hero-meta, .hero-bottom", {
      opacity: 0,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "12% top", end: "55% top", scrub: true }
    });
  }

  /* ---------- Study image expansion ---------- */

  var studyMedia = document.querySelector(".study-media");
  var studyFrame = document.querySelector(".study-frame");
  if (studyFrame && studyMedia) {
    if (!prefersReduced && window.innerWidth > 900) {
      gsap.timeline({
        scrollTrigger: {
          trigger: ".study",
          start: "top 82%",
          end: "top 12%",
          scrub: 0.9
        }
      })
        .to(studyFrame, { width: "100%", height: "78vh", ease: "none" }, 0);

      gsap.fromTo(studyMedia, { yPercent: -6 }, {
        yPercent: 6,
        ease: "none",
        scrollTrigger: { trigger: ".study", start: "top bottom", end: "bottom top", scrub: true }
      });
    } else {
      gsap.from(studyFrame, {
        clipPath: "inset(14% 0% 14% 0%)",
        duration: 1.4,
        ease: "power3.out",
        scrollTrigger: { trigger: studyFrame, start: "top 88%", once: true }
      });
    }
  }

  /* ---------- Focus preview ---------- */

  if (finePointer && window.innerWidth > 960) {
    var focusSection = document.getElementById("focus");
    var preview = focusSection ? focusSection.querySelector(".focus-preview") : null;
    var previewLabel = preview ? preview.querySelector(".focus-preview-label") : null;
    var layers = preview ? preview.querySelectorAll(".pv") : [];
    var rows = focusSection ? focusSection.querySelectorAll(".focus-row") : [];

    if (preview && rows.length) {
      gsap.set(preview, { xPercent: -50, yPercent: -50 });
      var moveX = gsap.quickTo(preview, "x", { duration: 0.55, ease: "power3.out" });
      var moveY = gsap.quickTo(preview, "y", { duration: 0.55, ease: "power3.out" });
      var shown = false;

      focusSection.addEventListener("pointermove", function (event) {
        var rect = focusSection.getBoundingClientRect();
        var localX = event.clientX - rect.left;
        var localY = event.clientY - rect.top;
        var clampedX = Math.min(localX + 170, rect.width - 140);
        moveX(clampedX);
        moveY(localY);
      });

      function activatePreview(row) {
        if (!shown) {
          shown = true;
          gsap.to(preview, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" });
          preview.classList.add("is-on");
        }
        var type = row.getAttribute("data-preview");
        layers.forEach(function (layer) {
          layer.classList.toggle("is-active", layer.classList.contains("pv--" + type));
        });
        if (previewLabel) {
          var title = row.querySelector("h3");
          previewLabel.textContent = title ? title.textContent.replace(/\s+/g, " ").trim() : "VDC / Focus";
        }
      }

      rows.forEach(function (row) {
        row.addEventListener("pointerenter", function () { activatePreview(row); });
      });

      focusSection.addEventListener("pointerleave", function () {
        shown = false;
        preview.classList.remove("is-on");
        gsap.to(preview, { opacity: 0, scale: 0.94, duration: 0.35, ease: "power2.out" });
      });
    }
  }

  /* ---------- India map ---------- */

  var indiaPath = document.querySelector(".india-outline");
  var indiaDotsGroup = document.getElementById("indiaDots");
  if (indiaPath && indiaDotsGroup && indiaPath.getBBox) {
    var box = indiaPath.getBBox();
    var step = 11.5;
    var dots = [];
    var ns = "http://www.w3.org/2000/svg";

    if (typeof indiaPath.isPointInFill === "function") {
      for (var gx = box.x + 4; gx < box.x + box.width; gx += step) {
        for (var gy = box.y + 4; gy < box.y + box.height; gy += step) {
          var point = new DOMPoint(gx, gy);
          if (indiaPath.isPointInFill(point)) {
            var circle = document.createElementNS(ns, "circle");
            circle.setAttribute("cx", gx.toFixed(1));
            circle.setAttribute("cy", gy.toFixed(1));
            circle.setAttribute("r", (0.9 + Math.random() * 0.6).toFixed(2));
            circle.setAttribute("fill", Math.random() > 0.86 ? "#6fe3ec" : "#bff6fa");
            circle.setAttribute("opacity", (0.18 + Math.random() * 0.34).toFixed(2));
            indiaDotsGroup.appendChild(circle);
            dots.push(circle);
          }
        }
      }

      if (!prefersReduced && dots.length) {
        gsap.from(dots, {
          attr: { r: 0 },
          opacity: 0,
          duration: 0.55,
          ease: "power2.out",
          stagger: { each: 0.0012, from: "center" },
          scrollTrigger: { trigger: ".india-figure", start: "top 76%", once: true }
        });
      }

      var length = indiaPath.getTotalLength();
      if (!prefersReduced) {
        gsap.set(indiaPath, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(indiaPath, {
          strokeDashoffset: 0,
          duration: 2.6,
          ease: "power2.inOut",
          scrollTrigger: { trigger: ".india-figure", start: "top 74%", once: true }
        });
      }
    }
  }

  /* ---------- Horizontal grow ---------- */

  if (!prefersReduced && window.gsap.matchMedia) {
    var growMM = gsap.matchMedia();
    growMM.add("(min-width: 1025px)", function () {
      var stage = document.getElementById("growStage");
      var track = document.getElementById("growTrack");
      var growProgress = document.getElementById("growProgress");
      if (!stage || !track) return;

      var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };

      var tween = gsap.to(track, {
        x: function () { return -distance(); },
        ease: "none",
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: function () { return "+=" + distance(); },
          pin: true,
          scrub: 0.9,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            if (growProgress) growProgress.style.transform = "scaleX(" + self.progress + ")";
          }
        }
      });

      return function () {
        if (tween.scrollTrigger) tween.scrollTrigger.kill();
        tween.kill();
        gsap.set(track, { clearProps: "transform" });
      };
    });
  }

  /* ---------- Join / footer parallax ---------- */

  if (!prefersReduced) {
    gsap.fromTo(".join-word", { yPercent: 22 }, {
      yPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: ".join", start: "top bottom", end: "bottom bottom", scrub: true }
    });
    gsap.fromTo(".footer-word", { yPercent: 35 }, {
      yPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true }
    });
  }

  /* ---------- Cursor ---------- */

  if (finePointer) {
    var cursor = document.getElementById("cursor");
    var ring = cursor ? cursor.querySelector(".cursor-ring") : null;
    var label = cursor ? cursor.querySelector(".cursor-label") : null;
    if (cursor && ring) {
      body.classList.add("has-cursor");
      var cursorX = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
      var cursorY = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });

      window.addEventListener("pointermove", function (event) {
        cursor.classList.add("is-visible");
        cursorX(event.clientX);
        cursorY(event.clientY);
      }, { passive: true });

      document.addEventListener("pointerover", function (event) {
        var target = event.target.closest("a, button, [data-cursor]");
        if (!target) {
          cursor.classList.remove("is-active", "is-view");
          if (label) label.textContent = "";
          return;
        }
        cursor.classList.add("is-active");
        var mode = target.getAttribute("data-cursor");
        if (mode === "view") {
          cursor.classList.add("is-view");
          if (label) label.textContent = "Explore";
        } else if (mode === "focus") {
          cursor.classList.add("is-active");
        } else {
          cursor.classList.remove("is-view");
          if (label) label.textContent = "";
        }
      });

      document.addEventListener("pointerout", function (event) {
        if (event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest("a, button, [data-cursor]")) return;
        cursor.classList.remove("is-active", "is-view");
      });

      document.addEventListener("mouseleave", function () {
        cursor.classList.remove("is-visible");
      });
      document.addEventListener("mouseenter", function () {
        cursor.classList.add("is-visible");
      });
    }
  }

  /* ---------- Magnetic buttons ---------- */

  if (finePointer && !prefersReduced) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      var strength = 0.18;
      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = event.clientX - (rect.left + rect.width / 2);
        var y = event.clientY - (rect.top + rect.height / 2);
        gsap.to(el, { x: x * strength, y: y * strength, duration: 0.6, ease: "power3.out" });
      });
      el.addEventListener("pointerleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "power3.out" });
      });
    });
  }

  /* ---------- Housekeeping ---------- */

  window.addEventListener("load", function () {
    ScrollTrigger.refresh();
  });

  window.addEventListener("resize", function () {
    ScrollTrigger.refresh();
  });

  /* If fonts settle late, positions change. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
