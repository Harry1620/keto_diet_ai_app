-- GitHub-style organization context with explicit, auditable patient care teams.
-- Existing organization, office, client, and plan records are preserved.

alter type public.audit_action add value if not exists 'patient_access_granted';
alter type public.audit_action add value if not exists 'patient_access_revoked';
alter type public.audit_action add value if not exists 'primary_practitioner_changed';
alter type public.audit_action add value if not exists 'patient_record_viewed';
alter type public.audit_action add value if not exists 'patient_report_viewed';
alter type public.audit_action add value if not exists 'patient_plan_viewed';
alter type public.audit_action add value if not exists 'patient_plan_exported';

-- Keep the historical enum values for rollback compatibility, but normalize all
-- staff memberships and pending invitations to the four public roles.
update public.organization_memberships
set role = 'practitioner'::public.organization_role
where role::text in ('dietitian', 'nutritionist');

update public.organization_memberships
set role = 'viewer'::public.organization_role
where role::text = 'assistant';

alter table public.organization_invitations
  drop constraint if exists organization_invitations_role_check;

update public.organization_invitations
set role = 'practitioner'::public.organization_role
where role::text in ('dietitian', 'nutritionist');

update public.organization_invitations
set role = 'viewer'::public.organization_role
where role::text = 'assistant';

alter table public.organization_invitations
  add constraint organization_invitations_role_check
  check (role::text in ('admin', 'practitioner', 'viewer'));

alter table public.invitations
  add column if not exists primary_practitioner_user_id uuid
    references public.profiles(id) on delete restrict;

update public.invitations invitation
set primary_practitioner_user_id = coalesce(
  (
    select membership.user_id
    from public.organization_memberships membership
    where membership.organization_id = invitation.organization_id
      and membership.user_id = invitation.invited_by
      and membership.role = 'practitioner'
      and membership.status = 'active'
    limit 1
  ),
  (
    select membership.user_id
    from public.organization_memberships membership
    where membership.organization_id = invitation.organization_id
      and membership.role = 'practitioner'
      and membership.status = 'active'
    order by membership.created_at
    limit 1
  )
)
where invitation.primary_practitioner_user_id is null;

create unique index if not exists clients_id_organization_key
  on public.clients(id, organization_id);

create table if not exists public.client_practitioner_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  practitioner_user_id uuid not null references public.profiles(id) on delete restrict,
  assignment_type text not null check (assignment_type in ('primary', 'covering')),
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (client_id, organization_id)
    references public.clients(id, organization_id) on delete cascade,
  check (ends_at is null or ends_at > starts_at),
  check (assignment_type <> 'primary' or ends_at is null)
);

create unique index if not exists client_assignments_one_primary_key
  on public.client_practitioner_assignments(client_id)
  where assignment_type = 'primary' and revoked_at is null;

create unique index if not exists client_assignments_active_practitioner_key
  on public.client_practitioner_assignments(client_id, practitioner_user_id)
  where revoked_at is null;

create index if not exists client_assignments_practitioner_active_idx
  on public.client_practitioner_assignments(
    organization_id,
    practitioner_user_id,
    client_id,
    starts_at,
    ends_at
  )
  where revoked_at is null;

create or replace function public.validate_client_practitioner_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.organization_memberships membership
    where membership.organization_id = new.organization_id
      and membership.user_id = new.practitioner_user_id
      and membership.role = 'practitioner'
      and membership.status = 'active'
  ) then
    raise exception 'Practitioner must have an active membership in this organization';
  end if;

  return new;
end;
$$;

drop trigger if exists client_assignment_validate
  on public.client_practitioner_assignments;
create trigger client_assignment_validate
before insert or update on public.client_practitioner_assignments
for each row execute function public.validate_client_practitioner_assignment();

create trigger client_practitioner_assignments_set_updated_at
before update on public.client_practitioner_assignments
for each row execute function public.set_updated_at();

insert into public.client_practitioner_assignments (
  organization_id,
  client_id,
  practitioner_user_id,
  assignment_type,
  assigned_by
)
select
  client.organization_id,
  client.id,
  client.assigned_practitioner_id,
  'primary',
  coalesce(organization.owner_id, organization.created_by, client.assigned_practitioner_id)
