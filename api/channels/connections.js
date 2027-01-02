import { pool } from "../../lib/auth.js";
import { requireVerifiedUser, requireWorkspaceRole, validWorkspaceId } from "../../lib/workspace-access.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  try {
    const user = await requireVerifiedUser(req, res);
    if (!user) return;
    const workspaceId = typeof req.query?.workspaceId === "string" ? req.query.workspaceId : "";
    if (!validWorkspaceId(workspaceId)) return res.status(400).json({ error: "invalid_workspace_id" });
    const membership = await requireWorkspaceRole(user.id, workspaceId);
    if (!membership) return res.status(404).json({ error: "workspace_not_found" });
    const result = await pool.query(
      `SELECT id, provider, provider_account_id, display_name, status,
              granted_scopes, access_token_expires_at, last_health_check_at,
              disconnected_at, created_at, updated_at
         FROM public.channel_connections
        WHERE workspace_id = $1
          AND EXISTS (
            SELECT 1 FROM public.workspace_memberships m
            JOIN public.workspaces w ON w.id = m.workspace_id
            WHERE m.workspace_id = $1 AND m.user_id = $2
              AND m.status = 'active' AND w.status = 'active'
          )
        ORDER BY created_at DESC`,
      [workspaceId, user.id],
    );
    return res.status(200).json({ connections: result.rows });
  } catch {
    return res.status(500).json({ error: "channel_connections_unavailable" });
  }
}
