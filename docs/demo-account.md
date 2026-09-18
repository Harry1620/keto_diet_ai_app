# Demo accounts

Shared accounts exist so a reviewer or an agent can open a preview deployment and exercise a flow without creating a workspace first. They cover all three account types, and two of them are connected to each other, so a change that only shows up across a professional/client boundary can be seen end to end.

These are development-only accounts; see the environment note below before assuming they work anywhere else.

## Why these exist

The landing page tour at `/pro/demo` and `/client/demo` renders sample data from `src/lib/demo-data.ts`. It never reaches Clerk or Convex, so nothing on it can confirm that a mutation ran, that an invitation was accepted, or that a professional and their client see the same record from two sides. Testing against the tour proves the markup renders, not that the product works.

The accounts below are real Clerk users with real Convex rows behind them. Signing in as one exercises the same code path a customer hits.

## Roster

Every account is created by signing up through the UI, not by writing rows directly, so this roster only lists what the product itself produced.

### Professional — Demo Practice

| Field | Value |
| --- | --- |
| Email | `demo.professional+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Pro-2026!` |
| Clerk user id | `user_3JUfR63ec79RfLj8suN0eYIUhmk` |
| Account type | Professional, role Dietitian |
| Workspace | Demo Practice, slug `demo-practice` |

Its caseload is empty until the paired client accounts below are created.

### Remaining accounts

One personal account, a second professional with its own workspace, and four client accounts split across the two workspaces. Added here once they have been created through the preview deployment for this pull request.

## Conventions

Anything added to this roster later should follow the same three rules, because each one is what keeps the credentials safe to write down in a repository.

**Addresses use Clerk's `+clerk_test` subaddress.** No mail is ever delivered to them, so the fixed verification code `424242` is accepted on every device and nothing has to be read from an inbox. It also means the address cannot receive a password reset or a real verification link, which is what makes publishing the password here acceptable.

**Passwords are obvious and shared on purpose.** They protect nothing. Anyone who can read this file is already trusted with the preview.

**Accounts are created through the UI.** Sign up at `/sign-up`, complete `/onboarding`, and for a client, enter the invitation code the professional generated. Provisioning the rows directly would produce records the real flow cannot produce, which is the opposite of what these accounts are for.

## Signing in

Open the preview link, enter the email and password, and continue. Clerk asks for an email verification code on each new device or browser profile; enter `424242`.

After sign-in each account routes to where its type belongs: a professional to its workspace, a client to its relationship, a personal account to `/personal`. Onboarding and practice setup are already complete and do not run again.

## Development environment only

Preview deployments run against the development Clerk instance `wired-drum-4049` and the development Convex deployment `youthful-weasel-728`, the same pair `.env.local` points at. These users exist only in that Clerk instance, and their profile, workspace, client, and relationship rows exist only in that Convex deployment.

Production uses a separate Clerk instance and a separate Convex deployment, and neither carries these users. These credentials will not sign in on production, and the `424242` code is a development-instance behaviour that production rejects. Do not create these accounts on production to make this document accurate; use a real account there instead.

## Shared state

Every reviewer and every agent sees the same rows. Anything one of them does from these accounts is what the next one opens: an invitation sent, a client accepted, a plan published, a check-in submitted.

Work that needs a clean starting point should create its own account rather than reset one of these. Work that changes one of these accounts on purpose should say so here in the same change.
