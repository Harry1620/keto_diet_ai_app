create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  workspace_id uuid not null,
  email text not null,
  full_name text not null default '',
  token_hash text not null unique,
  invited_by uuid not null references public.profiles(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles(id),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id)
    on delete cascade
);

create index invitations_organization_id_idx
  on public.invitations(organization_id);
create index invitations_workspace_id_idx
  on public.invitations(workspace_id);
create index invitations_email_idx
  on public.invitations(lower(email));

alter table public.invitations enable row level security;

create policy "Members can read accessible invitations"
on public.invitations for select
to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin']::public.organization_role[]
  )
  or exists (
    select 1
    from public.workspace_memberships
    where organization_id = invitations.organization_id
      and workspace_id = invitations.workspace_id
      and user_id = auth.uid()
  )
  or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

create or replace function public.accept_client_invitation(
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
  target_invitation public.invitations;
  target_client public.clients;
begin
  select *
  into target_invitation
  from public.invitations
  where token_hash = target_token_hash
  for update;

  if not found then
    raise exception 'Invitation not found';
  end if;

  if target_invitation.revoked_at is not null then
    raise exception 'Invitation has been revoked';
  end if;

  if target_invitation.accepted_at is not null then
    raise exception 'Invitation has already been accepted';
  end if;

  if target_invitation.expires_at <= now() then
    raise exception 'Invitation has expired';
  end if;

  if lower(target_invitation.email) <> lower(trim(target_email)) then
    raise exception 'Sign in with the invited email address';
  end if;

  insert into public.profiles (id, full_name)
  values (target_user_id, target_invitation.full_name)
  on conflict (id) do update
  set full_name = case
    when public.profiles.full_name = '' then excluded.full_name
    else public.profiles.full_name
  end;

  insert into public.organization_memberships (
    organization_id,
    user_id,
    role
  )
  values (
    target_invitation.organization_id,
    target_user_id,
    'client'
  )
  on conflict (organization_id, user_id) do nothing;

  select *
  into target_client
  from public.clients
  where organization_id = target_invitation.organization_id
    and user_id = target_user_id
  limit 1
  for update;

  if not found then
    select *
    into target_client
    from public.clients
    where workspace_id = target_invitation.workspace_id
      and lower(email) = lower(target_invitation.email)
    limit 1
    for update;
  end if;

  if target_client.id is null then
    insert into public.clients (
      organization_id,
      workspace_id,
      user_id,
      email,
      full_name,
      status
    )
    values (
      target_invitation.organization_id,
      target_invitation.workspace_id,
      target_user_id,
      lower(target_invitation.email),
      target_invitation.full_name,
      'active'
    )
    returning * into target_client;
  else
    update public.clients
    set
      workspace_id = target_invitation.workspace_id,
      user_id = target_user_id,
      email = lower(target_invitation.email),
      full_name = case
        when full_name = '' then target_invitation.full_name
        else full_name
      end,
      status = 'active'
    where id = target_client.id
    returning * into target_client;
  end if;

  update public.invitations
  set
    accepted_at = now(),
    accepted_by = target_user_id
  where id = target_invitation.id;

  return jsonb_build_object(
    'client_id', target_client.id,
    'organization_id', target_invitation.organization_id,
    'workspace_id', target_invitation.workspace_id
  );
end;
$$;

grant select on public.invitations to authenticated;
revoke all on function public.accept_client_invitation(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.accept_client_invitation(text, uuid, text)
  to service_role;
