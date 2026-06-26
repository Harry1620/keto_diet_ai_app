alter table public.ingestion_jobs
  add column if not exists usage_metadata jsonb not null default '{}'::jsonb;

alter table public.recipe_validation_failures
  add column if not exists candidate jsonb not null default '{}'::jsonb,
  add column if not exists resolved_at timestamptz,
  add column if not exists resolved_by uuid references public.profiles(id)
    on delete set null;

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
  select
    public.has_organization_role(
      target_organization_id,
      array['owner', 'admin']::public.organization_role[]
    )
    or exists (
      select 1
      from public.clients
      join public.organization_memberships membership
        on membership.organization_id = clients.organization_id
       and membership.user_id = auth.uid()
       and membership.role = 'practitioner'
      where clients.id = target_client_id
        and clients.organization_id = target_organization_id
        and clients.assigned_practitioner_id = auth.uid()
    )
    or exists (
      select 1
      from public.clients
      where clients.id = target_client_id
        and clients.organization_id = target_organization_id
        and clients.user_id = auth.uid()
    );
$$;

drop policy if exists "Users can read authorized marker results"
  on public.blood_marker_results;
drop policy if exists "Users can read authorized generated plans"
  on public.generated_plans;
drop policy if exists "Users can read authorized PDF exports"
  on public.pdf_exports;
drop policy if exists "Users can read authorized plan events"
  on public.plan_events;

create policy "Users can read authorized marker results"
on public.blood_marker_results for select to authenticated
using (
  (organization_id is null and user_id = auth.uid())
  or (
    organization_id is not null
    and client_id is not null
    and public.can_access_client(organization_id, client_id)
  )
);

create policy "Users can read authorized generated plans"
on public.generated_plans for select to authenticated
using (
  (organization_id is null and user_id = auth.uid())
  or (
    organization_id is not null
    and client_id is not null
    and public.can_access_client(organization_id, client_id)
    and (
      not exists (
        select 1
        from public.clients
        where clients.id = generated_plans.client_id
          and clients.user_id = auth.uid()
      )
      or status = 'released'
    )
  )
);

create policy "Users can read authorized PDF exports"
on public.pdf_exports for select to authenticated
using (
  exists (
    select 1
    from public.generated_plans plan
    where plan.id = pdf_exports.generated_plan_id
      and (
        (plan.organization_id is null and plan.user_id = auth.uid())
        or (
          plan.organization_id is not null
          and plan.client_id is not null
          and public.can_access_client(plan.organization_id, plan.client_id)
          and (
            not exists (
              select 1
              from public.clients
              where clients.id = plan.client_id
                and clients.user_id = auth.uid()
            )
            or plan.status = 'released'
          )
        )
      )
  )
);

create policy "Users can read authorized plan events"
on public.plan_events for select to authenticated
using (
  exists (
    select 1
    from public.generated_plans plan
    where plan.id = plan_events.generated_plan_id
      and (
        (plan.organization_id is null and plan.user_id = auth.uid())
        or (
          plan.organization_id is not null
          and plan.client_id is not null
          and public.can_access_client(plan.organization_id, plan.client_id)
          and (
            not exists (
              select 1
              from public.clients
              where clients.id = plan.client_id
                and clients.user_id = auth.uid()
            )
            or plan.status = 'released'
          )
        )
      )
  )
);

grant execute on function public.can_access_client(uuid, uuid)
  to authenticated;
