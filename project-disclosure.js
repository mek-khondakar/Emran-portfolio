/* Progressive enhancement: keep the first four projects visible and reveal any additional cards on demand. */
(function () {
  "use strict";
  const PREVIEW_COUNT = 4;

  function getProjectState(count, expanded) {
    const hasMore = count > PREVIEW_COUNT;
    const isExpanded = hasMore && Boolean(expanded);
    const visibleCount = hasMore && !isExpanded ? PREVIEW_COUNT : count;
    return { hasMore, isExpanded, visibleCount, moreCount: Math.max(0, count - PREVIEW_COUNT) };
  }

  function initProjectDisclosure(section) {
    const grid = section.querySelector(".project-grid");
    const button = section.querySelector(".project-toggle");
    const label = button && button.querySelector(".project-toggle-label");
    if (!grid || !button || !label) return null;
    let expanded = false;

    function render(animate = false) {
      const cards = Array.from(grid.children).filter(card => card.classList.contains("project-card"));
      const state = getProjectState(cards.length, expanded);
      expanded = state.isExpanded;
      let firstNew = null;
      cards.forEach((card, index) => {
        const wasHidden = card.hidden;
        const shouldHide = index >= state.visibleCount;
        card.hidden = shouldHide;
        if (shouldHide || !animate) {
          card.classList.remove("project-revealed");
          card.style.removeProperty("--project-delay");
        } else if (wasHidden) {
          if (!firstNew) firstNew = card;
          card.style.setProperty("--project-delay", Math.min(index - PREVIEW_COUNT, 6) * 65 + "ms");
          card.classList.add("project-revealed");
        }
      });
      button.hidden = !state.hasMore;
      button.setAttribute("aria-expanded", String(state.isExpanded));
      label.textContent = state.isExpanded ? "Show fewer projects" : "Show " + state.moreCount + " more projects";
      return firstNew;
    }

    button.addEventListener("click", () => {
      expanded = !expanded;
      const firstNew = render(expanded);
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (firstNew) {
        firstNew.setAttribute("tabindex", "-1");
        firstNew.focus({ preventScroll: true });
        firstNew.scrollIntoView({ behavior, block: "start" });
      } else {
        button.focus({ preventScroll: true });
        button.scrollIntoView({ behavior, block: "nearest" });
      }
    });

    function openLinkedProject() {
      const card = document.getElementById(location.hash.slice(1));
      if (!card || card.parentElement !== grid || !card.classList.contains("project-card")) return;
      if (card.hidden) {
        expanded = true;
        render();
      }
      requestAnimationFrame(() => card.scrollIntoView({block: "center", behavior: "instant"}));
    }
    render();
    openLinkedProject();
    window.addEventListener("hashchange", openLinkedProject);
    // Refresh automatically if more cards are added dynamically.
    const observer = new MutationObserver(() => render());
    observer.observe(grid, { childList: true });
    return () => { observer.disconnect(); window.removeEventListener("hashchange", openLinkedProject); };
  }

  if (typeof module === "object" && module.exports) module.exports = { getProjectState, initProjectDisclosure };
  if (typeof document !== "undefined") document.querySelectorAll("[data-project-disclosure]").forEach(initProjectDisclosure);
})();
