# Demo accounts

Shared accounts exist so a reviewer or an agent can open a preview deployment and exercise a flow without creating a workspace first. They cover all three account types, and six of them are connected in pairs across a professional/client boundary, so a change that only shows up on one side of that boundary can be seen end to end.

These are development-only accounts; see the environment note below before assuming they work anywhere else.

## Why these exist

The landing page tour at `/pro/demo` and `/client/demo` renders sample data from `src/lib/demo-data.ts`. It never reaches Clerk or Convex, so nothing on it can confirm that a mutation ran, that an invitation was accepted, or that a professional and their client see the same record from two sides. Testing against the tour proves the markup renders, not that the product works.

The accounts below are real Clerk users with real Convex rows behind them. Signing in as one exercises the same code path a customer hits.

## Roster

Every account was created by signing up through the UI, not by writing rows directly, so this roster only lists what the product itself produced. Each client below accepted an invitation its professional generated, which is what created the relationship it lands on.

### Personal — Demo Personal

| Field | Value |
| --- | --- |
| Email | `demo.personal+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Personal-2026!` |
| Clerk user id | `user_3JUmNVhwosby5nZSiefmwfPSdxj` |
| Account type | Personal |
| Lands on | `/personal` |

No professional can see anything in this account. It is the one to use for a change that has to behave the same without a relationship behind it.

### Professional — Demo Practice

| Field | Value |
| --- | --- |
| Email | `demo.professional+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Pro-2026!` |
| Clerk user id | `user_3JUfR63ec79RfLj8suN0eYIUhmk` |
| Account type | Professional, role Dietitian |
| Workspace | Demo Practice, slug `demo-practice` |
| Caseload | Demo Client Two, Demo Client Three, and one expired invitation (below) |

### Professional — Demo Coaching

| Field | Value |
| --- | --- |
| Email | `demo.professional2+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Pro2-2026!` |
| Clerk user id | `user_3JUlmK5SGRVgOk2rEVqxeoghR8U` |
| Account type | Professional, role Coach |
| Workspace | Demo Coaching, slug `demo-coaching` |
| Caseload | Demo Client Four, Demo Client Five |

Two professionals exist so that workspace isolation is testable: anything Demo Coaching can see about its own clients, Demo Practice must not.

### Clients

All four share the password `Nourish-Demo-Client-2026!`.

| Name | Email | Clerk user id | Professional | Lands on |
| --- | --- | --- | --- | --- |
| Demo Client Two | `demo.client2+clerk_test@nourishdemo.dev` | `user_3JUmUot1mXTEtFjaL2h74LEwvYg` | Demo Practice | `/client/nh77vnk981m64xntq7jjhs76zx8eneb8` |
| Demo Client Three | `demo.client3+clerk_test@nourishdemo.dev` | `user_3JUme1auuvgGy1Ee4AdUvuHzVf2` | Demo Practice | `/client/nh7e315msncwr11ecys6a62xbd8enfr4` |
| Demo Client Four | `demo.client4+clerk_test@nourishdemo.dev` | `user_3JUmmL0QTZPT66nDrmHfh8ZqxK4` | Demo Coaching | `/client/nh7b1cke1gt0qndxdkjk1y36xx8enbxy` |
| Demo Client Five | `demo.client5+clerk_test@nourishdemo.dev` | `user_3JUmuhibDZrdW6wZWHPneTAaPba` | Demo Coaching | `/client/nh7f15mzvp623bx9qrf6vtdtps8enq9e` |

Every relationship has consent granted and status active, which is the state a client reaches by ticking the consent box during onboarding.

### Professional — Second Dietitian Practice

| Field | Value |
| --- | --- |
| Email | `demo.professional3+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Pro3-2026!` |
| Clerk user id | `user_3JUugGdjuP20m0t8aLArhY6WJFc` |
| Account type | Professional, role Dietitian |
| Workspace | Second Dietitian Practice, slug `second-dietitian-practice` |
| Caseload | Demo Client Six, Demo Client Seven, and one pending invitation for Demo Client Two |

A second dietitian exists so the one-professional-per-care-role rule is testable. Demo Practice is the other dietitian, so an invitation from one to the other's client is refused, while a coach inviting the same client is not. Its Clerk user was created through the Backend API rather than `/sign-up`, because Clerk's bot protection blocks an automated sign-up; everything after that — onboarding, the role, the workspace — went through the UI.

