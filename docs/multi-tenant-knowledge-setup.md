# Keto AI Connection and Setup Instructions

This runbook connects a fresh local checkout to Supabase, applies the tenant-safe database migrations, loads the default keto knowledge library, and starts the API, worker, and frontend.

## Current State Assumptions

- Code and dependencies are installed.
- Supabase CLI is available.
- `backend/.env` does not exist yet.
- `frontend/.env.local` does not exist yet.
- Database migrations from this workspace have not been applied to the target Supabase project.

If your Supabase client and tenant architecture already exists, skip project creation and use the existing project URL, publishable key, secret key, and project reference.

## 1. Create or Connect Supabase

Create a project at <https://supabase.com/dashboard>, or open the existing connected project.

Open **Project Settings -> API Keys** and collect:

- Project URL
- Publishable key
- Secret key

Never put the secret key in frontend files. Supabase secret and service-role keys bypass RLS and must stay server-side.

Create the environment files from the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

`backend/.env.example` includes optional integrations for AI extraction, OCR, YouTube, and invitation email delivery. Copy it to `backend/.env` and replace placeholders locally. Do not commit real secrets.

Set `backend/.env`:

```env
PORT=8000
FRONTEND_URL=http://localhost:5173
FRONTEND_URLS=http://localhost:5173

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SECRET_KEY

KNOWLEDGE_WORKER_CONCURRENCY=4
KNOWLEDGE_WORKER_POLL_MS=3000
```

Set `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

## 2. Apply Database Migrations

From the repository root:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --dry-run
supabase db push
```

The project reference is the subdomain before `.supabase.co`.

All migrations must apply in filename order:

```text
202606090001_b2b_foundation.sql
202606090002_organization_onboarding.sql
202606090003_multi_organization_tenancy.sql
202606110001_client_invitations.sql
202606230001_knowledge_graph_foundation.sql
202606230002_planner_persistence.sql
202606240001_multi_tenant_knowledge_and_plan_workflow.sql
202606250001_harden_plan_access_and_ingestion_metadata.sql
202606300001_enterprise_multi_tenant_architecture.sql
202607010001_fix_organization_creation_rpc.sql
```

If you previously pasted part of a migration into the Supabase SQL editor and it failed midway, do not rerun blindly if Supabase reports existing types, tables, indexes, or columns. Either reset the database in a disposable project or continue carefully from the failed statement.

## 3. Configure Supabase Authentication

In **Authentication -> URL Configuration**, set:

```text
Site URL: http://localhost:5173
Redirect URL: http://localhost:5173/auth/callback
```

For production, also add:

```text
https://YOUR_FRONTEND_DOMAIN/auth/callback
```

Supabase auth redirects only succeed for configured URLs.

## 4. Load the Default Keto Library

After migrations succeed:

```powershell
cd backend
npm run ingest:knowledge:persist
```

Expected fixture result:

```text
24 notes
20 recipes
19 valid recipes
1 intentionally invalid recipe
persisted: true
```

The external Obsidian vault is optional. Without `OBSIDIAN_VAULT_PATH`, the included fixture at `backend/fixtures/obsidian-vault` is used.

## 5. Connect OpenAI

Create an API key at <https://platform.openai.com/api-keys> and ensure API billing is enabled.

Add to `backend/.env`:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=YOUR_OPENAI_KEY
OPENAI_MODEL=gpt-5-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
```

This enables:

- Knowledge classification
- Summaries
- Recipe extraction
- Embeddings

Without this key, uploads can still receive deterministic fallback summaries, but automated recipe extraction is limited.

### OpenRouter Alternative

OpenRouter can be used for the automated upload extraction pipeline instead of direct OpenAI calls.

Add to `backend/.env`:

```env
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=YOUR_OPENROUTER_KEY
OPENROUTER_MODEL=google/gemini-2.5-flash
OPENROUTER_EMBEDDING_MODEL=openai/text-embedding-3-small
OPENROUTER_SITE_URL=http://localhost:5173
OPENROUTER_APP_NAME=Keto Diet AI
```

For production, set `OPENROUTER_SITE_URL` to the deployed frontend URL. If no AI key is configured, the worker keeps using deterministic fallback behavior.

## 6. Optional Integrations

### YouTube Channels

Enable **YouTube Data API v3**, create an API key, then set:

```env
YOUTUBE_API_KEY=YOUR_KEY
```

Exact video transcripts can work without this key. Channel discovery requires it.

### Optional Scanned Blood Report OCR

Google Document AI is optional. Leave it unconfigured for normal local setup.
Selectable-text PDFs work without this. Configure OCR later if you want more
reliable scanned or image-only PDF extraction.

1. Enable billing and the Document AI API.
2. Create an OCR processor.
3. Create a service account and JSON key.
4. Configure local credentials:

```env
# GOOGLE_DOCUMENT_AI_PROJECT_ID=YOUR_PROJECT_ID
# GOOGLE_DOCUMENT_AI_LOCATION=us
# GOOGLE_DOCUMENT_AI_PROCESSOR_ID=YOUR_PROCESSOR_ID
# GOOGLE_APPLICATION_CREDENTIALS=C:\secure\document-ai-key.json
```

Use `GOOGLE_SERVICE_ACCOUNT_JSON` instead when deploying to Render.

### Invitation Emails

Create a sending-only Resend key and verify a domain:

```env
RESEND_API_KEY=re_...
INVITATION_FROM_EMAIL=Keto AI <invites@your-domain.com>
```

## 7. Run Locally

Open three PowerShell terminals.

Terminal 1:

```powershell
cd backend
npm run dev
```

Terminal 2:

```powershell
cd backend
npm run worker:knowledge
```

Terminal 3:

```powershell
cd frontend
npm run dev
```

Open <http://localhost:5173>.

## 8. Verify the Complete Workflow

1. Register a dietitian.
2. Create an organization.
3. Create or invite a patient.
4. Open **Organization Settings -> Manage knowledge base**.
5. Upload a PDF or DOCX, or add an article URL.
6. Confirm the worker changes the source to `ready` or `partial`.
7. Review quarantined recipes.
8. Open patient -> **Care plans**.
9. Upload a blood report and confirm extracted markers if requested.
10. Generate, edit, replace meals, save a version, and release it.
11. Download the private PDF.
12. Sign in as the patient and verify draft plans remain hidden.

## 9. Production Deployment

- Deploy the backend API and worker using `render.yaml`.
- Enter every `sync: false` environment variable in Render manually.
- Deploy the frontend to Vercel and set:
  - `VITE_API_URL`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- Update:
  - `FRONTEND_URL`
  - `FRONTEND_URLS`
  - Supabase Site URL
  - Supabase redirect URLs
- Use a non-free backend instance if the five-second response target matters because free instances can cold-start.

Render keeps secrets in environment variables. `render.yaml` intentionally contains only secret names, not secret values.

