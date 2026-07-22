do $$
begin
  create type public.plan_variant as enum ('vault', 'ai');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.plan_generation_status as enum ('generating', 'ready', 'failed');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.recipe_origin as enum ('vault', 'ai_generated');
exception when duplicate_object then null;
end $$;

alter table public.generated_plans
  add column if not exists generation_group_id uuid,
  add column if not exists plan_variant public.plan_variant not null default 'vault',
  add column if not exists generation_status public.plan_generation_status not null default 'ready',
  add column if not exists generation_metadata jsonb not null default '{}'::jsonb,
  add column if not exists selected_for_release boolean not null default false;

update public.generated_plans
set generation_group_id = coalesce(parent_plan_id, id)
where generation_group_id is null;

alter table public.generated_plans
  alter column generation_group_id set default gen_random_uuid(),
  alter column generation_group_id set not null;

create unique index if not exists generated_plans_group_variant_version_key
  on public.generated_plans(generation_group_id, plan_variant, version);
create unique index if not exists generated_plans_one_selected_per_group_key
  on public.generated_plans(generation_group_id)
  where selected_for_release;
create index if not exists generated_plans_group_idx
  on public.generated_plans(generation_group_id, plan_variant, created_at desc);

alter table public.recipes
  add column if not exists origin public.recipe_origin not null default 'vault',
  add column if not exists generation_group_id uuid,
  add column if not exists created_by uuid references public.profiles(id) on delete set null;

create index if not exists recipes_ai_drafts_idx
  on public.recipes(organization_id, origin, publication_status, created_at desc);

create table if not exists public.ai_recipe_review_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  actor_user_id uuid not null references public.profiles(id) on delete restrict,
  event_type text not null check (event_type in ('edited', 'published', 'rejected')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ai_recipe_review_events_recipe_idx
  on public.ai_recipe_review_events(recipe_id, created_at desc);

alter table public.blood_marker_results
  add column if not exists blood_report_id uuid;

create table if not exists public.blood_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  workspace_id uuid,
  client_id uuid references public.clients(id) on delete set null,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  storage_bucket text not null default 'blood-reports',
  storage_path text not null,
  original_filename text not null,
  mime_type text not null default 'application/pdf',
  byte_size bigint not null,
  report_hash text not null,
  extraction_status text not null default 'completed'
    check (extraction_status in ('pending', 'completed', 'needs_confirmation', 'failed')),
  extraction_validation jsonb not null default '{}'::jsonb,
  retention_until timestamptz not null default (now() + interval '365 days'),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id) on delete cascade
);

alter table public.blood_marker_results
  drop constraint if exists blood_marker_results_blood_report_id_fkey,
  add constraint blood_marker_results_blood_report_id_fkey
    foreign key (blood_report_id) references public.blood_reports(id) on delete set null;

create index if not exists blood_reports_context_idx
  on public.blood_reports(organization_id, workspace_id, client_id, created_at desc);

create table if not exists public.organization_vault_files (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source_id uuid references public.knowledge_sources(id) on delete set null,
  knowledge_note_id uuid references public.knowledge_notes(id) on delete cascade,
  storage_bucket text not null default 'organization-vaults',
  storage_path text not null,
  category text not null,
  title text not null,
  content_hash text not null,
  publication_status public.knowledge_publication_status not null default 'draft',
  version integer not null default 1,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(organization_id, storage_path)
);

create index if not exists organization_vault_files_org_status_idx
  on public.organization_vault_files(organization_id, publication_status, category);

alter table public.blood_reports enable row level security;
alter table public.organization_vault_files enable row level security;
alter table public.ai_recipe_review_events enable row level security;

drop policy if exists "Users can read authorized generated plans"
  on public.generated_plans;
drop policy if exists "Users can read authorized PDF exports"
  on public.pdf_exports;
drop policy if exists "Users can read authorized plan events"
  on public.plan_events;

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
        select 1 from public.clients
        where clients.id = generated_plans.client_id
          and clients.user_id = auth.uid()
      )
      or (status = 'released' and selected_for_release)
    )
  )
);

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
          and public.can_access_client(plan.organization_id, plan.client_id)
          and (
            not exists (
              select 1 from public.clients
              where clients.id = plan.client_id
                and clients.user_id = auth.uid()
            )
            or (plan.status = 'released' and plan.selected_for_release)
          )
        )
      )
  )
);

create policy "Users can read authorized plan events"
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
          and public.can_access_client(plan.organization_id, plan.client_id)
          and (
            not exists (
              select 1 from public.clients
              where clients.id = plan.client_id
                and clients.user_id = auth.uid()
            )
            or (plan.status = 'released' and plan.selected_for_release)
          )
        )
      )
  )
);

create policy "Authorized members read blood reports"
on public.blood_reports for select to authenticated
using (
  uploaded_by = auth.uid()
  or exists (
    select 1 from public.clients
    where clients.id = blood_reports.client_id
      and clients.user_id = auth.uid()
  )
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
);

create policy "Knowledge managers read vault files"
on public.organization_vault_files for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Knowledge managers read AI recipe review events"
on public.ai_recipe_review_events for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

insert into storage.buckets (id, name, public)
values
  ('organization-vaults', 'organization-vaults', false),
  ('blood-reports', 'blood-reports', false)
on conflict (id) do update set public = false;

grant select on public.blood_reports, public.organization_vault_files,
  public.ai_recipe_review_events to authenticated;
grant all on public.blood_reports, public.organization_vault_files,
  public.ai_recipe_review_events to service_role;
