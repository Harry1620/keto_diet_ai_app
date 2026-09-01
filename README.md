# Nourish

Nourish is a multi-context wellness platform for personal routines, professional care work, and client programs. This branch establishes the production application structure and provider-neutral domain contracts. External service credentials and live data wiring are intentionally deferred.

## Stack

- Next.js App Router, React 19, and TypeScript
- Clerk for authentication and professional organizations
- Convex for data, realtime workflows, and initial file storage
- Biome, Vitest, and Playwright for verification

The previous standalone Vite and Express applications remain in `frontend/` and `backend/` as reference code. The root Next.js app is the active application.

## Local development

Requirements: Node.js 22 or newer and pnpm 10.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Provider keys are optional for local UI work. Without them, Nourish runs in demo mode with the complete route structure and no external calls.

## Main routes

- `/personal` — private personal wellness workspace
- `/pro/:workspaceSlug` — tenant-scoped professional workspace
- `/client/:relationshipId` — relationship-scoped client portal
- `/sign-in` and `/sign-up` — Clerk entry points when configured

## Verification

```bash
pnpm env:check
pnpm check
pnpm typecheck
pnpm test:run
pnpm exec playwright test
pnpm build
```

## Integration boundary

Clerk, Convex, parsing, web scraping, media transcription, model inference, email, and malware scanning are represented by schemas or adapters. This code does not claim those services are connected. Convex File Storage is the initial target; stored-file records remain provider-neutral for a later UploadThing move.

Payments, subscriptions, Supabase, and legacy-data migration are outside this build.
