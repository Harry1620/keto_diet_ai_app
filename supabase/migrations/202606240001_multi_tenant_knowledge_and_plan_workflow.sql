create type public.knowledge_mode as enum ('default_only', 'custom_plus_default', 'custom_only');
create type public.knowledge_source_type as enum (
  'website',
  'article',
  'youtube_video',
  'youtube_channel',
  'pdf',
  'docx',
  'recipe_book'
);
create type public.knowledge_source_status as enum (
  'queued',
  'processing',
  'ready',
  'partial',
  'failed',
  'deleted'
);
create type public.knowledge_publication_status as enum (
  'draft',
  'published',
  'quarantined',
  'archived'
);
create type public.ingestion_job_status as enum (
  'queued',
  'processing',
  'completed',
  'failed',
  'cancelled'
);
create type public.generated_plan_status as enum (
  'generating',
  'draft',
  'released',
  'superseded'
);

alter table public.organizations
  add column knowledge_mode public.knowledge_mode not null default 'custom_plus_default';

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  source_type public.knowledge_source_type not null,
  name text not null,
  source_url text,
  storage_bucket text,
  storage_path text,
  mime_type text,
  original_filename text,
  byte_size bigint,
  status public.knowledge_source_status not null default 'queued',
  crawl_config jsonb not null default '{}'::jsonb,
  extraction_metadata jsonb not null default '{}'::jsonb,
  error_message text,
  last_ingested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source_url is not null or storage_path is not null)
);

create index knowledge_sources_organization_status_idx
  on public.knowledge_sources(organization_id, status);

