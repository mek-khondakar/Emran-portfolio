/**
 * MEK DevHub verified portfolio contact API (Google Apps Script).
 * Deploy as owner, accessible to anyone. Only MailApp send-mail scope is needed.
 * Never put the server secret or OTP in frontend source or logs.
 */
const CONTACT_OWNER = "mek.khondakar@gmail.com";
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MAX_OTP_DAY = 40;
const MAX_PER_EMAIL_DAY = 5;
const MAX_PER_EMAIL_HOUR = 3;
const MAX_GUESSES = 5;
const SECRET_PROPERTY = "CONTACT_OTP_SECRET";
const GLOBAL_PROPERTY = "CONTACT_OTP_LIMIT";

/** Run once manually in the private Apps Script editor, before public deployment. */
function initializeContactBackend() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty(SECRET_PROPERTY)) {
    p.setProperty(SECRET_PROPERTY, Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid());
  }
  // Requests send-only authorization; no Gmail inbox access.
  return { ready: true, remainingMailRecipients: MailApp.getRemainingDailyQuota() };
}

function doGet() {
  return json_({ ok: !!PropertiesService.getScriptProperties().getProperty(SECRET_PROPERTY), service: "mek-contact-otp", version: 1 });
}

function doPost(e) {
  try {
    if (!e || !e.parameter || typeof e.parameter.payload !== "string" || e.parameter.payload.length > 16000) {
      return json_(fail_("invalid_request"));
    }
    const body = JSON.parse(e.parameter.payload);
    if (!body || typeof body !== "object" || Array.isArray(body) || body.honey) {
      return json_(fail_("invalid_request"));
    }
    const p = PropertiesService.getScriptProperties();
    const secret = p.getProperty(SECRET_PROPERTY);
    if (!secret) return json_(fail_("not_ready"));
    const email = email_(body.email);
    if (!email) return json_(fail_("invalid_email"));
    if (body.action === "request_code") return json_(requestCode_(p, secret, email));
    if (body.action === "verify_and_send") return json_(verifyAndSend_(p, secret, email, body));
    return json_(fail_("invalid_request"));
  } catch (_) {
    // Do not log OTPs, personal data, provider errors or request bodies.
    return json_(fail_("service_error"));
  }
}

function requestCode_(p, secret, email) {
  const now = Date.now(), key = "otp:" + digest_(secret, "email:" + email);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return fail_("busy");
  let record, code, challenge;
  try {
    // Keep only at most 24 hours of pseudonymous per-address rate-limit metadata.
    for (const [k, value] of Object.entries(p.getProperties())) {
      if (k.indexOf("otp:") === 0) {
        const old = parse_(value);
        if (!old || now - old.lastSent >= DAY_MS) p.deleteProperty(k);
      }
    }
    const global = window_(parse_(p.getProperty(GLOBAL_PROPERTY)), now, DAY_MS);
    record = parse_(p.getProperty(key)) || {};
    const day = window_(record.day, now, DAY_MS);
    const hour = window_(record.hour, now, HOUR_MS);
    if (record.lastSent && now - record.lastSent < OTP_COOLDOWN_MS) {
      return fail_("cooldown", Math.ceil((OTP_COOLDOWN_MS - (now - record.lastSent)) / 1000));
    }
    if (day.count >= MAX_PER_EMAIL_DAY || hour.count >= MAX_PER_EMAIL_HOUR) return fail_("email_limit");
    if (global.count >= MAX_OTP_DAY || MailApp.getRemainingDailyQuota() < 2) return fail_("daily_limit");
    challenge = Utilities.getUuid();
    // Utilities.getUuid is equivalent to Java UUID.randomUUID. Use HMAC with a
    // separate server-only secret, then a six-digit code. Only its digest is stored.
    const bytes = Utilities.computeHmacSha256Signature("code:" + challenge + ":" + Utilities.getUuid(), secret);
    const number = ((bytes[0] & 255) * 16777216 + (bytes[1] & 255) * 65536 + (bytes[2] & 255) * 256 + (bytes[3] & 255));
    code = String(number % 1000000).padStart(6, "0");
    day.count++; hour.count++; global.count++;
    record = { lastSent: now, day, hour, challenge, digest: digest_(secret, challenge + ":" + email + ":" + code), expires: now + OTP_TTL_MS, attempts: 0 };
    // Reserve limits before sending; old codes are invalidated on resend.
    p.setProperty(GLOBAL_PROPERTY, JSON.stringify(global));
    p.setProperty(key, JSON.stringify(record));
  } finally { lock.releaseLock(); }
  try {
    MailApp.sendEmail({
      to: email, subject: "Emran portfolio - your verification code",
      body: "Your portfolio contact verification code is: " + code + "\n\nIt expires in 10 minutes. It can be used once. If you did not request it, ignore this message. Do not share this code with anyone.",
      name: "Emran Portfolio Verification"
    });
  } catch (_) {
    return fail_("otp_delivery_unknown");
  }
  return { ok: true, challenge, expiresIn: OTP_TTL_MS / 1000, retryAfter: OTP_COOLDOWN_MS / 1000 };
}

