/* MEK DevHub: a brief pre-submit animation, followed by the original native POST. */
(function () {
  "use strict";
  const SEND_ANIMATION_MS = 820;
  function initContactTransition(form, win, doc) {
    if (!form || typeof form.requestSubmit !== "function") return null;
    const status = form.querySelector(".contact-status");
    const fields = form.querySelector(".contact-fields");
    const button = form.querySelector('button[type="submit"]');
    let state = "idle", timer = null;
    function rememberTheme() {
      // Store only the theme temporarily; never store form entries.
      try {
        win.sessionStorage.setItem("mek-contact-theme", doc.body.classList.contains("light") ? "light" : "dark");
      } catch (_) {}
    }
    function reset() {
      if (timer !== null) win.clearTimeout(timer);
      timer = null;
      state = "idle";
      form.classList.remove("is-sending");
      fields?.removeAttribute("aria-busy");
      button?.removeAttribute("aria-disabled");
      if (status) status.textContent = "";
    }
    function onSubmit(event) {
      if (event.defaultPrevented) return;
      if (state === "dispatching") {
        state = "sent";
        return; // Let the revalidated native submit proceed to FormSubmit.
      }
      if (state !== "idle") {
        event.preventDefault();
        return;
      }
      rememberTheme();
      if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // Native submit events only arrive once browser constraint validation passes.
      event.preventDefault();
      state = "waiting";
      const submitter = event.submitter;
      form.classList.add("is-sending");
      fields?.setAttribute("aria-busy", "true");
      button?.setAttribute("aria-disabled", "true");
      if (status) status.textContent = "Sending your message. A spam check may appear.";
      timer = win.setTimeout(() => {
        timer = null;
        state = "dispatching";
        try {
          if (submitter) form.requestSubmit(submitter);
          else form.requestSubmit();
        } finally {
          // If a field became invalid, requestSubmit did not dispatch an event.
          if (state === "dispatching") reset();
        }
      }, SEND_ANIMATION_MS);
    }
    function onPageShow(event) {
      if (event.persisted) reset(); // Browser Back must restore the editable form.
    }
    form.addEventListener("submit", onSubmit);
    win.addEventListener("pageshow", onPageShow);
    return () => {
      reset();
      form.removeEventListener("submit", onSubmit);
      win.removeEventListener("pageshow", onPageShow);
    };
  }
  if (typeof module === "object" && module.exports) module.exports = { initContactTransition, SEND_ANIMATION_MS };
  if (typeof document !== "undefined") initContactTransition(document.getElementById("contactForm"), window, document);
})();
