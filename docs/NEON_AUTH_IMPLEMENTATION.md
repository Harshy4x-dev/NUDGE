# NUDGE authentication implementation

## Current state

NUDGE is still a static HTML/CSS/JavaScript prototype. Its current `auth.js` generates OTP values in the browser, displays the code to the user, and stores a demo sign-in flag in localStorage. This is not production authentication and must not be used for real accounts.

Neon Postgres and Neon Managed Auth have been provisioned, but the app has not been connected to a real authentication service. The selected application architecture is self-hosted Better Auth on the existing Neon Postgres database. Neon Managed Auth is not the authoritative identity provider for NUDGE.

## Approved sign-in model

**Password + email OTP at every sign-in.** A user must prove both knowledge of their password and control of their email inbox before NUDGE creates an authenticated session.

1. User submits email and password.
2. Better Auth verifies the password and starts a second-factor challenge.
3. NUDGE sends a one-time code to the account email through Resend.
4. User submits the code.
5. Better Auth verifies the code and only then creates the authenticated session.

The Better Auth Two-Factor plugin explicitly discards the pending session and clears `newSession` while the second-factor challenge is outstanding. Do not replace this with a custom client-side OTP gate or a password sign-in endpoint that creates a usable session first.

## Architecture

- **Auth:** self-hosted Better Auth with the official Two-Factor plugin.
- **Database:** existing Neon Postgres, using the pooled runtime connection.
- **Schema isolation:** Better Auth tables belong in a dedicated `nudge_auth` schema, separate from Neon Managed Auth's `neon_auth` schema and future NUDGE business tables.
- **Hosting:** Vercel Node.js Functions for the Better Auth catch-all endpoint.
- **Email:** Resend called only from the server-side Two-Factor `otpOptions.sendOTP` callback.
- **Browser:** Better Auth client with `twoFactorClient`; no database credentials, Resend keys or Better Auth secret.
- **Sessions:** secure, HTTP-only, same-site cookies; no localStorage authentication flag.

Better Auth's PostgreSQL adapter supports a direct `pg.Pool` connection and a non-default `database.schemaName`. Its CLI can create the dedicated schema and plugin tables. Do not run that migration against production until the generated SQL/schema has been reviewed.

## Enforce 2FA for every account

The plugin challenges credential sign-ins only for users whose `twoFactorEnabled` field is true. Enabling the plugin alone is therefore not sufficient.

- In the Better Auth `databaseHooks.user.create.before` hook, force `twoFactorEnabled: true` for every newly created user.
- Prevent user/profile update paths from setting `twoFactorEnabled` to false. No user-facing 2FA disable action is to be exposed.
- Configure OTP as the only second-factor method for this release. Do not offer trusted-device bypass: every sign-in must require a fresh email OTP.
- Disable or omit all alternate sign-in methods that bypass the credential 2FA challenge, including passwordless email OTP sign-in, magic links, OAuth/social, passkeys and anonymous sign-in, unless a separately reviewed hook forces an equivalent second-factor challenge.
- Disable automatic sign-in after registration. Require email verification before allowing a user to sign in.
- Verify that an account cannot get a session by signing in through any alternate endpoint or by calling an API directly.

These controls must be verified against the exact installed Better Auth version with integration tests. Do not assume a visual UI restriction is an enforcement boundary.

## Email verification and password reset — endpoint safety requirement

Better Auth's Email OTP plugin can deliver OTPs for email verification and password reset, but it also provides a passwordless email-OTP sign-in endpoint. That sign-in path is not the approved NUDGE login flow and must not be allowed to create a session.

- Prefer the Email OTP plugin only for `email-verification` and `forget-password` purposes, using the existing Resend sender.
- Before enabling the plugin, verify the installed Better Auth version's supported way to disable or reject its passwordless sign-in endpoint at the server boundary. Do not rely on hiding the UI button or omitting the client method.
- If that endpoint cannot be reliably disabled, do not enable the Email OTP plugin. Implement verification/reset through a separately reviewed server-side flow that cannot create a passwordless session.
- Add integration tests that call the passwordless email-OTP sign-in endpoint directly and prove it cannot authenticate an account, including an already-registered account.
- Email verification must mark the email verified without creating a session. Password reset must require a valid, expiring, single-use code and must not sign the user in automatically.
- Keep the Two-Factor plugin's login OTP separate from verification/reset OTP purposes. Never reuse one code across purposes.

