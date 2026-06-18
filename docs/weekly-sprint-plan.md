# Weekly Sprint Plan

## Scope

This plan assumes the product is built from scratch to reach the current application shape:

- Web frontend for authenticated users
- Backend API for planner, mental wellness, sports, and account flows
- Supabase-based auth, tenant model, and invitations
- Multi-organization and multi-workspace support
- Client management for practitioners
- Deployment to Vercel and Render

## Working Assumptions

- Sprint length: 1 week
- Team: 1 full-stack engineer, 1 frontend engineer, 1 product/design owner, 1 QA support
- Priority: deliver a stable MVP first, then add B2B tenancy and client workflows
- Non-goal in early sprints: advanced AI/ML; use rule-based logic first

## Sprint 1: Foundation and Product Setup

### Goals

- Finalize core requirements and user flows
- Set up repository structure and environments
- Establish deployment and coding standards

### Deliverables

- Product requirements and user stories
- UX wireframes for auth, dashboard, planner, onboarding, and client flows
- Frontend app scaffold with Vite + React + TypeScript
- Backend app scaffold with Express + TypeScript
- Supabase project created with local env templates
- CI/lint/build scripts working locally

### Tasks

- Define MVP feature list and acceptance criteria
- Set up frontend and backend workspaces
- Configure TypeScript, ESLint, and shared conventions
- Add base routing, layout shell, and app theme tokens
- Configure deployment placeholders for Vercel and Render

## Sprint 2: Authentication and Base Navigation

### Goals

- Enable user sign-in and session handling
- Build route protection and app shell

### Deliverables

- Supabase auth integration
- Welcome, auth, and callback screens
- Protected routes
- Dashboard shell and navigation
- Initial account context loading

### Tasks

- Integrate Supabase client in frontend
- Add auth provider and session persistence
- Create backend auth middleware for bearer token validation
- Add base dashboard and navigation components
- Define feature-flag structure for modular rollout

## Sprint 3: Meal Planner MVP

### Goals

- Ship the core planner flow end to end

### Deliverables

- Planner page UI
- Blood report upload flow
- PDF text extraction on backend
- Rule-based lab summary generation
- 7-day meal plan generation
- Downloadable meal plan PDF

### Tasks

- Build planner form and results UI
- Add file upload handling with multer
- Implement PDF parsing and report extraction
- Build deterministic meal-plan generator
- Generate branded weekly plan PDF
- Add happy-path validation and error states

## Sprint 4: Mental Wellness Module

### Goals

- Add a second wellness module to validate modular architecture

### Deliverables

- Mental wellness page
- Guided exercises and journaling prompts
- Weekly check-in flow
- Backend mental wellness endpoints

### Tasks

- Design mental wellness content structure
- Add frontend exercises and check-in UI
- Implement backend scoring and insights logic
- Reuse dashboard and feature-flag plumbing
- Test mobile responsiveness and session flows

## Sprint 5: B2B Foundation and Tenant Data Model

### Goals

- Expand from personal use to organization-based usage

### Deliverables

- Supabase schema for profiles, organizations, workspaces, memberships, and clients
- Initial row-level security policies
- Backend account endpoint for tenant context
- Frontend account provider

### Tasks

- Design organization and workspace model
- Create migrations for profiles, organizations, workspaces, memberships, and clients
- Add backend `/api/me` response shape
- Load tenant context on app startup
- Support personal context plus organization context

## Sprint 6: Onboarding and Organization Management

### Goals

- Let a practitioner create and manage an organization

### Deliverables

- Organization onboarding flow
- Plan selection during onboarding
- Default workspace creation
- Organization settings page
- Workspace create, rename, archive, and default selection flows

### Tasks

- Implement onboarding UI and validation
- Add backend organization creation RPC integration
- Add workspace CRUD endpoints
- Surface organization and workspace switching in UI
- Add edge-case handling for archived/default workspaces

## Sprint 7: Client Management and Invitations

### Goals

- Support practitioner-to-client operational workflows

### Deliverables

- Client list page
- Client profile page
- Invitations table and status handling
- Invitation acceptance flow
- Optional invitation email sending

### Tasks

- Add client list filtering and detail views
- Build invitation creation and revoke flows
- Implement secure invitation token flow
- Link accepted users to client records
- Add practitioner access checks per workspace

## Sprint 8: Practitioner Operations and Workspace Access

### Goals

- Make multi-office and role-based access production-usable

### Deliverables

- Workspace practitioner assignments
- Workspace-scoped client access
- Personal vs organization context handling
- Better empty, loading, and failure states

### Tasks

- Add practitioner assignment endpoints
- Enforce backend workspace authorization rules
- Improve context switching in frontend
- Add defensive states for missing memberships or access
- Clean up role-based UX paths

## Sprint 9: Sports Module and Product Hardening

### Goals

- Add the sports capability and stabilize the app

### Deliverables

- Sports API module
- Final responsive polish
- Error handling pass
- Deployment configuration finalized
- Documentation baseline

### Tasks

- Add sports service and routes
- Review all modules for navigation and state consistency
- Validate CORS and env configuration across environments
- Update README and internal docs
- Smoke test production-like builds

## Sprint 10: Release Readiness

### Goals

- Reach a stable release candidate

### Deliverables

- Bug-fix backlog closed or triaged
- Manual QA checklist completed
- Launch checklist
- Analytics and monitoring verified

### Tasks

- Cross-browser and mobile QA
- Validate auth, onboarding, invitations, and planner exports
- Run build and lint on frontend and backend
- Confirm Vercel and Render deployment health
- Prepare post-launch backlog

## Suggested Ceremonies

- Monday: sprint planning and task breakdown
- Daily: 15-minute standup
- Thursday: internal feature demo
- Friday: QA sweep, retro, and next sprint planning

## Risks to Manage Early

- PDF parsing quality from inconsistent blood reports
- Supabase auth and tenant edge cases
- Role-based access complexity across organizations and workspaces
- Scope creep from trying to add AI too early
- Invitation flows depending on correct production URL setup

## Definition of Done

- Feature works in local and deployed environments
- Frontend and backend lint/build pass
- Auth and authorization cases are tested
- Empty, loading, and error states are handled
- Relevant docs and env requirements are updated
