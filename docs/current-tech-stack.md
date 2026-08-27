# Current technical stack

Nourish is a two-package public wellness application.

## Frontend

- React 19 and React DOM 19
- TypeScript 5.9
- Vite
- React Router 7
- Lucide icons and plain CSS
- Vercel Analytics

The browser entry mounts only Home, Meal Planner, Mental Wellness, and Sports. Theme state is the only shared React context. API requests do not add identity, authorization, organization, workspace, or client headers.

## Backend

- Node.js 18+
- Express 4 and TypeScript
- Multer for one in-memory PDF upload
- `pdf-parse` for selectable text
- Vitest and ESLint

The API mounts only `/health`, `/api/planner`, `/api/mental`, and `/api/sports`. The planner parses selectable-text PDFs, loads validated recipe Markdown from the bundled fixtures, and generates the result in memory.

## State and privacy

- Meal planner reports and results are request-local and are not stored.
- Mental insights are calculated per request.
- Sports uses in-memory MVP state with browser local-storage fallback and may reset.
- There is no authentication, relational database, tenant data model, migration pipeline, or background worker.

## Deployment

- Vercel builds `frontend/` and serves SPA routes.
- Render builds `backend/` as one web service.
- `VITE_API_URL` connects the frontend to the API.
- `FRONTEND_URLS` configures backend CORS.