## OTP and email controls

- Configure `twoFactor({ otpOptions: { sendOTP, storeOTP: "hashed", period, ... } })` using the installed version's supported options.
- Use the plugin's secure OTP generation and verification; NUDGE must not generate or verify OTPs itself.
- Use Resend from `sendOTP`; render `emails/otp-verification.html` on the server with safely escaped `name`, `code`, `minutes` and approved `logo_url` values.
- Never log the OTP or include it in browser responses, analytics, error messages or telemetry.
- Enforce short expiry, single use, limited attempts, resend cooldown, per-account and per-IP rate limits, and account lockout.
- Never trust a client-supplied email address for the second factor; deliver to the email on the verified user record.
- Do not enable trusted-device cookies because the selected policy requires OTP at every sign-in.
- Use generic responses where account existence could otherwise be exposed.

## Required application changes

1. Add the official Better Auth, `pg`, and Resend dependencies; update and commit the npm lockfile in the same change.
2. Add a server-only Better Auth instance with PostgreSQL, `schemaName: "nudge_auth"`, email/password, email verification and Two-Factor OTP.
3. Add a Vercel Node.js catch-all endpoint using Better Auth's documented Node handler.
4. Add a browser auth client with `twoFactorClient` and connect it to the existing auth page without changing its visual design.
5. Replace demo OTP generation, code display, fake password reset, and localStorage sign-in claims with real Better Auth calls.
6. Add server-side session checks and authorization for workspace membership and all tenant-scoped operations.
7. Add tests for password rejection, OTP delivery, wrong/expired/reused OTPs, attempt limits, resend limits, session withholding before OTP, session creation after OTP, email verification, password reset, sign-out, and tenant isolation.
8. Add a CI dependency install step and build/test checks for both browser assets and server functions.

## Environment variables

Server-side only:
- `DATABASE_URL`: Neon pooled Postgres URL for runtime.
- `DATABASE_URL_UNPOOLED`: direct URL for migration/maintenance only.
- `BETTER_AUTH_SECRET`: high-entropy secret, at least 32 characters.
- `BETTER_AUTH_URL`: canonical application origin.
- `RESEND_API_KEY`: Resend API secret.
- `RESEND_FROM_EMAIL`: verified sender address.

Never prefix these secrets with `VITE_`, expose them to the browser, or commit real values. The existing Neon CLI-generated `NEON_AUTH_*` variables are not used as the app's authoritative Better Auth credentials in this architecture.

## Production safety gates

Do not enable real-user sign-in or invite customers until all of the following are verified:

- The dedicated auth schema and exact Better Auth plugin schema are reviewed.
- The app connects to Neon using server-only credentials.
- Migrations are applied to a non-production branch first and verified.
- Every account has 2FA enabled at creation; no user can turn it off.
- Password verification alone never creates a session.
- Every credential sign-in requires a fresh email OTP; no trusted-device bypass exists.
- Alternate sign-in endpoints cannot bypass 2FA, including the Email OTP plugin's passwordless sign-in route if that plugin is used.
- OTP expiry, one-time use, attempt limits, resend cooldown and server-side rate limits pass tests.
- Email verification, password reset, session refresh, expiry, revocation and sign-out work.
- Production domain, trusted origins, secure cookies and CSRF protections are configured.
- Workspace authorization is enforced server-side.
- No database credentials or provider secrets appear in Git history or browser bundles.
- CI, preview deployment and production smoke tests pass.

## Decisions and boundaries

- **Approved sign-in:** password + email OTP at every sign-in.
- **Auth implementation:** self-hosted Better Auth Two-Factor plugin on Neon Postgres; Resend for OTP delivery.
- **Email verification/reset:** OTP-based flow is required, but the Better Auth Email OTP plugin must not be enabled until its passwordless sign-in endpoint is securely blocked and tested.
- **Neon Managed Auth:** provisioned but not selected as NUDGE's authoritative identity/session system.
- **Production safety:** do not disable/reconfigure provisioned Neon Managed Auth, apply auth migrations to production, change live auth settings, or invite customers until the final implementation has been reviewed and tested.
- **Design:** keep the existing NUDGE visual design unchanged. Replace demo behavior behind the existing auth page; do not redesign it.


Regression-check wording: direct API calls cannot create a session before OTP verification. The current browser-only demo remains non-production.