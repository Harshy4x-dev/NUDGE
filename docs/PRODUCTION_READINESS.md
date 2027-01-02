# NUDGE production readiness checklist

The current application is still a browser-only prototype. Hosting and repository checks are not proof of a production backend.

## Hosting and source control

- [x] GitHub repository: `Harshy4x-dev/NUDGE`, default branch `main`.
- [x] Vercel project connected to the repository.
- [x] Static production deployment reached `READY`.
- [x] Dependency-free Node build validation added.
- [x] Baseline Node tests added.
- [x] GitHub Actions CI added for pushes and pull requests to `main`.
- [x] CI build and tests pass.
- [x] Vercel static output directory configured; deployment reached `READY`.
- [ ] Add a custom domain after production application readiness.

## Neon provisioning

- [x] User supplied target organization ID, project ID, production branch and requested services.
- [x] Project-scoped `NEON_API_KEY` repository secret configured without exposing its value.
- [x] Run `neon init` with supplied target identifiers.
- [x] Preview Neon config plan and deploy requested services successfully in GitHub Actions.
- [x] Generated `neon.ts` and `.neon` project configuration committed.
- [x] Inspect generated environment-variable names from workflow output (names only; values remain secret).
- [ ] Configure encrypted server-side Vercel environment variables.
- [ ] Verify pooled and direct Postgres connection strings independently.
- [ ] Confirm no production secret is present in Git or browser bundles.
- [ ] Verify app-level Postgres connectivity.
- [x] Generate and apply the Better Auth schema to an isolated, expiring Neon non-production branch (schema smoke test passed; branch expires after 7 days).

## Authentication and email

- [x] Approve password + email OTP at every sign-in.
- [x] Confirm Better Auth Two-Factor plugin withholds the pending session until second-factor verification succeeds.
- [x] Document self-hosted Better Auth on Neon Postgres as the app auth architecture; Neon Managed Auth remains provisioned but is not the app's authoritative auth system.
- [x] Document forced 2FA enrollment at user creation, alternate sign-in restrictions and no trusted-device bypass.
- [x] Identify and document the passwordless sign-in endpoint exposed by Better Auth Email OTP as a potential 2FA bypass.
- [ ] Verify a supported server-side way to disable/reject Email OTP passwordless sign-in before enabling the Email OTP plugin.
- [ ] Add integration test proving direct calls to passwordless Email OTP sign-in cannot create a session.
- [x] Add Better Auth, `pg`, Resend, Kysely and Vite dependencies; CI synchronized the npm lockfile.
- [x] Add server-side Better Auth instance with isolated PostgreSQL schema configuration and Vercel Node auth handler (schema migration smoke-tested).
- [x] Add the Better Auth browser client and connect existing auth UI without visual changes.
- [ ] Verify every new user has OTP 2FA enabled and cannot disable it.
- [ ] Verify password sign-in withholds the authenticated session until OTP succeeds.
- [ ] Verify OTP expiry, single use, attempt limits, resend cooldown and server-side rate limits.
- [ ] Configure Resend sender domain and connect `emails/otp-verification.html`.
- [ ] Verify email verification, password reset, session refresh, sign-out and revocation.
- [x] Remove browser-generated OTP display and replace the localStorage authentication gate with a server-session check. Demo workspace data and simulated messaging remain.

## Tenant data and security

