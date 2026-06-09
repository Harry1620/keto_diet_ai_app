create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'practitioner', 'client');
create type public.practitioner_type as enum ('coach', 'doctor', 'nutritionist', 'other');
create type public.plan_tier as enum ('starter', 'professional', 'enterprise');
create type public.client_status as enum ('invited', 'active', 'inactive');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  practitioner_type public.practitioner_type,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  plan public.plan_tier not null default 'starter',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

create unique index workspaces_one_default_per_organization
  on public.workspaces (organization_id)
  where is_default;

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index memberships_user_id_idx on public.memberships(user_id);
create index memberships_organization_id_idx on public.memberships(organization_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid unique references public.profiles(id) on delete set null,
  assigned_practitioner_id uuid references public.profiles(id) on delete set null,
  email text not null,
  full_name text not null default '',
  phone text,
  health_goal text,
  diet_preference text,
  height_cm numeric(6,2),
  weight_kg numeric(6,2),
  medical_notes text,
  status public.client_status not null default 'invited',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, email)
);

create index clients_workspace_id_idx on public.clients(workspace_id);
create index clients_assigned_practitioner_id_idx
  on public.clients(assigned_practitioner_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

create trigger workspaces_set_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_organization_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships
    where organization_id = target_organization_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.has_organization_role(
  target_organization_id uuid,
  allowed_roles public.app_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships
    where organization_id = target_organization_id
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.clients enable row level security;

create policy "Users can read their profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "Users can update their profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Members can read their organizations"
on public.organizations for select
to authenticated
using (public.is_organization_member(id));

create policy "Members can read their workspaces"
on public.workspaces for select
to authenticated
using (public.is_organization_member(organization_id));

create policy "Members can read memberships in their organization"
on public.memberships for select
to authenticated
using (public.is_organization_member(organization_id));

create policy "Admins and practitioners can read organization clients"
on public.clients for select
to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['admin', 'practitioner']::public.app_role[]
  )
  or user_id = auth.uid()
);

create policy "Admins and practitioners can create clients"
on public.clients for insert
to authenticated
with check (
  public.has_organization_role(
    organization_id,
    array['admin', 'practitioner']::public.app_role[]
  )
);

create policy "Admins and practitioners can update organization clients"
on public.clients for update
to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['admin', 'practitioner']::public.app_role[]
  )
)
with check (
  public.has_organization_role(
    organization_id,
    array['admin', 'practitioner']::public.app_role[]
  )
);

grant usage on schema public to authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select on public.organizations, public.workspaces, public.memberships to authenticated;
grant select, insert, update on public.clients to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function public.is_organization_member(uuid) to authenticated;
grant execute on function public.has_organization_role(uuid, public.app_role[]) to authenticated;