create table public.ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  source_id uuid not null references public.knowledge_sources(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  status public.ingestion_job_status not null default 'queued',
  attempt_count integer not null default 0,
  max_attempts integer not null default 3,
  progress integer not null default 0 check (progress between 0 and 100),
  stage text not null default 'queued',
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ingestion_jobs_claim_idx
  on public.ingestion_jobs(status, available_at, created_at);
create index ingestion_jobs_organization_idx
  on public.ingestion_jobs(organization_id, created_at desc);

create table public.ingestion_job_events (
  id bigint generated always as identity primary key,
  job_id uuid not null references public.ingestion_jobs(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  level text not null check (level in ('info', 'warning', 'error')),
  stage text not null,
  message text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index ingestion_job_events_job_idx
  on public.ingestion_job_events(job_id, created_at);

alter table public.knowledge_notes
  drop constraint knowledge_notes_source_path_key,
  add column organization_id uuid references public.organizations(id) on delete cascade,
  add column source_id uuid references public.knowledge_sources(id) on delete cascade,
  add column publication_status public.knowledge_publication_status not null default 'published',
  add column extraction_confidence numeric(4,3),
  add column provenance jsonb not null default '{}'::jsonb;

create unique index knowledge_notes_tenant_source_path_key
  on public.knowledge_notes (organization_id, source_path) nulls not distinct;
create index knowledge_notes_organization_publication_idx
  on public.knowledge_notes(organization_id, publication_status, note_type);

alter table public.knowledge_edges
  add column organization_id uuid references public.organizations(id) on delete cascade;

update public.knowledge_edges edge
set organization_id = note.organization_id
from public.knowledge_notes note
where note.id = edge.source_note_id;

create index knowledge_edges_organization_idx
  on public.knowledge_edges(organization_id);

alter table public.recipes
  drop constraint recipes_knowledge_note_id_key,
  drop constraint recipes_source_path_key,
  add column organization_id uuid references public.organizations(id) on delete cascade,
  add column source_id uuid references public.knowledge_sources(id) on delete cascade,
  add column publication_status public.knowledge_publication_status not null default 'published',
  add column extraction_confidence numeric(4,3),
  add column foods text[] not null default '{}'::text[],
  add column ingredients jsonb not null default '[]'::jsonb,
  add column instructions jsonb not null default '[]'::jsonb,
  add column portion_text text,
  add column provenance jsonb not null default '{}'::jsonb;

create index recipes_knowledge_note_id_idx on public.recipes(knowledge_note_id);
create unique index recipes_tenant_source_path_key
  on public.recipes (organization_id, source_path) nulls not distinct;
create index recipes_tenant_retrieval_idx
  on public.recipes(organization_id, publication_status, meal_type, keto_safe);

alter table public.recipe_validation_failures
  drop constraint recipe_validation_failures_source_path_key,
  add column organization_id uuid references public.organizations(id) on delete cascade,
  add column source_id uuid references public.knowledge_sources(id) on delete cascade;

create unique index recipe_failures_tenant_source_path_key
  on public.recipe_validation_failures (organization_id, source_path) nulls not distinct;

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  note_id uuid not null references public.knowledge_notes(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  token_count integer,
  embedding jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(note_id, chunk_index)
);

create index knowledge_chunks_organization_idx
  on public.knowledge_chunks(organization_id, note_id);

alter table public.generated_plans
  add column status public.generated_plan_status not null default 'draft',
  add column version integer not null default 1,
  add column parent_plan_id uuid references public.generated_plans(id) on delete set null,
  add column recommendations text not null default '',
  add column recommended_foods text[] not null default '{}'::text[],
  add column foods_to_avoid text[] not null default '{}'::text[],
  add column override_reason text,
  add column released_at timestamptz,
  add column released_by uuid references public.profiles(id) on delete set null,
  add column updated_by uuid references public.profiles(id) on delete set null;

create unique index generated_plans_version_key
  on public.generated_plans(
    coalesce(parent_plan_id, id),
    version
  );
create index generated_plans_client_status_idx
  on public.generated_plans(client_id, status, created_at desc);

create table public.plan_events (
  id bigint generated always as identity primary key,
  generated_plan_id uuid not null references public.generated_plans(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  actor_user_id uuid not null references public.profiles(id) on delete restrict,
  event_type text not null check (
    event_type in (
      'generated',
      'edited',
      'regenerated',
      'override_recorded',
      'released',
      'superseded',
      'saved_as_recipe'
    )
  ),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index plan_events_plan_idx
  on public.plan_events(generated_plan_id, created_at);

create trigger knowledge_sources_set_updated_at
before update on public.knowledge_sources
for each row execute function public.set_updated_at();

create trigger ingestion_jobs_set_updated_at
before update on public.ingestion_jobs
for each row execute function public.set_updated_at();

alter table public.knowledge_sources enable row level security;
alter table public.ingestion_jobs enable row level security;
alter table public.ingestion_job_events enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.plan_events enable row level security;

drop policy if exists "Authenticated users can read knowledge notes" on public.knowledge_notes;
drop policy if exists "Authenticated users can read knowledge edges" on public.knowledge_edges;
drop policy if exists "Authenticated users can read recipes" on public.recipes;
drop policy if exists "Authenticated users can read recipe validation failures" on public.recipe_validation_failures;

create policy "Practitioners can read tenant knowledge sources"
on public.knowledge_sources for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Owners admins and practitioners manage tenant knowledge sources"
on public.knowledge_sources for all to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
)
with check (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
  and created_by = auth.uid()
);

create policy "Practitioners can read tenant ingestion jobs"
on public.ingestion_jobs for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Practitioners can read tenant ingestion events"
on public.ingestion_job_events for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Members can read published tenant and default notes"
on public.knowledge_notes for select to authenticated
using (
  (organization_id is null and publication_status = 'published')
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
);

create policy "Members can read tenant and default edges"
on public.knowledge_edges for select to authenticated
using (
  organization_id is null
  or public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Authenticated users can read published eligible recipes"
on public.recipes for select to authenticated
using (
  publication_status = 'published'
  and (
    organization_id is null
    or public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
);

create policy "Practitioners can read tenant recipe failures"
on public.recipe_validation_failures for select to authenticated
using (
  organization_id is not null
  and public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Practitioners can read tenant knowledge chunks"
on public.knowledge_chunks for select to authenticated
using (
  organization_id is null
  or public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create policy "Users can read authorized plan events"
on public.plan_events for select to authenticated
using (
  actor_user_id = auth.uid()
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
  or exists (
    select 1
    from public.clients
    where clients.id = plan_events.client_id
      and clients.user_id = auth.uid()
  )
);

drop policy if exists "Users can read accessible marker results" on public.blood_marker_results;
drop policy if exists "Users can read accessible generated plans" on public.generated_plans;
drop policy if exists "Users can read accessible PDF exports" on public.pdf_exports;

create policy "Users can read authorized marker results"
on public.blood_marker_results for select to authenticated
using (
  (organization_id is null and user_id = auth.uid())
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
  or exists (
    select 1 from public.clients
    where clients.id = blood_marker_results.client_id
      and clients.user_id = auth.uid()
  )
);

create policy "Users can read authorized generated plans"
on public.generated_plans for select to authenticated
using (
  user_id = auth.uid()
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
  or (
    status = 'released'
    and exists (
      select 1 from public.clients
      where clients.id = generated_plans.client_id
        and clients.user_id = auth.uid()
    )
  )
);

create policy "Users can read authorized PDF exports"
on public.pdf_exports for select to authenticated
using (
  user_id = auth.uid()
  or (
    organization_id is not null
    and public.has_organization_role(
      organization_id,
      array['owner', 'admin', 'practitioner']::public.organization_role[]
    )
  )
  or exists (
    select 1
    from public.generated_plans plan
    join public.clients client on client.id = plan.client_id
    where plan.id = pdf_exports.generated_plan_id
      and plan.status = 'released'
      and client.user_id = auth.uid()
  )
);

create or replace function public.claim_ingestion_job(worker_name text)
returns public.ingestion_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.ingestion_jobs;
begin
  select *
  into claimed
  from public.ingestion_jobs
  where status = 'queued'
    and available_at <= now()
    and attempt_count < max_attempts
  order by created_at
  for update skip locked
  limit 1;

  if not found then
    return null;
  end if;

  update public.ingestion_jobs
  set
    status = 'processing',
    attempt_count = attempt_count + 1,
    locked_at = now(),
    locked_by = worker_name,
    started_at = coalesce(started_at, now()),
    stage = 'starting'
  where id = claimed.id
  returning * into claimed;

  return claimed;
end;
$$;

insert into storage.buckets (id, name, public)
values
  ('knowledge-sources', 'knowledge-sources', false),
  ('plan-exports', 'plan-exports', false)
on conflict (id) do update set public = false;

grant select on public.knowledge_sources,
  public.ingestion_jobs,
  public.ingestion_job_events,
  public.knowledge_chunks,
  public.plan_events
to authenticated;

grant all on public.knowledge_sources,
  public.ingestion_jobs,
  public.ingestion_job_events,
  public.knowledge_chunks,
  public.plan_events
to service_role;

revoke all on function public.claim_ingestion_job(text) from public, anon, authenticated;
grant execute on function public.claim_ingestion_job(text) to service_role;