- [x] Draft the Neon tenant, messaging, subscription, credit-ledger and AI-job data model with explicit non-production migration boundaries (`docs/NEON_DATA_MODEL.md`).
- [x] Define the server-side session, workspace membership, tenant-scoped query, background-job and webhook authorization contract (`docs/SESSION_AUTHORIZATION_CONTRACT.md`).
- [x] Create a review-gated Neon migration for workspaces, memberships, invitations, audit events, channel connections, OAuth attempts and webhook inbox (`db/migrations/001_workspace_channels.sql`). The migration has not been applied to any database.
- [x] Add server-side Better Auth session and active workspace membership helpers (`lib/workspace-access.js`).
- [x] Add authenticated workspace list/create API with transactional owner membership and audit event (`api/workspaces/index.js`).
- [x] Add static security-contract tests for the migration and workspace API.
- [x] Apply the complete business migration to an isolated, expiring Neon branch after generating Better Auth schema; verify all 22 business tables and the `nudge_auth.user` foreign-key target.
- [x] Execute real SQL tests on the isolated Neon branch proving cross-workspace message references are rejected and audit/credit-ledger rows cannot be updated or deleted (run 53276146450).
- [x] Automatically delete the isolated test branch after verification; a separate cleanup workflow removes only NUDGE-prefixed temporary test branches.
- [x] Add server-side membership authorization helper and workspace/channel read endpoints; extend the same guard to every future tenant route.
- [ ] Enforce workspace membership checks on every tenant-scoped server request.
- [ ] Test two independent users in separate workspaces.
- [ ] Verify non-members cannot read another workspace's data.
- [ ] Verify browser clients cannot write wallets, ledger entries, reservations or subscription state.
- [x] Add workspace creation audit events and request validation for initial workspace/channel read routes.
- [ ] Add comprehensive rate limits, secure headers and audit logging across all endpoints.

## Credit wallet and billing

- [ ] Implement server-authoritative credit reservation, settlement and release.
- [ ] Make every ledger mutation atomic and idempotent.
- [ ] Test insufficient balance, duplicate requests, concurrent reservations, failed jobs and refunds.
- [ ] Implement the agreed 50% one-cycle rollover rule without repeated rollover.
- [ ] Implement purchased-credit expiry and explicit promotional-credit expiry.
- [ ] Keep automatic top-up opt-in, disabled by default and bounded by customer-defined spend caps.
- [ ] Select a payment provider and validate pricing against actual infrastructure and model costs.
- [ ] Verify payment webhooks cryptographically and make event processing idempotent.
- [ ] Never let AI-credit exhaustion block ordinary manual messaging.

## AI, channels and automation

- [ ] Select an AI provider and route requests through trusted server-side functions.
- [ ] Keep provider keys server-side; never expose them in frontend bundles or browser storage.
- [ ] Add tenant-scoped context retrieval, prompt-injection defenses, output validation and usage metering.
- [ ] Select official channel providers and confirm each channel's API permissions and commercial requirements.
- [ ] Verify inbound webhook signatures and outbound delivery receipts.
- [ ] Add idempotency, bounded retries, dead-letter handling and delivery-status tracking.
- [ ] Keep Autopilot off by default until permission checks, rate limits, audit logs, pause controls and human escalation pass tests.
- [ ] Preserve human review for sensitive commitments, financial, legal, refund and complaint conversations.

## Release gates

Production launch is blocked until:
1. Neon Postgres connectivity and the final authoritative auth service are verified.
2. Password + email OTP and session handling pass security tests.
3. Cross-tenant authorization tests pass.
4. No service credentials are exposed to the browser.
5. Credit ledger concurrency and idempotency tests pass.
6. Payment and channel webhooks are authenticated and replay-safe.
7. Backup/restore, monitoring, incident response and access review are documented.
8. Demo-only labels, sample data and simulated send paths are removed or clearly isolated from production.

## Current blockers

- Neon CLI provisioning completed successfully and generated environment-variable names have been inspected, but application connectivity is not verified.
- Neon Managed Auth is provisioned but is not selected as NUDGE's authoritative auth system; self-hosted Better Auth with its Two-Factor plugin is the documented implementation direction.
- Better Auth schema migration succeeded on an isolated expiring Neon test branch; no production auth migration has been applied.
- Production Better Auth/Neon/Resend environment variables are not configured in Vercel (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`).
- The auth UI now calls the Better Auth server, but live sign-in remains blocked until production credentials, email verification/reset flows and end-to-end tests are complete. The workspace and channel schema plus SQL tenant-integrity tests passed on an isolated Neon branch; workspace APIs remain fail-closed until email verification is enabled. Existing inbox content and outbound messaging remain demo-only.
- Real channel messaging, AI gateway and billing are not connected.
- Latest Vercel deployment for the current auth implementation reached `READY`; this confirms hosting/build only, not live database connectivity or authenticated user flows.
