# Project File Overview

Root
- README.md: High-level product vision, features, setup, and roadmap notes (merged/duplicated sections present).
- FILE_OVERVIEW.md: This file; per-file purpose map.
- MarkdownFile.md: Mental wellness check-in questionnaire content.
- render.yaml: Render deployment blueprint for backend (Node, port 8000, health check at /health).
- vercel.json: Vercel build/output config pointing to frontend build and SPA rewrites.
- .gitignore: Root git ignore patterns.

Backend (`backend/`)
- README.md: Backend architecture, endpoints, AI placeholder guidance, and env notes.
- package.json / package-lock.json: Backend dependencies, scripts, and exact lockfile.
- tsconfig.json: TypeScript compiler options for backend build.
- .gitignore: Backend-specific ignore rules.
- .env.example: Sample environment variables (PORT, FRONTEND_URL, future AI keys).
- src/index.ts: Express server entry; CORS, JSON parsing, health route, routes mounting, and error handling.
- src/routes/index.ts: Re-exports planner and mental routers.
- src/routes/planner.ts: Meal planner endpoints (/analyze, /download-meal-plan, /ai-status) with multer handling and plan generation.
- src/routes/mental.ts: Mental wellness endpoints (/checkin, /insights, /status) with validation and insight generation.
- src/services/index.ts: Barrel export for all services.
- src/services/aiService.ts: Rule-based analysis placeholders; future AI integration hooks and feature flags; AI status helper.
- src/services/recipeService.ts: Static veg/non-veg recipe lists, helpers for meals and grocery list.
- src/services/plannerService.ts: Core meal-plan generator, goal adjustments, lab-based tweaks, and analyzer wrapper.
- src/services/pdfService.ts: PDF parsing for lab results and meal-plan PDF generation (pdf-parse, PDFKit).
- src/services/mentalWellnessService.ts: Wellness check-in scoring, insights, recommendations, and validation logic.
- src/types/index.ts: Shared backend types (lab results, meals, goals, AI placeholders, wellness check-in schemas).

Frontend (`frontend/`)
- README.md: Default Vite/React template notes (not app-specific).
- package.json / package-lock.json: Frontend dependencies and scripts.
- .gitignore: Frontend ignore rules.
- .env.example / .env: Sample and local environment variables (Vite API URL, etc.).
- vercel.json: Frontend-only Vercel config (overrides root one when deploying just the app).
- vite.config.ts: Vite config with React plugin.
- tsconfig.json / tsconfig.app.json / tsconfig.node.json: TypeScript project references and compiler options.
- eslint.config.js: ESLint flat config for TS/React.
- index.html: Vite HTML entry with root mount.
- src/main.tsx: React entry; wraps App with BrowserRouter and ThemeProvider.
- src/index.css: Base Vite starter styles (largely superseded by App.css).
- src/App.css: Primary global styles, theming variables, layout, components, responsive rules, and mental page styles.
- src/App.tsx (pages/App.tsx): Route definitions with feature-flag guards and shared layout (BottomNav + main routes).
- src/api.ts: Simple API helper (legacy) for analyze/download calls.
- src/config/index.ts / config/features.ts: Feature-flag definitions, helper selectors, and metadata for modules.
- src/context/ThemeContext.tsx: Theme mode context (light/dark/system), CSS variable application, persistence, and system listeners.
- src/context/index.ts: Theme context re-exports.
- src/components/index.ts: Barrel for shared components.
- src/components/Dashboard.tsx: Home dashboard UI with feature cards, hero, and theme switcher.
- src/components/BottomNav.tsx: Feature-aware bottom/top navigation rendering enabled features.
- src/components/ThemeSwitcher.tsx: Dropdown to switch theme modes.
- src/ui/BottomNav.tsx: Older/simple bottom navigation (direct Home/Diet/Mental links).
- src/pages/App.tsx: (See src/App.tsx above) route container with feature guards.
- src/pages/Home.tsx: Legacy/simple dashboard with toggleable Diet/Mental cards.
- src/pages/Diet.tsx: Placeholder Diet Planner page (static copy).
- src/pages/MentalHealth.tsx: Placeholder Mental Health page (static copy).
- src/modules/index.ts: Barrel export for feature modules.
- src/modules/planner/index.ts: Planner exports (page, API, types).
- src/modules/planner/types.ts: Frontend planner types and helpers (goals, preferences, meal plan shapes).
- src/modules/planner/api.ts: Planner-specific API client (analyze, download) using FormData and API base.
- src/modules/planner/PlannerPage.tsx: Core meal-planner UI (upload report, choose goal/preference, view insights/plan, download PDF, day preference modal).
- src/modules/mental/index.ts: Mental module exports.
- src/modules/mental/api.ts: (Not present) — routes handled in backend; UI handled in MentalPage/WellnessCheckIn.
- src/modules/mental/MentalPage.tsx: Mental wellness experience (situation→action exercises, timers, journal prompts, wellness check-in entry).
- src/modules/mental/WellnessCheckIn.tsx: Weekly check-in form component (questionnaire UI and submission logic).
- src/modules/mental/types.ts: Types for mental wellness flows (check-in structures, responses).
- src/modules/recipes/index.ts: Recipe module barrel (placeholder).
- src/modules/recipes/RecipesPage.tsx: Recipe Book placeholder page.
- src/modules/recipes/types.ts: Planned recipe domain types (categories, nutrition, collections).
- src/modules/athlete/index.ts: Athlete module barrel (placeholder).
- src/modules/athlete/AthletePage.tsx: Athlete Mode placeholder page.
- src/modules/athlete/types.ts: Planned athlete tracking types (metrics, goals, guidance).
- src/assets/react.svg: Vite React logo asset.
- public/vite.svg: Vite favicon asset.

Deploy/Infra
- render.yaml (root): Render backend service definition.
- vercel.json (root): SPA rewrite config for Vercel build from frontend.
- frontend/vercel.json: Alternative Vercel config scoped to frontend directory.

Notes
- Duplicate/legacy frontend routes/components exist (pages/Home/Diet/MentalHealth and ui/BottomNav) alongside the newer feature-flagged App/Dashboard flow.
- Environment-specific secrets should be placed in backend/.env and frontend/.env (not committed; sample files provided).
