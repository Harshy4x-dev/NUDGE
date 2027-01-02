# NUDGE server-side session and workspace authorization contract

This document defines the minimum authorization boundary for the first real backend. It is an implementation contract, not evidence that these controls already exist.

## Trust boundaries
- The browser is untrusted. Treat every request body, query parameter, header, workspace ID, member ID, role, channel ID and resource ID as attacker-controlled.
- A valid Better Auth session proves identity only. It does not prove membership in a workspace or permission to perform an action there.
- Cookie-authenticated workspace mutations must validate the request Origin against the configured Better Auth application origin; reject missing or mismatched origins.
- Neon credentials, Better Auth secrets, Resend credentials, AI-provider credentials and channel-provider tokens remain server-only.
- Never authorize from localStorage, hidden UI controls, client-provided role claims or a workspace identifier alone.

## Required request sequence
Every protected workspace endpoint must perform these checks in order:
1. Resolve the Better Auth session from the secure cookie using the server-side API.
2. Reject missing, expired, revoked or otherwise invalid sessions.
3. Require verified email and the approved completed password-plus-OTP authentication state.
4. Resolve the requested workspace from the route/resource.
5. Query workspace membership using the authenticated session's user ID and the resolved workspace ID.
6. Check the minimum permission for the requested operation on the server.
7. Validate the target resource belongs to that same workspace.
8. Execute the operation with workspace-scoped database predicates; do not fetch globally and filter in application memory.
9. Write an audit event for security-sensitive mutations, including actor, workspace, action, resource identifier, outcome and timestamp. Never include secrets or message contents unnecessarily.

Failure at any step must stop the request before data access or mutation.

## Tenant isolation rules
- Every tenant-owned row must carry a non-null workspace_id or be reachable only through a tenant-owned parent with an enforced foreign key.
- Membership and role lookups must include both user_id and workspace_id.
- Reads, updates and deletes must include the workspace scope in the database query.
- Inserts must derive workspace_id from authorized server-side context, never accept it as authoritative from the client.
- Cross-workspace foreign keys must be rejected. Prefer composite constraints such as (workspace_id, resource_id) where appropriate.
- Background jobs must persist the originating workspace and actor, then re-check workspace and authorization before executing.
- Webhooks must resolve tenant ownership from a verified provider-to-workspace mapping; never trust a workspace ID supplied in webhook JSON.
- Support/admin access must use a separate, explicit, audited authorization path. Do not create a universal hidden admin bypass.

## Minimum permission model
| Action | Minimum permission |
|---|---|
| View workspace data | active workspace membership |
| Invite/remove members | owner or administrator |
| Change roles or workspace settings | owner |
| Connect/disconnect external channels | owner or designated administrator |
| Send or schedule messages | channel-specific send permission |
| Configure automation or Autopilot | owner or designated administrator |
| View billing and subscription | owner or billing administrator |
| Change payment methods, purchase credits, enable auto top-up | owner |
| Read or mutate credit ledger | server-side service only; no direct browser writes |

Do not infer permissions from display labels. Use stable server-side role/permission identifiers.

## Required negative tests
Run these tests against the HTTP API and the real non-production database:
- User A cannot read, update or delete User B's workspace resources by swapping an ID.
- A workspace member cannot access another workspace's channel, conversation, contact, message, automation, job or billing record.
- A removed member's existing session immediately loses access to that workspace.
- A role downgrade immediately removes permissions no longer granted.
- Forged workspace_id, user_id, role, owner_id or created_by fields in request JSON have no authorization effect.
- A background job fails closed if membership or workspace status changes before execution.
- A webhook with an unknown or forged provider mapping cannot select a tenant.
- A browser request cannot create or alter credit balances, ledger entries, subscriptions, payment state or provider credentials.
- Concurrent membership revocation and mutation cannot leave an unauthorized operation committed after revocation is observed.
- All negative cases leave data unchanged and produce an appropriately scoped security audit event.

## Release evidence
Before production, record the schema/migration revision, endpoint under test, test identity pair, expected denial, actual HTTP result, database non-mutation assertion and CI run URL. Use synthetic accounts and data only.

No production launch is permitted based solely on this document. The implementation and tests must demonstrate the contract.