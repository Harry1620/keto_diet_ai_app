# Nourish public API

The Express API serves health, standalone meal planning, mental wellness, and sports. It has no authentication or database dependency.

## Run locally

```bash
pnpm install
cp .env.example .env
pnpm dev
```

The server listens on `http://localhost:8000` by default.

## Routes

- `GET /health`
- `POST /api/planner/analyze-keto`
- `POST /api/mental/checkin`
- `POST /api/mental/insights`
- `GET /api/mental/status`
- `/api/sports/*` for goals, profile, check-ins, and scores

Removed account, client, organization, knowledge, stored-plan, and export endpoints return `404`.

## Planner request

Send `multipart/form-data` to `POST /api/planner/analyze-keto`:

- `file`: one PDF blood report, up to 10 MB
- `profile`: JSON with numeric `age`, `heightCm`, `weightKg`, and `gender`
- `goal`: `weight_loss`, `maintenance`, or `weight_gain`
- `diet_type`: `keto_vegetarian`, `keto_vegan`, or `keto_non_vegetarian`
- `non_veg_days`: JSON weekday array; only used for the non-vegetarian diet
- `markers_confirmed`: `false` initially; resend the same form with `true` if the API returns `MARKER_CONFIRMATION_REQUIRED`

A successful response contains the extracted markers, validation details, coverage warnings, and the complete seven-day plan in `plan`. Nothing is persisted and no follow-up lookup is required.

Bundled validated recipes under `fixtures/obsidian-vault/Recipes` are the planner's only recipe source.

## Environment

- `PORT`: server port
- `FRONTEND_URLS`: comma-separated CORS origins; scoped wildcards are accepted
Normal operation requires no API key or external service.

## Checks

```bash
pnpm lint
pnpm test
pnpm build
pnpm validate:recipes
```
