import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";

const STATE_TTL_SECONDS = 10 * 60;

function requiredSecret(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new Error("OAuth state secret must contain at least 32 bytes.");
  }
  return secret;
}

function decodeEncryptionKey(value) {
  if (typeof value !== "string") throw new Error("Channel token encryption key is not configured.");
  const key = Buffer.from(value, "base64");
  if (key.length !== 32 || key.toString("base64") !== value) {
    throw new Error("Channel token encryption key must be a canonical base64-encoded 32-byte key.");
  }
  return key;
}

function signature(value, secret) {
  return createHmac("sha256", requiredSecret(secret)).update(value).digest();
}

/**
 * Create a short-lived, signed OAuth state value.
 * Call only on the server after authenticating the user and resolving workspace membership.
 */
export function createOAuthState({ userId, workspaceId, provider, nonce = randomBytes(24).toString("base64url") }, secret, now = Date.now()) {
  for (const [key, value] of Object.entries({ userId, workspaceId, provider, nonce })) {
    if (typeof value !== "string" || !value.trim()) throw new Error(`OAuth state requires ${key}.`);
  }
  const payload = Buffer.from(JSON.stringify({ userId, workspaceId, provider, nonce, iat: Math.floor(now / 1000) })).toString("base64url");
  return `${payload}.${signature(payload, secret).toString("base64url")}`;
}

/** Verify state signature, expiry and future-issued timestamps before accepting an OAuth callback. */
export function verifyOAuthState(token, secret, now = Date.now()) {
  if (typeof token !== "string" || token.length > 4096) throw new Error("Invalid OAuth state.");
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error("Invalid OAuth state.");
  const expected = signature(parts[0], secret);
  let received;
  try { received = Buffer.from(parts[1], "base64url"); } catch { throw new Error("Invalid OAuth state."); }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) throw new Error("Invalid OAuth state signature.");
  let payload;
  try { payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")); } catch { throw new Error("Invalid OAuth state payload."); }
  const nowSeconds = Math.floor(now / 1000);
  if (!Number.isInteger(payload.iat) || payload.iat > nowSeconds + 60 || nowSeconds - payload.iat > STATE_TTL_SECONDS) {
    throw new Error("OAuth state has expired or is not yet valid.");
  }
  for (const key of ["userId", "workspaceId", "provider", "nonce"]) {
    if (typeof payload[key] !== "string" || !payload[key]) throw new Error("OAuth state payload is incomplete.");
  }
  return payload;
}

/** PKCE S256 pair for authorization-code OAuth providers. Keep verifier server-side. */
export function createPkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge, method: "S256" };
}

/** Encrypt provider access/refresh tokens before writing them to persistent storage. */
export function encryptProviderToken(plaintext, keyBase64) {
  if (typeof plaintext !== "string" || !plaintext) throw new Error("Provider token must be a non-empty string.");
  const key = decodeEncryptionKey(keyBase64);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

/** Decrypt only inside trusted server code; never return decrypted tokens to the browser. */
export function decryptProviderToken(envelope, keyBase64) {
  if (typeof envelope !== "string") throw new Error("Invalid encrypted provider token.");
  const [version, ivPart, tagPart, ciphertextPart, extra] = envelope.split(".");
  if (version !== "v1" || !ivPart || !tagPart || !ciphertextPart || extra !== undefined) throw new Error("Invalid encrypted provider token.");
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  const ciphertext = Buffer.from(ciphertextPart, "base64url");
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) throw new Error("Invalid encrypted provider token.");
  const decipher = createDecipheriv("aes-256-gcm", decodeEncryptionKey(keyBase64), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
