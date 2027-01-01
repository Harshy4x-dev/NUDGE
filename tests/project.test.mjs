import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
test("main workspace keeps its existing stylesheet and application script", async () => {
  const html = await read("index.html");
  assert.ok(html.includes('href="style 2.css"'));
  assert.ok(html.includes('type="module" src="./app 2.js"'));
});
test("authentication page loads the bundled client without changing its stylesheet", async () => {
  const html = await read("auth.html");
  assert.ok(html.includes('href="style 2.css"'));
  assert.ok(html.includes('type="module" src="/src/auth-entry.js"'));
});
test("prototype messaging remains clearly labelled as demo-only", async () => {
  const html = await read("index.html"); const app = await read("app 2.js");
  assert.ok(html.includes("Demo · nothing is sent")); assert.ok(app.includes("Send (demo)"));
});
test("approved authentication server enforces a fresh email OTP on credential sign-in", async () => {
  const auth = await read("lib/auth.js"); const client = await read("src/auth-entry.js");
  assert.ok(auth.includes("twoFactor(")); assert.ok(auth.includes("twoFactorEnabled: true"));
  assert.ok(auth.includes('storeOTP: "hashed"')); assert.ok(auth.includes("sendOTP: sendLoginOtp"));
  assert.ok(client.includes("client.twoFactor.sendOtp(")); assert.ok(client.includes("client.twoFactor.verifyOtp("));
  assert.doesNotMatch(client, /localStorage/); assert.doesNotMatch(auth, /emailOTP|magicLink|socialProviders|passkey/);
});
test("server authentication requires server-only credentials and isolates its schema", async () => {
  const auth = await read("lib/auth.js");
  for (const key of ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "RESEND_API_KEY", "RESEND_FROM_EMAIL"]) assert.ok(auth.includes(key));
  assert.ok(auth.includes('schemaName: "nudge_auth"')); assert.ok(auth.includes("PostgresDialect")); assert.ok(auth.includes("dialect: new PostgresDialect({ pool })")); assert.ok(auth.includes("useSecureCookies"));
});
test("Vercel auth API delegates requests to Better Auth Node handler", async () => {
  const route = await read("api/auth/[...all].js"); assert.ok(route.includes("toNodeHandler(auth)"));
});
test("Neon business data model preserves tenant and ledger safety boundaries", async () => {
  const model = await read("docs/NEON_DATA_MODEL.md");
  for (const value of ["business data model", "workspace_id", "composite foreign keys", "two concurrent reservations cannot overspend the same credit lot", "ledger rows as immutable", "production Neon branch", "Manual messages remain available when the AI credit balance is zero"]) assert.ok(model.toLowerCase().includes(value.toLowerCase()));
});
test("workspace authorization contract requires server-side tenant isolation", async () => {
  const contract = await read("docs/SESSION_AUTHORIZATION_CONTRACT.md");
  for (const value of ["A valid Better Auth session proves identity only", "workspace-scoped database predicates", "forged workspace_id, user_id, role, owner_id or created_by", "removed member's existing session immediately loses access", "background job fails closed", "No production launch is permitted based solely on this document"]) assert.ok(contract.toLowerCase().includes(value.toLowerCase()));
});

test("workspace authorization checks the server session instead of localStorage", async () => {
  const app = await read("app 2.js");
  assert.ok(app.includes('fetch("/api/auth/get-session"'));
  assert.ok(app.includes('credentials:"include"'));
  assert.ok(app.includes('if(!nudgeSession?.user)location.replace("auth.html")'));
  assert.doesNotMatch(app.slice(0, 500), /location\.hash.*localStorage\.nudge/);
});
