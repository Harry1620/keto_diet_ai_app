# Keto AI Multi-Tenant Architecture

Keto AI uses a GitHub-style organization model:

- Authentication is global and belongs to the user account.
- Business data belongs to an organization.
- Authorization belongs to the organization membership.
- Every organization-scoped query must include an `organization_id`.

## Core Models

### User/Profile

The authenticated Supabase user is the global identity. The `profiles` table stores app-facing profile metadata and must not own business data.

### Organization

`organizations` owns tenant metadata, billing plan, regional defaults, white-label configuration, SSO configuration, and AI model configuration.

### Organization Membership

`organization_memberships` connects users to organizations and stores role, status, and joined date. A user can belong to many organizations, and each organization can have many users.

### Roles

Canonical organization roles:

- `owner`
- `admin`
- `dietitian`
- `nutritionist`
- `assistant`
- `viewer`

Legacy roles retained for compatibility:

- `practitioner`
- `client`

Backend code must authorize by permission, not by hard-coded role literals.

## Permissions

The backend tenant service maps roles to permissions such as:

- `members:invite`
- `members:manage`
- `patients:read`
- `patients:create`
- `meal_plans:approve`
- `recipes:upload`
- `ai:use`
- `ai_knowledge:manage`

Routes should use `requireTenant({ permission })` when an active organization is mandatory.

## Request Flow

1. `requireAuth` validates the global Supabase session.
2. `requireTenant` resolves the active organization from route params, query, body, or `X-Organization-Id`.
3. The tenant service validates an active membership.
4. The tenant service attaches `req.tenant`.
5. Permission checks run before route logic.

## Frontend Tenant Context

The account provider loads memberships from `/api/me`, stores the selected organization in session storage, and exposes the active organization/workspace to the app. The API client automatically sends the selected organization as `X-Organization-Id`.

## Isolation Rules

- Patients, meal plans, recipes, reports, chats, knowledge documents, embeddings, ingestion jobs, plan events, and exports must be scoped by organization.
- AI knowledge sources, chunks, embeddings, prompt/model config, and recipe outputs must never be shared across organizations unless explicitly marked as default global content.
- Route handlers and database policies must filter by `organization_id`.
- Client/patient access is additionally constrained by workspace and assignment where applicable.

## Invitations

There are two separate invitation flows:

- Client invitations onboard patients into the care workflow.
- Organization invitations add team members to an organization with a role-backed membership.

Organization invitation acceptance validates the invited email, creates or updates the organization membership, and records an audit event.

## Future Extension Points

The schema includes extension columns/tables for enterprise SSO, white-label deployments, subscriptions, API/webhook ownership, and custom AI model configuration. These belong to organizations, not users.
