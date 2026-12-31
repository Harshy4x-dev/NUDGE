-- NUDGE backend foundation
-- Apply only to a dedicated NUDGE Supabase project.
-- All monetary/credit mutations are server-side; browser clients receive read-only access.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists public.subscriptions (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  plan_key text not null default 'free' check (plan_key in ('free','starter','pro','business','enterprise')),
  status text not null default 'inactive' check (status in ('trialing','active','past_due','cancelled','inactive')),
  billing_interval text not null default 'monthly' check (billing_interval in ('monthly','annual','custom')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_wallets (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_lots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source text not null check (source in ('subscription','rollover','topup','promotion','adjustment')),
  granted_credits bigint not null check (granted_credits > 0),
  remaining_credits bigint not null check (remaining_credits >= 0 and remaining_credits <= granted_credits),
  expires_at timestamptz,
  source_reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  lot_id uuid references public.credit_lots(id) on delete restrict,
  event_type text not null check (event_type in ('grant','reserve','settle','release','rollover','purchase','refund','expiry','adjustment')),
  credit_delta bigint not null,
  idempotency_key text not null,
  operation_reference text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (workspace_id, idempotency_key)
);

create table if not exists public.credit_reservations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  idempotency_key text not null,
  estimated_credits bigint not null check (estimated_credits > 0),
  settled_credits bigint check (settled_credits is null or settled_credits >= 0),
  status text not null default 'reserved' check (status in ('reserved','settled','released','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (workspace_id, idempotency_key)
);

create table if not exists public.member_credit_limits (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  credit_limit bigint not null check (credit_limit >= 0),
  credits_used bigint not null default 0 check (credits_used >= 0),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id, period_start),
  check (period_end >= period_start)
);

create index if not exists workspace_members_user_idx on public.workspace_members(user_id, workspace_id);
create index if not exists credit_lots_workspace_expiry_idx on public.credit_lots(workspace_id, expires_at);
create index if not exists credit_ledger_workspace_created_idx on public.credit_ledger(workspace_id, created_at desc);
create index if not exists credit_reservations_workspace_status_idx on public.credit_reservations(workspace_id, status, created_at desc);

-- Internal authorization helpers live outside exposed schemas.
-- SECURITY DEFINER is narrowly scoped, uses a fixed search_path, and checks auth.uid().
create or replace function private.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_workspace_admin(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
      and wm.role in ('owner','admin')
  );
$$;

revoke all on function private.is_workspace_member(uuid) from public, anon;
revoke all on function private.is_workspace_admin(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.is_workspace_admin(uuid) to authenticated;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_lots enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.credit_reservations enable row level security;
alter table public.member_credit_limits enable row level security;

create policy "workspace members can read their workspace"
on public.workspaces for select to authenticated
using (private.is_workspace_member(id));

create policy "members can read their own membership or admins can read workspace members"
on public.workspace_members for select to authenticated
using (user_id = (select auth.uid()) or private.is_workspace_admin(workspace_id));

create policy "workspace members can read subscription"
on public.subscriptions for select to authenticated
using (private.is_workspace_member(workspace_id));

create policy "workspace members can read wallet"
on public.credit_wallets for select to authenticated
using (private.is_workspace_member(workspace_id));

create policy "workspace members can read credit lots"
on public.credit_lots for select to authenticated
using (private.is_workspace_member(workspace_id));

create policy "workspace members can read credit ledger"
on public.credit_ledger for select to authenticated
using (private.is_workspace_member(workspace_id));

create policy "workspace members can read reservations"
on public.credit_reservations for select to authenticated
using (private.is_workspace_member(workspace_id));

create policy "members can read own limits and admins can read workspace limits"
on public.member_credit_limits for select to authenticated
using (user_id = (select auth.uid()) or private.is_workspace_admin(workspace_id));

-- No browser-side writes to subscriptions, wallets, lots, ledger, reservations or limits.
revoke all on public.workspaces, public.workspace_members, public.subscriptions,
  public.credit_wallets, public.credit_lots, public.credit_ledger,
  public.credit_reservations, public.member_credit_limits
from anon, authenticated;

grant select on public.workspaces, public.workspace_members, public.subscriptions,
  public.credit_wallets, public.credit_lots, public.credit_ledger,
  public.credit_reservations, public.member_credit_limits
to authenticated;

-- Supabase's Data API no longer exposes new public tables by default.
-- Explicit grants above expose read-only access; RLS remains mandatory.
