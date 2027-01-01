/**
 * NUDGE channel directory.
 *
 * This is a capability/connection catalogue, not proof that a provider is live.
 * A provider may only move to "connected" after a server-verified authorization
 * callback and account selection. Never store provider credentials in this file.
 */
export const CHANNELS = Object.freeze([
  { id: "instagram", name: "Instagram", group: "Social", auth: "Meta OAuth", account: "Eligible professional account", inbound: "Permission and app-review dependent", outbound: "Messaging API eligibility and policy dependent", priority: "P1", status: "planned", notes: "Not personal-account password login. Meta permissions, account type and messaging window apply." },
  { id: "messenger", name: "Facebook Messenger", group: "Social", auth: "Meta OAuth", account: "Facebook Page", inbound: "Page messaging permissions", outbound: "Recipient interaction and messaging policy dependent", priority: "P1", status: "planned", notes: "Page authorization, Meta app review and messaging rules apply." },
  { id: "tiktok", name: "TikTok", group: "Social", auth: "TikTok Login Kit / approved API", account: "Eligible TikTok account", inbound: "Restricted / approval dependent", outbound: "Not generally available for arbitrary DMs", priority: "P3", status: "research", notes: "Do not promise general DM inbox access. Verify current product access before enabling." },
  { id: "linkedin", name: "LinkedIn", group: "Social", auth: "LinkedIn OAuth", account: "Eligible member or organization", inbound: "Restricted product access", outbound: "Restricted product access", priority: "P3", status: "research", notes: "Messaging APIs are not generally available to every third-party app." },
  { id: "x", name: "X", group: "Social", auth: "X OAuth 2.0", account: "Authorized X account", inbound: "API tier and scopes dependent", outbound: "API tier and policy dependent", priority: "P3", status: "research", notes: "Access, quotas and pricing depend on current X developer products." },
  { id: "whatsapp", name: "WhatsApp Business", group: "Messaging", auth: "Meta Embedded Signup / authorized BSP", account: "WhatsApp Business account and number", inbound: "Cloud API webhooks", outbound: "Opt-in, templates and service-window rules", priority: "P1", status: "planned", notes: "No WhatsApp Web session automation, QR scraping or personal-account password collection." },
  { id: "telegram", name: "Telegram", group: "Messaging", auth: "Bot authorization", account: "Bot owned/authorized by workspace", inbound: "Bot updates/webhook", outbound: "Bot API; recipient must first authorize interaction", priority: "P1", status: "planned", notes: "A bot cannot initiate arbitrary private chats with users who have not started it." },
  { id: "line", name: "LINE", group: "Messaging", auth: "LINE Login / Messaging API", account: "LINE Official Account", inbound: "Webhook", outbound: "Official Account messaging rules", priority: "P3", status: "research", notes: "Business account and regional availability requirements apply." },
  { id: "viber", name: "Viber", group: "Messaging", auth: "Viber Bot / business provider", account: "Authorized bot or business account", inbound: "Bot callback", outbound: "Provider eligibility and recipient rules", priority: "P3", status: "research", notes: "Use authorized business messaging access only." },
  { id: "wechat", name: "WeChat", group: "Messaging", auth: "WeChat Open Platform / Official Account", account: "Eligible Official Account", inbound: "Account/API approval dependent", outbound: "Official Account rules", priority: "P3", status: "research", notes: "Regional, account-verification and API restrictions apply." },
  { id: "discord", name: "Discord", group: "Community", auth: "Discord OAuth2 / bot installation", account: "Authorized server and bot", inbound: "Granted guild/channel scopes", outbound: "Bot permissions and server rules", priority: "P2", status: "planned", notes: "No unsolicited user DMs; respect server membership, bot permissions and rate limits." },
  { id: "slack", name: "Slack", group: "Community", auth: "Slack OAuth / app installation", account: "Authorized workspace", inbound: "Granted event and conversation scopes", outbound: "Granted chat scopes", priority: "P2", status: "planned", notes: "Workspace admin approval and scopes may be required." },
  { id: "sms", name: "SMS / MMS", group: "Texting", auth: "Authorized messaging provider", account: "Provider account and registered sender", inbound: "Provider webhook", outbound: "Country, sender registration and consent dependent", priority: "P1", status: "planned", notes: "Use an approved provider; support STOP/opt-out suppression and country-specific rules." },
  { id: "rcs", name: "RCS Business Messaging", group: "Texting", auth: "Approved RCS provider / agent onboarding", account: "Verified business agent", inbound: "Provider webhook", outbound: "Carrier and agent approval dependent", priority: "P3", status: "research", notes: "Availability varies by country, carrier and provider." },
  { id: "gmail", name: "Gmail / Google Workspace", group: "Email", auth: "Google OAuth", account: "Authorized mailbox", inbound: "Granted Gmail scopes / push notifications", outbound: "Granted send scope and Google policy", priority: "P2", status: "planned", notes: "Request least-privilege scopes and complete any required verification." },
  { id: "outlook", name: "Outlook / Microsoft 365", group: "Email", auth: "Microsoft identity OAuth", account: "Authorized mailbox", inbound: "Microsoft Graph permissions", outbound: "Microsoft Graph send permission", priority: "P2", status: "planned", notes: "Tenant consent and publisher verification may be required." },
  { id: "imap-smtp", name: "Other email providers", group: "Email", auth: "Secure IMAP/SMTP setup where supported", account: "Mailbox controlled by workspace", inbound: "Provider-specific", outbound: "Provider-specific", priority: "P3", status: "research", notes: "Prefer OAuth. If app passwords are necessary, collect only through a secure server-side setup and never expose them to the browser." },
  { id: "imessage", name: "iMessage", group: "Texting", auth: "No general public personal-inbox OAuth/API", account: "Not generally connectable by third-party apps", inbound: "Unavailable for personal inbox automation", outbound: "Unavailable for general personal inbox automation", priority: "blocked", status: "limited", notes: "Do not promise personal iMessage inbox access. Evaluate only official Apple business messaging options where eligible." }
]);

export const CHANNEL_GROUPS = Object.freeze(["Social", "Messaging", "Community", "Texting", "Email"]);

export function getChannel(id) {
  return CHANNELS.find((channel) => channel.id === id) ?? null;
}

export function getChannelsByGroup(group) {
  return CHANNELS.filter((channel) => channel.group === group);
}

export function connectionLabel(status) {
  return ({ planned: "Not connected", research: "Access under review", limited: "Not generally available", connected: "Connected", error: "Needs attention" })[status] ?? "Unknown";
}
