# PAXORA Customer Acquisition inside NUDGE

Status: approved product direction; implementation pending
Owner/workspace: PAXORA
Product: NUDGE
Primary channel: official WhatsApp Business Platform (Cloud API)
Additional channels: only where their official APIs and account permissions support the intended workflow.

## Product decision

PAXORA's customer-acquisition operation will run as a dedicated workspace/agent capability inside NUDGE. Do not build a separate WhatsApp sales bot or a second inbox. NUDGE remains the messaging brain, unified inbox, automation engine and audit surface. PAXORA is the first business workspace using this capability.

The feature should be reusable by other NUDGE workspaces later, with strict tenant isolation. PAXORA-specific services, brand voice, pricing, qualification rules and sales playbooks belong in workspace configuration, not hard-coded global behavior.

## End-to-end workflow

1. Discover businesses from permitted public business sources and directories.
2. Research each business's public website and public business presence. Identify verifiable opportunities such as no website, broken/outdated website, weak mobile experience, inconsistent branding, poor conversion path, missing booking/commerce flow or relevant automation opportunity.
3. Score and qualify prospects using fit, evidence, service match, likely value, geography and contact-channel suitability.
4. Save prospect evidence, source URLs, discovery time, confidence, business contact channel and suppression/consent state.
5. Generate a concise, personalized, problem-first pitch using PAXORA's approved identity and current service/pricing catalogue. Never invent an audit finding, customer relationship, testimonial, result or promise.
6. Select an eligible channel and delivery route. If WhatsApp outreach eligibility is not established, do not send a WhatsApp message. Offer an opt-in route (for example, a website contact form or click-to-WhatsApp invitation) or use another lawful, appropriate public business contact channel.
7. Receive inbound replies into NUDGE's unified inbox; classify intent; answer routine factual questions from approved PAXORA knowledge; qualify needs and budget; arrange human handoff for negotiation, custom commitments, complaints, legal/privacy questions or uncertain requests.
8. Track outcomes: contacted through eligible channel, replied, interested, meeting/demo requested, proposal requested, won, lost, do-not-contact.
9. Schedule follow-ups only where the person has asked for them or the channel's rules and applicable law permit them. Stop immediately on opt-out or objection.

## WhatsApp integration requirements

Use Meta's official WhatsApp Business Platform / Cloud API or an authorized provider connected to it. Do not automate WhatsApp Web, scrape sessions, use unofficial libraries, or ask for QR/session cookies.

Before sending, verify:
- The recipient supplied their number/username and the business has the required permission/opt-in for the intended WhatsApp communication.
- The WhatsApp Business account and phone number are properly connected and approved.
- Business-initiated messages use an approved template where required.
- Free-form replies are only sent inside the active 24-hour customer-service window; outside it use an approved template.
- The recipient is not on a workspace/global suppression list and has not opted out.
- Rate, quality, template-category and local-law restrictions are satisfied.

Persist the consent source, wording/version, timestamp, scope/categories, and evidence. Provide clear opt-out handling and enforce it before every send. Do not infer WhatsApp opt-in merely because a number appears on a public website or because a person once messaged the business.

Meta's current WhatsApp Business Messaging Policy requires that people have provided their number/username and opted in to subsequent WhatsApp messages/calls; it also requires approved templates for initiating conversations on the Platform and limits free-form replies to the 24-hour customer-service window. Always re-check the current policy and technical documentation before release.

## Autonomy and safeguards

Target mode: autonomous operation for permitted tasks, not unrestricted bulk messaging.

NUDGE may autonomously research prospects, record evidence, score leads, draft pitches, send messages only when all eligibility checks pass, answer routine inbound questions, apply approved follow-up rules, update CRM stages and notify the PAXORA owner.

Hard blocks:
- No cold WhatsApp messages to scraped or merely publicly listed numbers without the required permission.
- No bulk blasts, purchased lists, contact scraping, evasion of platform limits, or repeated messages after silence/objection.
- No fabricated claims, false urgency, impersonation or undisclosed AI identity where disclosure is legally/platform required.
- No sending if consent, channel eligibility, template status, recipient identity or policy status is uncertain.
- No autonomous discounts, binding quotes outside approved pricing/rules, contracts, refunds, payment instructions, or commitments.
- No deletion/export of customer data or changes to account/security/payment settings without authorized control.

Escalate to a human for negotiation outside approved rules, custom proposals, high-value opportunities, sensitive information, complaints, threats/legal matters, uncertain intent and any request to change commercial terms. Make the handoff visible in the inbox.

## NUDGE modules and data model

Add these capabilities to the existing workspace, preserving the current NUDGE UI and Liquid Glass design:
- Prospecting: searches, source records, evidence snapshots, lead score and qualification.
- PAXORA playbook: services, approved pricing, case studies, brand voice, pitch patterns, qualification questions and escalation rules.
- Outreach eligibility: consent ledger, channel permissions, approved templates, suppression list and send-policy evaluator.
- Campaign queue: per-prospect drafts, channel choice, schedule, eligibility status and idempotent delivery state.
- Unified inbox: inbound/outbound messages, channel identity, delivery/read/error events, human handoff.
- CRM pipeline: new, researched, qualified, eligible, contacted, replied, interested, meeting, proposal, won, lost, suppressed.
- Audit log: actor (agent/user/system), decision, policy checks, evidence, message/template ID, timestamps and provider response.

Suggested logical entities (adapt to the existing schema after inspecting migrations):
- prospects, prospect_sources, prospect_evidence, prospect_scores
- workspace_playbooks, workspace_services, workspace_pricing
- channel_accounts, channel_templates, channel_consents, contact_suppressions
- outreach_campaigns, outreach_jobs, outbound_messages, delivery_events
- conversation_handoffs, sales_opportunities, agent_audit_events

All records must be workspace-scoped. Enforce tenant authorization server-side; never trust workspace IDs or permissions supplied by the browser. Keep provider tokens and webhook secrets server-side. Verify webhook signatures, deduplicate events, use idempotency keys, enforce rate limits, and retain a minimal auditable consent record. Do not run migrations against production until reviewed and tested on a non-production database branch.

## Delivery sequence

1. Product/UI: add a PAXORA Sales workspace section and prospect pipeline using existing design tokens/components.
2. Data: design and test tenant-scoped prospect, consent, campaign, message and audit schema on non-production Neon.
3. Prospect research: implement source adapters, evidence capture, scoring and deduplication.
4. AI: implement server-side prospect analysis and pitch generation using workspace-approved knowledge.
5. WhatsApp: connect Meta Cloud API, onboarding, webhook verification, templates, opt-in ledger and policy gate.
6. Inbox: unify WhatsApp events with existing conversations and human handoff.
7. Autopilot: enable only eligible sends and approved routine replies, with global pause, per-workspace limits, kill switch and full audit trail.
8. QA: test opt-out, missing consent, expired 24-hour window, unapproved template, duplicate webhook, tenant isolation, prompt injection in prospect websites, rate limits, failed delivery and human escalation.
9. Release: keep outbound automation disabled until Meta account connection, credentials, policy checks, security review and end-to-end tests pass.

## Current constraints

NUDGE is still a prototype and its README records that external messaging is not connected. The feature is a product/architecture addition, not a claim that WhatsApp is connected or messages can already be sent. Current NUDGE production stack in README is Neon Postgres, Vercel, Better Auth and Resend. Preserve that approved stack and current UI. Do not substitute Supabase or change the existing architecture as part of this feature.
