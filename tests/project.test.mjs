import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
test("main workspace keeps its existing stylesheet and application script", async () => {
  const html = await read("index.html");
  assert.match(html, /href="style 2\\.css"/);
  assert.match(html, /type="module" src="\\.\\/app 2\\.js"/);
});
test("authentication page loads the bundled client without changing its stylesheet", async () => {
  const html = await read("auth.html");
  assert.match(html, /href="style 2\\.css"/);
  assert.match(html, /type="module" src="\\/src\\/auth-entry\\.js"/);
});
test("prototype messaging remains clearly labelled as demo-only", async () => {
  const html = await read("index.html"); const app = await read("app 2.js");
  assert.match(html, /Demo · nothing is sent/); assert.match(app, /Send \\(demo\\)/);
});
test("approved authentication server enforces a fresh email OTP on credential sign-in", async () => {
  const auth = await read("lib/auth.js"); const client = await read("src/auth-entry.js");
  assert.match(auth, /twoFactor\\(/); assert.match(auth, /twoFactorEnabled: true/);
  assert.match(auth, /storeOTP: "hashed"/); assert.match(auth, /sendOTP: sendLoginOtp/);
  assert.match(client, /client\\.twoFactor\\.sendOtp\\(/); assert.match(client, /client\\.twoFactor\\.verifyOtp\\(/);
  assert.doesNotMatch(client, /localStorage/); assert.doesNotMatch(auth, /emailOTP|magicLink|socialProviders|passkey/);
});
test("server authentication requires server-only credentials and isolates its schema", async () => {
  const auth = await read("lib/auth.js");
  for (const key of ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "RESEND_API_KEY", "RESEND_FROM_EMAIL"]) assert.match(auth, new RegExp(key));
  assert.match(auth, /schemaName: "nudge_auth"/); assert.match(auth, /useSecureCookies/);
});
test("Vercel auth API delegates requests to Better Auth Node handler", async () => {
  const route = await read("api/auth/[...all].js"); assert.match(route, /toNodeHandler\\(auth\\)/);
});
test("Neon business data model preserves tenant and ledger safety boundaries", async () => {
  const model = await read("docs/NEON_DATA_MODEL.md");
  assert.match(model, /business data model/); assert.match(model, /workspace_id/); assert.match(model, /composite foreign keys/);
  assert.match(model, /two concurrent reservations cannot overspend/i); assert.match(model, /ledger rows as immutable/i);
  assert.match(model, /production Neon branch/); assert.match(model, /Manual messages remain available when the AI credit balance is zero/);
});
test("workspace authorization contract requires server-side tenant isolation", async () => {
  const contract = await read("docs/SESSION_AUTHORIZATION_CONTRACT.md");
  assert.match(contract, /A valid Better Auth session proves identity only/); assert.match(contract, /workspace-scoped database predicates/);
  assert.match(contract, /forged workspace_id, user_id, role, owner_id or created_by/i);
  assert.match(contract, /removed member's existing session immediately loses access/); assert.match(contract, /background job fails closed/);
  assert.match(contract, /No production launch is permitted based solely on this document/);
});
