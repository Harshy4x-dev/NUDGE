# NUDGE Customer Acquisition & Sales Autopilot

Status: approved product direction; implementation pending
Feature audience: any eligible paying NUDGE workspace
First internal pilot: PAXORA
Primary product model: provider-neutral omnichannel connection hub
Channel coverage: social networks, business messaging, chat, SMS/RCS where supported, and email
Connection method: official OAuth, embedded onboarding, bot authorization, or authorized provider linking; never collect social passwords

## Product decision

Customer Acquisition & Sales Autopilot is a first-class, reusable NUDGE capability. It is not a PAXORA-only feature, private customization or separate application. Any NUDGE customer with the required paid plan or paid add-on entitlement can configure and use it for their own organization, products, services, brand voice, target markets and sales process.

PAXORA is simply the first internal workspace/pilot. Never hard-code PAXORA's identity, services, pricing, leads, playbook, credentials or business rules into shared product logic. Every customer gets an independently configured workspace experience with strict tenant isolation.

The feature combines prospect research, lead qualification, personalized outreach, channel connections, a unified sales inbox, CRM pipeline and controlled autonomous follow-up.

## Commercial access and usage

- Gate activation behind a server-enforced paid entitlement (eligible subscription tier or separately purchased add-on). Do not rely on hidden UI controls or client-supplied plan names.
- Define entitlement checks for workspace-level access, seats, prospecting/search allowances, campaign limits, connected channels and automation capabilities.
- Meter AI-intensive work (research synthesis, qualification, personalized message generation and advanced automation) through NUDGE's existing approved hybrid subscription + usage-credit economy. Manual review, ordinary inbox use and basic CRM actions should not unexpectedly consume AI credits.
- Keep exact prices, included quotas, overages and tier mapping configurable by product admins; do not invent or hard-code commercial prices in this implementation.
- Clearly disclose third-party channel charges, provider fees, Meta messaging pricing where applicable and external data-provider charges. These costs are distinct from NUDGE credits unless product pricing explicitly says otherwise.
- Enforce quotas, rate limits, spend caps and concurrency limits server-side. Show usage, remaining allowance and projected/actual external costs to workspace admins.
- Provide an upgrade path when entitlement or quota is missing. Never silently start paid external services or incur unapproved third-party charges.

## Customer setup and workflow

1. **Activate:** workspace owner purchases an eligible plan/add-on and enables the feature.
2. **Configure business profile:** customer supplies business name, website, geography, target markets, products/services, approved prices, ideal customer profile, differentiators, brand voice, proof points and prohibited claims.
3. **Connect channels:** customer connects their own business accounts using official OAuth/embedded onboarding or authorized provider flows. NUDGE must never ask for WhatsApp Web QR/session cookies or personal account passwords.
4. **Set sales policy:** customer chooses target segments, permitted prospect sources, outreach channels, daily/weekly caps, operating hours, follow-up rules, handoff rules and autonomy level.
5. **Discover prospects:** research businesses from permitted public business sources and directories. Capture source URLs, retrieval time and evidence.
6. **Identify needs:** analyze public business presence for verifiable opportunities such as no website, broken/outdated website, weak mobile experience, inconsistent branding, poor conversion path, missing booking/commerce flow or relevant automation opportunity.
7. **Qualify:** score prospects using customer-defined fit, evidence, service match, geography, likely value and channel eligibility. Explain why each prospect was selected.
8. **Compose:** generate concise, personalized, problem-first messages using only the customer's approved business knowledge. Never invent audit findings, relationships, testimonials, results, discounts or promises.
9. **Check eligibility:** before every send, evaluate channel policy, consent/permission, template status, suppression status, local law, quotas, workspace entitlement and customer-defined rules.
10. **Send and converse:** deliver only through eligible connected channels. Receive replies in NUDGE's unified inbox, classify intent, answer routine factual questions from approved knowledge and qualify needs.
11. **Follow up:** schedule only when the recipient has requested it or channel rules and applicable law otherwise permit it. Stop on opt-out, objection or negative response.
12. **Track results:** manage the sales pipeline from discovered and researched through qualified, eligible, contacted, replied, interested, meeting, proposal, won, lost or suppressed. Report outcomes and attributable usage/costs.

## Omnichannel account connections

