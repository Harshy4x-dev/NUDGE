# NUDGE — Neon setup and migration

## Approved stack

- Neon Postgres for the database.
- Neon Managed Better Auth for authentication and sessions, including email OTP.
- Vercel for hosting and trusted server-side application functions.
- Resend for production authentication and transactional email.

Preserve the existing NUDGE visual design exactly.

## Supplied Neon target

- Organization ID: `org-aged-mode-46346467`
- Project ID: `shy-king-67893916`
- Branch: `production`
- Services: `postgres,auth`

Do not create a duplicate Neon project or change these identifiers without a confirmed reason.

## Provisioning status

- [x] Project-scoped Neon API key was configured in GitHub Actions (secret value remains private).
- [x] Neon CLI initialized the supplied project and production branch.
- [x] Neon deployment workflow completed successfully, including config plan, deploy, build and tests.
- [x] Generated `neon.ts` and `.neon` project configuration was committed.
- [x] Exact environment-variable names were verified from the successful workflow logs.
- [ ] Configure the required encrypted server-side environment variables in Vercel and Neon.
- [ ] Verify actual Postgres connectivity and Managed Better Auth OTP/session lifecycle end-to-end.

Successful provisioning confirms the CLI deployment workflow ran; it does **not** mean the NUDGE app is connected to Neon or that real authentication is wired into the frontend.

Successful workflow: https://github.com/Harshy4x-dev/NUDGE/actions/runs/52944222981

## Generated environment-variable names

Neon CLI reported the following names (values are intentionally not copied into this document):

- `DATABASE_URL` — Postgres pooled/application connection.
- `DATABASE_URL_UNPOOLED` — direct Postgres connection.
- `NEON_AUTH_BASE_URL` — Neon Auth endpoint.
- `NEON_AUTH_JWKS_URL` — Neon Auth JWKS endpoint.
- `NEON_BRANCH`
- `NEON_BRANCH_ID`
- `NEON_FUNCTION_HOST_SUFFIX`

The output did not report a Better Auth secret or Resend sender/API credential. Do not invent these; verify the relevant Neon Auth and Resend configuration interfaces before integration.

## Vercel configuration

Connect the generated Neon services to the existing Vercel project `nudge` (team `abbie10`). Keep all credentials encrypted and server-side. Set the appropriate production, preview and development environment targets deliberately. Do not expose a database URL, Better Auth secret or Resend key to browser code.

Do not guess or fabricate secret values.

## Authentication and email

Neon Managed Better Auth should own OTP creation, expiry, verification, sessions and account security. Remove the browser-generated demo OTP and localStorage sign-in gate before inviting real users.

NUDGE's approved OTP email template is stored at `emails/otp-verification.html`. It uses a `{{logo_url}}` placeholder; configure a reliable hosted logo URL when wiring email delivery.

For Resend SMTP, verify the current provider settings in the Resend and Neon dashboards before configuring:
- Host: `smtp.resend.com`
- Port: `465` (SSL/TLS) or `587` (STARTTLS)
- Username: `resend`
- Password: Resend API key
- Sender: an address on a verified sending domain

Keep credentials in Neon Auth settings or encrypted Vercel environment variables as appropriate.

## Database migration rules

The existing `supabase/schema.sql` is **not portable as-is**. It references Supabase-specific `auth.users`, `auth.uid()`, roles and RLS assumptions.

Do not run it against Neon. First deploy Managed Better Auth, inspect the actual auth user table and identifier type, then create a new timestamped Neon migration for:

- Workspaces and workspace memberships.
- Subscriptions and plan state.
- Credit wallets, credit lots, append-only ledger and reservations.
- Per-member credit limits and usage records.
- Indexes for membership lookup, credit expiry, ledger history and reservation status.

Enforce tenant authorization in trusted server code for every workspace-scoped operation. Use transactions, unique idempotency keys and row locks for credit mutations. Add cross-tenant isolation tests before production data is introduced.

Do not assume Neon Auth automatically provides Supabase-style Postgres RLS claims. Verify the actual identity/token integration before designing database policies.

## Build and verification

The repository has dependency-free Node scripts:

```bash
npm run build
npm test
```

These checks cover the existing static prototype only. After Neon CLI deployment, additionally verify:
1. Postgres connectivity using a server-only connection string.
2. Managed Better Auth session and OTP lifecycle.
3. Resend delivery and OTP expiry/attempt limits.
4. Workspace authorization and cross-tenant isolation.
5. Atomic credit operations under concurrent requests.

## Current status

- Neon CLI provisioning workflow completed successfully for the supplied project and production branch.
- Generated Neon project configuration is committed.
- Generated environment-variable names are known; their values still need to be securely configured for the application.
- Static build and tests passed in the provisioning workflow.
- Neon application connection, auth/OTP wiring, Vercel environment configuration and end-to-end tests remain incomplete.
- No Neon-specific NUDGE migration has been applied.
- Resend credentials and sender-domain verification are not yet configured for NUDGE.
- Existing Supabase SQL retained as historical reference only.
