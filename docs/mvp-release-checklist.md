# MVP Release Checklist

Use this checklist before a private MVP demo, pilot, or release candidate.

## Environment

- [ ] `frontend/.env.local` exists and uses the intended API and Supabase project.
- [ ] `backend/.env` exists and uses the intended Supabase project.
- [ ] No real secrets are committed.
- [ ] Supabase Site URL is set.
- [ ] Supabase `/auth/callback` redirect URL is set for local and production.
- [ ] Render API has `FRONTEND_URL` and `FRONTEND_URLS` configured.
- [ ] Render worker is deployed and running if Knowledge Base ingestion is being tested.
- [ ] Optional OpenAI/OpenRouter, Google Document AI, YouTube, and Resend values are either configured intentionally or left disabled.

## Auth

- [ ] New user can sign up.
- [ ] Existing user can sign in.
- [ ] Auth callback redirects into the app.
- [ ] User can sign out.
- [ ] Unauthenticated protected routes redirect to the welcome/auth flow.

## Organization

- [ ] User can create an organization.
- [ ] Default office is created.
- [ ] Admin can create an office.
- [ ] Admin can rename an office.
- [ ] Admin can archive a non-default office.
- [ ] Admin cannot archive the default office without changing default first.

## Team

- [ ] Admin can create a team invitation.
- [ ] Invitation link opens the team invitation page.
- [ ] Invited team member can accept with a matching account.
- [ ] Team list updates after acceptance.

## Clients

- [ ] Practitioner can invite a client.
- [ ] Client invitation link opens correctly.
- [ ] Invited client can accept with a matching account.
- [ ] Practitioner can edit a client profile.
- [ ] Practitioner can assign or clear a practitioner where allowed.
- [ ] Client can access only their own allowed client context.

## Knowledge Base

- [ ] Fixture knowledge can be ingested with `npm run ingest:knowledge:persist`.
- [ ] Admin can open Knowledge Base.
- [ ] Admin can queue a source upload or URL import.
- [ ] Worker processes the queued source.
- [ ] Failed sources can be retried.
- [ ] Review queue keeps low-confidence or invalid recipes out of meal planning.
- [ ] Knowledge mode can be changed and saved.

## Planner

- [ ] Personal planner accepts a supported PDF and returns a meal plan.
- [ ] Personal planner PDF download works.
- [ ] Practitioner Plan Studio can generate a client plan from a blood report.
- [ ] Marker confirmation flow appears when extraction requires review.
- [ ] Practitioner can edit a draft.
- [ ] Practitioner can replace meals from approved recipes when available.
- [ ] Practitioner can release a plan.
- [ ] Patient can view released plans.
- [ ] Patient cannot view draft plans.
- [ ] PDF export works for released plans and practitioner previews.

## Sports Beta

- [ ] Sports card is visible on the dashboard.
- [ ] Sports card shows a `Beta` badge.
- [ ] Sports page loads.
- [ ] Sports page shows the beta notice.
- [ ] Reset/demo-backed limitation is documented.

## Verification Commands

Frontend:

```powershell
cd frontend
npm run build
npm run lint
```

Backend:

```powershell
cd backend
npm run build
npm run lint
npm test
```