NUDGE must be designed around a provider-neutral channel adapter system. WhatsApp is one connector among many, not the product's centre of gravity. A customer connects each account once through that provider's official authorization flow, selects the pages/inboxes/numbers they control, reviews the requested permissions, and can later reconnect, revoke or disconnect it from NUDGE Settings.

### Target channel catalogue

Build the connector framework so providers can be added without redesigning the inbox or sales workflow. Prioritize these categories and providers:

| Category | Providers to support / evaluate | Connection and capability notes |
|---|---|---|
| Social DMs | Instagram, Facebook Messenger, TikTok, X, LinkedIn | OAuth/business authorization where offered. Permissions, page/account type, app review and messaging windows vary. Some APIs are restricted to approved business use cases. |
| Business messaging | WhatsApp Business, Telegram | WhatsApp Business Platform or approved BSP; Telegram Bot API/bot authorization. Do not automate consumer WhatsApp Web sessions. |
| Community and team chat | Discord, Slack | OAuth or bot installation with explicit workspace/channel scopes; respect server/workspace admin permissions. |
| SMS and phone messaging | SMS, MMS, RCS through providers such as Twilio, Telnyx or other approved regional gateways | Provider account linking/API credentials via secure server-side setup; sender registration, country coverage, opt-out and telecom rules apply. |
| Email | Gmail / Google Workspace, Outlook / Microsoft 365, other providers through approved OAuth or standards-based integrations | OAuth first; least-privilege mailbox scopes; support send/read capabilities only where granted. |
| Additional regional messengers | LINE, Viber, WeChat and other providers where official business APIs and eligible access exist | Add only after API, geography, account eligibility and policy review. |

This is a target integration catalogue, not a claim that every provider is already connected or that every API grants identical capabilities. The product must show a per-provider capability matrix: connect, receive, reply, initiate, media, templates, reactions, read/delivery status, webhook support, geographic availability and any approval requirement.

### Account-linking experience

- Provide a **Connect account** directory grouped by Social, Messaging, SMS and Email.
- Start the provider's official OAuth/embedded onboarding or bot installation flow. The customer signs in on the provider's own trusted authorization page, not in a NUDGE password form.
- Show the exact requested scopes and why NUDGE needs them before redirecting.
- Let the customer choose the business page, professional account, workspace, bot, phone number or mailbox to connect when the provider supports selection.
- Store access and refresh tokens encrypted server-side; never expose them to browser JavaScript, logs, analytics or AI prompts.
- Persist granted scopes, provider account ID, account type, connected workspace, token expiry/health and capability flags.
- Support token refresh, reconnect, permission-change detection, webhook verification, disconnect and revocation. On disconnect/revocation, stop queued sends immediately and preserve auditable history according to retention policy.
- Never ask users to paste personal passwords, session cookies, QR-session exports or browser storage into NUDGE. For providers without OAuth, use a documented secure provider credential flow only when permitted; clearly explain the security implications.
- A linked account does not automatically authorize every action. Enforce the exact scopes, account type, channel rules, user role, customer consent and platform approval for each operation.

### Provider adapter contract

Each connector should implement a consistent server-side interface for:
- authorization URL / embedded onboarding, callback validation and state/PKCE protection where applicable;
- account discovery and selection, granted-scope inspection and connection health;
- inbound webhook verification, normalization and idempotent event ingestion;
- message composition validation, media/template handling and outbound delivery where allowed;
- provider rate limits, messaging windows, error normalization, retry/backoff and delivery receipts;
- token refresh/revocation, disconnect and audit events.

Normalize provider events into a shared conversation model while retaining the original provider IDs and metadata. Do not pretend all providers support the same features. Unsupported actions must be disabled with a clear explanation, not silently emulated through scraping or browser automation.

### Platform-specific constraints

- **Instagram / Facebook Messenger:** use Meta's official APIs and eligible professional/page accounts. Respect app review, permissions, messaging windows, recipient interaction requirements and current platform policies.
- **TikTok, LinkedIn and X:** treat messaging access as restricted and subject to current API products, approved scopes, account eligibility and commercial access. Do not promise general-purpose DM automation until the exact use case is approved.
- **Telegram:** use authorized bots and Bot API capabilities; a bot cannot initiate a private conversation until the user has started or otherwise authorized the interaction.
- **Discord / Slack:** use bot/app installation and workspace scopes; respect server or workspace administrator controls and channel membership.
- **SMS / MMS / RCS:** route through approved messaging providers, apply sender registration and country-specific telecom rules, and maintain consent and STOP/opt-out suppression.
- **Email:** use OAuth and least-privilege scopes; honor unsubscribe requirements, sender reputation and applicable anti-spam laws.
- **iMessage:** do not promise direct personal iMessage inbox integration. Apple does not provide a general public API for third-party apps to read and automate a user's personal iMessage conversations. Offer only legitimate supported alternatives if/when available; never use private APIs, device scraping or deceptive workarounds.

