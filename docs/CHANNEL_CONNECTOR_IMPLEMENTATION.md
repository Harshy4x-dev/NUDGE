# Omnichannel connector implementation plan

This document tracks the implementation sequence for the NUDGE Connected Accounts hub. The provider directory and reusable security primitives are groundwork only; no provider is currently connected by this code.

## Current implementation

- [x] Provider-neutral directory for social, messaging, community, texting and email channels.
- [x] Per-provider account type, authorization method, inbound capability, outbound capability and access caveats.
- [x] Honest states: planned, research, limited, connected and needs attention. The UI does not mark a provider connected by listing it.
- [x] OAuth state signing and verification with a short expiry.
- [x] PKCE S256 pair generation.
- [x] AES-256-GCM encryption/decryption primitive for provider tokens.
- [x] Automated tests for the catalogue and security primitives.
- [x] Review-gated workspace, membership, invitation and audit schema migration drafted (`db/migrations/001_workspace_channels.sql`); not applied to a database.
- [x] Server-side Better Auth session, verified-email/2FA gate and active membership role lookup helper (`lib/workspace-access.js`).
- [x] Authenticated workspace list/create API with transactional owner membership and audit event (`api/workspaces/index.js`).
- [x] Workspace member list, owner-only role changes, and safe removal APIs (`api/workspaces/members/index.js`).
- [x] Role-checked workspace invitation creation, hashed single-use token, seven-day expiry, Resend delivery, acceptance page and email-bound acceptance (`api/workspaces/invitations/`).
- [x] Tenant-scoped connected-account metadata listing API (`api/channels/connections.js`); token ciphertext is never selected or returned.
- [x] Public provider capability catalogue API (`api/channels/catalog.js`) with no credentials or account secrets.
- [x] Expanded migration draft for contacts, conversations, messages, delivery attempts, plan/subscription, credit lots/ledger/reservations, AI usage, automation and payment-event records.
- [x] Added server-only environment placeholders for OAuth state signing and channel token encryption.
- [x] Persistent channel connection, OAuth attempt and webhook inbox table definitions drafted with workspace-scoped composite foreign key; not yet runtime-tested against Neon.
- [x] Pass the isolated Neon migration workflow after fixing a missing composite unique key on messages. Better Auth schema, all 22 business tables and the auth foreign-key dependency were verified on an expiring non-production branch (run 53275453248).
- [x] Run isolated Neon SQL integration checks: cross-workspace message reference rejected; audit and credit-ledger mutation rejected (run 53276146450).
- [x] Clean up the temporary Neon branch after each schema test.
- [ ] Complete token vault integration, key rotation and provider-specific secret lifecycle.
- [ ] OAuth callback routes, one-time state/nonce consumption and provider-specific authorization.
- [ ] Provider account discovery and user-selected account binding.
- [ ] Webhook signature verification, normalized event ingestion and idempotency.
- [ ] Provider-specific outbound adapters, rate limits, consent checks and delivery receipts.
- [ ] Production credentials, provider app review and end-to-end validation.

## Security prerequisites before OAuth can be activated

1. Resolve the authenticated user from the Better Auth server session on every start, callback and disconnect request. Never trust a browser-supplied user or workspace ID.
2. Resolve workspace membership and role from the database. A connection belongs to exactly one workspace; all reads, refreshes, sends and disconnects must enforce that workspace boundary server-side.
3. Create a persistent workspace model and membership policy before persisting provider connections. Do not use localStorage or browser state as an authorization source.
4. Create OAuth state bound to user, workspace, provider and a cryptographically random one-time nonce. Store/consume the nonce server-side; signature validation alone does not prevent replay.
5. Use PKCE S256 for providers that support authorization-code PKCE. Validate exact redirect URIs, issuer, audience, client ID, state and provider response.
6. Encrypt access and refresh tokens using a server-only 32-byte key held in deployment secrets. The channel-security helpers are primitives, not a complete token vault. Add key versioning and a rotation plan before production use.
7. Never return provider tokens to the browser, AI model, logs, analytics, error reports or client-side localStorage.
8. Request minimum scopes; record granted scopes and account identifiers. A connected account can only perform actions allowed by those scopes and current provider policy.
9. Disconnect must revoke provider authorization when supported, disable sends immediately, clear stored credentials and preserve only permitted audit history.
10. Verify inbound webhook signatures before processing. Use idempotency keys, replay protection, tenant resolution from the connection record and bounded retries.

