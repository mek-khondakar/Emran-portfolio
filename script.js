/* ---------- mobile menu ---------- */
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
function setMenuOpen(open) {
  navLinks.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  const icon = menuBtn.querySelector("i");
  icon.classList.toggle("fa-bars", !open);
  icon.classList.toggle("fa-xmark", open);
}
menuBtn.addEventListener("click", () => setMenuOpen(!navLinks.classList.contains("open")));
navLinks.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () => setMenuOpen(false))
);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navLinks.classList.contains("open")) {
    setMenuOpen(false);
    menuBtn.focus();
  }
});

/* ---------- typed role text ---------- */
if (typeof Typed === "function") {
  new Typed(".typed", { strings: ["CSE Student", "Web Developer", "Customer Support"], typeSpeed: 65, backSpeed: 40, backDelay: 1800, loop: true });
}

/* ---------- scroll reveal ---------- */
if (typeof ScrollReveal === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
const sr = ScrollReveal({ distance: "40px", duration: 900, reset: false, easing: "ease" });
const narrowScreen = window.matchMedia("(max-width: 1150px)").matches;
const revealOrigin = side => narrowScreen ? "bottom" : side;
sr.reveal(".hero-copy", { origin: revealOrigin("left"), delay: 100 });
sr.reveal(".hero-visual", { origin: revealOrigin("right"), delay: 200 });
sr.reveal(".about-photo", { origin: revealOrigin("left") });
sr.reveal(".about-copy", { origin: revealOrigin("right") });
sr.reveal(".skill-group", { interval: 120 });
sr.reveal(".timeline-item", { interval: 150, origin: revealOrigin("left") });
sr.reveal(".testimonial-card", { interval: 150 });
sr.reveal(".contact-info-panel", { origin: revealOrigin("left") });
sr.reveal(".contact-form", { origin: revealOrigin("right") });
}

/* ---------- active nav link on scroll ---------- */
const sections = document.querySelectorAll("main section[id]");
window.addEventListener("scroll", () => {
  const scrollY = window.scrollY;
  sections.forEach((sec) => {
    const top = sec.offsetTop - 120;
    const height = sec.offsetHeight;
    const id = sec.getAttribute("id");
    const link = document.querySelector(`.nav-link[href="#${id}"]`);
    if (!link) return;
    if (scrollY > top && scrollY <= top + height) {
      document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active-link"));
      link.classList.add("active-link");
    }
  });
});

/* ---------- footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* Contact form uses a native POST to FormSubmit; no mailto interception. */
