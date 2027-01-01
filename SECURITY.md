# Security Notes

## Status: prototype — do not use with real customer data

The NUDGE workspace and messaging remain a browser-side demonstration. The following are known security limitations, not production controls:

1. **Authentication is not production-enabled yet.** The auth page now calls the Better Auth server and sends login OTPs through Resend, but Vercel production credentials are not configured and end-to-end sign-in has not been verified. Separate email verification and password-reset OTP flows are still missing.
2. **Workspace data is still client-side demo state.** The `nudge` localStorage object may contain sample workspace data, but it is no longer used as proof of authentication. The workspace checks the Better Auth server session.
3. **Data is not tenant-isolated.** Workspace data is stored in the current browser and there is no authenticated server-side tenant boundary.
4. **AI is not a secure backend integration.** `app 2.js` uses an optional browser-provided sample AI object. Do not put provider API keys in client code or send confidential customer data through this demo.
5. **Messaging is simulated.** The interface labels demo behavior; no real channel delivery or webhook verification is implemented.
6. **Autopilot is not production-safe.** Client-side checks can be altered and do not enforce permissions or policy on a trusted server.

## Required authentication design

The approved sign-in policy is **password + a fresh email OTP at every sign-in**.

- Use self-hosted Better Auth with its official Two-Factor plugin, backed by the existing Neon Postgres project in a dedicated `nudge_auth` schema.
- Use Resend only from the server-side `sendOTP` callback. Keep the Resend key, database URLs and Better Auth secret server-side.
- Force `twoFactorEnabled: true` in the user-create hook and prevent users from disabling it.
- Do not enable trusted-device bypass. A fresh OTP is required for every credential sign-in.
- Disable passwordless and alternate sign-in endpoints that are not covered by the credential 2FA challenge.
- Do not allow automatic sign-in at registration; require email verification before sign-in.
- Rely on Better Auth's challenge flow, which withholds the session until the second factor succeeds. Never implement a client-only OTP gate after a completed password sign-in.
- Use HTTP-only secure cookies and server-side session validation. Never use localStorage as proof of authentication. The current workspace session gate now calls `/api/auth/get-session`, but this has not been verified against production credentials.
- Hash OTP storage where supported by the installed plugin version; enforce expiry, single use, attempt limits, resend cooldown, account lockout and per-account/IP rate limits.
- Deliver the OTP only to the verified email address on the user record. Never log or expose OTP values.

## Required before production

- Configure production-only Vercel secrets and verify the server-side Better Auth integration. The Better Auth schema has been migrated successfully on a temporary non-production Neon branch; production remains untouched.
- Enforce authorization and tenant isolation on every server request; never rely on hidden UI or localStorage.
- Keep secrets in server-side environment variables or a secret manager.
- Verify webhook signatures, validate payloads, and use idempotency keys for inbound/outbound events.
- Add abuse controls, rate limits, audit logs, retention/deletion rules, and incident monitoring.
- Require human approval for sensitive commitments and provide a reliable emergency pause for automation.
- Test password-only session withholding, OTP expiry/reuse, bypass endpoints, cross-tenant access, authentication bypass, injection, XSS, CSRF, SSRF, and secret exposure before launch.

## Production boundary

Neon Managed Auth is provisioned but is not selected as NUDGE's authoritative identity/session system. Do not disable or reconfigure it, apply auth migrations to production, or admit real customers until the self-hosted Better Auth implementation and its dedicated schema have been reviewed and tested.

## Design preservation

Security work must not replace or redesign the existing NUDGE visual system. New screens and states must use the existing components and styles.


The browser-only demo is explicitly unsafe for real account authentication.