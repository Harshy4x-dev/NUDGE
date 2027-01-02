import { auth } from "./auth.js";
import { pool } from "./auth.js";

export async function requireVerifiedUser(req, res) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers || {})) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  const session = await auth.api.getSession({ headers });
  const user = session?.user;
  if (!user?.id) {
    res.status(401).json({ error: "authentication_required" });
    return null;
  }
  if (user.emailVerified !== true || user.twoFactorEnabled !== true) {
    res.status(403).json({ error: "verified_two_factor_account_required" });
    return null;
  }
  return user;
}

export function validWorkspaceId(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function requireWorkspaceRole(userId, workspaceId, allowedRoles = ["owner", "admin", "member", "read_only"]) {
  if (!validWorkspaceId(workspaceId)) return null;
  const result = await pool.query(
    `SELECT m.workspace_id, m.role
       FROM public.workspace_memberships m
       JOIN public.workspaces w ON w.id = m.workspace_id
      WHERE m.user_id = $1 AND m.workspace_id = $2
        AND m.status = 'active' AND w.status = 'active'
      LIMIT 1`,
    [userId, workspaceId],
  );
  const membership = result.rows[0];
  return membership && allowedRoles.includes(membership.role) ? membership : null;
}

export function jsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

export function requireSameOrigin(req) {
  const origin = req.headers?.origin;
  if (typeof origin !== "string" || !process.env.BETTER_AUTH_URL) return false;
  try {
    return new URL(origin).origin === new URL(process.env.BETTER_AUTH_URL).origin;
  } catch {
    return false;
  }
}
