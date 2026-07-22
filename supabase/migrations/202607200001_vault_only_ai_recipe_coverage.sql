do $$
begin
  create type public.ai_recipe_generation_job_status as enum (
    'queued',
    'processing',
    'completed',
    'failed'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.ai_recipe_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  diet_type text not null check (
    diet_type in ('keto_vegetarian', 'keto_vegan', 'keto_non_vegetarian')
  ),
  minimum_per_meal_type integer not null default 4
    check (minimum_per_meal_type between 1 and 4),
  coverage_snapshot jsonb not null default '{}'::jsonb,
  generated_recipe_ids uuid[] not null default '{}'::uuid[],
  status public.ai_recipe_generation_job_status not null default 'queued',
  attempt_count integer not null default 0,
  max_attempts integer not null default 3,
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  claude_model text,
  usage jsonb not null default '{}'::jsonb,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_recipe_generation_jobs_claim_idx
  on public.ai_recipe_generation_jobs(status, available_at, created_at);
create index if not exists ai_recipe_generation_jobs_org_idx
  on public.ai_recipe_generation_jobs(organization_id, created_at desc);

drop trigger if exists ai_recipe_generation_jobs_set_updated_at
  on public.ai_recipe_generation_jobs;
create trigger ai_recipe_generation_jobs_set_updated_at
before update on public.ai_recipe_generation_jobs
for each row execute function public.set_updated_at();

alter table public.ai_recipe_generation_jobs enable row level security;

create policy "Knowledge managers read AI recipe generation jobs"
on public.ai_recipe_generation_jobs for select to authenticated
using (
  public.has_organization_role(
    organization_id,
    array['owner', 'admin', 'practitioner']::public.organization_role[]
  )
);

create or replace function public.claim_ai_recipe_generation_job(worker_name text)
returns public.ai_recipe_generation_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.ai_recipe_generation_jobs;
begin
  select *
  into claimed
  from public.ai_recipe_generation_jobs
  where status = 'queued'
    and available_at <= now()
    and attempt_count < max_attempts
  order by created_at
  for update skip locked
  limit 1;

  if not found then
    return null;
  end if;

  update public.ai_recipe_generation_jobs
  set
    status = 'processing',
    attempt_count = attempt_count + 1,
    locked_at = now(),
    locked_by = worker_name,
    started_at = coalesce(started_at, now()),
    error_message = null
  where id = claimed.id
  returning * into claimed;

  return claimed;
end;
$$;

grant select on public.ai_recipe_generation_jobs to authenticated;
grant all on public.ai_recipe_generation_jobs to service_role;
revoke all on function public.claim_ai_recipe_generation_job(text)
  from public, anon, authenticated;
grant execute on function public.claim_ai_recipe_generation_job(text)
  to service_role;
