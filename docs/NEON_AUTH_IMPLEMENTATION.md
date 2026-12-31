# Neon Managed Auth implementation plan

## Current state

NUDGE is still a static HTML/CSS/JavaScript prototype. Its current \`auth.js\` generates OTP values in the browser, displays the code to the user, and stores a demo sign-in flag in localStorage. This is not production authentication and must not be used for real accounts.

Neon Managed Better Auth has been provisioned for the production branch, but the application has not yet been connected to it. No application auth migration or live auth configuration has been applied.

## Supported SDK

Use the current Neon package scope:

- \`@neon/neon-js\` for the combined auth and Data API SDK, or \`@neon/auth\` if the app only needs authentication.
- Do not start new work with the deprecated \`@neondatabase/*\` package names.
- Use the Better Auth adapter methods exposed by the Neon SDK. Do not mix in Supabase adapter method names.

For the combined SDK, the current documented API includes:

\`\`\`js
import { createClient } from "@neon/neon-js";

const client = createClient(import.meta.env.VITE_NEON_DATABASE_URL);

await client.auth.emailOtp.sendVerificationOtp({
  email,
  type: "sign-in",
});

await client.auth.signIn.emailOtp({
  email,
  otp,
});
\`\`\`

The client requires the public Neon database URL without credentials or query parameters. Never expose a pooled or unpooled Postgres connection string, API key, or other database credential in browser code. Keep all database credentials and provider secrets server-side.

## Required application changes

1. Move the static prototype to a small Vite build so the official SDK can be imported and bundled cleanly while retaining the existing HTML/CSS visual design.
2. Add a single auth client module. Keep the Neon public URL in a browser-safe environment variable; keep all database credentials and provider secrets server-side.
3. Replace the local demo OTP generator with Neon \`sendVerificationOtp\` and \`signIn.emailOtp\` calls.
4. Remove demo-code display, localStorage-based authentication claims, and fake password-reset completion.
5. Read the current session from Neon on page load and handle sign-out and expired sessions.
6. Add server-side authorization for workspace membership and all tenant-scoped operations. A signed-in session alone does not authorize access to a workspace.
7. Add tests for OTP request/verification errors, rate limits, session persistence, sign-out, and workspace isolation.

## OTP email delivery and branding

Neon generates, validates, expires, and rate-limits OTPs. NUDGE must not generate or validate OTPs itself. For passwordless sign-in, use the `sign-in` OTP type; for email verification use `email-verification`; password-reset OTP uses `forget-password`.

- Neon shared SMTP is suitable only for development/testing.
- Production should use a dedicated SMTP provider such as Resend, configured in Neon.
- Custom SMTP changes sender delivery configuration but does not replace Neon's default message templates.
- To send NUDGE's approved branded HTML template, use Neon's supported email webhook customization flow. The webhook receiver must securely validate the event, render the template, deliver the message, and report/monitor delivery failures.
- The existing \`emails/otp-verification.html\` is a template asset only. It is not connected to live delivery. Its placeholders must be safely escaped and populated by the trusted delivery service, never by browser code.

## Production safety gates

Do not enable real-user sign-in or invite customers until all of the following are verified:

- Neon Managed Better Auth is enabled and the required email sign-in and email OTP options are configured.
- Confirm whether sign-up is enabled: successful `sign-in` OTP verification creates an account when sign-up is enabled. When sign-up is disabled, unknown emails receive no code while the request response remains non-enumerating.
- Production SMTP or the branded email webhook is verified end-to-end.
- Session creation, refresh, expiry, and sign-out work.
- OTP expiry, single use, attempt limits, resend cooldown, and provider delivery failure behavior are tested.
- The app's workspace authorization is enforced server-side.
- No database credentials or provider secrets appear in Git history or browser bundles.
- CI, deployment preview, and production smoke tests pass.

## Current decision

**Approved sign-in model: passwordless email OTP.** Users enter an email address, request a one-time code, and sign in by submitting that code. There is no password step in the sign-in or sign-up flow.

Implementation requirements:
- Use Neon Managed Better Auth Email OTP with `type: "sign-in"` and `signIn.emailOtp({ email, otp })`.
- Neon generates, sends, expires, rate-limits and verifies the code. Never generate, display, store or validate an OTP in NUDGE browser code.
- Preserve non-enumerating behavior for unknown email addresses; the app must not reveal whether an account exists.
- Keep session retrieval, refresh and sign-out on the Neon SDK.
- Remove password fields and demo password-reset UI from the auth experience when the replacement is implemented.
- Keep the existing NUDGE visual design unchanged. Implement the auth integration as a functional replacement behind the existing auth page, not as a redesign.
- Keep live production auth settings and customer access disabled until the integration, email delivery, session handling and tenant authorization have been reviewed and tested.

The approved Neon flow is documented at https://neon.com/docs/auth/guides/plugins/email-otp.