from public.clients client
join public.organizations organization on organization.id = client.organization_id
join public.organization_memberships membership
  on membership.organization_id = client.organization_id
 and membership.user_id = client.assigned_practitioner_id
 and membership.role = 'practitioner'
 and membership.status = 'active'
where client.assigned_practitioner_id is not null
on conflict do nothing;

create or replace function public.sync_client_primary_practitioner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_client_id uuid;
  primary_practitioner_id uuid;
begin
  if tg_op = 'DELETE' then
    affected_client_id := old.client_id;
  else
    affected_client_id := new.client_id;
  end if;

  select assignment.practitioner_user_id
  into primary_practitioner_id
  from public.client_practitioner_assignments assignment
  where assignment.client_id = affected_client_id
    and assignment.assignment_type = 'primary'
    and assignment.revoked_at is null
  order by assignment.created_at desc
  limit 1;

  update public.clients
  set assigned_practitioner_id = primary_practitioner_id
  where id = affected_client_id
    and assigned_practitioner_id is distinct from primary_practitioner_id;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists client_assignment_sync_primary
  on public.client_practitioner_assignments;
create trigger client_assignment_sync_primary
after insert or update or delete on public.client_practitioner_assignments
for each row execute function public.sync_client_primary_practitioner();

-- A practitioner who invites a new patient becomes the initial primary. Owner
-- invitations intentionally remain unassigned until the Owner chooses a primary.
create or replace function public.assign_inviting_practitioner_as_primary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_client_id uuid;
  target_practitioner_id uuid;
begin
  if new.accepted_at is null or old.accepted_at is not null then
    return new;
  end if;

  select client.id into target_client_id
  from public.clients client
  where client.organization_id = new.organization_id
    and client.user_id = new.accepted_by
  limit 1;

  target_practitioner_id := coalesce(
    new.primary_practitioner_user_id,
    new.invited_by
  );

  if target_client_id is not null and not exists (
    select 1
    from public.organization_memberships membership
    where membership.organization_id = new.organization_id
      and membership.user_id = target_practitioner_id
      and membership.role = 'practitioner'
      and membership.status = 'active'
  ) then
    raise exception 'Invitation requires an active primary practitioner';
  end if;

  if target_client_id is not null
    and exists (
      select 1
      from public.organization_memberships membership
      where membership.organization_id = new.organization_id
        and membership.user_id = target_practitioner_id
        and membership.role = 'practitioner'
        and membership.status = 'active'
    )
    and not exists (
      select 1
      from public.client_practitioner_assignments assignment
      where assignment.client_id = target_client_id
        and assignment.assignment_type = 'primary'
        and assignment.revoked_at is null
    )
  then
    insert into public.client_practitioner_assignments (
      organization_id,
      client_id,
      practitioner_user_id,
      assignment_type,
      assigned_by
    ) values (
      new.organization_id,
      target_client_id,
      target_practitioner_id,
      'primary',
      new.invited_by
    );
  end if;

  return new;
end;
$$;

drop trigger if exists assign_inviting_practitioner_as_primary
  on public.invitations;
create trigger assign_inviting_practitioner_as_primary
after update of accepted_at on public.invitations
for each row execute function public.assign_inviting_practitioner_as_primary();

create or replace function public.set_client_primary_practitioner(
  target_organization_id uuid,
  target_client_id uuid,
  target_practitioner_user_id uuid,
  actor_user_id uuid
)
returns public.client_practitioner_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_assignment public.client_practitioner_assignments;
begin
  if not exists (
    select 1 from public.organization_memberships
    where organization_id = target_organization_id
      and user_id = actor_user_id
      and role = 'owner'
      and status = 'active'
  ) then
    raise exception 'Only an active organization owner may change the primary practitioner';
  end if;

  if not exists (
    select 1 from public.clients
    where id = target_client_id
      and organization_id = target_organization_id
    for update
  ) then
    raise exception 'Client not found';
  end if;

  if not exists (
    select 1 from public.organization_memberships
    where organization_id = target_organization_id
      and user_id = target_practitioner_user_id
      and role = 'practitioner'
      and status = 'active'
  ) then
    raise exception 'Primary practitioner must have an active practitioner membership';
  end if;

  update public.client_practitioner_assignments
  set revoked_at = now()
  where client_id = target_client_id
    and revoked_at is null
    and (
      assignment_type = 'primary'
      or practitioner_user_id = target_practitioner_user_id
    );

  insert into public.client_practitioner_assignments (
    organization_id,
    client_id,
    practitioner_user_id,
    assignment_type,
    assigned_by
  ) values (
    target_organization_id,
    target_client_id,
    target_practitioner_user_id,
    'primary',
    actor_user_id
  ) returning * into created_assignment;

  return created_assignment;
