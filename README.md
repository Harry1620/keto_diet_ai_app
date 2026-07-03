# Nourish / Keto Diet AI Wellness Platform

## What This Is

Nourish is a multi-tenant wellness planning platform for practitioners and clients. It combines keto meal planning, blood-report-aware plan generation, client workflows, organization workspaces, knowledge ingestion, and supporting wellness modules.

The app is wellness support software. It is not a medical diagnosis, treatment, or emergency-care tool.

## Current Implementation

- Supabase authentication and account context.
- Organization onboarding with plan selection for testing.
- Multi-organization and multi-workspace office support.
- Client management with profile editing, office assignment, and practitioner assignment.
- Client invitation flow and team invitation flow.
- Personal meal planner with PDF blood report upload, marker extraction, 7-day meal plan generation, and PDF download.
- Practitioner Plan Studio for client-specific blood report analysis, marker confirmation, draft editing, recipe replacement, plan release, and private PDF export.
- Organization Knowledge Base with source upload/import, worker-backed ingestion, recipe validation, review queues, and knowledge mode settings.
- Mental wellness module with rule-based check-ins and non-diagnostic guidance.
- Sports beta module for goals and readiness scoring. This module is demo-backed in the MVP and may reset.

## Tech Stack

Frontend:

- React 19
- TypeScript
- Vite
- React Router
- Supabase browser client
- Plain CSS modules and global CSS

Backend:

- Node.js 18+
- Express
- TypeScript
- Supabase admin/auth clients
- Multer for uploads
- PDF parsing and PDF generation services

Database/Auth:

- Supabase authentication
- Supabase PostgreSQL migrations
- Row Level Security policies and role-aware backend checks

Deployment:

- Vercel for the frontend
- Render web service for the API
- Render worker for knowledge ingestion

## Local Setup

Use the detailed setup runbook in [docs/multi-tenant-knowledge-setup.md](docs/multi-tenant-knowledge-setup.md). The short version is:

1. Install frontend dependencies:

   ```powershell
   cd frontend
   npm install
   ```

2. Install backend dependencies:

   ```powershell
   cd ..\backend
   npm install
   ```

3. Copy environment templates and fill in real values:

   ```powershell
   cd ..
   Copy-Item backend/.env.example backend/.env
   Copy-Item frontend/.env.example frontend/.env.local
   ```

4. Apply Supabase migrations:

   ```powershell
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push --dry-run
   supabase db push
   ```

5. Optionally ingest the default keto knowledge library:

   ```powershell
   cd backend
   npm run ingest:knowledge:persist
   ```

6. Run the backend API, worker, and frontend in separate terminals:

   ```powershell
   cd backend
   npm run dev
   ```

   ```powershell
   cd backend
   npm run worker:knowledge
   ```

   ```powershell
   cd frontend
   npm run dev
   ```

Open `http://localhost:5173`.

## Verification

Frontend:

```powershell
cd frontend
npm run build
npm run lint
```

Backend:

```powershell
cd backend
npm run build
npm run lint
npm test
```

## Production Notes

- Configure Vercel frontend environment variables:
  - `VITE_API_URL`
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- Configure Render backend and worker environment variables from `backend/.env.example`.
- Keep `SUPABASE_SECRET_KEY` server-side only.
- Set Supabase Site URL and redirect URLs for `/auth/callback`.
- Set `FRONTEND_URL` and `FRONTEND_URLS` for CORS and invitation links.
- OpenAI or OpenRouter is optional. Without it, deterministic fallback behavior is used where available.
- Google Document AI is optional for scanned blood report OCR.
- Resend is optional for sending invitation emails. Invitation links can still be copied manually.

## Health And Privacy Disclaimer

This app handles health-adjacent data such as blood report markers, client profiles, generated plans, and plan exports. It provides wellness planning support only and is not a substitute for professional medical advice, diagnosis, or treatment.

Before public launch, review [docs/privacy-and-health-data-notes.md](docs/privacy-and-health-data-notes.md) and have production privacy/legal language reviewed by qualified counsel.

## Helpful Docs

- [Setup and knowledge ingestion](docs/multi-tenant-knowledge-setup.md)
- [Current tech stack](docs/current-tech-stack.md)
- [MVP release checklist](docs/mvp-release-checklist.md)
- [Privacy and health data notes](docs/privacy-and-health-data-notes.md)
