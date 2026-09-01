# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js App Router, TypeScript, Clerk Core 3, Convex, AI SDK, Convex File Storage initially, and Vercel. External parser, scraper, transcription, malware scanning, model, email, and later UploadThing integrations remain replaceable adapters.

## Users

- Personal users manage their own meal planning, mental wellness, sports readiness, goals, history, and blood reports.
- Dietitians, therapists, coaches, assistants, and workspace owners manage professional clients, knowledge, internal notes, check-ins, drafts, approvals, and publication.
- Clients view approved material, submit check-ins, track progress, complete tasks, and message professionals. Clients are not staff organization members.

One person may use Personal mode, belong to professional organizations, and be a client of other professionals.

## Product purpose

Nourish gives people personal wellness tools and gives professionals a controlled workspace for evidence-backed client plans. Success means personal data remains private, workspace data remains tenant-scoped, AI output stays reviewable, and clients see only approved material.

## Positioning

Nourish separates identity, professional relationships, evidence, drafting, and publication. Models produce drafts from approved workspace sources. A professional remains the publisher.

## Operating context

- Personal use covers meal planning, guided mental wellness, sports readiness, and PDF blood reports.
- Professional workspaces manage staff, clients, files, URLs, audio, video, transcripts, source review, plans, notes, messages, and check-ins.
- Client portals are scoped to one active professional relationship.
- Blood reports accept PDF only. Professional knowledge accepts explicitly allowed media and scraped URLs.
- Convex owns application state and authorization. Clerk owns authentication and professional staff organizations.

## Capabilities and constraints

- Clerk Organizations use optional membership so Personal Accounts remain available.
- Clients use canonical Convex client records and relationship records. They do not join staff organizations.
- Every public Convex function checks verified identity and record scope.
- Every workspace-owned record carries `workspaceId`. Every workspace-client record carries `workspaceId` and `clientId`.
- Convex File Storage is the initial file store. Domain records use provider-neutral file metadata so UploadThing can replace it later.
- Payments, subscriptions, Supabase, existing-data migration, graph databases, native apps, automated credential verification, and unrestricted transcript acquisition are outside the current build.
- External services must not publish plans or bypass application authorization.

## Brand commitments

- Product name is Nourish.
- Language must stay calm, direct, and specific. Avoid diagnostic claims and false certainty.
- Personal, Professional, and Client are contexts, not permanent identity labels.

## Evidence on hand

- Existing React and Express implementation in `frontend/` and `backend/` contains meal, mental, and sports rules that can be preserved where pure.
- Approved rebuild plan is in `reports/nourish-platform-rebuild-plan-v2.html`.
- Repository structure reference is theSalez at `../velora-ai`, branch `feat/action-plans`, commit `e624f5cd888ef323f7326c70821c2a6848543a41`.
- No production customer claims, testimonials, pricing, or outcome benchmarks are available. Future surfaces must not invent them.

## Product principles

1. Derive tenant context from verified identity, never request input.
2. Keep Personal, staff organization, and client relationship scopes separate.
3. Require evidence and professional approval before client publication.
4. Keep provider integrations replaceable and domain logic provider-neutral.
5. Make sensitive operations reviewable through append-only events and explicit state transitions.

## Accessibility and inclusion

Target WCAG 2.2 AA for keyboard access, focus visibility, color contrast, reduced motion, form errors, responsive layouts, and readable data views. Crisis support language remains visible and does not depend on model classification.
