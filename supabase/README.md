# NUDGE Supabase foundation

This directory is the initial backend scaffold for NUDGE. It must be applied only to a dedicated NUDGE Supabase project, never to CORE, Abbie's Collection, or another product's database.

## Current state

- The frontend remains the existing static HTML/CSS/JS prototype.
- No Supabase project has yet been created for NUDGE.
- No production credentials or secrets are committed.
- The SQL foundation is prepared but has not been applied to a live database.
- Browser authentication in `auth.js` is still demo-only and must not be used for real accounts.

## Architecture

- Supabase Auth: server-issued email OTP and sessions.
- Supabase Postgres: workspaces, memberships, subscriptions and credit ledger.
- Supabase Edge Functions: trusted operations for workspace creation, credit reservations/settlement, top-ups and provider webhooks.
- Resend: custom SMTP provider for Supabase Auth email delivery and transactional email.
- Vercel: static frontend hosting initially; server-side functions can be added when required.

## Email OTP configuration

Use Supabase Auth's email OTP flow. Configure the email template to render the one-time code with `{{ .Token }}`, not `{{ .ConfirmationURL }}`. Configure Resend as the custom SMTP provider in Supabase Auth settings and verify the sending domain with Resend. Keep SMTP credentials and all secret API keys in provider-managed secret settings only.

The frontend must call Supabase Auth's OTP request and verification methods using the public/publishable key. Never generate, display, store, or verify OTPs in browser JavaScript. Do not expose the Supabase secret/service-role key in the frontend.

## Schema

`schema.sql` defines the initial tenant and credit-economy tables. It enables RLS on every exposed table, uses narrowly scoped helper functions in the unexposed `private` schema, and grants authenticated users read-only access to workspace-scoped data. Credit mutations must be implemented in trusted server-side functions using atomic database transactions and idempotency keys.

Before production:
1. Generate a timestamped migration with the Supabase CLI.
2. Apply it to a dedicated NUDGE project.
3. Run SQL security advisors and cross-tenant access tests.
4. Implement server-side atomic reserve/settle/release operations.
5. Add billing provider webhook verification and reconciliation.
6. Add tests for concurrency, idempotency, expiry and rollover.
7. Configure production SMTP and verify real email delivery.

## Required secrets (names only)

- Supabase Auth custom SMTP credentials, configured in Supabase.
- `RESEND_API_KEY` for any direct transactional-email function (optional if Supabase Auth SMTP handles all mail).
- Payment provider secret and webhook signing secret (provider not selected yet).
- AI provider keys (provider not selected yet).

Never commit actual secret values or paste them into chat.
