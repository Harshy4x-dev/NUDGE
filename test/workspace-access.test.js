import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("workspace migration creates tenant, membership and security records without modifying auth schemas", async () => {
  const sql = await read("db/migrations/001_workspace_channels.sql");
  for (const value of [
    'CREATE TABLE IF NOT EXISTS public.workspaces',
    'CREATE TABLE IF NOT EXISTS public.workspace_memberships',
    'CREATE TABLE IF NOT EXISTS public.workspace_invitations',
    'CREATE TABLE IF NOT EXISTS public.workspace_audit_events',
    'CREATE TABLE IF NOT EXISTS public.channel_connections',
    'CREATE TABLE IF NOT EXISTS public.channel_oauth_attempts',
    'CREATE TABLE IF NOT EXISTS public.channel_webhook_events',
    'CREATE TABLE IF NOT EXISTS public.contacts',
    'CREATE TABLE IF NOT EXISTS public.conversations',
    'CREATE TABLE IF NOT EXISTS public.messages',
    'CREATE TABLE IF NOT EXISTS public.message_delivery_attempts',
    'CREATE TABLE IF NOT EXISTS public.plan_catalog',
    'CREATE TABLE IF NOT EXISTS public.workspace_subscriptions',
    'CREATE TABLE IF NOT EXISTS public.credit_lots',
    'CREATE TABLE IF NOT EXISTS public.credit_ledger_entries',
    'CREATE TABLE IF NOT EXISTS public.credit_reservations',
    'CREATE TABLE IF NOT EXISTS public.credit_reservation_allocations',
    'CREATE TABLE IF NOT EXISTS public.ai_jobs',
    'CREATE TABLE IF NOT EXISTS public.ai_usage_records',
    'CREATE TABLE IF NOT EXISTS public.automation_rules',
    'CREATE TABLE IF NOT EXISTS public.automation_runs',
    'CREATE TABLE IF NOT EXISTS public.payment_events',
    'workspace_invitations_one_pending_per_email_idx',
    'workspace_audit_events_append_only',
    'credit_ledger_entries_append_only',
    'nudge_reject_immutable_row_mutation',
    'UNIQUE (workspace_id, user_id)',
    'FOREIGN KEY (workspace_id, connection_id)',
    'REFERENCES nudge_auth."user"(id)',
    'signature_verified boolean NOT NULL DEFAULT false',
    'REVIEW REQUIRED',
  ]) assert.ok(sql.includes(value), `Missing migration invariant: ${value}`);
  assert.doesNotMatch(sql, /DROP TABLE|TRUNCATE|ALTER SCHEMA|DROP SCHEMA/i);
});

test("workspace access derives identity from Better Auth and checks active membership in SQL", async () => {
  const access = await read("lib/workspace-access.js");
  assert.ok(access.includes("auth.api.getSession"));
  assert.ok(access.includes("user.emailVerified !== true"));
  assert.ok(access.includes("user.twoFactorEnabled !== true"));
  assert.ok(access.includes("m.user_id = $1 AND m.workspace_id = $2"));
  assert.ok(access.includes("m.status = 'active' AND w.status = 'active'"));
  assert.doesNotMatch(access, /localStorage|req\.body\.userId|req\.body\.role/);
});

test("workspace API lists only the session user's memberships and creates owner membership atomically", async () => {
  const route = await read("api/workspaces/index.js");
  assert.ok(route.includes("requireVerifiedUser(req, res)"));
  assert.ok(route.includes("WHERE m.user_id = $1"));
  assert.ok(route.includes("BEGIN"));
  assert.ok(route.includes("COMMIT"));
  assert.ok(route.includes("ROLLBACK"));
  assert.ok(route.includes("'owner', 'active'"));
  assert.ok(route.includes("workspace.created"));
  assert.doesNotMatch(route, /body\.userId|body\.owner_user_id|body\.role/);
});

