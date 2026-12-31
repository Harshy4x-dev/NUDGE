# NUDGE Credit Economy Specification

**Status:** Product policy approved; launch prices and unit rates are provisional pending cost validation.  
**Scope:** Subscription entitlements, AI usage credits, workspace wallets, rollover, top-ups and usage controls.

## 1. Commercial model

NUDGE uses a hybrid subscription + usage-credit model.

- Subscriptions grant access to product features, seats, channel allowances and a monthly credit allowance.
- Credits are consumed by AI and advanced intelligent automation.
- Ordinary messaging and standard workspace operations do not consume NUDGE credits.
- Third-party channel/provider charges are separate, disclosed pass-through or separately billed costs.
- No plan, credit price or allowance should be represented as final public pricing until unit economics are validated.

## 2. Proposed subscription tiers

USD, monthly billing:

| Plan | Price | Monthly credits | Seats | Connected channels |
|---|---:|---:|---:|---:|
| Free | $0 | 300 | 1 | 2 |
| Starter | $9 | 1,500 | 1 | 4 |
| Pro | $29 | 6,000 | 3 | 8 |
| Business | $79 | 20,000 | 10 | Expanded |
| Enterprise | Custom | Custom | Custom | Custom |

Feature entitlements are plan-controlled. Free is an introductory tier; Starter targets individuals; Pro targets small businesses; Business targets growing teams; Enterprise supports negotiated requirements.

Proposed annual discount: 20%. Annual subscribers receive their monthly credit allowance at each monthly service renewal, not all annual credits upfront.

## 3. What consumes credits

Illustrative launch rates; tune against measured provider costs and task complexity:

| Operation | Credits |
|---|---:|
| Short AI reply | 2 |
| Rewrite message | 2 |
| Translate message | 3 |
| Classify conversation | 1 |
| Conversation summary | 5 |
| Sentiment analysis | 5 |
| Business pitch generation | 10 |
| AI agent response | 3–10 |
| AI workflow decision | 5–15 |
| Complex AI workflow | 20–50+ |

Variable-cost tasks may be metered using actual model input/output usage and other billable resources. Show an estimate before unusually expensive operations where practical.

### Exempt operations

Do not charge NUDGE credits for:
- Sending or receiving ordinary manual messages.
- Basic inbox navigation and conversation management.
- Contact management and assignment.
- Standard team collaboration.
- Basic deterministic/rule-based automation.
- Viewing standard analytics.
- Connecting a channel, unless a separately disclosed third-party fee applies.

A manually written message is free of NUDGE credits; an AI-generated or AI-transformed message consumes credits.

## 4. Top-up packs

Proposed one-time purchases:

| Pack | Credits | Price |
|---|---:|---:|
| Mini | 2,000 | $5 |
| Growth | 5,000 | $10 |
| Pro | 12,000 | $20 |
| Scale | 30,000 | $45 |
| Enterprise | Custom | Custom |

Top-up availability may be restricted by payment, fraud and account eligibility controls. Purchased credits have a 12-month validity period from purchase, unless local law requires otherwise.

## 5. Wallet model

Use a hybrid wallet:
- One shared credit balance per workspace.
- Optional per-member usage limits controlled by workspace administrators.
- Member limits are sub-limits of the shared balance, not separate balances.
- The owner/admin can inspect usage, change limits and revoke AI permissions.
- All members' usage is attributed to the initiating member and workspace.

Recommended wallet accounting buckets:
1. Current-cycle subscription credits.
2. Rollover credits, with their own expiry date.
3. Purchased top-up credits, with purchase and expiry metadata.
4. Promotional or adjustment credits, with explicit source and expiry.

The displayed total is derived from eligible buckets; it is not an independently editable balance.

## 6. Rollover policy — approved

- Roll over 50% of eligible unused subscription credits at each monthly renewal.
- Rollover is available for one additional billing cycle only.
- Rollover credits expire at the end of that additional cycle.
- Rollover credits do not roll over again.
- Purchased top-up credits are not subject to subscription rollover and remain valid for 12 months.
- Cancellation, downgrade, refunds and statutory expiry requirements must be described clearly in customer-facing terms.

Implementation should preserve each credit lot's origin and expiry, rather than flattening all credits into one indistinguishable number.

## 7. Automatic top-ups — approved as opt-in

Automatic top-ups are disabled by default. A workspace owner must explicitly enable them and authorise a payment method.

