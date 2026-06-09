create type public.organization_role as enum (
  'owner',
  'admin',
  'practitioner',
  'client'
);

create type public.workspace_role as enum ('practitioner');

alter table public.workspaces
  add column slug text,
  add column archived_at timestamptz;

with generated_slugs as (
  select
    id,
    coalesce(
      nullif(
        trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')),
        ''
      ),
      'office-' || left(replace(id::text, '-', ''), 8)
    ) as base_slug,
    row_number() over (
      partition by organization_id, lower(name)
      order by created_at, id
    ) as duplicate_number
  from public.workspaces
  where slug is null
)
update public.workspaces workspace
set slug = case
  when generated_slugs.duplicate_number = 1 then generated_slugs.base_slug
  else generated_slugs.base_slug || '-' || generated_slugs.duplicate_number
end
from generated_slugs
where workspace.id = generated_slugs.id;

update public.workspaces
set slug = 'office-' || left(replace(id::text, '-', ''), 8)
where slug is null or slug = '';

alter table public.workspaces alter column slug set not null;
alter table public.workspaces
  add constraint workspaces_organization_slug_key unique (organization_id, slug),
  add constraint workspaces_id_organization_key unique (id, organization_id);

create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.organization_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index organization_memberships_user_id_idx
  on public.organization_memberships(user_id);

create table public.workspace_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  workspace_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.workspace_role not null default 'practitioner',
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id)
    on delete cascade
);

create index workspace_memberships_user_id_idx
  on public.workspace_memberships(user_id);

insert into public.organization_memberships (organization_id, user_id, role, created_at)
select distinct on (membership.organization_id, membership.user_id)
  membership.organization_id,
  membership.user_id,
  case
    when organization.created_by = membership.user_id then 'owner'::public.organization_role
    when membership.role = 'admin' then 'admin'::public.organization_role
    when membership.role = 'practitioner' then 'practitioner'::public.organization_role
    else 'client'::public.organization_role
  end,
  membership.created_at
from public.memberships membership
join public.organizations organization on organization.id = membership.organization_id
order by
  membership.organization_id,
  membership.user_id,
  case membership.role
    when 'admin' then 1
    when 'practitioner' then 2
    else 3
  end,
  membership.created_at;

insert into public.workspace_memberships (
  organization_id,
  workspace_id,
  user_id,
  role,
  created_at
)
select
  organization_id,
  workspace_id,
  user_id,
  'practitioner'::public.workspace_role,
  created_at
from public.memberships
where role = 'practitioner'
on conflict (workspace_id, user_id) do nothing;

alter table public.clients drop constraint if exists clients_user_id_key;
alter table public.clients
  add constraint clients_workspace_organization_fkey
  foreign key (workspace_id, organization_id)
  references public.workspaces(id, organization_id);

create unique index clients_organization_user_key
  on public.clients(organization_id, user_id)
  where user_id is not null;

create trigger organization_memberships_set_updated_at
before update on public.organization_memberships
for each row execute function public.set_updated_at();

create or replace function public.is_organization_member(target_organization_id uuid)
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
  );
$$;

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
      and role = any(allowed_roles)
  );
$$;

create or replace function public.can_access_workspace(
  target_organization_id uuid,
  target_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.has_organization_role(
      target_organization_id,
      array['owner', 'admin']::public.organization_role[]
    )
    or exists (
      select 1
      from public.workspace_memberships
      where organization_id = target_organization_id
        and workspace_id = target_workspace_id
        and user_id = auth.uid()
    )
    or exists (
      select 1
      from public.clients
      where organization_id = target_organization_id
        and workspace_id = target_workspace_id
        and user_id = auth.uid()
    );
$$;

drop policy if exists "Members can read memberships in their organization"
  on public.memberships;
drop policy if exists "Members can read their workspaces"
  on public.workspaces;
drop policy if exists "Admins and practitioners can read organization clients"
  on public.clients;
drop policy if exists "Admins and practitioners can create clients"
  on public.clients;
drop policy if exists "Admins and practitioners can update organization clients"
  on public.clients;

alter table public.organization_memberships enable row level security;
alter table public.workspace_memberships enable row level security;

create policy "Members can read organization memberships"
on public.organization_memberships for select
to authenticated
using (public.is_organization_member(organization_id));

create policy "Members can read accessible workspaces"
on public.workspaces for select
to authenticated
using (public.can_access_workspace(organization_id, id));

create policy "Members can read accessible workspace assignments"
on public.workspace_memberships for select
to authenticated
using (
  public.can_access_workspace(organization_id, workspace_id)
);

create policy "Members can read accessible clients"
on public.clients for select
to authenticated
using (
  public.can_access_workspace(organization_id, workspace_id)
  or user_id = auth.uid()
);

create policy "Owners admins and practitioners can create clients"
on public.clients for insert
to authenticated
with check (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
  or exists (
    select 1
    from public.workspace_memberships
    where organization_id = clients.organization_id
      and workspace_id = clients.workspace_id
      and user_id = auth.uid()
  )
);

create policy "Owners admins and practitioners can update clients"
on public.clients for update
to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
  or exists (
    select 1
    from public.workspace_memberships
    where organization_id = clients.organization_id
      and workspace_id = clients.workspace_id
      and user_id = auth.uid()
  )
)
with check (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
  or exists (
    select 1
    from public.workspace_memberships
    where organization_id = clients.organization_id
      and workspace_id = clients.workspace_id
      and user_id = auth.uid()
  )
);

