# Nourish

Nourish is a multi-context wellness platform for personal routines, professional care work, and client programs. Authentication uses Clerk with Convex-backed profiles and professional/client invitations. Wellness dashboards currently use sample data. See [authentication setup and testing](docs/authentication.md).

## Stack

- Next.js App Router, React 19, and TypeScript
- Clerk for authentication and professional organizations
- Convex for data, realtime workflows, and initial file storage
- Tailwind CSS v4 and shadcn/ui components built on Base UI primitives
- Biome, Vitest, and Playwright for verification

Root Next.js app is sole active application. Product and design references live in `docs/`.

## Local development

Requirements: Node.js 22 or newer and pnpm 10.

```bash
pnpm install
pnpm exec vercel login
pnpm exec vercel link --yes --scope digimarketmoz2020-4015s-projects --project keto-diet-ai-app-bzuo
pnpm env:pull
pnpm dev
```

Vercel stores the project's development environment variables. Run `pnpm env:pull` after credentials change. `.env.local` stays ignored by Git. Use `.env.example` to see the supported variables.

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
