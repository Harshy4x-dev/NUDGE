# Security Notes

## Status: prototype — do not use with real customer data

The current NUDGE repository is a browser-only demonstration. The following are known security limitations, not production controls:

1. **Authentication is client-side.** `auth.js` creates the OTP with browser cryptography, renders the code in the page, and checks it in JavaScript. A user can inspect or modify browser state and bypass this flow.
2. **Session state is client-controlled.** The `nudge` localStorage object and its `v2` flag are not trustworthy authentication or authorization.
3. **Data is not tenant-isolated.** Workspace data is stored in the current browser and there is no authenticated server-side tenant boundary.
4. **AI is not a secure backend integration.** `app 2.js` uses an optional browser-provided sample AI object. Do not put provider API keys in client code or send confidential customer data through this demo.
5. **Messaging is simulated.** The interface labels demo behavior; no real channel delivery or webhook verification is implemented.
6. **Autopilot is not production-safe.** Client-side checks can be altered and do not enforce permissions or policy on a trusted server.

## Required before production

- Implement server-side authentication with expiring, single-use OTPs, hashed code storage, attempt/resend limits, and secure session cookies.
- Enforce authorization and tenant isolation on every server request; never rely on hidden UI or localStorage.
- Keep secrets in server-side environment variables or a secret manager.
- Verify webhook signatures, validate payloads, and use idempotency keys for inbound/outbound events.
- Add abuse controls, rate limits, audit logs, retention/deletion rules, and incident monitoring.
- Require human approval for sensitive commitments and provide a reliable emergency pause for automation.
- Test cross-tenant access, authentication bypass, injection, XSS, CSRF, SSRF, and secret exposure before launch.

## Design preservation

Security work must not replace or redesign the existing NUDGE visual system. New screens and states must use the existing components and styles.