create or replace function public.create_organization_for_user(
  target_user_id uuid,
  organization_name text,
  buyer_name text,
  buyer_practitioner_type public.practitioner_type,
  selected_plan public.plan_tier
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_organization public.organizations;
  created_workspace public.workspaces;
  base_slug text;
  candidate_slug text;
begin
  if nullif(trim(organization_name), '') is null then
    raise exception 'Organization name is required';
  end if;

  insert into public.profiles (id, full_name, practitioner_type)
  values (target_user_id, trim(buyer_name), buyer_practitioner_type)
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    practitioner_type = excluded.practitioner_type;

  base_slug := trim(both '-' from regexp_replace(
    lower(trim(organization_name)),
    '[^a-z0-9]+',
    '-',
    'g'
  ));

  if base_slug = '' then
    base_slug := 'practice';
  end if;

  candidate_slug := base_slug;

  if exists (select 1 from public.organizations where slug = candidate_slug) then
    candidate_slug := base_slug || '-' || left(replace(gen_random_uuid()::text, '-', ''), 8);
  end if;

  insert into public.organizations (name, slug, plan, created_by)
  values (trim(organization_name), candidate_slug, selected_plan, target_user_id)
  returning * into created_organization;

  insert into public.workspaces (
    organization_id,
    name,
    slug,
    is_default
  )
  values (
    created_organization.id,
    'Main office',
    'main-office',
    true
  )
  returning * into created_workspace;

  insert into public.organization_memberships (
    organization_id,
    user_id,
    role
  )
  values (
    created_organization.id,
    target_user_id,
    'owner'
  );

  return jsonb_build_object(
    'organization_id', created_organization.id,
    'workspace_id', created_workspace.id,
    'created', true
  );
end;
$$;

create or replace function public.delete_empty_archived_workspace(
  target_organization_id uuid,
  target_workspace_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_workspace public.workspaces;
begin
  select *
  into target_workspace
  from public.workspaces
  where id = target_workspace_id
    and organization_id = target_organization_id
  for update;

  if not found then
    raise exception 'Office not found';
  end if;

  if target_workspace.archived_at is null then
    raise exception 'Office must be archived before deletion';
  end if;

  if target_workspace.is_default then
    raise exception 'Default office cannot be deleted';
  end if;

  if (select count(*) from public.workspaces where organization_id = target_organization_id) <= 1 then
    raise exception 'An organization must keep at least one office';
  end if;

  if exists (
    select 1 from public.clients
    where organization_id = target_organization_id
      and workspace_id = target_workspace_id
  ) then
    raise exception 'Move clients before deleting this office';
  end if;

  if exists (
    select 1 from public.workspace_memberships
    where organization_id = target_organization_id
      and workspace_id = target_workspace_id
  ) then
    raise exception 'Remove practitioner assignments before deleting this office';
  end if;

  delete from public.workspaces
  where id = target_workspace_id
    and organization_id = target_organization_id;
end;
$$;

create or replace function public.set_default_workspace(
  target_organization_id uuid,
  target_workspace_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.workspaces
    where id = target_workspace_id
      and organization_id = target_organization_id
      and archived_at is null
  ) then
    raise exception 'Active office not found';
  end if;

  update public.workspaces
  set is_default = false
  where organization_id = target_organization_id
    and is_default;

  update public.workspaces
  set is_default = true
  where id = target_workspace_id
    and organization_id = target_organization_id;
end;
$$;

grant select on public.organization_memberships, public.workspace_memberships
  to authenticated;
grant execute on function public.can_access_workspace(uuid, uuid)
  to authenticated;
grant execute on function public.has_organization_role(
  uuid,
  public.organization_role[]
) to authenticated;
grant execute on function public.delete_empty_archived_workspace(uuid, uuid)
  to service_role;
grant execute on function public.set_default_workspace(uuid, uuid)
  to service_role;
