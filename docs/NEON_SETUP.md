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

## Provisioning handoff

A GitHub Actions workflow has been prepared at `.github/workflows/neon-provision.yml`. It runs the Neon CLI in a clean CI environment and keeps the API key out of the repository.

The one required owner action is:

1. In Neon Console, create a **project-scoped API key** for the supplied NUDGE project (preferred over an account-wide key).
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Set the secret name to `NEON_API_KEY` and paste the key as its value. Do not paste the key into a chat, issue, commit or workflow log.
4. Tell the assistant when the secret is saved. The workflow can then be triggered by a small commit to `ops/neon-provision.trigger`.

The workflow runs:

```bash
npm i -g neon@latest
neon init -y --no-agent-setup --org-id org-aged-mode-46346467 --project-id shy-king-67893916 --branch production --services postgres,auth
neon config plan
neon deploy
npm run build
npm test
```

It prints environment variable **names only**, removes local `.env` files before committing, and commits generated project configuration only. It does not apply `--update-existing` automatically: if Neon reports a conflict with existing production branch settings, it stops for review rather than silently overriding them.

If the CLI reports a branch/config conflict, review the plan before authorizing any update.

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

- Neon target IDs and CLI command recorded.
- Secure GitHub Actions provisioning workflow prepared; awaiting the project-scoped `NEON_API_KEY` secret.
- Build/test checks pass in GitHub Actions.
- Vercel static production deployment is READY.
- No Neon migration has been applied.
- Resend credentials and sender-domain verification not yet configured for NUDGE.
- Existing Supabase SQL retained as historical reference only.
