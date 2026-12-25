/* ---------- mobile menu ---------- */
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
navLinks.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () => navLinks.classList.remove("open"))
);

/* ---------- theme toggle ---------- */
const themeToggle = document.getElementById("themeToggle");
const body = document.body;
themeToggle.addEventListener("click", () => {
  body.classList.toggle("light");
  const icon = themeToggle.querySelector("i");
  icon.classList.toggle("fa-moon");
  icon.classList.toggle("fa-sun");
});

/* ---------- typed role text ---------- */
if (typeof Typed === "function") {
  new Typed(".typed", { strings: ["CSE Student", "Web Developer", "Customer Support"], typeSpeed: 65, backSpeed: 40, backDelay: 1800, loop: true });
}

/* ---------- scroll reveal ---------- */
if (typeof ScrollReveal === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
const sr = ScrollReveal({ distance: "40px", duration: 900, reset: false, easing: "ease" });
sr.reveal(".hero-copy", { origin: "left", delay: 100 });
sr.reveal(".hero-visual", { origin: "right", delay: 200 });
sr.reveal(".about-photo", { origin: "left" });
sr.reveal(".about-copy", { origin: "right" });
sr.reveal(".skill-group", { interval: 120 });
sr.reveal(".timeline-item", { interval: 150, origin: "left" });
sr.reveal(".project-card", { interval: 120, origin: "bottom" });
sr.reveal(".testimonial-card", { interval: 150 });
sr.reveal(".contact-info-panel", { origin: "left" });
sr.reveal(".contact-form", { origin: "right" });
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

/* ---------- email draft ---------- */
const contactForm = document.getElementById("contactForm");
if (contactForm) contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = new FormData(contactForm);
  const subject = encodeURIComponent(String(fields.get("subject") || ""));
  const message = encodeURIComponent("Name: " + fields.get("name") + "\nEmail: " + fields.get("email") + "\n\n" + fields.get("message"));
  window.location.href = "mailto:mek.emran20@gmail.com?subject=" + subject + "&body=" + message;
});
