/* MEK DevHub: animated contact form with FormSubmit's JSON endpoint. */
(function () {
  "use strict";
  const SEND_ANIMATION_MS = 820;
  const SUCCESS_ANIMATION_MS = 850;
  const REQUEST_TIMEOUT_MS = 18000;
  const GENERIC_ERROR = "Could not confirm that your message was sent. Your text is still here. Wait a moment before trying again, or email me directly.";
  function responseResult(response, data) {
    const message = typeof data?.message === "string" ? data.message : "";
    if (!response.ok) return { ok: false, message: response.status === 429
      ? "The email service is busy. Please wait before trying again, or email me directly."
      : "The email service returned an error (HTTP " + response.status + "). Delivery was not confirmed. Your text is still here; you can try again or email me directly." };
    if (/activat|confirm your email|verify your email|verify.*form/i.test(message)) {
      return { ok: false, message: "The email service needs the recipient to activate the form. Please use Email me directly for now." };
    }
    if (/captcha|spam check|human verification/i.test(message)) {
      return { ok: false, verification: true, message: "The service requires a spam check. Use Continue with verification, or email me directly." };
    }
    if (data?.success === true || data?.success === "true") return { ok: true };
    return { ok: false, message: GENERIC_ERROR };
  }
  async function sendContact(win, endpoint, body, controller) {
    let timeout;
    try {
      const request = (async () => {
        const response = await win.fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
          credentials: "omit"
        });
        let data = null;
        try { data = await response.json(); } catch (_) {}
        return responseResult(response, data);
      })();
      const deadline = new Promise(resolve => {
        timeout = win.setTimeout(() => {
          controller.abort();
          resolve({ ok: false, message: "The email service took too long to respond. Delivery was not confirmed. Your text is still here. Wait a moment before retrying, or email me directly." });
        }, REQUEST_TIMEOUT_MS);
      });
      return await Promise.race([request, deadline]);
    } catch (_) {
      return { ok: false, message: GENERIC_ERROR };
    } finally {
      if (timeout !== undefined) win.clearTimeout(timeout);
    }
  }
  function initContactTransition(form, win, doc) {
    if (!form || typeof win.fetch !== "function" || !win.AbortController || !win.FormData) return null;
    const status = form.querySelector(".contact-status");
    const fields = form.querySelector(".contact-fields");
    const button = form.querySelector('button[type="submit"]');
    const buttonLabel = form.querySelector(".contact-button-label");
    const transferLabel = form.querySelector(".transfer-label");
    const transferIcon = form.querySelector(".transfer-symbol i");
    const verification = form.querySelector(".contact-verify");
    // The form's native endpoint stays intact for browsers without JavaScript and
    // for a verification challenge explicitly requested by FormSubmit.
    const action = new URL(form.action);
    if (action.origin !== "https://formsubmit.co" || !/^\/[^/]+$/.test(action.pathname)) return null;
    const endpoint = action.origin + "/ajax" + action.pathname;
    let state = "idle", controller = null, generation = 0;
    function rememberTheme() {
      try { win.sessionStorage.setItem("mek-contact-theme", doc.body.classList.contains("light") ? "light" : "dark"); } catch (_) {}
    }
    function setStatus(message, kind) {
      if (status) {
        status.textContent = message;
        status.classList.toggle("is-error", kind === "error");
      }
    }
    function showTransfer(success) {
      if (transferLabel) transferLabel.textContent = success ? "Message submitted!" : "Sending your message…";
      if (transferIcon) {
        transferIcon.classList.toggle("fa-paper-plane", !success);
        transferIcon.classList.toggle("fa-check", success);
      }
      form.classList.toggle("is-success", success);
    }
    function reset(message = "", keepVerification = false) {
      generation++;
      controller?.abort();
      controller = null;
      state = "idle";
      form.classList.remove("is-sending", "is-success");
      if (fields) { fields.removeAttribute("aria-busy"); fields.inert = false; }
      if (button) { button.disabled = false; button.removeAttribute("aria-disabled"); }
      if (buttonLabel) buttonLabel.textContent = message ? "Try again" : "Send Message";
      if (verification) verification.hidden = !keepVerification;
      showTransfer(false);
      setStatus(message, message ? "error" : "");
    }
    const wait = duration => new Promise(resolve => win.setTimeout(resolve, duration));
    async function onSubmit(event) {
      if (event.defaultPrevented) return;
      if (state === "native-verification") {
        rememberTheme();
        state = "native-sent";
        return; // Only explicit user opt-in after a verification response.
      }
      event.preventDefault();
      if (state !== "idle") return;
      // Native constraint validation has already succeeded. Capture before locking.
      const body = Object.fromEntries(new win.FormData(form));
      delete body._next; // JSON flow handles the success screen locally.
      if (body._honey) {
        setStatus("Please check the form and try again.", "error");
        return;
      }
      rememberTheme();
      const current = ++generation;
      state = "sending";
      controller = new win.AbortController();
      const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (verification) verification.hidden = true;
      form.classList.add("is-sending");
      showTransfer(false);
      if (fields) { fields.setAttribute("aria-busy", "true"); fields.inert = true; }
      if (button) { button.disabled = true; button.setAttribute("aria-disabled", "true"); }
      setStatus("Sending your message.", "");
      const [result] = await Promise.all([
        sendContact(win, endpoint, body, controller),
        reduced ? Promise.resolve() : wait(SEND_ANIMATION_MS)
      ]);
      if (generation !== current) return;
      controller = null;
      if (!result.ok) {
        reset(result.message, result.verification === true);
        return;
      }
      state = "success";
      showTransfer(true);
      setStatus("Message submitted to the email service successfully.", "");
      form.reset();
      if (!reduced) await wait(SUCCESS_ANIMATION_MS);
      if (generation !== current) return;
      win.location.assign(new URL("contact-success.html", win.location.href).href);
    }
    function onVerification() {
      if (state !== "idle") return;
      if (!form.reportValidity()) return;
      state = "native-verification";
      rememberTheme();
      form.requestSubmit(button);
      if (state === "native-verification") state = "idle";
    }
    function onPageShow(event) {
      if (event.persisted) reset();
    }
    form.addEventListener("submit", onSubmit);
    verification?.addEventListener("click", onVerification);
    win.addEventListener("pageshow", onPageShow);
    return () => {
      reset();
      form.removeEventListener("submit", onSubmit);
      verification?.removeEventListener("click", onVerification);
      win.removeEventListener("pageshow", onPageShow);
    };
  }
  if (typeof module === "object" && module.exports) module.exports = { initContactTransition, responseResult, sendContact, SEND_ANIMATION_MS, SUCCESS_ANIMATION_MS, REQUEST_TIMEOUT_MS };
  if (typeof document !== "undefined") initContactTransition(document.getElementById("contactForm"), window, document);
})();
