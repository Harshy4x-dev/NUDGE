import { randomBytes, createHash } from "node:crypto";
import { Resend } from "resend";
import { pool } from "../../../lib/auth.js";
import { jsonBody, requireSameOrigin, requireVerifiedUser, requireWorkspaceRole, validWorkspaceId } from "../../../lib/workspace-access.js";

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reply = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, { error: "method_not_allowed" }); }
  try {
    if (!requireSameOrigin(req)) return reply(res, 403, { error: "same_origin_required" });
    const actor = await requireVerifiedUser(req, res);
    if (!actor) return;
    const body = jsonBody(req);
    const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = typeof body?.role === "string" ? body.role : "member";
    if (!validWorkspaceId(workspaceId)) return reply(res, 400, { error: "invalid_workspace_id" });
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 320) return reply(res, 400, { error: "invalid_email" });
    if (!["admin", "member", "read_only"].includes(role)) return reply(res, 400, { error: "invalid_role" });
    const membership = await requireWorkspaceRole(actor.id, workspaceId, ["owner", "admin"]);
    if (!membership) return reply(res, 404, { error: "workspace_not_found" });

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const client = await pool.connect();
    let invitation;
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
      const recentInvites = await client.query(
        `SELECT count(*)::int AS total
           FROM public.workspace_audit_events
          WHERE workspace_id = $1 AND actor_user_id = $2
            AND action = 'workspace.invitation.created'
            AND created_at > now() - interval '1 hour'`,
        [workspaceId, actor.id],
      );
      if (recentInvites.rows[0].total >= 20) {
        await client.query("ROLLBACK");
        return reply(res, 429, { error: "workspace_invitation_rate_limit" });
      }
      const existing = await client.query(
        `SELECT 1 FROM public.workspace_memberships m
          JOIN nudge_auth."user" u ON u.id = m.user_id
         WHERE m.workspace_id = $1 AND lower(u.email) = $2 AND m.status = 'active' LIMIT 1`,
        [workspaceId, email],
      );
      if (existing.rowCount) { await client.query("ROLLBACK"); return reply(res, 409, { error: "already_a_member" }); }
      await client.query(
        `UPDATE public.workspace_invitations
            SET revoked_at = now()
          WHERE workspace_id = $1 AND lower(email) = $2
            AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at <= now()`,
        [workspaceId, email],
      );
      const pending = await client.query(
        `SELECT id FROM public.workspace_invitations
          WHERE workspace_id = $1 AND lower(email) = $2 AND accepted_at IS NULL
            AND revoked_at IS NULL AND expires_at > now() LIMIT 1`,
        [workspaceId, email],
      );
      if (pending.rowCount) { await client.query("ROLLBACK"); return reply(res, 409, { error: "invitation_already_pending" }); }
      const created = await client.query(
        `INSERT INTO public.workspace_invitations (workspace_id, email, role, token_hash, invited_by, expires_at)
         VALUES ($1, $2, $3, $4, $5, now() + interval '7 days')
         RETURNING id, expires_at`,
        [workspaceId, email, role, tokenHash, actor.id],
      );
      invitation = created.rows[0];
      await client.query(
        `INSERT INTO public.workspace_audit_events
          (workspace_id, actor_user_id, action, resource_type, resource_id, metadata)
         VALUES ($1, $2, 'workspace.invitation.created', 'invitation', $3, $4::jsonb)`,
        [workspaceId, actor.id, invitation.id, JSON.stringify({ email, role })],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }

    const link = new URL("/invite.html", process.env.BETTER_AUTH_URL);
    link.searchParams.set("token", token);
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: "You’ve been invited to a NUDGE workspace",
      html: `<!doctype html><html><body style="margin:0;background:#090909;color:#f5f5f5;font-family:Arial,sans-serif;padding:32px"><main style="max-width:480px;margin:auto;background:#171717;border:1px solid #303030;border-radius:20px;padding:32px"><p style="color:#ff5e52;font-weight:800;letter-spacing:3px">NUDGE</p><h1 style="font-size:24px">Workspace invitation</h1><p>You’ve been invited to join a NUDGE workspace as ${escapeHtml(role)}.</p><p><a href="${escapeHtml(link.toString())}" style="display:inline-block;background:#ff5e52;color:#090909;padding:14px 20px;border-radius:10px;text-decoration:none;font-weight:700">Review invitation</a></p><p style="color:#aaa">This invitation expires in seven days. Sign in with the invited email address to accept it.</p></main></body></html>`,
    });
    if (error) {
      await pool.query("UPDATE public.workspace_invitations SET revoked_at = now() WHERE id = $1 AND accepted_at IS NULL", [invitation.id]);
      return reply(res, 502, { error: "invitation_email_failed" });
    }
    return reply(res, 201, { invitation: { id: invitation.id, expiresAt: invitation.expires_at, email, role } });
  } catch {
    return reply(res, 500, { error: "invitation_request_failed" });
  }
}
