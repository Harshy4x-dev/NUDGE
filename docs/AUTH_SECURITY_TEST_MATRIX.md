# NUDGE authentication security test matrix

This matrix is the release contract for the approved password + fresh email OTP sign-in policy. It describes tests that must run against the real Better Auth server, PostgreSQL test database and Resend test delivery adapter. Documentation-only checks do not satisfy these integration tests.

## Test environment rules

- Use an isolated non-production Neon branch or disposable PostgreSQL database.
- Use a deterministic test email adapter; never send real OTPs in automated CI.
- Capture cookies and server responses in tests, but redact secrets and OTP values from test logs.
- Exercise server endpoints directly. Browser UI tests alone are insufficient.
- Run tests against the exact pinned Better Auth version and its generated schema.
- Do not apply experimental migrations to the production branch.

## Authentication state machine

| Scenario | Required result | Release blocking |
|---|---|---|
| Correct password, before OTP | Challenge response only; no authenticated session cookie or usable session | Yes |
| Incorrect password | Generic authentication failure; no OTP sent; no session | Yes |
| Correct password and correct fresh OTP | Authenticated session created only after OTP verification | Yes |
| Incorrect OTP | Rejected; no session | Yes |
| Expired OTP | Rejected; no session | Yes |
| Replayed OTP | Rejected after first successful use | Yes |
| OTP for another user | Rejected; no session | Yes |
| OTP for another purpose | Rejected; no session | Yes |
| OTP attempts exceed limit | Challenge throttled/invalidated; no session | Yes |
| OTP resend inside cooldown | Rejected or safely throttled | Yes |
| OTP resend after cooldown | Fresh code sent; prior code invalidated where supported by the implementation | Yes |
| User has 2FA disabled in stored data | Sign-in denied and security event recorded; never silently fall back to password-only | Yes |
| User update attempts to disable 2FA | Server rejects the change | Yes |
| New user registration | 2FA is enabled by server-side creation hook; no automatic authenticated session | Yes |
| Unverified email | Sign-in denied until verification succeeds | Yes |
| Sign-out | Session becomes unusable | Yes |
| Expired/revoked session | Server rejects subsequent protected requests | Yes |

## Alternate endpoint and bypass tests

Call endpoints directly without using the browser client. Include unauthenticated requests, valid existing accounts and malformed payloads.

- Passwordless email-OTP sign-in endpoint cannot create a session.
- Magic-link sign-in is absent or cannot create a session.
- Social/OAuth callbacks cannot create a session unless an independently reviewed second-factor flow is enforced.
- Passkey, anonymous and other alternate sign-in routes are disabled for this release unless separately protected and tested.
- Registration cannot return a usable session before email verification and the required sign-in challenge.
- Session refresh cannot convert an unverified or pending challenge into an authenticated session.
- No endpoint accepts a client-supplied `twoFactorEnabled: false` update.
- No endpoint accepts an arbitrary recipient email for the login second factor.

A missing UI button is not proof that an endpoint is disabled. The test must inspect the actual HTTP response and cookie jar after each direct request.

## Email verification and password reset

- Verification code is purpose-bound, expires, is single-use and marks only the matching user's email as verified.
- Verification does not sign the user in or create a session.
- Reset code is purpose-bound, expires, is single-use and cannot be replayed.
- Password reset changes the password only after a valid code is verified.
- Password reset does not create a session or bypass the next password + OTP sign-in.
- Verification/reset codes cannot be exchanged for login second-factor codes.
- Responses do not disclose whether an email address has an account.
- Delivery failures do not expose codes or provider credentials to the client.

## Abuse, isolation and operational checks

- Enforce per-account and per-IP limits for password attempts, OTP verification and resend requests.
- Apply progressive account lockout/backoff without allowing trivial account enumeration.
- Store OTPs hashed where supported by the selected plugin version.
- Do not log OTPs, passwords, cookies, authorization headers or secret environment values.
- Validate trusted origins and cookie attributes; verify HTTPS-only secure cookies in production.
- Test CSRF protections for state-changing cookie-authenticated requests.
- Confirm auth tables are created only in the dedicated `nudge_auth` schema.
- Confirm auth queries cannot accidentally read or write Neon Managed Auth's `neon_auth` schema.
- Verify two separate users cannot access each other's sessions or workspace data.
- Confirm all protected workspace endpoints authorize membership server-side.

## Required evidence before release

For each test group, retain the test name, pass/fail result, Better Auth version, migration revision and CI run URL. Do not record actual passwords, OTPs, session cookies, database URLs or provider secrets.

Production launch remains blocked until all release-blocking cases pass against the real server implementation and a non-production database.


Regression-check wording: Reset does not create a session; password reset must not establish authenticated state.