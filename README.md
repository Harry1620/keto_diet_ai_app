# Nourish

Nourish is a public wellness app with three standalone modules:

- Meal Planner builds a seven-day keto plan from a blood report and profile.
- Mental Wellness offers guided exercises and a rule-based weekly check-in.
- Sports tracks goals and produces a weekly readiness score.

No account, tenant, client, organization, or database setup is required. Planner requests are processed in memory and return the generated plan directly. Uploaded reports and plans are not stored.

This app provides wellness support, not medical diagnosis, treatment, or emergency care.

## Stack

- Frontend: React 19, TypeScript, Vite, React Router, and plain CSS
- Backend: Node.js, Express, TypeScript, Multer, and `pdf-parse`
- Data: bundled validated recipe Markdown; request-local mental and sports state
- Hosting: Vercel for the frontend and Render for the API

## Local development

Requirements: Node.js 18 or newer and pnpm 10.

```bash
cd backend
pnpm install
cp .env.example .env
pnpm dev
```

In another terminal:

```bash
cd frontend
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:5173`. The frontend calls `http://localhost:8000` by default in development.

Only `VITE_API_URL` is needed by the frontend. The backend needs no external service for normal operation. Planner reports must contain selectable text.

## Public routes

Frontend: `/`, `/planner`, `/mental`, and `/athlete`. Every other path redirects to Home.

Backend: `/health`, `/api/planner`, `/api/mental`, and `/api/sports`. No endpoint requires an authorization header.

The planner accepts `POST /api/planner/analyze-keto` as multipart form data and returns its seven-day plan inline. See [backend/README.md](backend/README.md) for the request contract.

## Verification

```bash
cd frontend
pnpm lint
pnpm build

cd ../backend
pnpm lint
pnpm test
pnpm build
```

Validated meal recipes live in `backend/fixtures/obsidian-vault/Recipes`. Check their coverage with `pnpm validate:recipes` from `backend/`.

## Deployment

- Root `vercel.json` builds the frontend and rewrites SPA routes to `index.html`.
- `render.yaml` runs the single public backend web service and checks `/health`.
- Set `VITE_API_URL` in Vercel and `FRONTEND_URLS` in Render.

No database migration or worker process is part of this stripped application.
