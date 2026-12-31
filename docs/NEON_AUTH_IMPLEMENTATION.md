# Neon authentication implementation plan

## Current state

NUDGE is still a static HTML/CSS/JavaScript prototype. Its current `auth.js` generates OTP values in the browser, displays the code to the user, and stores a demo sign-in flag in localStorage. This is not production authentication and must not be used for real accounts.

Neon Managed Better Auth has been provisioned for the production branch, but the application has not yet been connected to it. No application auth migration or live auth configuration has been applied.

## Approved sign-in model

**Password + email OTP on every sign-in.** A user must prove both knowledge of their password and control of their email inbox before NUDGE creates an authenticated session.

1. User submits email and password.
2. Server verifies the password and starts a second-factor challenge.
3. NUDGE sends a one-time code to the account email.
4. User submits the code.
5. Server verifies the code and only then creates the authenticated session.

No authenticated session or workspace access may be issued after password verification alone. Do not implement this as a normal password sign-in followed by a separate client-side OTP screen: that could create a usable session before the second factor is verified.

## Authentication architecture constraint

Neon Managed Better Auth currently documents email/password and Email OTP as separate sign-in methods. Its supported managed plugin list does not include Better Auth's Two-Factor plugin. The managed Email OTP plugin is for passwordless sign-in, email verification and password reset; it is not the documented password-sign-in second-factor challenge.

Better Auth's self-hosted Two-Factor plugin supports credential sign-in followed by an email OTP challenge. It withholds the authenticated session until the second factor succeeds, and its server `otpOptions.sendOTP` callback can deliver the code through Resend.

**Implementation direction:** use self-hosted Better Auth on the existing Neon Postgres project, hosted through Vercel server-side functions, with the Better Auth Two-Factor plugin configured for email OTP. Keep its auth tables in a dedicated schema separate from Neon Managed Auth's `neon_auth` schema. Do not use Neon Managed Auth's passwordless Email OTP endpoint as a substitute for MFA.

The already-provisioned Neon Managed Auth service is not being disabled or reconfigured as part of this code work. Before production, confirm the final auth service/schema arrangement and ensure only one authoritative identity/session system is used by NUDGE.

References:
- Neon Managed Auth plugin support: https://neon.com/docs/auth/guides/plugins
- Neon Managed Auth Email OTP: https://neon.com/docs/auth/guides/plugins/email-otp
- Better Auth Two-Factor plugin: https://better-auth.com/docs/plugins/2fa

## Required application changes

1. Move the static prototype to a small Vite build so the auth SDK and server/client code can be bundled cleanly while retaining the existing HTML/CSS visual design.
2. Add a server-side Better Auth instance backed by Neon Postgres and configure the Two-Factor plugin with email OTP delivery through Resend.
3. Add a browser auth client with the matching Better Auth two-factor client plugin. Browser code must never contain database credentials, Resend keys, or the Better Auth secret.
4. Configure email/password sign-up and sign-in. Require email verification during registration, then require the second-factor email OTP at every password sign-in.
5. Keep session creation behind the successful second-factor verification. Test the actual HTTP response/cookie behavior, not just the UI.
6. Implement password reset with a verified email OTP flow and a secure password update.
7. Read the current session from the server auth client on page load; implement sign-out, expiry and session revocation.
8. Add server-side authorization for workspace membership and all tenant-scoped operations. A signed-in session alone does not authorize access to a workspace.
9. Add tests for wrong passwords, OTP expiry/reuse, attempt and resend limits, session withholding before OTP, session creation after OTP, sign-out, and workspace isolation.

## Email delivery and branding

- Use Resend from the trusted server-side `sendOTP` callback. Never send email from browser code.
- Use the existing `emails/otp-verification.html` as the branded template asset after safely escaping and populating placeholders on the server.
- Keep Resend API credentials server-side. Verify sender-domain authentication and delivery before enabling real users.
- Rate-limit OTP requests and verification attempts; use short expiry, single use, cryptographically secure code generation, hashed/encrypted storage as supported by the plugin, and generic responses that avoid account enumeration.
- Monitor delivery failures without logging OTP values or secrets.

## Production safety gates

Do not enable real-user sign-in or invite customers until all of the following are verified:

- The final self-hosted Better Auth architecture and dedicated auth schema are confirmed.
- Better Auth migrations have been reviewed and applied to the intended Neon branch only.
- Email/password sign-up and sign-in work.
- Password verification alone never creates an authenticated session.
- Email OTP is delivered, expires, is single-use, and is rate/attempt limited.
- Session creation, refresh, expiry, revocation and sign-out work.
- Password reset and email verification work end-to-end.
- Production domain, secure cookies, trusted origins, CSRF protection and rate limits are configured.
- The app's workspace authorization is enforced server-side.
- No database credentials or provider secrets appear in Git history or browser bundles.
- CI, deployment preview, and production smoke tests pass.

## Decisions and boundaries

- **Approved sign-in:** password + email OTP at every sign-in.
- **Auth implementation:** self-hosted Better Auth with its Two-Factor plugin on Neon Postgres, using Resend for the second-factor email. Neon Managed Auth's current documented plugin set does not include Two-Factor, so its passwordless Email OTP flow is not a substitute.
- **Production safety:** do not disable or reconfigure the provisioned Neon Managed Auth service, apply auth migrations to production, change live auth settings, or invite customers until the final schema/auth architecture has been reviewed and tested.
- **Design:** keep the existing NUDGE visual design unchanged. Replace the demo behavior behind the existing auth page; do not redesign it.
- **Prototype cleanup:** remove demo OTP display, browser-generated codes, and localStorage authentication claims before real users are admitted.
