# Database Creation Pipeline Automation

This project uses Supabase migrations as the source of truth for database creation. The automation wrapper is:

```powershell
scripts/supabase-db-pipeline.ps1
```

It validates environment files, checks migration naming/order, optionally links a Supabase project, runs a migration dry-run, applies migrations only when explicitly requested, and can optionally ingest the default knowledge library.

## Prerequisites

- Supabase CLI installed and logged in for `DryRun` and `Push` modes.
- Node.js and npm installed if using `-IngestKnowledge`.
- `backend/.env` created from `backend/.env.example`.
- `frontend/.env.local` created from `frontend/.env.example`.
- Real Supabase values filled in. Placeholder values intentionally fail validation.

## Modes

### Validate Local Setup

No Supabase CLI or remote database access is required.

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode Validate
```

This checks:

- migration folder exists,
- migration filenames use timestamp order,
- required backend Supabase env values exist,
- required frontend Supabase env values exist,
- obvious placeholder values are not still present.

### Dry-Run Remote Migrations

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode DryRun -ProjectRef YOUR_PROJECT_REF
```

This runs:

```powershell
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --dry-run
```

Use `-SkipLink` if the repo is already linked:

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode DryRun -SkipLink
```

### Apply Migrations

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode Push -ProjectRef YOUR_PROJECT_REF
```

This runs dry-run first, then applies migrations with:

```powershell
supabase db push
```

### Apply Migrations and Ingest Default Knowledge

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode Push -ProjectRef YOUR_PROJECT_REF -IngestKnowledge
```

For organization-scoped ingestion:

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode Push -ProjectRef YOUR_PROJECT_REF -IngestKnowledge -OrganizationId YOUR_ORG_ID
```

## Safety Rules

- `Validate` is the default mode.
- `Push` is the only mode that applies remote database changes.
- `Push` always runs `supabase db push --dry-run` first.
- Secrets stay in local env files or CI secrets; never commit them.
- Do not use this against production until the dry-run output has been reviewed.

## CI Usage

For CI, run the script in `DryRun` mode against a disposable or staging Supabase project. Provide these as CI secrets:

- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_PROJECT_REF`
- backend env values required by `backend/.env`
- frontend env values required by `frontend/.env.local`

The CI job should create env files from templates, inject secrets, then run:

```powershell
.\scripts\supabase-db-pipeline.ps1 -Mode DryRun -ProjectRef $env:SUPABASE_PROJECT_REF
```
