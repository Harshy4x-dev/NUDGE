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

The approved stack is **Neon + Vercel + Resend**.

- **Neon Postgres:** primary relational database.
- **Neon Managed Better Auth:** authentication and sessions, including email OTP.
- **Vercel:** frontend hosting and trusted server-side application functions.
- **Resend:** production authentication and transactional email delivery.

### Neon project

The user supplied this exact target:

- Organization: `org-aged-mode-46346467`
- Project: `shy-king-67893916`
- Branch: `production`
- Services: `postgres,auth`

A secure GitHub Actions provisioning workflow is prepared at `.github/workflows/neon-provision.yml`. It requires a project-scoped Neon API key stored as the repository Actions secret `NEON_API_KEY`. The key must never be committed or pasted into chat. Once that secret is added, the workflow can be triggered by updating `ops/neon-provision.trigger`; it will initialize the supplied project, preview the Neon config plan, deploy the requested services, run the build/tests and commit only generated project configuration (not local environment secrets).

The project identifiers are recorded, but Neon provisioning is not yet confirmed.

### Database connection policy

- Use Neon's pooled connection string for normal application traffic where appropriate.
- Keep a separate direct connection string for schema migrations and operations that require a stable Postgres session.
- Keep all connection strings and API keys in Vercel/Neon secret settings, never in Git or browser code.
- Use transactions, unique idempotency keys and row-level locking for credit reservation, settlement, release, rollover and top-up operations.

### Existing backend foundation

- `CREDIT_SYSTEM.md` — approved hybrid subscription and usage-credit rules.
- `docs/PRODUCTION_READINESS.md` — production gates and implementation checklist.
- `docs/NEON_SETUP.md` — exact Neon CLI target and provisioning sequence.
- `supabase/schema.sql` — historical Supabase-specific draft only. It is **not directly executable on Neon**.

## Build and test

Node.js 22 or later is required. No runtime dependencies are currently required for the static prototype.

```bash
npm run build
npm test
```

These checks validate the static prototype's required files, stylesheet/script references and JavaScript syntax. They do not prove that authentication, Neon, Resend, messaging, AI, or billing is connected.

GitHub Actions runs the same checks on pushes and pull requests to `main`.

## Hosting

The Vercel project is linked to `Harshy4x-dev/NUDGE` and the `main` branch.

- Vercel project: https://vercel.com/abbie10/nudge
- Latest verified production deployment: https://nudge-2f7x5m6s3-abbie10.vercel.app

The static production deployment is READY. This confirms hosting only; it does **not** mean authentication, messaging, AI, billing, or database services are production-connected.

## Production implementation sequence

1. Add the project-scoped `NEON_API_KEY` repository secret and run the prepared provisioning workflow.
2. Verify generated `neon.ts` configuration and service environment-variable names without exposing secret values.
3. Connect Neon to the Vercel project using encrypted server-side environment variables.
4. Confirm the Managed Better Auth identity schema before writing NUDGE migrations.
5. Implement workspace, membership, subscription and credit tables with server-side tenant authorization.
6. Implement atomic, idempotent credit reservation/settlement/release, rollover and expiry.
7. Configure Resend SMTP and verify real email OTP delivery and expiry/rate limits.
8. Add AI gateway, official channel providers, payment webhooks and safe automation.
9. Complete cross-tenant, auth, billing, webhook, accessibility, security and backup/restore tests before production launch.