### Cross-channel conversation identity

A person may contact a business through several channels. Keep identities channel-specific by default and only merge them into one contact when the workspace has a reliable matching basis and lawful grounds. Do not infer that two handles, phone numbers or email addresses belong to the same person. Record the source and confidence of any manual or verified merge. Consent is channel- and purpose-specific; permission on one channel must never be reused as permission on another.

## WhatsApp integration requirements

Use Meta's official WhatsApp Business Platform / Cloud API or an authorized provider connected to it. Support proper business onboarding, number/account ownership verification, webhook subscription, approved templates, delivery status and inbound events.

Before sending, verify:
- The recipient supplied their number/username and the business has the required permission/opt-in for the intended WhatsApp communication.
- The customer's WhatsApp Business account and phone number are properly connected and approved.
- Business-initiated messages use an approved template where required.
- Free-form replies are only sent inside the active 24-hour customer-service window; outside it use an approved template.
- The recipient is not on the workspace/global suppression list and has not opted out.
- Meta's current policies, rate/quality limits, template categories and applicable local laws are satisfied.

Persist the consent source, wording/version, timestamp, scope/categories and evidence. Provide clear opt-out handling and enforce it before every send. A number appearing on a public website, directory or social profile is not WhatsApp opt-in. Do not infer permission from public availability or from a past unrelated interaction.

Re-check Meta's current WhatsApp Business Messaging Policy and technical documentation before release; policies and pricing can change.

## Autonomy and customer controls

Offer clear autonomy levels configurable by each workspace:
- **Research:** find, analyze, score and organize prospects; no messages sent.
- **Draft:** prepare personalized messages for customer review; no messages sent.
- **Autopilot:** autonomously send and handle only messages that pass every policy, consent, entitlement and customer-configured rule.

Autopilot is not unrestricted bulk messaging. Even in Autopilot, NUDGE must block:
- Cold WhatsApp messages to scraped or merely publicly listed numbers without required permission.
- Bulk blasts, purchased lists, contact scraping, evasion of platform limits or repeated messages after silence/objection.
- Fabricated claims, false urgency, impersonation or undisclosed AI identity where disclosure is legally/platform required.
- Any send where consent, channel eligibility, template status, recipient identity or policy status is uncertain.
- Autonomous discounts, binding quotes outside approved rules, contracts, refunds, payment instructions or commercial commitments not explicitly authorized.
- Actions that exceed the workspace entitlement, quota, spending cap or operating hours.
- Deletion/export of customer data or changes to account/security/payment settings without authorized control.

Escalate negotiation outside approved rules, custom proposals, high-value opportunities, sensitive information, complaints, legal/privacy matters, uncertain intent and requests to change commercial terms to a human. Make handoff visible in the inbox.

Provide workspace admins with pause/resume, per-channel disconnect, per-campaign stop, global emergency kill switch, message limits, spend caps, audit history and the ability to disable Autopilot immediately.

## NUDGE modules and data model

Add these capabilities to the existing NUDGE workspace, preserving its current UI, design system and Liquid Glass treatment:
- **Sales workspace:** business profile, ideal customer profile, target geography and configurable sales playbook.
- **Prospecting:** searches, source records, evidence snapshots, lead score, qualification rationale and deduplication.
- **Entitlements & metering:** plan/add-on access, quotas, AI-credit usage, external channel costs, limits and admin overrides.
- **Channel connections:** workspace-owned channel accounts, authorization status, token health, templates and webhook state.
- **Outreach eligibility:** consent ledger, channel permissions, approved templates, suppression list and send-policy evaluator.
- **Campaign queue:** per-prospect drafts, channel choice, schedule, eligibility decision, idempotent delivery state and cost estimate.
- **Unified inbox:** inbound/outbound messages, channel identity, delivery/read/error events, AI response suggestions and human handoff.
- **CRM pipeline:** discovered, researched, qualified, eligible, contacted, replied, interested, meeting, proposal, won, lost and suppressed.
- **Audit log:** actor (agent/user/system), decision, policy checks, evidence, entitlement/quota check, message/template ID, timestamps and provider response.