## Proposed persistence model

Implement only after reviewing the current production database and workspace/auth model. Keep provider records separate from Better Auth's nudge_auth schema.

- workspaces: tenant-owned NUDGE workspace.
- workspace_members: user-to-workspace membership, role and status.
- channel_connections: workspace ID, provider key, provider account ID, display name, status, granted scopes, encrypted token references, expiry, health timestamps and creator.
- channel_oauth_attempts: hashed nonce, user ID, workspace ID, provider, PKCE verifier encrypted at rest, expiry and consumed timestamp.
- channel_webhook_events: provider event ID, connection ID, received time, processing status and idempotency outcome.
- channel_audit_events: workspace, actor, connection, action, timestamp and safe metadata. Never include raw tokens or message secrets.

Every table with tenant data must be accessed through server-side workspace authorization. Use composite uniqueness and foreign keys to prevent cross-workspace account binding. Do not assume one user equals one workspace.

## Provider delivery order

1. Meta business onboarding: Instagram professional accounts, Facebook Pages/Messenger and WhatsApp Business. One Meta app may support multiple products, but each permission, account type, app review and messaging policy is validated independently.
2. Telegram Bot API: bot authorization, webhook registration and bot-to-user initiation constraints.
3. Google and Microsoft email: OAuth, least-privilege scopes, mailbox selection, provider verification and secure webhook/subscription renewal.
4. Discord and Slack: workspace installation, admin consent, bot scopes and event subscriptions.
5. SMS/MMS/RCS providers: provider account linking, sender registration, regional coverage, consent and STOP handling.
6. X, LinkedIn, TikTok, LINE, Viber, WeChat and other providers: only after access eligibility, commercial terms, policy and actual API capabilities have been verified.

iMessage personal inbox automation is not a general public integration. Do not build private-API, device-scraping or session-cookie workarounds.

## API shape after prerequisites

- [x] GET /api/channels/catalog — public capability catalogue only; no secrets.
- [x] GET /api/channels/connections — current user's authorized workspace connections and safe metadata only.
- POST /api/channels/:provider/connect — authenticated, role-checked OAuth initiation; returns a provider authorization URL.
- GET /api/channels/:provider/callback — validates state, consumes nonce, exchanges code server-side and binds only the authorized selected account.
- POST /api/channels/:connectionId/disconnect — role-checked disconnect and token revocation.
- POST /api/webhooks/:provider — raw-body signature verification and idempotent event intake; no user session assumed, connection is resolved securely from verified provider context.

Do not expose these routes as successful stubs. Until each provider is implemented and tested, the UI must continue to report it as not connected or unavailable.

## Release gates

A connector is not production-ready until all of the following pass:

- OAuth state tampering, expiry, replay, wrong-user and wrong-workspace tests.
- PKCE and exact redirect URI validation.
- Token encryption, wrong-key rejection, rotation and redaction tests.
- Cross-tenant access denial for listing, refresh, send, webhook and disconnect.
- Revocation, expired token, insufficient scope, duplicate webhook and provider outage tests.
- Consent and suppression checks before every outbound operation.
- Provider app review and policy approval where required.
- End-to-end test on a provider test account, including receive and send where permitted.
- Clear UI capability state for every unsupported or unavailable operation.
- Usage/credit metering and external provider charges disclosed before paid activation.

## Current backend milestone

The first workspace backend layer is now in source control: migration draft, server-side identity/membership guard, and workspace list/create API. It is deliberately fail-closed unless the session user has verified email and Better Auth 2FA enabled. The repository currently has email verification disabled in Better Auth, and the business migration has not been applied, so these routes are not yet usable by ordinary new accounts. The migration is not automatically executed by deployment.

The catalogue and cryptographic helper tests are code, but they do not establish a live OAuth integration. No channel connection, inbox sync or outbound message should be represented as working until the release gates above are completed.
