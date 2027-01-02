import { createHash } from "node:crypto";
import { pool } from "../../lib/auth.js";
import { jsonBody, requireSameOrigin, requireVerifiedUser } from "../../lib/workspace-access.js";

const reply = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, { error: "method_not_allowed" }); }
  try {
    if (!requireSameOrigin(req)) return reply(res, 403, { error: "same_origin_required" });
    const user = await requireVerifiedUser(req, res);
    if (!user) return;
    const token = jsonBody(req)?.token;
    if (typeof token !== "string" || token.length < 32 || token.length > 128) {
      return reply(res, 400, { error: "invalid_invitation_token" });
    }
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const found = await client.query(
        `SELECT i.id, i.workspace_id, i.email, i.role, i.expires_at, w.name, w.slug
           FROM public.workspace_invitations i
           JOIN public.workspaces w ON w.id = i.workspace_id
          WHERE i.token_hash = $1 AND i.accepted_at IS NULL
            AND i.revoked_at IS NULL AND i.expires_at > now()
            AND w.status = 'active'
          FOR UPDATE OF i`,
        [tokenHash],
      );
      const invitation = found.rows[0];
      if (!invitation) { await client.query("ROLLBACK"); return reply(res, 404, { error: "invitation_invalid_or_expired" }); }
      if (String(user.email || "").toLowerCase() !== String(invitation.email).toLowerCase()) {
        await client.query("ROLLBACK");
        return reply(res, 403, { error: "invited_email_must_match_signed_in_account" });
      }
      await client.query(
        `INSERT INTO public.workspace_memberships (workspace_id, user_id, role, status)
         VALUES ($1, $2, $3, 'active')
         ON CONFLICT (workspace_id, user_id)
         DO UPDATE SET role = EXCLUDED.role, status = 'active', updated_at = now()`,
        [invitation.workspace_id, user.id, invitation.role],
      );
      await client.query(
        "UPDATE public.workspace_invitations SET accepted_at = now() WHERE id = $1",
        [invitation.id],
      );
      await client.query(
        `INSERT INTO public.workspace_audit_events
          (workspace_id, actor_user_id, action, resource_type, resource_id, metadata)
         VALUES ($1, $2, 'workspace.invitation.accepted', 'invitation', $3, '{}'::jsonb)`,
        [invitation.workspace_id, user.id, invitation.id],
      );
      await client.query("COMMIT");
      return reply(res, 200, {
        workspace: { id: invitation.workspace_id, name: invitation.name, slug: invitation.slug, role: invitation.role },
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  } catch {
    return reply(res, 500, { error: "invitation_acceptance_failed" });
  }
}
