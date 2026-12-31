# NUDGE — Neon setup and migration

## Approved stack

- Neon Postgres for the database.
- Neon Managed Better Auth for authentication and sessions, including email OTP.
- Vercel for hosting and trusted server-side application functions.
- Resend for production authentication and transactional email.

Preserve the existing NUDGE visual design exactly.

## Supplied Neon target

The user supplied these exact CLI initialization identifiers:

- Organization ID: `org-aged-mode-46346467`
- Project ID: `shy-king-67893916`
- Branch: `production`
- Services: `postgres,auth`

Do not create a duplicate Neon project or change these identifiers without a confirmed reason.

## CLI provisioning sequence

Run from the NUDGE repository root in a Node.js environment with network access:

```bash
npm i -g neon@latest
```

If global installation is unavailable:

```bash
npx neon@latest
```

Initialize the supplied project:

```bash
neon init -y --org-id org-aged-mode-46346467 --project-id shy-king-67893916 --branch production --services postgres,auth
```

Deploy the service configuration:

```bash
neon deploy
```

If the CLI opens browser sign-in, complete that flow. If login times out, run `neon login` and retry. Review the generated `neon.ts` and environment variable names. Never commit `.env.local`, `.env`, database URLs, API keys, or auth secrets.

**Provisioning status:** target identifiers are recorded; successful `neon init` and `neon deploy` output has not yet been verified. Do not claim the services are live until the CLI confirms deployment.

## Vercel configuration

Connect the generated Neon services to the existing Vercel project `nudge` (team `abbie10`). Keep all credentials encrypted and server-side. Set the appropriate production, preview and development environment targets deliberately. Do not expose a database URL, Better Auth secret or Resend key to browser code.

Expected secret categories (exact generated names must be checked from the CLI output):

- Pooled Postgres connection string for serverless application queries.
- Direct Postgres connection string for migrations.
- Better Auth secret and canonical application URL.
- Resend SMTP/API credentials and verified sender address.

Do not guess or fabricate secret values.

## Authentication and email

Neon Managed Better Auth should own OTP creation, expiry, verification, sessions and account security. Remove the browser-generated demo OTP and localStorage sign-in gate before inviting real users.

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

The repository now has dependency-free Node scripts:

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

- Neon target IDs and CLI command recorded.
- Build/test scripts and GitHub Actions validation added.
- Neon CLI initialization/deployment still needs actual execution evidence.
- Managed Better Auth schema and application integration not yet verified.
- Resend credentials and sender-domain verification not yet configured for NUDGE.
- No Neon migration has been applied.
- Existing Supabase SQL retained as historical reference only.
