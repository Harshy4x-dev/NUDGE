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
- [x] Inspect generated environment-variable names from workflow output: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX` (names only; values remain secret).
- [ ] Configure encrypted server-side Vercel environment variables.
- [ ] Verify pooled and direct Postgres connection strings independently.
- [ ] Confirm no production secret is present in Git or browser bundles.
- [ ] Verify app-level Postgres and Managed Better Auth connectivity.

## Authentication and email

- [ ] Confirm Managed Better Auth tables and actual user ID type.
- [x] Approve passwordless email OTP as the NUDGE sign-in model (no password step).
- [ ] Replace browser-only OTP with Neon Managed Better Auth email OTP (codes generated and verified by Neon; the frontend only calls the SDK).
- [ ] Configure Resend SMTP with a verified sender domain and wire the approved `emails/otp-verification.html` template.
- [ ] Enforce OTP expiry, one-time use, attempt limits, resend cooldown and server-side rate limits.
- [ ] Verify session refresh, sign-out, recovery and account enumeration protections.
- [ ] Remove demo code display and localStorage authentication gate before real users are invited.

## Tenant data and security

- [ ] Create Neon migrations for workspaces, memberships, subscriptions and credit tables.
- [ ] Enforce workspace membership checks on every tenant-scoped server request.
- [ ] Test two independent users in separate workspaces.
- [ ] Verify non-members cannot read another workspace's data.
- [ ] Verify browser clients cannot write wallets, lots, ledger entries, reservations or subscription state.
- [ ] Add rate limits, secure headers, input validation and audit logging.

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
- [ ] Preserve human review for sensitive, financial, legal, refund and complaint conversations.

## Release gates

Production launch is blocked until:
1. Neon Postgres and Managed Better Auth services are deployed and verified.
2. Real email OTP and session handling pass security tests.
3. Cross-tenant authorization tests pass.
4. No service credentials are exposed to the browser.
5. Credit ledger concurrency and idempotency tests pass.
6. Payment and channel webhooks are authenticated and replay-safe.
7. Backup/restore, monitoring, incident response and access review are documented.
8. Demo-only labels, sample data and simulated send paths are removed or clearly isolated from production.

## Current blockers

- Neon CLI provisioning completed successfully and generated environment-variable names have been inspected, but application connectivity and auth integration are not verified.
- No Neon-specific NUDGE migration has been applied.
- No production Better Auth or Resend credentials are configured in the app.
- The current browser-only OTP and localStorage gate remain demo-only.
- Real channel messaging, AI gateway and billing are not connected.
