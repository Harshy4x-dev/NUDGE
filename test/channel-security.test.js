import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createOAuthState, verifyOAuthState, createPkcePair, encryptProviderToken, decryptProviderToken } from "../lib/channel-security.js";

const secret = "test-only-oauth-state-secret-with-more-than-32-bytes";
const key = randomBytes(32).toString("base64");

test("OAuth state is signed, scoped to a workspace and time-limited", () => {
  const now = 1_800_000_000_000;
  const state = createOAuthState({ userId: "user-1", workspaceId: "workspace-1", provider: "instagram", nonce: "one-time-nonce" }, secret, now);
  const decoded = verifyOAuthState(state, secret, now + 5_000);
  assert.equal(decoded.userId, "user-1");
  assert.equal(decoded.workspaceId, "workspace-1");
  assert.equal(decoded.provider, "instagram");
  assert.equal(decoded.nonce, "one-time-nonce");
  assert.throws(() => verifyOAuthState(state, "a-different-secret-with-at-least-32-bytes", now), /signature/);
  assert.throws(() => verifyOAuthState(state, secret, now + 11 * 60_000), /expired/);
  assert.throws(() => verifyOAuthState(state + "x", secret, now), /signature/);
});

test("OAuth state rejects incomplete payloads and weak secrets", () => {
  assert.throws(() => createOAuthState({ userId: "u", provider: "x", workspaceId: "w" }, secret), /nonce/);
  assert.throws(() => createOAuthState({ userId: "u", workspaceId: "w", provider: "x" }, "short"), /32 bytes/);
  assert.throws(() => verifyOAuthState("bad", secret), /Invalid OAuth state/);
});

test("PKCE uses S256 and returns a verifier and challenge", () => {
  const pair = createPkcePair();
  assert.equal(pair.method, "S256");
  assert.ok(pair.verifier.length >= 43);
  assert.ok(pair.challenge.length >= 43);
  assert.notEqual(pair.verifier, pair.challenge);
});

test("provider tokens are encrypted with authenticated AES-256-GCM", () => {
  const token = "provider-access-token-do-not-log";
  const encrypted = encryptProviderToken(token, key);
  assert.notEqual(encrypted, token);
  assert.equal(decryptProviderToken(encrypted, key), token);
  assert.throws(() => decryptProviderToken(encrypted, randomBytes(32).toString("base64")));
  assert.throws(() => encryptProviderToken(token, "not-a-key"), /32-byte key/);
  assert.throws(() => decryptProviderToken("bad", key), /Invalid encrypted/);
});
