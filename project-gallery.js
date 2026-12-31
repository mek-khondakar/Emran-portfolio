/* Five-shot slide galleries. The first photo is visible without JS;
 * only galleries on-screen load their remaining images and start their timers. */
(function () {
  "use strict";
  const INTERVAL = 3000;
  const DURATION = 680;
  const LABELS = {
  "khondakars-shop": [
    "Storefront",
    "Product categories",
    "Product catalogue",
    "Shop story",
    "Product details"
  ],
  "yeasin-khondaker-sagor-portfolio": [
    "Home",
    "About",
    "Experience",
    "Skills",
    "Photo gallery"
  ],
  "mek-space": [
    "Dashboard",
    "AI tools",
    "Developer tools",
    "Study and productivity",
    "Calendar and widgets"
  ],
  "ruhee-pharma": [
    "Homepage",
    "Product categories",
    "Services",
    "Catalogue",
    "Filtered products"
  ],
  "web-development-practice": [
    "Practice homepage",
    "HTML exercise",
    "HTML and CSS layout",
    "Forms and images",
    "Blog exercise"
  ],
  "cashfolio": [
    "Dashboard",
    "Investors",
    "Expenses",
    "Sales",
    "Report"
  ],
  "cgpa-calculator": [
    "Calculator",
    "Semester courses",
    "Calculation formula",
    "Semester history",
    "Grade scale"
  ],
  "algorithm-visualizer": [
    "Bubble sort",
    "Comparison step",
    "Sorting step",
    "Stack and queue",
    "Binary search"
  ],
  "bachelor-mess-manager": [
    "Dashboard",
    "Settlement",
    "Meals and members",
    "Expense ledger",
    "Calculation and demo details"
  ],
  "university-student-manager": [
    "Dashboard",
    "Assignment board",
    "Class schedule",
    "Attendance",
    "Exam calendar"
  ],
  "wallet-tracker": [
    "Overview",
    "Analytics",
    "Transactions",
    "Wallet",
    "New entry"
  ],
  "emran-portfolio": [
    "Home",
    "About",
    "Skills",
    "Experience",
    "Projects"
  ],
  "emergency-directory-demo": [
    "Directory",
    "Service cards",
    "Simulated interaction",
    "Additional services",
    "Demo call history"
  ],
  "flower-shop-website": [
    "Storefront",
    "Plants",
    "Flower lovers",
    "Latest deals",
    "Newsletter and footer"
  ],
  "dark-landing-page": [
    "Hero",
    "Live preview section",
    "Statistics",
    "Testimonials",
    "Contact form"
  ]
};
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const galleries = [];
  const pathFor = (slug, number) => "assets/project-previews/" + slug + "-" + String(number).padStart(2, "0") + ".webp";

  function createGallery(root) {
    const slug = root.dataset.projectGallery;
    const labels = LABELS[slug];
    const first = root.querySelector(".project-gallery-slide");
    if (!labels || labels.length !== 5 || !first) return null;
    const title = root.getAttribute("aria-label").replace(/ screenshots$/, "");
    let index = 0, visible = false, loaded = false, paused = false;
    let hovering = false, focused = false, moving = false, timer = 0;
    const slides = [first];
    root.dataset.activeSlide = "1";
    for (let i = 1; i < labels.length; i++) {
      const link = document.createElement("a");
      link.className = "project-gallery-slide";
      link.href = pathFor(slug, i + 1);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "Open " + labels[i] + " screenshot");
      const img = document.createElement("img");
      img.dataset.src = pathFor(slug, i + 1);
      img.alt = title + " — " + labels[i];
      img.decoding = "async";
      link.append(img);
      root.append(link);
      slides.push(link);
    }

    const controls = document.createElement("div");
    controls.className = "project-gallery-controls";
    controls.setAttribute("aria-label", "Screenshot controls");
    const dots = [];
    labels.forEach((label, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "gallery-dot";
      dot.setAttribute("aria-label", "Show screenshot " + (i + 1) + ": " + label);
      dot.title = label;
      dot.addEventListener("click", () => { hydrate(); go(i); schedule(); });
      controls.append(dot);
      dots.push(dot);
    });
    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "gallery-pause";
    pause.addEventListener("click", () => { paused = !paused; updateControls(); schedule(); });
    controls.append(pause);
    root.append(controls);

    function hydrate() {
      if (loaded) return;
      loaded = true;
      for (const img of root.querySelectorAll("img[data-src]")) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    }
    function updateControls() {
      slides.forEach((slide, i) => {
        slide.tabIndex = i === index ? 0 : -1;
        slide.setAttribute("aria-hidden", i === index ? "false" : "true");
      });
      dots.forEach((dot, i) => dot.setAttribute("aria-current", i === index ? "true" : "false"));
      pause.hidden = motion.matches;
      pause.textContent = paused ? "▶" : "Ⅱ";
      pause.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
      pause.title = paused ? "Play slideshow" : "Pause slideshow";
      root.dataset.activeSlide = String(index + 1);
    }

    function go(next) {
      if (next === index || moving) return;
      const outgoing = slides[index], incoming = slides[next];
      index = next;
      updateControls();
      if (motion.matches) {
        outgoing.classList.remove("is-active");
        incoming.classList.add("is-active");
        return;
      }
      moving = true;
      incoming.style.transform = "translateX(100%)";
      incoming.classList.add("is-moving");
      outgoing.classList.add("is-moving");
      incoming.getBoundingClientRect();
      outgoing.style.transform = "translateX(-100%)";
      incoming.style.transform = "translateX(0)";
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        incoming.removeEventListener("transitionend", onEnd);
        outgoing.classList.remove("is-active", "is-moving");
        incoming.classList.remove("is-moving");
        incoming.classList.add("is-active");
        outgoing.style.transform = "";
        incoming.style.transform = "";
        moving = false;
      };
      function onEnd(event) { if (event.target === incoming && event.propertyName === "transform") finish(); }
      incoming.addEventListener("transitionend", onEnd);
      window.setTimeout(finish, DURATION + 80);
    }

    function schedule() {
      window.clearTimeout(timer);
      if (!visible || paused || hovering || focused || document.hidden || motion.matches) return;
      timer = window.setTimeout(() => {
        go((index + 1) % slides.length);
        schedule();
      }, INTERVAL);
    }

    root.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hovering = true; schedule(); } });
    root.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hovering = false; schedule(); } });
    root.addEventListener("focusin", () => { focused = true; schedule(); });
    root.addEventListener("focusout", e => { if (!root.contains(e.relatedTarget)) { focused = false; schedule(); } });

    function setVisible(value) {
      visible = value;
      if (value) hydrate();
      schedule();
    }

    updateControls();
    return { root, setVisible, schedule, updateControls };
  }

  for (const root of document.querySelectorAll(".project-gallery[data-project-gallery]")) {
    const gallery = createGallery(root);
    if (gallery) galleries.push(gallery);
  }

  if ("IntersectionObserver" in window) {
    const byRoot = new Map(galleries.map(g => [g.root, g]));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) byRoot.get(entry.target)?.setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.1);
    }, { threshold: [0, 0.1] });
    for (const g of galleries) observer.observe(g.root);
  } else {
    for (const g of galleries) g.setVisible(!g.root.closest("[hidden]"));
  }
  document.addEventListener("visibilitychange", () => galleries.forEach(g => g.schedule()));
  const changeMotion = () => galleries.forEach(g => { g.updateControls(); g.schedule(); });
  if (motion.addEventListener) motion.addEventListener("change", changeMotion);
  else if (motion.addListener) motion.addListener(changeMotion);
})();
