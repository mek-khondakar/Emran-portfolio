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
// Keep the contact details and form visible immediately, including direct #contact visits.
// The form has its own submit animation; do not register it with ScrollReveal.
}

/* ---------- footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* Contact form submission and animation are handled in contact-transition.js. */