Required settings:
- Low-balance trigger.
- Top-up pack or amount.
- Maximum spend per billing period.
- Optional maximum number of purchases per period.
- Payment method and explicit consent record.

Required safeguards:
- Never exceed the authorised spend cap.
- Notify the owner before/after purchases and when a cap blocks a purchase.
- Disable further attempts after payment failure until resolved.
- Provide a clear one-step way to disable auto top-up.
- Never silently upgrade a subscription.
- Do not retry in a way that can create duplicate purchases.

## 8. When credits are insufficient

- Warn the user at configurable low-balance thresholds.
- If auto top-up is enabled and within limits, attempt the authorised purchase.
- If no credits are available, block or pause only credit-consuming AI operations.
- Continue manual messaging, receiving messages, contacts and other non-credit features.
- Pause AI Autopilot actions safely; never silently fall back to an unapproved model or unmetered operation.
- Never allow a negative balance.
- Clearly explain how to add credits or change settings.

## 9. Transaction and metering lifecycle

For every credit-consuming operation:

1. Authenticate the user and verify workspace membership and feature entitlement.
2. Check member-level limits and workspace policy.
3. Estimate the maximum or expected cost.
4. Atomically reserve credits using an idempotency key.
5. Execute the AI/automation operation.
6. Measure actual billable usage.
7. Settle the actual charge and release any unused reservation.
8. If the operation fails before billable work, release the reservation.
9. Record the event and expose it in the usage history.

The ledger is append-only from the application perspective. Corrections are compensating entries, not silent edits or deletions.

## 10. Ledger event requirements

Each transaction should record:
- Unique transaction ID and idempotency key.
- Workspace ID and initiating member ID.
- Event type: grant, reserve, settle, release, rollover, purchase, refund, expiry or admin adjustment.
- Credit amount and currency amount where relevant.
- Source bucket and expiry metadata.
- Related AI operation, provider and model identifiers where appropriate.
- Usage measurements needed for cost audit.
- Timestamp, status and reason.
- Payment provider reference for purchases/refunds.
- Actor and reason for administrative adjustments.

Never expose provider secrets, private prompts or sensitive message content in the ledger UI.

## 11. Security and correctness requirements

- Server-authoritative balances and pricing; never trust client-submitted credit amounts.
- Atomic reservations and settlements to prevent concurrent overspending.
- Unique idempotency keys for AI operations and payment events.
- Verify payment webhook signatures and reconcile provider events.
- Enforce workspace tenant isolation on every wallet and ledger query.
- Apply role-based permissions to wallet settings and adjustments.
- Rate-limit expensive operations and top-up attempts.
- Audit all grants, refunds and administrative adjustments.
- Keep payment credentials and AI provider keys in server-side secret storage.
- Provide reconciliation jobs for wallet totals, ledger entries and payment records.
- Test retries, concurrency, partial failures, cancellation, downgrades and time-zone/billing-boundary behaviour.

## 12. Customer-facing transparency

The product must show:
- Available balance and its breakdown by credit bucket.
- Estimated cost before expensive operations when feasible.
- Actual cost after completion.
- Member-level usage and limits.
- Top-up history and expiry dates.
- Rollover amount and expiry.
- Auto top-up status, trigger and spend cap.
- Separate third-party messaging charges.

Do not use misleading language such as "unlimited AI" when AI is credit-metered.

## 13. Unit economics and launch gates

Before public launch, validate:
- Actual model costs per task and per token.
- Average and peak usage by plan.
- Infrastructure and database costs.
- Payment processing and foreign-exchange costs.
- Provider/channel charges and taxes.
- Abuse, retry and fraud exposure.
- Gross margin by plan and by AI operation.

Credit rates and package prices in this document are provisional until a measured cost model is approved. Price changes must be communicated prospectively; never retroactively charge for completed operations.

## 14. Implementation sequence

1. Finalise backend/database architecture and tenant model.
2. Implement wallet buckets and append-only ledger.
3. Implement reservation, settlement, release and idempotency.
4. Add plan entitlements, member limits and usage metering.
5. Add renewal rollover and expiry processing.
6. Integrate payment provider for top-ups and verified webhooks.
7. Add opt-in auto top-up with spend caps.
8. Build wallet, usage history and admin controls in the existing NUDGE design system.
9. Add concurrency, failure, security and reconciliation tests.
10. Run internal cost simulations before enabling paid AI Autopilot.

**Design constraint:** All credit-related UI must follow the existing NUDGE theme and components. This specification does not authorise a visual redesign or a backend/database vendor choice.