test("connected-account listing is workspace-scoped and never selects encrypted token fields", async () => {
  const route = await read("api/channels/connections.js");
  assert.ok(route.includes("requireVerifiedUser(req, res)"));
  assert.ok(route.includes("requireWorkspaceRole(user.id, workspaceId)"));
  assert.ok(route.includes("WHERE workspace_id = $1"));
  assert.ok(route.includes("provider_account_id"));
  assert.doesNotMatch(route, /access_token_ciphertext|refresh_token_ciphertext|req\.query\.userId|req\.body\.role/);
});

test("channel capability catalogue is public metadata and never claims provider credentials", async () => {
  const route = await read("api/channels/catalog.js");
  assert.ok(route.includes("CHANNELS.map"));
  assert.ok(route.includes("CHANNEL_GROUPS"));
  assert.ok(route.includes("priority"));
  assert.doesNotMatch(route, /access_token|refresh_token|client_secret|process\.env/);
});

test("workspace invitations are role-checked, hashed, expiring and bound to the signed-in email", async () => {
  const create = await read("api/workspaces/invitations/index.js");
  const accept = await read("api/workspaces/invitations/accept.js");
  const page = await read("src/invite-entry.js");
  assert.ok(create.includes('["owner", "admin"]'));
  assert.ok(create.includes('["admin", "member", "read_only"]'));
  assert.ok(create.includes('createHash("sha256")'));
  assert.ok(create.includes("interval '7 days'"));
  assert.ok(create.includes("workspace_invitation_rate_limit"));
  assert.ok(create.includes("interval '1 hour'"));
  assert.ok(create.includes("workspace.invitation.created"));
  assert.ok(accept.includes("String(user.email || '').toLowerCase()") || accept.includes('String(user.email || "").toLowerCase()'));
  assert.ok(accept.includes("FOR UPDATE OF i"));
  assert.ok(accept.includes("workspace.invitation.accepted"));
  assert.ok(page.includes("/api/workspaces/invitations/accept"));
  assert.doesNotMatch(create + accept, /console\.(log|error).*token/);
});

test("workspace member APIs enforce owner/admin role boundaries and prevent owner removal", async () => {
  const route = await read("api/workspaces/members/index.js");
  assert.ok(route.includes('["GET", "PATCH", "DELETE"]'));
  assert.ok(route.includes('membership.role !== "owner"'));
  assert.ok(route.includes('role <> \'owner\''));
  assert.ok(route.includes('target.rows[0].role === "owner"'));
  assert.ok(route.includes("workspace.member.role_changed"));
  assert.ok(route.includes("workspace.member.removed"));
  assert.ok(route.includes("FOR UPDATE OF m"));
  assert.ok(route.includes("EXISTS ("));
  assert.doesNotMatch(route, /req\.body\.role\s*===\s*"owner"/);
});

test("workspace management UI uses authenticated server APIs rather than browser-owned membership data", async () => {
  const page = await read("workspaces.html");
  const app = await read("src/workspace-entry.js");
  assert.ok(page.includes('src="/src/workspace-entry.js"'));
  assert.ok(app.includes('request("/api/workspaces")'));
  assert.ok(app.includes('method: "POST"'));
  assert.ok(app.includes("/api/workspaces/invitations"));
  assert.ok(app.includes("/api/workspaces/members?workspaceId="));
  assert.doesNotMatch(app, /localStorage|workspaceId\s*=\s*form/);
});

test("cookie-authenticated workspace mutations require the configured same origin", async () => {
  const access = await read("lib/workspace-access.js");
  assert.ok(access.includes("export function requireSameOrigin"));
  assert.ok(access.includes("new URL(origin).origin === new URL(process.env.BETTER_AUTH_URL).origin"));
  for (const path of [
    "api/workspaces/index.js",
    "api/workspaces/invitations/index.js",
    "api/workspaces/invitations/accept.js",
    "api/workspaces/members/index.js",
  ]) {
    const route = await read(path);
    assert.ok(route.includes("requireSameOrigin(req)"), `${path} is missing same-origin enforcement`);
  }
});
