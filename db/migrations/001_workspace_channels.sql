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
CREATE UNIQUE INDEX IF NOT EXISTS workspace_invitations_one_pending_per_email_idx
  ON public.workspace_invitations (workspace_id, lower(email))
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

CREATE TABLE IF NOT EXISTS public.contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 200),
  normalized_address text NOT NULL CHECK (length(normalized_address) BETWEEN 1 AND 512),
  email text,
  phone text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, normalized_address)
);
CREATE INDEX IF NOT EXISTS contacts_workspace_updated_idx
  ON public.contacts (workspace_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  channel_id uuid NOT NULL,
  contact_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','pending','closed','archived')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  assigned_user_id text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  subject text,
  last_message_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  FOREIGN KEY (workspace_id, channel_id)
    REFERENCES public.channel_connections (workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, contact_id)
    REFERENCES public.contacts (workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS conversations_inbox_idx
  ON public.conversations (workspace_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS conversations_assignee_idx
  ON public.conversations (workspace_id, assigned_user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  conversation_id uuid NOT NULL,
  channel_id uuid NOT NULL,
  direction text NOT NULL CHECK (direction IN ('inbound','outbound')),
  body text NOT NULL CHECK (length(body) <= 100000),
  provider_message_id text,
  delivery_status text NOT NULL DEFAULT 'received'
    CHECK (delivery_status IN ('received','queued','sending','sent','delivered','read','failed','cancelled')),
  sent_by text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  FOREIGN KEY (workspace_id, conversation_id)
    REFERENCES public.conversations (workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, channel_id)
    REFERENCES public.channel_connections (workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS messages_conversation_recent_idx
  ON public.messages (workspace_id, conversation_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS messages_provider_id_unique
  ON public.messages (channel_id, provider_message_id)
  WHERE provider_message_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.message_delivery_attempts (
  id bigserial PRIMARY KEY,
  workspace_id uuid NOT NULL,
  message_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  attempt_number smallint NOT NULL CHECK (attempt_number > 0),
  status text NOT NULL CHECK (status IN ('queued','sending','sent','failed','retry','dead_letter')),
  provider_status text,
  safe_error_code text,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, message_id)
    REFERENCES public.messages (workspace_id, id) ON DELETE CASCADE,
  UNIQUE (workspace_id, idempotency_key),
  UNIQUE (message_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS public.plan_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_key text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  display_name text NOT NULL,
  currency char(3) NOT NULL,
  monthly_price_minor bigint NOT NULL CHECK (monthly_price_minor >= 0),
  annual_price_minor bigint NOT NULL CHECK (annual_price_minor >= 0),
  limits jsonb NOT NULL DEFAULT '{}'::jsonb,
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  effective_from timestamptz NOT NULL DEFAULT now(),
  effective_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_key, version),
  CHECK (effective_until IS NULL OR effective_until > effective_from)
);

CREATE TABLE IF NOT EXISTS public.workspace_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plan_catalog(id) ON DELETE RESTRICT,
  billing_provider text,
  provider_subscription_id text,
  status text NOT NULL CHECK (status IN ('trialing','active','past_due','cancelled','expired','incomplete')),
  billing_interval text NOT NULL CHECK (billing_interval IN ('monthly','annual')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (billing_provider, provider_subscription_id)
);
CREATE INDEX IF NOT EXISTS workspace_subscriptions_status_idx
  ON public.workspace_subscriptions (workspace_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS workspace_one_current_subscription_idx
  ON public.workspace_subscriptions (workspace_id)
  WHERE status IN ('trialing','active','past_due');

CREATE TABLE IF NOT EXISTS public.credit_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('subscription','rollover','purchase','promotion','adjustment')),
  source_reference text,
  granted bigint NOT NULL CHECK (granted >= 0),
  remaining bigint NOT NULL CHECK (remaining >= 0 AND remaining <= granted),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id)
);
CREATE INDEX IF NOT EXISTS credit_lots_spend_order_idx
  ON public.credit_lots (workspace_id, expires_at NULLS LAST, created_at, id)
  WHERE remaining > 0;

CREATE TABLE IF NOT EXISTS public.credit_ledger_entries (
  id bigserial PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_user_id text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  lot_id uuid,
  event_type text NOT NULL CHECK (event_type IN ('grant','reserve','settle','release','expire','rollover','purchase','refund','adjustment')),
  amount bigint NOT NULL CHECK (amount <> 0),
  idempotency_key text NOT NULL,
  correlation_id text,
  safe_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, lot_id)
    REFERENCES public.credit_lots (workspace_id, id) ON DELETE RESTRICT,
  UNIQUE (workspace_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS credit_ledger_recent_idx
  ON public.credit_ledger_entries (workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.credit_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_user_id text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  idempotency_key text NOT NULL,
  amount_reserved bigint NOT NULL CHECK (amount_reserved > 0),
  amount_settled bigint NOT NULL DEFAULT 0 CHECK (amount_settled >= 0 AND amount_settled <= amount_reserved),
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','settled','released','expired')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS credit_reservations_active_idx
  ON public.credit_reservations (workspace_id, expires_at)
  WHERE status = 'reserved';

CREATE TABLE IF NOT EXISTS public.credit_reservation_allocations (
  reservation_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  lot_id uuid NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  PRIMARY KEY (reservation_id, lot_id),
  FOREIGN KEY (workspace_id, reservation_id)
    REFERENCES public.credit_reservations (workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, lot_id)
    REFERENCES public.credit_lots (workspace_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.ai_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  actor_user_id text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  operation_type text NOT NULL,
  idempotency_key text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
  reservation_id uuid,
  safe_error_code text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, idempotency_key),
  FOREIGN KEY (workspace_id, reservation_id)
    REFERENCES public.credit_reservations (workspace_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS ai_jobs_workspace_status_idx
  ON public.ai_jobs (workspace_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.ai_usage_records (
  id bigserial PRIMARY KEY,
  workspace_id uuid NOT NULL,
  ai_job_id uuid NOT NULL,
  provider_key text NOT NULL,
  model_key text NOT NULL,
  input_tokens bigint NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens bigint NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  measured_cost_minor bigint NOT NULL DEFAULT 0 CHECK (measured_cost_minor >= 0),
  credits_charged bigint NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, ai_job_id)
    REFERENCES public.ai_jobs (workspace_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ai_usage_workspace_recent_idx
  ON public.ai_usage_records (workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  enabled boolean NOT NULL DEFAULT false,
  definition jsonb NOT NULL,
  created_by text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  updated_by text REFERENCES nudge_auth."user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id)
);
CREATE INDEX IF NOT EXISTS automation_rules_enabled_idx
  ON public.automation_rules (workspace_id, enabled);

CREATE TABLE IF NOT EXISTS public.automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  rule_id uuid NOT NULL,
  trigger_key text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','paused','cancelled','dead_letter')),
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  result_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, rule_id)
    REFERENCES public.automation_rules (workspace_id, id) ON DELETE CASCADE,
  UNIQUE (workspace_id, trigger_key)
);
CREATE INDEX IF NOT EXISTS automation_runs_pending_idx
  ON public.automation_runs (status, created_at)
  WHERE status IN ('queued','failed');

CREATE TABLE IF NOT EXISTS public.payment_events (
  id bigserial PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE SET NULL,
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  signature_verified boolean NOT NULL DEFAULT false,
  processing_status text NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received','processing','processed','rejected','retry','dead_letter')),
  safe_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (provider, provider_event_id)
);


CREATE OR REPLACE FUNCTION public.nudge_reject_immutable_row_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $nudge$
BEGIN
  RAISE EXCEPTION 'NUDGE append-only record cannot be updated or deleted: %', TG_TABLE_NAME
    USING ERRCODE = '55000';
END;
$nudge$;

DO $nudge$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
     WHERE tgname = 'workspace_audit_events_append_only'
       AND tgrelid = 'public.workspace_audit_events'::regclass
       AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER workspace_audit_events_append_only
      BEFORE UPDATE OR DELETE ON public.workspace_audit_events
      FOR EACH ROW EXECUTE FUNCTION public.nudge_reject_immutable_row_mutation();
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
     WHERE tgname = 'credit_ledger_entries_append_only'
       AND tgrelid = 'public.credit_ledger_entries'::regclass
       AND NOT tgisinternal
  ) THEN
    CREATE TRIGGER credit_ledger_entries_append_only
      BEFORE UPDATE OR DELETE ON public.credit_ledger_entries
      FOR EACH ROW EXECUTE FUNCTION public.nudge_reject_immutable_row_mutation();
  END IF;
END;
$nudge$;

COMMIT;
