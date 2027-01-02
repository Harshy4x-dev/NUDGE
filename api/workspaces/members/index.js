import { pool } from "../../../lib/auth.js";
import { jsonBody, requireSameOrigin, requireVerifiedUser, requireWorkspaceRole, validWorkspaceId } from "../../../lib/workspace-access.js";

const reply = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (!["GET", "PATCH", "DELETE"].includes(req.method)) {
    res.setHeader("Allow", "GET, PATCH, DELETE");
    return reply(res, 405, { error: "method_not_allowed" });
  }
  try {
    if (req.method !== "GET" && !requireSameOrigin(req)) return reply(res, 403, { error: "same_origin_required" });
    const actor = await requireVerifiedUser(req, res);
    if (!actor) return;
    const body = req.method === "GET" ? null : jsonBody(req);
    const workspaceId = req.method === "GET"
      ? (typeof req.query?.workspaceId === "string" ? req.query.workspaceId : "")
      : (typeof body?.workspaceId === "string" ? body.workspaceId : "");
    if (!validWorkspaceId(workspaceId)) return reply(res, 400, { error: "invalid_workspace_id" });
    const membership = await requireWorkspaceRole(actor.id, workspaceId, ["owner", "admin", "member", "read_only"]);
    if (!membership) return reply(res, 404, { error: "workspace_not_found" });

    if (req.method === "GET") {
      const result = await pool.query(
        `SELECT m.user_id, m.role, m.status, m.created_at, m.updated_at, u.name, u.email
           FROM public.workspace_memberships m
           JOIN nudge_auth."user" u ON u.id = m.user_id
          WHERE m.workspace_id = $1 AND m.status = 'active'
            AND EXISTS (
              SELECT 1 FROM public.workspace_memberships actor_membership
              JOIN public.workspaces w ON w.id = actor_membership.workspace_id
              WHERE actor_membership.workspace_id = $1 AND actor_membership.user_id = $2
                AND actor_membership.status = 'active' AND w.status = 'active'
            )
          ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'member' THEN 2 ELSE 3 END,
                   m.created_at ASC`,
        [workspaceId, actor.id],
      );
      return reply(res, 200, { members: result.rows });
    }

    const memberUserId = typeof body?.userId === "string" ? body.userId : "";
    if (!memberUserId || memberUserId.length > 128) return reply(res, 400, { error: "invalid_member_id" });
    if (memberUserId === actor.id) return reply(res, 400, { error: "cannot_change_own_membership" });

    if (req.method === "PATCH") {
      if (membership.role !== "owner") return reply(res, 403, { error: "owner_role_required" });
      const role = body?.role;
      if (!["admin", "member", "read_only"].includes(role)) return reply(res, 400, { error: "invalid_role" });
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const actorAccess = await client.query(
          `SELECT m.role FROM public.workspace_memberships m
             JOIN public.workspaces w ON w.id = m.workspace_id
            WHERE m.workspace_id = $1 AND m.user_id = $2
              AND m.status = 'active' AND w.status = 'active'
            FOR UPDATE OF m`,
          [workspaceId, actor.id],
        );
        if (!actorAccess.rowCount || actorAccess.rows[0].role !== "owner") {
          await client.query("ROLLBACK");
          return reply(res, 403, { error: "owner_role_required" });
        }
        const changed = await client.query(
          `UPDATE public.workspace_memberships
              SET role = $3, updated_at = now()
            WHERE workspace_id = $1 AND user_id = $2 AND status = 'active' AND role <> 'owner'
            RETURNING user_id, role, status`,
          [workspaceId, memberUserId, role],
        );
        if (!changed.rowCount) { await client.query("ROLLBACK"); return reply(res, 404, { error: "member_not_found" }); }
        await client.query(
          `INSERT INTO public.workspace_audit_events
            (workspace_id, actor_user_id, action, resource_type, resource_id, metadata)
           VALUES ($1, $2, 'workspace.member.role_changed', 'member', $3, $4::jsonb)`,
          [workspaceId, actor.id, memberUserId, JSON.stringify({ role })],
        );
        await client.query("COMMIT");
        return reply(res, 200, { member: changed.rows[0] });
      } catch (error) { await client.query("ROLLBACK"); throw error; }
      finally { client.release(); }
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const actorAccess = await client.query(
        `SELECT m.role FROM public.workspace_memberships m
           JOIN public.workspaces w ON w.id = m.workspace_id
          WHERE m.workspace_id = $1 AND m.user_id = $2
            AND m.status = 'active' AND w.status = 'active'
          FOR UPDATE OF m`,
        [workspaceId, actor.id],
      );
      if (!actorAccess.rowCount || !["owner", "admin"].includes(actorAccess.rows[0].role)) {
        await client.query("ROLLBACK");
        return reply(res, 403, { error: "administrator_role_required" });
      }
      const actorRole = actorAccess.rows[0].role;
      const target = await client.query(
        `SELECT role FROM public.workspace_memberships
          WHERE workspace_id = $1 AND user_id = $2 AND status = 'active'
          FOR UPDATE`,
        [workspaceId, memberUserId],
      );
      if (!target.rowCount || target.rows[0].role === "owner") {
        await client.query("ROLLBACK");
        return reply(res, 404, { error: "member_not_found" });
      }
      if (actorRole === "admin" && target.rows[0].role === "admin") {
        await client.query("ROLLBACK");
        return reply(res, 403, { error: "owner_required_to_remove_admin" });
      }
      await client.query(
        `UPDATE public.workspace_memberships
            SET status = 'removed', updated_at = now()
          WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, memberUserId],
      );
      await client.query(
        `INSERT INTO public.workspace_audit_events
          (workspace_id, actor_user_id, action, resource_type, resource_id, metadata)
         VALUES ($1, $2, 'workspace.member.removed', 'member', $3, '{}'::jsonb)`,
        [workspaceId, actor.id, memberUserId],
      );
      await client.query("COMMIT");
      return reply(res, 200, { removed: true });
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
  } catch {
    return reply(res, 500, { error: "workspace_members_request_failed" });
  }
}