end;
$$;

-- Membership checks must ignore pending/suspended memberships and client links.
create or replace function public.has_organization_role(
  target_organization_id uuid,
  allowed_roles public.organization_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships
    where organization_id = target_organization_id
      and user_id = auth.uid()
      and status = 'active'
      and role = any(allowed_roles)
  );
$$;

create or replace function public.can_access_clinical_client(
  target_organization_id uuid,
  target_client_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clients client
    where client.id = target_client_id
      and client.organization_id = target_organization_id
      and (
        public.has_organization_role(
          target_organization_id,
          array['owner']::public.organization_role[]
        )
        or exists (
          select 1
          from public.client_practitioner_assignments assignment
          join public.organization_memberships membership
            on membership.organization_id = assignment.organization_id
           and membership.user_id = assignment.practitioner_user_id
           and membership.role = 'practitioner'
           and membership.status = 'active'
          where assignment.organization_id = target_organization_id
            and assignment.client_id = target_client_id
            and assignment.practitioner_user_id = auth.uid()
            and assignment.revoked_at is null
            and assignment.starts_at <= now()
            and (assignment.ends_at is null or assignment.ends_at > now())
        )
      )
  );
$$;

create or replace function public.can_access_own_client(
  target_client_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clients
    where id = target_client_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.can_manage_client_care_team(
  target_organization_id uuid,
  target_client_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.clients client
    where client.id = target_client_id
      and client.organization_id = target_organization_id
      and (
        public.has_organization_role(
          target_organization_id,
          array['owner']::public.organization_role[]
        )
        or exists (
          select 1
          from public.client_practitioner_assignments assignment
          join public.organization_memberships membership
            on membership.organization_id = assignment.organization_id
           and membership.user_id = assignment.practitioner_user_id
           and membership.role = 'practitioner'
           and membership.status = 'active'
          where assignment.organization_id = target_organization_id
            and assignment.client_id = target_client_id
            and assignment.practitioner_user_id = auth.uid()
            and assignment.assignment_type = 'primary'
            and assignment.revoked_at is null
            and assignment.starts_at <= now()
        )
      )
  );
$$;

-- Backward-compatible name now means clinical staff access only.
create or replace function public.can_access_client(
  target_organization_id uuid,
  target_client_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_access_clinical_client(target_organization_id, target_client_id);
$$;

alter table public.blood_reports
  add column if not exists released_to_patient_at timestamptz,
  add column if not exists released_to_patient_by uuid references public.profiles(id) on delete set null;

alter table public.client_practitioner_assignments enable row level security;

drop policy if exists "Members can read accessible clients" on public.clients;
drop policy if exists "Owners admins and practitioners can create clients" on public.clients;
drop policy if exists "Owners admins and practitioners can update clients" on public.clients;
drop policy if exists "Authorized care teams read clients" on public.clients;
drop policy if exists "Authorized care teams update clients" on public.clients;

create policy "Authorized care teams read clients"
on public.clients for select to authenticated
using (public.can_access_clinical_client(organization_id, id));

create policy "Authorized care teams update clients"
on public.clients for update to authenticated
using (public.can_access_clinical_client(organization_id, id))
with check (public.can_access_clinical_client(organization_id, id));

create policy "Authorized staff read care assignments"
on public.client_practitioner_assignments for select to authenticated
using (
  public.can_access_clinical_client(organization_id, client_id)
  or public.can_manage_client_care_team(organization_id, client_id)
);

create policy "Authorized staff create care assignments"
on public.client_practitioner_assignments for insert to authenticated
with check (
  assignment_type = 'covering'
  and public.can_manage_client_care_team(organization_id, client_id)
);

create policy "Authorized staff update care assignments"
on public.client_practitioner_assignments for update to authenticated
using (public.can_manage_client_care_team(organization_id, client_id))
with check (
  assignment_type = 'covering'
  and public.can_manage_client_care_team(organization_id, client_id)
);

drop policy if exists "Members can read accessible invitations"
  on public.invitations;
create policy "Owners and inviters read patient invitations"
on public.invitations for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner']::public.organization_role[]
  )
  or (
    invited_by = auth.uid()
    and public.has_organization_role(
      organization_id,
      array['practitioner']::public.organization_role[]
    )
  )
);

