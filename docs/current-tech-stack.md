# Current Project Tech Stack

## Overview

The current project is a full-stack wellness platform with:

- React frontend
- Express backend
- Supabase for authentication and tenant data
- Vercel for frontend deployment
- Render for backend deployment

The app has evolved beyond a simple keto planner. The current codebase includes:

- Meal planning
- Practitioner Plan Studio
- Organization Knowledge Base and ingestion worker
- Mental wellness, currently rule-based and non-persistent
- Sports beta module with demo-backed goals/readiness state
- Authentication
- Organization onboarding
- Multi-workspace tenancy
- Client management
- Invitation flows

## Frontend

### Core Framework

- React `19.2.0`
- React DOM `19.2.0`
- TypeScript `~5.9.3`
- Vite via `rolldown-vite` override `7.2.5`

### Routing

- `react-router-dom` `7.11.0`
- Protected routes handled in `frontend/src/pages/App.tsx`

### State and App Context

- React Context API for authentication
- React Context API for account and tenant context
- React Context API for theme management

### Styling

- Plain CSS
- Global theme variables in `frontend/src/App.css`
- Module-specific CSS files for onboarding, auth, organization, and client flows

### Frontend Services and Utilities

- Supabase browser client in `frontend/src/lib/supabase.ts`
- API helper/client wrappers in `frontend/src/lib/apiClient.ts`
- Module-level API files under `frontend/src/modules/*/api.ts`

### Frontend Product Modules

- Auth
- Onboarding
- Organization settings
- Clients
- Planner
- Plan Studio
- Knowledge Base
- Mental wellness, rule-based and non-persistent
- Sports beta, demo-backed in the MVP
- Internal approved-recipe data for meal planning

### Frontend Hosting and Analytics

- Vercel frontend deployment
- `@vercel/analytics` `2.0.1`
- Root `vercel.json` builds `frontend/` and rewrites SPA routes

## Backend

### Core Runtime

- Node.js `>=18`
- Express `4.18.2`
- TypeScript `^5.3.0`

### API Structure

Current backend route groups:

- `/api/planner`
- `/api/mental`
- `/api/sports`
- `/api/*` account, organization, workspace, client, and invitation endpoints
- legacy planner routes mounted at `/`

### Backend Middleware and Utilities

- `cors` for allowed-origin control
- `dotenv` for environment loading
- custom auth middleware using Supabase token validation

### File Upload and Document Processing

- `multer` for multipart file uploads
- `pdf-parse` for blood report parsing
- `pdfkit` for downloadable meal plan PDF generation

### Backend Service Areas

- Planner service
- Recipe service
- Mental wellness service
- Sports intelligence service
- Invitation email service
- PDF service
- Knowledge ingestion and extraction services
- Configurable AI extraction services with deterministic fallback, OpenAI, or OpenRouter

## Database and Auth

### Platform

- Supabase
- `@supabase/supabase-js` `2.108.0` used in both frontend and backend

### Auth Model

- Frontend uses Supabase session management
- Backend validates bearer tokens using Supabase auth
- Auth callback flow is implemented in frontend routing

### Data Model

Current migrations show these major entities:

- `profiles`
- `organizations`
- `workspaces`
- `organization_memberships`
- `workspace_memberships`
- `clients`
- `invitations`

### Access Control

- Supabase Row Level Security is enabled
- Database functions support organization membership checks
- Database functions support organization role checks
- Database functions support workspace access checks
- Database functions support organization creation
- Database functions support default workspace selection
- Database functions support invitation acceptance

## Deployment and Infrastructure

### Frontend Deployment

- Vercel
- SPA rewrite configuration in `vercel.json`

### Backend Deployment

- Render web service
- Configured in `render.yaml`
- Health check endpoint at `/health`

### Environment Variables

Backend currently depends on:

- `PORT`
- `FRONTEND_URL`
- `FRONTEND_URLS`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

Frontend currently depends on:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- API base URL envs if configured through frontend config

## Tooling and Code Quality

### Frontend Tooling

- ESLint `9.x`
- `@vitejs/plugin-react`
- `typescript-eslint`
- `eslint-plugin-react-hooks`
- `eslint-plugin-react-refresh`

### Backend Tooling

- ESLint `9.x`
- `typescript-eslint`
- `ts-node-dev` for local development

## Architecture Notes

### Current Architectural Pattern

- Separate frontend and backend applications
- Supabase used for auth plus primary relational data store
- Backend owns authorization-sensitive business logic
- Frontend is organized by feature modules
- Deployment is split by concern: Vercel for UI, Render for API

### Notable Current-State Observations

- The project is no longer only a keto app; it is moving toward a practitioner and client wellness platform
- The README and setup docs should be kept aligned with the current Node/Express and Supabase architecture
- Sports is visible as a beta module, but its goals and readiness endpoints use MVP demo storage rather than Supabase persistence
- Mental wellness check-ins return rule-based guidance and are not persisted
- AI behavior is configurable: deterministic fallback is available, and OpenAI/OpenRouter can be enabled for extraction and embeddings

## Recommended Short Description

If this project needs a concise technical label, the most accurate description today is:

`A multi-tenant wellness platform built with React, TypeScript, Express, and Supabase, deployed on Vercel and Render.`
