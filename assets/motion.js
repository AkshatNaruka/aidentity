/* ==========================================================================
   Scroll reveal — vanilla translation of 21st.dev "Scroll Reveal"
   (opacity 0→1, y 24→0, 0.5s easeOut, 0.12s stagger, 0.3 threshold, once).
   Zero dependencies. Every page still works with JS disabled: [data-reveal]
   is styled by minimal.css, and this script only adds the visible class.
   ========================================================================== */
(function () {
  "use strict";

  var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (!nodes.length) return;

  // Stagger siblings so grids animate in sequence, not all at once.
  nodes.forEach(function (node) {
    if (node.style.getPropertyValue("--i")) return;
    var siblings = node.parentElement
      ? Array.prototype.filter.call(node.parentElement.children, function (el) {
          return el.hasAttribute && el.hasAttribute("data-reveal");
        })
      : [];
    var index = siblings.indexOf(node);
    if (index > 0) node.style.setProperty("--i", String(Math.min(index, 6)));
  });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach(function (node) { node.classList.add("is-visible"); });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target); // once-only, as in the 21st component
      });
    },
    { threshold: 0.3, rootMargin: "0px 0px -40px 0px" }
  );

  nodes.forEach(function (node) { observer.observe(node); });

  // Safety net: never leave content hidden if the observer never fires.
  window.addEventListener("load", function () {
    window.setTimeout(function () {
      nodes.forEach(function (node) {
        if (!node.classList.contains("is-visible")) node.classList.add("is-visible");
      });
    }, 1200);
  });
})();