function verifyAndSend_(p, secret, email, data) {
  const challenge = typeof data.challenge === "string" ? data.challenge : "";
  const code = typeof data.code === "string" ? data.code : "";
  const name = field_(data.name, 120, false);
  const subject = field_(data.subject, 150, false);
  const message = field_(data.message, 5000, true);
  if (!name || !subject || !message || !/^[0-9]{6}$/.test(code) || !/^[a-f0-9-]{36}$/i.test(challenge)) return fail_("invalid_request");
  const key = "otp:" + digest_(secret, "email:" + email);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return fail_("busy");
  try {
    const record = parse_(p.getProperty(key));
    if (!record || !record.digest || record.challenge !== challenge || Date.now() >= record.expires) return fail_("expired");
    if (record.attempts >= MAX_GUESSES) return fail_("attempt_limit");
    const actual = digest_(secret, challenge + ":" + email + ":" + code);
    if (!equal_(actual, record.digest)) {
      record.attempts++;
      if (record.attempts >= MAX_GUESSES) {
        delete record.digest;
        delete record.challenge;
      }
      p.setProperty(key, JSON.stringify(record));
      return fail_(record.attempts >= MAX_GUESSES ? "attempt_limit" : "invalid_code");
    }
    if (MailApp.getRemainingDailyQuota() < 1) return fail_("daily_limit");
    // Consume while holding the lock, before sending, to prevent replay or duplicate mail.
    delete record.digest;
    delete record.challenge;
    delete record.expires;
    p.setProperty(key, JSON.stringify(record));
  } finally { lock.releaseLock(); }
  try {
    MailApp.sendEmail({
      to: CONTACT_OWNER, replyTo: email, name: "Verified portfolio contact",
      subject: "[Verified portfolio] " + subject,
      body: "A visitor verified control of this email address using a one-time code.\n\nName: " + name + "\nVerified email: " + email + "\nSubject: " + subject + "\n\n" + message
    });
  } catch (_) {
    return fail_("message_delivery_unknown");
  }
  return {ok: true, sent: true};
}

function email_(value) {
  if (typeof value !== "string") return "";
  const v = value.trim().toLowerCase();
  // One address only; reject whitespace, commas, angle brackets and header injection.
  if (v.length > 254 || !/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(v)) return "";
  return v;
}
function field_(value, max, multiline) {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (!v || v.length > max || (!multiline && /[\r\n\u0000-\u001f]/.test(v)) || /\u0000/.test(v)) return "";
  return v;
}
function window_(record, now, duration) {
  return record && Number.isFinite(record.start) && Number.isFinite(record.count) && now - record.start < duration
    ? {start: record.start, count: record.count} : {start: now, count: 0};
}
function digest_(secret, value) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value, secret));
}
function equal_(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function parse_(value) {
  try { return JSON.parse(value || "null"); } catch (_) { return null; }
}
function fail_(code, retryAfter) {
  return retryAfter ? {ok: false, code, retryAfter} : {ok: false, code};
}
function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
