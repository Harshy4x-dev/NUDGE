# NUDGE

NUDGE is a prototype omnichannel messaging workspace with a shared inbox, AI reply drafting, business-pitch writing, workflow testing, and trust/support controls.

## Current state

**Prototype only — not production-ready.** The current application is a browser-only demo. It stores workspace state in `localStorage`, uses seeded sample conversations, and does not deliver messages to external channels.

### Existing app files

- `index.html` — main workspace entry point
- `auth.html` — prototype sign-in and OTP screens
- `auth.js` — browser-only demo authentication flow
- `style 2.css` — existing visual system; preserve as the design source of truth
- `app 2.js` — prototype workspace interactions

The existing design is intentionally retained. New features must fit the current design system rather than replacing its theme, typography, layout, components, or Liquid Glass treatment.

## Important prototype limitations

- Authentication and OTP checks run in the browser and can be bypassed. The displayed demo code is not email verification.
- The `localStorage` flag is not a secure session or access-control mechanism.
- Conversations, contacts, notes, campaign drafts, analytics, and feedback are local demo data.
- Channel integrations are not connected. No WhatsApp, Instagram, Messenger, Telegram, SMS, email, or iMessage messages are actually sent.
- AI relies on an optional browser-provided sample integration. A production AI provider must be called from a trusted server; provider credentials must never be shipped to the browser.
- Autopilot is a demonstration and must not be enabled for real customer conversations until server-side permissions, policy checks, rate limits, audit logging, and human escalation are implemented.

## Approved production architecture

The approved stack is now **Neon + Vercel + Resend**.

- **Neon Postgres:** primary relational database for workspaces, memberships, subscriptions, credit lots, reservations and the append-only credit ledger.
- **Neon Managed Better Auth:** authentication and sessions, including email OTP. Auth tables and identity references must be confirmed from the provisioned Neon project before finalizing the application schema.
- **Vercel:** frontend hosting and trusted server-side application functions.
- **Resend:** production authentication and transactional email delivery through Neon Managed Better Auth custom SMTP or verified auth webhooks.
- **Database access:** server-side only. The browser must never receive a database connection string or privileged database credential. Workspace membership checks must be enforced in trusted server code and/or carefully designed Postgres RLS policies.

### Database connection policy

- Use Neon's pooled connection string for normal application traffic where appropriate.
- Keep a separate direct connection string for schema migrations and operations that require a stable Postgres session.
- Keep all connection strings and API keys in Vercel/Neon secret settings, never in Git or browser code.
- Use transactions, unique idempotency keys and row-level locking for credit reservation, settlement, release, rollover and top-up operations.

### Existing backend foundation

- `CREDIT_SYSTEM.md` — approved hybrid subscription and usage-credit rules.
- `docs/PRODUCTION_READINESS.md` — production gates and implementation checklist.
- `supabase/schema.sql` — historical Supabase-specific draft only. It references Supabase's `auth.users`, `auth.uid()`, roles and RLS conventions; it is **not directly executable on Neon**.
- `supabase/README.md` — historical Supabase setup notes; superseded by `docs/NEON_SETUP.md`.

**No NUDGE Neon project has been provisioned yet.** The database schema has not been migrated or applied to Neon. No production credentials, Resend SMTP credentials, real authentication integration, or real channel integrations have been configured. The current browser-only OTP remains demo-only and must not be used for real accounts.

The Vercel project is linked to `Harshy4x-dev/NUDGE` and the `main` branch. The first production deployment completed successfully on 2026-12-31.

- Production deployment: https://nudge-szu3e18l8-abbie10.vercel.app
- Vercel project: https://vercel.com/abbie10/nudge

This confirms the static prototype is hosted; it does **not** mean authentication, messaging, AI, billing, or database services are production-connected.

## Production implementation sequence

1. Provision a dedicated NUDGE Neon project in a suitable European region; do not reuse another product's database.
2. Enable Neon Managed Better Auth and configure email OTP.
3. Verify the Better Auth table/identity schema and then create a timestamped Neon migration for NUDGE's workspace and credit tables.
4. Implement server-side workspace authorization and test cross-tenant isolation before exposing any data.
5. Implement trusted atomic credit reserve/settle/release operations, idempotency, rollover and expiry.
6. Configure Resend custom SMTP or signed auth webhooks; verify delivery and OTP expiry/rate limits.
7. Add subscriptions, payment webhook verification, top-ups and opt-in auto top-up.
8. Add the AI gateway with tenant knowledge, prompt-injection defenses, output validation and cost metering.
9. Implement real provider APIs/webhooks with signature verification, idempotency and retries.
10. Implement safe automation with permissions, dry runs, pause, human escalation and audit.
11. Add tests, accessibility, security review, backups, monitoring and production deployment.
