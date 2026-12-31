# NUDGE production readiness checklist

This checklist separates completed hosting work from services that still need implementation and verification. The current browser app remains a demo.

## Hosting and source control

- [x] GitHub repository: `Harshy4x-dev/NUDGE`, default branch `main`.
- [x] Vercel project connected to the repository.
- [x] Initial production deployment reached `READY`.
- [ ] Confirm the latest documentation-only deployment reaches `READY`.
- [ ] Add a custom domain after the production application is ready.
- [ ] Add CI checks for syntax, tests, dependency and secret scanning.

## Dedicated backend provisioning

- [ ] Create a separate Supabase project for NUDGE. Do not reuse another product's project.
- [ ] Resolve the Supabase free-project limit in the existing organization before provisioning.
- [ ] Apply the committed schema through a timestamped migration.
- [ ] Run Supabase security advisors and resolve all high-risk findings.
- [ ] Verify RLS with at least two independent test users in different workspaces.
- [ ] Verify non-members cannot read workspace, contacts, conversations, subscriptions, wallets, lots, ledger entries or reservations.
- [ ] Verify browser clients cannot write balances, credit lots, ledger entries, reservations or subscription state.
- [ ] Verify admin-only operations reject ordinary workspace members.
- [ ] Verify SECURITY DEFINER helpers use a fixed search path and only trusted authorization checks.

## Authentication and email

- [ ] Replace browser-only OTP with Supabase Auth email OTP.
- [ ] Configure Resend as Supabase custom SMTP using secrets stored in Supabase, not source code.
- [ ] Use the Supabase email template token (`{{ .Token }}`) rather than a confirmation URL.
- [ ] Enforce OTP expiry, one-time use, attempt limits, resend cooldown and rate limits server-side.
- [ ] Verify session refresh, sign-out, password recovery and account enumeration protections.
- [ ] Remove the demo code display and localStorage authentication gate before real users are invited.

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

A production release is blocked until all of the following are true:

1. Dedicated Supabase project exists and the migration is applied.
2. Cross-tenant RLS tests pass.
3. Real email OTP and session handling pass security tests.
4. No service credentials are exposed to the browser.
5. Credit ledger concurrency and idempotency tests pass.
6. Payment and channel webhooks are authenticated and replay-safe.
7. Backup/restore, monitoring, incident response and access review are documented.
8. The current demo-only labels, sample data and simulated send paths are removed or clearly isolated from production.

## Current blocker

The existing Supabase organization has reached its limit of two active free projects. NUDGE must wait for a free project slot or an approved organization plan change. No existing project should be deleted, paused or repurposed without identifying it and confirming it is safe to change.
