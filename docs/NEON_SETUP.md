# NUDGE — Neon setup and migration

## Approved stack

- Neon Postgres for the database.
- Neon Managed Better Auth for authentication and sessions, including email OTP.
- Vercel for hosting and trusted server-side application functions.
- Resend for production authentication and transactional email.

The current NUDGE frontend remains a static HTML/CSS/JS prototype. Preserve its existing visual design exactly.

## Provisioning

1. Create a Neon account or sign in at https://console.neon.tech/.
2. Create a dedicated project named `nudge`.
3. Choose a European region close to the primary audience (for the current Nigeria-first launch, compare available Europe regions and latency before locking it).
4. Enable Managed Better Auth for the project.
5. Enable email sign-in and email OTP. Confirm the verification-code flow in the Neon Auth settings.
6. Configure the production email provider using Resend after the sending domain is verified.
7. Connect the Neon project to the existing Vercel project `nudge` using the Vercel Marketplace integration. Prefer OIDC/token-based credentials if the integration offers them. Otherwise keep the database credentials as encrypted server-side environment variables.
8. Store the pooled application connection string and direct migration connection string separately. Never expose either to browser code or commit them.

## Authentication and email

Neon Managed Better Auth supports email OTP. OTP creation and verification must be handled by the managed auth service, not generated or checked by browser JavaScript.

For Resend SMTP, the current Neon/Resend guide specifies:
- Host: `smtp.resend.com`
- Port: `465` (SSL/TLS) or `587` (STARTTLS)
- Username: `resend`
- Password: the Resend API key
- Sender: an address on a verified sending domain

Keep the Resend key private in Neon Auth settings. For fully branded templates, use the documented signed auth webhook flow rather than trusting unsigned requests.

## Database migration rules

The existing `supabase/schema.sql` is **not portable as-is**. It references Supabase-specific `auth.users`, `auth.uid()`, database roles and RLS assumptions.

Do not run it against Neon. First provision Managed Better Auth, inspect the actual auth user table and identifier type, then create a new Neon migration that:

- References the confirmed Better Auth user identity type.
- Creates NUDGE workspaces, memberships, subscriptions, credit wallets/lots, append-only ledger, reservations and per-member limits.
- Uses explicit tenant ownership checks in trusted server-side functions.
- Keeps all credit mutations server-side and transactional.
- Uses unique idempotency keys and row locks for concurrent credit operations.
- Adds indexes for membership lookup, credit expiry, ledger history and reservation status.
- Includes cross-tenant isolation tests before production data is introduced.

Do not assume Better Auth automatically provides Supabase-style Postgres RLS claims. The application server must verify the signed session and workspace membership for every tenant-scoped operation. If RLS is added, test it independently using the actual Neon Auth identity/token integration.

## Connection handling

- Use Neon's pooled connection endpoint for normal serverless application traffic.
- Use a direct connection for schema migrations and operations that require a stable Postgres session.
- For Vercel Fluid compute, follow Neon's current Vercel connection guide and choose a supported TCP driver/pool strategy; do not stack multiple poolers without a reason.
- Keep all database access in trusted server-side code.

## Current status

- Neon architecture selected.
- Neon project not yet created or connected.
- Managed Better Auth not yet enabled.
- Resend SMTP not yet configured for NUDGE.
- Neon-specific schema and migrations not yet written or applied.
- Existing Supabase SQL retained as a historical draft only.
