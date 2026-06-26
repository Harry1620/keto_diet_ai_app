create table public.blood_marker_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  workspace_id uuid,
  client_id uuid references public.clients(id) on delete set null,
  report_hash text not null,
  markers jsonb not null default '{}'::jsonb,
  conditions text[] not null default '{}'::text[],
  validation jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id)
    on delete cascade
);

create index blood_marker_results_user_id_idx
  on public.blood_marker_results(user_id);
create index blood_marker_results_client_id_idx
  on public.blood_marker_results(client_id);
create index blood_marker_results_workspace_idx
  on public.blood_marker_results(organization_id, workspace_id);
create index blood_marker_results_markers_gin_idx
  on public.blood_marker_results using gin(markers);

create table public.generated_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  workspace_id uuid,
  client_id uuid references public.clients(id) on delete set null,
  marker_result_id uuid references public.blood_marker_results(id) on delete set null,
  profile jsonb not null default '{}'::jsonb,
  goal text not null check (goal in ('weight_loss', 'weight_gain', 'maintenance')),
  diet_type text not null check (
    diet_type in ('keto_vegetarian', 'keto_vegan', 'keto_non_vegetarian')
  ),
  non_veg_days text[] not null default '{}'::text[],
  targets jsonb not null default '{}'::jsonb,
  conditions text[] not null default '{}'::text[],
  plan jsonb not null default '[]'::jsonb,
  validation jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id)
    on delete cascade
);

create index generated_plans_user_id_idx on public.generated_plans(user_id);
create index generated_plans_client_id_idx on public.generated_plans(client_id);
create index generated_plans_workspace_idx
  on public.generated_plans(organization_id, workspace_id);
create index generated_plans_plan_gin_idx
  on public.generated_plans using gin(plan);

create table public.pdf_exports (
  id uuid primary key default gen_random_uuid(),
  generated_plan_id uuid not null references public.generated_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  workspace_id uuid,
  client_id uuid references public.clients(id) on delete set null,
  filename text not null,
  storage_bucket text not null default 'plan-exports',
  storage_path text,
  status text not null default 'pending' check (
    status in ('pending', 'generated', 'failed')
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, organization_id)
    references public.workspaces(id, organization_id)
    on delete cascade
);

create index pdf_exports_generated_plan_id_idx
  on public.pdf_exports(generated_plan_id);
create index pdf_exports_user_id_idx on public.pdf_exports(user_id);

create trigger generated_plans_set_updated_at
before update on public.generated_plans
for each row execute function public.set_updated_at();

alter table public.blood_marker_results enable row level security;
alter table public.generated_plans enable row level security;
alter table public.pdf_exports enable row level security;

create policy "Users can read accessible marker results"
on public.blood_marker_results for select
to authenticated
using (
  user_id = auth.uid()
  or (
    organization_id is not null
    and workspace_id is not null
    and public.can_access_workspace(organization_id, workspace_id)
  )
);

create policy "Users can read accessible generated plans"
on public.generated_plans for select
to authenticated
using (
  user_id = auth.uid()
  or (
    organization_id is not null
    and workspace_id is not null
    and public.can_access_workspace(organization_id, workspace_id)
  )
);

create policy "Users can read accessible PDF exports"
on public.pdf_exports for select
to authenticated
using (
  user_id = auth.uid()
  or (
    organization_id is not null
    and workspace_id is not null
    and public.can_access_workspace(organization_id, workspace_id)
  )
);

grant select on public.blood_marker_results,
  public.generated_plans,
  public.pdf_exports
to authenticated;

grant all on public.blood_marker_results,
  public.generated_plans,
  public.pdf_exports
to service_role;
