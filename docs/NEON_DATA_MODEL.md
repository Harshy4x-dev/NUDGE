# NUDGE Neon business data model

**Status:** Architecture baseline plus a review-gated implementation draft. `db/migrations/001_workspace_channels.sql` now contains the first combined business-schema migration for tenancy, messaging, channels, subscriptions, credits, AI jobs and automation. It must pass the isolated Neon schema workflow and manual review before any production use. This file does not authorize production database changes.

## Database boundaries

Use the existing Neon Postgres project as the primary application database. Keep three logical areas separate:

- `nudge_auth`: Better Auth-owned identity, credential, two-factor and session tables.
- `public` (or a future explicitly named business schema): NUDGE workspace and product data.
- `neon_auth`: provisioned Neon Managed Auth schema; do not treat it as NUDGE's authoritative identity store or modify it as part of this implementation.

The exact business schema name should be fixed before generating migrations. Do not copy the historical Supabase schema as-is: its `auth.uid()`, Supabase RLS assumptions and platform-specific functions are not portable.

## Core entities and relationships

### Tenancy and membership

| Entity | Purpose | Important invariants |
|---|---|---|
| `workspaces` | Tenant root and workspace settings | Stable UUID; owner reference; lifecycle status |
| `workspace_memberships` | User-to-workspace membership and role | Unique (workspace_id, user_id); membership status; role enum/check |
| `workspace_invitations` | Pending invitations | Token stored as hash; expiry; inviter and role; single-use acceptance |
| `workspace_audit_events` | Security and administrative audit trail | Workspace-scoped; append-only to app role; actor and event metadata |

Roles should begin with owner, admin, member and read-only. Every privileged operation must check role and membership server-side. Do not infer authority from client-provided workspace IDs or UI visibility.

### Messaging domain

| Entity | Purpose | Important invariants |
|---|---|---|
| `channels` | Connected provider accounts | Workspace-scoped; provider account identity unique within provider; credentials encrypted outside ordinary rows or in a dedicated secret store |
| `contacts` | Workspace contact records | Workspace-scoped; normalized identifiers; optional provider identity |
| `conversations` | Thread/inbox record | Workspace-scoped; channel and contact belong to same workspace |
| `messages` | Inbound/outbound message records | Conversation and workspace consistency; provider message ID unique per channel when present; delivery state explicit |
| `message_delivery_attempts` | Provider send/retry tracking | Idempotency key; bounded retry state; provider response metadata redacted |
| `inbound_webhook_events` | Verified provider event inbox | Provider event ID unique; signature verification status; replay-safe processing |

Never store provider access tokens in plaintext application tables. Never accept a webhook as trusted until its provider signature/authentication has been verified. Message content is sensitive tenant data and must not appear in ordinary logs or credit-ledger descriptions.

### Plans and credit economy

| Entity | Purpose | Important invariants |
|---|---|---|
| `plan_catalog` | Versioned plan definitions | Server-owned prices/limits; effective dates; no client writes |
| `workspace_subscriptions` | Workspace plan and billing state | Provider subscription ID unique; explicit lifecycle and renewal timestamps |
| `credit_lots` | Grants of credits by source and expiry | Workspace-scoped; source type; granted, remaining and expiry values; no negative remaining |
| `credit_ledger_entries` | Append-only accounting history | Workspace, actor, event type, signed amount, source lot, idempotency key and correlation ID |
| `credit_reservations` | Temporary holds for AI jobs | Unique idempotency key per workspace; reserved, settled, released or expired state |
| `member_credit_limits` | Optional member sub-limits | Unique workspace/member pair; cannot exceed workspace policy |
| `top_up_settings` | Explicit auto top-up preferences | Disabled by default; owner-only changes; spend and count caps |
| `payment_events` | Verified payment provider events | Provider event ID unique; signature verification; idempotent processing |

The visible wallet total must be calculated from eligible unexpired lots and reservations. It must not be an independently writable balance field.

### AI and automation

| Entity | Purpose | Important invariants |
|---|---|---|
| `ai_jobs` | AI operation lifecycle | Workspace, actor, operation type, idempotency key and status |
| `ai_usage_records` | Actual provider usage/cost measurements | Correlate to job and reservation; store model/provider identifiers and token/cost measurements, not secrets |
| `automation_rules` | Deterministic and AI-assisted workflow definitions | Workspace-scoped; versioned; server validates allowed actions |
| `automation_runs` | Execution and audit state | Idempotent trigger handling; bounded retries; pause/cancel state and actor attribution |

