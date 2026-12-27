/* MEK DevHub: lightweight, reusable glass-button micro-interactions. */
(function () {
  "use strict";
  function initThemeToggle(button, body) {
    if (!button || !body) return null;
    const sync = () => button.setAttribute("aria-checked", String(body.classList.contains("light")));
    const toggle = () => { body.classList.toggle("light"); sync(); };
    sync();
    button.addEventListener("click", toggle);
    return () => button.removeEventListener("click", toggle);
  }
  // Animate the inner ornament, not the sliding thumb or the button itself.
  // Do not interfere with navigation or native form submission.
  function initActionFeedback(root, prefersReducedMotion) {
    if (!root) return null;
    const active = new WeakMap();
    function handleClick(event) {
      if (prefersReducedMotion() || event.defaultPrevented) return;
      const control = event.target.closest?.(".theme-toggle, .glass-action, .menu-btn");
      if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;
      const orb = control.querySelector(".theme-orb, .action-orb");
      if (!orb || typeof orb.animate !== "function") return;
      active.get(orb)?.cancel();
      const animation = orb.animate([
        { transform: "scale(.94)", offset: 0 },
        { transform: "scale(1.16)", offset: .44 },
        { transform: "scale(1)", offset: 1 }
      ], { duration: 430, easing: "cubic-bezier(.2,.7,.3,1)" });
      active.set(orb, animation);
    }
    root.addEventListener("click", handleClick);
    return () => root.removeEventListener("click", handleClick);
  }
  if (typeof module === "object" && module.exports) {
    module.exports = { initThemeToggle, initActionFeedback };
  }
  if (typeof document !== "undefined") {
    initThemeToggle(document.getElementById("themeToggle"), document.body);
    initActionFeedback(document, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
})();
