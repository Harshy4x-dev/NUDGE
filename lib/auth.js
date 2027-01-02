import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";
import { Pool } from "pg";
import { PostgresDialect } from "kysely";
import { Resend } from "resend";
const required = ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "RESEND_API_KEY", "RESEND_FROM_EMAIL"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`NUDGE auth is not configured. Missing server environment: ${missing.join(", ")}`);
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: true }, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 5000 });
const resend = new Resend(process.env.RESEND_API_KEY);
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); }
async function sendLoginOtp({ user, otp }) {
  const name = escapeHtml(user.name || "there"); const code = escapeHtml(otp);
  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL, to: user.email, subject: "Your NUDGE sign-in code",
    html: `<!doctype html><html><body style="margin:0;background:#090909;color:#f5f5f5;font-family:Arial,sans-serif;padding:32px"><main style="max-width:480px;margin:auto;background:#171717;border:1px solid #303030;border-radius:20px;padding:32px"><p style="color:#ff5e52;font-weight:800;letter-spacing:3px">NUDGE</p><h1 style="font-size:24px">Your sign-in code</h1><p>Hello ${name}, use this one-time code to finish signing in.</p><p style="font-size:32px;letter-spacing:9px;font-weight:800;color:#ff665b">${code}</p><p style="color:#aaa">The code expires in 5 minutes. If you did not try to sign in, you can ignore this email.</p></main></body></html>`,
  });
  if (error) throw new Error("Unable to deliver the sign-in code.");
}
export const auth = betterAuth({
  appName: "NUDGE", baseURL: process.env.BETTER_AUTH_URL, secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [new URL(process.env.BETTER_AUTH_URL).origin],
  database: { type: "postgres", dialect: new PostgresDialect({ pool }), schemaName: "nudge_auth" },
  emailAndPassword: { enabled: true, autoSignIn: false, requireEmailVerification: false },
  databaseHooks: { user: { create: { before: async (user) => ({ data: { ...user, twoFactorEnabled: true } }) } } },
  plugins: [twoFactor({ otpOptions: { period: 5, digits: 6, storeOTP: "hashed", sendOTP: sendLoginOtp }, twoFactorCookieMaxAge: 300, trustDeviceMaxAge: 0 })],
  advanced: { useSecureCookies: process.env.NODE_ENV === "production", cookiePrefix: "nudge" },
  rateLimit: { enabled: true, window: 60, max: 10 },
});