| Name | Email | Clerk user id | Professional |
| --- | --- | --- | --- |
| Demo Client Six | `demo.client6+clerk_test@nourishdemo.dev` | `user_3JUwWUL5G3xFRJXYOPfervy7lTc` | Second Dietitian Practice |
| Demo Client Seven | `demo.client7+clerk_test@nourishdemo.dev` | `user_3JUwvVn19R6fH4GaFQaJ41gejAo` | Second Dietitian Practice |

Both share the client password above. Each also holds a pending Demo Practice invitation issued before they connected, which is the stale-code case: the code is valid, and the care role check refuses it on `/onboarding`.

### One stale invitation

Demo Practice also holds a pending invitation for `demo.client1+clerk_test@nourishdemo.dev` with no account behind it. Its code was created and then lost before it could be written down, and only a SHA-256 hash of a code is stored, so it cannot be recovered. It expires on 2026-09-25, after which `convex/clients.ts` stops listing it. Deleting it from the Clients page is also possible now, so anyone who needs a caseload without it should create their own invitation to delete rather than removing this one.

Numbering starts at client2 because of this. Nothing is missing.

## Conventions

Anything added to this roster later should follow the same three rules, because each one is what keeps the credentials safe to write down in a repository.

**Addresses use Clerk's `+clerk_test` subaddress.** No mail is ever delivered to them, so the fixed verification code `424242` is accepted on every device and nothing has to be read from an inbox. It also means the address cannot receive a password reset or a real verification link, which is what makes publishing the password here acceptable.

**Passwords are obvious and shared on purpose.** They protect nothing. Anyone who can read this file is already trusted with the preview.

**Accounts are created through the UI.** Sign up at `/sign-up`, complete `/onboarding`, and for a client, enter the invitation code the professional generated. Provisioning the rows directly would produce records the real flow cannot produce, which is the opposite of what these accounts are for.

## Signing in

Open the preview link, enter the email and password, and continue. Clerk asks for an email verification code on each new device or browser profile; enter `424242`.

After sign-in each account routes to where its type belongs: a professional to its workspace, a client to its relationship, a personal account to `/personal`. Onboarding and practice setup are already complete and do not run again.

## Adding another client

Sign in as either professional, open the workspace's Clients page, and use the invite button. The dialog shows a single-use code once. **Copy it before doing anything else** — the code is never stored in plain text and the dialog does not show it again, so a lost code means a pending invitation that cannot be used. Delete that row from the Clients page rather than waiting out its expiry.

Then sign out, sign up the client's address, and on `/onboarding` choose Client, paste the code, press Check professional, tick consent, and submit.

## Development environment only

These users exist only in the development Clerk instance `wired-drum-4049`, which `.env.local` and every preview deployment point at.

Production uses a separate Clerk instance and a separate Convex deployment, and neither carries these users. These credentials will not sign in on production, and the `424242` code is a development-instance behaviour that production rejects. Do not create these accounts on production to make this document accurate; use a real account there instead.

## Shared state

On the development deployment `youthful-weasel-728`, every reviewer and every agent sees the same rows. Anything one of them does from these accounts is what the next one opens: an invitation sent, a client accepted, a plan published, a check-in submitted.

Work that needs a clean starting point should create its own account rather than reset one of these. Work that changes one of these accounts on purpose should say so here in the same change.

## On a preview deployment

A pull request gets its own Convex deployment with empty tables, so the Clerk users above sign in and find nothing behind them. `convex/seed.ts` writes what they need: the three profiles, both workspaces with their owner membership, the four clients, and the four active consented relationships. It runs as `--preview-run seed:demoRoster` during the preview build and is idempotent, so a rebuild on the same branch reuses the rows rather than duplicating them.

Two differences from development are worth knowing before reading a preview as a bug. The relationship ids in the roster table are development ids, so a client's landing path differs on every preview; the seed logs the paths it created, and signing in routes there anyway. The stale invitation is not seeded, because only a hash of its lost code was ever stored, so a preview caseload shows four clients and no pending row.

The seed writes rows directly, which the conventions above forbid for the roster itself. It is allowed here because a preview is disposable and the alternative is a deployment nobody can sign into. Anything the seed cannot produce still has to be created through the UI on the preview.

## Exercising a preview

A preview build seeds this roster before the site goes live, so the fastest check that a
deployment is healthy is to sign in as each of the three account types and confirm each one
lands where the table above says it should. A preview that routes a professional to
`/onboarding` has a seed that did not run.
