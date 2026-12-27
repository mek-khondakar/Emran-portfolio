/* MEK DevHub: email OTP is enforced by the backend; retain the glass transfer. */
(function () {
  "use strict";
  const SEND_ANIMATION_MS = 820, SUCCESS_ANIMATION_MS = 850, REQUEST_TIMEOUT_MS = 25000;
  const ERRORS = {
    invalid_email: "Enter a valid email address.",
    invalid_request: "Check the form and try again.",
    cooldown: "Please wait before requesting another code.",
    email_limit: "Too many codes were requested for this address. Try later.",
    daily_limit: "The free email service reached its daily limit. Please email me directly.",
    busy: "The verification service is busy. Try again in a moment.",
    not_ready: "Email verification is temporarily unavailable. Please email me directly.",
    otp_delivery_unknown: "The service could not confirm that your code was sent. Wait one minute before requesting another.",
    invalid_code: "That verification code is incorrect. Check the six digits and try again.",
    expired: "The code has expired or has already been used. Request a new code.",
    attempt_limit: "Too many incorrect attempts. Request a new code.",
    message_delivery_unknown: "Your email was verified, but message delivery could not be confirmed. Please check before sending again.",
    service_error: "The verification service is unavailable. Your text has been preserved.",
    network: "The verification service did not respond. Your text has been preserved. Wait before trying again."
  };
  const msg = code => ERRORS[code] || ERRORS.service_error;
  const normalizedEmail = value => String(value || "").trim().toLowerCase();
  function validEndpoint(value) {
    try { const u = new URL(value); return u.origin === "https://script.google.com" && /^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(u.pathname) && !u.search && !u.hash; }
    catch (_) { return false; }
  }
  async function api(win, endpoint, payload) {
    const controller = new win.AbortController();
    let timer;
    try {
      const request = (async () => {
        const response = await win.fetch(endpoint, {
          method: "POST",
          body: new URLSearchParams({payload: JSON.stringify(payload)}),
          credentials: "omit", redirect: "follow", signal: controller.signal
        });
        if (!response.ok) return {ok:false,code:"service_error"};
        const result = await response.json();
        return result && typeof result === "object" ? result : {ok:false,code:"service_error"};
      })();
      const deadline = new Promise(resolve => { timer = win.setTimeout(() => {
        controller.abort(); resolve({ok:false,code:"network"});
      }, REQUEST_TIMEOUT_MS); });
      return await Promise.race([request, deadline]);
    } catch (_) { return {ok:false,code:"network"}; }
    finally { if (timer !== undefined) win.clearTimeout(timer); }
  }
  function initContactTransition(form, win, doc) {
    if (!form) return null;
    const status = form.querySelector(".contact-status");
    const fields = form.querySelector(".contact-fields");
    const send = form.querySelector('button[type="submit"]');
    const sendLabel = form.querySelector(".contact-button-label");
    const email = form.querySelector('[name="email"]');
    const codeRow = form.querySelector(".otp-code-row");
    const codeInput = form.querySelector('[name="otp"]');
    const request = form.querySelector(".otp-request");
    const otpStatus = form.querySelector(".otp-status");
    const transferLabel = form.querySelector(".transfer-label");
    const transferIcon = form.querySelector(".transfer-symbol i");
    let state = "idle", challenge = null, generation = 0, countdown = null, disposed = false;
    const endpoint = win.MEK_CONTACT_API;
    const configured = validEndpoint(endpoint) && typeof win.fetch === "function" && win.AbortController;
    function updateStatus(node, message, error = false) {
      if (node) { node.textContent = message; node.classList.toggle("is-error", error); }
    }
    function cancelCountdown() { if (countdown !== null) win.clearInterval(countdown); countdown = null; }
    function startCooldown(seconds) {
      cancelCountdown();
      const end = Date.now() + Math.min(Math.max(Number(seconds) || 60, 1), 300) * 1000;
      const tick = () => {
        const secondsLeft = Math.ceil((end - Date.now()) / 1000);
        if (secondsLeft <= 0) {
          cancelCountdown(); request.disabled = !configured || state !== "idle";
          request.textContent = challenge ? "Resend code" : "Get email code";
        } else {
          request.disabled = true;
          request.textContent = "Resend in " + secondsLeft + "s";
        }
      };
      tick(); countdown = win.setInterval(tick, 1000);
    }
    function clearChallenge() {
      challenge = null; codeInput.value = ""; codeInput.required = false; codeRow.hidden = true;
      request.textContent = "Get email code";
    }
    function emailChanged() {
      generation++;
      clearChallenge();
      // Keep a running cooldown even if the visitor changes the email.
      if (countdown === null && state !== "sending") request.disabled = !configured;
      updateStatus(otpStatus, "");
      if (state === "requesting") state = "idle";
    }
    async function requestCode() {
      if (!configured || disposed || state !== "idle" || request.disabled || !email.reportValidity()) return;
      const honey = form.querySelector('[name="_honey"]')?.value || "";
      const target = normalizedEmail(email.value);
      const version = ++generation;
      state = "requesting"; request.disabled = true; send.disabled = true; email.readOnly = true;
      updateStatus(otpStatus, "Requesting your verification code…");
      const result = await api(win, endpoint, {action:"request_code", email:target, honey});
      if (disposed || version !== generation) { if (state === "idle") {send.disabled = !configured; email.readOnly = false;} return;}
      state = "idle"; send.disabled = false; email.readOnly = false;
      if (result.ok === true && typeof result.challenge === "string" && /^[a-f0-9-]{36}$/i.test(result.challenge) && normalizedEmail(email.value) === target) {
        challenge = {id:result.challenge,email:target};
        codeInput.value = ""; codeInput.required = true; codeRow.hidden = false;
        updateStatus(otpStatus, "Check your inbox or spam folder. Enter the six-digit code within 10 minutes.");
        startCooldown(result.retryAfter || 60);
        codeInput.focus();
        return;
      }
      // A failed or ambiguous resend may have invalidated the old code.
      clearChallenge();
      updateStatus(otpStatus, msg(result.code), true);
      if (["cooldown","network","otp_delivery_unknown"].includes(result.code)) startCooldown(result.retryAfter || 60);
      else request.disabled = false;
    }
    function showTransfer(success) {
      transferLabel.textContent = success ? "Message submitted!" : "Verifying & sending…";
      transferIcon.classList.toggle("fa-paper-plane", !success);
      transferIcon.classList.toggle("fa-check", success);
      form.classList.toggle("is-success", success);
    }
    function unlock(message = "") {
      state = "idle";
      form.classList.remove("is-sending","is-success");
      fields.inert = false; fields.removeAttribute("aria-busy");
      email.readOnly = false; send.disabled = !configured; sendLabel.textContent = message ? "Try again" : "Send Message";
      request.disabled = !configured || countdown !== null;
      showTransfer(false);
      updateStatus(status,message,!!message);
    }
    const wait = ms => new Promise(resolve=>win.setTimeout(resolve,ms));
    async function onSubmit(event) {
      event.preventDefault();
      if (!configured || disposed || state !== "idle") return;
      if (!challenge || challenge.email !== normalizedEmail(email.value)) {
        updateStatus(status,"Request an email verification code before sending.",true);
        request.focus(); return;
      }
      const data = Object.fromEntries(new win.FormData(form));
      if (!/^\d{6}$/.test(String(data.otp || ""))) {
        updateStatus(status,"Enter the six-digit verification code.",true);codeInput.focus();return;
      }
      const version = ++generation;
      state = "sending";
      request.disabled = true; send.disabled = true;
      fields.inert = true; fields.setAttribute("aria-busy","true");
      form.classList.add("is-sending"); showTransfer(false);
      updateStatus(status,"Verifying your email and sending your message.");
      const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const [result] = await Promise.all([
        api(win, endpoint, {action:"verify_and_send",email:challenge.email,challenge:challenge.id,code:String(data.otp),name:data.name,subject:data._subject,message:data.message,honey:data._honey}),
        reduced ? Promise.resolve() : wait(SEND_ANIMATION_MS)
      ]);
      if (disposed || version !== generation) return;
      if (result.ok !== true || result.sent !== true) {
        if (["expired","attempt_limit","message_delivery_unknown"].includes(result.code)) clearChallenge();
        if (result.code === "invalid_code") codeInput.value = "";
        unlock(msg(result.code)); return;
      }
      state = "success"; showTransfer(true);
      updateStatus(status,"Verified message submitted successfully.");
      try { win.sessionStorage.setItem("mek-contact-theme",doc.body.classList.contains("light") ? "light" : "dark"); } catch (_) {}
      form.reset(); clearChallenge(); cancelCountdown();
      if (!reduced) await wait(SUCCESS_ANIMATION_MS);
      if (!disposed && version === generation) win.location.assign(new URL("contact-success.html",win.location.href).href);
    }
    function back(event) {
      if (event.persisted) {generation++;clearChallenge();cancelCountdown();unlock();}
    }
    form.addEventListener("submit",onSubmit);
    request.addEventListener("click",requestCode);
    email.addEventListener("input",emailChanged);
    win.addEventListener("pageshow",back);
    send.disabled = !configured; request.disabled = !configured;
    if (!configured) updateStatus(status,"Email verification is not configured yet. Please email me directly.",true);
    return () => {
      disposed = true; generation++; cancelCountdown();
      form.removeEventListener("submit",onSubmit); request.removeEventListener("click",requestCode);
      email.removeEventListener("input",emailChanged); win.removeEventListener("pageshow",back);
    };
  }
  if (typeof module === "object" && module.exports) module.exports = {initContactTransition,validEndpoint,api,SEND_ANIMATION_MS,SUCCESS_ANIMATION_MS,REQUEST_TIMEOUT_MS};
  if (typeof document !== "undefined") initContactTransition(document.getElementById("contactForm"),window,document);
})();
