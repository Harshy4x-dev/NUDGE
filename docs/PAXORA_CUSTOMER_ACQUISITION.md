# NUDGE Customer Acquisition & Sales Autopilot

Status: approved product direction; implementation pending
Feature audience: any eligible paying NUDGE workspace
First internal pilot: PAXORA
Primary messaging integration: official WhatsApp Business Platform (Cloud API)
Other channels: supported only through official APIs or authorized providers and subject to each channel's policies.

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
