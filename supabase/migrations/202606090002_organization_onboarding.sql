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
  existing_membership public.memberships;
  created_organization public.organizations;
  created_workspace public.workspaces;
  base_slug text;
  candidate_slug text;
begin
  select *
  into existing_membership
  from public.memberships
  where user_id = target_user_id
    and role = 'admin'
  order by created_at
  limit 1;

  if found then
    return jsonb_build_object(
      'organization_id', existing_membership.organization_id,
      'workspace_id', existing_membership.workspace_id,
      'created', false
    );
  end if;

  if nullif(trim(organization_name), '') is null then
    raise exception 'Organization name is required';
  end if;

  insert into public.profiles (id, full_name, practitioner_type)
  values (
    target_user_id,
    trim(buyer_name),
    buyer_practitioner_type
  )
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

  if exists (
    select 1 from public.organizations where slug = candidate_slug
  ) then
    candidate_slug := base_slug || '-' || left(replace(gen_random_uuid()::text, '-', ''), 8);
  end if;

  insert into public.organizations (name, slug, plan, created_by)
  values (
    trim(organization_name),
    candidate_slug,
    selected_plan,
    target_user_id
  )
  returning * into created_organization;

  insert into public.workspaces (organization_id, name, is_default)
  values (created_organization.id, 'Main workspace', true)
  returning * into created_workspace;

  insert into public.memberships (
    organization_id,
    workspace_id,
    user_id,
    role
  )
  values (
    created_organization.id,
    created_workspace.id,
    target_user_id,
    'admin'
  );

  return jsonb_build_object(
    'organization_id', created_organization.id,
    'workspace_id', created_workspace.id,
    'created', true
  );
end;
$$;

revoke all on function public.create_organization_for_user(
  uuid,
  text,
  text,
  public.practitioner_type,
  public.plan_tier
) from public, anon, authenticated;

grant execute on function public.create_organization_for_user(
  uuid,
  text,
  text,
  public.practitioner_type,
  public.plan_tier
) to service_role;
