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

## Production architecture direction

1. **Backend foundation:** server-side API, persistent database, tenant isolation, schema validation, rate limiting, audit events, and environment-managed secrets.
2. **Authentication:** replace browser-only OTP with server-generated, expiring, single-use codes delivered through an email provider; hash stored codes, limit attempts and resends, and establish secure sessions.
3. **AI gateway:** server-side model access, tenant-scoped business knowledge, prompt-injection defenses, output validation, usage limits, and safe logging.
4. **Messaging integrations:** provider-approved APIs and webhooks, signature verification, idempotency, retries, delivery states, and per-channel consent/permission checks.
5. **Automation:** explicit workflow permissions, dry-run testing, pause controls, human escalation, and immutable action history.
6. **Quality and launch:** automated tests, accessibility checks, security review, backup/restore testing, monitoring, and deployment verification.

## Product principles

- Preserve the user's existing theme and design.
- Treat users fairly; use proportionate safeguards rather than arbitrary account expulsions.
- Give users clear explanations, control, and an appeal path for meaningful restrictions.
- Never claim an integration, delivery, metric, or security property that has not been verified.
- Require human review for sensitive financial, legal, contractual, or otherwise high-impact commitments.