AI provider calls must run server-side. A credit reservation is required before any billable AI work. Manual messaging and deterministic operations remain outside NUDGE credit consumption, consistent with `CREDIT_SYSTEM.md`.

## Cross-tenant integrity

For every tenant-owned row:

1. Store `workspace_id` explicitly, including on high-volume child records where it enables reliable scoping.
2. Use composite foreign keys where practical to ensure child rows cannot reference a parent from a different workspace (for example, `(workspace_id, conversation_id)`).
3. Add indexes beginning with `workspace_id` for common tenant queries.
4. Resolve the active user from the verified server session, then load membership and role from the database.
5. Never accept a role, owner ID, actor ID, credit amount, price, provider identity or permission from the browser as authoritative.
6. Test direct API access across two independent workspaces, including guessed UUIDs and modified request bodies.

Do not rely on frontend filtering. Do not assume Supabase's `auth.uid()` policies can be reused. If Postgres row-level security is later introduced, it must be designed around a trusted transaction-local identity context set by the server, with pooled-connection leakage tests; RLS is defense in depth, not a replacement for explicit authorization.

## Transaction and idempotency requirements

- Use database transactions for membership changes, credit reservations, settlements, releases, grants, rollovers and payment-event processing.
- Reserve from eligible credit lots in a deterministic expiry order (earliest expiry first), locking selected rows to prevent concurrent overspend.
- Ensure each logical operation has a stable idempotency key and a unique constraint at the correct tenant scope.
- Treat ledger rows as immutable; corrections use compensating entries.
- Store reservation allocations by lot so settlement/release returns to the correct source buckets.
- Enforce non-negative lot balances and prevent settlement exceeding reserved amounts.
- Process payment webhooks through a durable inbox with unique provider event IDs; verify signature before accepting events.
- Keep third-party channel charges separate from NUDGE AI credits.

## Indexing and retention starting points

Review query plans with representative data before launch. Expected index families include:

- Membership lookup: `(user_id, status)` and unique `(workspace_id, user_id)`.
- Inbox: `(workspace_id, status, updated_at DESC)`.
- Conversation messages: `(workspace_id, conversation_id, created_at DESC)`.
- Provider deduplication: unique `(channel_id, provider_message_id)` where provider ID is non-null.
- Credit lots: `(workspace_id, expires_at)` for eligible-bucket selection.
- Ledger history: `(workspace_id, created_at DESC)` and unique scoped idempotency key.
- AI jobs: `(workspace_id, status, created_at)`.
- Webhook inbox: unique `(provider, provider_event_id)` plus pending-processing index.

Retention, deletion, export and legal-hold rules must be defined for message content, audit events, provider webhook payloads and AI usage metadata before real customer data is onboarded.

## Current implementation boundary

The migration file is source-controlled but has not been applied to production. The workspace list/create API and session/membership helpers are also present, but they remain fail-closed until verified-email and fresh-2FA account flows are production-ready. The schema smoke-test workflow creates an expiring non-production Neon branch, generates the Better Auth schema there, applies the business migration, and verifies required tables. It does not change the production branch.

## Migration sequence

1. Confirm the business schema name and exact Better Auth schema/table naming for the pinned library version.
2. Generate and inspect Better Auth migrations separately; never hand-edit generated auth schema blindly.
3. Create tenancy tables and constraints.
4. Create messaging tables and provider-event inbox.
5. Create plan, credit-lot, ledger and reservation tables.
6. Create AI job and automation tables.
7. Add indexes after validating query patterns and migration cost.
8. Seed only non-production plan catalog data through a reviewed, repeatable seed.
9. Apply migrations to a non-production branch and run schema, authorization, concurrency and restore tests.
10. Only after sign-off, schedule a separately reviewed production migration.

## Required tests

- Cross-workspace parent/child foreign-key mismatch is rejected.
- User without membership cannot read or mutate any tenant resource by direct API call.
- A member cannot grant themselves owner/admin role.
- Two concurrent reservations cannot overspend the same credit lot.
- Duplicate reservation, settlement, release and webhook events are idempotent.
- Failed AI jobs release unused reservations.
- Expired lots cannot be spent; rollover lots cannot roll over twice.
- Manual messages remain available when the AI credit balance is zero.
- Provider credentials and private message content do not leak into logs.
- Pooled database connections do not leak tenant or identity context between requests.

**Release boundary:** This proposal is not a migration, not a claim that these tables exist, and not permission to modify the production Neon branch.
