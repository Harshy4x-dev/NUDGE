-- Runs only on the isolated, expiring Neon branch created by workspace-schema-check.yml.
-- All fixtures are rolled back; no persistent test users or tenant data remain.
BEGIN;

INSERT INTO nudge_auth."user"
  (id, name, email, "emailVerified", "createdAt", "updatedAt", "twoFactorEnabled")
VALUES
  ('nudge-schema-test-user-a', 'NUDGE Schema Test A', 'nudge-schema-a@example.invalid', true, now(), now(), true),
  ('nudge-schema-test-user-b', 'NUDGE Schema Test B', 'nudge-schema-b@example.invalid', true, now(), now(), true);

INSERT INTO public.workspaces (id, name, slug, owner_user_id)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Schema Test A', 'schema-test-a', 'nudge-schema-test-user-a'),
  ('10000000-0000-4000-8000-000000000002', 'Schema Test B', 'schema-test-b', 'nudge-schema-test-user-b');

INSERT INTO public.workspace_memberships (workspace_id, user_id, role, status)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'nudge-schema-test-user-a', 'owner', 'active'),
  ('10000000-0000-4000-8000-000000000002', 'nudge-schema-test-user-b', 'owner', 'active');

INSERT INTO public.channel_connections
  (id, workspace_id, provider, provider_account_id, display_name)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'test', 'account-a', 'Test A'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'test', 'account-b', 'Test B');

INSERT INTO public.contacts (id, workspace_id, display_name, normalized_address)
VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Contact A', 'test-a@example.invalid'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Contact B', 'test-b@example.invalid');

INSERT INTO public.conversations (id, workspace_id, channel_id, contact_id)
VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002');

INSERT INTO public.messages (id, workspace_id, conversation_id, channel_id, direction, body)
VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'inbound', 'synthetic tenant test');

DO $$
BEGIN
  BEGIN
    INSERT INTO public.message_delivery_attempts
      (workspace_id, message_id, idempotency_key, attempt_number, status)
    VALUES
      ('10000000-0000-4000-8000-000000000002',
       '50000000-0000-4000-8000-000000000001', 'cross-tenant-attempt', 1, 'queued');
    RAISE EXCEPTION 'Cross-workspace message reference unexpectedly succeeded';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;
END;
$$;

INSERT INTO public.credit_lots (id, workspace_id, source_type, granted, remaining)
VALUES ('60000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001', 'promotion', 100, 100);
INSERT INTO public.credit_ledger_entries
  (workspace_id, lot_id, event_type, amount, idempotency_key)
VALUES
  ('10000000-0000-4000-8000-000000000001',
   '60000000-0000-4000-8000-000000000001', 'grant', 100, 'schema-test-grant');

INSERT INTO public.workspace_audit_events
  (workspace_id, actor_user_id, action, resource_type)
VALUES
  ('10000000-0000-4000-8000-000000000001',
   'nudge-schema-test-user-a', 'schema.test', 'test');

DO $$
BEGIN
  BEGIN
    UPDATE public.credit_ledger_entries
       SET safe_description = 'tampered'
     WHERE idempotency_key = 'schema-test-grant';
    RAISE EXCEPTION 'Credit ledger mutation unexpectedly succeeded';
  EXCEPTION WHEN object_not_in_prerequisite_state THEN
    NULL;
  END;
  BEGIN
    UPDATE public.workspace_audit_events
       SET action = 'tampered'
     WHERE action = 'schema.test';
    RAISE EXCEPTION 'Audit event mutation unexpectedly succeeded';
  EXCEPTION WHEN object_not_in_prerequisite_state THEN
    NULL;
  END;
END;
$$;

ROLLBACK;
