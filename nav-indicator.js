/* MEK DevHub: animated, accessible current-section highlight. */
(function () {
  "use strict";

  function rectStyle(rect) {
    return { transform: "translate3d(" + rect.x + "px," + rect.y + "px,0)", width: rect.width + "px", height: rect.height + "px" };
  }

  function elasticFrames(from, to) {
    const fromCenter = from.x + from.width / 2;
    const toCenter = to.x + to.width / 2;
    const distance = Math.abs(toCenter - fromCenter);
    // Stretch primarily while traveling horizontally; keep mobile rows tidy.
    const horizontal = distance > Math.abs(to.y - from.y);
    const width = horizontal
      ? Math.max(from.width, to.width) + Math.min(distance * .42, 96)
      : (from.width + to.width) / 2;
    const middle = {
      x: (fromCenter + toCenter) / 2 - width / 2,
      y: (from.y + to.y) / 2,
      width, height: (from.height + to.height) / 2
    };
    return [
      { ...rectStyle(from), offset: 0 },
      { ...rectStyle(middle), offset: .50 },
      { ...rectStyle(to), offset: 1 }
    ];
  }

  function activeIndex(tops, threshold, atBottom) {
    if (!tops.length) return -1;
    if (atBottom) return tops.length - 1;
    let index = 0;
    tops.forEach((top, i) => {
      if (top <= threshold) index = i;
    });
    return index;
  }

  function initNavIndicator(nav, doc, win) {
    if (!nav) return null;
    const indicator = nav.querySelector(".nav-indicator");
    const entries = Array.from(nav.querySelectorAll(".nav-link"))
      .map(link => ({link, section: doc.getElementById(link.hash.slice(1))}))
      .filter(entry => entry.section);
    if (!indicator || !entries.length) return null;

    const media = win.matchMedia("(prefers-reduced-motion: reduce)");
    let current = -1, animation = null, pending = -1, settleTimer = 0, maxTimer = 0, frame = 0;
    function localRect(element) {
      const parent = nav.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return { x: rect.left - parent.left - nav.clientLeft, y: rect.top - parent.top - nav.clientTop, width: rect.width, height: rect.height };
    }
    function cancelAnimation() {
      if (animation) { animation.cancel(); animation = null; }
    }
    function move(index, animate = true) {
      if (!entries[index]) return;
      const first = current < 0;
      if (!first && index === current && animate) return;
      const to = localRect(entries[index].link);
      if (!to.width || !to.height) return;
      const from = first ? to : localRect(indicator);
      cancelAnimation();
      Object.assign(indicator.style, rectStyle(to));
      entries.forEach(({link}, i) => {
        link.classList.toggle("active-link", i === index);
        if (i === index) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      current = index;
      nav.classList.add("nav-enhanced");
      if (!first && animate && !media.matches && typeof indicator.animate === "function") {
        animation = indicator.animate(elasticFrames(from, to), {
          duration: 460, easing: "cubic-bezier(.22,.75,.28,1)"
        });
      }
    }
    function visibleIndex() {
      const header = doc.getElementById("site-header");
      const threshold = (header ? header.getBoundingClientRect().height : 78) + 42;
      const root = doc.documentElement;
      const bottom = root.scrollHeight > win.innerHeight && win.scrollY + win.innerHeight >= root.scrollHeight - 3;
      return activeIndex(entries.map(e => e.section.getBoundingClientRect().top), threshold, bottom);
    }
    function clearPending() {
      pending = -1;
      win.clearTimeout(settleTimer);
      win.clearTimeout(maxTimer);
    }
    function sync() {
      frame = 0;
      const index = visibleIndex();
      if (pending >= 0) {
        if (index !== pending) return;
        clearPending();
      }
      move(index);
    }
    function finishScroll() {
      clearPending();
      sync();
    }
    function onScroll() {
      if (pending >= 0) {
        win.clearTimeout(settleTimer);
        // If native smooth scrolling is interrupted, follow the section it stops at.
        settleTimer = win.setTimeout(finishScroll, 180);
      }
      if (!frame) frame = win.requestAnimationFrame(sync);
    }
    function choose(index) {
      clearPending();
      pending = index;
      move(index);
      maxTimer = win.setTimeout(finishScroll, 1600);
    }
    function onClick(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.(".nav-link");
      const index = entries.findIndex(entry => entry.link === link);
      if (index >= 0) choose(index);
    }
    function indexFromHash() {
      return entries.findIndex(entry => entry.link.hash === win.location.hash);
    }
    function onHash() {
      const index = indexFromHash();
      if (index >= 0 && pending !== index) choose(index);
    }
    function onResize() {
      move(current < 0 ? visibleIndex() : current, false);
    }
    const start = indexFromHash();
    if (start >= 0) { move(start, false); choose(start); }
    else move(visibleIndex(), false);
    nav.addEventListener("click", onClick);
    win.addEventListener("scroll", onScroll, {passive:true});
    win.addEventListener("resize", onResize, {passive:true});
    win.addEventListener("hashchange", onHash);
    win.addEventListener("load", onResize);
    let observer;
    if (typeof win.ResizeObserver === "function") {
      observer = new win.ResizeObserver(onResize);
      observer.observe(nav);
      entries.forEach(({link}) => observer.observe(link));
    }
    return () => {
      clearPending(); cancelAnimation();
      if (frame) win.cancelAnimationFrame(frame);
      observer?.disconnect();
      nav.removeEventListener("click", onClick);
      win.removeEventListener("scroll", onScroll);
      win.removeEventListener("resize", onResize);
      win.removeEventListener("hashchange", onHash);
      win.removeEventListener("load", onResize);
    };
  }
  if (typeof module === "object" && module.exports) module.exports = {rectStyle, elasticFrames, activeIndex, initNavIndicator};
  if (typeof document !== "undefined") initNavIndicator(document.getElementById("navLinks"), document, window);
})();
