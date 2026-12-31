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

The approved stack is **Supabase + Vercel + Resend**.

- **Supabase Auth:** server-issued email OTP and sessions. Configure the email template to use `{{ .Token }}` and configure Resend as custom SMTP.
- **Supabase Postgres:** tenant-scoped workspaces, memberships, subscriptions and the credit ledger.
- **Supabase Edge Functions:** trusted operations for credit reservations/settlement, top-ups, workspace provisioning and provider webhooks.
- **Vercel:** frontend hosting and Git-connected deployments.
- **Resend:** authentication email delivery and transactional email.

### Backend foundation files

- `supabase/schema.sql` — initial workspace, membership, subscription, wallet, credit-lot, ledger, reservation and member-limit schema with RLS.
- `supabase/README.md` — setup and security notes.
- `.env.example` — public configuration placeholders and comments for server-only secrets.

**Important:** The schema is committed but has not yet been applied to a dedicated NUDGE Supabase project. No NUDGE Supabase project, production secrets, Resend SMTP credentials, or real authentication integration has been configured. The current browser-only OTP remains demo-only and must not be used for real accounts.

The Vercel project is linked to `Harshy4x-dev/NUDGE` and the `main` branch. The first production deployment completed successfully on 2026-12-31.\n\n- Production deployment: https://nudge-szu3e18l8-abbie10.vercel.app\n- Vercel project: https://vercel.com/abbie10/nudge\n\nThis confirms the static prototype is hosted; it does **not** mean authentication, messaging, AI, billing, or database services are production-connected.

### Production implementation sequence

1. Create a dedicated NUDGE Supabase project; never reuse another product's database.
2. Apply the schema as a timestamped Supabase migration and run security advisors and tenant-isolation tests.
3. Replace browser-only demo OTP with Supabase Auth email OTP delivered through Resend SMTP.
4. Implement trusted Edge Functions for workspace provisioning and atomic credit reserve/settle/release.
5. Add subscriptions, renewal rollover, top-ups, payment webhook verification and opt-in auto top-up.
6. Add the AI gateway with tenant knowledge, prompt-injection defenses, output validation and cost metering.
7. Implement real provider APIs/webhooks with signature verification, idempotency and retries.
8. Implement safe automation with permissions, dry runs, pause, human escalation and audit.
9. Add tests, accessibility, security review, backups, monitoring and production deployment.

