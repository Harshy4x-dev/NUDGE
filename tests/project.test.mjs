import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("main workspace loads the existing stylesheet and application script", async () => {
  const html = await read("index.html");
  assert.match(html, /href="style 2\.css"/);
  assert.match(html, /src="app 2\.js"/);
});

test("authentication page loads the existing stylesheet and auth script", async () => {
  const html = await read("auth.html");
  assert.match(html, /href="style 2\.css"/);
  assert.match(html, /src="auth\.js"/);
});

test("prototype clearly labels local demo messaging", async () => {
  const html = await read("index.html");
  const app = await read("app 2.js");
  assert.match(html, /Demo · nothing is sent/);
  assert.match(app, /Send \(demo\)/);
});

test("no Supabase public browser credentials are required by the Neon app configuration", async () => {
  const env = await read(".env.example");
  assert.doesNotMatch(env, /^SUPABASE_(URL|PUBLISHABLE_KEY)=/m);
});


test("project documentation agrees on the approved password plus fresh OTP policy", async () => {
  const readme = await read("README.md");
  const authPlan = await read("docs/NEON_AUTH_IMPLEMENTATION.md");
  const security = await read("SECURITY.md");
  assert.match(readme, /Password \+ a fresh email OTP at every sign-in/);
  assert.match(authPlan, /passwordless sign-in endpoint/i);
  assert.match(authPlan, /direct API calls cannot create a session/i);
  assert.match(security, /fresh email OTP at every sign-in/);
});

test("production documentation keeps the browser-only authentication clearly marked as unsafe", async () => {
  const authPlan = await read("docs/NEON_AUTH_IMPLEMENTATION.md");
  const readiness = await read("docs/PRODUCTION_READINESS.md");
  assert.match(authPlan, /browser-only demo/i);
  assert.match(readiness, /Remove demo code display and localStorage authentication gate/);
  assert.match(readiness, /passwordless Email OTP sign-in cannot create a session/i);
});

test("authentication security matrix requires direct endpoint and session-state coverage", async () => {
  const matrix = await read("docs/AUTH_SECURITY_TEST_MATRIX.md");
  assert.match(matrix, /Correct password, before OTP/);
  assert.match(matrix, /Passwordless email-OTP sign-in endpoint cannot create a session/);
  assert.match(matrix, /Verification does not sign the user in/);
  assert.match(matrix, /Reset does not create a session/);
  assert.match(matrix, /Call endpoints directly without using the browser client/);
  assert.match(matrix, /Production launch remains blocked/);
});

test("Neon business data model preserves tenant and ledger safety boundaries", async () => {
  const model = await read("docs/NEON_DATA_MODEL.md");
  assert.match(model, /business data model/);
  assert.match(model, /workspace_id/);
  assert.match(model, /composite foreign keys/);
  assert.match(model, /two concurrent reservations cannot overspend/i);
  assert.match(model, /ledger rows as immutable/i);
  assert.match(model, /production Neon branch/);
  assert.match(model, /Manual messages remain available when the AI credit balance is zero/);
});

test("workspace authorization contract requires server-side tenant isolation", async () => {
  const contract = await read("docs/SESSION_AUTHORIZATION_CONTRACT.md");
  assert.match(contract, /A valid Better Auth session proves identity only/);
  assert.match(contract, /workspace-scoped database predicates/);
  assert.match(contract, /forged workspace_id, user_id, role, owner_id or created_by/i);
  assert.match(contract, /removed member's existing session immediately loses access/);
  assert.match(contract, /background job fails closed/);
  assert.match(contract, /No production launch is permitted based solely on this document/);
});
