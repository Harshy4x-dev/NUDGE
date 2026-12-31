# NUDGE

NUDGE is an omnichannel messaging workspace prototype with a shared inbox, AI reply drafting, business-pitch writing, workflow testing, and trust/support controls.

## Current state

**Prototype only — not production-ready.** The current application is a browser-only demo. It stores workspace state in `localStorage`, uses seeded sample conversations, and does not deliver messages to external channels.

### Existing app files

- `index.html` — main workspace entry point
- `auth.html` — prototype sign-in and OTP screens
- `auth.js` — browser-only demo authentication flow
- `style 2.css` — existing visual system; preserve as the design source of truth
- `app 2.js` — prototype workspace interactions

The existing design is intentionally retained. New features must fit the current design system rather than replacing its theme, typography, layout, components, or Liquid Glass treatment.

## Prototype limitations

- Authentication and OTP checks run in the browser and can be bypassed. The displayed demo code is not email verification.
- The `localStorage` flag is not a secure session or access-control mechanism.
- Conversations, contacts, notes, campaign drafts, analytics, and feedback are local demo data.
- Channel integrations are not connected. No WhatsApp, Instagram, Messenger, Telegram, SMS, email, or iMessage messages are actually sent.
- AI relies on an optional browser-provided sample integration. A production AI provider must be called from a trusted server; provider credentials must never be shipped to the browser.
- Autopilot is a demonstration and must not be enabled for real customer conversations until server-side permissions, policy checks, rate limits, audit logging, and human escalation are implemented.

## Approved production architecture

The approved stack is **Neon Postgres + Vercel + Better Auth + Resend**.

- **Neon Postgres:** primary relational database.
- **Self-hosted Better Auth:** NUDGE's authoritative identity and session system, using the official Two-Factor plugin.
- **Vercel:** frontend hosting and trusted server-side Node.js functions.
- **Resend:** server-side delivery for login OTP, email verification, password reset and transactional email.

Neon Managed Auth was provisioned as part of the Neon setup, but it is **not** selected as NUDGE's authoritative identity/session system. Do not disable or reconfigure that provisioned service as part of routine app work.

### Required sign-in policy

**Password + a fresh email OTP at every sign-in.** The server must not create an authenticated session after password verification alone. The Better Auth Two-Factor plugin is intended to withhold the pending session until the second factor succeeds. Trusted-device bypass is not allowed.

Passwordless sign-in routes must not bypass this policy. In particular, Better Auth's Email OTP plugin exposes a passwordless sign-in route; it must not be enabled unless a supported server-side control blocks that route and an integration test proves direct API calls cannot create a session. Email verification and password reset may use OTP, but those purposes must remain separate from login's second-factor challenge.

See:
- `docs/NEON_AUTH_IMPLEMENTATION.md` — approved authentication architecture and endpoint security requirements.
- `docs/PRODUCTION_READINESS.md` — implementation and release gates.
- `SECURITY.md` — current prototype risks and security requirements.

### Neon project

The user supplied this exact target:

- Organization: `org-aged-mode-46346467`
- Project: `shy-king-67893916`
- Branch: `production`
- Services: `postgres,auth`

**Provisioning workflow completed successfully** in GitHub Actions, initializing and deploying the supplied target and committing generated Neon project configuration. This does not confirm that NUDGE's app code is connected to Neon or that production authentication is integrated.

Successful workflow: https://github.com/Harshy4x-dev/NUDGE/actions/runs/52944222981

### Database connection policy

- Use Neon's pooled connection string for normal application traffic where appropriate.
- Keep a separate direct connection string for schema migrations and operations that require a stable Postgres session.
- Keep all connection strings and API keys in Vercel/Neon secret settings, never in Git or browser code.
- Keep Better Auth's tables in a dedicated `nudge_auth` schema, separate from Neon Managed Auth's `neon_auth` schema and NUDGE business tables.
- Use transactions, unique idempotency keys and row-level locking for credit reservation, settlement, release, rollover and top-up operations.
- Do not apply auth or business migrations to the production database until the generated schema has been reviewed and tested on a non-production branch.

### Existing backend foundation

- `CREDIT_SYSTEM.md` — approved hybrid subscription and usage-credit rules.
- `docs/PRODUCTION_READINESS.md` — production gates and implementation checklist.
- `docs/NEON_SETUP.md` — Neon provisioning status and setup guide.
- `emails/otp-verification.html` — approved OTP email template, not yet wired to live delivery.
- `supabase/schema.sql` — historical Supabase-specific draft only. It is **not directly executable on Neon**.

## Build and test

Node.js 22 or later is required. The current static prototype checks do not yet install or test a production auth backend.

```bash
npm run build
npm test
```

These checks validate the static prototype's required files, stylesheet/script references and JavaScript syntax. They do not prove that authentication, Neon, Resend, messaging, AI, or billing is connected.

GitHub Actions runs the same checks on pushes and pull requests to `main`.

## Hosting

The Vercel project is linked to `Harshy4x-dev/NUDGE` and the `main` branch.

- Vercel project: https://vercel.com/abbie10/nudge
- Last verified static deployment: https://nudge-35o8nkb2q-abbie10.vercel.app

The static deployment being READY confirms hosting only; it does **not** mean authentication, messaging, AI, billing, or database services are production-connected.

## Production implementation sequence

1. Add the reviewed Better Auth, PostgreSQL driver and Resend dependencies with a synchronized npm lockfile.
2. Implement the server-only Better Auth instance and Vercel Node.js catch-all handler using the dedicated `nudge_auth` schema.
3. Verify that every account has OTP 2FA enabled and that the password-only step never creates a session.
4. Prove that passwordless email OTP, magic-link and other alternate sign-in routes cannot bypass the required password + OTP policy.
5. Connect the existing auth page to the Better Auth client without changing the visual design; remove browser-generated OTPs and localStorage session claims only after the replacement passes tests.
6. Configure server-side Neon and Resend environment variables; test on a non-production Neon branch.
7. Implement workspace, membership, subscription and credit tables with server-side tenant authorization.
8. Implement atomic, idempotent credit reservation/settlement/release, rollover and expiry.
9. Add AI gateway, official channel providers, payment webhooks and safe automation.
10. Complete cross-tenant, auth, billing, webhook, accessibility, security and backup/restore tests before production launch.

**Production remains blocked** until the authentication, tenant-isolation, secret-handling, billing and messaging release gates in `docs/PRODUCTION_READINESS.md` pass.
