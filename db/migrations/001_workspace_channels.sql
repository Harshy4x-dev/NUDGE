-- NUDGE business tenancy and channel persistence foundation.
-- REVIEW REQUIRED: apply only to an isolated non-production Neon branch first.
-- This migration intentionally does not touch nudge_auth or neon_auth.
-- Assumes Better Auth's generated identity table is nudge_auth."user" with text id.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  owner_user_id text NOT NULL REFERENCES nudge_auth."user"(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES nudge_auth."user"(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member','read_only')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','suspended','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id),
  UNIQUE (workspace_id, id)
);
CREATE INDEX IF NOT EXISTS workspace_memberships_user_status_idx
  ON public.workspace_memberships (user_id, status);

CREATE TABLE IF NOT EXISTS public.workspace_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (length(email) <= 320),
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member','read_only')),
  token_hash text NOT NULL UNIQUE,
  invited_by text NOT NULL REFERENCES nudge_auth."user"(id) ON DELETE RESTRICT,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS workspace_invitations_pending_idx
  ON public.workspace_invitations (workspace_id, expires_at)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS public.workspace_audit_events (
  id bigserial PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_user_id text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (length(action) BETWEEN 1 AND 120),
  resource_type text NOT NULL CHECK (length(resource_type) BETWEEN 1 AND 80),
  resource_id text,
  outcome text NOT NULL DEFAULT 'success' CHECK (outcome IN ('success','denied','failure')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS workspace_audit_events_recent_idx
  ON public.workspace_audit_events (workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.channel_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (length(provider) BETWEEN 2 AND 80),
  provider_account_id text NOT NULL CHECK (length(provider_account_id) BETWEEN 1 AND 512),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 200),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','connected','reauthorization_required','disconnected','error')),
  granted_scopes text[] NOT NULL DEFAULT ARRAY[]::text[],
  access_token_ciphertext bytea,
  refresh_token_ciphertext bytea,
  token_key_version smallint,
  access_token_expires_at timestamptz,
  connected_by text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  last_health_check_at timestamptz,
  disconnected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (provider, provider_account_id),
  CHECK ((access_token_ciphertext IS NULL AND refresh_token_ciphertext IS NULL AND token_key_version IS NULL)
      OR (access_token_ciphertext IS NOT NULL AND token_key_version IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS channel_connections_workspace_status_idx
  ON public.channel_connections (workspace_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.channel_oauth_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES nudge_auth."user"(id) ON DELETE CASCADE,
  provider text NOT NULL,
  state_hash text NOT NULL UNIQUE,
  nonce_hash text NOT NULL UNIQUE,
  pkce_verifier_ciphertext bytea,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS channel_oauth_attempts_expiry_idx
  ON public.channel_oauth_attempts (expires_at)
  WHERE consumed_at IS NULL;

CREATE TABLE IF NOT EXISTS public.channel_webhook_events (
  id bigserial PRIMARY KEY,
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  connection_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  signature_verified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','processing','processed','retry','rejected','dead_letter')),
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  safe_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (provider, provider_event_id),
  FOREIGN KEY (workspace_id, connection_id)
    REFERENCES public.channel_connections (workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS channel_webhook_events_pending_idx
  ON public.channel_webhook_events (status, received_at)
  WHERE status IN ('received','retry');

-- No browser role or anonymous grants are introduced here. Application access
-- must go through authenticated server functions with explicit membership checks.
COMMIT;
