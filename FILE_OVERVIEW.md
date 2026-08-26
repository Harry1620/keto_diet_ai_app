# Project file overview

## Root

- `README.md`: product scope, setup, routes, verification, and deployment.
- `render.yaml`: one Render web service for the public API.
- `vercel.json`: frontend build and SPA rewrite configuration.

## Frontend

- `src/main.tsx`: React entry with router and theme provider.
- `src/pages/App.tsx`: public routes for Home, Planner, Mental, and Sports.
- `src/components/Dashboard.tsx`: three-module home screen.
- `src/components/BottomNav.tsx`: always-available four-link navigation.
- `src/modules/planner/`: standalone report upload, profile form, response types, and plan rendering.
- `src/modules/mental/`: guided exercises and rule-based wellness check-in.
- `src/modules/athlete/`: goals, check-in, and readiness dashboard.
- `src/lib/apiClient.ts`: unauthenticated JSON and multipart API helpers.
- `src/context/ThemeContext.tsx`: light, dark, and system theme state.
- `src/App.css` and `src/styles/responsive.css`: shared visual system and device behavior.

## Backend

- `src/index.ts`: CORS, health endpoint, public module mounts, 404, and error handling.
- `src/routes/planner.ts`: stateless `POST /api/planner/analyze-keto` endpoint.
- `src/routes/mental.ts`: public check-in, insights, and status endpoints.
- `src/routes/sports.ts`: public goals, profile, check-in, and score endpoints.
- `src/services/bloodMarkerService.ts`: PDF text extraction and optional OCR fallback.
- `src/services/recipeRepository.ts`: bundled Markdown recipe loading and validation.
- `src/services/mealPlanGenerator.ts`: deterministic seven-day planner.
- `src/services/recipeCoverageService.ts`: diet-specific meal coverage checks.
- `src/services/mentalWellnessService.ts`: non-diagnostic rule-based insights.
- `src/services/sportsIntelligenceService.ts`: readiness and recovery scoring.
- `src/types/ketoPlanning.ts`: planner-owned backend contracts.
- `fixtures/obsidian-vault/Recipes/`: bundled recipe source used at runtime.

There is no authentication, tenant context, client workflow, database client, migration pipeline, or background worker in the active application.