Suggested logical entities (adapt to the existing schema after inspecting migrations):
- prospects, prospect_sources, prospect_evidence, prospect_scores
- workspace_business_profiles, workspace_playbooks, workspace_services, workspace_pricing
- feature_entitlements, usage_reservations, usage_settlements, external_cost_events
- channel_accounts, channel_templates, channel_consents, contact_suppressions
- outreach_campaigns, outreach_jobs, outbound_messages, delivery_events
- conversation_handoffs, sales_opportunities, agent_audit_events

All records must be workspace-scoped. Enforce tenant authorization and entitlements server-side; never trust workspace IDs, plan names, permissions or quotas supplied by the browser. A user in one workspace must never read or act on another workspace's prospects, contacts, credentials, campaigns, conversations or analytics. Keep provider tokens and webhook secrets server-side. Verify webhook signatures, deduplicate events, use idempotency keys, enforce rate limits and retain a minimal auditable consent record. Protect prospect research against prompt injection and malicious content in external websites. Do not run migrations against production until reviewed and tested on a non-production database branch.

## Delivery sequence

1. Product/UI: add a generic Sales & Prospecting workspace capability with paid entitlement states and customer onboarding; PAXORA is only seeded as the first internal pilot.
2. Commercial controls: implement server-side plan/add-on entitlements, usage metering, quotas, external cost visibility and spend limits.
3. Data: design and test tenant-scoped prospect, consent, campaign, message, entitlement and audit schema on non-production Neon.
4. Prospect research: implement permitted source adapters, evidence capture, scoring and deduplication.
5. AI: implement server-side prospect analysis and pitch generation using each workspace's approved knowledge and rules.
6. WhatsApp: connect Meta Cloud API, customer onboarding, webhook verification, templates, opt-in ledger and policy gate.
7. Inbox: unify channel events with existing conversations and human handoff.
8. Autopilot: enable only eligible sends and approved routine replies, with per-workspace controls, quotas, kill switch and full audit trail.
9. QA: test missing/invalid entitlement, quota exhaustion, missing consent, expired 24-hour window, unapproved template, duplicate webhook, tenant isolation, prompt injection in prospect websites, rate limits, failed delivery, opt-out and human escalation.
10. Release: keep outbound automation disabled until channel account connection, credentials, policy checks, commercial controls, security review and end-to-end tests pass.

## Current constraints

NUDGE is still a prototype and its README records that external messaging is not connected. This document is a product specification, not a claim that WhatsApp is connected or outbound messaging is live. Current approved NUDGE production stack is Neon Postgres, Vercel, Better Auth and Resend. Preserve that stack and the current UI. Do not substitute Supabase or change the existing architecture as part of this feature.


## Product-wide omnichannel requirements

- The shared inbox, prospect record, campaign, automation rules and analytics must work across every connected provider through normalized channel adapters.
- A workspace can connect multiple accounts per provider where supported, with independent permissions, limits, health and disconnect controls.
- Customers choose the preferred channel per campaign/contact; NUDGE must not silently switch channels to bypass a block, opt-out, missing consent or provider restriction.
- Maintain separate consent/suppression state for each channel and communication purpose. A global opt-out can suppress more broadly, but a channel-specific opt-out must at minimum stop that channel immediately.
- Keep a per-provider capability and availability registry so the UI reflects what that exact account and granted scope can do.
- Connector availability, external fees, country restrictions and approval status must be visible before activation. Never describe a planned connector as live.
- Add provider-specific contract tests and webhook fixtures; test expired/revoked tokens, insufficient scopes, duplicate/out-of-order events, rate limits, opt-outs, failed delivery and account disconnection.


## Implementation tracking

See [CHANNEL_CONNECTOR_IMPLEMENTATION.md](./CHANNEL_CONNECTOR_IMPLEMENTATION.md) for the current code status, workspace and OAuth security prerequisites, proposed persistence model, provider rollout order, API contract and release gates. The Connected Accounts directory and security primitives are groundwork only; no live provider connection is claimed.
