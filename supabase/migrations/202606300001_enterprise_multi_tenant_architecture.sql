alter type public.organization_role add value if not exists 'dietitian';
alter type public.organization_role add value if not exists 'nutritionist';
alter type public.organization_role add value if not exists 'assistant';
alter type public.organization_role add value if not exists 'viewer';

alter type public.plan_tier add value if not exists 'free';

do $$
begin
  create type public.membership_status as enum (
    'pending',
    'active',
    'suspended'
  );
exception
  when duplicate_object then null;
end $$;

alter table public.organizations
  add column if not exists logo_url text,
  add column if not exists owner_id uuid references public.profiles(id)
    on delete restrict,
  add column if not exists subscription_plan public.plan_tier,
  add column if not exists timezone text not null default 'UTC',
  add column if not exists country text,
  add column if not exists currency text not null default 'USD',
  add column if not exists white_label_config jsonb not null default '{}'::jsonb,
  add column if not exists sso_config jsonb not null default '{}'::jsonb,
  add column if not exists ai_model_config jsonb not null default '{}'::jsonb;

update public.organizations
set
  owner_id = coalesce(owner_id, created_by),
  subscription_plan = coalesce(subscription_plan, plan)
where owner_id is null
   or subscription_plan is null;

alter table public.organizations
  alter column owner_id set not null,
  alter column subscription_plan set not null;

alter table public.organization_memberships
  add column if not exists status public.membership_status
    not null default 'active',
  add column if not exists joined_at timestamptz;

update public.organization_memberships
set joined_at = coalesce(joined_at, created_at)
where joined_at is null;

alter table public.organization_memberships
  alter column joined_at set not null;

create index if not exists organization_memberships_org_role_status_idx
  on public.organization_memberships(organization_id, role, status);

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id)
    on delete cascade,
  email text not null,
  role public.organization_role not null,
  token_hash text not null unique,
  invited_by uuid not null references public.profiles(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email = lower(email)),
  check (role::text in (
    'admin',
    'dietitian',
    'nutritionist',
    'assistant',
    'viewer'
  ))
);

create index if not exists organization_invitations_org_status_idx
  on public.organization_invitations(
    organization_id,
    accepted_at,
    revoked_at,
    expires_at
  );

create trigger organization_invitations_set_updated_at
before update on public.organization_invitations
for each row execute function public.set_updated_at();

create type public.audit_action as enum (
  'login',
  'logout',
  'patient_created',
  'meal_plan_updated',
  'ai_generation',
  'recipe_upload',
  'organization_settings_updated',
  'invitation_created',
  'invitation_accepted',
  'member_removed'
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id)
    on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  action public.audit_action not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_org_created_idx
  on public.audit_logs(organization_id, created_at desc);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id)
    on delete cascade,
  plan public.plan_tier not null default 'starter',
  status text not null default 'active',
  billing_customer_id text,
  billing_subscription_id text,
  ai_credits_limit integer,
  storage_bytes_limit bigint,
  current_period_start timestamptz,
  current_period_end timestamptz,
  usage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

alter table public.organization_invitations enable row level security;
alter table public.audit_logs enable row level security;
alter table public.subscriptions enable row level security;

create policy "Owners and admins can read organization invitations"
on public.organization_invitations for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
);

create policy "Owners and admins can create organization invitations"
on public.organization_invitations for insert to authenticated
with check (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
);

create policy "Members can read organization audit logs"
on public.audit_logs for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
);

create policy "Owners and admins can read organization subscriptions"
on public.subscriptions for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
);

create or replace function public.accept_organization_invitation(
  target_token_hash text,
  target_user_id uuid,
  target_email text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.organization_invitations;
  created_membership public.organization_memberships;
begin
  select *
  into invitation
  from public.organization_invitations
  where token_hash = target_token_hash
  for update;

  if not found then
    raise exception 'Invitation not found';
  end if;

  if invitation.accepted_at is not null then
    raise exception 'Invitation has already been accepted';
  end if;

  if invitation.revoked_at is not null then
    raise exception 'Invitation has been revoked';
  end if;

  if invitation.expires_at <= now() then
    raise exception 'Invitation has expired';
  end if;

  if lower(trim(target_email)) <> invitation.email then
    raise exception 'Use the invited email address to accept this invitation';
  end if;

  insert into public.profiles (id, full_name)
  values (target_user_id, split_part(invitation.email, '@', 1))
  on conflict (id) do nothing;

  insert into public.organization_memberships (
    organization_id,
    user_id,
    role,
    status,
    joined_at
  )
  values (
    invitation.organization_id,
    target_user_id,
    invitation.role,
    'active',
    now()
  )
  on conflict (organization_id, user_id) do update
  set
    role = excluded.role,
    status = 'active',
    joined_at = coalesce(public.organization_memberships.joined_at, now())
  returning * into created_membership;

  update public.organization_invitations
  set
    accepted_at = now(),
    accepted_by = target_user_id
  where id = invitation.id;

  insert into public.audit_logs (
    organization_id,
    actor_user_id,
    action,
    target_type,
    target_id,
    metadata
  )
  values (
    invitation.organization_id,
    target_user_id,
    'invitation_accepted',
    'organization_membership',
    created_membership.id,
    jsonb_build_object('role', invitation.role, 'email', invitation.email)
  );

  return jsonb_build_object(
    'organization_id', invitation.organization_id,
    'membership_id', created_membership.id,
    'role', created_membership.role
  );
end;
$$;

grant select, insert on public.organization_invitations to authenticated;
grant select on public.audit_logs, public.subscriptions to authenticated;
grant all on public.organization_invitations,
  public.audit_logs,
  public.subscriptions
to service_role;
revoke all on function public.accept_organization_invitation(text, uuid, text)
  from public, anon;
grant execute on function public.accept_organization_invitation(text, uuid, text)
  to authenticated, service_role;
