(function () {
  "use strict";
  var header = document.querySelector(".site-header");
  if (header) {
    var updateHeader = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }
  var menuBtn = document.getElementById("mobile-menu-btn");
  var navLinks = document.getElementById("nav-links");
  if (menuBtn && navLinks) {
    var setMenuOpen = function (open) {
      navLinks.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", function () {
      setMenuOpen(!navLinks.classList.contains("open"));
    });
    navLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuOpen(false);
      }
    });
    document.addEventListener("click", function (event) {
      if (
        navLinks.classList.contains("open") &&
        !navLinks.contains(event.target) &&
        !menuBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) {
        setMenuOpen(false);
      }
    });
  }
  var slides = Array.prototype.slice.call(
    document.querySelectorAll(".hero-slide")
  );
  var dots = Array.prototype.slice.call(
    document.querySelectorAll(".hero-dot")
  );
  if (slides.length && dots.length) {
    var currentSlide = 0;
    var slideTimer = null;
    var prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    var showSlide = function (index) {
      currentSlide = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle("active", i === currentSlide);
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle("active", i === currentSlide);
        if (i === currentSlide) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
    };
    var stopSlideshow = function () {
      if (slideTimer) {
        window.clearInterval(slideTimer);
        slideTimer = null;
      }
    };
    var startSlideshow = function () {
      stopSlideshow();
      if (prefersReducedMotion.matches || document.hidden) {
        return;
      }
      slideTimer = window.setInterval(function () {
        showSlide(currentSlide + 1);
      }, 6000);
    };
    dots.forEach(function (dot, index) {
      dot.addEventListener("click", function () {
        showSlide(index);
        startSlideshow();
      });
    });
    var hero = document.querySelector(".hero-banner");
    if (hero) {
      hero.addEventListener("mouseenter", stopSlideshow);
      hero.addEventListener("mouseleave", startSlideshow);
      hero.addEventListener("focusin", stopSlideshow);
      hero.addEventListener("focusout", startSlideshow);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopSlideshow();
      } else {
        startSlideshow();
      }
    });
    showSlide(0);
    startSlideshow();
  }
  var revealElements = Array.prototype.slice.call(
    document.querySelectorAll(".reveal")
  );
  if (revealElements.length) {
    if (!("IntersectionObserver" in window)) {
      revealElements.forEach(function (element) {
        element.classList.add("is-visible");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      revealElements.forEach(function (element) {
        revealObserver.observe(element);
      });
    }
  }
  var marquee = document.querySelector("[data-photo-marquee]");
  if (marquee) {
    var track = marquee.querySelector(".photo-marquee-track");
    if (track && track.children.length) {
      Array.prototype.slice.call(track.children).forEach(function (item) {
        var clone = item.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
      });
      marquee.classList.add("is-ready");
    }
  }
})();
