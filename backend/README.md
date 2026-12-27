# Verified contact backend — Google Apps Script (free tier)

This branch is a **staging branch**. Do not merge into the live GitHub Pages branch until a real Apps Script deployment URL has been configured and the end-to-end smoke test passes. The form fails closed if its backend is missing: there is no unverified FormSubmit fallback.

## Deploy using the portfolio owner's Google account (mek.khondakar@gmail.com)

1. Open https://script.google.com/home and create a new standalone project (e.g. **MEK Portfolio Contact OTP**).
2. Replace the new project's default `Code.gs` with this directory's `Code.gs`. In Project Settings, enable showing the `appsscript.json` manifest. Use the supplied manifest; it requests only the `script.send_mail` OAuth scope, not Gmail inbox access.
3. Save. Select `initializeContactBackend` in the function menu and Run it. The owner must review and authorize send-mail permission. The setup creates a private, server-side secret without putting it in the Git repository. Do not expose or copy the secret.
4. Deploy → New deployment → Web app. Execute as **Me**; Who has access: **Anyone** (anonymous visitors do not need a Google account). Deploy and copy the public URL ending in `/exec`. Do not share credentials, access tokens, or the secret.
5. Set the public URL in `contact-otp-config.js`. Publish a staging preview or deploy only after backend health and functional testing; do not enable the new form with a placeholder endpoint. The backend accepts simple form-encoded POSTs and returns JSON; verify cross-origin browser access, including the Google ContentService redirect.
6. Test with the owner's explicit consent using a mailbox they control; request one code, enter it in the preview, submit one labeled test message, and confirm receipt. Then test that invalid/expired/reused codes and email changes cannot send. Never expose a real OTP in logs or commit it.

## Security and limits

- The server—not the browser—verifies that the OTP matches the challenge and email. OTPs expire after 10 minutes, at most five guesses, one-time consumption under a script lock before sending. Challenges are replaced on resend. No plaintext codes stored. One address per request, fixed contact recipient, verified Reply-To, plain text only.
- 60-second resend cooldown, 3 OTP requests per address per hour, 5 per address per rolling day, 40 OTP requests site-wide per 24-hour window; reserve provider mail quota for actual submissions. The free consumer Apps Script quota is generally 100 recipients/day and can change; other scripts share it. Limits reduce but do not eliminate deliberate abuse or quota exhaustion. A server-side bot challenge can be added if abuse occurs.
- Pseudonymous hashed email rate-limit records are pruned when the next successful request sees them age past 24 hours. Gmail may keep sent mail and received contact messages according to the owner's settings; neither OTP nor message is written into client-side persistent storage.
- The old public FormSubmit endpoint is not used by this implementation. Because it was previously public, retire/deactivate it separately with the mailbox owner's approval after the new endpoint is proven operational. Only mail with the verified backend's expected sender/subject format should be treated as a verified portfolio submission.
- Network timeout does not prove failure to deliver; no automatic retry is performed. A consumed challenge cannot be replayed.
- Docs: https://developers.google.com/apps-script/guides/services/quotas and https://developers.google.com/apps-script/guides/web

## Tests

From the repository root, `node --test tests/*.test.js`. These mock Apps Script and browser dependencies; they do not send real emails or prove live Google deployment works.
