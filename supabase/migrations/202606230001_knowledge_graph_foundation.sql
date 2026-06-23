create table public.knowledge_notes (
  id uuid primary key default gen_random_uuid(),
  source_path text not null unique,
  content_hash text not null,
  note_type text,
  title text,
  frontmatter jsonb not null default '{}'::jsonb,
  body text not null default '',
  validation_errors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index knowledge_notes_note_type_idx on public.knowledge_notes(note_type);
create index knowledge_notes_frontmatter_gin_idx
  on public.knowledge_notes using gin(frontmatter);

create table public.knowledge_edges (
  id uuid primary key default gen_random_uuid(),
  source_note_id uuid not null references public.knowledge_notes(id) on delete cascade,
  target_title text not null,
  edge_type text not null default 'wikilink',
  created_at timestamptz not null default now(),
  unique (source_note_id, target_title, edge_type)
);

create index knowledge_edges_source_note_id_idx
  on public.knowledge_edges(source_note_id);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  knowledge_note_id uuid not null unique references public.knowledge_notes(id) on delete cascade,
  title text not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snack', 'dinner')),
  diet text[] not null default '{}'::text[],
  supports text[] not null default '{}'::text[],
  conditions text[] not null default '{}'::text[],
  protein numeric(8,2) not null,
  fat numeric(8,2) not null,
  net_carbs numeric(8,2) not null check (net_carbs <= 12),
  calories numeric(8,2) not null,
  fiber numeric(8,2),
  vegetarian boolean not null,
  vegan boolean not null,
  non_veg boolean not null,
  contains_dairy boolean not null default false,
  contains_eggs boolean not null default false,
  contains_meat boolean not null default false,
  contains_seafood boolean not null default false,
  keto_safe boolean not null default true,
  servings numeric(8,2),
  prep_minutes integer,
  cook_minutes integer,
  source_path text not null unique,
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipes_meal_type_idx on public.recipes(meal_type);
create index recipes_diet_gin_idx on public.recipes using gin(diet);
create index recipes_supports_gin_idx on public.recipes using gin(supports);
create index recipes_conditions_gin_idx on public.recipes using gin(conditions);

create table public.recipe_validation_failures (
  id uuid primary key default gen_random_uuid(),
  knowledge_note_id uuid references public.knowledge_notes(id) on delete cascade,
  source_path text not null unique,
  title text,
  errors jsonb not null default '[]'::jsonb,
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger knowledge_notes_set_updated_at
before update on public.knowledge_notes
for each row execute function public.set_updated_at();

create trigger recipes_set_updated_at
before update on public.recipes
for each row execute function public.set_updated_at();

create trigger recipe_validation_failures_set_updated_at
before update on public.recipe_validation_failures
for each row execute function public.set_updated_at();

alter table public.knowledge_notes enable row level security;
alter table public.knowledge_edges enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_validation_failures enable row level security;

create policy "Authenticated users can read knowledge notes"
on public.knowledge_notes for select
to authenticated
using (true);

create policy "Authenticated users can read knowledge edges"
on public.knowledge_edges for select
to authenticated
using (true);

create policy "Authenticated users can read recipes"
on public.recipes for select
to authenticated
using (true);

create policy "Authenticated users can read recipe validation failures"
on public.recipe_validation_failures for select
to authenticated
using (true);

grant select on public.knowledge_notes,
  public.knowledge_edges,
  public.recipes,
  public.recipe_validation_failures
to authenticated;

grant all on public.knowledge_notes,
  public.knowledge_edges,
  public.recipes,
  public.recipe_validation_failures
to service_role;
