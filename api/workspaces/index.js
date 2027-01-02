import { pool } from "../../lib/auth.js";
import { jsonBody, requireSameOrigin, requireVerifiedUser } from "../../lib/workspace-access.js";
import { randomBytes } from "node:crypto";

function reply(res, status, payload) { return res.status(status).json(payload); }

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return reply(res, 405, { error: "method_not_allowed" });
  }
  try {
    if (req.method === "POST" && !requireSameOrigin(req)) return reply(res, 403, { error: "same_origin_required" });
    const user = await requireVerifiedUser(req, res);
    if (!user) return;
    if (req.method === "GET") {
      const result = await pool.query(
        `SELECT w.id, w.name, w.slug, w.status, w.created_at, m.role
           FROM public.workspace_memberships m
           JOIN public.workspaces w ON w.id = m.workspace_id
          WHERE m.user_id = $1 AND m.status = 'active' AND w.status = 'active'
          ORDER BY w.created_at ASC`,
        [user.id],
      );
      return reply(res, 200, { workspaces: result.rows });
    }

    const body = jsonBody(req);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 120) return reply(res, 400, { error: "invalid_workspace_name" });
    const base = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "workspace";
    const slug = `${base}-${randomBytes(4).toString("hex")}`;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const created = await client.query(
        `INSERT INTO public.workspaces (name, slug, owner_user_id)
         VALUES ($1, $2, $3)
         RETURNING id, name, slug, status, created_at`,
        [name, slug, user.id],
      );
      const workspace = created.rows[0];
      await client.query(
        `INSERT INTO public.workspace_memberships (workspace_id, user_id, role, status)
         VALUES ($1, $2, 'owner', 'active')`,
        [workspace.id, user.id],
      );
      await client.query(
        `INSERT INTO public.workspace_audit_events
          (workspace_id, actor_user_id, action, resource_type, resource_id, metadata)
         VALUES ($1, $2, 'workspace.created', 'workspace', $3, $4::jsonb)`,
        [workspace.id, user.id, workspace.id, JSON.stringify({ source: "workspace_api" })],
      );
      await client.query("COMMIT");
      return reply(res, 201, { workspace: { ...workspace, role: "owner" } });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch {
    return reply(res, 500, { error: "workspace_request_failed" });
  }
}