drop policy if exists "Members can read organization memberships"
  on public.organization_memberships;
create policy "Users read own or managed staff memberships"
on public.organization_memberships for select to authenticated
using (
  user_id = auth.uid()
  or (
    role <> 'client'
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin']::public.organization_role[]
    )
  )
);

drop policy if exists "Members can read accessible workspace assignments"
  on public.workspace_memberships;
create policy "Users read own or managed workspace assignments"
on public.workspace_memberships for select to authenticated
using (
  user_id = auth.uid()
  or public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
);

drop policy if exists "Users can read authorized marker results" on public.blood_marker_results;
create policy "Users can read authorized marker results"
on public.blood_marker_results for select to authenticated
using (
  (organization_id is null and user_id = auth.uid())
  or (
    organization_id is not null
    and client_id is not null
    and public.can_access_clinical_client(organization_id, client_id)
  )
);

drop policy if exists "Users can read authorized generated plans" on public.generated_plans;
create policy "Users can read authorized generated plans"
on public.generated_plans for select to authenticated
using (
  (organization_id is null and user_id = auth.uid())
  or (
    organization_id is not null
    and client_id is not null
    and public.can_access_clinical_client(organization_id, client_id)
  )
);

drop policy if exists "Users can read authorized PDF exports" on public.pdf_exports;
create policy "Users can read authorized PDF exports"
on public.pdf_exports for select to authenticated
using (
  exists (
    select 1 from public.generated_plans plan
    where plan.id = pdf_exports.generated_plan_id
      and (
        (plan.organization_id is null and plan.user_id = auth.uid())
        or (
          plan.organization_id is not null
          and plan.client_id is not null
          and public.can_access_clinical_client(plan.organization_id, plan.client_id)
        )
      )
  )
);

drop policy if exists "Users can read authorized plan events" on public.plan_events;
create policy "Clinical teams read plan events"
on public.plan_events for select to authenticated
using (
  exists (
    select 1 from public.generated_plans plan
    where plan.id = plan_events.generated_plan_id
      and (
        (plan.organization_id is null and plan.user_id = auth.uid())
        or (
          plan.organization_id is not null
          and plan.client_id is not null
          and public.can_access_clinical_client(plan.organization_id, plan.client_id)
        )
      )
  )
);

drop policy if exists "Authorized members read blood reports" on public.blood_reports;
create policy "Authorized users read blood reports"
on public.blood_reports for select to authenticated
using (
  (organization_id is null and uploaded_by = auth.uid())
  or (
    organization_id is not null
    and client_id is not null
    and public.can_access_clinical_client(organization_id, client_id)
  )
);

drop policy if exists "Members can read organization audit logs" on public.audit_logs;
create policy "Owners read organization audit logs"
on public.audit_logs for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner']::public.organization_role[]
  )
);

grant select on public.client_practitioner_assignments to authenticated;
grant all on public.client_practitioner_assignments to service_role;
grant execute on function public.can_access_clinical_client(uuid, uuid) to authenticated;
grant execute on function public.can_access_own_client(uuid) to authenticated;
grant execute on function public.can_manage_client_care_team(uuid, uuid) to authenticated;
grant execute on function public.can_access_client(uuid, uuid) to authenticated;
revoke all on function public.set_client_primary_practitioner(uuid, uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.set_client_primary_practitioner(uuid, uuid, uuid, uuid)
  to service_role;
